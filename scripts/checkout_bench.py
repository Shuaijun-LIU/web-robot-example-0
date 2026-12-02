"""Demo3 checkout counter, optical labels and contact fits (metres)."""
from pathlib import Path
import xml.etree.ElementTree as E
import json
import shutil
from PIL import Image
from pantry_fixtures import make_tray_hulls,rounded_part
from checkout_optics import bits,SKUS

ROOT=Path(__file__).resolve().parents[1]/'public/assets/franka-cooperative'
def fmt(v):return ' '.join(f'{x:.8g}' for x in v)
def geom(b,n,shape,p,size,mat,**kw):
    return E.SubElement(b,'geom',name=n,type=shape,pos=fmt(p),size=fmt(size),material='pantry_'+mat,group='1',friction='.8 .01 .001',**kw)
def box(b,n,p,size,mat,**kw):return geom(b,n,'box',p,size,mat,**kw)
def disk(b,n,p,size,mat,**kw):return geom(b,n,'cylinder',p,size,mat,**kw)
PRINT=dict(contype='0',conaffinity='0',mass='0')
def prepare_steel(source,destination):
    # Keep the source's brushing direction but not the contrast of a bare
    # albedo photograph. In the browser the metallic shader supplies lighting.
    with Image.open(source) as im:
        grain=im.convert('L').point(lambda x:round(178+.23*x))
        grain.save(destination)

def install(root,assets):
    a=root.find('asset');w=root.find('worldbody')
    fixed=['incoming','handoff','scanner_dock','packing','dispatch','dispatch_lane']
    for b in list(w.findall('body')):
        if b.get('name') in fixed:w.remove(b)
    for e in list(a):
        if e.get('name','').startswith(('checkout_','pantry_')):a.remove(e)
    finishes=[('pp','.39 .46 .40',.69,0),('liner','.36 .38 .34',.87,0),('rubber','.105 .12 .12',.82,0),
              ('steel','.68 .71 .70',.40,.44),('alloy','.54 .58 .57',.48,.34),('shell','.29 .33 .33',.53,.10),
              ('glide','.35 .37 .36',.67,0),('cap','.63 .48 .29',.58,0),('paper','.97 .95 .88',.84,0),('ink','.035 .036 .031',.9,0),
              ('lens','.27 .042 .048',.21,.14)]
    steel='checkout-brushed.png'
    if not (assets/steel).exists():shutil.copyfile(ROOT/'assets'/steel,assets/steel)
    E.SubElement(a,'texture',name='checkout_brushed',type='2d',file=steel)
    for n,c,r,m in finishes:
        mat=E.SubElement(a,'material',name='pantry_'+n,rgba=c+' 1',roughness=str(r),metallic=str(m))
        if n=='steel':mat.set('texture','checkout_brushed')
    def body(n,x,y):return E.SubElement(w,'body',name=n,pos=fmt([x,y,.1]))
    def rounded(b,n,p,W,D,H,R,mat):
        return rounded_part(a,b,'checkout_'+n,p,W,D,H,R,min(.0011,H*.24),mat)
    # Shallow injection-moulded receiving bin with an open picking side.
    b=body('incoming',-.19,-.345)
    rounded(b,'receiving_base',(0,0,0),.369,.152,.010,.017,'pp')
    rounded(b,'receiving_insert',(0,0,.010),.354,.139,.004,.011,'liner')
    for s in [-1,1]:
        rounded(b,'receiving_end'+str(s),(s*.1815,0,.008),.006,.127,.023,.0025,'pp')
        for j in range(3):box(b,f'bin_rib{s}_{j}',(s*.185,-.039+j*.039,.014),(.0014,.002,.009),'pp')
    # Back wall has a real finger opening under a continuous moulded lip.
    for s in [-1,1]:
        rounded(b,'receiving_back'+str(s),(s*.105,-.072,.009),.138,.006,.029,.0025,'pp')
    rounded(b,'receiving_lip',(0,-.072,.033),.349,.010,.007,.004,'pp')
    # Low central transfer nest: grippers approach from opposite sides.
    b=body('handoff',0,0)
    rounded(b,'transfer_shoe',(0,0,0),.145,.131,.014,.015,'alloy')
    rounded(b,'transfer_pad',(0,0,.014),.127,.110,.006,.011,'rubber')
    for x in [-.066,.066]:
        for y in [-.05,.05]:disk(b,f'nest_fix_{x}_{y}',(x,y,.0141),(.0025,.0003),'steel')
    # A short scanner cradle supports the body and leaves both sides of the
    # handle open for pickup. Low cheeks flank the head, not the fingers.
    b=body('scanner_dock',.32,-.16)
    rounded(b,'reader_foot',(0,0,0),.179,.083,.012,.016,'shell')
    rounded(b,'reader_bed',(0,0,.012),.162,.061,.006,.009,'rubber')
    for s in [-1,1]:
        rounded(b,'reader_cheek'+str(s),(-.053,s*.033,.011),.047,.009,.024,.004,'shell')
        rounded(b,'reader_cheek_pad'+str(s),(-.053,s*.0285,.022),.036,.003,.011,.0014,'rubber')
    # Recessed fastener heads on the exposed corners of the weighted base.
    for s in [-1,1]:
        disk(b,'dock_screw'+str(s),(.068,s*.033,.0121),(.0026,.00025),'steel',**PRINT)
        box(b,'dock_slot'+str(s),(.068,s*.033,.01238),(.0014,.00029,.00004),'rubber',**PRINT)
    # Visible optical window follows the measured slope of the source scan
    # head. Embed the back of the bezel; neither piece carries load.
    reader=w.find("body[@name='scanner']")
    for g in list(reader.findall('geom')):
        if g.get('name','').startswith('print_reader_'):reader.remove(g)
    box(reader,'print_reader_bezel',(0,-.06285,.05004),(.0103,.00120,.0043),'rubber',euler='-21 0 0',**PRINT)
    box(reader,'print_reader_glass',(0,-.06404,.05000),(.0089,.00022,.0031),'lens',euler='-21 0 0',**PRINT)
    # One straight slip track with three independently measured support
    # zones. Narrow seams, replaceable runners and continuous side guides.
    for zone,y0,y1 in [('dispatch',-.258,-.05),('dispatch_lane',-.05,.145),('packing',.145,.365)]:
        y=(y0+y1)/2;L=y1-y0;b=body(zone,-.32,y)
        box(b,zone+'_base',(0,0,.004),(.172,L/2-.0003,.004),'shell')
        box(b,zone+'_bed',(0,0,.009),(.167,L/2-.00035,.001),'steel')
        for s in [-1,1]:
            box(b,zone+'_runner'+str(s),(s*.107,0,.012),(.015,L/2-.0003,.002),'glide')
            box(b,zone+'_guide'+str(s),(s*.165,0,.015),(.0035,L/2-.0004,.005),'alloy')
            for j in [-1,1]:disk(b,f'{zone}_rivet{s}_{j}',(s*.165,j*(L/2-.016),.0201),(.002,.0003),'steel')
        if zone=='dispatch':
            for s in [-1,1]:box(b,'pickup_bumper'+str(s),(s*.094,-L/2+.002,.015),(.020,.003,.007),'rubber')
    hulls=make_tray_hulls(a,assets/'tray-visual-0.obj')
    for name,kind in [('tea_box','tea'),('coffee_box','coffee'),('order_tray','tray')]:
        b=w.find(f"body[@name='{name}']")
        old=b.findall("geom[@group='3']");attrs=old[0].attrib.copy()
        for g in old:b.remove(g)
        for g in list(b.findall('geom')):
            if g.get('name','').startswith(('print_','tray_divider')):b.remove(g)
        for i,mesh in enumerate(hulls if kind=='tray' else [kind+'_v0']):
            E.SubElement(b,'geom',{**attrs,'mesh':mesh,'name':name+'_contact_'+str(i)})
        if kind=='tray':
            b.set('pos','-.32 .25 .116')
            box(b,'tray_divider',(0,0,.0092),(.002,.067,.006),'cap',mass='0')
            continue
        x,z=(.04717,.035) if kind=='tea' else (.03640,.065)
        # White adhesive stock with dark EAN-8 bars. The slight X offset
        # keeps ink above the actual carton face; markings have no contact.
        box(b,'print_'+kind+'_paper',(x,0,z),(.00006,.0175,.009),'paper',**PRINT)
        code=bits(SKUS[name]);i=0
        while i<len(code):
            j=i+1
            while j<len(code) and code[j]==code[i]:j+=1
            if code[i]=='1':
                tall=i in (0,2,32,34,64,66)
                box(b,f'print_{kind}_bar_{i}',(x+.00011,(33.5-(i+j)/2)*.0004,z-(.0004 if tall else 0)),
                    (.00005,(j-i)*.0002,.0071 if tall else .0067),'ink',**PRINT)
            i=j
    # The original package remains available to the other demos.
    for e in list(a.findall('mesh')):
        if e.get('name','').startswith(('tea_c','coffee_c','tray_c')):a.remove(e)

if __name__=='__main__':
    tree=E.parse(ROOT/'scan.xml');install(tree.getroot(),ROOT/'assets')
    E.indent(tree,space='  ');tree.write(ROOT/'scan.xml',encoding='unicode')
    common=json.loads((ROOT/'manifest.json').read_text())
    next(b for b in common['scenes']['scan']['objects'] if b['name']=='order_tray')['position'][0]=-.32
    (ROOT/'manifest.json').write_text(json.dumps(common,indent=2)+'\n')
