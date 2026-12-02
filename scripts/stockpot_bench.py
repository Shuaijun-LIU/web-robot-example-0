"""Demo4 cold prep station. All dimensions are in metres; no thermal model."""
from pathlib import Path
import math
import xml.etree.ElementTree as ET

HOB_XY=(-.158,.104)
PLATE_TOP=.112
def fmt(v):return ' '.join(f'{x:.8g}' for x in v)

def fit_surfaces(asset,world,assets):
    from pantry_fixtures import make_tray_hulls
    import numpy as np
    import trimesh
    # Refit the two open food trays to their scanned surfaces rather than
    # the inflated convex decomposition used in the first version.
    trays=make_tray_hulls(asset,assets/'tray-visual-0.obj')
    for i,n in enumerate(trays):
        e=asset.find(f"mesh[@name='{n}']");trays[i]='kitchen_'+n;e.set('name',trays[i])
    def replace(b,meshes):
        old=b.findall("geom[@group='3']");attrs=old[0].attrib.copy()
        for g in old:b.remove(g)
        for i,n in enumerate(meshes):
            ET.SubElement(b,'geom',{**attrs,'mesh':n,'name':b.get('name')+'_contact_'+str(i)})
    for n in ('east_tray','west_tray'):replace(world.find(f"body[@name='{n}']"),trays)
    for food,axis,n in [('carrot',1,12),('tomato',2,9)]:
        raw=trimesh.load(assets/(food+'-visual-0.obj'),force='mesh',process=False)
        mesh=trimesh.Trimesh(vertices=raw.vertices,faces=raw.faces,process=False)
        edges=np.linspace(mesh.bounds[0,axis]-1e-5,mesh.bounds[1,axis]+1e-5,n+1);normal=np.eye(3)[axis];names=[]
        for i,(lo,hi) in enumerate(zip(edges,edges[1:])):
            band=mesh.slice_plane(normal*lo,normal).slice_plane(normal*hi,-normal)
            name=f'kitchen_{food}_{i}'
            ET.SubElement(asset,'mesh',name=name,vertex=fmt(band.convex_hull.vertices.ravel()));names.append(name)
        replace(world.find(f"body[@name='{food}']"),names)
    # Retain the hollow wall pieces. Clip the padded base at visible z=0
    # and replace only the protruding loops, never convexifying a whole loop.
    b=world.find("body[@name='cooking_pot']")
    pot=[]
    def store(part,name):
        if len(part.faces)<2:return
        v=np.unique(part.vertices,axis=0)
        if len(v)<4 or np.linalg.matrix_rank(v-v[0],tol=1e-9)<3:return
        ET.SubElement(asset,'mesh',name=name,vertex=fmt(part.convex_hull.vertices.ravel()));pot.append(name)
    for f in sorted(assets.glob('pot-collision-*.obj')):
        raw=trimesh.load(f,force='mesh',process=False);i=f.stem.split('-')[-1]
        if raw.bounds[0,2]>=0 and np.abs(raw.bounds[:,0]).max()<=.089:
            name='pot_c'+i
            if asset.find(f"mesh[@name='{name}']") is None:ET.SubElement(asset,'mesh',name=name,file=f.name)
            pot.append(name);continue
        part=raw.slice_plane([0,0,0],[0,0,1]).slice_plane([-.089,0,0],[1,0,0]).slice_plane([.089,0,0],[-1,0,0])
        store(part,'kitchen_shell_'+i)
    raw=trimesh.load(assets/'pot-visual-0.obj',force='mesh',process=False)
    shell=trimesh.Trimesh(vertices=raw.vertices,faces=raw.faces,process=False)
    for sign in [-1,1]:
        for i,(lo,hi) in enumerate(zip([.089,.107,.118],[.107,.118,.131])):
            strip=shell.slice_plane([sign*lo,0,0],[sign,0,0]).slice_plane([sign*hi,0,0],[-sign,0,0])
            ys=np.linspace(-.041,.041,13)
            for j,(y0,y1) in enumerate(zip(ys,ys[1:])):
                store(strip.slice_plane([0,y0,0],[0,1,0]).slice_plane([0,y1,0],[0,-1,0]),f'kitchen_handle_{sign}_{i}_{j}')
    replace(b,pot)
    used={g.get('mesh') for g in world.iter('geom')}
    for e in list(asset.findall('mesh')):
        if e.get('name','').startswith(('tray_c','pot_c','carrot_c','tomato_c')) and e.get('name') not in used:asset.remove(e)

def install(root,assets):
    asset=root.find('asset');world=root.find('worldbody')
    for b in list(world.findall('body')):
        if b.get('name') in ('pot_pad','prep_east','prep_west','cold_hob'):world.remove(b)
    for e in list(asset):
        if e.get('name','').startswith('kitchen_'):asset.remove(e)
    fit_surfaces(asset,world,assets)
    def mat(name,color,rough,metal=0,texture=None):
        e=ET.SubElement(asset,'material',name='kitchen_'+name,rgba=color+' 1',roughness=str(rough),metallic=str(metal))
        if texture:e.set('texture','kitchen_'+texture)
    ET.SubElement(asset,'texture',name='kitchen_grain',type='2d',file='pantry-wood.png')
    mat('bamboo','.88 .76 .59',.60,texture='grain');mat('rubber','.11 .12 .115',.83)
    mat('steel','.63 .65 .65',.35,.55);mat('enamel','.28 .34 .31',.34,.13)
    mat('iron','.19 .20 .20',.78,.16);mat('mark','.44 .46 .44',.65,.10)
    mat('knob','.22 .22 .21',.42,.08)
    ET.SubElement(asset,'mesh',name='kitchen_dial',file='hob-control.obj')
    def geom(b,name,kind,xyz,size,material,**kw):
        attrs=dict(name=name,type=kind,pos=fmt(xyz),material='kitchen_'+material,group='1',friction='.8 .01 .001',**kw)
        if size:attrs['size']=fmt(size)
        return ET.SubElement(b,'geom',attrs)
    trivet=ET.SubElement(world,'body',name='pot_pad',pos='0 0 .1')
    for s in [-1,1]:
        geom(trivet,'trivet_rail_'+str(s),'box',(s*.047,0,.003),(.008,.067,.003),'rubber')
    for i in range(-2,3):
        geom(trivet,'trivet_slat_'+str(i),'box',(0,i*.028,.011),(.077-abs(i)*.005,.012,.005),'bamboo')
    # Remove the old nested flat pads: two attached non-slip runners now
    # support each wooden board directly on the counter, without fixing it.
    for tray in ['east_tray','west_tray']:
        b=world.find(f"body[@name='{tray}']")
        for old in list(b.findall('geom')):
            if old.get('name','').startswith(tray+'_foot'):b.remove(old)
        for side in [-1,1]:
            geom(b,tray+'_foot'+str(side),'box',(side*.100,0,-.0073),(.013,.053,.0073),'rubber',mass='0')
    hob=ET.SubElement(world,'body',name='cold_hob',pos=fmt([*HOB_XY,.1]))
    geom(hob,'enamel_trim','cylinder',(0,0,.0025),(.104,.0025),'enamel')
    geom(hob,'burner_bezel','cylinder',(0,0,.006),(.096,.001),'steel')
    geom(hob,'burner_surface','cylinder',(0,0,.0095),(.092,.0025),'iron')
    # Etched concentric rings: purely optical markings on the continuous
    # iron plate, not stacked solid disks that lift the pot off the burner.
    verts=[];faces=[]
    for radius in [.035,.049,.063,.077,.089]:
        start=len(verts)
        for i in range(96):
            a=2*math.pi*i/96
            for r,z in [(radius-.0005,.0112),(radius+.0005,.0112),(radius+.0005,.01204),(radius-.0005,.01204)]:
                verts.append((r*math.cos(a),r*math.sin(a),z))
        for i in range(96):
            for k in range(4):
                a=start+4*i+k;b=start+4*((i+1)%96)+k
                c=start+4*((i+1)%96)+(k+1)%4;f=start+4*i+(k+1)%4
                faces.extend([(a,b,c),(a,c,f)])
    ET.SubElement(asset,'mesh',name='kitchen_etching',vertex=fmt([x for v in verts for x in v]),face=fmt([x for f in faces for x in f]))
    geom(hob,'burner_markings','mesh',(0,0,0),None,'mark',mesh='kitchen_etching',contype='0',conaffinity='0',mass='0')
    # Reuse the source knob at full scale; its OBJ is in stovetop world
    # coordinates. The packaged OBJ is rebased to its own mounting face.
    dial=(-.038,-.118)
    geom(hob,'dial_collar','cylinder',(*dial,.002),(.024,.002),'steel')
    geom(hob,'hob_control','mesh',(*dial,.004),None,'knob',mesh='kitchen_dial')
    for i in range(7):
        a=math.radians(30+20*i)
        geom(hob,f'dial_tick_{i}','box',(dial[0]+.029*math.cos(a),dial[1]+.029*math.sin(a),.0002),(.002,.00055,.0002),'iron',euler=fmt([0,0,30+20*i]))

def package_dial(source,out):
    import hashlib,json
    lines=source.read_text().splitlines()
    vertices=[list(map(float,l.split()[1:4])) for l in lines if l.startswith('v ')]
    bounds=list(zip(*vertices))
    offset=[(min(b)+max(b))/2 for b in bounds[:2]]+[min(bounds[2])]
    with (out/'assets/hob-control.obj').open('w') as f:
        for l in lines:
            if l.startswith('v '):l='v '+fmt([float(v)-o for v,o in zip(l.split()[1:4],offset)])
            if not l.startswith(('mtllib ','usemtl ')):f.write(l+'\n')
    (out/'pot-fixture-source.json').write_text(json.dumps(dict(project='RoboCasa',
        upstream='https://github.com/robocasa/robocasa',source='robocasa/models/assets/fixtures/stovetops/Stovetop006/visuals/knob_center.obj',
        license='CC-BY-4.0',sha256=hashlib.sha256(source.read_bytes()).hexdigest(),subtractedOrigin=offset,
        changes='Rebased the original dial at full scale; neutral polymer finish. The single burner, markings and trivet are task fixtures.',
        wood='Same RoboCasa wood_grain_1 image documented in drawer-manifest.json; used on the trivet slats.'),indent=2)+'\n')

if __name__=='__main__':
    import argparse
    p=argparse.ArgumentParser();p.add_argument('--dial-source',type=Path);args=p.parse_args()
    out=Path('public/assets/franka-cooperative')
    if args.dial_source:package_dial(args.dial_source,out)
    tree=ET.parse(out/'pot.xml');install(tree.getroot(),out/'assets');ET.indent(tree,space='  ')
    tree.write(out/'pot.xml',encoding='unicode')
