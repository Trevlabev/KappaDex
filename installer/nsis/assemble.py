#!/usr/bin/env python3
"""Reproduce a Studio portable by pairing a qualified Electron donor with exact tracked source."""
import argparse, hashlib, json, pathlib, subprocess, zipfile
ROOT=pathlib.Path(__file__).resolve().parents[2]
def sha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('donor_zip',type=pathlib.Path)
    ap.add_argument('output_zip',type=pathlib.Path)
    ap.add_argument('--donor-sha256',required=True)
    a=ap.parse_args()
    if sha(a.donor_zip)!=a.donor_sha256: raise SystemExit('Windows runtime donor checksum mismatch')
    commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip()
    tracked=set(subprocess.check_output(['git','ls-tree','-r','--name-only',commit],cwd=ROOT,text=True).splitlines())
    def packaged(n):
        if n.startswith('desktop/') and n.count('/')==1 and n.endswith(('.cjs','/package.json')):return 'resources/app/'+n.removeprefix('desktop/')
        if n=='sprite-library.js' or n=='adapters/rejuvenation/KappaLink.rb':return 'resources/'+n
        if n.startswith('standalone/'):
            if n.startswith(('standalone/public/','standalone/private-living/')) or n.count('/')==1 and n.endswith(('.mjs','/package.json')):return 'resources/'+n
        return None
    mapping={target:n for n in sorted(tracked) if (target:=packaged(n))}
    if len(mapping)<150: raise SystemExit('Source selection incomplete')
    stamp=(2026,1,1,0,0,0)
    def write(z,n,data):
        e=zipfile.ZipInfo(n,stamp);e.compress_type=zipfile.ZIP_DEFLATED
        z.writestr(e,data,compresslevel=3)
    with zipfile.ZipFile(a.donor_zip) as d,zipfile.ZipFile(a.output_zip,'w') as result:
        if 'KappaDex Studio.exe' not in d.namelist():raise SystemExit('Wrong runtime donor')
        # Retain version-pinned runtime and its licenses, replacing only tracked app code.
        for row in sorted(d.infolist(),key=lambda i:i.filename):
            n=row.filename
            if row.is_dir() or n=='KAPPADEX-BUILD.json' or n in mapping or n.startswith(('resources/app/','resources/standalone/','resources/adapters/')):continue
            if n.startswith('resources/') and '/native-process-audio/' not in n:raise SystemExit('Unexpected runtime resource '+n)
            write(result,n,d.read(row))
        for n,source in sorted(mapping.items()):
            write(result,n,subprocess.check_output(['git','show',f'{commit}:{source}'],cwd=ROOT))
        write(result,'KAPPADEX-BUILD.json',(json.dumps({'source':commit,'donor_sha256':a.donor_sha256,'app_entries':len(mapping)},sort_keys=True)+'\n').encode())
    print(json.dumps({'commit':commit,'entries':len(mapping),'portable_sha256':sha(a.output_zip)}))
if __name__=='__main__':main()
