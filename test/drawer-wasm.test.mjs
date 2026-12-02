import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {drawerEngine} from './helpers/drawer-engine.mjs';
import {CooperativeMotionRuntime} from '../src/CooperativeMotionRuntime.js';
import {checkCooperativeGate} from '../src/cooperativeMotion.js';
import {RelayContactAudit} from './helpers/relay-contact-audit.mjs';
import {OBJLoader} from 'three/examples/jsm/loaders/OBJLoader.js';
import {MeshBVH} from 'three-mesh-bvh';
import {Vector3} from 'three';

test('four arms physically open, retrieve, kit, close and release both drawers',async()=>{
  const path='public/assets/franka-cooperative/drawer-motion.json';assert.ok(existsSync(path),'complete drawer motion not exported');
  const p=JSON.parse(readFileSync(path)),{mj,m,d,find}=await drawerEngine();
  try{
    const extraSettleTicks=Number(process.env.DRAWER_EXTRA_SETTLE_TICKS??0);
    assert.ok(Number.isInteger(extraSettleTicks)&&extraSettleTicks>=0&&extraSettleTicks<=10000);
    for(let i=0;i<extraSettleTicks;i++)mj.mj_step(m,d);
    const r=new CooperativeMotionRuntime(p,find);r.start(m,d);
    const before=Array.from(d.qpos);r.step(m,d);assert.deepEqual(Array.from(d.qpos),before);
    const budget=Math.ceil(p.phases.reduce((s,p)=>s+p.duration+(p.settleTimeout??0),0)/.002)+10;
    const reserveGates=p.phases.at(-1).gates.filter(g=>g.object?.startsWith('reserve_'));
    assert.equal(reserveGates.length,2);
    const localXY=reserveGates.map(g=>r.observeGate(m,d,g).relative.slice(0,2));
    const point=new Vector3(),audits=['tea','coffee'].map((product,k)=>{
      const mesh=new OBJLoader().parse(readFileSync(`public/assets/franka-cooperative/assets/${product}-visual-0.obj`,'utf8')).children[0].geometry;
      const arm=[1,3][k],name=product+'_box';
      return {name,arm,mesh,bvh:new MeshBVH(mesh),audit:new RelayContactAudit(m,d,find.body(name),[r.refs.fingers[arm]])};
    });
    const evidence={maxReserveDrift:0,visibleContactSamples:0,maxVisibleContactGap:0,simultaneousHeldSeconds:0};
    for(let i=0;i<budget&&r.state.phase==='running';i++){
      r.step(m,d);
      for(const [k,g] of reserveGates.entries()){
        const o=r.observeGate(m,d,g),touch=r.touching.get(find.body(g.object))??[];
        assert.ok(![...touch].some(b=>r.refs.robots.has(b)),'No arm may brush the spare stock');
        const drift=Math.hypot(...localXY[k].map((v,j)=>v-o.relative[j]));
        evidence.maxReserveDrift=Math.max(evidence.maxReserveDrift,drift);
        assert.ok(drift<.003,'spare carton displaced relative to its own drawer');
      }
      if(audits.every(x=>r.grasp(d,x.name,x.arm).bilateral))evidence.simultaneousHeldSeconds+=m.opt.timestep;
      if(i%20===0)for(const x of audits){
        x.audit.update(m,d);
        for(const c of x.audit.currentPoints){
          const gap=x.bvh.closestPointToPoint(point.fromArray(c.point),{}).distance;
          evidence.maxVisibleContactGap=Math.max(evidence.maxVisibleContactGap,gap);evidence.visibleContactSamples++;
          assert.ok(gap<.0015,`Finger contact too far from visible ${x.name}: ${gap} m`);
        }
      }
      mj.mj_step(m,d);
    }
    for(const x of audits)x.mesh.dispose();
    assert.equal(r.state.phase,'complete',JSON.stringify({state:r.state,last:r.history.at(-1),metrics:r.metrics}));
    for(const [prefix,arm] of [['south',0],['north',2]]){
      assert.ok(p.phases.some(p=>p.gates.some(g=>g.type==='grasp'&&g.object===`${prefix}_handle`&&g.arm===arm)));
      assert.ok(r.history.some(h=>{
        const phase=p.phases.find(phase=>phase.name===h.phase);
        return phase.gates.some((gate,i)=>gate.type==='joint-range'&&gate.joint===`${prefix}_slide`&&h.observations[i]?.position<-.175);
      }),`${prefix} drawer was actually opened`);
      assert.ok(Math.abs(d.qpos[m.jnt_qposadr[find.joint(`${prefix}_slide`)]])<.006);
    }
    for(const [box,arm,sign] of [['tea_box',1,1],['coffee_box',3,-1]]){
      assert.ok(p.phases.some(p=>p.gates.some(g=>g.type==='grasp'&&g.object===box&&g.arm===arm)));
      assert.ok(sign*d.xpos[find.body(box)*3]>.02,'correct product in its own tray slot');
      assert.equal(r.observeGate(m,d,{type:'released',object:box}).fingerContacts,0);
      assert.equal(r.observeGate(m,d,{type:'support',object:box,body:'order_tray'}).supported,true);
    }
    assert.ok(r.metrics.maxForbiddenPenetration<1e-6,'nominal path clears robot/fixture surfaces');
    assert.equal(r.metrics.maxLimitedContactPenetration,0);
    assert.ok(evidence.visibleContactSamples>100);assert.ok(evidence.simultaneousHeldSeconds>5);
    const weightGate={type:'net-load',grams:190,toleranceGrams:4};
    const weights=r.history.flatMap(h=>h.observations).filter(o=>o.stable!==undefined);
    assert.equal(weights.length,4);assert.ok(weights.every(o=>o.stable));
    assert.deepEqual(weights.map(o=>Math.round(o.netGrams)),[0,90,190,190]);
    assert.equal(Math.round(weights[0].grossGrams),350);
    assert.ok(checkCooperativeGate(weightGate,weights[1]),'actual tea-only load must fail the complete order');
    assert.ok(reserveGates.every(g=>!checkCooperativeGate(g,r.observeGate(m,d,g))));
    assert.equal(r.observeGate(m,d,{type:'home'}).error<.025,true);
    writeFileSync(`artifacts/reports/cooperative-drawer-wasm${extraSettleTicks?`-extra-settle-${extraSettleTicks}`:''}.json`,JSON.stringify({success:true,engine:mj.mj_versionString(),extraSettleTicks,state:r.state,time:r.time,metrics:r.metrics,evidence,history:r.history},null,2)+'\n');
  }finally{d.delete();m.delete()}
});
