const {spawn,execFile}=require('node:child_process');
const {promisify}=require('node:util');
const fs=require('node:fs/promises');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const {header,packet}=require('./mux.cjs');
const exec=promisify(execFile),delay=ms=>new Promise(r=>setTimeout(r,ms));
const presets=Object.freeze({'720p30':{width:1280,height:720,fps:30,bitrate:3500},'1080p30':{width:1920,height:1080,fps:30,bitrate:5500},'1080p60':{width:1920,height:1080,fps:60,bitrate:6000}});
function selectPreset(name){return presets[name]||presets['720p30']}
function run(exe,args,timeout=25000){return exec(exe,args,{timeout,maxBuffer:1024*1024,windowsHide:true})}
async function verifyRecording(exe,file){const st=await fs.stat(file);if(st.size<1000)throw Error('Recording is empty');await run(exe,['-v','error','-xerror','-i',file,'-map','0:v:0','-map','0:a:0','-t','1','-f','null','-']);return st.size}
// Synthetic acceptance must verify a real signal, not merely the existence of an AAC track.
async function verifyAudibleRecording(exe,file){const {stderr}=await run(exe,['-hide_banner','-i',file,'-map','0:a:0','-t','8','-af','volumedetect','-f','null','-']);const match=stderr.match(/max_volume:\s*(-?[0-9.]+) dB/);if(!match||Number(match[1])<-50)throw Error('Synthetic recording contains no audible test signal');return Number(match[1])}
async function recoverRecording(encoder,source,destination){
 if(!/\.partial\.mkv$/i.test(source)||!['.mkv','.mp4'].includes(path.extname(destination).toLowerCase())||path.resolve(source)===path.resolve(destination))throw Error('Select a partial MKV and a new MKV or MP4 destination.');
 const st=await fs.lstat(source);if(!st.isFile()||st.isSymbolicLink()||st.size<1000)throw Error('Partial recording is unavailable or empty.');
 const format=path.extname(destination).toLowerCase()==='.mp4'?'mp4':'matroska',temp=path.join(path.dirname(destination),'.kappadex-recovery-'+randomUUID()+'.tmp');
 const fh=await fs.open(temp,'wx');await fh.close();try{await run(encoder,['-v','error','-fflags','+discardcorrupt','-i',source,'-map','0:v:0','-map','0:a:0','-c','copy',...(format==='mp4'?['-movflags','+faststart']:[]),'-f',format,'-y',temp],180000);const bytes=await verifyRecording(encoder,temp);await fs.link(temp,destination);return{bytes,path:destination}}finally{await fs.unlink(temp).catch(()=>{})}
}
// A bounded, local, explicitly selected recording export. Exact trim by transcoding.
async function extractRecordingClip(encoder,source,destination,startSeconds,durationSeconds){
 if(typeof startSeconds!=='number'||!Number.isFinite(startSeconds)||startSeconds<0||startSeconds>43200||typeof durationSeconds!=='number'||!Number.isFinite(durationSeconds)||durationSeconds<1||durationSeconds>120)throw Error('Clip start must be 0–43200 seconds; duration 1–120 seconds.');
 const ext=path.extname(source).toLowerCase();if(!['.mkv','.mp4'].includes(ext)||/\.partial\.(mkv|mp4)$/i.test(source)||path.extname(destination).toLowerCase()!=='.mp4'||path.resolve(source)===path.resolve(destination))throw Error('Choose a finalized local MKV/MP4 recording and a new MP4 destination.');
 const st=await fs.lstat(source);if(!st.isFile()||st.isSymbolicLink()||st.size<1000)throw Error('Recording unavailable or invalid.');
 try{await fs.lstat(destination);throw Error('Destination already exists. Choose a new name.')}catch(e){if(e.code!=='ENOENT')throw e}
 const free=await fs.statfs(path.dirname(destination));if(free.bavail*free.bsize<256*1024*1024)throw Error('At least 256 MiB free disk space required.');
 const temp=path.join(path.dirname(destination),'.kappadex-clip-'+randomUUID()+'.tmp'),fh=await fs.open(temp,'wx');await fh.close();
 try{
  const {stdout}=await run(encoder,['-nostdin','-hide_banner','-v','error','-xerror','-progress','pipe:1','-ss',String(startSeconds),'-protocol_whitelist','file,pipe','-f',ext==='.mkv'?'matroska':'mov','-i',source,'-map','0:v:0','-map','0:a:0','-map_metadata','-1','-map_chapters','-1','-t',String(durationSeconds),'-c:v','libx264','-preset','veryfast','-threads','2','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','-f','mp4','-y',temp],180000);
  const times=[...stdout.matchAll(/^out_time_us=(\d+)\s*$/gm)].map(m=>Number(m[1])/1000000),actual=Math.max(0,...times);
  if(actual<durationSeconds-.25)throw Error('Selected recording does not contain the complete clip range.');
  const bytes=await verifyRecording(encoder,temp),after=await fs.lstat(source);if(after.size!==st.size||after.mtimeMs!==st.mtimeMs||after.ino!==st.ino)throw Error('Source recording changed during export.');
  const out=await fs.open(temp,'r+');try{await out.sync()}finally{await out.close()}
  await fs.link(temp,destination);return {bytes,path:destination,startSeconds,durationSeconds,encodedSeconds:actual};
 }finally{await fs.unlink(temp).catch(()=>{})}
}
async function preflightCodec(encoder,requested,preset){if(!['libx264','h264_nvenc','h264_qsv','h264_amf'].includes(requested))throw Error('Invalid encoder');if(requested==='libx264')return{codec:requested,fallback:false};const {width,height,fps}=selectPreset(preset);try{await run(encoder,['-hide_banner','-loglevel','error','-f','lavfi','-i','color=c=black:s='+width+'x'+height+':r='+fps,'-frames:v','2','-c:v',requested,'-pix_fmt','yuv420p','-f','null','-'],10000);return{codec:requested,fallback:false}}catch{return{codec:'libx264',fallback:true}}}
async function createNativeOutput({encoder,mode,preset,codec='libx264',capture,target,format='mkv',file,owner,isolatedGameAudio=null}){
 // Source-only qualification path. No renderer IPC selects or starts this source.
 if(isolatedGameAudio!==null){const {ProcessPcm}=require('./native-process-audio/pcm.cjs');if(!(isolatedGameAudio instanceof ProcessPcm)||isolatedGameAudio.closed)throw Error('Invalid isolated process PCM source');}
 const p=selectPreset(preset),{width,height,fps,bitrate}=p;
 if(!['libx264','h264_nvenc','h264_qsv','h264_amf'].includes(codec))throw Error('Invalid encoder');
 const state={mode,owner,preset:p,codec,bytes:0,frames:0,dropped:0,audioDropped:0,failed:false,closing:false,error:'',started:performance.now(),audio:Buffer.alloc(0),audioFrames:0,audioReceived:0,audioMissing:0,audioPeak:0,audioLastAt:null,captureMs:0,frameAgeMs:null,captureMethod:'snapshot',captureMissed:0,encodedFrames:0,encoderFPS:0,file,format};
 let temporary=null;
 if(mode==='record'){const free=await fs.statfs(path.dirname(file));if(free.bavail*free.bsize<256*1024*1024)throw Error('At least 256 MiB free disk space required.');temporary=file+'.partial.mkv';const f=await fs.open(temporary,'wx');await f.close();state.partial=temporary}
 const args=['-hide_banner','-loglevel','error','-nostats','-progress','pipe:2','-f','matroska','-i','pipe:0','-map','0:v:0','-map','0:a:0','-c:v',codec,...(codec==='libx264'?['-preset','veryfast',...(mode==='twitch'?['-tune','zerolatency']:[])]:[]),...(mode==='twitch'?['-bf','0']:[]),'-pix_fmt','yuv420p','-r',String(fps),'-fps_mode','cfr','-g',String(fps*2),'-b:v',bitrate+'k','-maxrate',bitrate+'k','-bufsize',bitrate*2+'k','-c:a','aac','-b:a','128k','-af','aresample=async=1:first_pts=0'];
 if(mode==='record')args.push('-f','matroska','-y',temporary);else args.push('-flush_packets','1','-f','flv',target);
 const child=spawn(encoder,args,{stdio:['pipe','ignore','pipe'],windowsHide:true,shell:false});
 let settled=false,exitResult=null,stderr='';
 const exited=new Promise(resolve=>{const done=r=>{if(!settled){settled=true;exitResult=r;resolve(r);if(!state.closing){state.failed=true;state.error='Encoder exited unexpectedly ('+String(r.code)+')'}}};child.once('exit',(code,signal)=>done({code,signal}));child.once('error',()=>done({code:-1}))});
 child.stdin.on('error',()=>{});
 child.stderr.on('data',chunk=>{stderr+=chunk.toString();if(stderr.length>16384)stderr=stderr.slice(-8192);let end;while((end=stderr.indexOf('\n'))>=0){const line=stderr.slice(0,end).trim();stderr=stderr.slice(end+1);const m=line.match(/^(frame|fps|total_size|drop_frames)=(\d+(?:\.\d+)?)/);if(m){const val=Number(m[2]);if(m[1]==='frame')state.encodedFrames=val;else if(m[1]==='fps')state.encoderFPS=val;else if(m[1]==='total_size')state.bytes=val;else state.dropped=val}}});
 const write=buffer=>new Promise((resolve,reject)=>{if(settled||child.stdin.destroyed)return reject(Error('Encoder is unavailable'));const t=setTimeout(()=>{child.kill();reject(Error('Encoder backpressure timeout'))},6000);child.stdin.write(buffer,e=>{clearTimeout(t);e?reject(Error('Encoder input failed')):resolve()})});
 let timer=null,inflight=Promise.resolve(),stopPromise=null,base=performance.now(),last=-1,lastSlot=-1,lastDiskCheck=0;
 state.addAudio=bytes=>{if(state.closing||state.failed)return false;const b=Buffer.from(bytes);if(!b.length||b.length>65536||b.length%4)return false;state.audio=Buffer.concat([state.audio,b]);state.audioReceived+=b.length/4;state.audioLastAt=performance.now();let peak=0;for(let i=0;i<b.length;i+=2)peak=Math.max(peak,Math.abs(b.readInt16LE(i))/32768);state.audioPeak=peak;const max=12000*4;if(state.audio.length>max){const excess=state.audio.length-max;state.audioDropped+=excess/4;state.audio=state.audio.subarray(excess)}return true};
 function takeAudio(n){const length=n*4,b=Buffer.alloc(length),count=Math.min(length,state.audio.length);state.audio.copy(b,0,0,count);state.audio=state.audio.subarray(count);state.audioMissing+=(length-count)/4;return b}
 async function tick(){if(state.closing||state.failed)return;try{
  if(temporary&&performance.now()-lastDiskCheck>10000){lastDiskCheck=performance.now();const free=await fs.statfs(path.dirname(file));if(free.bavail*free.bsize<128*1024*1024)throw Error('Recording stopped: disk space critically low. Partial recording preserved.');}
  const captureStart=performance.now();const captured=await (async()=>{let timeout;try{return await Promise.race([capture(width,height),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('Program capture timed out')),5000)})])}finally{clearTimeout(timeout)}})();const jpg=Buffer.isBuffer(captured)?captured:captured?.jpeg;state.captureMs=Math.round(performance.now()-captureStart);state.frameAgeMs=captured?.ageMs??null;state.captureMethod=captured?.method||'snapshot';if(!Buffer.isBuffer(jpg)||jpg.length<32||jpg.length>4*1024*1024||jpg[0]!==255||jpg[1]!==216)throw Error('Program frame invalid');
  if(state.closing)return;
  const now=performance.now();if(last<0)base=now;const slot=last<0?0:Math.max(lastSlot+1,Math.round((now-base)*fps/1000));const ts=Math.round(slot*1000/fps);
  if(last>=0)state.captureMissed+=Math.max(0,slot-lastSlot-1);if(last>=0&&ts-last>2500)throw Error('Program capture stalled');
  const audioEnd=Math.round((slot+1)*48000/fps),samples=Math.max(0,audioEnd-state.audioFrames);
  const audioTS=Math.round(state.audioFrames/48),audio=takeAudio(samples);if(isolatedGameAudio)isolatedGameAudio.mix(audio);state.audioFrames+=samples;
  // Keep presentation order by timestamp, with a continuous PCM clock and bounded audio.
  await write(Buffer.concat(audioTS<=ts?[packet(2,audioTS,audio),packet(1,ts,jpg)]:[packet(1,ts,jpg),packet(2,audioTS,audio)]));
  last=ts;lastSlot=slot;state.frames++;
 }catch(e){state.failed=true;state.error=e.message;child.kill();return}
 if(!state.closing&&!state.failed){const next=base+(lastSlot+1)*1000/fps;timer=setTimeout(()=>{inflight=tick()},Math.max(0,next-performance.now()))}}
 try{await new Promise((resolve,reject)=>{child.once('spawn',resolve);child.once('error',()=>reject(Error('Could not start native encoder')))});await write(header(width,height,fps))}catch(e){child.kill();throw e}
 state.started=performance.now();inflight=tick();
 state.stop=()=>stopPromise||(stopPromise=(async()=>{state.closing=true;clearTimeout(timer);await inflight.catch(()=>{});isolatedGameAudio?.close();if(!child.stdin.destroyed)child.stdin.end();const done=await Promise.race([exited,delay(15000).then(()=>null)]);if(!done){child.kill();throw Error('Encoder stop timed out. Partial recording preserved.')}if(state.failed||done.code!==0)throw Error(state.error||'Encoder failed; partial recording preserved.');
  if(mode==='record'){await verifyRecording(encoder,temporary);let source=temporary;if(format==='mp4'){source=file+'.partial.mp4';const f=await fs.open(source,'wx');await f.close();await run(encoder,['-v','error','-i',temporary,'-map','0:v:0','-map','0:a:0','-c','copy','-movflags','+faststart','-y',source],120000);await verifyRecording(encoder,source)}
   // Never replace an existing recording, including a file created while encoding.
   const fh=await fs.open(source,'r+');try{await fh.sync()}finally{await fh.close()}await fs.link(source,file);await fs.unlink(source);if(format==='mp4')await fs.unlink(temporary);state.bytes=(await fs.stat(file)).size;return{mode,bytes:state.bytes,path:file,frames:state.frames};
  }return{mode,bytes:state.bytes,frames:state.frames};
 })());
 state.status=()=>({mode,bytes:state.bytes,frames:state.frames,encodedFrames:state.encodedFrames,encoderFPS:state.encoderFPS,dropped:state.dropped,audioDropped:state.audioDropped,audioReceived:state.audioReceived,audioMissing:state.audioMissing,audioPeak:state.audioLastAt!==null&&performance.now()-state.audioLastAt<1000?state.audioPeak:0,audioAgeMs:state.audioLastAt===null?null:Math.round(performance.now()-state.audioLastAt),captureMs:state.captureMs,frameAgeMs:state.frameAgeMs,captureMethod:state.captureMethod,captureMissed:state.captureMissed,failed:state.failed,error:state.error,elapsed:Math.floor((performance.now()-state.started)/1000),preset:p,codec,...(isolatedGameAudio?{isolatedGameAudio:isolatedGameAudio.status()}: {})});
 return state;
}
module.exports={createNativeOutput,selectPreset,verifyRecording,verifyAudibleRecording,recoverRecording,extractRecordingClip,preflightCodec};
