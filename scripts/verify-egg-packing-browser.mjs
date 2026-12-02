import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_EXECUTABLE,
  args:['--disable-gpu','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
page.on('pageerror',e=>errors.push(String(e)));await page.routeWebSocket(/.*/,s=>s.close());
try{
  await page.goto(process.env.SCENE_URL??'http://127.0.0.1:4185/',{waitUntil:'domcontentloaded',timeout:120000});
  await page.locator('select').filter({has:page.locator('option').filter({hasText:/^Franka Demo2$/})}).selectOption({label:'Franka Demo2'});
  await page.waitForFunction(()=>document.documentElement.dataset.sceneKey==='frankaDemo2'&&+document.documentElement.dataset.cooperativeTextures>=16,null,{timeout:120000});
  await page.getByLabel('IK gizmo',{exact:true}).evaluate(e=>{if(e.checked)e.click()});
  const shot=async(view,file)=>{
    await page.getByRole('button',{name:view,exact:true}).click();
    await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
    await page.screenshot({path:`artifacts/screenshots/egg-packing-${file}-2026-12-02.png`});
  };
  await shot('Mixed crate','crate');await shot('Inspect Brown carton','empty');
  await page.getByRole('button',{name:'Run four-arm sorting',exact:true}).click();
  await page.waitForFunction(()=>window.eggSorting?.time>0);
  await page.getByLabel('paused',{exact:true}).evaluate(e=>{if(!e.checked)e.click()});
  await page.waitForTimeout(300);
  const advance=async(end)=>{
    const result=await page.evaluate(async end=>{
      const until=performance.now()+20*60*1000;
      while(performance.now()<until){
        const r=window.eggSorting;if(r.state.phase!=='running'||r.time>=end-1e-6)break;
        const before=r.time,n=Math.min(1000,Math.ceil((end-before)/.002));
        if(!r.stepInspection(n))throw Error('Physics steps rejected');
        do{await new Promise(ok=>requestAnimationFrame(ok));}
        while(window.eggSorting.time<=before&&window.eggSorting.state.phase==='running'&&performance.now()<until);
      }
      const {state,time,metrics,observations}=window.eggSorting;return {state,time,metrics,observations};
    },end);
    assert.notEqual(result.state.phase,'error',JSON.stringify(result.state));
    return result;
  };
  await advance(16);await shot('Overview','parallel');
  const final=await advance(217);
  assert.equal(final.state.phase,'complete',JSON.stringify(final.state));
  assert.deepEqual(final.state.counts,[4,4,4,4]);assert.equal(final.metrics.maxSimultaneousArms,4);
  assert.ok(final.observations.every(o=>o.traySupported&&o.fingerContacts===0&&o.cellError<=.012&&o.tiltDegrees<=20));
  await page.getByLabel('Carton inspection',{exact:true}).waitFor();
  await shot('Inspect Brown carton','packed');await shot('Overview','complete');
  const diagnostics=await page.evaluate(()=>window.robotDemo.getPhysicsDiagnostics());
  assert.ok(diagnostics.warnings.every(w=>w.count===0));
  await page.getByRole('button',{name:'reset',exact:true}).click();
  await page.waitForFunction(()=>!window.eggSorting||window.eggSorting.state.phase==='ready');
  assert.equal(await page.getByLabel('Carton inspection').count(),0);assert.deepEqual(errors,[]);
  await writeFile('artifacts/reports/egg-packing-browser.json',JSON.stringify({success:true,...final,diagnostics,reset:true,errors},null,2)+'\n');
}finally{await browser.close();}
