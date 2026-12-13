const fs=require('fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('url');
(async()=>{
 const {createBodyMorphs,sliderToParameter}=await import('../controls.mjs');
 const {GLTFLoader}=await import(pathToFileURL(require.resolve('three/addons/loaders/GLTFLoader.js')));
 const b=fs.readFileSync('models/body-female-shoulders.glb');
 const obj=(await new GLTFLoader().parseAsync(Uint8Array.from(b).buffer,'')).scene.children[0];
 const driver=createBodyMorphs(obj),geo=obj.geometry;
 const keys=['position','normal'];
 const ids=Array.from({length:geo.attributes.position.count},(_,i)=>i).filter(i=>keys.some(key=>geo.morphAttributes[key].slice(8).some(v=>v.array.subarray(i*3,i*3+3).some(Boolean))));
 function apply(g,m,h){
  driver.apply(sliderToParameter(g),sliderToParameter(m),h/100);
  const w=obj.morphTargetInfluences;
  assert(Math.abs(w[8]-Math.max(0,1-h/50))<1e-12 && Math.abs(w[9]-Math.max(0,h/50-1))<1e-12);
  return keys.map(key=>{
   const a=geo.attributes[key].array,d=geo.morphAttributes[key],out=new Float32Array(3*ids.length);
   for(let j=0;j<ids.length;j++)for(let k=0;k<3;k++){
    const i=ids[j]*3+k;
    let v=a[i];for(let t=0;t<10;t++)if(w[t])v=Math.fround(v+w[t]*d[t].array[i]);
    out[j*3+k]=v;
   }
   return out;
  });
 }
 function dist(a,b){let max=0;for(let i=0;i<a.length;i+=3)max=Math.max(max,Math.hypot(a[i]-b[i],a[i+1]-b[i+1],a[i+2]-b[i+2]));return max}
 function slope(a,b,c){let max=0;for(let i=0;i<a.length;i+=3)max=Math.max(max,Math.hypot(...[i,i+1,i+2].map(k=>a[k]-2*b[k]+c[k])));return max}
 let rows=[],fine=[],grid=[0,20,50,80,100];
 for(let g of grid)for(let m of grid){
  let prev,pre,w;
  function scan(h){
   const [p,n]=apply(g,m,h);
   if(w)assert.deepEqual(w,obj.morphTargetInfluences.slice(0,8));
   w=obj.morphTargetInfluences.slice(0,8);
   let mn=Infinity,angle=0;
   for(let i=0;i<n.length;i+=3){
    const length=Math.hypot(n[i],n[i+1],n[i+2]);mn=Math.min(mn,length);
    if(prev){
     const v=prev.n;
     const dot=(n[i]*v[i]+n[i+1]*v[i+1]+n[i+2]*v[i+2])/(length*Math.hypot(v[i],v[i+1],v[i+2]));
     angle=Math.max(angle,Math.acos(Math.min(1,Math.max(-1,dot)))*180/Math.PI)
    }
   }
   let step=prev?dist(prev.p,p)*1000:0;
   assert(mn>.1&&Number.isFinite(angle)&&step<.286);
   let r={g,m,h,stepMm:step,maxNormalDegrees:angle,minLength:mn,secondMm:pre?slope(pre.p,prev.p,p)*1000:0};
   pre=prev;prev={p,n};return r
  }
  for(let h=0;h<=100;h++)rows.push(scan(h));
  prev=pre=null;
  for(let t=480;t<=520;t++)fine.push(scan(t/10));
  for(let h of [49.999,50.001])assert(dist(apply(g,m,h)[0],apply(g,m,50)[0])<4e-7);
 }
 let neutral=apply(50,50,50),sequence=[];
 for(let i=0;i<100;i++){
   let a=[(i*17)%101,(i*43)%101,(i*61)%101],p=apply(...a);
   apply(100,0,100);apply(0,100,0);assert.deepEqual(apply(...a),p);assert.deepEqual(apply(50,50,50),neutral);
   sequence.push(a)
 }
 let summary={vertices:ids.length,samples:rows.length,extra:fine.length,maxStepMm:Math.max(...rows.map(x=>x.stepMm)),maxAngle:Math.max(...rows.map(x=>x.maxNormalDegrees)),maxFineAngle:Math.max(...fine.map(x=>x.maxNormalDegrees)),maxCenterSlopeDeltaMm:Math.max(...rows.filter(x=>x.h===51).map(x=>x.secondMm)),maxOtherSecondMm:Math.max(...rows.filter(x=>x.h!==51).map(x=>x.secondMm)),cycles:sequence.length,peakRSSKiB:process.resourceUsage().maxRSS};
 console.log(summary);fs.writeFileSync('qa/continuity.json',JSON.stringify({summary,rows,fine,sequence}));
})().catch(e=>{console.error(e);process.exitCode=1})
