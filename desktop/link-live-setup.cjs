// Private Windows Studio setup. Do not accept a renderer-controlled path,
// game executable, adapter bytes, transport URL, or arbitrary filename.
const fs=require('node:fs/promises'),path=require('node:path');
const {Worker}=require('node:worker_threads');
const {constants}=require('node:fs'),{createHash,randomUUID}=require('node:crypto');
const VERSION='14.0.27', MAX_FRAME=2*1024*1024+129;
const SHA='3df17a7edc8a453a41e6663d508db524b841d4e662f1fa5f3ee8647fe9c89b98';
const PREVIOUS=new Set(['2a49d7c4a79f8059ba6ef444999802e7bcc458ba88d73d019adcf9e96e6628e1','636181dbe21794d80898c3fa4b123542788b85ef5da16c63ae43172b68e964ea','26db80458524e1a7d71a68cf437bf3598de2ed8670017645752844ee7bc3af82','691704ce292ef8a60d849491012d4637d716b5b69fa16beb77e99882a55c4694']);
const opts={bigint:true},safe=constants.O_RDONLY|(constants.O_NOFOLLOW||0)|(constants.O_NONBLOCK||0);
const normalized=b=>Buffer.from(b.toString('utf8').replace(/\r\n/g,'\n'));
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
function createLiveSetup({profile,adapter,legacyProfile=null}){
 const profilePath=localPath(profile);
 let active=null,busy=false,reading=false,registry=null,iconCatalog=null;
 const selectRegistry=async()=>{
  const dir=await selectedDirectory(profilePath),file=path.join(dir,'kappalink-live-setup-v1.json');
  if(registry&&!canonical(registry,file))throw Error('profile directory changed');
  return registry=file;
 };
 const readRegistry=async()=>{await selectRegistry();let source=registry;
  if(!await entry(source)){if(!legacyProfile||!await entry(legacyProfile))return null;const dir=await selectedDirectory(localPath(legacyProfile));source=path.join(dir,'kappalink-live-setup-v1.json');if(!await entry(source))return null;}
  const r=JSON.parse((await bytes(source,8192)).toString('utf8'));if(source===registry&&r.forgotten===true&&Object.keys(r).length===1)return {forgotten:true,source};if(r.version!==VERSION||r.sha!==SHA&&!PREVIOUS.has(r.sha))throw Error('unsupported record');return {...r,source}};
 async function checked(root){
  const x=await inspected(root);await directory(x.mods);x.rootIdentity=await directory(x.root);x.spoolIdentity=await directory(x.spool);
  if(sum(normalized(await bytes(x.dest,32768)))!==SHA)throw Error('changed adapter');
  return x;
 }
 async function remember(prior,root,forget=false){
  const record=forget?{forgotten:true}:{version:VERSION,sha:SHA,root};
  if(prior?.source!==registry){
   await fs.writeFile(registry,JSON.stringify(record),{flag:'wx',mode:0o600});return;
  }
  if(!forget&&!prior.forgotten&&prior.sha===SHA&&canonical(prior.root,root))return;
  const temporary=registry+'.'+randomUUID()+'.tmp';
  await fs.writeFile(temporary,JSON.stringify(record),{flag:'wx',mode:0o600});
  try{await fs.rename(temporary,registry)}finally{await fs.rm(temporary,{force:true})}
 }
 const install=async(root,{version,consent=false,onPhase}={})=>{
  if(consent!==true)return result('denied');if(version!==VERSION)return result('version');
  return configure(root,onPhase);
 };
 const resume=({onPhase}={})=>configure(null,onPhase);
 async function configure(root,onPhase){
  if(busy)return result('busy');busy=true;active=null;
  const restoring=root===null;
  let x,backup,installDone=false,spoolDone=false,stage='profile';
  try{
   const record=await readRegistry(),prior=record?.forgotten?null:record;
   if(restoring&&!prior)return result('unconfigured');
   stage='game-layout';x=await inspected(restoring?prior.root:root);
   if(prior&&!canonical(await selectedDirectory(prior.root),x.root))return result('conflict','different-root');
   stage='adapter-checksum';
   const payload=normalized(await bytes(adapter,32768));
   if(sum(payload)!==SHA)return result('unsupported',stage);
   stage='prepare-install';
   const mods=await entry(x.mods),spool=await entry(x.spool);
   if(mods)await directory(x.mods);
   if(spool)await directory(x.spool);
   const dest=mods&&await entry(x.dest);
   let oldSha=null;
   if(dest){
    if(!dest.isFile()||dest.isSymbolicLink())return result('conflict','existing-adapter-not-verified');
    oldSha=sum(normalized(await bytes(x.dest,32768)));
    if(oldSha!==SHA&&!PREVIOUS.has(oldSha))return result('conflict','existing-adapter-not-verified');
   }else if(spool&&!prior){
    return result('conflict','unowned-telemetry');
   }
   const action=oldSha&&oldSha!==SHA?'updated':prior&&(!dest||!spool)||dest&&!spool?'repaired':!dest?'installed':'reused';
   if(action!=='reused')onPhase?.({repaired:'repairing',updated:'updating',installed:'installing'}[action]);
   if(!mods)await fs.mkdir(x.mods);
   await directory(x.mods);await directory(x.patch);await directory(x.root);
   if(oldSha&&oldSha!==SHA){
    stage='back-up-adapter';backup=path.join(x.mods,'KappaLink-'+randomUUID()+'.bak');
    if(sum(normalized(await bytes(x.dest,32768)))!==oldSha)return result('conflict','existing-adapter-not-verified');
    await fs.rename(x.dest,backup);
    if(sum(normalized(await bytes(backup,32768)))!==oldSha)throw Error('previous adapter changed');
   }
   if(!spool){await fs.mkdir(x.spool,{mode:0o700});spoolDone=true;}
   await directory(x.spool);
   if(oldSha!==SHA){
    stage='write-adapter';
    const f=await fs.open(x.dest,'wx',0o600);installDone=true;
    try{await f.writeFile(payload);await f.sync()}finally{await f.close()}
   }
   stage='verify-install';const verified=await checked(x.root);
   stage='remember-setup';await remember(record,x.root);
   active=verified;
   return {status:restoring||oldSha===SHA?'ready':'installed',action};
  }catch{
   if(installDone&&x)try{await directory(x.mods);if(sum(await bytes(x.dest,32768))===SHA)await fs.unlink(x.dest)}catch{}
   if(backup&&x)try{await directory(x.mods);if(!await entry(x.dest)&&PREVIOUS.has(sum(normalized(await bytes(backup,32768)))))await fs.copyFile(backup,x.dest,constants.COPYFILE_EXCL)}catch{}
   if(spoolDone&&x)try{await directory(x.spool);await fs.rmdir(x.spool)}catch{}
   return result(restoring?'conflict':installDone?'unavailable':'unsupported',stage);
  }finally{busy=false}
 }
 const forget=async()=>{if(busy)return result('busy');busy=true;active=null;try{const record=await readRegistry();await remember(record,null,true);return result('forgotten')}catch{return result('blocked')}finally{busy=false}};
 const read=async()=>{
  if(!active)return result('unconfigured');if(busy||reading)return result('waiting');
  const x=active;reading=true;
  try{if(!sameObject(await directory(x.root),x.rootIdentity)||!sameObject(await directory(x.spool),x.spoolIdentity))return result('blocked');const st=await entry(x.frame);if(!st)return result('waiting');
   if(!st.isFile()||st.isSymbolicLink()||st.size>BigInt(MAX_FRAME))return result('blocked');
   let frame;try{frame=await bytes(x.frame,MAX_FRAME)}catch{return result('waiting')}
   if(!sameObject(await directory(x.spool),x.spoolIdentity))return result('blocked');return active===x?{status:'frame',bytes:Uint8Array.from(frame)}:result('unconfigured');
  }catch{return result('blocked')}finally{reading=false}
 };
 const pngSize=data=>data.length>=33&&data.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&data.readUInt32BE(8)===13&&data.toString('ascii',12,16)==='IHDR'?[data.readUInt32BE(16),data.readUInt32BE(20)]:[];
 async function iconRows(root){
  const data=path.join(root,'Data'),file=path.join(data,'mons.dat');
  await directory(data);const st=await entry(file);
  if(!st?.isFile()||st.isSymbolicLink())return [];
  if(iconCatalog?.root===root&&same(st,iconCatalog.stat))return iconCatalog.rows;
  const rows=(async()=>{
   const raw=await bytes(file,8*1024*1024);
   return new Promise(resolve=>{
    const w=new Worker(path.join(__dirname,'link-observation-worker.cjs'),{workerData:{kind:'sprite-catalog',bytes:Uint8Array.from(raw)},resourceLimits:{maxOldGenerationSizeMb:96}});
    let done=false;
    const finish=value=>{if(done)return;done=true;clearTimeout(timeout);void w.terminate();resolve(value)};
    const timeout=setTimeout(()=>finish([]),4000);
    w.once('message',m=>finish(Array.isArray(m?.rows)?m.rows:[]));w.once('error',()=>finish([]));w.once('exit',()=>finish([]));
   });
  })().catch(()=>[]);
  iconCatalog={root,stat:st,rows};return rows;
 }
 // Front battlers from the v14 species/form layout. Read only from the
 // owner-selected managed installation, without loading any game code.
 const sprite=async key=>{
  if(!key||typeof key.species!=='string'||!/^[a-zA-Z0-9_]{1,48}$/.test(key.species)||!Number.isInteger(key.form)||key.form<0||key.form>255||typeof key.shiny!=='boolean'||Object.keys(key).some(k=>!['species','form','shiny','female','presentation'].includes(k))||('female' in key&&typeof key.female!=='boolean')||('presentation' in key&&key.presentation!=='party'))return result('unsupported');
  if(busy)return result('waiting');
  try{
   const reg=await readRegistry();if(!reg||reg.forgotten)return result('unconfigured');
   const x=await inspected(reg.root),rootId=await directory(x.root);
   if(key.presentation==='party'){
    if(key.female===true)return result('missing'); // Sheet has no attested gender axis.
    const rows=(await iconRows(x.root)).filter(r=>r.species===key.species.toUpperCase()&&r.formIndex===key.form);
    if(rows.length!==1)return result('missing');
    const dirs=['Graphics','Icons','Pokemon'].map((_,i,a)=>path.join(x.root,...a.slice(0,i+1)));
    for(const dir of dirs){if(!await entry(dir))return result('missing');await directory(dir)}
    const folder=dirs.at(-1),folderId=await directory(folder),file=path.join(folder,'icon'+String(rows[0].dex).padStart(3,'0')+'.png');
    if(!await entry(file))return result('missing');
    const data=await bytes(file,1048576),[width,height]=pngSize(data);
    if(!sameObject(rootId,await directory(x.root))||!sameObject(folderId,await directory(folder)))return result('blocked');
    if(width!==256||height>16384||height%64!==0||key.form>=height/64)return result('unsupported');
    return {status:'sprite',bytes:Uint8Array.from(data),frames:2,crop:{x:key.shiny?128:0,y:key.form*64,width:128,height:64}};
   }
   const graphics=path.join(x.root,'Graphics'),battlers=path.join(graphics,'Battlers'),species=path.join(battlers,key.species.toLowerCase());
   for(const dir of [graphics,battlers,species]){
    if(!await entry(dir))return result('missing');
    await directory(dir);
   }
   const folderId=await directory(species);
   const variant=path.join(species,key.form+'f.png');
   const file=key.female===true&&await entry(variant)?variant:path.join(species,key.form+'.png');
   if(!await entry(file))return result('missing');
   const data=await bytes(file,1048576);
   if(!sameObject(rootId,await directory(x.root))||!sameObject(folderId,await directory(species)))return result('blocked');
   if(data.length<33||data.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||data.readUInt32BE(8)!==13||data.toString('ascii',12,16)!=='IHDR')return result('unsupported');
   const w=data.readUInt32BE(16),h=data.readUInt32BE(20);
   if(w<1||h<1||w>2048||h>2048)return result('unsupported');
   // Rejuvenation front uses the upper half if the full sheet has back rows.
   // Refuse an unrepresented shiny column rather than showing a normal sprite.
   const width=w>=384?Math.floor(w/2):w,height=h>=384?Math.floor(h/2):h;
   if(key.shiny&&width===w)return result('missing');
   // Preserve native APNG timing only when the requested image is the
   // entire canvas. A cropped sheet has no verified frame mapping.
   let animated=false;
   if(width===w&&height===h)for(let i=8;i+12<=data.length;){
    const n=data.readUInt32BE(i),kind=data.toString('ascii',i+4,i+8);
    if(n>data.length-i-12||kind==='IDAT')break;
    if(kind==='acTL'&&n===8){const count=data.readUInt32BE(i+8);animated=count>1&&count<=120;break}
    i+=n+12;
   }
   return {status:'sprite',bytes:Uint8Array.from(data),crop:{x:key.shiny?width:0,y:0,width,height},...(animated?{animated:true}:{})};
  }catch{return result('blocked')}
 };
 const lineage=async digest=>{
  if(busy||typeof digest!=='string'||!/^[a-f0-9]{64}$/.test(digest))return null;
  try{
   const reg=await readRegistry();if(!reg||reg.forgotten)return null;
   const x=await checked(reg.root);
   const raw=await bytes(path.join(x.spool,digest+'.kdi'),131072);
   if(!sameObject(x.spoolIdentity,await directory(x.spool)))return null;
   return raw.toString('utf8');
  }catch{return null}
 };
 return Object.freeze({install,resume,read,forget,sprite,lineage});
}
module.exports={createLiveSetup};
