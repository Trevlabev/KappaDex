import {open,readFile,writeFile,rename,rm,mkdir,stat} from 'node:fs/promises';
import {readFileSync,unlinkSync} from 'node:fs';
import {randomUUID,createHash} from 'node:crypto';
import path from 'node:path';
export async function acquireDataLock(home){
 await mkdir(home,{recursive:true});
 const file=path.join(home,'.kappadex-writer.lock'),token=randomUUID();let handle;
 try{handle=await open(file,'wx',0o600)}catch(e){if(e.code==='EEXIST')throw Error('Data folder is locked. Close all KappaDex servers and backup tools. If a crash left the lock, follow WINDOWS.md before removing it.');throw e}
 try{await handle.writeFile(JSON.stringify({pid:process.pid,token,startedAt:new Date().toISOString()}));await handle.sync()}catch(e){await handle.close();await rm(file,{force:true});throw e}await handle.close();
 let released=false;
 function release(){if(released)return;released=true;try{if(JSON.parse(readFileSync(file,'utf8')).token===token)unlinkSync(file)}catch{}}
 process.once('exit',release);
 return ()=>{process.removeListener('exit',release);release()};
}
export async function atomicJson(file,value){
 const tmp=file+'.'+randomUUID()+'.tmp';let handle;
 try{handle=await open(tmp,'wx',0o600);await handle.writeFile(JSON.stringify(value));await handle.sync();await handle.close();handle=null;for(let attempt=0;;attempt++){try{await rename(tmp,file);break}catch(e){if(attempt>=5||!['EPERM','EACCES','EBUSY'].includes(e.code))throw e;await new Promise(resolve=>setTimeout(resolve,40*(attempt+1)))}}}finally{if(handle)await handle.close().catch(()=>{});await rm(tmp,{force:true}).catch(()=>{})}
}
export async function backupData(home,destination){
 const unlock=await acquireDataLock(home);let made=false;
 try{await mkdir(path.dirname(destination),{recursive:true});await mkdir(destination);made=true;const files=[];
 for(const name of ['live.json','profiles.json']){let bytes;try{const info=await stat(path.join(home,name));if(!info.isFile()||info.size>80_000_000)throw Error('Unexpected saved file: '+name);bytes=await readFile(path.join(home,name))}catch(e){if(e.code==='ENOENT')continue;throw e}await writeFile(path.join(destination,name),bytes,{flag:'wx',mode:0o600});files.push({name,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')})}
 await atomicJson(path.join(destination,'manifest.json'),{format:'kappadex-offline-backup',version:1,createdAt:new Date().toISOString(),files});return files;
 }catch(e){if(made)await rm(destination,{recursive:true,force:true});throw e}finally{unlock()}
}
