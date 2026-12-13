"""Recheck only the flagged pairs with the nine source files and float64 arithmetic."""
import hashlib
import json
from pathlib import Path
import struct
import sys

import numpy as np

root = Path(__file__).resolve().parents[1]
report_dir = root / 'docs/m5-2-a/historico'
source_dir = Path(sys.argv[1])
manifest = json.loads((report_dir / 'body-female-parametric.source.json').read_text())
report = json.loads((report_dir / 'geometria.json').read_text())
base = (root / 'models/body-female.glb').read_bytes()
assert hashlib.sha256(base).hexdigest() == manifest['baseGlbSha256']
length = struct.unpack_from('<I', base, 12)[0]
glb = json.loads(base[20:20+length])


def vectors(index, dtype):
    view = glb['bufferViews'][index]
    offset = 28 + length + view.get('byteOffset', 0)
    return np.frombuffer(base, dtype, view['byteLength']//np.dtype(dtype).itemsize, offset).reshape(-1, 3)


positions = vectors(0, '<f4').astype(float)
faces = vectors(2, '<u2')
ids = manifest['originalVertexIds']
targets = []
for source in manifest['sources']:
    data = (source_dir / source['path']).read_bytes()
    assert hashlib.sha256(data).hexdigest() == source['sha256']
    offsets = {}
    for line in data.decode().splitlines():
        if line.strip() and not line.startswith('#'):
            vertex, *xyz = line.split()
            offsets[int(vertex)] = list(map(float, xyz))
    targets.append(np.array([offsets.get(i, (0, 0, 0)) for i in ids]) * 0.1)
assert not targets[0].any()


def crossings(first, second):
    # Segment/triangle intersections using barycentric coordinates, excluding edges.
    a, b, c = second
    for start, end in zip(first, np.roll(first, -1, axis=0)):
        matrix = np.column_stack((end-start, a-b, a-c))
        if abs(np.linalg.det(matrix)) < 1e-20:
            continue
        t, u, v = np.linalg.solve(matrix, a-start)
        if 0 < t < 1 and u > 0 and v > 0 and u+v < 1:
            yield start + t*(end-start)


events = []
for row in report['rows']:
    if not row['added']:
        continue
    points = positions.copy()
    for w, delta in zip(row['weights'], targets[1:], strict=True):
        points += w * delta
    for pair in row['added']:
        i, j = map(int, pair['pair'].split(':'))
        left, right = points[faces[i]], points[faces[j]]
        hits = list(crossings(left, right)) + list(crossings(right, left))
        events.append(dict(fat=row['fat'], muscle=row['muscle'], pair=pair['pair'],
                           sourceIds=[[ids[k] for k in faces[t]] for t in (i,j)],
                           crossingsMeters=[p.tolist() for p in hits]))
output = Path(sys.argv[2]) if len(sys.argv)>2 else Path('contactos-reproducidos.json')
assert not output.exists()
output.write_text(json.dumps(events, indent=2)+'\n')
print(len(events), 'events;', sum(bool(e['crossingsMeters']) for e in events), 'confirmed')
print(sorted(set(e['pair'] for e in events)))
print(np.array([p for e in events for p in e['crossingsMeters']]).min(axis=0))
print(np.array([p for e in events for p in e['crossingsMeters']]).max(axis=0))
