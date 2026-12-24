// Optional local encoder acquisition, not a redistribution of upstream binaries.
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const {createHash}=require('node:crypto');
const fs=require('node:fs/promises');
const path=require('node:path');
const {Readable,Transform}=require('node:stream');
const {pipeline}=require('node:stream/promises');
const exec=promisify(execFile);
// A numbered upstream release is retained independently of rotating daily builds.
const PIN=Object.freeze({version:'8.1.2',archive:'ffmpeg-8.1.2-essentials_build.zip',tag:'8.1.2',sha256:'db580001caa24ac104c8cb856cd113a87b0a443f7bdf47d8c12b1d740584a2ec',bytes:109728040,repository:'https://github.com/GyanD/codexffmpeg'});
const PREVIOUS_MANAGED=Object.freeze({version:'n8.1.4-18-g22b33bc196',archive:'ffmpeg-n8.1.4-18-g22b33bc196-win64-gpl-8.1.zip'});
const expectedRoot=PIN.archive.slice(0,-4);
const run=(exe,args,extra={})=>exec(exe,args,{timeout:12000,maxBuffer:4*1024*1024,windowsHide:true,...extra});
async function checkEncoder(exe){try{const [v,e,p]=await Promise.all([run(exe,['-version']),run(exe,['-hide_banner','-encoders']),run(exe,['-hide_banner','-protocols'])]);return /ffmpeg version/i.test(v.stdout)&&/\blibx264\b/.test(e.stdout)&&/\baac\b/.test(e.stdout)&&/\brtmps\b/.test(p.stdout)}catch{return false}}
function managedPath(home,pin=PIN){return path.join(home,'encoders',pin.version,pin.archive.slice(0,-4),'bin','ffmpeg.exe')}
function releaseUrl(pin=PIN){return pin.repository+'/releases/download/'+pin.tag+'/'+pin.archive}
async function getEncoder(home,ask,progress=()=>{}){
 if(process.env.KAPPADEX_FFMPEG){if(!path.isAbsolute(process.env.KAPPADEX_FFMPEG)||!await checkEncoder(process.env.KAPPADEX_FFMPEG))throw Error('KAPPADEX_FFMPEG must name an absolute, compatible FFmpeg executable.');return process.env.KAPPADEX_FFMPEG}
 const managed=managedPath(home);if(await checkEncoder(managed))return managed;
 // Do not strand an already working installation when the upstream download pin changes.
 const previous=managedPath(home,PREVIOUS_MANAGED);if(await checkEncoder(previous))return previous;
 if(await checkEncoder('ffmpeg'))return 'ffmpeg';
 if(process.platform!=='win32'||process.arch!=='x64')throw Error('Install a compatible FFmpeg build for this operating system and set KAPPADEX_FFMPEG.');
 if(!await ask(PIN))return null;
 const base=path.join(home,'encoders');await fs.mkdir(base,{recursive:true});const stage=await fs.mkdtemp(path.join(base,'.acquire-'));
 try{
  const archive=path.join(stage,'download.zip'),unpacked=path.join(stage,'unpacked');
  const response=await fetch(releaseUrl(),{signal:AbortSignal.timeout(180000),redirect:'follow'});
  if(!response.ok||!response.body)throw Error('Pinned FFmpeg '+PIN.version+' download unavailable (HTTP '+response.status+'); no files installed. Retry setup or select an existing compatible FFmpeg executable.');
  const hash=createHash('sha256');let bytes=0;
  const meter=new Transform({transform(chunk,encoding,cb){bytes+=chunk.length;if(bytes>PIN.bytes)return cb(Error('Encoder download exceeded pinned size'));hash.update(chunk);progress(bytes,PIN.bytes);cb(null,chunk)}});
  await pipeline(Readable.fromWeb(response.body),meter,require('node:fs').createWriteStream(archive,{flags:'wx'}));
  if(bytes!==PIN.bytes||hash.digest('hex')!==PIN.sha256)throw Error('Encoder integrity verification failed.');
  const ps=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
  await run(ps,['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::ExtractToDirectory($env:KD_ARCHIVE,$env:KD_DEST)"],{timeout:180000,env:{...process.env,KD_ARCHIVE:archive,KD_DEST:unpacked}});
  const exe=path.join(unpacked,expectedRoot,'bin','ffmpeg.exe');if(!await checkEncoder(exe))throw Error('Pinned encoder failed compatibility checks.');
  const dest=path.join(base,PIN.version);try{await fs.rename(unpacked,dest)}catch(e){if(!await checkEncoder(managed))throw Error('Encoder installation destination exists; no overwrite performed.')}
  return managed;
 }finally{await fs.rm(stage,{recursive:true,force:true})}
}
module.exports={PIN,getEncoder,checkEncoder,managedPath,releaseUrl};
