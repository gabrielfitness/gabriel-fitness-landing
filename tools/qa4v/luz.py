from local import *
# Minimum length of interpolated normal at sampled barycentric sites
steps=20
w=np.array([[i,j,steps-i-j] for i in range(steps+1) for j in range(steps+1-i)])/steps
region=np.flatnonzero(np.isin(F,u).any(1))
light=norm(np.array([-.35,.85,.7]))
out=[]
for r in prior['rows']:
 n,m=[norm(evaluate(s,r['weights'],1))[F[region]] for s in (A,B)]
 a,b=w@n,w@m
 out.append(dict(g=r['fat'],m=r['muscle'],faces=len(region),points=len(w)*len(region),minOriginal=np.linalg.norm(a,axis=2).min(),minCandidate=np.linalg.norm(b,axis=2).min(),angleMax=angle(a,b).max(),maxDiffuseDelta=abs(np.maximum(0,norm(a)@light)-np.maximum(0,norm(b)@light)).max()))
print(out[0],min(r['minCandidate'] for r in out),max(r['angleMax'] for r in out))
save('luz.json',out)
