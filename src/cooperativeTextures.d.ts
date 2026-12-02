import type {Scene} from 'three';
export function installCooperativeTextures(scene:Scene,model:unknown,fixtureFinishes?:boolean,pantryMaterials?:boolean,packing?:{finishes:Set<number>;pulp:Set<number>}):{count:number;dispose():void};
