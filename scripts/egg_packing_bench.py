"""Finish the Demo2 packing bench without changing any settled pose or motion."""
import argparse
from io import BytesIO
from pathlib import Path
import xml.etree.ElementTree as E
from zipfile import ZipFile
import numpy as np
from PIL import Image, ImageDraw
from scipy.spatial import ConvexHull

def txt(seq):return ' '.join(f'{v:.8g}' for v in seq)
def shell(assets,usdz):
    """Restore original face-corner UVs onto the *same* ordered OBJ triangles."""
    from pxr import Usd,UsdGeom
    from scipy.spatial import cKDTree
    stage=Usd.Stage.Open(str(usdz));mesh=UsdGeom.Mesh(stage.GetPrimAtPath('/World/visual'))
    transform=UsdGeom.XformCache().GetLocalToWorldTransform(mesh.GetPrim())
    source=np.array([transform.Transform(p) for p in mesh.GetPointsAttr().Get()])*UsdGeom.GetStageMetersPerUnit(stage)
    source-=(source.max(0)+source.min(0))/2
    lines=(assets/'egg.obj').read_text().splitlines()
    vert=[l for l in lines if l.startswith('v ')]
    verts=np.array([l.split()[1:4] for l in vert],dtype=float)
    dist,ids=cKDTree(verts).query(source);assert dist.max()<1e-7
    indices=np.asarray(mesh.GetFaceVertexIndicesAttr().Get());assert set(mesh.GetFaceVertexCountsAttr().Get())=={3}
    uv=np.array(UsdGeom.PrimvarsAPI(mesh).GetPrimvar('st').ComputeFlattened())
    uv,uv_ids=np.unique(uv,axis=0,return_inverse=True)
    corners={tuple(sorted(t)):dict(zip(t,u,strict=True)) for t,u in zip(ids[indices].reshape(-1,3),uv_ids.reshape(-1,3),strict=True)}
    faces=[]
    for l in lines:
        if not l.startswith('f '):continue
        t=[int(s.split('/')[0])-1 for s in l.split()[1:]]
        u=corners[tuple(sorted(t))]
        faces.append('f '+' '.join(f'{v+1}/{u[v]+1}' for v in t))
    (assets/'egg-shell.obj').write_text('\n'.join(vert+['vt '+txt(p) for p in uv]+faces)+'\n')
    with ZipFile(usdz) as z:
        name=next(n for n in z.namelist() if n.endswith('.png'))
        with Image.open(BytesIO(z.read(name))) as image:
            # Remove the source's brown hue, keep its pigmentation. Each of
            # the four documented shell colours can then use the same atlas.
            image.convert('L').resize((1024,1024),Image.Resampling.LANCZOS).point(
                lambda v:min(255,max(0,round(235+1.9*(v-171))))).save(assets/'shell-grain.png')

def paper(assets):
    # Repeatable fine fibre tile for the task fixtures, not a sourced photo.
    rng=np.random.default_rng(403);n=256
    tile=Image.fromarray(np.uint8(np.clip(rng.normal(224,6,(n,n)),0,255)))
    pen=ImageDraw.Draw(tile)
    for _ in range(1450):
        x,y=rng.integers(n,size=2);dx,dy=rng.integers(-6,7,size=2);shade=int(rng.integers(191,239))
        for i in (-n,0,n):
            for j in (-n,0,n):pen.line((x+i,y+j,x+dx+i,y+dy+j),fill=shade)
    tile.save(assets/'pulp-fibre.png')

def endcaps(assets):
    """The old visual import sliced the sockets without closing the cuts.
    Recover ONLY the matching flat faces of its existing convex contact parts.
    Union in 2D so overlapping pieces don't leave coplanar rendering seams."""
    from shapely import Polygon,union_all,constrained_delaunay_triangles
    groups={}
    for path in sorted(assets.glob('output-collision-*.obj')):
        lines=path.read_text().splitlines()
        v=np.array([l.split()[1:4] for l in lines if l.startswith('v ')],float)
        f=np.array([l.split()[1:4] for l in lines if l.startswith('f ')],int)-1
        sx,sy=np.sign(v[:,:2].mean(axis=0));cx=-.03784 if sx<0 else .03773 if sy>0 else .03785
        cy=-.03869 if sy<0 else .03819 if sx<0 else .03831
        for axis,cut,sign in [(0,sx*.042-.35*cx,sx),(1,sy*.042-.35*cy,sy)]:
            for tri in v[f][(abs(v[f][:,:,axis]-cut)<2e-7).all(axis=1)]:
                p=Polygon(tri[:,[1-axis,2]])
                if p.area>1e-12:groups.setdefault((axis,cut,sign),[]).append(p)
    verts=[];faces=[]
    for (axis,cut,sign),polys in groups.items():
        geom=union_all(polys,grid_size=1e-7)
        for t in constrained_delaunay_triangles(geom).geoms:
            pts=np.insert(np.array(t.exterior.coords)[:3],axis,cut,axis=1)
            idx=np.arange(len(verts)+1,len(verts)+4);verts.extend(pts)
            faces.append(idx if np.cross(pts[1]-pts[0],pts[2]-pts[0])[axis]*sign<0 else idx[::-1])
    assert faces
    (assets/'carton-endcaps.obj').write_text('\n'.join(['v '+txt(v) for v in verts]+['f '+' '.join(map(str,f)) for f in faces])+'\n')

def install(root,assets):
    a=root.find('asset');world=root.find('worldbody')
    for el in list(a):
        if el.get('name','').startswith('pack_'):a.remove(el)
    for parent in [world,*world.findall('body')]:
        for el in list(parent):
            if el.get('name','').startswith('pack_'):parent.remove(el)
    def finish(geom,mat):
        geom.attrib.pop('rgba',None);geom.set('material','pack_'+mat)
    for name,col,rough in [('crate','.29 .36 .32',.56),('rim','.34 .41 .36',.52),('pulp','.67 .58 .46',.91),('socket','.52 .46 .36',.88),
            ('apron','.62 .53 .43',.90),('edge','.17 .21 .19',.72)]:
        mat=E.SubElement(a,'material',name='pack_'+name,rgba=col+' 1',roughness=str(rough),metallic='0')
        if name in ('pulp','apron'):mat.set('texture','pack_fibres')
    for name,file in [('fibres','pulp-fibre.png'),('shell','shell-grain.png')]:
        E.SubElement(a,'texture',name='pack_'+name,type='2d',file=file)
    for i in range(4):
        collider=a.find(f"mesh[@name='egg_class_{i}']");collider.set('file','egg.obj')
        E.SubElement(a,'mesh',name=f'pack_shell_{i}',file='egg-shell.obj',scale=collider.get('scale'))
        m=a.find(f"material[@name='shell_{i}']");m.set('texture','pack_shell');m.set('roughness','.78');m.set('metallic','0')
        E.SubElement(a,'material',name=f'pack_key{i}',rgba=m.get('rgba'),roughness='.68',metallic='0')
    for i in range(16):
        egg=world.find(f"body[@name='egg_{i}']");hull=egg.find(f"geom[@name='egg_{i}_shell']")
        c=hull.get('mesh').split('_')[-1];hull.set('group','3')
        E.SubElement(egg,'geom',name=f'pack_egg{i}',type='mesh',mesh=f'pack_shell_{c}',material=f'shell_{c}',group='2',mass='0',contype='0',conaffinity='0')
    def geom(b,n,p,size,mat,**kw):
        return E.SubElement(b,'geom',name='pack_'+n,type='box',pos=txt(p),size=txt(size),material='pack_'+mat,**kw)
    # Fixed crate: true through-handles, rolled upper rim, external stiffening
    # ribs. Keep the original inside envelope and floor height.
    crate=world.find("body[@name='source_box']");finish(crate.find("geom[@name='box_floor']"),'crate')
    for side,sign,axis in [('north',1,0),('south',-1,0),('west',-1,1),('east',1,1)]:
        g=crate.find(f"geom[@name='box_{side}']");finish(g,'crate')
        along=.198 if axis==0 else .184;cross=sign*(.19 if axis==0 else .192)
        def xyz(t,c,z):return (t,c,z) if axis==0 else (c,t,z)
        g.set('pos',txt(xyz(0,cross,.1135)));g.set('size',txt(xyz(along,.006,.0135)))
        for s in (-1,1):
            half=(along-.043)/2
            geom(crate,f'{side}_wall{s}',xyz(s*(along-half),cross,.139),xyz(half,.006,.012),'crate')
        geom(crate,side+'_lip',xyz(0,cross+sign*.001,.1535),xyz(along,.007,.0025),'rim')
        for j in [-.15,-.105,.105,.15]:
            geom(crate,f'{side}_rib{j}',xyz(j,cross+sign*.007,.132),xyz(.002,.001,.018),'rim')
    # Four connected shallow cartons. A tapered, open collar joins each
    # original cup to a common deck. No collision face spans a pocket.
    # A low circular shoulder seats each original removable socket. Leave
    # its upper lip exposed to give tilted UMI fingers room to open.
    angles=np.arange(24)*2*np.pi/24;direction=np.array([np.cos(angles),np.sin(angles)]).T
    square=direction*.028/np.max(np.abs(direction),axis=1)[:,None]
    rings=[np.column_stack([q,np.full(24,z)]) for q,z in [
        (direction*.0155,0),(direction*.0155,.0100),(direction*.0175,.0120),
        (direction*.0217,.0100),(square,.004),(square,0)]]
    points=np.concatenate(rings);faces=[]
    for k in range(24):
        pair=np.array([k,(k+1)%24]);indices=np.concatenate([i*24+pair for i in range(len(rings))]);v=points[indices]
        hull=ConvexHull(v)
        for tri,eq in zip(hull.simplices,hull.equations):
            if len(set(tri%2))==1:continue # internal shared radial face
            t=tri if np.dot(np.cross(v[tri[1]]-v[tri[0]],v[tri[2]]-v[tri[0]]),eq[:3])>0 else tri[::-1]
            faces.append(tuple(indices[t]))
    (assets/'carton-shoulder.obj').write_text('\n'.join(['v '+txt(v) for v in points]+['f '+' '.join(str(i+1) for i in f) for f in faces])+'\n')
    E.SubElement(a,'mesh',name='pack_shoulder',file='carton-shoulder.obj')
    endcaps(assets);E.SubElement(a,'mesh',name='pack_caps',file='carton-endcaps.obj')
    for k in range(24):
        pair=np.array([k,(k+1)%24]);vs=np.concatenate([r[pair] for r in rings])
        E.SubElement(a,'mesh',name=f'pack_sector{k}',vertex=txt(vs.ravel()))
    patches=[]
    for sx,sy in [(-1,-1),(1,-1),(-1,1),(1,1)]:
        def rect(x0,y0,x1,y1):return np.array([(x0,y0),(x1,y0),(x1,y1),(x0,y1)])
        inner=rect(sx*.042-.028,sy*.042-.028,sx*.042+.028,sy*.042+.028)
        outer=rect(min(sx*.084,0),min(sy*.084,0),max(sx*.084,0),max(sy*.084,0))
        for j in range(4):
            k=(j+1)%4;xy=[inner[j],inner[k],outer[k],outer[j]]
            vs=[(*v,.0000) for v in xy]+[(*v,z) for v,z in zip(xy,[.004,.004,.003,.003])]
            n=f'pack_deck_{sx}_{sy}_{j}';E.SubElement(a,'mesh',name=n,vertex=txt(np.ravel(vs)));patches.append(n)
    for i in range(4):
        src=world.find(f"body[@name='source_insert_{i}']");finish(src.find("geom[@group='2']"),'pulp')
        tray=world.find(f"body[@name='output_tray_{i}']");finish(tray.find("geom[@group='2']"),'socket')
        mat=world.find(f"geom[@name='tray_mat_{i}']");finish(mat,'apron')
        for n in patches:E.SubElement(tray,'geom',name=f'pack_carton{i}_{n}',type='mesh',mesh=n,material='pack_pulp')
        E.SubElement(tray,'geom',name=f'pack_caps{i}',type='mesh',mesh='pack_caps',material='pack_socket',
                     group='2',contype='0',conaffinity='0',mass='0')
        for sx,sy in [(-1,-1),(1,-1),(-1,1),(1,1)]:
            pos=txt((sx*.042,sy*.042,0))
            E.SubElement(tray,'geom',name=f'pack_shoulder{i}_{sx}_{sy}',type='mesh',mesh='pack_shoulder',
                         pos=pos,material='pack_pulp',group='2',contype='0',conaffinity='0',mass='0')
            for k in range(24):
                E.SubElement(tray,'geom',name=f'pack_support{i}_{sx}_{sy}_{k}',type='mesh',pos=pos,mesh=f'pack_sector{k}',group='3')
        sy=-1 if i<2 else 1
        for s in [-1,1]:
            geom(tray,f'carton{i}_side{s}',(s*.087,0,.003),(.003,.090,.003),'apron')
            geom(tray,f'carton{i}_end{s}',(0,s*.087,.003),(.084,.003,.003),'apron')
        geom(tray,f'carton{i}_tab',(0,sy*.088,.0067),(.024,.0038,.0007),'key'+str(i))

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--egg-usdz',type=Path);p.add_argument('--package',type=Path,default=Path('public/assets/franka-egg-sorting'))
    args=p.parse_args();assets=args.package/'assets'
    if args.egg_usdz:shell(assets,args.egg_usdz)
    if not (assets/'egg-shell.obj').exists():p.error('--egg-usdz is required for first conversion')
    paper(assets);tree=E.parse(args.package/'scene.xml');install(tree.getroot(),assets)
    E.indent(tree);tree.write(args.package/'scene.xml',encoding='unicode')
