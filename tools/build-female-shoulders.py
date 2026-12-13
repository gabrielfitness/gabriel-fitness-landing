from pathlib import Path
import json,struct,hashlib,sys,numpy as np
sha=lambda x:hashlib.sha256(x).hexdigest()
def save(p,x):Path(p).write_text(json.dumps(x,indent=2,ensure_ascii=False,allow_nan=False)+'\n')
def read(b):
 l=struct.unpack_from('<I',b,12)[0]
 j=json.loads(b[20:20+l]); binary=b[28+l:]
 a=[]
 for c in j['accessors']:
  v=j['bufferViews'][c['bufferView']]
  a.append(np.frombuffer(binary,'<u2' if c['componentType']==5123 else '<f4',offset=v.get('byteOffset',0),count=c['count']*(3 if c['type']=='VEC3' else 1)).reshape(-1,3))
 return j,binary,a
root=Path(__file__).resolve().parents[1]
src=root/'models/body-female-parametric.glb'
base=src.read_bytes()
meta=json.loads(src.with_suffix('.source.json').read_bytes())
assert sha(base)==meta['sha256']=='0df0a040cd4876f3bbb9da2c218d61aeaa7ab1e2441924ba1138bc20a87c6818'
ids=meta['originalVertexIds']; remap={v:i for i,v in enumerate(ids)}
J,raw,A=read(base)
P=A[0].astype(float);F=A[2].astype(int)
def unit(a):return a/np.linalg.norm(a,axis=-1,keepdims=True)
def cross(p):
 a,b,c=p[F].transpose(1,0,2)
 return np.cross(b-a,c-a)
def normals(p):
 n=np.zeros_like(P)
 np.add.at(n,F.ravel(),np.repeat(cross(p),3,axis=0))
 return unit(n)
sources=json.load(open(root/'tools/shoulder-cc0/sources.json'))
assert [i['sha256'] for i in sources['sources']]==['b78c40015e3e623294f6e4a00a176557ddd31e4424e46c1ed817b48711301b5f', 'ad633eb4c77f9868866472f23d2e413042ce6e051b01b081f8633e999d6e000f', '0d1994d9d45b5f7b5d4884262514fee53c6fd111bce1cc931a6fcb69f60aa8b6', '33d8d39af985071484836ebda826ab50332408256b1e6d2ab2240d480fd00295']
assert sources['commit']==meta['upstreamCommit']=='a8bc2d54ff0ac92e78ff71431b1023eda42bf482'
def offsets(direction):
 d=np.zeros_like(P);seen=set()
 for side in 'lr':
  name=f'{side}-upperarm-shoulder-muscle-{direction}.target'
  s,=[s for s in sources['sources'] if s['path'].endswith('/'+name)]
  b=((root/'tools/shoulder-cc0/targets')/name).read_bytes()
  assert sha(b)==s['sha256'] and b'explicitly released as CC0' in b
  for line in b.decode().splitlines():
   if not line.strip() or line.lstrip().startswith('#'):continue
   k,*xyz=line.split();k=int(k)
   assert k not in seen
   seen.add(k)
   if k in remap:d[remap[k]]=np.array(xyz,float)*.1
 return d
amplitudes={'decr':0.75,'incr':0.875}
def generate(out):
 j,pre,_=read(base);buf=bytearray(pre);mesh=j['meshes'][0];info=[]
 def append(x):
  i=len(j['accessors']);x=x.astype('<f4')
  j['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=x.nbytes,target=34962))
  buf.extend(x.tobytes())
  j['accessors'].append(dict(bufferView=len(j['bufferViews'])-1,componentType=5126,count=len(x),type='VEC3',min=x.min(0).tolist(),max=x.max(0).tolist()))
  return i
 for direction in ['decr','incr']:
  d=(amplitudes[direction]*offsets(direction)).astype('<f4')
  mask=d.any(1);ring=np.unique(F[mask[F].any(1)])
  n=np.zeros_like(d);n[ring]=(normals(P+d)-A[1])[ring]
  mesh['primitives'][0]['targets'].append(dict(POSITION=append(d),NORMAL=append(n)))
  name='shoulders_'+direction;mesh['weights'].append(0);mesh['extras']['targetNames'].append(name)
  info.append(dict(name=name,affectedOriginalIds=np.array(ids)[mask].tolist(),normalOriginalIds=np.array(ids)[ring].tolist(),maxMm=float(np.linalg.norm(d.astype(float),axis=1).max()*1000)))
 j['asset']['generator']='GFIT M5.2-B shoulders AB'
 j['buffers'][0]['byteLength']=len(buf)
 b=json.dumps(j,separators=(',',':')).encode();b+=b' '*(-len(b)%4)
 result=struct.pack('<4s4I',b'glTF',2,28+len(b)+len(buf),len(b),0x4e4f534a)+b+struct.pack('<II',len(buf),0x004e4942)+buf
 path=out/'body-female-shoulders.glb'
 with path.open('xb') as f:f.write(result)
 save(path.with_suffix('.source.json'),dict(revision='88230d756e667f6047d8e053d102618a5a428910',amplitude=amplitudes,vertices=len(P),triangles=len(F),baseManifestSHA256=sha(src.with_suffix('.source.json').read_bytes()),baseSHA256=sha(base),sha256=sha(result),inputs=sources,method='Multiply dm by 0.1 and amplitude before Float32 packing. Unit endpoint normals from female area-weighted incident faces, relative to base within one ring. Driver weights 0..1.',targets=info))
 print(sha(result),len(result),[v['maxMm'] for v in info])
if __name__=='__main__':
 out=Path(sys.argv[1]) if len(sys.argv)>1 else root/'models';out.mkdir(exist_ok=True)
 generate(out)
