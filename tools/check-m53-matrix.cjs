const {assert,write,ready,url,session,clean}=require('./m53-lab.cjs');
(async()=>{
 const engine=process.argv[2]||'chromium';
 const {browser,p,log}=await session(engine,{reducedMotion:'reduce',viewport:{width:960,height:660}});
 try{
  await p.goto(url);await ready(p,'male');
  const data=await p.evaluate(async()=>{
   const $=s=>document.querySelector(s), q=()=>window.__GFIT_QA__.snapshot(false);
   const ok=(v,k)=>{if(!v)throw Error(k+' '+JSON.stringify(q()))};
   const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
   const model=async sex=>{
    $('[data-sex='+sex+']').click();
    while($('#viewport').dataset.state==='loading')await new Promise(r=>setTimeout(r,5));
    ok(q().sex===sex,'model');
   };
   const input=(id,v)=>{const el=$('#'+id);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))};
   const cases=[],presets=[],resets=[],interruptions=[];
   const references={delgado:[.18,.32],atletico:[.28,.82],robusto:[.82,.52]};
   const axes=x=>[Math.max(0,1-2*x),1-Math.abs(2*x-1),Math.max(0,2*x-1)];
   const preset=id=>$('[data-preset='+id+']').click();
   const neutral={fat:.5,muscle:.5,shoulders:.5};
   for(const s of ['male','female']){
    await model(s);
    const original=window.__GFIT_QA__.snapshot().positions;
    ok(same(q().state,neutral),'initial neutral');
    for(const [id,[f,m]] of Object.entries(references))for(const h of [0,50,100]){
     input('shoulders',h);preset(id);
     const a=q();
     ok(same(a.state,{fat:f,muscle:m,shoulders:h/100})&&a.preset===id&&$('#viewport').dataset.animating==='false','preset');
     presets.push([s,id,h,a.state]);
    }
    for(let i=0;i<20;i++){
     preset('robusto');preset('delgado');input('shoulders',i);
     ok(q().state.muscle===.32&&q().state.fat===.18&&$('#muscle').value==='27','drift');
    }
    input('fat',41);ok(q().state.muscle===.32,'other slider');
    for(const g of [0,50,100])for(const m of [0,50,100]){
     input('fat',g);input('muscle',m);
     for(const h of [0,25,49,50,51,75,100]){
      input('shoulders',h);
      const a=q(),expected=axes(.1+.008*m).flatMap(x=>axes(.1+.008*g).map(y=>x*y));
      expected.splice(4,1);
      expected.push(Math.max(0,1-h/50),Math.max(0,h/50-1));
      ok(a.influences.length===10&&a.influences.every((w,i)=>Number.isFinite(w)&&w>=0&&w<=1&&Math.abs(w-expected[i])<1e-12),'weights');
      ok(a.roots===1&&a.triangles===26756&&a.morphCount===10&&same(a.scale,[1,1,1]),'mesh');
      cases.push([s,g,m,h,a.influences]);
     }
    }
    $('[data-view=side]').click();$('#zoom-in').click();
    const view=q().view;
    $('#reset-body').click();
    const a=window.__GFIT_QA__.snapshot();
    ok(same(a.view,view)&&same(a.state,neutral)&&a.influences.every(w=>w===0)&&same(a.positions,original),'body reset');
    preset('atletico');const exact=q().state;
    $('#reset').click();ok(same(q().state,exact)&&Math.abs(q().view[2]-1)<1e-10,'camera reset');
    resets.push([s,original.length/3,a.state,exact]);
   }
   await model('male');ok(q().state.muscle===.82,'other body');
   return {cases,presets,resets,returnsPerSex:20};
  });
  assert.equal(data.cases.length,126);assert.equal(data.presets.length,18);
  await p.emulateMedia({reducedMotion:'no-preference'});
  const transition=await p.evaluate(async()=>{
   const q=()=>window.__GFIT_QA__.snapshot(false);
   const click=s=>document.querySelector(s).click(),frame=()=>new Promise(r=>requestAnimationFrame(r));
   const wait=ms=>new Promise(r=>setTimeout(r,ms));
   const checks=[];
   for(const sex of ['male','female']){
    click('[data-sex='+sex+']');await frame();
    click('[data-preset=delgado]');await frame();await frame();
    const partial=q();
    if(document.querySelector('#viewport').dataset.animating!=='true')throw Error('no animation');
    const other=sex==='male'?'female':'male';
    click('[data-sex='+other+']');await frame();
    const before=q();await wait(480);
    if(JSON.stringify(q().state)!==JSON.stringify(before.state))throw Error('late write');
    click('[data-sex='+sex+']');await frame();
    if(JSON.stringify(q().state)!==JSON.stringify(partial.state)||q().preset!=='custom')throw Error('interruption');
    click('[data-preset=robusto]');await frame();
    const slider=document.querySelector('#fat');slider.value=35;slider.dispatchEvent(new Event('input'));
    const manual=q().state;await wait(470);
    if(JSON.stringify(manual)!==JSON.stringify(q().state))throw Error('manual');
    click('[data-preset=delgado]');
    while(document.querySelector('#viewport').dataset.animating==='true')await frame();
    if(q().state.muscle!==.32||q().state.fat!==.18)throw Error('destination');
    checks.push({sex,partial:partial.state,manual,final:q().state});
   }
   return checks;
  });
  clean(log);assert.deepEqual(log.calls,{male:1,female:1});
  write('matriz-'+engine,{...log,...data,transition});console.log(engine,'PASS matrix 126, presets 18, resets and transitions');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
