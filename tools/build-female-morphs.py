#!/usr/bin/env python3
"""Add CC0 MakeHuman morphs to the exact M5.1 GLB; never reindex the base.
python3 tools/build-female-morphs.py [--source /path/to/pinned/makehuman]
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
import struct
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--source', type=Path)
parser.add_argument('--output-dir', type=Path, default=ROOT / 'models')
parser.add_argument('--uncorrected', action='store_true', help='Reproduce the historical pre-4V model')
args = parser.parse_args()
args.output_dir.mkdir(parents=True, exist_ok=True)
glb_path = args.output_dir / 'body-female-parametric.glb'
report_path = args.output_dir / 'body-female-parametric.source.json'
if glb_path.exists() or report_path.exists():
    parser.error('Choose a fresh output directory to preserve prior results.')

HASHES = {
    'universal-female-young-averagemuscle-averageweight.target': '4ba5396ddabda448ece15650a566fbebfbb10239256ccb201e8f883429e12249',
    'universal-female-young-averagemuscle-maxweight.target': '3648e7f9b34d947726161b563b90ba92b29860bac4c4f82aea3cec37bad2bb4e',
    'universal-female-young-averagemuscle-minweight.target': 'e53a4afc87ac2703460a59e8290b1111478aeee5c02ece6735328c1f8c62eb63',
    'universal-female-young-maxmuscle-averageweight.target': '2e56b09b44a8497b927585447fdaac5ea7293521d1f3a3df1059495873c53f4e',
    'universal-female-young-maxmuscle-maxweight.target': '1b4600abf475b517db2379338a4d36a5f77fb1ad94fd0b210451bfeaa9e7e9b6',
    'universal-female-young-maxmuscle-minweight.target': '05351f0063429f4e1e484501b73997a6fb129b93939db355d108f98d5479fb10',
    'universal-female-young-minmuscle-averageweight.target': 'ab588aadac1ce474969f38b3dbc08c2dc081e861a223f70250e5cae135d054a3',
    'universal-female-young-minmuscle-maxweight.target': '66600ccaea3d4c54b1427c81f49160a7cbb2794fbcb7a695ec6e6a4743d72364',
    'universal-female-young-minmuscle-minweight.target': '856167f0a03efedd69f91e1cbad065957c8e8fef6acaaaf5b85a32b0f018fa67',
}
manifest_hash = hashlib.sha256((ROOT / 'models/body-female.source.json').read_bytes()).hexdigest()
if manifest_hash != 'f563b647d62588d4637297897e45a696297eb5aa9c08918a5fc2c6330273bc04':
    raise ValueError('Unexpected M5.1 manifest or vertex mapping')

manifest = json.loads((ROOT / 'models/body-female.source.json').read_text())
base = (ROOT / 'models/body-female.glb').read_bytes()
if hashlib.sha256(base).hexdigest() != manifest['glbSha256']:
    raise ValueError('Unexpected M5.1 GLB')
json_len = struct.unpack_from('<I', base, 12)[0]
gltf = json.loads(base[20:20+json_len])
binary = bytearray(base[28+json_len:])
ids = manifest['originalVertexIds']


def accessor(index):
    a = gltf['accessors'][index]
    v = gltf['bufferViews'][a['bufferView']]
    components = 3 if a['type'] == 'VEC3' else 1
    code = 'f' if a['componentType'] == 5126 else 'H'
    return list(struct.unpack_from('<' + code * (a['count'] * components), binary, v.get('byteOffset', 0)))


positions, base_normals, indices = accessor(0), accessor(1), accessor(2)
sources = []


def target(muscle, weight):
    path = f'makehuman/data/targets/macrodetails/universal-female-young-{muscle}muscle-{weight}weight.target'
    url = f"https://raw.githubusercontent.com/makehumancommunity/makehuman/{manifest['upstreamCommit']}/{path}"
    data = (args.source / path).read_bytes() if args.source else urllib.request.urlopen(url, timeout=30).read()
    digest = hashlib.sha256(data).hexdigest()
    if digest != HASHES[Path(path).name] or b'explicitly released as CC0' not in data:
        raise ValueError(f'Unexpected source or license: {path}')
    sources.append({'path': path, 'url': url, 'sha256': digest, 'license': 'CC0-1.0'})
    offsets = {}
    for line in data.decode().splitlines():
        if not line.strip() or line.lstrip().startswith('#'):
            continue
        i, *values = line.split()
        offsets[int(i)] = [float(x) * manifest['metersPerSourceUnit'] for x in values]
    return [v for i in ids for v in offsets.get(i, (0, 0, 0))]


def normals(pos):
    result = [0.0] * len(pos)
    for a, b, c in zip(indices[::3], indices[1::3], indices[2::3]):
        a, b, c = a*3, b*3, c*3
        u = [pos[b+j]-pos[a+j] for j in range(3)]
        v = [pos[c+j]-pos[a+j] for j in range(3)]
        cross = (u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0])
        for i in (a, b, c):
            for j in range(3):
                result[i+j] += cross[j]
    for i in range(0, len(result), 3):
        length = math.sqrt(sum(v*v for v in result[i:i+3])) or 1
        for j in range(3):
            result[i+j] /= length
    return result


def append(values):
    while len(binary) % 4:
        binary.append(0)
    chunk = struct.pack('<' + 'f'*len(values), *values)
    view = len(gltf['bufferViews'])
    gltf['bufferViews'].append({'buffer': 0, 'byteOffset': len(binary), 'byteLength': len(chunk), 'target': 34962})
    binary.extend(chunk)
    index = len(gltf['accessors'])
    gltf['accessors'].append({'bufferView': view, 'componentType': 5126, 'count': len(ids), 'type': 'VEC3',
                            'min': [min(values[j::3]) for j in range(3)],
                            'max': [max(values[j::3]) for j in range(3)]})
    return index


neutral = target('average', 'average')
targets, names, grid = [], [], []
for mi, muscle in enumerate(('min', 'average', 'max')):
    for wi, weight in enumerate(('min', 'average', 'max')):
        if mi == wi == 1:
            continue
        delta = [v-n for v, n in zip(target(muscle, weight), neutral)]
        absolute = [p+d for p, d in zip(positions, delta)]
        normal_delta = [v-n for v, n in zip(normals(absolute), base_normals)]
        targets.append({'POSITION': append(delta), 'NORMAL': append(normal_delta)})
        names.append(f'muscle_{muscle}__weight_{weight}')
        grid.append({'muscle': mi/2, 'fat': wi/2, 'name': names[-1]})
mesh = gltf['meshes'][0]
mesh['name'] = 'MakeHuman adult female — same M5.1 topology, 8 joint morph targets'
mesh['primitives'][0]['targets'] = targets
mesh['weights'] = [0] * len(targets)
mesh['extras'] = {'targetNames': names, 'gfitGrid': grid}
gltf['buffers'][0]['byteLength'] = len(binary)
gltf['asset']['generator'] = 'GFIT M5.2-A morph packer; exact M5.1 base buffers'
payload = json.dumps(gltf, separators=(',', ':'), ensure_ascii=True).encode()
payload += b' ' * (-len(payload) % 4)
binary += b'\0' * (-len(binary) % 4)
output = struct.pack('<III', 0x46546C67, 2, 28+len(payload)+len(binary))
output += struct.pack('<II', len(payload), 0x4E4F534A) + payload
output += struct.pack('<II', len(binary), 0x004E4942) + binary
ORIGINAL_SHA = 'de5df04dbd59b76666eb9fcc2589e5f016f5bdc8129960d9d7bd330e73723a6b'
APPROVED_SHA = '0df0a040cd4876f3bbb9da2c218d61aeaa7ab1e2441924ba1138bc20a87c6818'


def apply_gfit_4v():
    """Apply the audited edit after Float32 packing, without changing CC0 inputs."""
    influence = 0.64  # (1 - 2 * 0.1)**2 at sliders 0/0
    edits = [(5794, 'Z', -0.070), (12391, 'Z', -0.070),
             (5996, 'X', 0.060), (12593, 'X', -0.060)]
    name = 'muscle_min__weight_min'
    entry = targets[names.index(name)]
    def offset(key):
        view = gltf['accessors'][entry[key]]['bufferView']
        return gltf['bufferViews'][view]['byteOffset']

    touched, changes = set(), []
    for vertex, axis, mm in edits:
        index = ids.index(vertex)
        touched.add(index)
        addr = offset('POSITION') + 4 * (3 * index + 'XYZ'.index(axis))
        old = struct.unpack_from('<f', binary, addr)[0]
        struct.pack_into('<f', binary, addr, old + mm / influence / 1000)
        changes.append(dict(originalId=vertex, axis=axis, effectiveMm=mm,
                            unitMm=round(mm / influence, 9)))

    triangles = list(zip(indices[::3], indices[1::3], indices[2::3]))
    incident = [i for i, face in enumerate(triangles) if touched.intersection(face)]
    ring = sorted({v for i in incident for v in triangles[i]})
    if (len(touched), len(incident), len(ring)) != (4, 24, 28):
        raise ValueError('Unexpected 4V vertex mapping or topology')
    # Use all adjacent faces for the area average, writing only the affected ring.
    absolute = [p+d for p, d in zip(positions, accessor(entry['POSITION']))]
    corrected = normals(absolute)
    for index in ring:
        for k in range(3 * index, 3 * index + 3):
            struct.pack_into('<f', binary, offset('NORMAL') + 4*k,
                             corrected[k] - base_normals[k])
    return dict(name='GFIT 4V', target=name, originalSha256=ORIGINAL_SHA,
                influenceAt00=influence, edits=changes, incidentTriangles=incident,
                normalOriginalIds=[ids[i] for i in ring],
                normals='Area-weighted at unit influence on packed Float32 positions',
                restore='Use --uncorrected with a fresh output directory')


if hashlib.sha256(output).hexdigest() != ORIGINAL_SHA:
    raise ValueError('Uncorrected MakeHuman result differs from reference')
if not args.uncorrected:
    correction = apply_gfit_4v()
    output = output[:28+len(payload)] + binary
    if hashlib.sha256(output).hexdigest() != APPROVED_SHA:
        raise ValueError('4V result differs from the approved GLB')
glb_path.write_bytes(output)
report = {'license': 'CC0-1.0', 'basePath': 'models/body-female.glb',
          'baseManifest': 'models/body-female.source.json', 'baseManifestSha256': manifest_hash,
          'originalVertexIds': ids, 'metersPerSourceUnit': manifest['metersPerSourceUnit'],
          'sliderRange': [0, 50, 100], 'parameterRange': [0.1, 0.5, 0.9],
          'method': 'Relative position offsets minus center. Recomputed unit normals minus base normals.',
          'upstreamCommit': manifest['upstreamCommit'], 'baseGlbSha256': manifest['glbSha256'],
          'sha256': hashlib.sha256(output).hexdigest(), 'bytes': len(output), 'sources': sources,
          'vertexCount': len(ids), 'triangleCount': len(indices)//3, 'morphs': grid,
          'baseBuffers': 'M5.1 POSITION, NORMAL, indices copied byte-for-byte; same vertex IDs and topology',
          'interpolation': 'nonnegative bilinear weights on the 3x3 weight/muscle grid; neutral implicit'}
if not args.uncorrected:
    report['gfitCorrection'] = correction
report_path.write_text(json.dumps(report, indent=2)+'\n')
print(f'Packed {len(targets)} morphs, {len(output):,} bytes; M5.1 unchanged')
