const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { PNG } = require('pngjs');
const root = path.resolve(__dirname, '..');
const out = path.resolve(process.argv[2] || path.join(root,'docs/m5-2-a'));
fs.mkdirSync(out,{recursive:true});
const shots = [
  ['base',50,50], ['neutral',50,50], ['grasa-0',0,50],
  ['grasa-100',100,50], ['musculo-0',50,0], ['musculo-100',50,100]
];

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
      if (!url.pathname.match(/^\/(vendor\/three\/.*\.js|models\/body-female(-parametric)?\.glb|modelo-3d-morphs\.js)$/)) return route.abort();
      return route.fulfill({path:path.join(root,url.pathname),contentType:url.pathname.endsWith('.js')?'application/javascript':'model/gltf-binary'});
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
      const {morphWeights,sliderToParameter} = await import('/modelo-3d-morphs.js');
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
      const ground = new T.Mesh(new T.CircleGeometry(.48,64),
        new T.MeshBasicMaterial({color:0xc8c8c4,transparent:true,opacity:.3,depthWrite:false}));
      ground.rotation.x = -Math.PI/2;
      ground.position.y = -.008;
      scene.add(ground);
      const bodies = [];
      for (const name of ['body-female','body-female-parametric']) {
        const body = (await new GLTFLoader().loadAsync('/models/'+name+'.glb')).scene;
        let mesh;
        body.traverse(o=>{if(o.isMesh) mesh=o;});
        const box = new T.Box3().setFromBufferAttribute(mesh.geometry.attributes.position);
        const center = box.getCenter(new T.Vector3());
        body.position.set(-center.x,-box.min.y,-center.z);
        scene.add(body);
        bodies.push({body,mesh});
      }
      const mesh = bodies[1].mesh;
      if (!mesh.geometry.morphTargetsRelative || mesh.morphTargetInfluences.length!==8) throw Error('Unexpected morph layout');
      const {distance,eye} = window.frameM51;
      window.draw = (base,fat,muscle,angle) => {
        bodies[0].body.visible = base;
        bodies[1].body.visible = !base;
        const weights = morphWeights(sliderToParameter(fat),sliderToParameter(muscle));
        weights.forEach((w,i)=>{mesh.morphTargetInfluences[i]=w;});
        camera.position.set(Math.sin(angle)*distance,eye,Math.cos(angle)*distance);
        camera.lookAt(0,eye,0);
        renderer.render(scene,camera);
        return {weights, camera:camera.position.toArray()};
      };
      return {distance,eye,lights,three:T.REVISION,bodyTranslation:bodies[1].body.position.toArray(),
        fov:36,near:.01,far:40,resolution:[680,980],hemisphere:[0xffffff,0x858581,2.5],toneMapping:'ACESFilmic'};
    });
    const captures = [];
    for (const [label,fat,muscle] of shots) {
      for (const [view,angle] of [['frente',0],['perfil',Math.PI/2],['espalda',Math.PI]]) {
        const params = await page.evaluate(args=>window.draw(...args),[label==='base',fat,muscle,angle]);
        const file = label+'-'+view+'.png';
        const bytes = await page.locator('canvas').screenshot({path:path.join(out,file)});
        const pixels = PNG.sync.read(bytes).data;
        const capture = {file,fat,muscle,angle,...params};
        if (label==='neutral' || label==='base') {
          const ref = PNG.sync.read(fs.readFileSync(path.join(root,'docs/m5-1/femenino-'+view+'.png')));
          capture.changedPixelsVsHistorical = 0;
          for (let i=0;i<pixels.length;i+=4) {
            if (pixels.readUInt32LE(i)!==ref.data.readUInt32LE(i)) capture.changedPixelsVsHistorical++;
          }
          if (label==='neutral') {
            const base = PNG.sync.read(fs.readFileSync(path.join(out,'base-'+view+'.png')));
            capture.identicalToM51 = pixels.equals(base.data);
          }
        }
        captures.push(capture);
      }
    }
    fs.writeFileSync(path.join(out,'capturas.json'),JSON.stringify({setup,captures,errors},null,2)+'\n');
    console.log(captures.slice(0,6).map(c=>[c.file,c.changedPixelsVsHistorical,c.identicalToM51]),errors);
    assert.equal(errors.length,0);
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
