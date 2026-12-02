import {useState,type ReactNode} from 'react';
import type {SortingState} from './eggSorting.js';
import {EGG_SORTING_LAYOUT} from './eggSortingLayout.js';

const classes=['Ivory','Brown','Pale green','Cream'];
const trays=[[-.4,-.4],[.4,-.4],[.4,.4],[-.4,.4]];
const swatches=['#e1d6b9','#a4714c','#afc2a8','#c6a77e'];

/** Presentation only: no task clock, actuator or object state is changed here. */
export function EggSortingPanel({state,paused,canRun,onRun,children}:{
  state:SortingState;paused:boolean;canRun:boolean;onRun:()=>void;children:ReactNode;
}){
  const [expanded,setExpanded]=useState(true);
  const completed=state.counts.reduce((sum,n)=>sum+n,0);
  const waiting=state.phase==='running'&&state.arms.some(label=>label.startsWith('Waiting'));
  return <aside aria-label="Egg sorting scene review" className="egg-sorting-panel">
    <header>
      <strong>Egg packing station</strong>
      <button type="button" className="egg-sorting-panel__toggle" aria-expanded={expanded}
        aria-controls="egg-sorting-details" aria-label={expanded?'Collapse sorting details':'Expand sorting details'}
        onClick={()=>setExpanded(value=>!value)}>{expanded?'−':'+'}</button>
    </header>
    <div className="egg-sorting-panel__subtitle">Pack one carton of four per shell colour.</div>
    <button type="button" className="egg-sorting-panel__run" disabled={!canRun} onClick={onRun}>Run four-arm sorting</button>
    <progress aria-label="Completed eggs" max={16} value={completed}/>
    <div role="status">{state.label}</div>
    {paused&&<div className="egg-sorting-panel__notice">Paused · simulation and task clock are stopped</div>}
    {state.reason&&<div role="alert" className="egg-sorting-panel__error">{state.reason} · Reset to retry</div>}
    <div id="egg-sorting-details" hidden={!expanded}>
      <div className="egg-sorting-panel__arms">
        {state.arms.map((label,a)=><div className="egg-sorting-panel__arm" key={a}>
          <div><strong>Arm {a+1}</strong><span>{state.counts[a]} / 4</span></div>
          <button className="egg-sorting-panel__view" type="button" aria-label={`Inspect ${classes[a]} carton`} onClick={()=>{
            const [x,y]=trays[a];window.robotDemo?.setInspectionCamera([x+.18,y-.25,.46],[x,y,.133]);
          }}><i style={{background:swatches[a]}}/>{classes[a]}</button>
          <div className="egg-sorting-panel__phase">{state.phase==='error'?'Stopped':label}</div>
        </div>)}
      </div>
      {waiting&&<p className="egg-sorting-panel__hint">Waiting arms yield the shared pickup path; other arms keep working.</p>}
      {state.inspection&&<output aria-label="Carton inspection">All pockets supported · maximum tilt {state.inspection.worstTiltDeg.toFixed(1)}° · maximum offset {state.inspection.worstOffsetMm.toFixed(1)} mm</output>}
      <div className="egg-sorting-panel__views" role="group" aria-label="Workstation views">
        <button onClick={()=>window.robotDemo?.setInspectionCamera(EGG_SORTING_LAYOUT.camera.position,EGG_SORTING_LAYOUT.orbitTarget)}>Overview</button>
        <button onClick={()=>window.robotDemo?.setInspectionCamera([.37,-.60,.68],[0,0,.135])}>Mixed crate</button>
      </div>
      {children}
    </div>
  </aside>;
}
