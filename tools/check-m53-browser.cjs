const {chromium} = require('playwright');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const root = path.join(__dirname,'..');
const blockA = process.argv.includes('--manager');
(async () => {
 const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,
   args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try {
  const page = await browser.newPage({viewport:{width:1100,height:780}});
  page.setDefaultTimeout(6000);
  await page.addInitScript(()=>{
   const original = EventTarget.prototype.addEventListener;
   const contexts = new Set();
   const get = HTMLCanvasElement.prototype.getContext;
   let count = 0;
   EventTarget.prototype.addEventListener = function(type,...rest){
    if(this === document || this === window || (this instanceof Element && this.id)) count++;
    return original.call(this,type,...rest);
   };
   HTMLCanvasElement.prototype.getContext = function(type,...rest){
    const ctx = get.call(this,type,...rest);
    if(ctx && type==='webgl2') contexts.add(ctx);
    return ctx;
   };
   window.probe = ()=>[count,contexts.size];
  });
  const errors = [], calls = {male:0,female:0};
  page.on('pageerror', e=>errors.push(e.message));
  let release;
  const delayed = new Promise(resolve=>{release=resolve});
  await page.route('**/*', async route=>{
   const url = new URL(route.request().url());
   if(url.origin!=='http://localhost') return route.abort();
   const file = path.resolve(root,'.'+url.pathname);
   if(!file.startsWith(root+path.sep)) return route.abort();
   const sex = url.pathname.match(/body-(male|female)-shoulders.glb$/)?.[1];
   if(sex){
    calls[sex]++;
    if(calls[sex]===1) return route.fulfill({status:404,body:'missing'});
    if(sex==='female') await delayed;
   }
   if(blockA && url.pathname==='/modelo-3d.js'){
    // Test-only injection in the browser response. No production switch API.
    const body=fs.readFileSync(file,'utf8').replace("await choose('male');","window.testChoose = choose; await choose('male');");
    return route.fulfill({body,contentType:'text/javascript'});
   }
   return route.fulfill({path:file});
  });
  const ready = sex=>page.waitForSelector('#viewport[data-state=ready][data-model='+sex+']');
  const snap = ()=>page.evaluate(()=>{const {sex,state,preset,roots,view,influences}=window.__GFIT_QA__.snapshot();
    return {sex,state,preset,roots,view,influences}});
  const select = sex=>blockA ? page.evaluate(s=>{void window.testChoose(s)},sex) : page.locator('[data-sex='+sex+']').click();
  await page.goto('http://localhost/modelo-3d.html?qa');
  await page.waitForSelector('#viewport[data-state=error]');
  await page.click('#retry');
  await ready('male');
  assert.deepEqual((await snap()).influences,Array(10).fill(0));
  assert.equal(calls.female,0);
  const before = await page.evaluate(()=>window.probe());
  assert.equal(before[1],1);
  assert.equal(await page.isEnabled('[data-preset=delgado]'),true);
  await page.click('[data-preset=delgado]');
  await page.waitForSelector('#viewport[data-animating=false]');
  await page.fill('#shoulders','11');
  await page.click('[data-view=side]');await page.click('#zoom-in');
  const male = await snap();
  assert.deepEqual(male.state,{fat:.18,muscle:.32,shoulders:.11});
  await select('female');
  await page.waitForSelector('#retry');
  assert.equal(await page.isEnabled('#fat'),true);
  assert.deepEqual(await snap(),male);
  await page.click('#retry');
  await page.waitForSelector('#viewport[data-state=loading]');
  await select('male');await ready('male');
  release();
  await page.waitForTimeout(200);
  assert.equal((await snap()).sex,'male');
  await select('female');await ready('female');
  const female = await snap();
  assert.equal(await page.isEnabled('[data-preset=delgado]'),true);
  assert.equal(female.roots,1);
  assert.deepEqual(female.influences,Array(10).fill(0));
  assert(female.view.every((v,i)=>Math.abs(v-male.view[i])<1e-10));
  await page.fill('#fat','81');await page.fill('#muscle','22');await page.fill('#shoulders','94');
  const edited = await snap();
  assert.equal(edited.state.shoulders,.94);
  assert(Math.abs(edited.state.fat-.748)<1e-12 && Math.abs(edited.state.muscle-.276)<1e-12);
  for(const expected of [male,edited,male,edited]){
   await select(expected.sex);await ready(expected.sex);
   const now=await snap();
   assert.equal(now.roots,1);
   assert.deepEqual(now.state,expected.state);
   assert.deepEqual(now.influences,expected.influences);
   assert(now.view.every((v,i)=>Math.abs(v-expected.view[i])<1e-10));
   if(!blockA)assert.equal(await page.getByRole('radio',{checked:true}).getAttribute('data-sex'),expected.sex);
  }
  assert.equal(await page.locator('canvas').count(),1);
  assert.deepEqual(calls,{male:2,female:2});
  assert.equal(await page.evaluate(()=>performance.getEntriesByType('navigation').length),1);
  if(!blockA){
   await page.setViewportSize({width:320,height:720});
   await page.locator('[data-sex=female]').focus();
   await page.keyboard.press('ArrowLeft');await ready('male');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   assert.equal(await page.getByRole('radio',{name:'Hombre',checked:true}).count(),1);
   assert.equal(await page.getByRole('radio',{name:'Mujer'}).count(),1);
   console.log('PASS keyboard, native radio state and 320px width');
  }
  const after = await page.evaluate(()=>window.probe());
  assert.deepEqual(after,before);
  assert.deepEqual(errors,[]);
  console.log('Listeners registered on window/document/elements with ID and WebGL2 contexts before/after',before,after);
  console.log('PASS',blockA?'A':'B',browser.version(),JSON.stringify({male:male.state,female:edited.state,calls,errors}));
  console.log('PASS first and secondary 404 + local retry, delayed selection, exact state, cached switches, relative camera, single body and canvas');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
