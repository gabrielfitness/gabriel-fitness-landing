from pathlib import Path
import runpy
globals().update({k:v for k,v in runpy.run_path(str(Path(__file__).with_name('build-female-shoulders.py'))).items() if not k.startswith('__')})
dst=root/'models/body-female-shoulders.glb'
b=dst.read_bytes()
j,p,B=read(b)
assert sha(b)==json.loads(dst.with_suffix('.source.json').read_bytes())['sha256']
assert p[:len(raw)]==raw and len(B)==23 and len(P)==13380 and len(F)==26756
assert all(x.tobytes()==y.tobytes() for x,y in zip(A,B))
assert j['accessors'][:19]==J['accessors'] and j['nodes']==J['nodes'] and j['materials']==J['materials']
neutral=(root/'models/body-female.glb').read_bytes()
assert sha(neutral)=='3f72e26e049afb984ff84baf6f0d510f177bc1eb4e43a12940bb6345d62e6fd2'
assert all(x.tobytes()==y.tobytes() for x,y in zip(read(neutral)[2],B))
