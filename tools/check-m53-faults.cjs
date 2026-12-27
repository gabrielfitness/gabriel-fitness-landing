const {fs,assert,write,click,ready,select,snap,wait,url,session}=require('./m53-lab.cjs');
(async()=>{
 let release,started;
 const pending=new Promise(r=>release=r),seen=new Promise(r=>started=r);
 const {browser,p,log}=await session('chromium',{},async(r,s,n,f)=>{
  if(s==='male'){started();await pending;return false}
  if(n===1){const data=fs.readFileSync(f);data[data.length-1]^=1;await r.fulfill({body:data});return true}
  if(n===2)return true; // Intentionally pending until AbortController fires.
  return false;
 });
 try{
  await p.goto(url,{waitUntil:'domcontentloaded'});await seen;
  await click(p,'[data-sex=female]');await p.waitForSelector('#retry');
  assert(log.consoleErrors.some(s=>s.includes('Unexpected GLB digest')));
  log.corruptedPayloadRejected=true;
  await click(p,'[data-sex=male]'); // male still pending
  release(); await ready(p,'male');
  await p.fill('#muscle','72');
  const before=await snap(p);
  const t=Date.now();
  await click(p,'[data-sex=female]');await p.waitForSelector('#retry',{timeout:26000});
  log.timeoutMs=Date.now()-t;
  assert(log.timeoutMs>=19800 && log.timeoutMs<25500);
  assert.deepEqual((await snap(p)).state,before.state);
  assert(await p.isEnabled('#fat'));
  await p.fill('#shoulders','74');
  await click(p,'#retry');await ready(p,'female');
  await select(p,'male');assert.equal((await snap(p)).state.shoulders,.74);
  assert.equal(await p.evaluate(()=>performance.getEntriesByType('navigation').length),1);
  assert.deepEqual(log.errors,[]);assert.equal(log.consoleErrors.length,2);
  write('fallos',log);console.log('PASS fault handling',log.timeoutMs);
 }finally{await browser.close()}
 let unlock;
 const gate=new Promise(r=>unlock=r);
 const race=await session('chromium',{},async(r,s)=>{if(s==='male')await gate;return false});
 try{
  const page=race.p;
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#model-choice:enabled');
  await page.evaluate(()=>{
   window.selections=0;
   document.querySelector('#model-choice').addEventListener('change',()=>window.selections++);
   document.querySelector('[data-sex=female]').click();
   window.selections=0;
   for(let i=0;i<20;i++)document.querySelector('[data-sex='+(i%2?'female':'male')+']').click();
  });
  assert.equal(await page.evaluate(()=>window.selections),20);
  await ready(page,'female');
  unlock();
  await page.waitForFunction(()=>performance.getEntriesByType('resource').some(r=>r.name.endsWith('male-shoulders.glb')&&!r.name.endsWith('female-shoulders.glb')));
  await wait(350);
  assert.equal((await snap(page)).sex,'female');
  assert.deepEqual(race.log.calls,{male:1,female:1});
  assert.deepEqual(race.log.errors,[]);
  write('concurrencia',{...race.log,selections:20,last:'female',late:'male',state:await snap(page)});
  console.log('PASS race');
 }finally{await race.browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
