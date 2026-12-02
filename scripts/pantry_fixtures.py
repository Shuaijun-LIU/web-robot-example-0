"""Bench scale, drawer inserts and contact surfaces for the guest pantry."""
import math
import xml.etree.ElementTree as ET
import numpy as np
import trimesh


def fmt(v):
    return ' '.join(f'{x:.8g}' for x in v)


def geom(body, name, shape, pos, size, finish, **kw):
    attrs=dict(name=name,type=shape,pos=fmt(pos),material='pantry_'+finish,group='1',friction='.8 .01 .001',**kw)
    if size:attrs['size']=fmt(size)
    return ET.SubElement(body,'geom',attrs)


def finishes(asset):
    ET.SubElement(asset,'texture',name='pantry_wood_grain',type='2d',file='pantry-wood.png')
    for name,color,metal,rough in [
        ('veneer','.92 .89 .84',0,.59),('liner','.50 .51 .44',0,.81),
        ('edge','.58 .46 .32',0,.62),('body','.17 .21 .20',.04,.53),
        ('steel','.69 .71 .70',.46,.31),('rubber','.09 .10 .10',0,.84),
        ('glass','.17 .21 .19',0,.32),('key','.68 .63 .52',0,.56),('tare','.47 .58 .47',0,.55)]:
        m=ET.SubElement(asset,'material',name='pantry_'+name,rgba=color+' 1',metallic=str(metal),roughness=str(rough))
        if name=='veneer':m.set('texture','pantry_wood_grain')


def rounded_part(asset,body,name,pos,width,depth,height,radius,bevel,finish):
    # One convex, bevelled, rounded shell. Its silhouette is the contact hull.
    vertices=[]
    for z,inset in [(0,bevel),(bevel,0),(height-bevel,0),(height,bevel)]:
        for c in range(4):
            cx=(1 if c in (0,3) else -1)*(width/2-radius)
            cy=(1 if c in (0,1) else -1)*(depth/2-radius)
            for j in range(7):
                a=(c+j/6)*math.pi/2
                vertices.extend([cx+(radius-inset)*math.cos(a),cy+(radius-inset)*math.sin(a),z])
    ET.SubElement(asset,'mesh',name=name,vertex=fmt(vertices))
    return geom(body,name,'mesh',pos,None,finish,mesh=name)


def scale(root,world,asset):
    # Dimensions are relative to the actual bench top, 100 mm above world zero.
    b=ET.SubElement(world,'body',name='scale_base',pos='0 0 .100')
    for i,(x,y) in enumerate([(x,y) for x in [-.110,.110] for y in [-.115,.078]]):
        geom(b,f'scale_foot_{i}','cylinder',(x,y,.0025),(.012,.0025),'rubber')
    rounded_part(asset,b,'scale_case',(0,-.025,.005),.315,.285,.018,.022,.003,'body')
    geom(b,'scale_transducer','cylinder',(0,0,.026),(.036,.003),'steel')
    # Fixed child transmits the load through a force sensor; the surrounding
    # case never touches the tray. Explicit plate mass leaves tare measurable.
    p=ET.SubElement(b,'body',name='order_pad',pos='0 0 .029')
    ET.SubElement(p,'inertial',pos='0 0 .003',mass='.23',diaginertia='.001 .002 .003')
    rounded_part(asset,p,'weighing_plate',(0,0,0),.320,.200,.006,.013,.0014,'steel')
    ET.SubElement(p,'site',name='platter_cell',type='sphere',size='.001',rgba='0 0 0 0')
    sensors=root.find('sensor')
    if sensors is None:sensors=ET.SubElement(root,'sensor')
    ET.SubElement(sensors,'force',name='service_load',site='platter_cell')
    rounded_part(asset,b,'scale_lcd_bezel',(-.023,-.135,.023),.113,.042,.003,.006,.0008,'rubber')
    geom(b,'scale_lcd_glass','box',(-.023,-.135,.0263),(.049,.0155,.0003),'glass')
    for i,(x,finish) in enumerate([(.065,'tare'),(.094,'key')]):
        geom(b,'scale_key_'+str(i),'cylinder',(x,-.135,.0245),(.009,.0015),finish)


def make_tray_hulls(asset,visual_path):
    # Keep the scanned rim open. Each convex piece is drawn only from the
    # visible surface clipped to its XY cell, including triangles on seams.
    source=trimesh.load(visual_path,force='mesh',process=False)
    pieces=[]
    def band(mesh,axis,lo,hi):
        normal=np.eye(3)[axis]
        s=mesh.slice_plane(normal*lo,normal)
        return s.slice_plane(normal*hi,-normal)
    xs=[-.17,-.129,-.113,.113,.129,.17];ys=[-.11,-.079,-.057,.057,.079,.11]
    for i,(x0,x1) in enumerate(zip(xs,xs[1:])):
        strip=band(source,0,x0,x1)
        for j,(y0,y1) in enumerate(zip(ys,ys[1:])):
            s=band(strip,1,y0,y1)
            if len(s.faces)<4:continue
            v=s.convex_hull.vertices
            name=f'pantry_tray_{i}_{j}'
            ET.SubElement(asset,'mesh',name=name,vertex=fmt(v.ravel()))
            pieces.append(name)
    return pieces


def fit_item(body,kind,hulls):
    old=body.findall("geom[@group='3']")
    for g in old:body.remove(g)
    meshes=hulls if kind=='tray' else [kind+'_v0']
    for i,mesh in enumerate(meshes):
        ET.SubElement(body,'geom',{**old[0].attrib,'name':f"{body.get('name')}_contact_{i}",'mesh':mesh})
    if kind=='tray':
        # A low removable separator stops the two cartons rubbing. The lower
        # edge meets the visible wood floor (3.2 mm above the tray origin).
        geom(body,'order_divider','box',(0,0,.0092),(.002,.067,.006),'edge',mass='0')
