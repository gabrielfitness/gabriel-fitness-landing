const {assert,path,out,write,click,ready,select,snap,url,session,clean,wait,fs}=require('./m53-lab.cjs');
const engine=process.argv[2]||'chromium', capture=engine==='chromium';
const file=n=>path.join(out,'fig',n+'.png');
const settle=async p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
(async()=>{
 const {browser,p,log}=await session(engine,{viewport:{width:1440,height:1080},reducedMotion:'reduce'});
 try{
  await p.goto(url);await ready(p,'male');
  log.views={};log.switches=[];
  for(const sex of ['male','female']){
   await select(p,sex);
   for(const type of ['neutral','delgado','atletico','robusto']){
    await click(p,type==='neutral'?'#reset-body':'[data-preset='+type+']');
    for(const view of ['front','side','back']){
     await click(p,'[data-view='+view+']');await settle(p);
     const s=await snap(p),key=[sex,type,view].join('-');
     assert.equal(s.preset,type);assert.equal(s.state.shoulders,.5);
     assert(Math.abs(s.view[{front:2,side:0,back:2}[view]]-(view==='back'?-1:1))<1e-9);
     log.views[key]=s;
     if(capture)await p.locator('canvas').screenshot({path:file(key)});
     if(view==='front'&&type==='atletico'&&capture)await p.screenshot({fullPage:true,path:file('ui-'+sex)});
    }
   }
  }
  await click(p,'#reset');
  for(const sex of ['male','female']){
   await select(p,sex);
   for(const [k,v] of Object.entries(sex==='male'?{fat:13,muscle:77,shoulders:11}:{fat:81,muscle:22,shoulders:94}))
    await p.fill('#'+k,String(v));
  }
  for(const sex of ['male','female','male','female']){
   await select(p,sex);await settle(p);
   const step=log.switches.length,s=await snap(p);
   log.switches.push(s);
   if(capture){
    const png=await p.locator('.workspace').screenshot();
    if(step<2)fs.writeFileSync(file('state-'+sex),png);
    else{
     assert.deepEqual(log.switches[step-2].state,s.state);
     s.samePixels=png.equals(fs.readFileSync(file('state-'+sex)));
     if(!s.samePixels)fs.writeFileSync(file('return-'+sex),png);
    }
   }
  }
  await click(p,'#reset');
  for(let i=0;i<16;i++)await click(p,'#rotate-right');
  assert(Math.abs((await snap(p)).view[2]-1)<1e-10);
  await p.locator('canvas').focus();await p.keyboard.press('ArrowRight');
  assert(Math.abs((await snap(p)).view[0])>.1);
  await p.keyboard.press('Home');await p.keyboard.press('+');
  assert((await snap(p)).view[2]<1);
  await p.locator('[data-sex=female]').focus();await p.keyboard.press('ArrowLeft');await ready(p,'male');
  assert.equal(await p.getByRole('radio',{name:'Hombre',checked:true}).count(),1);
  clean(log);write('vistas-'+engine,log);console.log('PASS',engine,log.switches.map(s=>s.samePixels));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
