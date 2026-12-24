#!/usr/bin/env python3
import argparse, hashlib, json, os, pathlib, re, shutil, struct, subprocess, zipfile
P=pathlib.Path(__file__).resolve().parent
H_EXE='38e5abfdd9197e9ef08a9068e570f37fb12865ee7a7a41795d1afdb1e768d74e'
H_ZIP='a98fbdc4bdd404c05edb2e35d24eda652c225dfa7338edb65b05611ce8e150d4'
SOURCE='816437d408c1aa2ac7b15450b2ba6b2e25f63fe6'
OUT='KappaDex-Studio-Setup.exe'
def digest(p):
    with p.open('rb') as f: return hashlib.file_digest(f,'sha256').hexdigest()
def ns(s):
    return s.replace('$','$$').replace('/',chr(92))
def host_path_definitions(root):
    # All paths consumed by the compiler use the compiler host's native path
    # representation. Runtime paths in generated uninstall macros stay Windows
    # paths. The payload wildcard is appended using the same native separator.
    if not root.is_absolute() or any(c in str(root) for c in ('$','"',chr(13),chr(10),'?','*')):
        raise ValueError('Choose an absolute NSIS workspace path without control or NSIS metacharacters')
    separator='\\' if isinstance(root,pathlib.PureWindowsPath) else '/'
    work=root/'build'
    return {
        'KD_ICON':str(root/'branding'/'kappadex.ico'),
        'KD_WIZARD_BMP':str(root/'branding'/'wizard.bmp'),
        'KD_WIZARD_SMALL_BMP':str(root/'branding'/'wizard-small.bmp'),
        'KD_FILES_NSH':str(work/'files.nsh'),
        'KD_DIRSCHECK_NSH':str(work/'dirscheck.nsh'),
        'KD_REMOVE_NSH':str(work/'remove.nsh'),
        'KD_PAYLOAD_GLOB':str(work/'payload')+separator+'*',
        'KD_OUTPUT':str(root/OUT),
    }
def payload_include_lines():
    return ['  SetOutPath "$Work"','  File /r "${KD_PAYLOAD_GLOB}"']
def safe(name):
    parts=name.rstrip('/').split('/')
    return all(re.fullmatch(r"[A-Za-z0-9_ .,@+~()'-]+",x) and x[-1] not in '. ' and not re.match(r'^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)',x,re.I) for x in parts)
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('donor',type=pathlib.Path)
    ap.add_argument('--portable',action='store_true',help='input is a qualified Windows portable ZIP')
    ap.add_argument('--payload-sha256')
    ap.add_argument('--commit')
    ap.add_argument('--release',default='1.0.0-beta.4-preview.1')
    ap.add_argument('--makensis',default='makensis')
    a=ap.parse_args()
    if a.portable:
        if not re.fullmatch(r'[0-9a-f]{64}',a.payload_sha256 or '') or not re.fullmatch(r'[0-9a-f]{40}',a.commit or ''): raise SystemExit('Supply exact portable SHA-256 and source commit')
    elif digest(a.donor)!=H_EXE: raise SystemExit('Donor hash mismatch')
    if not re.fullmatch(r'[0-9A-Za-z.-]{5,50}',a.release): raise SystemExit('Invalid release name')
    work=P/'build'; work.mkdir(exist_ok=True)
    payload=work/'payload'
    if payload.exists(): shutil.rmtree(payload)
    payload.mkdir()
    z=a.donor if a.portable else work/'payload.zip'
    if not a.portable:
        with a.donor.open('rb') as src,z.open('wb') as dst:
            src.seek(-128-188133525,2)
            remaining=188133525
            while remaining:
                block=src.read(min(remaining,1024*1024))
                if not block: raise SystemExit('Truncated donor')
                dst.write(block); remaining-=len(block)
    payload_hash=a.payload_sha256 if a.portable else H_ZIP
    if digest(z)!=payload_hash: raise SystemExit('Portable ZIP hash mismatch')
    manifest={}
    with zipfile.ZipFile(z) as ar:
        items = ar.infolist()
        filenames=[i.filename.rstrip('/').lower() for i in items]
        if len(set(filenames))!=len(items) or any(not safe(i.filename) or i.external_attr >> 28 == 10 for i in items):
            raise SystemExit('Unexpected payload file name or type')
        for i in items:
            dest=payload/i.filename
            if i.is_dir(): dest.mkdir(exist_ok=True,parents=True); continue
            dest.parent.mkdir(exist_ok=True,parents=True)
            with ar.open(i) as src,dest.open('wb') as dst: shutil.copyfileobj(src,dst)
            manifest[i.filename]=digest(dest)
    required={'KappaDex Studio.exe','LICENSE','LICENSES.chromium.html','resources/app/main.cjs','resources/app/preload.cjs','resources/standalone/server.mjs','resources/standalone/public/living-interface.mjs','resources/adapters/rejuvenation/KappaLink.rb'}
    if not required <= manifest.keys(): raise SystemExit(f'Missing runtime entry: {sorted(required-manifest.keys())}')
    with (payload/'KappaDex Studio.exe').open('rb') as e:
        if e.read(2)!=b'MZ': raise SystemExit('Invalid Electron executable')
        e.seek(60); offset=struct.unpack('<I',e.read(4))[0]; e.seek(offset)
        if e.read(6)!=b'PE\0\0\x64\x86': raise SystemExit('Expected Windows x64 Electron runtime')
    app_version=json.loads((payload/'resources/app/package.json').read_text())['version']
    version_match=re.fullmatch(r'(\d+)\.(\d+)\.(\d+)(?:-beta\.(\d+))?',app_version)
    if not version_match or any(int(n)>65535 for n in version_match.groups() if n is not None): raise SystemExit('Invalid application version for Windows version metadata')
    product_version='.'.join(n or '0' for n in version_match.groups())
    dirs=sorted([p.relative_to(payload).as_posix() for p in payload.rglob('*') if p.is_dir()],key=lambda n:(n.count('/'),n))
    def write(name,lines): (work/name).write_text('\n'.join(lines)+'\n',encoding='utf-8')
    write('files.nsh',payload_include_lines())
    write('dirscheck.nsh',[f'  !insertmacro CheckPayloadDir "{ns(d)}"' for d in dirs])
    write('remove.nsh',[f'  Delete "$Work\\{ns(p)}"' for p in sorted(manifest)]+[f'  RMDir "$Work\\{ns(d)}"' for d in reversed(dirs)]+['  Delete "$Work\\.kappadex-wizard"','  Delete "$Work\\Uninstall.exe"','  RMDir "$Work"'])
    evidence=P/'evidence'; evidence.mkdir(exist_ok=True)
    (evidence/'payload-sha256.json').write_text(json.dumps(manifest,indent=2,sort_keys=True)+'\n')
    ver=subprocess.check_output([a.makensis,'-VERSION']).decode().strip()
    if not ver.startswith('v3.11'): raise SystemExit(f'Expected NSIS 3.11, got {ver}')
    # Native Windows MakeNSIS uses slash options; Unix builds use hyphens.
    option = '/' if os.name == 'nt' else '-'
    # A single absolute host path contract covers every compiler input, the
    # generated includes and their File glob, plus the intended output.
    paths=host_path_definitions(P)
    for define,value in paths.items():
        if define not in ('KD_PAYLOAD_GLOB','KD_OUTPUT') and not pathlib.Path(value).is_file():
            raise SystemExit(f'Missing NSIS compiler input: {define}')
    if not payload.is_dir(): raise SystemExit('Missing payload directory')
    path_args=[option+f'D{define}={value}' for define,value in paths.items()]
    log_path=evidence/'compile.log'
    with log_path.open('w',encoding='utf-8',errors='replace') as log:
        completed=subprocess.run([a.makensis,option+'V3',option+f'DPAYLOAD=studio-{payload_hash[:16]}',option+f'DRELEASE={a.release}',option+f'DPRODUCT_VERSION={product_version}',*path_args,str(P/'KappaDex.nsi')],cwd=P,stdout=log,stderr=subprocess.STDOUT)
    if completed.returncode:
        # CI must retain the actual compiler failure rather than only its exit code.
        print(log_path.read_text(encoding='utf-8',errors='replace')[-12000:])
        raise SystemExit(f'NSIS compilation failed ({completed.returncode})')
    exe=P/OUT
    with exe.open('rb') as f:
        assert f.read(2)==b'MZ'; f.seek(60); off=struct.unpack('<I',f.read(4))[0]; f.seek(off); assert f.read(4)==b'PE\0\0'
    (evidence/'build.json').write_text(json.dumps(dict(source=a.commit if a.portable else SOURCE,release=a.release,app_version=app_version,donor_sha256=None if a.portable else H_EXE,payload_zip_sha256=payload_hash,payload_files=len(manifest),nsis_version=ver,installer=OUT,installer_bytes=exe.stat().st_size,installer_sha256=digest(exe)),indent=2)+'\n')
    print((evidence/'build.json').read_text())
if __name__=='__main__': main()
