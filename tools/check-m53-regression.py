"""Run legacy QA with all writable reports isolated from the repository."""
from pathlib import Path
import json, os, hashlib, tempfile, shutil, subprocess, struct
root=Path(__file__).resolve().parents[1]
out=Path(os.environ.get('OUT','m53-review')).resolve()/'qa'
out.mkdir(parents=True,exist_ok=True)
def git(*args):return subprocess.check_output(['git',*args],cwd=root)
def sha(b):return hashlib.sha256(b).hexdigest()
base='4bf81e5b032ed3364bcaae5eb942db160dbcdb7a'
assert git('rev-parse','HEAD').decode().strip()==base
git('diff','--exit-code',base,'--','index.html','styles.css','script.js','calculadora.html','img','vendor','models','tools/build-body.py','tools/build-female-shoulders.py')
def raw(b):
 n=struct.unpack_from('<I',b,12)[0]
 j=json.loads(b[20:20+n]);buf=b[28+n:]
 def data(a):
  v=j['bufferViews'][a['bufferView']]
  o=v.get('byteOffset',0)
  return buf[o:o+v['byteLength']]
 return list(map(data,j['accessors']))
hashes={}
for sex in ('male','female'):
 arrays=[]
 for suffix in ('','-parametric','-shoulders'):
  f='models/body-'+sex+suffix+'.glb'
  b=(root/f).read_bytes()
  assert git('show',base+':'+f)==b
  src=json.loads((root/f).with_suffix('.source.json').read_bytes())
  assert sha(b)==src.get('sha256',src.get('glbSha256'))
  hashes[f]=sha(b)
  arrays.append(raw(b))
 a,m,s=arrays
 assert [len(t) for t in arrays]==[3,19,23] and a==m[:3] and m==s[:19]
ref=json.loads((root/'docs/m5-2-a/4v/diferencias.json').read_bytes())
for i,count in [(3,4),(4,28)]:
 r=ref['buffers'][i]
 assert sha(s[i])==r['after'] and len(r['changes'])==count
ids=json.loads((root/'models/body-female-parametric.source.json').read_bytes())
for k in ids['gfitCorrection']['normalOriginalIds']:
 i=ids['originalVertexIds'].index(k)
 assert all(struct.unpack_from('<fff',v,i*12)==(0,0,0) for v in s[19:])
(out/'integridad.json').write_text(json.dumps(dict(base=base,hashes=hashes,neutralAndGlobalAccessorsEqual=True,correction=[4,28],shoulderLeak=False),indent=2))
with tempfile.TemporaryDirectory() as d:
 dest=Path(d)
 for path in ['img','models','vendor','tools']:
  shutil.copytree(root/path,dest/path)
 for f in root.iterdir():
  if f.is_file():shutil.copyfile(f,dest/f.name)
 (dest/'docs').mkdir()
 # The original M4 harness writes historical files and requires a pre-M1
 # ancestor absent in this shallow checkout. The Git guard runs above.
 src=(root/'tools/verify-3d.cjs').read_text()
 lines=[line for line in src.splitlines() if not ("execFileSync('git'" in line and '7059c66' in line)]
 assert len(lines)==len(src.splitlines())-1
 (dest/'tools/verify-3d.cjs').write_text('\n'.join(lines))
 with (out/'regresion.log').open('w') as log:
  subprocess.run(['node','tools/verify-3d.cjs'],cwd=d,stdout=log,stderr=subprocess.STDOUT,check=True)
 shutil.copyfile(dest/'docs/milestone-4-browser.json',out/'regresion-m4.json')
