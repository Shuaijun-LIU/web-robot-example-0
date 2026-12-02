"""Measure empty pocket openings, the carrier skin and crate handles on CPU."""
import json
from pathlib import Path
import mujoco
import numpy as np
root=Path('public/assets/franka-egg-sorting')
m=mujoco.MjModel.from_xml_path(str(root/'scene.xml'));d=mujoco.MjData(m)
mujoco.mj_resetDataKeyframe(m,d,0);mujoco.mj_forward(m,d)
def ray(pos,axis,groups):
    hit=np.array([-1],dtype=np.int32);mask=np.array([g in groups for g in range(6)],dtype=np.uint8)
    t=mujoco.mj_ray(m,d,np.array(pos,dtype=float),np.array(axis,dtype=float),mask,1,-1,hit)
    return (t,m.geom(hit[0]).name) if t>=0 else (np.inf,'')
probes=[];max_error=0
for tray in range(4):
    x,y,_=d.body(f'output_tray_{tray}').xpos
    for dx,dy in [(-.042,-.042),(-.042,.042),(.042,-.042),(.042,.042)]:
        center=[x+dx,y+dy,.155];tv,_=ray(center,[0,0,-1],[0,1,2]);tc,_=ray(center,[0,0,-1],[0,1,3])
        # A solid hull/flat cover over the mouth would fail this check.
        assert min(tc,tv)>.038,(tray,dx,dy,tv,tc)
        for theta in np.arange(24)*np.pi/12+.052:
            # Beyond the removable socket lip, on the exposed circular shoulder.
            for r in [.0225,.024,.0258,.0268]:
                p=[center[0]+r*np.cos(theta),center[1]+r*np.sin(theta),center[2]]
                v,vname=ray(p,[0,0,-1],[2]);c,cname=ray(p,[0,0,-1],[3])
                assert 'pack_shoulder' in vname and 'pack_support' in cname,(p,vname,cname)
                max_error=max(max_error,abs(v-c));assert abs(v-c)<.00035,(p,v,c)
        probes.append({'tray':tray,'center':center[:2],'visualDepthMm':1000*tv,'contactDepthMm':1000*tc})
slot,_=ray([0,-.23,.138],[0,1,0],[0,1,2,3]);panel,_=ray([.12,-.23,.138],[0,1,0],[0,1,2,3])
assert slot>.055 and .028<panel<.05
report={'success':True,'cupCount':len(probes),'shoulderSamples':len(probes)*96,'maxSkinGapMm':max_error*1000,'openHandle':True,'centers':probes}
Path('artifacts/reports/egg-packing-geometry.json').write_text(json.dumps(report,indent=2)+'\n')
print({k:v for k,v in report.items() if k!='centers'})
