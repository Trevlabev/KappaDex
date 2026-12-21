// FFmpeg sink using a fixed Twitch endpoint. Test and operator-bound live are separate.
import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import path from 'node:path';
import {relayEncodingArgs} from './relay-flv.mjs';
const exec=promisify(execFile);
export const TWITCH_INGEST='rtmps://ingest.global-contribute.live-video.net/app/';
export function validTestKey(key){return typeof key==='string'&&key.length>=13&&key.length<=205&&key.startsWith('live_')&&!/[^A-Za-z0-9_]/.test(key)}
export function twitchTestTarget(key){if(!validTestKey(key))throw Error('Invalid Twitch stream key.');return TWITCH_INGEST+key+'?bandwidthtest=true'}
export const TWITCH_LIVE_SECONDS=900;
export function twitchLiveTarget(key){if(!validTestKey(key))throw Error('Invalid Twitch stream key.');return TWITCH_INGEST+key}
export function twitchLiveArgs(key){return [...relayEncodingArgs(),'-t',String(TWITCH_LIVE_SECONDS),'-flvflags','no_duration_filesize','-rw_timeout','5000000','-tls_verify','1','-nostats','-progress','pipe:2','-f','flv',twitchLiveTarget(key)]}
export function twitchTestArgs(key){return [...relayEncodingArgs(),'-t','65','-flvflags','no_duration_filesize','-rw_timeout','5000000','-tls_verify','1','-nostats','-progress','pipe:2','-f','flv',twitchTestTarget(key)]}
export async function verifyTwitchProtocol(encoder){try{const r=await exec(encoder,['-hide_banner','-protocols'],{timeout:12000,windowsHide:true});return /\brtmps\b/.test(r.stdout)}catch{return false}}
function timed(promise,ms,message){let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(message)),ms)})]).finally(()=>clearTimeout(timer))}
export const createTwitchTestEncoder=options=>createTwitchEncoder(options,false);
export const createAuthorizedTwitchLiveEncoder=options=>createTwitchEncoder(options,true);
async function createTwitchEncoder({encoder='ffmpeg',key,strictCleanup=false,childEnv=process.env}={},live){
 if(encoder!=='ffmpeg'&&!path.isAbsolute(encoder))throw Error('Use an absolute FFmpeg executable path.');
 const args=(live?twitchLiveArgs:twitchTestArgs)(key);key=null;
 let child;try{child=spawn(encoder,args,{stdio:['pipe','ignore','pipe'],shell:false,windowsHide:true,env:childEnv})}finally{args.fill('')}
 let exited=false,aborted=false,finished=false,cleanup=null,finishing=false,frames=0,bytes=null,seconds=0,fps=0,buffer='';
 const closed=new Promise(resolve=>child.once('close',(code,signal)=>{exited=true;resolve({code,signal})}));
 child.on('error',()=>{});child.stdin.on('error',()=>{});
 // Only numeric progress is retained; raw error messages may contain the stream key.
 child.stderr.on('data',chunk=>{buffer=(buffer+chunk.toString()).slice(-8192);let end;while((end=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,end).trim();buffer=buffer.slice(end+1);const m=/^(frame|fps|total_size|out_time_us)=(\d+(?:\.\d+)?)$/.exec(line);if(!m)continue;const n=Number(m[2]);if(!Number.isFinite(n))continue;if(m[1]==='frame')frames=n;else if(m[1]==='fps')fps=n;else if(m[1]==='total_size')bytes=n;else seconds=n/1000000}});
 const watchdog=setTimeout(()=>{void abort().catch(()=>{})},live?(TWITCH_LIVE_SECONDS+30)*1000:100000);watchdog.unref?.();
 function abort(){if(cleanup)return cleanup;aborted=true;clearTimeout(watchdog);child.stdin.destroy();if(!exited)child.kill('SIGKILL');cleanup=timed(closed,5000,'Encoder cleanup timed out.');if(!strictCleanup)cleanup=cleanup.catch(()=>{});return cleanup}
 try{await timed(new Promise((resolve,reject)=>{child.once('spawn',resolve);child.once('error',()=>reject(Error('Could not start Twitch test encoder.')))}),4000,'Encoder startup timed out.')}catch{await abort();throw Error('Twitch test encoder unavailable.')}
 function stats(){return{frames,bytes,seconds:Math.round(seconds*10)/10,fps,averageKbps:seconds>0&&bytes!==null?Math.round(bytes*8/1000/seconds):null}}
 async function write(data){if(aborted||exited||finishing||child.stdin.destroyed)throw Error('Twitch test encoder unavailable.');try{await timed(new Promise((resolve,reject)=>child.stdin.write(data,e=>e?reject(Error('Encoder input failed.')):resolve())),4000,'Encoder input backpressure timeout.')}catch(e){void abort().catch(()=>{});throw e}}
 async function finish(){if(aborted||exited||finishing)throw Error('Twitch test unavailable.');finishing=true;try{child.stdin.end();const result=await timed(closed,15000,'Twitch test finalization timed out.');if(aborted||result.code!==0||frames<1)throw Error('No successful encoded output.');finished=true;clearTimeout(watchdog);return{format:'flv',video:'h264',audio:'aac',mode:live?'twitch-live':'twitch-bandwidth-test',...stats(),ingestVerified:false}}catch{await abort();throw Error(live?'Twitch live encoder or transmission failed. Check the authorized channel and connection.':'Twitch bandwidth test encoder or transmission failed. Check Twitch Inspector and connection settings.')}}
 function commit(){if(!finished||aborted)throw Error('Twitch test incomplete.')}
 return{write,finish,commit,abort,stats}
}
