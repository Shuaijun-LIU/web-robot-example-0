import {repeatPose} from './sceneLayouts.js';

const common={
  homeJoints:repeatPose([1.570796,-.785398,0,-2.356194,0,1.570796,.785398,255],4),
  camera:{position:[2.1,-2.1,2.6],fov:42},orbitTarget:[0,0,.24],
};
export const COOPERATIVE_WORKCELLS={
  scan:{...common,key:'frankaDemo3',sceneFile:'scan.xml',title:'Scan-to-collect checkout',
    camera:{position:[.89,-1.53,1.57],fov:41},orbitTarget:[-.055,-.015,.20],
    description:'Scan one tea and one coffee, pack them in separate bays, then slide the order to pickup.',
    roles:['Present each barcode','Read codes & dock reader','Pack verified items','Push tray to pickup'],
    note:'The receipt records the codes read from the cartons.'},
  pot:{...common,key:'frankaDemo4',sceneFile:'pot.xml',title:'Vegetable stock prep',
    camera:{position:[.80,-1.76,1.78],fov:41},orbitTarget:[-.025,.035,.18],
    description:'Load one carrot and one tomato, then carry the stockpot from the wooden trivet to the cold burner.',
    roles:['Carry the south handle','Load the carrot','Carry the north handle','Load the tomato'],
    note:'The burner stays off. Packing and placement are checked from physical contact.'},
  drawer:{...common,key:'frankaDemo5',sceneFile:'drawer.xml',title:'Guest welcome tray',
    camera:{position:[.80,-1.94,1.76],fov:41},orbitTarget:[0,-.015,.21],
    description:'Prepare a tea and coffee tray for one guest room. Leave a spare carton in each drawer.',
    roles:['Open & close tea drawer','Pick & pack one tea','Open & close coffee drawer','Pick & pack one coffee'],
    note:'The two pickers lift together, then take turns at the scale.'},
  insertion:{...common,key:'frankaDemo6',sceneFile:'insertion.xml',title:'Bench tool hanger assembly',
    camera:{position:[1.14,-1.53,1.26],fov:41},orbitTarget:[-.04,.025,.24],
    description:'Build a tool hanger, then check the free-standing hook against the height gauge.',
    roles:['Steady the socket','Turn & seat the hook','Present the loose hook','Dock the finished hanger'],
    note:'Final hook height: 285 ± 3 mm above the bench.'},
  relay:{...common,key:'frankaDemo7',sceneFile:'relay.xml',title:'Board offloading & palletizing',
    camera:{position:[1.55,-1.85,1.9],fov:42},orbitTarget:[0,.06,.24],
    description:'Lift the board from the roller bed, clear the end stops and center it on the shipping pallet.',
    roles:['Lift south edge','Carry east edge','Lift north edge','Carry west edge'],
    note:'Packing tolerance: 12 mm from pallet center.'},
};
export function cooperativeSceneForKey(key){
  return Object.entries(COOPERATIVE_WORKCELLS).find(([,scene])=>scene.key===key)?.[0]??null;
}
