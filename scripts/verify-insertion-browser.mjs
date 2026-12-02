import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

// Software rendering only. Use the real provider's physics and ownership path.
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_EXECUTABLE,
  args:['--disable-gpu','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
page.on('pageerror',e=>errors.push(String(e)));await page.routeWebSocket(/.*/,s=>s.close());
let result, completedDiagnostics;
try{
  await page.goto(process.env.SCENE_URL??'http://127.0.0.1:4185/',{waitUntil:'domcontentloaded',timeout:120000});
  const selector=page.locator('select').filter({has:page.locator('option').filter({hasText:/^Franka Demo1$/})});
  await selector.selectOption({label:'Franka Demo6'});
  await page.waitForFunction(()=>document.documentElement.dataset.sceneKey==='frankaDemo6'&&document.documentElement.dataset.sceneStatus==='ready',null,{timeout:120000});
  await page.getByLabel('IK gizmo',{exact:true}).evaluate(e=>{if(e.checked)e.click();});
  const view=async name=>{
    await page.getByRole('button',{name,exact:true}).click();
    await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
  };
  await page.waitForTimeout(1500);
  await page.screenshot({path:'artifacts/screenshots/hanger-layout-2026-12-02.png'});
  if(!process.env.STATIC_ONLY){
    const program=JSON.parse(await readFile('public/assets/franka-cooperative/insertion-motion.json','utf8'));
    await page.getByRole('button',{name:'Play task',exact:true}).click();
    await page.waitForFunction(()=>window.cooperativeMotion?.time>1);
    await page.getByLabel('paused',{exact:true}).evaluate(e=>{if(!e.checked)e.click();});
    await page.waitForTimeout(200);
    const paused=await page.evaluate(()=>window.cooperativeMotion.time);await page.waitForTimeout(400);
    assert.equal(await page.evaluate(()=>window.cooperativeMotion.time),paused);
    // Batch only the Playwright round trips; all real 2-ms controller and
    // contact updates still run in the provider, including the photographed gate.
    const advance=async stop=>page.evaluate(async ({stop,program})=>{
      const until=performance.now()+5*60*1000;
      while(performance.now()<until){
        const r=window.cooperativeMotion;
        if(r.state.phase!=='running'||(stop&&r.history.at(-1)?.phase===stop))break;
        const current=r.state.stage,remaining=stop?
          program.phases.slice(current,program.phases.findIndex(p=>p.name===stop)+1).reduce((s,p)=>s+p.duration,0)-r.phaseTime:2;
        const n=Math.min(1000,Math.max(1,Math.ceil(remaining/.002))),start=r.time;
        if(!r.stepInspection(n))throw new Error('Inspection step rejected');
        do {await new Promise(ok=>requestAnimationFrame(ok));}
        while(window.cooperativeMotion.time<start+(n-1)*.002-1e-7&&window.cooperativeMotion.state.phase==='running'&&performance.now()<until);
      }
      const {stepInspection,...state}=window.cooperativeMotion;return state;
    },{stop,program});
    result=await advance('Arm 2 align above actual socket');
    assert.equal(result.history.at(-1)?.phase,'Arm 2 align above actual socket',JSON.stringify(result.state));
    await view('Socket');
    await page.screenshot({path:'artifacts/screenshots/hanger-alignment-2026-12-02.png'});
    result=await advance('Arm 2 return toward its own side');
    assert.equal(result.history.at(-1)?.phase,'Arm 2 return toward its own side',JSON.stringify(result.state));
    await page.screenshot({path:'artifacts/screenshots/hanger-seated-2026-12-02.png'});
    await view('Overview');
    result=await advance(null);
    assert.equal(result.state.phase,'complete');assert.equal(result.history.length,program.phases.length);
    assert.equal(await page.getByLabel('Height gauge reading').innerText(),`Gauge passed · ${result.state.datumHeightMm.toFixed(2)} mm`);
    assert.ok(result.metrics.maxForbiddenPenetration<.001);assert.ok(result.metrics.maxLimitedContactPenetration<.001);
    completedDiagnostics=await page.evaluate(()=>window.robotDemo.getPhysicsDiagnostics());
    assert.ok(completedDiagnostics.warnings.every(w=>w.count===0));
    await page.screenshot({path:'artifacts/screenshots/hanger-complete-2026-12-02.png'});
    await view('Gauge');
    await page.screenshot({path:'artifacts/screenshots/hanger-gauge-2026-12-02.png'});
    await page.getByRole('button',{name:'reset',exact:true}).click();await page.waitForFunction(()=>!window.cooperativeMotion);
    await page.getByLabel('paused',{exact:true}).evaluate(e=>{if(e.checked)e.click();});
    await selector.selectOption({label:'Franka Demo5'});
    await page.waitForFunction(()=>document.documentElement.dataset.sceneKey==='frankaDemo5'&&document.documentElement.dataset.sceneStatus==='ready',null,{timeout:120000});
    await selector.selectOption({label:'Franka Demo6'});
    await page.waitForFunction(()=>document.documentElement.dataset.sceneKey==='frankaDemo6'&&document.documentElement.dataset.sceneStatus==='ready',null,{timeout:120000});
  }
  const diagnostics=await page.evaluate(()=>window.robotDemo.getPhysicsDiagnostics());
  assert.ok(diagnostics.warnings.every(w=>w.count===0));assert.deepEqual(errors,[]);
  await writeFile(`artifacts/reports/cooperative-insertion-${process.env.STATIC_ONLY?'layout':'browser'}.json`,JSON.stringify({success:true,...result,completedDiagnostics,diagnostics,resetAndSwitch:!process.env.STATIC_ONLY,errors},null,2)+'\n');
}catch(error){
  await page.screenshot({path:'artifacts/screenshots/insertion-browser-failure.png'}).catch(()=>{});
  await writeFile('artifacts/reports/insertion-browser-failure.json',JSON.stringify({error:String(error),result,errors},null,2)+'\n');throw error;
}finally{await browser.close();}
