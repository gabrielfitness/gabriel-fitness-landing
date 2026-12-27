const {assert,write,snap,click,select,session,url,ready,wait}=require('./m53-lab.cjs');
(async()=>{
 const {p,browser,log}=await session('chromium',{viewport:{width:960,height:720}});
 const cdp=await p.context().newCDPSession(p);
 try{
  await p.goto(url);await ready(p,'male');await select(p,'female');
  log.memory=[];
  const batch=async()=>p.evaluate(async()=>{
   for(let i=0;i<25;i++){
    const el=document.querySelector('input[data-sex]:not(:checked)');
    el.click();
    await new Promise(r=>requestAnimationFrame(r));
   }
  });
  await batch();await batch();
  for(let i=0;i<=200;i+=25){
   if(i)await batch();
   await wait(140);await cdp.send('HeapProfiler.collectGarbage');
   log.memory.push({i,heap:(await cdp.send('Runtime.getHeapUsage')).usedSize,...await cdp.send('Memory.getDOMCounters'),resources:(await snap(p)).resources});
   write('estabilidad',log);
  }
  await p.fill('#shoulders','74');await click(p,'#zoom-in');
  const before=await snap(p);
  await p.evaluate(()=>{
   window.visibility=[];
   for(const key of ['visibilitychange','freeze','resume'])document.addEventListener(key,()=>window.visibility.push([key,document.visibilityState]));
  });
  await cdp.send('Page.setWebLifecycleState',{state:'frozen'});await wait(200);
  await cdp.send('Page.setWebLifecycleState',{state:'active'});await p.bringToFront();
  log.visibility=await p.evaluate(()=>window.visibility);
  assert.deepEqual((await snap(p)).state,before.state);
  log.context=await p.evaluate(()=>{
   window.ext=document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context');
   if(window.ext)window.ext.loseContext();
   return !!window.ext;
  });
  if(log.context){
   await p.waitForSelector('#viewport[data-state=error]');
   await wait(230);
   await p.evaluate(()=>window.ext.restoreContext());
   await ready(p,'female');
   const after=await snap(p);
   assert.deepEqual(after.state,before.state);
   assert.deepEqual(after.influences,before.influences);
   assert(after.view.every((x,i)=>Math.abs(x-before.view[i])<1e-10));
   await select(p,'male');await select(p,'female');
   await p.fill('#fat','31');
   assert(Math.abs((await snap(p)).state.fat-.348)<1e-10);
   log.restored={before,after};
  }
  write('estabilidad',log);
  console.log(log.visibility,log.memory.map(x=>x.heap),log.consoleErrors);
  assert.deepEqual(log.errors,[]);assert.deepEqual(log.calls,{male:1,female:1});
  assert(log.consoleErrors.every(m=>m.includes('WebGL context lost')));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
