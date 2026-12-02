import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

// Software WebGL only; never initializes an NVIDIA renderer.
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_EXECUTABLE,
  args:['--disable-gpu','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
page.on('pageerror',e=>errors.push(String(e)));await page.routeWebSocket(/.*/,s=>s.close());
let result;
try{
  const program=JSON.parse(await readFile('public/assets/franka-cooperative/drawer-motion.json','utf8'));
  await page.goto(process.env.SCENE_URL??'http://127.0.0.1:4185/',{waitUntil:'domcontentloaded',timeout:120000});
  const selector=page.locator('select').filter({has:page.locator('option').filter({hasText:/^Franka Demo1$/})});
  await selector.selectOption({label:'Franka Demo5'});
  await page.waitForFunction(()=>document.documentElement.dataset.sceneKey==='frankaDemo5'&&document.documentElement.dataset.sceneStatus==='ready',null,{timeout:120000});
  await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent==='Play task'&&!b.disabled));
  await page.getByLabel('IK gizmo',{exact:true}).evaluate(e=>{if(e.checked)e.click();});
  const view=async name=>{
    await page.getByRole('button',{name,exact:true}).click();
    await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
  };
  const shot=async name=>page.screenshot({path:`artifacts/screenshots/pantry-${name}-2026-12-02.png`});
  await view('Overview');await shot('layout');
  await page.getByRole('button',{name:'Play task',exact:true}).click();
  await page.waitForFunction(()=>window.cooperativeMotion?.time>1);
  await page.getByLabel('paused',{exact:true}).evaluate(e=>{if(!e.checked)e.click();});
  await page.waitForTimeout(200);
  const paused=await page.evaluate(()=>window.cooperativeMotion.time);await page.waitForTimeout(400);
  assert.equal(await page.evaluate(()=>window.cooperativeMotion.time),paused);
  const advance=async stop=>page.evaluate(async ({stop,program})=>{
    const end=stop?program.phases.findIndex(p=>p.name===stop):program.phases.length-1;
    if(end<0)throw new Error('Unknown inspection phase: '+stop);
    const until=performance.now()+300000;
    while(performance.now()<until){
      const r=window.cooperativeMotion;
      if(r.state.phase!=='running'||r.state.stage>end)break;
      const remaining=program.phases.slice(r.state.stage,end+1).reduce((s,p)=>s+p.duration,0)-r.phaseTime;
      const n=Math.min(1000,Math.max(1,Math.ceil(remaining/.002))),start=r.time;
      if(!r.stepInspection(n))throw new Error('Inspection step rejected');
      do {await new Promise(ok=>requestAnimationFrame(ok));}
      while(window.cooperativeMotion.time<start+(n-1)*.002-1e-7&&window.cooperativeMotion.state.phase==='running'&&performance.now()<until);
    }
    const {stepInspection,...state}=window.cooperativeMotion;return state;
  },{stop,program});
  for(const [phase,camera,file] of [
    ['Open: drawer operators return home','Stock','stock'],
    ['Pinch both ordered cartons','Overview','pick'],
    ['Weigh tea portion','Order','tea']
  ]){
    result=await advance(phase);
    assert.equal(result.history.at(-1)?.phase,phase,JSON.stringify(result.state));
    await view(camera);await shot(file);
  }
  result=await advance(null);
  assert.equal(result.state.phase,'complete');assert.equal(result.history.length,program.phases.length);
  assert.ok(result.metrics.maxForbiddenPenetration<1e-6);
  const diagnostics=await page.evaluate(()=>window.robotDemo.getPhysicsDiagnostics());
  assert.ok(diagnostics.warnings.every(w=>w.count===0));
  assert.equal(await page.getByLabel('Verified scale reading').innerText(),'Last stable net · 190 g');
  await view('Overview');await shot('complete');await view('Order');await shot('scale');
  await page.getByRole('button',{name:'reset',exact:true}).click();
  await page.waitForFunction(()=>!window.cooperativeMotion);
  assert.equal(await page.getByLabel('Verified scale reading').innerText(),'Empty tray · tare pending');
  await page.getByLabel('paused',{exact:true}).evaluate(e=>{if(e.checked)e.click();});
  await selector.selectOption({label:'Franka Demo3'});
  await page.waitForFunction(()=>document.documentElement.dataset.sceneKey==='frankaDemo3'&&document.documentElement.dataset.sceneStatus==='ready',null,{timeout:120000});
  await selector.selectOption({label:'Franka Demo5'});
  await page.waitForFunction(()=>document.documentElement.dataset.sceneKey==='frankaDemo5'&&document.documentElement.dataset.sceneStatus==='ready',null,{timeout:120000});
  assert.deepEqual(errors,[]);
  await writeFile('artifacts/reports/cooperative-drawer-browser.json',JSON.stringify({success:true,...result,diagnostics,resetAndSwitch:true,errors},null,2)+'\n');
}catch(error){
  await page.screenshot({path:'artifacts/screenshots/drawer-browser-failure.png'}).catch(()=>{});
  await writeFile('artifacts/reports/drawer-browser-failure.json',JSON.stringify({error:String(error),result,errors},null,2)+'\n');
  throw error;
}finally{await browser.close();}
