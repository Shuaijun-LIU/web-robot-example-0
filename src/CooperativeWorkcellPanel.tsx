import {COOPERATIVE_WORKCELLS} from './cooperativeWorkcells.js';
import type {CooperativeScene} from './cooperativeWorkcells.js';
import type {CooperativeState} from './cooperativeMotion.js';

export function CooperativeWorkcellPanel({scene,state,ready,paused,onRun}:{scene:CooperativeScene;state:CooperativeState;ready:boolean;paused:boolean;onRun:()=>void}) {
  const cell=COOPERATIVE_WORKCELLS[scene];
  return <aside className={`cooperative-panel${['scan','relay','drawer','pot'].includes(scene)?' cooperative-panel--compact':''}`} aria-label={cell.title}>
    <h2>{cell.title}</h2>
    <p>{cell.description}</p>
    <ol>{cell.roles.map((role,i)=><li key={role}><strong>Arm {i+1}</strong><span>{role}</span></li>)}</ol>
    {scene==='scan'&&<div className="pantry-ticket">
      <span>CLICK &amp; COLLECT · ORDER 03</span>
      <output aria-label="Checkout receipt">Tea · {state.readSkus?.[0]??'awaiting scan'}<br/>Coffee · {state.readSkus?.[1]??'awaiting scan'}</output>
    </div>}
    {scene==='drawer'&&<div className="pantry-ticket">
      <span>ROOM SERVICE · ORDER 05</span><div>1 tea + 1 coffee <b>190 g</b></div>
      <output aria-label="Verified scale reading">{state.scale?`Last stable net · ${Math.round(state.scale.netGrams)} g`:'Empty tray · tare pending'}</output>
    </div>}
    <button className="cooperative-panel__play" disabled={!ready||state.phase!=='ready'} onClick={onRun}>Play task</button>
    <p role="status">{state.label}{paused?' · Paused':''}</p>
    {state.reason&&<p className="cooperative-panel__error">{state.reason}. {state.active?'Reset to restore manual control.':'Manual scene inspection remains available.'}</p>}
    <small>{cell.note}</small>
    {scene==='scan'&&<div className="hanger-views checkout-views" role="group" aria-label="Inspection views">
      <button disabled={!ready} onClick={()=>window.robotDemo?.setInspectionCamera(cell.camera.position,cell.orbitTarget)}>Overview</button>
      <button disabled={!ready} onClick={()=>window.robotDemo?.setInspectionCamera([.30,-.66,.50],[-.09,-.28,.15])}>Intake</button>
      <button disabled={!ready} onClick={()=>window.robotDemo?.setInspectionCamera([.29,-.39,.46],[.072,-.10,.285])}>Reader</button>
      <button disabled={!ready} onClick={()=>window.robotDemo?.setInspectionCamera([.05,-.54,.62],[-.31,-.11,.13])}>Pickup</button>
    </div>}
    {scene==='pot'&&state.burnerOffsetMm!==undefined&&<output aria-label="Burner placement">Both ingredients aboard · {state.burnerOffsetMm.toFixed(1)} mm off center</output>}
    {scene==='pot'&&<div className="hanger-views" role="group" aria-label="Inspection views">
      <button disabled={!ready} onClick={()=>window.robotDemo?.setInspectionCamera(cell.camera.position,cell.orbitTarget)}>Overview</button>
      <button disabled={!ready} onClick={()=>window.robotDemo?.setInspectionCamera([.29,-.34,.84],[0,0,.20])}>Pot</button>
      <button disabled={!ready} onClick={()=>window.robotDemo?.setInspectionCamera([.23,-.27,.86],[-.158,.104,.17])}>Burner</button>
    </div>}
    {scene==='insertion'&&state.phase==='complete'&&state.datumHeightMm!==undefined&&
      <output aria-label="Height gauge reading">Gauge passed · {state.datumHeightMm.toFixed(2)} mm</output>}
    {scene==='drawer'&&<div className="hanger-views" role="group" aria-label="Inspection views">
      <button disabled={!ready} onClick={()=>window.robotDemo?.setInspectionCamera(cell.camera.position,cell.orbitTarget)}>Overview</button>
      <button disabled={!ready} onClick={()=>window.robotDemo?.setInspectionCamera([.67,-.76,.73],[.32,-.17,.17])}>Stock</button>
      <button disabled={!ready} onClick={()=>window.robotDemo?.setInspectionCamera([.23,-.63,.60],[0,-.045,.15])}>Order</button>
    </div>}
    {scene==='insertion'&&<div className="hanger-views" role="group" aria-label="Inspection views">
      <button disabled={!ready} onClick={()=>window.robotDemo?.setInspectionCamera(cell.camera.position,cell.orbitTarget)}>Overview</button>
      <button disabled={!ready} onClick={()=>window.robotDemo?.setInspectionCamera([-.57,-.18,.51],[0,-.015,.285])}>Socket</button>
      <button disabled={!ready} onClick={()=>window.robotDemo?.setInspectionCamera([-.3875,-.79,.385],[-.3875,0,.385])}>Gauge</button>
    </div>}
  </aside>;
}
