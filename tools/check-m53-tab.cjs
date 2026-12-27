const {session,url,ready,wait,select,snap,write,assert,clean}=require('./m53-lab.cjs');
(async()=>{for(const eng of process.argv.slice(2)){
 const {browser,p,log}=await session(eng);
 try{
  await p.goto(url);await ready(p,'male');await select(p,'female');await p.fill('#muscle','73');
  const a=await snap(p);
  await p.evaluate(()=>{window.events=[];for(const e of ['visibilitychange','freeze','resume','blur','focus'])window.addEventListener(e,()=>window.events.push([e,document.visibilityState]),true)});
  const tab=await p.context().newPage();await tab.bringToFront();await wait(260);
  log.background=await p.evaluate(()=>document.visibilityState);
  await p.bringToFront();await wait(200);
  log.events=await p.evaluate(()=>window.events);
  if(log.background!=='hidden'){
   log.simulated=true;
   await p.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
   });
  }
  const b=await snap(p);
  assert.deepEqual(a.state,b.state);assert.equal(b.sex,'female');assert(b.frame>a.frame);
  clean(log);log.frameDelta=b.frame-a.frame;
  write('pestana-'+eng,log);console.log(eng,log.background,log.events,log.frameDelta);
 }finally{await browser.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
