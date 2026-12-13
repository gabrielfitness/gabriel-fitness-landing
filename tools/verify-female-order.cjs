// Test a loaded glTF mesh directly with two input sequences. No browser UI.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const {pathToFileURL} = require('node:url');
const root = path.resolve(__dirname,'..');
const moduleURL = name => pathToFileURL(path.join(root,name));

(async () => {
  const {GLTFLoader} = await import(pathToFileURL(require.resolve('three/addons/loaders/GLTFLoader.js')));
  const {Vector3} = require('three');
  const {sliderToParameter, morphWeights} = await import(moduleURL('modelo-3d-morphs.js'));
  const bytes = fs.readFileSync(path.join(root,'models/body-female-parametric.glb'));
  const gltf = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const mesh = gltf.scene.children[0];
  const {position} = mesh.geometry.attributes;
  assert(mesh.geometry.morphTargetsRelative && mesh.morphTargetInfluences.length===8);
  const state = {fat:50,muscle:50};
  function set(axis,value) {
    const other = axis==='fat' ? 'muscle' : 'fat';
    const previous = state[other];
    state[axis] = value;
    const weights = morphWeights(sliderToParameter(state.fat),sliderToParameter(state.muscle));
    weights.forEach((w,i)=>{mesh.morphTargetInfluences[i]=w;});
    assert.equal(state[other],previous);
    // Recover each parameter from the bilinear coordinates, including the implicit base.
    for (const key of ['fat','muscle']) {
      const effective = mesh.userData.gfitGrid.reduce((sum,target,i)=>
        sum+(target[key]-.5)*mesh.morphTargetInfluences[i],.5);
      assert(Math.abs(effective-sliderToParameter(state[key]))<1e-12);
    }
  }
  function snapshot() {
    const point = new Vector3();
    const data = new Float64Array(position.count*3);
    for(let i=0;i<position.count;i++) mesh.getVertexPosition(i,point).toArray(data,3*i);
    return crypto.createHash('sha256').update(data).digest('hex');
  }
  const rows = [];
  for(let fat=0;fat<=100;fat+=10) {
    for(let muscle=0;muscle<=100;muscle+=10) {
      set('fat',fat);
      set('muscle',muscle);
      const first = snapshot();
      set('muscle',100-muscle);
      set('fat',100-fat);
      set('muscle',muscle);
      set('fat',fat);
      const second = snapshot();
      assert.equal(first,second);
      rows.push({fat,muscle,positionHash:first});
    }
  }
  const distinct = new Set(rows.map(row=>row.positionHash)).size;
  assert.equal(distinct,121);
  const out = process.argv[2] || path.join(root,'docs/m5-2-a/orden.json');
  fs.writeFileSync(out,JSON.stringify({inputRecoveryTolerance:1e-12,ordersMatched:rows.length,distinct,rows},null,2)+'\n');
  console.log(rows.length,distinct);
})().catch(error=>{console.error(error);process.exitCode=1;});
