// Development checkout supervisor. Never update an active production server or discard local edits.
import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
import path from 'node:path';
import os from 'node:os';
import net from 'node:net';
const exec=promisify(execFile),root=fileURLToPath(new URL('../',import.meta.url));
export function canFastForward({branch,dirty,upstream,ancestor}){return branch==='main'&&!dirty&&upstream==='origin/main'&&ancestor===true}
async function git(args,{timeout=15000}={}){const r=await exec('git',['-C',root,...args],{timeout,maxBuffer:1024*1024,windowsHide:true});return r.stdout.trim()}
async function status(){return {branch:await git(['branch','--show-current']),dirty:!!await git(['status','--porcelain','--untracked-files=normal']),upstream:await git(['rev-parse','--abbrev-ref','--symbolic-full-name','@{upstream}']).catch(()=>''),head:await git(['rev-parse','HEAD'])}}
async function incoming(){const before=await status();if(before.branch!=='main'||before.dirty||before.upstream!=='origin/main')return {blocked:'Updates paused: use a clean main checkout tracking origin/main.'};await git(['fetch','--no-tags','origin','main'],{timeout:60000});const after=await status(),target=await git(['rev-parse','origin/main']);if(after.head!==before.head||after.dirty||after.branch!==before.branch||after.upstream!==before.upstream)return {blocked:'Checkout changed during fetch; update paused.'};let ancestor=true;try{await git(['merge-base','--is-ancestor',after.head,target])}catch{ancestor=false}if(!canFastForward({...after,ancestor}))return {blocked:'Local main diverged from origin/main; no reset performed.'};return {head:after.head,target,changed:after.head!==target}}
async function applyUpdate(plan){const now=await status();if(now.dirty||now.branch!=='main'||now.upstream!=='origin/main'||now.head!==plan.head)throw Error('Checkout changed before update. No merge performed.');await git(['merge','--ff-only',plan.target],{timeout:30000});return await git(['rev-parse','HEAD'])}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function occupied(port){return new Promise(resolve=>{const s=net.createConnection({host:'127.0.0.1',port});const finish=v=>{s.destroy();resolve(v)};s.setTimeout(1000);s.once('connect',()=>finish(true));s.once('error',()=>finish(false));s.once('timeout',()=>finish(true))})}
async function main(){
 if(Number(process.versions.node.split('.')[0])<20)throw Error('Node.js 20+ required; use 22 or 24 LTS.');
 if(process.argv.includes('--update-once')){if(await occupied(4180)||await occupied(4181))throw Error('Close KappaDex on ports 4180 and 4181 first.');const p=await incoming();if(p.blocked)throw Error(p.blocked);if(p.changed)console.log('Updated to '+await applyUpdate(p));else console.log('Already current.');return}
 const smoke=process.env.KAPPADEX_DEV_STARTUP_TEST==='1',port=smoke?Number(process.env.PORT):4181,url='http://127.0.0.1:'+port,home=smoke?process.env.KAPPADEX_DATA_DIR:path.join(os.homedir(),'.kappadex-dev'),library=process.env.KAPPADEX_LIBRARY_DIR||path.join(os.homedir(),'.kappadex-live','library-pack');
 if(await occupied(port))throw Error('Development port 4181 is occupied. Close that server first.');
 let child=null,exit=null,stopping=false,restarting=false,lastWarning='',opened=false;
 async function stop(){const p=child;if(!p)return;if(p.exitCode===null&&p.signalCode===null&&p.connected)p.send('shutdown',()=>{});await Promise.race([exit,delay(15000)]);if(p.exitCode===null&&p.signalCode===null)throw Error('Server did not stop gracefully; update canceled. Close it manually.');child=null}
 async function start(){
  const instance=randomUUID(),p=spawn(process.execPath,['server.mjs'],{cwd:path.join(root,'standalone'),env:{...process.env,PORT:String(port),KAPPADEX_DATA_DIR:home,KAPPADEX_LIBRARY_DIR:library,KAPPADEX_INSTANCE:instance,KAPPADEX_DEV:'1'},stdio:['inherit','inherit','inherit','ipc']});child=p;let spawnError; p.on('error',e=>spawnError=e);exit=new Promise(r=>p.once('exit',r));
  for(let i=0;i<120&&!stopping;i++){if(spawnError)throw spawnError;if(p.exitCode!==null)throw Error('Development server exited.');try{const r=await fetch(url+'/api/health',{signal:AbortSignal.timeout(800)}),d=await r.json();if(r.ok&&d.instance===instance){console.log('DEV READY '+url+' · refresh browser after updates');if(!opened&&!process.argv.includes('--no-browser')){opened=true;const browser=process.platform==='win32'?spawn('rundll32.exe',['url.dll,FileProtocolHandler',url+'/'],{stdio:'ignore',windowsHide:true}):spawn(process.platform==='darwin'?'open':'xdg-open',[url+'/'],{stdio:'ignore'});browser.on('error',()=>{});browser.unref()}return}}catch{}await delay(500)}
  if(!stopping)throw Error('Development server readiness timeout.');
 }
 const onStop=()=>{stopping=true;if(child?.connected)child.send('shutdown',()=>{})};process.on('SIGINT',onStop);process.on('SIGTERM',onStop);process.on('disconnect',onStop);process.on('message',m=>{if(m==='shutdown')onStop()});
 try{
  if(!smoke){try{const p=await incoming();if(p.blocked)console.log(p.blocked);else if(p.changed)console.log('Updated to '+await applyUpdate(p))}catch(e){console.warn('Initial Git update unavailable; launching current checkout. '+e.message)}}await start();
  while(!stopping){
   for(let i=0;i<30&&!stopping;i++)await delay(1000);if(stopping)break;
   if(child&&(child.exitCode!==null||child.signalCode!==null))throw Error('Development server stopped unexpectedly.');
   if(smoke)continue;try{const p=await incoming();if(stopping)break;if(p.blocked){if(p.blocked!==lastWarning)console.log(p.blocked);lastWarning=p.blocked;continue}lastWarning='';if(!p.changed)continue;restarting=true;await stop();if(stopping)break;try{console.log('Updated to '+await applyUpdate(p))}finally{if(!stopping)await start();restarting=false}console.log('Update ready. Development pages refresh automatically.')}
   catch(e){if(restarting)throw e;console.log('Update skipped: '+e.message)}
  }
 }finally{await stop();process.off('SIGINT',onStop);process.off('SIGTERM',onStop)}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)main().catch(e=>{console.error('KappaDex development: '+e.message);process.exitCode=1});
