// Local proof only: fixed profile, fixed file output, no RTMP or caller-supplied URLs.
import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,stat,rm,statfs} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
const exec=promisify(execFile),MAX_OUTPUT=64*1024*1024;
export const FLV_PROFILE=Object.freeze({width:1280,height:720,fps:30,videoKbps:3500,audioKbps:128,video:'h264',audio:'aac'});
const run=(exe,args,extra={})=>exec(exe,args,{windowsHide:true,timeout:15000,maxBuffer:1024*1024,...extra});
export async function verifyRelayEncoder(exe){
 try{const r=await run(exe,['-hide_banner','-encoders']);return /\blibx264\b/.test(r.stdout)&&/\baac\b/.test(r.stdout)}catch{return false}
}
function timed(promise,ms,message){let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(message)),ms)})]).finally(()=>clearTimeout(timer))}
export function relayEncodingArgs(){return ['-hide_banner','-loglevel','error','-nostdin','-xerror','-max_alloc','134217728','-filter_threads','2','-threads','2','-protocol_whitelist','pipe','-f','matroska','-i','pipe:0','-map','0:v:0','-map','0:a:0','-vf','scale=1280:720:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30','-c:v','libx264','-preset','veryfast','-threads','2','-pix_fmt','yuv420p','-g','60','-keyint_min','60','-sc_threshold','0','-b:v','3500k','-maxrate','3500k','-bufsize','7000k','-c:a','aac','-b:a','128k','-ar','48000','-ac','2','-af','aresample=async=1:first_pts=0']}
export async function createFlvEncoder({encoder='ffmpeg',root=os.tmpdir(),onVerified=()=>{}}={}){
 if(encoder!=='ffmpeg'&&!path.isAbsolute(encoder))throw Error('Use an absolute FFmpeg executable path.');
 const space=await statfs(root);if(Number(space.bavail)*Number(space.bsize)<256*1024*1024)throw Error('Insufficient local disk space for encoding test.');
 const dir=await mkdtemp(path.join(root,'kappadex-flv-')),file=path.join(dir,'program.flv');
 const args=[...relayEncodingArgs(),'-t','65','-fs',String(MAX_OUTPUT),'-f','flv','-n',file];
 let child;
 try{child=spawn(encoder,args,{stdio:['pipe','ignore','pipe'],shell:false,windowsHide:true})}catch(e){await rm(dir,{recursive:true,force:true});throw e}
 let exited=false,aborted=false,retained=false,verified=null,cleanup=null,finishing=false;
 const verification=new AbortController();
 const closed=new Promise(resolve=>{child.once('close',(code,signal)=>{exited=true;resolve({code,signal})})});
 child.on('error',()=>{});child.stdin.on('error',()=>{});child.stderr.resume();
 const watchdog=setTimeout(()=>{void abort()},105000);watchdog.unref?.();
 function abort(){
  if(retained)return Promise.resolve();
  if(cleanup)return cleanup;aborted=true;clearTimeout(watchdog);verification.abort();child.stdin.destroy();if(!exited)child.kill('SIGKILL');
  cleanup=(async()=>{try{await timed(closed,5000,'Encoder cleanup timed out.')}catch{}await rm(dir,{recursive:true,force:true}).catch(()=>{})})();return cleanup
 }
 try{await timed(new Promise((resolve,reject)=>{child.once('spawn',resolve);child.once('error',()=>reject(Error('FFmpeg could not start.')))}),4000,'FFmpeg startup timed out.')}catch(e){await abort();throw e}
 async function write(buffer){
  if(aborted||exited||finishing||child.stdin.destroyed)throw Error('FFmpeg input unavailable.');
  try{await timed(new Promise((resolve,reject)=>child.stdin.write(buffer,e=>e?reject(Error('FFmpeg rejected input.')):resolve())),4000,'FFmpeg input backpressure timeout.')}catch(e){void abort();throw e}
 }
 async function finish(){
  if(aborted||exited||finishing)throw Error('FFmpeg session unavailable.');finishing=true;
  try{
   child.stdin.end();const done=await timed(closed,15000,'FFmpeg finalization timed out.');if(aborted||done.code!==0)throw Error('FFmpeg conversion failed.');
   const st=await stat(file);if(st.size<1000||st.size>=MAX_OUTPUT)throw Error('FLV output empty or exceeds size limit.');
   const result=await run(encoder,['-hide_banner','-nostdin','-xerror','-i',file,'-map','0:v:0','-map','0:a:0','-t','1','-f','null','-'],{signal:verification.signal});
   const input=result.stderr.split('Stream mapping:')[0];
   if(aborted||!(/Video: h264[^\n]*1280x720/.test(input))||!(/Audio: aac/.test(input)))throw Error('FLV codec or geometry validation failed.');
   verified={format:'flv',video:'h264',audio:'aac',width:1280,height:720,fps:30,bytes:st.size,decodeCheck:'first-second'};
   return verified
  }catch(e){await abort();throw Error('Local FLV conversion or verification failed.')}
 }
 function commit(){if(aborted||!verified||retained)throw Error('FLV output is not verified.');retained=true;clearTimeout(watchdog);try{onVerified(file,verified)}catch{}}
 return{write,finish,commit,abort}
}
