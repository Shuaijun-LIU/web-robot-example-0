"""Re-time only the final brown-egg release on the verified path.

The cell is occupied on three sides. Keep the fingers' opening command, the
12 mm vertical escape and both endpoints, but let the tray take the egg first.
"""
import json
from pathlib import Path

def retime(tasks,delay=8):
    release=next(t for t in tasks if t['arm']==1 and t['cellIndex']==3 and t['eggIndex']==14)['phases'][7]
    assert release['gate']=='released' and release['gripper']==160
    path=release['path']
    while len(path)>1 and path[1]==path[0]:path=path[1:]
    release['path']=[path[0][:] for _ in range(delay)]+path

if __name__=='__main__':
    f=Path('public/assets/franka-egg-sorting/sorting-motion.json')
    p=json.loads(f.read_text());retime(p['tasks'])
    f.write_text(json.dumps(p,indent=2)+'\n')
