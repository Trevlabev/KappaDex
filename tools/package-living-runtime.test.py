import hashlib,json,pathlib,subprocess,tempfile,zipfile
ROOT=pathlib.Path(__file__).resolve().parents[1];SRC=pathlib.Path(r'C:\Users\grenk\Downloads\KappaDex-Living-0.2.0-P.zip')
def test_private_runtime_pack():
 if not SRC.exists(): return
 with tempfile.TemporaryDirectory() as d:
  out=pathlib.Path(d)/'living.zip';subprocess.run(['python',str(ROOT/'tools/package-living-runtime.py'),str(SRC),'--out',str(out)],check=True)
  with zipfile.ZipFile(out) as z:
   names=z.namelist();assert 'living-assets/manifest.json' in names;assert all(n.startswith('living-assets/') for n in names);assert not any(n.endswith(('.blend','.glb','.rxdata','.dat')) for n in names)
   m=json.loads(z.read('living-assets/manifest.json'))
   for n,meta in m['files'].items():
    b=z.read('living-assets/'+n);assert len(b)==meta['bytes'];assert hashlib.sha256(b).hexdigest()==meta['sha256']
