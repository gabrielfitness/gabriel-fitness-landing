const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { PNG } = require('pngjs');
const root = path.resolve(__dirname,"..");
const out = path.resolve(process.argv[2] || path.join(root,'raw'));
fs.mkdirSync(out,{recursive:true});

(async () => {
  const browser = await chromium.launch({
    executablePath:process.env.CHROMIUM_EXECUTABLE,
    args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']
  });
  try {
    const page = await browser.newPage({viewport:{width:680,height:980}});
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
      const url = new URL(route.request().url());
      if (url.origin !== 'http://gfit.test') return route.abort();
      if (url.pathname === '/') return route.fulfill({contentType:'text/html',body:
        '<!doctype html><style>body{margin:0;background:white}</style><script type="importmap">{"imports":{"three":"/vendor/three/three.module.min.js","three/addons/":"/vendor/three/addons/"}}</script><body></body>'});
      if (!url.pathname.match(/^\/(vendor\/three\/.*\.js|models\/(body-female-parametric|body-female-shoulders)\.glb|controls\.mjs)$/)) return route.abort();
      return route.fulfill({path:path.join(root,url.pathname),contentType:url.pathname.endsWith('js')?'application/javascript':'model/gltf-binary'});
    });
    await page.goto('http://gfit.test/');
    // M5.1 used the M4 neutral bounding box for both models.
    await page.evaluate(({min,max})=>{
      const [x,y,z] = max.map((v,i)=>Math.fround(v)-Math.fround(min[i]));
      const tan = Math.tan(18*Math.PI/180);
      window.frameM51 = {distance:Math.max(y/(2*tan),x/(2*tan*(680/980)))*1.18+z/2,eye:y/2};
    }, {"min": [-0.56627, 0.0, -0.09997333333333336], "max": [0.56627, 1.7304, 0.3772366666666667]});
    const setup = await page.evaluate(async () => {
      const T = await import('three');
      const {GLTFLoader} = await import('three/addons/loaders/GLTFLoader.js');
      const {morphWeights,sliderToParameter,shoulderWeights,createBodyMorphs} = await import('/controls.mjs');
      const renderer = new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
      renderer.setSize(680,980);
      renderer.setClearColor(0xffffff,0);
      renderer.outputColorSpace = T.SRGBColorSpace;
      renderer.toneMapping = T.ACESFilmicToneMapping;
      document.body.appendChild(renderer.domElement);
      const scene = new T.Scene();
      const camera = new T.PerspectiveCamera(36,680/980,.01,40);
      scene.add(new T.HemisphereLight(0xffffff,0x858581,2.5));
      const lights = [[3,-3,5,4],[2,3,3,-3]];
      for (const [intensity,x,y,z] of lights) {
        const light = new T.DirectionalLight(0xffffff,intensity);
        light.position.set(x,y,z);
        scene.add(light);
      }
      const dirs=scene.children.filter(o=>o.isDirectionalLight);
      const presets=[lights,[[4,-5,2,1],[1,4,2,-3]],[[4,4,1,-4],[1,-2,1,3]]];
      const ground = new T.Mesh(new T.CircleGeometry(.48,64),
        new T.MeshBasicMaterial({color:0xc8c8c4,transparent:true,opacity:.3,depthWrite:false}));
      ground.rotation.x = -Math.PI/2;
      ground.position.y = -.008;
      scene.add(ground);
      const bodies={};
      for(const key of ['R','AB']){
        const name=key==='R'?'body-female-parametric':'body-female-shoulders';
        const body=(await new GLTFLoader().loadAsync('/models/'+name+'.glb')).scene;
        let mesh;body.traverse(o=>{if(o.isMesh)mesh=o});
        body.position.set(0,0,-.10027500614523888);scene.add(body);bodies[key]={mesh,body};
      }
      const {distance,eye}=window.frameM51;
      const ctrl=createBodyMorphs(bodies.AB.mesh);
      window.draw=({key,g,m,h,angle,z,cx,cy,w,ht,light})=>{
        presets[light].forEach(([power,x,y,z],i)=>{dirs[i].intensity=power;dirs[i].position.set(x,y,z)});
        for(let [k,v] of Object.entries(bodies))v.body.visible=k===key;
        const mesh=bodies[key].mesh;
        let weights=morphWeights(sliderToParameter(g),sliderToParameter(m));
        if(key!=='R')weights.push(...shoulderWeights(h/100));
        if(key==='R')weights.forEach((v,i)=>mesh.morphTargetInfluences[i]=v);
        else ctrl.apply(sliderToParameter(g),sliderToParameter(m),h/100);
        if(JSON.stringify(weights)!==JSON.stringify(mesh.morphTargetInfluences))throw Error('driver mismatch');
        camera.position.set(Math.sin(angle)*distance,eye,Math.cos(angle)*distance);
        camera.lookAt(0,eye,0);
        camera.setViewOffset(680*z,980*z,Math.round(cx*z-w/2),Math.round(cy*z-ht/2),w,ht);
        renderer.setSize(w,ht);renderer.render(scene,camera);
        return {memory:renderer.info.memory,weights,png:renderer.domElement.toDataURL().split(',')[1]};
      };
      return {presets,distance,eye,lights,three:T.REVISION,translation:[0,0,-.10027500614523888],fov:36,near:.01,far:40,hemisphere:[0xffffff,0x858581,2.5],toneMapping:'ACESFilmic'};
    });
    let shots=[];
    async function take(key,g,m,h,view,deg,z,cx,cy,w,ht,light=0){
      const file=[key,g,m,h,view].join('-')+'.png',p={key,g,m,h,angle:deg*Math.PI/180,z,cx,cy,w,ht,light};
      let r=await page.evaluate(p=>window.draw(p),p);
      fs.writeFileSync(path.join(out,file),Buffer.from(r.png,'base64'));shots.push({...p,file,memory:r.memory,weights:r.weights});
    }
    for(let key of ['R','AB']){
      for(let h of key==='R'?[50]:[0,25,50,75,100]){
       for(const [v,a] of [['F',0],['P',90],['E',180]])await take(key,50,50,h,v,a,1,340,490,680,980);
       if(key==='R')continue;
       for(const [v,a,c] of [['frente',0,421],['lado',90,386],['espalda',180,245],['axila',38,435]])
           await take(key,50,50,h,v,a,5,c,322,820,790);
      }
      if(key!=='R')for(let g of [0,100])for(let m of [0,100])for(let h of [0,50,100])for(const [v,a] of [['F',0],['P',90],['E',180]])
        await take(key,g,m,h,v,a,2,340,315,680,420);
      console.log(key,shots.length);
    }
    for(let [g,m,h,v,a,c,y] of [[0,80,0,'T2614',205,398,305],[0,100,100,'T7123',180,420,329],[80,100,0,'V3846',180,420,329],[100,0,100,'V1678',-24,270,330]]){
      for(let lamp of [0,1,2])for(let s of [50,h])await take('AB',g,m,s,v+'L'+lamp,a,6,c,y,800,640,lamp);
    }
    fs.writeFileSync('qa/cameras.json',JSON.stringify({setup,errors,shots},null,2));assert.equal(errors.length,0);
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
