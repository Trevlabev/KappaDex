"""Append verified local ZIPs to a native setup stub; never upload artwork."""
import argparse,hashlib,pathlib,struct,zipfile
ART="cb5fe293b6cd99b4fce7f744202bd16a37be90204b918ee86969f33e6b6c6754"
def main():
    p=argparse.ArgumentParser()
    p.add_argument("--stub",required=True,type=pathlib.Path)
    p.add_argument("--app",required=True,type=pathlib.Path)
    p.add_argument("--app-sha",required=True,help="SHA-256 from the matching validated portable artifact")
    p.add_argument("--art",type=pathlib.Path)
    p.add_argument("--living",type=pathlib.Path, help="private verified Living runtime pack")
    p.add_argument("--out",required=True,type=pathlib.Path)
    a=p.parse_args()
    app=a.app.read_bytes()
    art=a.art.read_bytes() if a.art else b""
    living=a.living.read_bytes() if a.living else b""
    if hashlib.sha256(app).hexdigest()!=a.app_sha.lower(): raise ValueError("wrong application ZIP")
    if art and hashlib.sha256(art).hexdigest()!=ART: raise ValueError("wrong private artwork ZIP")
    for f in (a.app,a.art,a.living):
        if f:
            with zipfile.ZipFile(f) as z:
                if z.testzip() is not None: raise ValueError("Corrupt ZIP")
    with a.out.open("xb") as out:
        out.write(a.stub.read_bytes());out.write(app);out.write(art);out.write(living)
        out.write(struct.pack("<8sQQQ32s32s32s",b"KDSETUP2",len(app),len(art),len(living),hashlib.sha256(app).digest(),hashlib.sha256(art).digest(),hashlib.sha256(living).digest()))
    print(a.out,hashlib.sha256(a.out.read_bytes()).hexdigest())
if __name__=="__main__": main()
