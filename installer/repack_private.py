"""Build private portable candidate from a hash-pinned qualified runtime donor.
No network, no public CI; the app payload is bound by pack.py at Setup compile.
"""
import argparse, hashlib, json, pathlib, re, zipfile
ROOT=pathlib.Path(__file__).resolve().parents[1]
def sha(p):
    h=hashlib.sha256()
    with p.open('rb') as f:
        for b in iter(lambda:f.read(1048576),b''): h.update(b)
    return h.hexdigest()
def build(donor, expected, out, manifest):
    actual=sha(donor)
    if actual!=expected: raise ValueError('Wrong donor SHA256')
    overlay={}
    for p in sorted((ROOT/'standalone/public').rglob('*')):
        if p.is_file(): overlay['resources/'+p.relative_to(ROOT).as_posix()]=p
    for p in sorted((ROOT/'standalone/private-living').glob('*.glb')):
        overlay['resources/'+p.relative_to(ROOT).as_posix()]=p
    for p in sorted((ROOT/'standalone').glob('*.mjs'))+[ROOT/'standalone/package.json']:
        overlay['resources/'+p.relative_to(ROOT).as_posix()]=p
    # Existing native audio, Electron runtime, license and binary material are kept exact.
    with zipfile.ZipFile(donor) as src, zipfile.ZipFile(out,'x',zipfile.ZIP_DEFLATED,compresslevel=4) as dst:
        for item in src.infolist():
            n=item.filename
            if n in overlay: continue
            dst.writestr(item,src.read(item))
        for n,p in sorted(overlay.items()): dst.write(p,n)
    with zipfile.ZipFile(donor) as src, zipfile.ZipFile(out) as dst:
        if dst.testzip() is not None: raise ValueError('Corrupt portable archive')
        same=0
        for item in src.infolist():
            if item.filename not in overlay:
                assert hashlib.sha256(src.read(item)).digest()==hashlib.sha256(dst.read(item.filename)).digest(),item.filename
                same+=1
        for n,p in overlay.items(): assert hashlib.sha256(dst.read(n)).hexdigest()==sha(p),n
        names=dst.namelist()
        assert len(names)==len({n.lower().rstrip('/') for n in names})
        assert all(not n.startswith('/') and '..' not in pathlib.PurePosixPath(n).parts and '\\' not in n for n in names)
        assert 'KappaDex Studio.exe' in names
        assert all(dst.getinfo(n).file_size>0 for n in overlay)
        result={'runtimeDonorSha256':actual,'portableSha256':sha(out),'portableBytes':out.stat().st_size,'entries':len(names),'unchangedDonorEntries':same,'canonicalOverlayFiles':len(overlay),'baseCommit':'e3bed1ad7a8736e0f86379aeba5e4dc604f6f938','declaredInputCommit':'689245a1e38d6b5fa07d44e65169dfde2661d38b','frontendBuild':re.search(r"FRONTEND_BUILD='([^']+)'",(ROOT/'standalone/public/diagnostics.mjs').read_text()).group(1),'privateReviewOnly':True,'encoder':'Existing consent-based verified upstream acquisition; not bundled','setup':'Not compiled; Windows Go SDK required'}
        manifest.write_text(json.dumps(result,indent=2)+'\n')
        print(json.dumps(result,indent=2))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--donor',type=pathlib.Path,required=True);p.add_argument('--donor-sha',required=True);p.add_argument('--out',type=pathlib.Path,required=True);p.add_argument('--manifest',type=pathlib.Path,required=True);a=p.parse_args();build(a.donor,a.donor_sha,a.out,a.manifest)
