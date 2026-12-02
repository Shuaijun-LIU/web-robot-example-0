import {useEffect,useRef} from 'react';
import {useThree,useFrame} from '@react-three/fiber';
import {findGeomByName,findSensorByName,useBeforePhysicsStep,useMujoco} from 'mujoco-react';
import * as THREE from 'three';

// Attach ink to the glass mesh itself: the display follows the renderer's
// world convention and its real physical face (no second floating panel).
export function PantryScaleDisplay({tareGrams}:{tareGrams?:number}){
  const {scene}=useThree(),{status,mjModelRef,mjDataRef}=useMujoco();
  const display=useRef<{draw:(value:string)=>void;address:number;factor:number;alpha:number;gross:number|null;sampleTime:number}|null>(null);
  const last=useRef(-Infinity);
  useEffect(()=>{
    const m=mjModelRef?.current;
    if(status!=='ready'||!m)return;
    const glass=findGeomByName(m,'scale_lcd_glass'),sensor=findSensorByName(m,'service_load');
    if(glass<0||sensor<0)return;
    const canvas=document.createElement('canvas');canvas.width=384;canvas.height=116;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
    const geometry=new THREE.PlaneGeometry(2*m.geom_size[3*glass]*.96,2*m.geom_size[3*glass+1]*.88);
    const material=new THREE.MeshBasicMaterial({map:tex,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1});
    const screen=new THREE.Mesh(geometry,material);screen.position.z=m.geom_size[3*glass+2]+.00005;
    let previous='';
    const draw=(value:string)=>{
      if(value===previous)return;previous=value;
      ctx.fillStyle='#b1b8a1';ctx.fillRect(0,0,384,116);
      ctx.fillStyle='#25362b';ctx.textAlign='left';ctx.font='bold 16px sans-serif';ctx.fillText('NET',16,24);
      ctx.textAlign='right';ctx.font='bold 72px monospace';ctx.fillText(value,336,92);
      ctx.font='24px monospace';ctx.fillText('g',368,90);tex.needsUpdate=true;
    };
    draw('—');last.current=-Infinity;
    const frame=requestAnimationFrame(()=>{
      scene.traverse(obj=>{
        if(obj.userData.geomID===glass && (obj as THREE.Mesh).isMesh&&!screen.parent)obj.add(screen);
      });
      display.current={draw,address:m.sensor_adr[sensor]+2,factor:1000/Math.abs(m.opt.gravity[2]),alpha:-Math.expm1(-m.opt.timestep/.05),gross:null,sampleTime:-Infinity};
    });
    return ()=>{cancelAnimationFrame(frame);display.current=null;screen.removeFromParent();geometry.dispose();material.dispose();tex.dispose();};
  },[scene,status,mjModelRef]);
  useBeforePhysicsStep((_m,d)=>{
    const lcd=display.current;if(!lcd||lcd.sampleTime===d.time)return;
    const grams=d.sensordata[lcd.address]*lcd.factor;
    lcd.gross=lcd.gross===null||d.time<lcd.sampleTime?grams:lcd.gross+lcd.alpha*(grams-lcd.gross);
    lcd.sampleTime=d.time;
  });
  useFrame(()=>{
    const lcd=display.current,d=mjDataRef?.current;if(!lcd||!d)return;
    if(d.time>=last.current&&d.time-last.current<.1)return;last.current=d.time;
    const n=tareGrams===undefined||lcd.gross===null?NaN:Math.round(lcd.gross-tareGrams);
    lcd.draw(Number.isFinite(n)?(Math.abs(n)>9999?'OL':String(n)):'—');
  });
  return null;
}
