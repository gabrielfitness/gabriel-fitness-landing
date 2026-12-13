from local import *
report=json.loads((docs/'geometria.json').read_text())
out=[]
edges=np.unique(np.sort(np.vstack([F[faces][:,[k,k-1]] for k in range(3)]),1),axis=0)
def bends(n):return angle(n[edges[:,0]],n[edges[:,1]])
with open('heredados.csv','w') as f:
 w=csv.writer(f);w.writerow(['pair','original','candidate','absentOriginal_g_m','absentCandidate_g_m'])
 for p in report['baseline']:
  missing=[['%d/%d'%(r['fat'],r['muscle']) for r in obj['rows'] if p in r['removed']] for obj in [prior,report]]
  w.writerow([p,*[121-len(m) for m in missing],*[' '.join(m) for m in missing]])
for r in report['rows']:
 w=r['weights']
 a,b=[evaluate(s,w) for s in (A,B)]
 n,m=[evaluate(s,w,1) for s in (A,B)]
 ca,cb,cn=[cross(s) for s in (a,b,P)]
 da=angle(ca,cb);db=angle(cn,cb)
 delta=b-a
 assert set(np.where((a!=b).any(1))[0])<=set(v) and set(np.where((n!=m).any(1))[0])<=set(u)
 sym=np.linalg.norm(delta[v[:2]]*[-1,1,1]-delta[v[2:]],axis=1).max()*1000
 out.append(dict(g=r['fat'],m=r['muscle'],maxFaceChange=da.max(),face=int(da.argmax()),maxLocalVsNeutral=db[faces].max(),maxGlobalVsNeutral=db.max(),localAreaMin_mm2=np.linalg.norm(cb[faces],axis=1).min()*5e5,normalDelta=angle(n[u],m[u]).max(),edgeOriginal=bends(n).max(),edgeCandidate=bends(m).max(),edgeChange=abs(bends(n)-bends(m)).max(),symmetryError_mm=sym,normalLengthMin=np.linalg.norm(m[u],axis=1).min(),localDeltaMax_mm=np.linalg.norm(delta,axis=1).max()*1000,face10829Before=angle(ca[10829],cn[10829]),face10829After=db[10829]))
save('superficie.json',out)
print(out[0])
print({k:max(r[k] for r in out) for k in out[0]})
