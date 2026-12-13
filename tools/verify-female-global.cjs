// Development-only: npm install --prefix /tmp/gfit-qa three@0.180.0 three-mesh-bvh gltf-validator
// NODE_PATH=/tmp/gfit-qa/node_modules node tools/verify-female-global.cjs
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const THREE = require('three');
const { MeshBVH } = require('three-mesh-bvh');
const validator = require('gltf-validator');
const root = path.resolve(__dirname, '..');
function readGLB(name) {
  const bytes = fs.readFileSync(path.join(root, 'models', name));
  const length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length));
  const binary = bytes.subarray(28 + length);
  const raw = i => {
    const v = json.bufferViews[json.accessors[i].bufferView];
    return binary.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
  };
  const attr = i => {
    const b = raw(i), copy = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
    return json.accessors[i].componentType === 5126 ? new Float32Array(copy) : new Uint16Array(copy);
  };
  return { bytes, json, raw, attr };
}
(async () => {
  const { morphWeights, sliderToParameter, MORPH_GRID } = await import(pathToFileURL(path.join(root, 'modelo-3d-morphs.js')));
  const original = readGLB('body-female.glb'), model = readGLB('body-female-parametric.glb');
  for (const i of [0, 1, 2]) assert(original.raw(i).equals(model.raw(i)), 'M5.1 buffer unchanged: ' + i);
  const gltfReport = await validator.validateBytes(new Uint8Array(model.bytes));
  fs.writeFileSync(path.join(root, 'docs/m5-2-a/4v/khronos.json'), JSON.stringify(gltfReport,null,2)+'\n');
  assert.equal(gltfReport.issues.numErrors, 0); assert.equal(gltfReport.issues.numWarnings, 0);
  const pos = model.attr(0), indices = model.attr(2);
  const targets = model.json.meshes[0].primitives[0].targets.map(t => model.attr(t.POSITION));
  assert.equal(targets.length, 8);
  assert.equal(pos.length / 3, 13380); assert.equal(indices.length / 3, 26756);
  function intersections(p) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(p,3));
    geometry.setIndex(new THREE.BufferAttribute(indices.slice(),1));
    const tree = new MeshBVH(geometry,{indirect:true});
    const hits=[];
    tree.bvhcast(tree,new THREE.Matrix4(),{intersectsTriangles:(a,b,ia,ib)=>{
      const i=tree.resolveTriangleIndex(ia),j=tree.resolveTriangleIndex(ib);
      if(i>=j)return false;
      const ai=[indices[i*3],indices[i*3+1],indices[i*3+2]],bi=[indices[j*3],indices[j*3+1],indices[j*3+2]];
      if(ai.some(id=>bi.includes(id)))return false; // shared edges/vertices are expected
      if(a.intersectsTriangle(b))hits.push(i+':'+j);
      return false;
    }});
    geometry.dispose(); return hits.sort();
  }
  const baseline=intersections(pos), baselineSet=new Set(baseline);
  const hash = bytes => require('node:crypto').createHash('sha256').update(bytes).digest('hex');
  const read = name => fs.readFileSync(path.join(root, name));
  const baseManifest = read('models/body-female.source.json');
  const manifest = JSON.parse(read('models/body-female-parametric.source.json'));
  const previous = JSON.parse(read('docs/m5-1/geometria.json'));
  assert.equal(hash(original.bytes), '3f72e26e049afb984ff84baf6f0d510f177bc1eb4e43a12940bb6345d62e6fd2');
  assert.equal(hash(original.bytes), manifest.baseGlbSha256);
  assert.equal(hash(baseManifest), manifest.baseManifestSha256);
  assert.deepEqual(JSON.parse(baseManifest).originalVertexIds, manifest.originalVertexIds);
  assert.equal(hash(model.bytes), manifest.sha256);
  assert.deepEqual(baseline, previous.sourcePairs.slice().sort());
  assert.equal(baseline.length, 14);
  assert.deepEqual(model.json.nodes, original.json.nodes);
  assert.deepEqual(model.json.materials, original.json.materials);
  const mesh = model.json.meshes[0];
  assert.deepEqual(mesh.extras.targetNames, MORPH_GRID.map(row => row[2]));
  assert.deepEqual(mesh.weights, Array(8).fill(0));
  const normals = model.attr(1);
  const normalDeltas = mesh.primitives[0].targets.map(t => model.attr(t.NORMAL));
  for (const delta of [...targets, ...normalDeltas]) {
    assert.equal(delta.length, pos.length);
    assert(delta.every(Number.isFinite));
  }

  function combine(base, deltas, weights) {
    const out = base.slice();
    weights.forEach((weight, k) => {
      if (!weight) return;
      for (let i = 0; i < out.length; i++) out[i] += deltas[k][i] * weight;
    });
    return out;
  }

  function sample(fat, muscle) {
    const weights = morphWeights(sliderToParameter(fat), sliderToParameter(muscle));
    assert(weights.every(w => w >= 0 && w <= 1));
    assert(weights.reduce((a,b) => a+b, 0) <= 1.000001);
    return { weights, p: combine(pos, targets, weights), n: combine(normals, normalDeltas, weights) };
  }

  // Exercise the two independent inputs without installing a UI.
  function ordered(first, fat, muscle) {
    const state = { fat: 50, muscle: 50 };
    const goal = { fat, muscle };
    const second = first === 'fat' ? 'muscle' : 'fat';
    state[first] = goal[first];
    const mid = sample(state.fat, state.muscle);
    assert.equal(state[second], 50);
    assert(mid.weights.every((w,i) => !w || MORPH_GRID[i][second === 'fat' ? 1 : 0] === 0.5));
    state[second] = goal[second];
    assert.deepEqual(state, goal);
    return sample(state.fat, state.muscle);
  }

  const center = sample(50,50);
  assert.deepEqual(center.weights, mesh.weights);
  assert.deepEqual(center.p, pos);
  assert.deepEqual(center.n, normals);
  const triangle = new THREE.Triangle();
  const rows = [];
  for (let fat = 0; fat <= 100; fat += 10) {
    for (let muscle = 0; muscle <= 100; muscle += 10) {
      const result = ordered('fat',fat,muscle);
      assert.deepEqual(result, ordered('muscle',fat,muscle));
      const {p,n,weights} = result;
      assert(p.every(Number.isFinite) && n.every(Number.isFinite));
      let normalMin = Infinity, normalMax = 0, minArea = Infinity;
      const collapsed = [];
      for (let i = 0; i < n.length; i += 3) {
        const length = Math.hypot(n[i],n[i+1],n[i+2]);
        normalMin = Math.min(normalMin, length);
        normalMax = Math.max(normalMax, length);
      }
      assert(normalMin > 1e-6);
      for (let t = 0; t < indices.length; t += 3) {
        triangle.a.fromArray(p,3*indices[t]);
        triangle.b.fromArray(p,3*indices[t+1]);
        triangle.c.fromArray(p,3*indices[t+2]);
        const area = triangle.getArea();
        minArea = Math.min(minArea,area);
        if (area <= 1e-12) collapsed.push(t/3);
      }
      const hits = intersections(p);
      const added = hits.filter(pair => !baselineSet.has(pair)).map(pair => {
        const center = new THREE.Vector3();
        for (const t of pair.split(':').map(Number)) {
          for (let i=0; i<3; i++) center.add(new THREE.Vector3().fromArray(p,3*indices[3*t+i]));
        }
        return {pair, centerMeters:center.multiplyScalar(1/6).toArray()};
      });
      rows.push({fat,muscle,weights,normalMin,normalMax,minArea,collapsed,added,
        retained:hits.filter(pair => baselineSet.has(pair)),removed:baseline.filter(pair => !hits.includes(pair))});
    }
  }
  const continuity = [];
  for (const axis of ['fat','muscle']) {
    for (const fixed of [0,50,100]) {
      let last, previousStep, maxStep = 0, maxSlopeChange = 0;
      for (let value = 0; value <= 100; value++) {
        const {p} = axis === 'fat' ? sample(value,fixed) : sample(fixed,value);
        if (last) {
          const step = new Float64Array(p.length);
          for (let i=0;i<p.length;i++) {
            step[i] = p[i]-last[i];
            // The two linear halves have a shared endpoint but distinct slopes.
            if (previousStep && value !== 51) maxSlopeChange = Math.max(maxSlopeChange, Math.abs(step[i]-previousStep[i]));
          }
          for (let i=0;i<p.length;i+=3) maxStep = Math.max(maxStep,Math.hypot(step[i],step[i+1],step[i+2]));
          previousStep = step;
        }
        last = p;
      }
      continuity.push({axis,fixed,maxStep,maxSlopeChange});
      assert(maxSlopeChange < 0.000002);
    }
  }
  const summary = {states:rows.length, orderMatches:rows.length,
    statesWithNewPairs:rows.filter(r=>r.added.length).length,
    statesWithCollapses:rows.filter(r=>r.collapsed.length).length,
    normalMin:Math.min(...rows.map(r=>r.normalMin)),normalMax:Math.max(...rows.map(r=>r.normalMax)),
    minArea:Math.min(...rows.map(r=>r.minArea))};
  const report = {sha256:hash(model.bytes),baseSha256:hash(original.bytes),baseBuffersIdentical:true,
    vertices:pos.length/3,triangles:indices.length/3,relativeTargets:8,neutralExact:true,
    gltfValidator:gltfReport.issues,baseline,summary,continuity,rows};
  const out = process.argv[2] || path.join(root,'docs/m5-2-a/geometria.json');
  fs.writeFileSync(out, JSON.stringify(report,null,2)+'\n');
  console.log(summary,continuity,gltfReport.issues);
  if (summary.statesWithNewPairs || summary.statesWithCollapses) process.exitCode = 2;
})().catch(error => { console.error(error); process.exitCode = 1; });
