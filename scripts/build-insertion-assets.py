#!/usr/bin/env python3
"""Export existing robosuite constructors; CPU-only, no environment/rendering."""
import argparse
import copy
import hashlib
import json
from pathlib import Path
import shutil
import xml.etree.ElementTree as ET
from insertion_bench import finishes, style_part, build


def save(root,path):
    ET.indent(root);ET.ElementTree(root).write(path,encoding='unicode')


def main():
    parser=argparse.ArgumentParser();parser.add_argument('--output',type=Path,default=Path('public/assets/franka-cooperative'))
    parser.add_argument('--refresh-source',action='store_true',help='Re-export the archived source constructors with robosuite 1.5.2 installed.')
    args=parser.parse_args()
    out=args.output;root=ET.parse(out/'scan.xml').getroot();root.set('model','Four Panda supported insertion')
    world=root.find('worldbody');assets=root.find('asset')
    for b in list(world.findall('body')):world.remove(b)
    # The horizontal insertion wrist needs overlap beyond the nominal center.
    # Adjust only this new workcell, not the shared robot or previous scenes.
    for frame in world.findall('frame'):
        if frame.find('attach') is not None:
            x,y,z=map(float,frame.get('pos').split());frame.set('pos',f'{x*.75/.78} {y*.75/.78} {z}')
    for a in list(assets):
        if a.tag!='model':assets.remove(a)
    finishes(assets)
    stand_args=dict(name='stand',size=(.06,.14,.16),mount_location=(0,.045),mount_width=.030,
      wall_thickness=.004,base_thickness=.012,initialize_on_side=False,add_hole_vis=False,
      density=2700,use_texture=False,solref=(.005,1),solimp=(.99,.999,.0001),friction=(.8,.01,.001))
    frame_args=dict(name='insert',frame_length=.095,frame_height=.18,frame_thickness=.0075,
      hook_height=.012,grip_location=.0525,grip_size=(.0127,.03175),tip_size=None,
      density=2700,use_texture=False,solref=(.005,1),solimp=(.99,.999,.0001),friction=(.8,.01,.001))
    sources=out/'insertion-sources';sources.mkdir(exist_ok=True)
    objects=[]
    if args.refresh_source:
        import robosuite
        from robosuite.models.objects import StandWithMount, HookFrame
        if robosuite.__version__!='1.5.2':raise ValueError('Source export requires robosuite 1.5.2')
        for name,obj in [('stand',StandWithMount(**stand_args)),('insert',HookFrame(**frame_args))]:
            save(copy.deepcopy(obj.get_obj()),sources/f'{name}-generated.xml')
    for name,asset_name,pos,euler in [('stand','StandWithMount',[0,-.06,.222],[0,0,0]),
                              ('insert','HookFrame',[0,.32,.1437],[90,0,0])]:
        original=ET.parse(sources/f'{name}-generated.xml').getroot()
        body=copy.deepcopy(original);body.set('name',name);body.set('pos',' '.join(map(str,pos)));body.set('euler',' '.join(map(str,euler)))
        for g in body.findall('geom'):
            visual=g.get('contype')=='0';g.set('group','2' if visual else '3')
            if visual:g.set('mass','0');g.attrib.pop('rgba',None)
            elif 'grip' in g.get('name',''):g.set('density','1000')
        for site in body.findall('site'):site.set('rgba','0 0 0 0');site.set('group','1')
        style_part(body)
        world.append(body);objects.append({'name':name,'asset':asset_name,'position':pos,'euler':euler})
    build(world)
    save(root,out/'insertion.xml')
    records=[]
    for relative in ['models/objects/composite/stand_with_mount.py','models/objects/composite/hook_frame.py','models/objects/generated_objects.py','environments/manipulation/tool_hang.py']:
        p=sources/Path(relative).name
        if args.refresh_source:shutil.copy2(Path(robosuite.__file__).resolve().parent/relative,p)
        records.append({'source':'robosuite/'+relative,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'license':'MIT'})
    manifest={'version':1,'sourceVersion':'1.5.2','armRingRadius':.75,'sources':records,'parameters':{'stand':stand_args,'insert':frame_args},
      'objects':objects,'mouth':[0,.045,.08],'tip':[.04375,0,-.09],'grip':[.04375,0,.04875],
      'gauge':{'type':'datum','object':'insert','body':'hook_gauge','tip':[-.04375,0,.102],'target':[0,-.170,.285],'tolerance':[.004,.006,.003]},
      'densityOverrides':{'insert_grip':1000},'note':'Source-generated free parts and open socket. Fixed tabletop fixtures and a noncontact hook-tip height comparator are parametric; inspection uses state geometry.'}
    (out/'insertion-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
    common=json.loads((out/'manifest.json').read_text());common['scenes']['insertion']={'arms':4,'objects':objects,'homeJoints':common['scenes']['drawer']['homeJoints'],'tableHeight':.1}
    (out/'manifest.json').write_text(json.dumps(common,indent=2)+'\n')
    print(json.dumps(manifest,indent=2))


if __name__=='__main__':main()
