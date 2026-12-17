// Private Windows Studio setup. Do not accept a renderer-controlled path,
// game executable, adapter bytes, transport URL, or arbitrary filename.
const fs=require('node:fs/promises'),path=require('node:path');
const {constants}=require('node:fs'),{createHash}=require('node:crypto');
const VERSION='14.0.27', MAX_FRAME=2*1024*1024+129;
const SHA='691704ce292ef8a60d849491012d4637d716b5b69fa16beb77e99882a55c4694';
const PREVIOUS_SHA='26db80458524e1a7d71a68cf437bf3598de2ed8670017645752844ee7bc3af82';
const opts={bigint:true},safe=constants.O_RDONLY|(constants.O_NOFOLLOW||0)|(constants.O_NONBLOCK||0);
const sum=b=>createHash('sha256').update(b).digest('hex'),result=(status,stage)=>stage?{status,stage}:{status};
function localPath(p){
 if(typeof p!=='string'||!path.isAbsolute(p)||p.includes('\0')||(process.platform==='win32'&&(!/^[A-Z]:[\\/]/i.test(p)||p.slice(2).includes(':'))))throw Error('local path required');
 return path.resolve(p);
}
const canonical=(a,b)=>process.platform==='win32'?a.toLowerCase()===b.toLowerCase():a===b;
const sameObject=(a,b)=>a.dev===b.dev&&a.ino===b.ino;
const same=(a,b)=>sameObject(a,b)&&a.size===b.size&&a.mtimeNs===b.mtimeNs&&a.ctimeNs===b.ctimeNs;
async function entry(p){try{return await fs.lstat(p,opts)}catch(e){if(e.code==='ENOENT')return null;throw e}}
async function directory(p){
 const s=await fs.lstat(p,opts);
 if(!s.isDirectory()||s.isSymbolicLink()||!canonical(await fs.realpath(p),p))throw Error('unsafe directory');
 return s;
}
// Windows may name a real folder through a short-name alias. Reject a
// selected junction/symlink, resolve the authorized root once, then keep
// strict canonical checks on every descendant and snapshot.
async function selectedDirectory(input){
 const p=localPath(input),st=await fs.lstat(p,opts);
 if(!st.isDirectory()||st.isSymbolicLink())throw Error('unsafe selected directory');
 const resolved=localPath(await fs.realpath(p)),actual=await directory(resolved);
 if(!sameObject(st,actual))throw Error('selected directory changed');
 return resolved;
}
async function bytes(p,limit){
 const st=await fs.lstat(p,opts);
 if(!st.isFile()||st.isSymbolicLink()||st.size<1n||st.size>BigInt(limit))throw Error('unsafe file');
 const f=await fs.open(p,safe);
 try{
  const start=await f.stat(opts);if(!same(start,st))throw Error('changed file');
  const value=Buffer.alloc(Number(start.size));let offset=0;
  while(offset<value.length){const n=(await f.read(value,offset,value.length-offset,offset)).bytesRead;if(!n)throw Error('changed file');offset+=n;}
  const end=await f.stat(opts),named=await fs.lstat(p,opts);
  if(named.isSymbolicLink()||!same(start,end)||!same(start,named))throw Error('changed file');
  return value;
 }finally{await f.close()}
}
const targetPaths=root=>({root,patch:path.join(root,'patch'),mods:path.join(root,'patch','Mods'),dest:path.join(root,'patch','Mods','KappaLink.rb'),spool:path.join(root,'KappaLink'),frame:path.join(root,'KappaLink','live.kdl')});
async function inspected(root){
 const x=targetPaths(await selectedDirectory(root));await directory(x.root);await directory(x.patch);await directory(path.join(x.root,'Data'));
 const exe=await entry(path.join(x.root,'Rejuvenation.exe'));
 if(!exe?.isFile()||exe.isSymbolicLink()||!/^\s*Title\s*=.*Rejuvenation/i.test((await bytes(path.join(x.root,'Game.ini'),4096)).toString('utf8').split(/\r?\n/).find(l=>/^\s*Title\s*=/i.test(l))||'')||!/patch[\\/]Mods/i.test((await bytes(path.join(x.root,'Modding.txt'),16384)).toString('utf8')))throw Error('unsupported layout');
 return x;
}
function createLiveSetup({profile,adapter}){
 const profilePath=localPath(profile);
 let active=null,busy=false,reading=false,registry=null;
 const selectRegistry=async()=>{
  const dir=await selectedDirectory(profilePath),file=path.join(dir,'kappalink-live-setup-v1.json');
  if(registry&&!canonical(registry,file))throw Error('profile directory changed');
  return registry=file;
 };
 const readRegistry=async()=>{await selectRegistry();if(!await entry(registry))return null;const r=JSON.parse((await bytes(registry,8192)).toString('utf8'));if(r.version!==VERSION||![SHA,PREVIOUS_SHA].includes(r.sha))throw Error('unsupported record');return r};
 async function checked(root){
  const x=await inspected(root);await directory(x.mods);x.rootIdentity=await directory(x.root);x.spoolIdentity=await directory(x.spool);
  if(sum(await bytes(x.dest,16384))!==SHA)throw Error('changed adapter');
  return x;
 }
 const resume=async()=>{
  if(busy)return result('busy');active=null;busy=true;
  try{const p=await readRegistry();if(!p)return result('unconfigured');active=await checked(p.root);return result('ready');}
  catch{return result('conflict')}finally{busy=false}
 };
 const install=async(root,{version,consent=false}={})=>{
  if(consent!==true)return result('denied');if(version!==VERSION)return result('version');if(busy)return result('busy');busy=true;
  let x,installDone=false,spoolDone=false,stage='adapter-read';
  try{
   // Windows source checkouts may translate line endings. Only normalize CRLF,
   // then independently pin and install the exact canonical source bytes.
   const payload=Buffer.from((await bytes(adapter,16384)).toString('utf8').replace(/\r\n/g,'\n'));
   if(sum(payload)!==SHA)return result('unsupported','adapter-checksum');
   stage='game-layout';x=await inspected(root);stage='profile';const prior=await readRegistry();
   stage='prepare-install';
   if(prior&&!canonical(await selectedDirectory(prior.root),x.root))return result('conflict');
   const managedUpgrade=prior?.sha===PREVIOUS_SHA;
   if(await entry(x.dest)){
    if(!prior)return result('conflict');
    try{active=await checked(x.root);return result('ready')}catch{return result('conflict')}
   }
   // An owner can move the previous mod out of Mods while the game is closed.
   // Only an already authorized legacy folder can reuse an existing spool.
   if((prior||await entry(x.spool))&&!managedUpgrade)return result('conflict');
   if(!await entry(x.mods))await fs.mkdir(x.mods);
   await directory(x.mods);await directory(x.patch);await directory(x.root);
   if(!await entry(x.spool)){await fs.mkdir(x.spool,{mode:0o700});spoolDone=true;}
   await directory(x.spool);
   // Exclusive file creation: never replace an existing mod, even on a race.
   stage='write-adapter';const f=await fs.open(x.dest,'wx',0o600);installDone=true;
   try{await f.writeFile(payload);await f.sync()}finally{await f.close()}
   stage='remember-setup';try{if(!prior)await fs.writeFile(registry,JSON.stringify({version:VERSION,sha:SHA,root:x.root}),{flag:'wx',mode:0o600});}
   catch{throw Error('cannot remember setup')}
   stage='verify-install';active=await checked(x.root);return result('installed');
  }catch{
   if(installDone&&x)try{await directory(x.mods);if(sum(await bytes(x.dest,16384))===SHA)await fs.unlink(x.dest)}catch{}
   if(spoolDone&&x)try{await directory(x.spool);await fs.rmdir(x.spool)}catch{}
   return result(installDone?'unavailable':'unsupported',stage);
  }finally{busy=false}
 };
 const forget=async()=>{if(busy)return result('busy');busy=true;active=null;try{await selectRegistry();if(await entry(registry)){await bytes(registry,8192);await fs.unlink(registry)}return result('forgotten')}catch{return result('blocked')}finally{busy=false}};
 const read=async()=>{
  if(!active)return result('unconfigured');if(busy||reading)return result('waiting');
  const x=active;reading=true;
  try{if(!sameObject(await directory(x.root),x.rootIdentity)||!sameObject(await directory(x.spool),x.spoolIdentity))return result('blocked');const st=await entry(x.frame);if(!st)return result('waiting');
   if(!st.isFile()||st.isSymbolicLink()||st.size>BigInt(MAX_FRAME))return result('blocked');
   let frame;try{frame=await bytes(x.frame,MAX_FRAME)}catch{return result('waiting')}
   if(!sameObject(await directory(x.spool),x.spoolIdentity))return result('blocked');return active===x?{status:'frame',bytes:Uint8Array.from(frame)}:result('unconfigured');
  }catch{return result('blocked')}finally{reading=false}
 };
 return Object.freeze({install,resume,read,forget});
}
module.exports={createLiveSetup};
