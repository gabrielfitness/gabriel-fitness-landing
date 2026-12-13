const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const THREE = require('three');
const { MeshBVH } = require('three-mesh-bvh');
const validator = require('gltf-validator');
const root = path.resolve(__dirname,'..');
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
  const { morphWeights, sliderToParameter, shoulderWeights, createBodyMorphs } = await import(pathToFileURL(path.join(root, 'controls.mjs')));
 const original=readGLB('body-female-parametric.glb'),indices=original.attr(2),ref=require('../ref.json');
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
  function combine(base, deltas, weights) {
    const out = base.slice();
    weights.forEach((weight, k) => {
      if (!weight) return;
      for (let i = 0; i < out.length; i++) out[i] += deltas[k][i] * weight;
    });
    return out;
  }
 const baseline=ref.baseline.sort();

 const states=[];
 for(let g=0;g<=100;g+=10)for(let m=0;m<=100;m+=10)states.push([g,m,50]);
 const grid=[0,20,50,80,100];
 for(let g of grid)for(let m of grid)for(let h of [0,25,75,100])states.push([g,m,h]);
 for(let g of [0,100])for(let m of [0,100])for(let h of [1,49,51,99])states.push([g,m,h]);
 assert.equal(new Set(states.map(String)).size,237);
 const orders=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
 const weights=([g,m,h])=>[...morphWeights(sliderToParameter(g),sliderToParameter(m)),...shoulderWeights(h/100)];
 const id=Number(process.argv[2]||0);{
 const model=readGLB('body-female-shoulders.glb'),mesh=model.json.meshes[0];
 assert.equal(mesh.weights.length,10);assert(mesh.weights.every(v=>v===0));
 for(let i=0;i<19;i++){assert.deepEqual(model.json.accessors[i],original.json.accessors[i]);assert(model.raw(i).equals(original.raw(i)))}
 let report=await validator.validateBytes(new Uint8Array(model.bytes));if(!id)fs.writeFileSync('qa/khronos.json',JSON.stringify(report,null,2));
 const targets=mesh.primitives[0].targets,dp=targets.map(t=>model.attr(t.POSITION)),dn=targets.map(t=>model.attr(t.NORMAL));
 const sample=w=>[combine(model.attr(0),dp,w),combine(model.attr(1),dn,w)];
 let rows=[];

 const {GLTFLoader}=await import(pathToFileURL(require.resolve('three/addons/loaders/GLTFLoader.js')));
 const gltf=await new GLTFLoader().parseAsync(Uint8Array.from(model.bytes).buffer,'');
 const obj=gltf.scene.children[0],ctrl=createBodyMorphs(obj);
 assert.deepEqual(intersections(original.attr(0)),baseline);
 const apply=([g,m,h])=>ctrl.apply(sliderToParameter(g),sliderToParameter(m),h/100);
 const q=new THREE.Vector3(),refpos=new THREE.Vector3();
 for(let num=id;num<states.length;num+=3){
 const goal=states[num];
 const w=weights(goal),[p,n]=sample(w),[g,m,h]=goal;
 for(const order of orders){
 let now=[50,50,50];apply(now);
 for(const k of order){
 const prev=weights(now);now[k]=goal[k];apply(now);let next=weights(now);assert.deepEqual(obj.morphTargetInfluences,next);
 if(k===2)assert.deepEqual(prev.slice(0,8),next.slice(0,8));else assert.deepEqual(prev.slice(8),next.slice(8));
 }
 assert.deepEqual(sample(obj.morphTargetInfluences),[p,n])
 }
 if(h===50){assert.deepEqual(p,combine(original.attr(0),dp.slice(0,8),w.slice(0,8)));assert.deepEqual(n,combine(original.attr(1),dn.slice(0,8),w.slice(0,8)))}
 let maxDiff=0;
 for(let v=0;v<p.length/3;v++){
  obj.getVertexPosition(v,q);
  maxDiff=Math.max(maxDiff,q.distanceTo(refpos.fromArray(p,v*3)));
 }
 assert(maxDiff<1e-6);
 apply([50,50,50]);assert.deepEqual(obj.morphTargetInfluences,Array(10).fill(0));
 const hits=intersections(p);
 rows.push({num,block:num<121?"A":num<221?"B":"C",maxDiff,g,m,h,w,orders:6,hits,newPairs:hits.filter(x=>!baseline.includes(x)),lost:baseline.filter(x=>!hits.includes(x))})
 }
 fs.writeFileSync('qa/states-'+id+'.json',JSON.stringify(rows,null,2));console.log(id,report.issues,rows.filter(r=>r.newPairs.length||r.lost.length));
 }
})().catch(e=>{console.error(e);process.exitCode=1})
