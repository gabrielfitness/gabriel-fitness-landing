from common import *
import csv
prior=json.load(open(root/'ref.json'))
ref=json.load(open(root/'qa/ref4v.json'))
faces=np.array(ref['incidentFaces'])
historical=A[3].copy()
for x in ref['buffers'][3]['changes']:
 assert ids[x['index']]==x['id'] and A[3][x['index']].tolist()==x['after']
 historical[x['index']]=x['before']
assert sha(historical.tobytes())==ref['buffers'][3]['before']
pairs=np.array([[10828,12041],[10828,12043],[11982,11985],[24275,25494],[24275,25496],[25437,25438]])
def evaluate(a,w,idx=0):
 x=a[idx].copy()
 for delta,t in zip(a[3+idx::2],w):
  if t:x=(x+delta.astype(float)*t).astype('f')
 return x.astype(float)
def gap(a,b):
 e=np.roll(a,-1,axis=1)-a; f=np.roll(b,-1,axis=1)-b
 axes=np.concatenate([np.cross(e[:,i:i+1],f) for i in range(3)]+[np.cross(h[:,0:1],h[:,1:2]) for h in (e,f)],axis=1)
 axes/=np.maximum(np.linalg.norm(axes,axis=2,keepdims=True),1.e-35)
 axes=np.concatenate([axes,-axes],axis=1)
 return (b@axes.transpose(0,2,1)).min(1)-(a@axes.transpose(0,2,1)).max(1),axes
def angle(a,b):return np.degrees(np.arccos(np.clip((norm(a)*norm(b)).sum(-1),-1,1)))
if __name__=='__main__':
 old=np.array([list(map(int,p.split(':'))) for p in prior['baseline']])
 C=set(map(tuple,old))|set(map(tuple,pairs))
 D=np.array(B[3::2],float)
 L=(P+np.minimum(D.min(0),0))[F].min(1)-1e-7
 H=(P+np.maximum(D.max(0),0))[F].max(1)+1e-7
 for i in faces:
  for k in np.where(((L[i]<=H)&(H[i]>=L)).all(1))[0]:
   if not set(F[i])&set(F[k]):C.add(tuple(sorted((i,k))))
 C=np.array(sorted(C))
 I=F[C]
 assert not D[1:,I].any()
 inherited=np.array([tuple(x) in set(map(tuple,old)) for x in C])
 idx=[list(map(tuple,C)).index(tuple(x)) for x in pairs]
 def sep(q):
  a,b=q.transpose(1,0,2,3)
  return gap(a,b)[0].max(1)
 x=P[I]*1000; y=D[0,I]*1000
 assert np.array_equal(sep(x)<=0,inherited)
 def bound(l,h):
  a,b=(x+(l+h)/2*y)[~inherited].transpose(1,0,2,3)
  g,axes=gap(a,b)
  ax=axes[np.arange(len(g)),g.argmax(1)]
  def proj(t):
   a,b=(x+t*y)[~inherited].transpose(1,0,2,3)
   return (b*ax[:,None]).sum(2).min(1)-(a*ax[:,None]).sum(2).max(1)
  z=np.minimum(proj(l),proj(h))
  return z.min()
 bounds=[bound(i*.01,(i+1)*.01) for i in range(64)]
 # isotropic conservative projection rounding error for both triangles, normal floats
 eps=2**-24
 err=2*np.linalg.norm(eps*(abs(x)+4*.64*abs(y)),axis=-1).max()
 print(len(C),min(bounds),err,flush=True)
 Q=A[0][I];dy=B[3][I]
 samples=sorted(set(np.linspace(0,.64,1281))|{t+d*1e-6 for t in [.11724,.38763,.44030] for d in range(-50,51)})
 rows=[]
 with open('qa/barrido.csv','w') as f:
  w=csv.writer(f);w.writerow(['t','minSAT32_mm','minSAT64_mm','minSAT_multiplicacion32_mm','errorP_mm','nuevos','heredados','nuevosOriginal']+['%s:%s'%tuple(p) for p in pairs])
  for t in samples:
   q=(P[I]+t*D[0,I]).astype('f').astype(float)*1000
   a=sep(q); b=sep(x+t*y); c=sep((Q+np.float32(t)*dy).astype(float)*1000)
   o=sep((P[I]+t*historical[I].astype(float)).astype('f').astype(float)*1000)
   row=[t,*[z[~inherited].min() for z in (a,b,c)],np.linalg.norm(q-x-t*y,axis=-1).max(),sum(a[~inherited]<=0),sum(a[inherited]<=0),sum(o[~inherited]<=0),*a[idx]]
   assert np.array_equal(a<=0,inherited) and np.array_equal(b<=0,inherited) and np.array_equal(c<=0,inherited)
   w.writerow(row);rows.append(row)
 r=np.array(rows)
 result=dict(samples=len(r),pairs=len(C),minima_mm=r[:,1:4].min(0).tolist(),maxPositionError_mm=r[:,4].max(),newMax=int(r[:,5].max()),retainedMin=int(r[:,6].min()),sixMin_mm=r[:,8:].min(0).tolist(),six00_mm=r[-1,8:].tolist(),intervalLowerBound_mm=min(bounds),pairRoundingBound_mm=err,netLowerBound_mm=min(bounds)-err,intervals=64)
 print(result);save('qa/margen.json',result)
 assert result==json.load(open(root/'qa/refMargin.json'))
