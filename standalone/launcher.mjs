import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import net from 'node:net';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url));
const version=JSON.parse(await readFile(new URL('./package.json',import.meta.url),'utf8')).version;
const port=Number(process.env.PORT||4180),check=process.argv.includes('--check'),noBrowser=check||process.argv.includes('--no-browser');
const url='http://127.0.0.1:'+port;
let child,stopping=false;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function health(){try{const r=await fetch(url+'/api/health',{signal:AbortSignal.timeout(800)});if(!r.ok)return null;return await r.json()}catch{return null}}
function occupied(){return new Promise(resolve=>{const sock=net.createConnection({host:'127.0.0.1',port});const done=v=>{sock.destroy();resolve(v)};sock.setTimeout(800);sock.once('connect',()=>done(true));sock.once('error',()=>done(false));sock.once('timeout',()=>done(true))})}
function browser(){if(noBrowser)return;try{const p=process.platform==='win32'?spawn('rundll32.exe',['url.dll,FileProtocolHandler',url+'/'],{stdio:'ignore',windowsHide:true}):spawn(process.platform==='darwin'?'open':'xdg-open',[url+'/'],{stdio:'ignore'});p.on('error',()=>console.log('Open '+url+'/ manually.'));p.unref()}catch{console.log('Open '+url+'/ manually.')}}
function stop(){if(stopping)return;stopping=true;if(child&&child.exitCode===null){if(child.connected)child.send('shutdown',()=>{});else child.kill();const timer=setTimeout(()=>{if(child.exitCode===null&&child.signalCode===null){console.error('Server did not stop gracefully. A crash lock may remain; see WINDOWS.md.');child.kill()}},10000);timer.unref()}}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
try{
 if(!Number.isSafeInteger(port)||port<1024||port>65535)throw Error('Invalid local port.');
 if(Number(process.versions.node.split('.')[0])<20)throw Error('Node.js 20+ required; use a supported LTS release.');
 const existing=await health();
 if(existing){if(existing.application!=='KappaDex Live'||existing.version!==version)throw Error('Port occupied by a different application or KappaDex version. Close it manually; no process was stopped.');if(check)throw Error('Check requires an unused port; existing server left running.');console.log('KappaDex '+version+' already running at '+url);browser()}
 else{
  if(await occupied())throw Error('Port '+port+' is already in use. Close the other application; nothing was stopped.');
  const instance=randomUUID();
  child=spawn(process.execPath,['server.mjs'],{cwd:root,env:{...process.env,PORT:String(port),KAPPADEX_INSTANCE:instance},stdio:['inherit','inherit','inherit','ipc']});
  let spawnError;child.on('error',e=>spawnError=e);
  const exited=new Promise(resolve=>child.once('exit',(code,signal)=>resolve({code,signal})));
  let ready=false;
  for(let i=0;i<180;i++){if(spawnError)throw spawnError;if(child.exitCode!==null||stopping)throw Error('Local server stopped before readiness. Review the messages above.');const x=await health();if(x?.application==='KappaDex Live'&&x.version===version&&x.instance===instance){ready=true;break}if(x&&x.instance!==instance)throw Error('Another server started on the selected port.');await delay(500)}
  if(!ready)throw Error('Local server did not report readiness. Check the library and data folder.');
  console.log('READY '+version+' '+url);browser();
  if(check){stop();await exited;console.log('Launcher self-check passed.');}
  else{console.log('Keep this window open while using OBS. Ctrl+C stops only this local server.');const end=await exited;if(!stopping&&end.code!==0)throw Error('Server stopped unexpectedly.')}
 }
}catch(e){console.error('KappaDex startup: '+e.message);stop();process.exitCode=1}
