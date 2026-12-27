const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const pw=require('playwright');
const root=path.join(__dirname,'..'), out=path.resolve(process.env.OUT||'m53-review');
for(const dir of ['qa','fig']) fs.mkdirSync(path.join(out,dir),{recursive:true});
const write=(name,obj)=>fs.writeFileSync(path.join(out,'qa',name+'.json'),JSON.stringify(obj,null,2)+'\n');
const click=(p,s)=>p.evaluate(sel=>document.querySelector(sel).click(),s);
const ready=(p,sex)=>p.waitForSelector('#viewport[data-state=ready][data-model='+sex+']');
const select=async(p,s)=>{await click(p,'[data-sex='+s+']');await ready(p,s)};
const snap=p=>p.evaluate(()=>window.__GFIT_QA__.snapshot(false));
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const url='http://localhost/modelo-3d.html?qa';
async function session(engine,options={},inject){
 const browser=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM_EXECUTABLE,
 args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--enable-precise-memory-info']}:{});
 const ctx=await browser.newContext({viewport:{width:1100,height:800},...options});
 const p=await ctx.newPage();
 p.setDefaultTimeout(9000);
 const log={engine,version:browser.version(),calls:{male:0,female:0},errors:[],consoleErrors:[],http:[],external:[]};
 p.on('pageerror',e=>log.errors.push(e.message));
 p.on('console',e=>{if(e.type()==='error') log.consoleErrors.push(e.text().slice(0,220))});
 p.on('response',r=>{if(r.status()>=400)log.http.push([r.url(),r.status()])});
 await p.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.origin!=='http://localhost'){log.external.push(u.href);return route.abort()}
  const file=path.resolve(root,'.'+u.pathname);
  if(!file.startsWith(root+path.sep))return route.abort();
  const sex=u.pathname.match(/body-(male|female)-shoulders.glb$/)?.[1];
  if(sex){
   log.calls[sex]++;
   if(inject && await inject(route,sex,log.calls[sex],file))return;
  }
  return route.fulfill({path:file});
 });
 return {browser,p,log};
}
function clean(log){
 for(const key of ['errors','consoleErrors','http','external'])assert.deepEqual(log[key],[]);
}
module.exports={fs,path,assert,root,out,write,click,ready,select,snap,wait,url,session,clean};
