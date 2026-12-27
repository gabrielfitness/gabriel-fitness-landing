const {assert,path,out,write,click,ready,select,snap,url,session,clean,wait}=require('./m53-lab.cjs');
const engine=process.argv[2]||'chromium', chromium=engine==='chromium';
(async()=>{
 const {browser,p,log}=await session(engine,{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,reducedMotion:'reduce'});
 try{
  await p.goto(url);await ready(p,'male');
  log.sizes=[];
  for(const [width,height] of [[320,680],[370,800],[390,844],[768,1024],[844,390],[1440,1080]]){
   await p.setViewportSize({width,height});await wait(140);
   await p.evaluate(()=>scrollTo(0,document.querySelector('.workspace').offsetTop));
   await wait(100);
   const sex=(await snap(p)).sex==='male'?'female':'male';
   const radio=p.locator('[data-sex='+sex+']');
   await radio.tap({timeout:3000});await ready(p,sex);
   await p.locator('[data-preset=atletico]').tap({timeout:3000});
   assert.equal((await snap(p)).preset,'atletico');
   await p.evaluate(()=>scrollTo(0,document.querySelector('.workspace').offsetTop));
   await wait(100);
   const data=await p.evaluate(()=>{
    const c=document.querySelector('canvas'),r=document.querySelector('[data-sex=male]');
    return {innerWidth,innerHeight,scrollWidth:document.documentElement.scrollWidth,canvas:[c.clientWidth,c.clientHeight],radioHeight:r.getBoundingClientRect().height,
      clipped:[...document.querySelectorAll('label,legend,button:not([hidden]),strong,#status')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.textContent.trim())};
   });
   log.sizes.push({width,height,sex,...data});write('responsive-'+engine,log);
   assert.equal(data.scrollWidth,data.innerWidth);assert(data.canvas.every(v=>v>0));assert(data.radioHeight>=44);
   if(chromium&&width<=768)await p.screenshot({path:path.join(out,'fig','movil-'+width+'.png')});
  }
  await p.setViewportSize({width:390,height:844});await wait(120);
  await select(p,'female');await click(p,'#reset');
  await p.evaluate(()=>scrollTo(0,document.querySelector('.workspace').offsetTop));
  if(chromium){
   const dev=await p.context().newCDPSession(p);
   const touch=(type,touchPoints)=>dev.send('Input.dispatchTouchEvent',{type,touchPoints});
   const b=await p.locator('canvas').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
   const before=await snap(p);
   await touch('touchStart',[{x,y,id:1}]);
   for(let i=1;i<=6;i++)await touch('touchMove',[{x:x+10*i,y,id:1}]);
   await touch('touchEnd',[]);await wait(100);
   const rot=await snap(p);assert(Math.abs(rot.view[0]-before.view[0])>.1);
   await touch('touchStart',[{x:x-30,y,id:1},{x:x+30,y,id:2}]);
   for(let k=35;k<=65;k+=5)await touch('touchMove',[{x:x-k,y,id:1},{x:x+k,y,id:2}]);
   await touch('touchEnd',[]);await wait(110);
   const zoom=await snap(p);assert(Math.hypot(...zoom.view)<.95);
   const y0=await p.evaluate(()=>scrollY);
   await touch('touchStart',[{x:8,y:725,id:1}]);
   for(let i=1;i<=8;i++)await touch('touchMove',[{x:8,y:725-i*30,id:1}]);
   await touch('touchEnd',[]);await wait(150);
   const y1=await p.evaluate(()=>scrollY);assert(y1>y0);
   log.gestures={before:before.view,rot:rot.view,zoom:zoom.view,scroll:[y0,y1]};
  }
  clean(log);write('responsive-'+engine,log);console.log('PASS mobile',engine,log.sizes.map(x=>x.clipped));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
