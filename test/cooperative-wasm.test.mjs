import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import loadMujoco from 'mujoco-js';
import {CooperativeMotionRuntime} from '../src/CooperativeMotionRuntime.js';
import {checkCooperativeGate} from '../src/cooperativeMotion.js';
import {RelayContactAudit,geomBounds} from './helpers/relay-contact-audit.mjs';
import {OBJLoader} from 'three/examples/jsm/loaders/OBJLoader.js';
import {MeshBVH} from 'three-mesh-bvh';
import {Vector3} from 'three';

for(const scene of ['scan','pot'])test(`${scene} complete cooperative cycle uses physical grasps and support`,async()=>{
  const root=resolve('public/assets/franka-cooperative');
  const p=JSON.parse(readFileSync(`${root}/${scene}-motion.json`,'utf8'));
  const mj=await loadMujoco();mj.FS.mkdir('/cell');
  function mount(dir){for(const e of readdirSync(dir,{withFileTypes:true})){
    const path=resolve(dir,e.name),dest='/cell/'+relative(root,path);
    if(e.isDirectory()){mj.FS.mkdir(dest);mount(path);}else mj.FS.writeFile(dest,readFileSync(path));
  }}mount(root);
  const m=mj.MjModel.loadFromXML(`/cell/${scene}.xml`),d=new mj.MjData(m);
  const id=(type,name)=>mj.mj_name2id(m,mj.mjtObj[type].value,name),find={body:n=>id('mjOBJ_BODY',n),joint:n=>id('mjOBJ_JOINT',n),module:mj};
  for(let a=0;a<4;a++){
    d.ctrl.set([...p.initialJoints,255],a*8);
    for(let j=0;j<7;j++)d.qpos[m.jnt_qposadr[find.joint(`r${a}_joint${j+1}`)]]=p.initialJoints[j];
  }
  const settleTicks=Number(process.env.COOPERATIVE_SETTLE_TICKS??500);
  assert.ok(Number.isInteger(settleTicks)&&settleTicks>=0&&settleTicks<=10000);
  mj.mj_forward(m,d);for(let i=0;i<settleTicks;i++)mj.mj_step(m,d);
  const r=new CooperativeMotionRuntime(p,find);r.start(m,d);
  try {
    const ticks=Math.ceil(p.phases.reduce((s,p)=>s+p.duration+(p.settleTimeout??0),0)/.002)+20;
    const evidence={carrySamples:0,maxCarryTiltDeg:0,minTravelHeight:Infinity,maxIngredientRadius:0,visibleGripDistance:{},visibleSamples:{}};
    const sources=scene==='pot'?[['cooking_pot','pot'],['tomato','tomato'],['carrot','carrot']]:[['tea_box','tea'],['coffee_box','coffee'],['scanner','scanner'],['order_tray','tray']];
    const audits=sources.map(([name,asset])=>{
      const geometry=new OBJLoader().parse(readFileSync(resolve(root,'assets',asset+'-visual-0.obj'),'utf8')).children[0].geometry;
      return {name,geometry,bvh:new MeshBVH(geometry),audit:new RelayContactAudit(m,d,find.body(name),r.refs.fingers)};
    });
    const point=new Vector3();
    const checkout={reads:[],pushTicks:0,openContactTicks:0,maxVisibleGapMm:0,firstY:null,lastY:null};
    const bottom=scene==='scan'?readFileSync(resolve(root,'assets/tray-visual-0.obj'),'utf8').split('\n').filter(s=>s.startsWith('v ')).map(s=>s.trim().split(/\s+/).slice(1,4).map(Number)).filter(v=>v[2]<.003):[];
    const runners=scene==='scan'?['packing','dispatch_lane','dispatch'].flatMap(n=>[-1,1].map(i=>geomBounds(m,d,id('mjOBJ_GEOM',n+'_runner'+i)))):[];
    for(let tick=0;tick<ticks&&r.state.phase==='running';tick++){
      r.step(m,d);
      if(scene==='scan'&&r.state.label.startsWith('Inspect ')&&r.phaseTime>.30&&!checkout.reads.some(x=>x.phase===r.state.label)){
        const g=p.phases[r.state.stage].gates[0],o=r.observeGate(m,d,g);
        assert.equal(checkCooperativeGate(g,o),null);
        const other=g.object==='tea_box'?'coffee_box':'tea_box';
        assert.equal(checkCooperativeGate({...g,expectedSku:other==='tea_box'?'25031010':'25031027'},o),'unreadable-or-wrong-SKU');
        // Counterfactual only: another package obscures the printed face;
        // the target and reader remain in exactly the same world poses.
        const scratch=new mj.MjData(m);
        try{
          scratch.qpos.set(d.qpos);
          const a=m.jnt_qposadr[find.joint(other+'_free')],b=m.jnt_qposadr[find.joint(g.object+'_free')];
          scratch.qpos.set(d.qpos.slice(b,b+7),a);scratch.qpos[a]+=.024;
          mj.mj_forward(m,scratch);
          const blocked=r.observeGate(m,scratch,g);
          assert.ok(Math.abs(o.distance-blocked.distance)<.0001);
          assert.equal(checkCooperativeGate(g,blocked),'unreadable-or-wrong-SKU');
          checkout.reads.push({phase:r.state.label,code:o.decodedSku,standoffMm:1000*o.distance,occludedCode:blocked.decodedSku});
        }finally{scratch.delete();}
      }
      if(scene==='scan'&&r.state.label==='Arm 4 push loaded tray to dispatch'){
        const tray=find.body('order_tray'),contacts=r.touching.get(tray);
        checkout.pushTicks++;
        if(!['packing','dispatch_lane','dispatch'].some(n=>contacts?.has(find.body(n)))){
          checkout.openContactTicks++;
          // True upper bound on clearance: use actual underside vertices whose
          // horizontal projection falls on a runner, not the body origin/AABB.
          let gap=Infinity;
          for(const v of bottom){
            const xyz=[0,1,2].map(j=>d.xpos[tray*3+j]+v.reduce((s,x,k)=>s+x*d.xmat[tray*9+3*j+k],0));
            for(const [lo,hi] of runners)if(xyz[0]>=lo[0]&&xyz[0]<=hi[0]&&xyz[1]>=lo[1]&&xyz[1]<=hi[1])gap=Math.min(gap,xyz[2]-hi[2]);
          }
          checkout.maxVisibleGapMm=Math.max(checkout.maxVisibleGapMm,gap*1000);
        }
        checkout.lastY=d.xpos[tray*3+1];checkout.firstY??=checkout.lastY;
      }
      if(scene==='pot'&&r.state.label==='Carry loaded pot from trivet to hob'){
        const pot=find.body('cooking_pot');evidence.carrySamples++;
        evidence.maxCarryTiltDeg=Math.max(evidence.maxCarryTiltDeg,180/Math.PI*Math.acos(Math.max(-1,Math.min(1,d.xmat[pot*9+8]))));
        evidence.minTravelHeight=Math.min(evidence.minTravelHeight,d.xpos[pot*3+2]);
        for(const obj of ['carrot','tomato']){
          const {relative}=r.observeGate(m,d,{type:'inside',object:obj,container:'cooking_pot'});
          evidence.maxIngredientRadius=Math.max(evidence.maxIngredientRadius,Math.hypot(relative[0],relative[1]));
          assert.ok(relative[2]>.008&&relative[2]<.100);
        }
        const touches=r.touching.get(pot)??new Set();
        assert.ok(!touches.has(find.body('cold_hob'))&&!touches.has(find.body('pot_pad')),'pot must clear both surfaces in transit');
        assert.ok([0,2].every(a=>r.grasp(d,'cooking_pot',a).fingerContacts>0),'both handles must remain supported');
      }
      if(tick%25===0)for(const x of audits){
        x.audit.update(m,d);
        for(const c of x.audit.currentPoints){
          const gap=x.bvh.closestPointToPoint(point.fromArray(c.point),{}).distance;
          evidence.visibleGripDistance[x.name]=Math.max(evidence.visibleGripDistance[x.name]??0,gap);
          evidence.visibleSamples[x.name]=(evidence.visibleSamples[x.name]??0)+1;
        }
      }
      mj.mj_step(m,d);
    }
    for(const x of audits)x.geometry.dispose();
    assert.equal(r.state.phase,'complete',JSON.stringify({state:r.state,history:r.history.at(-1),metrics:r.metrics}));
    assert.equal(r.history.length,p.phases.length);
    if(scene==='scan'){
      assert.deepEqual(r.state.readSkus,['25031010','25031027']);
      assert.equal(checkout.reads.length,2);
      assert.ok(checkout.pushTicks>3000&&checkout.maxVisibleGapMm<.75&&checkout.firstY-checkout.lastY>.38,JSON.stringify(checkout));
      checkout.maxContactToVisibleMm=Object.fromEntries(Object.entries(evidence.visibleGripDistance).map(([key,v])=>[key,v*1000]));
      checkout.contactSamples=evidence.visibleSamples;
      assert.ok(audits.every(x=>checkout.contactSamples[x.name]>25));
      assert.ok(audits.every(x=>checkout.maxContactToVisibleMm[x.name]<2.5),JSON.stringify(checkout));
    }
    else assert.ok(p.phases.some(p=>p.carry.filter(c=>c.object==='cooking_pot').length===2&&p.gates.some(g=>g.type==='height')),'pot must be physically lifted by both arms');
    for(const object of scene==='scan'?['tea_box','coffee_box']:['carrot','tomato'])assert.ok(p.phases.at(-1).gates.some(g=>g.type==='inside'&&g.object===object));
    assert.ok(p.phases.at(-1).gates.some(g=>g.type==='home'));
    assert.ok(r.metrics.maxForbiddenPenetration<=.001);
    if(scene==='pot'){
      assert.ok(r.metrics.maxForbiddenPenetration<1e-6);
      assert.ok(evidence.carrySamples>2000&&evidence.minTravelHeight>.14&&evidence.maxCarryTiltDeg<5&&evidence.maxIngredientRadius<.075,JSON.stringify(evidence));
      assert.ok(audits.every(x=>evidence.visibleSamples[x.name]>100));
      assert.ok(audits.every(x=>evidence.visibleGripDistance[x.name]<.0008),'finger contacts must correspond to the visible handles and food');
      const potVisual=Array.from(m.geom_bodyid).findIndex((b,g)=>b===find.body('cooking_pot')&&m.geom_group[g]===2);
      const plate=id('mjOBJ_GEOM','burner_surface');
      evidence.visibleBottomGapMm=(geomBounds(m,d,potVisual)[0][2]-geomBounds(m,d,plate)[1][2])*1000;
      assert.ok(Math.abs(evidence.visibleBottomGapMm)<.35,`pot base/glass gap: ${evidence.visibleBottomGapMm} mm`);
      // Counterexample (test fixture only): move the whole packed pot 22 mm
      // across the same burner. Actual support and food custody still hold.
      const final=p.phases.at(-1).gates;
      for(const name of ['cooking_pot','carrot','tomato'])d.qpos[m.jnt_qposadr[find.joint(name+'_free')]]+=.022;
      mj.mj_forward(m,d);for(let i=0;i<500;i++)mj.mj_step(m,d);r.contacts(m,d);
      for(const g of final){
        const reason=checkCooperativeGate(g,r.observeGate(m,d,g));
        if(g.container==='cold_hob'){
          assert.equal(reason,'outside-destination');
          evidence.rejectedOffsetMm=1000*Math.hypot(...r.observeGate(m,d,g).relative.slice(0,2));
        }else assert.equal(reason,null,JSON.stringify(g));
      }
    }
    mkdirSync('artifacts/reports',{recursive:true});
    writeFileSync(`artifacts/reports/cooperative-${scene}-wasm${settleTicks===500?'':`-settle-${settleTicks}`}.json`,JSON.stringify({success:true,engine:mj.mj_versionString(),settleTicks,state:r.state,time:r.time,metrics:r.metrics,evidence:scene==='pot'?evidence:checkout,history:r.history},null,2)+'\n');
  }finally{d.delete();m.delete();}
});
