#!/usr/bin/env bash
set -euo pipefail
root=$(pwd)
d=$(mktemp -d)
echo "$d"
mkdir "$d"/{qa,fig,models,tools}
cp -r tools/shoulder-cc0 tools/build-female-shoulders.py docs/m5-2-b/scripts/* "$d/tools/"
cp models/body-female.glb models/body-female-parametric.{glb,source.json} "$d/models/"
cp modelo-3d-morphs.js "$d/controls.mjs"
cp docs/m5-2-a/geometria.json "$d/ref.json"
cp docs/m5-2-a/4v/diferencias.json "$d/qa/ref4v.json"
cp docs/m5-2-a/4v/margen.json "$d/qa/refMargin.json"
cp -r vendor "$d/"
cd "$d"
export PYTHONDONTWRITEBYTECODE=1
python tools/build-female-shoulders.py
for f in models/body-female-shoulders.*; do cmp "$root/$f" "$f"; done
for i in 0 1 2; do node tools/matrix.cjs "$i"; done
python tools/geometry.py
node tools/continuity.cjs
python tools/feet.py
python - <<'PY'
import json
from pathlib import Path
def read(f):return json.loads(Path(f).read_bytes())
assert not any(read('qa/khronos.json')['issues'][k] for k in ['numErrors','numWarnings'])
for p in Path('qa').glob('states-*.json'):
 for r in read(p):
  assert not r['newPairs'] and not r['lost'] and len(r['hits'])==14
PY
if [[ ${RENDER:-0} == 1 ]]; then
  node tools/render.cjs
  python tools/sheets.py
fi
