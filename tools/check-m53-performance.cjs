const {assert,fs,write,session,clean,url,ready,wait}=require('./m53-lab.cjs');
(async()=>{
 const {browser,p,log}=await session('chromium',{viewport:{width:960,height:720}});
 try{
  const dev=await p.context().newCDPSession(p),system=await browser.newBrowserCDPSession();
  const sample=async()=>{
   const info=await system.send('SystemInfo.getProcessInfo');
   const rssKiB={};
   for(const {id,type} of info.processInfo){
    try{const n=Number(fs.readFileSync('/proc/'+id+'/status','utf8').match(/VmRSS:\s+(\d+)/)[1]);
     rssKiB[type]=(rssKiB[type]||0)+n;
    }catch{}
   }
   return {rssKiB,...await dev.send('Runtime.getHeapUsage'),...await dev.send('Memory.getDOMCounters')};
  };
  const metrics=[];
  await p.exposeFunction('recordMemory',async i=>{
   await dev.send('HeapProfiler.collectGarbage');
   metrics.push({i,...await sample()});
  });
  await p.addInitScript(()=>{
   new MutationObserver((_,obs)=>{
    if(document.querySelector('#viewport[data-state=ready]')){
     obs.disconnect();requestAnimationFrame(()=>requestAnimationFrame(()=>window.firstBody=performance.now()));
    }
   }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-state']});
  });
  await p.goto(url);await ready(p,'male');await p.waitForFunction(()=>window.firstBody>0);
  const perf=await p.evaluate(async()=>{
   const $=s=>document.querySelector(s),q=()=>window.__GFIT_QA__.snapshot(false);
   const frame=()=>new Promise(r=>requestAnimationFrame(r));
   const input=(k,v)=>{const x=$('#'+k);x.value=v;x.dispatchEvent(new Event('input'))};
   async function change(s){
    const start=performance.now();
    $('[data-sex='+s+']').click();
    do{await frame()}while($('#viewport').dataset.state==='loading');
    await frame();
    return performance.now()-start;
   }
   const edit=values=>['fat','muscle','shoulders'].forEach((k,i)=>input(k,values[i]));
   const configs={male:[13,77,11],female:[81,22,94]};
   edit(configs.male);const male=q();const femaleMs=await change('female');edit(configs.female);
   const expected={male,female:q()},runs=[],counts=[];
   const monitor=async i=>{counts.push({i,...q().resources});await window.recordMemory(i)};
   await monitor(0);
   for(let i=1;i<=100;i++){
    const sex=i%2?'male':'female',ms=await change(sex),a=q(),b=expected[sex];
    if(a.sex!==sex||a.roots!==1||document.querySelectorAll('canvas').length!==1||
       JSON.stringify(a.state)!==JSON.stringify(b.state)||JSON.stringify(a.influences)!==JSON.stringify(b.influences)||
       !['fat','muscle','shoulders'].every((k,j)=>Number($('#'+k).value)===configs[sex][j]))throw Error('state '+i);
    runs.push({i,sex,ms,state:a.state,roots:a.roots,frame:a.frame});
    if(i%10===0)await monitor(i);
   }
   const sorted=runs.map(x=>x.ms).sort((a,b)=>a-b);
   const idle=q().frame;await new Promise(r=>setTimeout(r,900));const extra=q().frame-idle;
   const fps={};
   for(const sex of ['female','male']){
    await change(sex);const start=performance.now(),first=q().frame;
    let frames=0;
    do{input('shoulders',Math.round(50+50*Math.sin(frames++*.09)));await frame()}while(performance.now()-start<3200);
    const duration=performance.now()-start;
    fps[sex]={frames,rendered:q().frame-first,duration,fps:1000*frames/duration};
   }
   const gl=$('canvas').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
   return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
    viewport:[innerWidth,innerHeight],canvas:[$('canvas').width,$('canvas').height],firstMaleMs:window.firstBody,
    femaleMs,p50:sorted[49],p95:sorted[94],extraIdleFrames:extra,fps,counts,runs};
  });
  write('rendimiento',{...log,...perf,metrics});
  console.log(JSON.stringify({...perf,runs:perf.runs.length,counts:[perf.counts[0],perf.counts.at(-1)],memory:[metrics[0],metrics.at(-1)]}));
  clean(log);assert.equal(perf.extraIdleFrames,0);assert.deepEqual(log.calls,{male:1,female:1});
  for(const {i,...r} of perf.counts)assert.deepEqual({i:0,...r},perf.counts[0]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
