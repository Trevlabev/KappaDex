// Fixed-path, read-only AWEntities handoff. No renderer-supplied paths or LAN transport.
const fs=require('node:fs/promises'),fsc=require('node:fs').constants,path=require('node:path'),os=require('node:os');
const {randomUUID}=require('node:crypto');
const MAX=2097152,filename='kappalink-conduit-v1.json',folder='AWEntities- IRREGULAR';
function conduitPath(platform=process.platform,env=process.env,home=os.homedir()){
 const p=platform==='win32'?path.win32:path;
 const base=platform==='win32'?(env.APPDATA||p.join(home,'AppData','Roaming')):platform==='darwin'?p.join(home,'Library','Application Support'):(env.XDG_DATA_HOME||p.join(home,'.local','share'));
 return p.join(base,platform==='linux'?'godot':'Godot','app_userdata',folder,filename);
}
function createConduitReader({file=conduitPath(),grant}){
 let allowed=false,epoch=0;
 const canRead=()=>allowed;
 async function discovery(){
  try{const st=await fs.lstat(file);return {status:st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=MAX?'detected':'invalid'}}catch(e){return {status:e.code==='ENOENT'?'waiting':'unavailable'}}
 }
 async function connect(consent){
  if(consent!==true)return {status:'cancelled'};
  if(!grant)return {status:'unavailable'};
  const stamp=++epoch,tmp=grant+'.'+randomUUID()+'.tmp';
  try{
   await fs.mkdir(path.dirname(grant),{recursive:true});await fs.writeFile(tmp,JSON.stringify({schema:1,allow:true}),{flag:'wx',mode:0o600});
   if(stamp!==epoch)return {status:'cancelled'};
   await fs.rename(tmp,grant);
   if(stamp!==epoch)return {status:'cancelled'};
   allowed=true;return {status:'connected'};
  }catch{return {status:'unavailable'}}finally{await fs.rm(tmp,{force:true}).catch(()=>{})}
 }
 async function resume(){
  if(allowed)return {status:'connected'};const stamp=epoch;
  try{const st=await fs.lstat(grant);if(!st.isFile()||st.isSymbolicLink()||st.size>128)return {status:'consent-required'};const v=JSON.parse(await fs.readFile(grant,'utf8'));if(stamp===epoch&&v.schema===1&&v.allow===true){allowed=true;return {status:'connected'}}}catch{}
  return {status:'consent-required'};
 }
 async function disconnect(){++epoch;allowed=false;try{await fs.rm(grant,{force:true})}catch{return {status:'unavailable'}}return {status:'disconnected'}}
 async function read(){
  if(!canRead())return {status:'consent-required'};
  const stamp=epoch;let handle;
  try{
   const parent=await fs.lstat(path.dirname(file));if(!parent.isDirectory()||parent.isSymbolicLink())return {status:'invalid'};
   const before=await fs.lstat(file);if(!before.isFile()||before.isSymbolicLink()||before.size===0||before.size>MAX)return {status:'invalid'};
   handle=await fs.open(file,fsc.O_RDONLY|(process.platform==='win32'?0:(fsc.O_NOFOLLOW||0)));const a=await handle.stat();
   if(!a.isFile()||a.size!==before.size||a.ino!==before.ino||a.dev!==before.dev)return {status:'invalid'};
   const bytes=Buffer.alloc(a.size),r=await handle.read(bytes,0,a.size,0),b=await handle.stat();
   if(r.bytesRead!==a.size||a.mtimeMs!==b.mtimeMs||a.size!==b.size)return {status:'retry'};
   if(stamp!==epoch||!allowed)return {status:'consent-required'};
   return {status:'frame',raw:new TextDecoder('utf-8',{fatal:true}).decode(bytes)};
  }catch(e){return {status:e.code==='ENOENT'?'waiting':e.code==='ELOOP'?'invalid':'unavailable'}}finally{await handle?.close().catch(()=>{})}
 }
 return Object.freeze({discovery,connect,resume,disconnect,read});
}
module.exports={createConduitReader,conduitPath};
