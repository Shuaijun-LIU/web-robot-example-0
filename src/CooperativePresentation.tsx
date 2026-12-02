import {useEffect} from 'react';
import {useThree} from '@react-three/fiber';
import {getName,useMujoco} from 'mujoco-react';
import {installCooperativeTextures} from './cooperativeTextures.js';

export function CooperativePresentation({fixtureFinishes=false,pantryMaterials=false,eggPacking=false}:{fixtureFinishes?:boolean;pantryMaterials?:boolean;eggPacking?:boolean}) {
  const {scene}=useThree(),{status,mjModelRef}=useMujoco();
  useEffect(()=>{
    if(status!=='ready'||!mjModelRef.current)return;
    let installed:ReturnType<typeof installCooperativeTextures>|undefined;
    const frame=requestAnimationFrame(()=>{
      const model=mjModelRef.current;if(!model)return;
      const packing=eggPacking?{finishes:new Set<number>(),pulp:new Set<number>()}:undefined;
      if(packing)for(let i=0;i<model.nmat;i++){
        const n=getName(model,(model.name_matadr as Int32Array)[i]);
        if(n.startsWith('pack_')||n.startsWith('shell_'))packing.finishes.add(i);
        if(n==='pack_pulp'||n==='pack_apron')packing.pulp.add(i);
      }
      installed=installCooperativeTextures(scene,model,fixtureFinishes,pantryMaterials,packing);
      document.documentElement.dataset.cooperativeTextures=String(installed.count);
    });
    return ()=>{cancelAnimationFrame(frame);installed?.dispose();delete document.documentElement.dataset.cooperativeTextures;};
  },[scene,status,mjModelRef,fixtureFinishes,pantryMaterials,eggPacking]);
  return null;
}
