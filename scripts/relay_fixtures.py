"""Tabletop panel handling hardware. Dimensions are metres from the table top."""
from xml.etree.ElementTree import SubElement


def numbers(values):
    return ' '.join(f'{v:.8g}' for v in values)


def part(body, name, shape, center, size, finish, **attributes):
    return SubElement(body, 'geom', name=name, type=shape, pos=numbers(center),
                      size=numbers(size), material='cell_' + finish, group='1',
                      friction='.8 .01 .001', **attributes)


def fixtures(asset, world):
    # Colours in linear RGB. The renderer reads the same PBR values as MJCF.
    finishes = {
        'enamel': ('.075 .143 .155', '.22', '.43'),
        'zinc': ('.54 .58 .59', '.56', '.32'),
        'axle': ('.25 .28 .29', '.5', '.28'),
        'urethane': ('.51 .25 .067', '.0', '.53'),
        'liner': ('.081 .077 .067', '.0', '.83'),
        'skid': ('.24 .29 .30', '.22', '.54'),
    }
    for name, (rgb, metallic, roughness) in finishes.items():
        SubElement(asset, 'material', name='cell_' + name, rgba=rgb+' 1',
                   metallic=metallic, roughness=roughness)

    bed = SubElement(world, 'body', name='panel_start', pos='0 -.05 .1')
    # Separate roller lanes leave an actual open channel for the north/south jaws.
    for side, sign in [('west', -1), ('east', 1)]:
        mid = sign * .098
        for pin, y in enumerate([-.239, -.195, -.151, -.107, -.063, -.019, .025, .069, .113]):
            part(bed, f'{side}_roll_{pin}', 'cylinder', (mid,y,.107), (.013,.052),
                 'zinc', euler='0 90 0')
            part(bed, f'{side}_axle_{pin}', 'cylinder', (mid,y,.107), (.0045,.061),
                 'axle', euler='0 90 0')
        for edge, x in [('in', mid-sign*.056), ('out',mid+sign*.056)]:
            part(bed, f'{side}_{edge}_rail', 'box', (x,-.063,.096), (.003,.195,.015), 'enamel')
        for end, y in [('front',-.221), ('back',.096)]:
            part(bed, f'{side}_{end}_tie', 'box', (mid,y,.076), (.059,.010,.005), 'enamel')
            part(bed, f'{side}_{end}_leg', 'box', (mid,y,.040), (.010,.010,.031), 'zinc')
            part(bed, f'{side}_{end}_foot', 'cylinder', (mid,y,.0045), (.017,.0045), 'liner')

    # A bolted cross-member and two resilient end stops retain boards at
    # the end of the bed. The low centre admits the north gripper.
    cross = SubElement(world, 'body', name='barrier_1', pos='0 .16 .1')
    part(cross, 'stop_crossmember', 'box', (0,0,.028), (.120,.009,.014), 'enamel')
    for i, x in [(0,-.10),(2,.10)]:
        post = SubElement(world, 'body', name=f'barrier_{i}', pos=numbers((x,.16,.1)))
        part(post,f'stop_{i}_shoe','box',(0,0,.006),(.03,.022,.006),'zinc')
        part(post,f'stop_{i}_stem','cylinder',(0,0,.049),(.011,.037),'axle')
        part(post,f'stop_{i}_bearing','cylinder',(0,0,.090),(.015,.004),'zinc')
        part(post,f'stop_{i}_bumper','cylinder',(0,0,.120),(.016,.026),'urethane')
        part(post,f'stop_{i}_cap','cylinder',(0,0,.148),(.010,.002),'axle')
        for j, off in enumerate([-.023,.023]):
            part(post,f'stop_{i}_bolt_{j}','cylinder',(off,0,.014),(.0035,.002),'axle')

    pallet = SubElement(world, 'body', name='panel_output', pos='0 .38 .1')
    # Three bent-metal runners and open fork channels carry the lined deck.
    for i,x in enumerate([-.11,0,.11]):
        part(pallet,f'skid_{i}_sole','box',(x,0,.005),(.017,.100,.005),'skid')
        for j,y in enumerate([-.076,0,.076]):
            part(pallet,f'skid_{i}_riser_{j}','box',(x,y,.049),(.012,.017,.039),'skid')
        part(pallet,f'skid_{i}_longeron','box',(x,0,.094),(.016,.100,.006),'zinc')
    for i,y in enumerate([-.080,-.040,0,.040,.080]):
        part(pallet,f'deck_{i}','box',(0,y,.106),(.135,.017,.006),'skid')
        part(pallet,f'deck_{i}_rubber','box',(0,y,.116),(.127,.015,.004),'liner')
