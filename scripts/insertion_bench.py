"""Fixed bench hardware for the tool-hanger cell. Dimensions in metres."""
import xml.etree.ElementTree as ET


def fmt(values):
    return ' '.join(f'{v:.8g}' for v in values)


def fixture(world, name, x, y):
    return ET.SubElement(world, 'body', name=name, pos=fmt((x, y, .100)))


def part(body, name, shape, pos, size, finish, **attrs):
    return ET.SubElement(body, 'geom', name=body.get('name')+'_'+name, type=shape,
                         pos=fmt(pos), size=fmt(size), material='bench_'+finish, group='1',
                         friction='.8 .01 .001', **attrs)


def finishes(asset):
    for name, rgb, metal, rough in [
        ('enamel', '.11 .28 .28', '.18', '.41'), ('alloy', '.56 .61 .63', '.50', '.32'),
        ('graphite', '.145 .17 .18', '.23', '.52'), ('rubber', '.09 .102 .10', '0', '.82'),
        ('polymer', '.58 .49 .33', '.01', '.57'), ('ochre', '.77 .43 .12', '.06', '.44'),
        ('steel', '.73 .74 .70', '.58', '.31'), ('ivory', '.79 .76 .66', '.04', '.49')]:
        ET.SubElement(asset,'material',name='bench_'+name,rgba=rgb+' 1',metallic=metal,roughness=rough)


def style_part(body):
    # Replace visual skins only. Bands tile the source visual box exactly:
    # no shims, enlarged grip, or hidden contact surface at the socket.
    for g in list(body.findall('geom')):
        if g.get('contype')!='0':
            continue
        name=g.get('name')
        finish=('enamel' if name.startswith('stand_') else
                'ochre' if name=='insert_hook_frame_vis' else 'steel')
        g.set('group','1')
        g.set('material','bench_'+finish)
        pos=list(map(float,g.get('pos').split()))
        size=list(map(float,g.get('size').split()))
        if name=='insert_grip_frame_vis':
            bands=[(-1,-.85,'ochre'),(-.85,-.78,'graphite'),(-.78,.67,'rubber'),(.67,.75,'graphite'),(.75,1,'ochre')]
        elif name.startswith('stand_wall'):
            bands=[(-1,.85,'enamel'),(.85,.93,'graphite'),(.93,1,'alloy')]
        else:
            continue
        body.remove(g)
        for i,(lo,hi,mat) in enumerate(bands):
            ET.SubElement(body,'geom',{**g.attrib,'name':f'{name}_{i}','material':'bench_'+mat,
                'pos':fmt((*pos[:2],pos[2]+size[2]*(lo+hi)/2)), 'size':fmt((*size[:2],size[2]*(hi-lo)/2))})


def build(world):
    # An open-front moulded tote. The shallow shelf supports the rubber grip;
    # split side lips leave the actual jaws room to open.
    b=fixture(world,'incoming_insert',0,.32)
    part(b,'shell','box',(0,0,.0115),(.086,.122,.0115),'polymer')
    part(b,'liner','box',(0,0,.0265),(.079,.116,.0035),'rubber')
    for side in (-1,1):
        for n,(cy,sy) in enumerate([(-.101,.018),(.055,.065)]):
            part(b,f'lip{side}_{n}','box',(side*.083,cy,.035),(.003,sy,.012),'polymer')
    part(b,'back','box',(0,.119,.035),(.080,.003,.012),'polymer')
    part(b,'rod_rest','box',(.044,.062,.0342),(.014,.016,.0042),'rubber')
    # A separate open-sided handoff jig for presenting the hook stem to Arm 2.
    b=fixture(world,'insert_staging',.25,.10)
    part(b,'plate','box',(0,0,.006),(.078,.107,.006),'alloy')
    for i,(x,y,sx,sy,top) in enumerate([(.044,-.049,.027,.037,.030),(.044,.060,.018,.017,.0384),(-.028,-.086,.018,.013,.0384)]):
        part(b,f'riser{i}','box',(x,y,(.012+top-.004)/2),(sx,sy,(top-.016)/2),'enamel')
        part(b,f'pad{i}','box',(x,y,top-.002),(sx,sy,.002),'rubber')
    for i,(x,y) in enumerate([(-.066,-.094),(.066,.094)]):
        part(b,f'bolt{i}','cylinder',(x,y,.013),(.004,.001),'graphite')
    # Mounting shoe and inspection nest provide the same 40-mm datum height.
    for name,x,finish in [('stand_support',0,'enamel'),('assembly_output',-.30,'graphite')]:
        b=fixture(world,name,x,-.06)
        part(b,'foot','box',(0,0,.005),(.034,.074,.005),finish)
        part(b,'spine','box',(0,0,.021),(.016,.062,.011),'alloy')
        part(b,'deck','box',(0,0,.0345),(.021,.065,.0025),finish)
        part(b,'face','box',(0,0,.0385),(.021,.065,.0015),'rubber')
        for i,(xx,yy) in enumerate([(-.027,.062),(.027,-.062)]):
            part(b,f'bolt{i}','cylinder',(xx,yy,.0115),(.0035,.0015),'graphite')
    # Freestanding height comparator. The two jaws define an open sight band
    # around the hook's nominal 285-mm height above the bench, viewed along Y.
    b=fixture(world,'hook_gauge',-.3875,.155)
    part(b,'shoe','box',(0,0,.005),(.037,.024,.005),'graphite')
    part(b,'pillar','box',(.022,0,.155),(.007,.006,.145),'alloy')
    part(b,'slide','box',(.022,0,.285),(.011,.010,.014),'enamel')
    part(b,'thumbwheel','cylinder',(.036,0,.285),(.007,.004),'graphite',euler='0 90 0')
    for sign in (-1,1):
        part(b,'pointer'+str(sign),'box',(0,-.006,.285+sign*.004),(.016,.004,.001),'ochre')
    for i in range(1,15):
        length=.004 if i%2 else .008
        part(b,'tick'+str(i),'box',(.017+length/2,-.00615,.118+i*.010),(length/2,.00015,.00045),'graphite')
