#!/usr/bin/env python3
import collections, hashlib, json, pathlib, sys
root=pathlib.Path(sys.argv[1])
manifest=json.loads(pathlib.Path(__file__).with_name('evidence').joinpath('payload-sha256.json').read_text())
allfiles=[(p,p.relative_to(root).as_posix()) for p in root.rglob('*') if p.is_file()]
seen={}
for p,n in allfiles:
  components=n.split('/')
  for i in range(len(components)):
    rel='/'.join(components[i:])
    if rel not in manifest: continue
    with p.open('rb') as f: actual=hashlib.file_digest(f,'sha256').hexdigest()
    if actual == manifest[rel]: seen[rel]=n
missing=sorted(set(manifest)-seen.keys())
if missing: raise SystemExit(f'{len(missing)} missing/mismatched: {missing[:30]}')
print(f'{len(seen)}/{len(manifest)} installer payload paths independently extracted and SHA-256 matched, including Electron and cinematic assets.')
print('Archived non-payload records: '+str(len(allfiles)-len(seen)))
