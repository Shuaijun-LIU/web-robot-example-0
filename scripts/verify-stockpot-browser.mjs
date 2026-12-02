import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_EXECUTABLE,
  args:['--disable-gpu','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
page.on('pageerror',e=>errors.push(String(e)));
await page.routeWebSocket(/.*/,s=>s.close());
try{
  const program=JSON.parse(await readFile('public/assets/franka-cooperative/pot-motion.json','utf8'));
  await page.goto(process.env.SCENE_URL??'http://127.0.0.1:4185/',{waitUntil:'domcontentloaded',timeout:120000});
  const selector=page.locator('select').filter({has:page.locator('option').filter({hasText:/^Franka Demo1$/})});
  await selector.selectOption({label:'Franka Demo4'});
  await page.waitForFunction(()=>document.documentElement.dataset.sceneKey==='frankaDemo4'&&document.documentElement.dataset.sceneStatus==='ready',null,{timeout:120000});
  await page.getByLabel('IK gizmo',{exact:true}).evaluate(e=>{if(e.checked)e.click()});
  const shot=async (view,file)=>{
    await page.getByRole('button',{name:view,exact:true}).click();
    await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
    await page.screenshot({path:`artifacts/screenshots/stockpot-${file}-2026-12-02.png`});
  };
  await shot('Overview','layout');
  await page.getByRole('button',{name:'Play task',exact:true}).click();
  await page.waitForFunction(()=>window.cooperativeMotion?.time>0);
  await page.getByLabel('paused',{exact:true}).evaluate(e=>{if(!e.checked)e.click()});
  await page.waitForTimeout(200);
  const paused=await page.evaluate(()=>window.cooperativeMotion.time);await page.waitForTimeout(400);
  assert.equal(await page.evaluate(()=>window.cooperativeMotion.time),paused);
  const advance=async(name)=>{
    const end=name?program.phases.findIndex(p=>p.name===name):program.phases.length-1;
    assert.ok(end>=0);
    const result=await page.evaluate(async({end,program})=>{
      const until=performance.now()+300000;
      while(performance.now()<until){
        const r=window.cooperativeMotion;if(r.state.phase!=='running'||r.state.stage>end)break;
        const remaining=program.phases.slice(r.state.stage,end+1).reduce((s,p)=>s+p.duration,0)-r.phaseTime;
        const n=Math.min(1000,Math.max(1,Math.ceil(remaining/.002))),t=r.time;
        if(!r.stepInspection(n))throw Error('Physics step rejected');
        do{await new Promise(ok=>requestAnimationFrame(ok));}
        while(window.cooperativeMotion.time<t+(n-1)*.002-1e-7&&window.cooperativeMotion.state.phase==='running'&&performance.now()<until);
      }
      const {stepInspection,...result}=window.cooperativeMotion;return result;
    },{end,program});
    assert.notEqual(result.state.phase,'error',JSON.stringify({state:result.state,last:result.history.at(-1)}));
    if(name)assert.equal(result.history.at(-1)?.phase,name);return result;
  };
  await advance('Arm 4 lower tomato over the opening');await shot('Pot','load');
  await advance('Carry loaded pot from trivet to hob');await shot('Burner','carry');
  const result=await advance(null);
  assert.equal(result.state.phase,'complete');assert.equal(result.history.length,program.phases.length);
  assert.ok(result.state.burnerOffsetMm<9);assert.ok(result.metrics.maxForbiddenPenetration<1e-6);
  assert.match(await page.getByLabel('Burner placement').innerText(),/Both ingredients aboard/);
  await shot('Burner','seated');await shot('Overview','complete');
  const diagnostics=await page.evaluate(()=>window.robotDemo.getPhysicsDiagnostics());
  assert.ok(diagnostics.warnings.every(w=>!w.count));
  await page.getByRole('button',{name:'reset',exact:true}).click();
  await page.waitForFunction(()=>!window.cooperativeMotion);
  assert.equal(await page.getByLabel('Burner placement').count(),0);
  assert.deepEqual(errors,[]);
  await writeFile('artifacts/reports/cooperative-pot-browser.json',JSON.stringify({success:true,...result,diagnostics,reset:true,errors},null,2)+'\n');
}finally{await browser.close();}
