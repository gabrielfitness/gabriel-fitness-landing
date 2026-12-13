from common import *
from collections import Counter
def angle(a,b):return np.degrees(np.arccos(np.clip((unit(a)*unit(b)).sum(1),-1,1)))
def calc(a,w,i):
 x=a[i].copy()
 for t,d in zip(w,a[3+i::2]):
  if t:x=(x+t*d.astype(float)).astype('f')
 return x.astype(float)
ref=json.load(open('ref.json'))
rows=sorted(sum([json.load(open(f'qa/states-{k}.json')) for k in range(3)],[]),key=lambda r:r['num'])
assert len({(r['g'],r['m'],r['h']) for r in rows})==237 and sum(r['orders'] for r in rows)==1422
assert Counter(r['block'] for r in rows)==dict(A=121,B=100,C=16)
protect=np.isin(ids,meta['gfitCorrection']['normalOriginalIds'])|(P[:,1]<.25)
region=np.zeros(len(P),bool);support=np.zeros(len(P),bool)
for i,direction in [(19,'decr'),(21,'incr')]:
 d=B[i];n=B[i+1];mask=d.any(1);ring=np.unique(F[mask[F].any(1)])
 region[ring]=True;support|=mask
 assert np.array_equal(d,(offsets(direction)*amplitudes[direction]).astype('f'))
 assert not d[protect].any() and not n[protect].any()
 assert np.array_equal(np.flatnonzero(n.any(1)),ring)
 assert np.array_equal((normals(P+d)-A[1])[ring].astype('f'),n[ring])
 left=np.where(mask&(P[:,0]>0))[0];right=np.where(mask&(P[:,0]<0))[0]
 flip=np.array([-1,1,1]);mirror=right[np.linalg.norm(P[left,None]*flip-P[right],axis=2).argmin(1)]
 assert len(set(mirror))==len(left)==len(right)
 for arr in [P,d,n]:assert np.array_equal(arr[left]*flip,arr[mirror])
 print(direction,len(left),len(ring))
faces=region[F].any(1);allrows=[]
for r in rows:
 w=r['w'];x=calc(B,w,0);m=calc(B,w,1);y=calc(A,w,0);l=calc(A,w,1)
 assert np.isfinite(x).all() and np.isfinite(m).all() and sorted(r['hits'])==sorted(ref['baseline'])
 for arr,base,allowed in [(x,y,support),(m,l,region)]:
  assert arr[~allowed].tobytes()==base[~allowed].tobytes()
  assert arr[protect].tobytes()==base[protect].tobytes()
  if r['h']==50:assert arr.tobytes()==base.tobytes()
 if r['block']=='A':
  rr=ref['rows'][r['num']]
  assert rr['weights']==w[:8] and (rr['fat'],rr['muscle'])==(r['g'],r['m'])
 if r['g']==r['m']==r['h']==50:assert np.array_equal(x,P) and np.array_equal(m,A[1])
 cr=cross(x);area=np.linalg.norm(cr,axis=1)*5e5
 diff=angle(m[region],normals(x)[region]);rot=angle(cr,cross(y))
 stats=dict(num=r['num'],g=r['g'],m=r['m'],h=r['h'],minAreaMm2=area.min(),collapsed=int(sum(area<=1e-6)),minShoulderAreaMm2=area[faces].min(),maxVsNeutral=angle(cr,cross(P)).max(),maxVsGlobal=rot[faces].max(),face=int(np.flatnonzero(faces)[rot[faces].argmax()]),minNormalLength=np.linalg.norm(m,axis=1).min(),maxNormalError=diff.max(),sourceID=ids[np.flatnonzero(region)[diff.argmax()]],p95NormalError=np.percentile(diff,95),maxDistanceMm=np.linalg.norm(x-y,axis=1).max()*1000)
 assert not stats['collapsed'] and stats['maxVsNeutral']<90 and stats['minNormalLength']>.1,stats
 allrows.append(stats)
summary={k:float((min if k.startswith('min') else max)(r[k] for r in allrows)) for k in ['minAreaMm2','minShoulderAreaMm2','maxVsNeutral','maxVsGlobal','minNormalLength','maxNormalError','maxDistanceMm']}
for k in ('maxVsGlobal','maxNormalError'):
 for sign in (-1,1):print(k,max((r for r in allrows if (r['h']-50)*sign>0),key=lambda x:x[k]))
print(summary,max(r['maxDiff'] for r in rows))
save('qa/geometry.json',dict(sha256=sha(b),summary=summary,buffers=[sha(x.tobytes()) for x in B],protectedVertices=int(protect.sum()),pairs={p:sum(p in r['hits'] for r in rows) for p in ref['baseline']},rows=allrows))
