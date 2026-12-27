const {assert,write,session,clean,url,ready,select,wait}=require('./m53-lab.cjs');
(async()=>{
 const {browser,p,log}=await session('chromium',{viewport:{width:960,height:720}});
 try{
  const dev=await p.context().newCDPSession(p);
  await p.goto(url);await ready(p,'male');await select(p,'female');
  await p.evaluate(()=>{
   const a=document.querySelector('[data-sex=male]'),b=document.querySelector('[data-sex=female]');
   window.batch=async()=>{for(let i=0;i<100;i++){
    (i%2?b:a).click();
    await new Promise(r=>requestAnimationFrame(r));
   }};
  });
  const samples=[];
  for(let i=0;i<=5;i++){
   if(i)await p.evaluate(()=>window.batch());
   await wait(250);await dev.send('HeapProfiler.collectGarbage');
   const {usedSize,backingStorageSize}=await dev.send('Runtime.getHeapUsage');
   const r={changes:100*i,usedSize,backingStorageSize,...await dev.send('Memory.getDOMCounters')};
   samples.push(r);console.log(r.changes,r.usedSize,r.backingStorageSize,r.nodes,r.jsEventListeners);
   write('heap-control',{...log,samples});
  }
  clean(log);assert.deepEqual(log.calls,{male:1,female:1});
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
