import json,struct,hashlib,numpy as np
from pathlib import Path
sha=lambda b:hashlib.sha256(b).hexdigest()
repo=Path(__file__).resolve().parents[2]
docs=repo/'docs/m5-2-a'
root=docs/'historico'
src=root/'body-female-parametric.glb'
dst=repo/'models/body-female-parametric.glb'
data=src.read_bytes()
meta=json.loads(src.with_suffix('.source.json').read_bytes())
ids=np.array(meta['originalVertexIds'])
assert sha(data)==meta['sha256']=='de5df04dbd59b76666eb9fcc2589e5f016f5bdc8129960d9d7bd330e73723a6b'
neutral=(repo/'models/body-female.glb').read_bytes()
assert sha(neutral)=='3f72e26e049afb984ff84baf6f0d510f177bc1eb4e43a12940bb6345d62e6fd2'
def parse(b):
 l=struct.unpack_from('<I',b,12)[0]
 j=json.loads(b[20:20+l])
 out=[]
 for i,a in enumerate(j['accessors']):
  v=j['bufferViews'][a['bufferView']]
  assert not a.get('byteOffset') and not v.get('byteStride')
  out.append(np.frombuffer(b,'<u2' if i==2 else '<f4',a['count']*(1 if i==2 else 3),28+l+v.get('byteOffset',0)).reshape(-1,3))
 return j,out
j,A=parse(data)
assert j['meshes'][0]['extras']['targetNames'][0]=='muscle_min__weight_min'
assert j['meshes'][0]['primitives'][0]['targets'][0]==dict(POSITION=3,NORMAL=4)
F=A[2].astype(int)
P,N=A[0].astype(float),A[1].astype(float)
changes={5794:(2,-.070),12391:(2,-.070),5996:(0,.060),12593:(0,-.060)}
v=np.flatnonzero(np.isin(ids,list(changes)))
faces=np.flatnonzero(np.isin(F,v).any(1))
u=np.unique(F[faces])
assert (len(v),len(faces),len(u))==(4,24,28)
def norm(x):return x/np.linalg.norm(x,axis=-1,keepdims=True)
def cross(p):
 a,b,c=p[F].transpose(1,0,2)
 return np.cross(b-a,c-a)
def normals(p):
 n=np.zeros_like(P)
 np.add.at(n,F.ravel(),np.repeat(cross(p),3,axis=0))
 return norm(n)
def build():
 b=bytearray(data)
 _,a=parse(b)
 for i in v:
  k,d=changes[ids[i]]
  a[3][i,k]=float(A[3][i,k])+d/.64/1000
 a[4][u]=(normals(P+a[3])-N)[u]
 return bytes(b)
def save(n,obj):Path(n).write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n')
if __name__=='__main__':
 import sys
 replica=Path(sys.argv[1])
 b=dst.read_bytes()
 assert b==replica.read_bytes()==build()
 assert sha(b)=='0df0a040cd4876f3bbb9da2c218d61aeaa7ab1e2441924ba1138bc20a87c6818'
 jj,B=parse(b)
 assert j==jj
 _,base=parse(neutral)
 assert len(B)==19 and all(B[i].tobytes()==base[i].tobytes() for i in range(3))
 revert=bytearray(b)
 _,r=parse(revert)
 diffs=[]
 for i,(x,y) in enumerate(zip(A,B)):
  ix=np.flatnonzero((x.view('u1')!=y.view('u1')).any(1))
  assert set(ix)<=set({3:v,4:u}.get(i,[]))
  if i==3:assert set(ix)==set(v)
  if i==4:assert set(ix)==set(u)
  d=[]
  for h in ix:
   r[i][h]=x[h]
   row=dict(id=int(ids[h]),index=int(h),before=x[h].tolist(),after=y[h].tolist())
   if i==3:
    k,mm=changes[ids[h]]
    assert np.flatnonzero(x[h]!=y[h]).tolist()==[k]
    row.update(axis='XYZ'[k],effective_mm=mm,unit_mm=mm/.64,stored_unit_mm=float(y[h,k]-float(x[h,k]))*1000,evaluated_mm=float(np.float32(P[h,k]+.64*y[h,k].item())-np.float32(P[h,k]+.64*x[h,k].item()))*1000)
    print(row)
   d.append(row)
  diffs.append(dict(accessor=i,before=sha(x.tobytes()),after=sha(y.tobytes()),changes=d))
 assert revert==data
 save('diferencias.json',dict(source=sha(data),candidate=sha(b),replica=sha(replica.read_bytes()),neutral=sha(neutral),metadataUnchanged=True,restored=True,incidentFaces=faces.tolist(),normalIDs=ids[u].tolist(),buffers=diffs))
 print(sha(b),len(diffs[4]['changes']))
