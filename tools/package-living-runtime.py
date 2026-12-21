"""Create a private runtime-only Living pack from the local 0.2.0-P archive."""
import argparse, hashlib, json, pathlib, zipfile
ALLOWED={'Dock.webp','Field02.webm','Field02.webp','Meridian.webp','Relay.webm','Relay.webp','popup-badge.webm','popup-encountered.webm','popup-recovered.webm'}; PREFIX='Living/assets/'
def main():
 ap=argparse.ArgumentParser();ap.add_argument('source',type=pathlib.Path);ap.add_argument('--out',required=True,type=pathlib.Path);a=ap.parse_args()
 with zipfile.ZipFile(a.source) as src:
  sums={'Living/'+line.split(None,1)[1].removeprefix('./'):line.split(None,1)[0] for line in src.read('Living/SHA256SUMS').decode().splitlines() if line.strip()}
  names=sorted(n for n in src.namelist() if n.startswith(PREFIX) and n.removeprefix(PREFIX) in ALLOWED)
  if not names: raise SystemExit('No runtime Living derivatives found')
  manifest={'schema':1,'source':'KappaDex-Living-0.2.0-P','private':True,'files':{}}
  a.out.parent.mkdir(parents=True,exist_ok=True)
  with zipfile.ZipFile(a.out,'x',zipfile.ZIP_DEFLATED) as dst:
   for n in names:
    data=src.read(n); digest=hashlib.sha256(data).hexdigest()
    if digest!=sums.get(n): raise SystemExit('Hash mismatch: '+n)
    rel=n.removeprefix(PREFIX);dst.writestr('living-assets/'+rel,data);manifest['files'][rel]={'sha256':digest,'bytes':len(data),'type':'video/webm' if rel.endswith('.webm') else 'image/webp'}
   dst.writestr('living-assets/manifest.json',json.dumps(manifest,sort_keys=True,indent=2)+'\n')
 print(hashlib.sha256(a.out.read_bytes()).hexdigest())
if __name__=='__main__': main()
