"""Maintainer-only single-file Setup build; no network or CI."""
import argparse, hashlib, json, os, pathlib, subprocess, tempfile
from repack_private import sha
HERE=pathlib.Path(__file__).resolve().parent
p=argparse.ArgumentParser()
p.add_argument('--app',required=True,type=pathlib.Path)
p.add_argument('--manifest',required=True,type=pathlib.Path)
p.add_argument('--out',required=True,type=pathlib.Path)
p.add_argument('--go',default='go')
a=p.parse_args()
app=a.app.resolve();out=a.out.resolve()
m=json.loads(a.manifest.read_text());digest=sha(app)
if digest!=m['portableSha256']: raise SystemExit('Portable checksum mismatch')
if out.exists(): raise SystemExit('Output already exists')
version=json.loads((HERE.parent/'desktop/package.json').read_text())['version']
subprocess.run([a.go,'version'],check=True)
with tempfile.TemporaryDirectory() as td:
    stub=pathlib.Path(td)/'SetupStub.exe'
    subprocess.run([a.go,'test','./...'],cwd=HERE,env={**os.environ,'KAPPADEX_TEST_ARCHIVE':str(app)},check=True)
    subprocess.run([a.go,'build','-buildvcs=false','-trimpath','-ldflags',f'-s -w -H=windowsgui -X main.version={version} -X main.edition=studio -X main.appSHA={digest}','-o',str(stub),'.'],cwd=HERE,env={**os.environ,'GOOS':'windows','GOARCH':'amd64','CGO_ENABLED':'0'},check=True)
    subprocess.run([os.sys.executable,str(HERE/'pack.py'),'--stub',str(stub),'--app',str(app),'--app-sha',digest,'--out',str(out)],check=True)
    if out.open('rb').read(2)!=b'MZ': raise SystemExit('Not a Windows PE executable')
print('Setup SHA256:',sha(out))
