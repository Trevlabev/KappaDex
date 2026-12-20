const {spawn,execFile}=require('node:child_process');
const {promisify}=require('node:util');
const fs=require('node:fs/promises');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const {header,packet}=require('./mux.cjs');
const exec=promisify(execFile),delay=ms=>new Promise(r=>setTimeout(r,ms));
// The renderer produces PCM in 2,048-frame batches. Give the encoder a bounded
// reservoir before its first video/audio tick; otherwise the first capture can
// consume and pad silence while the approved renderer is still starting IPC.
const START_PCM_BYTES=4096*4,START_PCM_WAIT_MS=200;
const presets=Object.freeze({'720p30':{width:1280,height:720,fps:30,bitrate:3500},'1080p30':{width:1920,height:1080,fps:30,bitrate:5500},'1080p60':{width:1920,height:1080,fps:60,bitrate:6000}});
function selectPreset(name){return presets[name]||presets['720p30']}
function run(exe,args,timeout=25000){return exec(exe,args,{timeout,maxBuffer:1024*1024,windowsHide:true})}
async function verifyRecording(exe,file){const st=await fs.stat(file);if(st.size<1000)throw Error('Recording is empty');await run(exe,['-v','error','-xerror','-i',file,'-map','0:v:0','-map','0:a:0','-t','1','-f','null','-']);return st.size}
// Synthetic self-test only: an actual audio stream is not proof of audible input.
async function verifyAudibleRecording(exe,file){const {stderr}=await run(exe,['-hide_banner','-i',file,'-map','0:a:0','-t','8','-af','volumedetect','-f','null','-']);const match=stderr.match(/max_volume:\s*(-?[0-9.]+) dB/);if(!match||Number(match[1])<-50)throw Error('Synthetic recording contains no audible test signal');return Number(match[1])}
async function recoverRecording(encoder,source,destination){
 if(!/\.partial\.mkv$/i.test(source)||!['.mkv','.mp4'].includes(path.extname(destination).toLowerCase())||path.resolve(source)===path.resolve(destination))throw Error('Select a partial MKV and a new MKV or MP4 destination.');
 const st=await fs.lstat(source);if(!st.isFile()||st.isSymbolicLink()||st.size<1000)throw Error('Partial recording is unavailable or empty.');
 const format=path.extname(destination).toLowerCase()==='.mp4'?'mp4':'matroska',temp=path.join(path.dirname(destination),'.kappadex-recovery-'+randomUUID()+'.tmp');
 const fh=await fs.open(temp,'wx');await fh.close();try{await run(encoder,['-v','error','-fflags','+discardcorrupt','-i',source,'-map','0:v:0','-map','0:a:0','-c','copy',...(format==='mp4'?['-movflags','+faststart']:[]),'-f',format,'-y',temp],180000);const bytes=await verifyRecording(encoder,temp);await fs.link(temp,destination);return{bytes,path:destination}}finally{await fs.unlink(temp).catch(()=>{})}
}
// User-selected local recording; non-destructive, bounded export. Never accept a
// renderer-provided executable or remote URL, overwrite an existing file, or stream.
async function exportRecordingClip(encoder,source,destination,startMs,lengthMs){
 if(!Number.isSafeInteger(startMs)||startMs<0||startMs>86400000||!Number.isSafeInteger(lengthMs)||lengthMs<500||lengthMs>120000)throw Error('Invalid clip interval; choose 0.5–120 seconds.');
 if(typeof source!=='string'||typeof destination!=='string'||!path.isAbsolute(source)||!path.isAbsolute(destination)||!['.mkv','.mp4','.webm'].includes(path.extname(source).toLowerCase())||path.extname(destination).toLowerCase()!=='.mp4'||path.resolve(source).toLowerCase()===path.resolve(destination).toLowerCase())throw Error('Choose a local recording and a new MP4 filename.');
 const st=await fs.lstat(source);if(!st.isFile()||st.isSymbolicLink()||st.size<1000)throw Error('Recording is unavailable or empty.');
 try{await fs.lstat(destination);throw Error('Destination exists; choose a new filename.')}catch(e){if(e.code!=='ENOENT')throw e}
 const temp=path.join(path.dirname(destination),'.kappadex-clip-'+randomUUID()+'.tmp'),fh=await fs.open(temp,'wx');await fh.close();
 try{const {stdout}=await run(encoder,['-hide_banner','-v','error','-nostdin','-xerror','-protocol_whitelist','file,pipe','-ss',(startMs/1000).toFixed(3),'-f',path.extname(source).toLowerCase()==='.mp4'?'mov':'matroska','-i',source,'-t',(lengthMs/1000).toFixed(3),'-map','0:v:0','-map','0:a:0','-map_metadata','-1','-map_chapters','-1','-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','-progress','pipe:1','-f','mp4','-y',temp],180000);const ms=[...stdout.matchAll(/out_time_us=(\d+)/g)].map(m=>Number(m[1])/1000).at(-1);if(!Number.isFinite(ms)||ms<100||ms>lengthMs+300)throw Error('Clip interval contains no valid media or duration is unexpected.');const bytes=await verifyRecording(encoder,temp);await run(encoder,['-v','error','-xerror','-i',temp,'-map','0:v:0','-map','0:a:0','-f','null','-'],180000);const check=await fs.open(temp,'r+');try{await check.sync()}finally{await check.close()}await fs.link(temp,destination);return {bytes,elapsedMs:Math.round(ms),path:destination};}finally{await fs.unlink(temp).catch(()=>{})}
}
async function preflightCodec(encoder,requested,preset){if(!['libx264','h264_nvenc','h264_qsv','h264_amf'].includes(requested))throw Error('Invalid encoder');if(requested==='libx264')return{codec:requested,fallback:false};const {width,height,fps}=selectPreset(preset);try{await run(encoder,['-hide_banner','-loglevel','error','-f','lavfi','-i','color=c=black:s='+width+'x'+height+':r='+fps,'-frames:v','2','-c:v',requested,'-pix_fmt','yuv420p','-f','null','-'],10000);return{codec:requested,fallback:false}}catch{return{codec:'libx264',fallback:true}}}
async function createNativeOutput({encoder,mode,preset,codec='libx264',capture,target,format='mkv',file,owner,isolatedGameAudio=null}){
 // Internal synthetic qualification path only; no renderer IPC creates or selects a source.
 if(isolatedGameAudio!==null){const {ProcessPcm}=require('./native-process-audio/pcm.cjs');if(!(isolatedGameAudio instanceof ProcessPcm)||isolatedGameAudio.closed)throw Error('Invalid isolated process PCM source');}
 const p=selectPreset(preset),{width,height,fps,bitrate}=p;
 if(!['libx264','h264_nvenc','h264_qsv','h264_amf'].includes(codec))throw Error('Invalid encoder');
 const state={mode,owner,preset:p,codec,bytes:0,frames:0,dropped:0,audioDropped:0,failed:false,closing:false,error:'',started:performance.now(),audio:Buffer.alloc(0),audioFrames:0,audioReceived:0,audioMissing:0,audioPeak:0,audioLastAt:null,captureMissed:0,encodedFrames:0,encoderFPS:0,file,format};
 let temporary=null;
 if(mode==='record'){const free=await fs.statfs(path.dirname(file));if(free.bavail*free.bsize<256*1024*1024)throw Error('At least 256 MiB free disk space required.');temporary=file+'.partial.mkv';const f=await fs.open(temporary,'wx');await f.close();state.partial=temporary}
 const args=['-hide_banner','-loglevel','error','-nostats','-progress','pipe:2','-f','matroska','-i','pipe:0','-map','0:v:0','-map','0:a:0','-c:v',codec,...(codec==='libx264'?['-preset','veryfast']:[]),'-pix_fmt','yuv420p','-r',String(fps),'-fps_mode','cfr','-g',String(fps*2),'-b:v',bitrate+'k','-maxrate',bitrate+'k','-bufsize',bitrate*2+'k','-c:a','aac','-b:a','128k','-af','aresample=async=1:first_pts=0'];
 if(mode==='record')args.push('-f','matroska','-y',temporary);else args.push('-f','flv',target);
 const child=spawn(encoder,args,{stdio:['pipe','ignore','pipe'],windowsHide:true,shell:false});
 let settled=false,exitResult=null,stderr='',recordErrorTail='';
 // Recording-only diagnostics. Never retain raw streaming stderr (may contain a key).
 const rememberError=line=>{if(mode==='record'&&line){recordErrorTail=(recordErrorTail+'\n'+line).slice(-2048)}};
 const diagnostic=()=>recordErrorTail.trim();
 const encoderError=r=>'Encoder exited unexpectedly ('+String(r.code??r.signal??'unknown')+')'+(diagnostic()?': '+diagnostic():'');
 const exited=new Promise(resolve=>{const done=r=>{if(!settled){settled=true;exitResult=r;resolve(r);if(!state.closing){state.failed=true;state.error=encoderError(r)}}};child.once('close',(code,signal)=>{rememberError(stderr.trim());done({code,signal})});child.once('error',()=>done({code:-1}))});
 child.stdin.on('error',()=>{});
 child.stderr.on('data',chunk=>{stderr+=chunk.toString();if(stderr.length>16384)stderr=stderr.slice(-8192);let end;while((end=stderr.indexOf('\n'))>=0){const line=stderr.slice(0,end).trim();stderr=stderr.slice(end+1);const m=line.match(/^(frame|fps|total_size|drop_frames)=(\d+(?:\.\d+)?)/);if(m){const val=Number(m[2]);if(m[1]==='frame')state.encodedFrames=val;else if(m[1]==='fps')state.encoderFPS=val;else if(m[1]==='total_size')state.bytes=val;else state.dropped=val}else if(!/^[a-zA-Z0-9_]+=[^\r\n]*$/.test(line))rememberError(line)}});
 const write=buffer=>new Promise((resolve,reject)=>{if(settled||child.stdin.destroyed)return reject(Error('Encoder is unavailable'));const t=setTimeout(()=>{child.kill();reject(Error('Encoder backpressure timeout'))},6000);child.stdin.write(buffer,e=>{clearTimeout(t);e?reject(Error('Encoder input failed')):resolve()})});
 let timer=null,inflight=Promise.resolve(),stopPromise=null,base=performance.now(),lastSlot=-1,lastDiskCheck=0;
 let capturePending=false,pendingFrame=null,lastVideoAt=null;
 state.addAudio=bytes=>{if(state.closing||state.failed)return false;const b=Buffer.from(bytes);if(!b.length||b.length>65536||b.length%4)return false;state.audio=Buffer.concat([state.audio,b]);state.audioReceived+=b.length/4;state.audioLastAt=performance.now();let peak=0;for(let i=0;i<b.length;i+=2)peak=Math.max(peak,Math.abs(b.readInt16LE(i))/32768);state.audioPeak=peak;const max=12000*4;if(state.audio.length>max){const excess=state.audio.length-max;state.audioDropped+=excess/4;state.audio=state.audio.subarray(excess)}return true};
 function takeAudio(n){const length=n*4,b=Buffer.alloc(length),count=Math.min(length,state.audio.length);state.audio.copy(b,0,0,count);state.audio=state.audio.subarray(count);state.audioMissing+=(length-count)/4;return b}
 function fail(e){if(state.closing||state.failed)return;state.failed=true;if(!state.error)state.error=e.message;isolatedGameAudio?.close();child.kill()}
 async function captureNext(){
  if(capturePending||pendingFrame||state.closing||state.failed)return;
  capturePending=true;let timeout;
  try{
   const jpg=await Promise.race([capture(width,height),new Promise((_,reject)=>{
    timeout=setTimeout(()=>reject(Error('Program capture timed out')),5000);timeout.unref?.();
   })]);
   if(!Buffer.isBuffer(jpg)||jpg.length<32||jpg.length>4*1024*1024||jpg[0]!==255||jpg[1]!==216)throw Error('Program frame invalid');
   if(!state.closing&&!state.failed)pendingFrame=jpg;
  }catch(e){fail(e)}finally{clearTimeout(timeout);capturePending=false}
 }
 async function tick(){if(state.closing||state.failed)return;try{
  if(temporary&&performance.now()-lastDiskCheck>10000){lastDiskCheck=performance.now();const free=await fs.statfs(path.dirname(file));if(free.bavail*free.bsize<128*1024*1024)throw Error('Recording stopped: disk space critically low. Partial recording preserved.');}
  if(state.closing||state.failed)return;
  const now=performance.now(),jpg=pendingFrame;pendingFrame=null;
  if(lastSlot<0){if(!jpg)throw Error('First Program frame unavailable');base=now;}
  const slot=lastSlot<0?0:Math.max(lastSlot+1,Math.round((now-base)*fps/1000)),ts=Math.round(slot*1000/fps);
  if(!jpg&&lastVideoAt!==null&&now-lastVideoAt>2500)throw Error('Program capture stalled');
  state.captureMissed+=slot-lastSlot-(jpg?1:0);
  const audioEnd=Math.round((slot+1)*48000/fps),samples=Math.max(0,audioEnd-state.audioFrames);
  const audioTS=Math.round(state.audioFrames/48),audio=takeAudio(samples);if(isolatedGameAudio)isolatedGameAudio.mix(audio);state.audioFrames+=samples;
  // Never wait for capturePage to release PCM. The next video frame can arrive
  // late while the receiver still gets steady audio. One JPEG is in capture
  // or waiting, and one serialized write preserves mux timestamp order.
  const pcm=packet(2,audioTS,audio);
  if(jpg){const video=packet(1,ts,jpg);await write(Buffer.concat(audioTS<=ts?[pcm,video]:[video,pcm]));lastVideoAt=now;state.frames++}
  else await write(pcm);
  lastSlot=slot;
  if(!state.closing&&!state.failed){
   void captureNext();
   const next=base+(lastSlot+1)*1000/fps;timer=setTimeout(()=>{inflight=tick()},Math.max(0,next-performance.now()));
  }
 }catch(e){fail(e)}}
 try{await new Promise((resolve,reject)=>{child.once('spawn',resolve);child.once('error',()=>reject(Error('Could not start native encoder')))});await write(header(width,height,fps))}catch(e){isolatedGameAudio?.close();child.kill();throw e}
 state.started=performance.now();
 function startWhenPrimed(){
  if(state.closing||state.failed)return;
  if(state.audio.length>=START_PCM_BYTES||performance.now()-state.started>=START_PCM_WAIT_MS){void captureNext().then(()=>{if(!state.closing&&!state.failed)inflight=tick()});return;}
  timer=setTimeout(startWhenPrimed,10);
 }
 startWhenPrimed();
 state.stop=()=>stopPromise||(stopPromise=(async()=>{state.closing=true;clearTimeout(timer);await inflight.catch(()=>{});isolatedGameAudio?.close();if(!child.stdin.destroyed)child.stdin.end();let timeout;let done;try{done=await Promise.race([exited,new Promise(resolve=>{timeout=setTimeout(()=>resolve(null),15000)})])}finally{clearTimeout(timeout)}if(!done){child.kill();throw Error('Encoder stop timed out. Partial recording preserved.')}if(state.failed||done.code!==0){state.failed=true;if(done.code!==0&&diagnostic()&&!state.error.includes(diagnostic()))state.error=(state.error||encoderError(done))+(!state.error?'':': '+diagnostic());if(!state.error)state.error=encoderError(done);throw Error(state.error+'; partial recording preserved.');}
  if(mode==='record'){await verifyRecording(encoder,temporary);let source=temporary;if(format==='mp4'){source=file+'.partial.mp4';const f=await fs.open(source,'wx');await f.close();await run(encoder,['-v','error','-i',temporary,'-map','0:v:0','-map','0:a:0','-c','copy','-movflags','+faststart','-y',source],120000);await verifyRecording(encoder,source)}
   // Never replace an existing recording, including a file created while encoding.
   const fh=await fs.open(source,'r+');try{await fh.sync()}finally{await fh.close()}await fs.link(source,file);await fs.unlink(source);if(format==='mp4')await fs.unlink(temporary);state.bytes=(await fs.stat(file)).size;return{mode,bytes:state.bytes,path:file,frames:state.frames};
  }return{mode,bytes:state.bytes,frames:state.frames};
 })());
 state.status=()=>({mode,bytes:state.bytes,frames:state.frames,encodedFrames:state.encodedFrames,encoderFPS:state.encoderFPS,dropped:state.dropped,audioDropped:state.audioDropped,audioReceived:state.audioReceived,audioFrames:state.audioFrames,audioMissing:state.audioMissing,audioPeak:state.audioLastAt!==null&&performance.now()-state.audioLastAt<1000?state.audioPeak:0,audioAgeMs:state.audioLastAt===null?null:Math.round(performance.now()-state.audioLastAt),captureMissed:state.captureMissed,failed:state.failed,error:state.error,elapsed:Math.floor((performance.now()-state.started)/1000),preset:p,codec,...(isolatedGameAudio?{isolatedGameAudio:isolatedGameAudio.status()}: {})});
 return state;
}
module.exports={createNativeOutput,selectPreset,verifyRecording,verifyAudibleRecording,recoverRecording,preflightCodec,exportRecordingClip};
