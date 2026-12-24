const {spawn,execFile}=require('node:child_process');
const {promisify}=require('node:util');
const fs=require('node:fs/promises');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const {header,packet}=require('./mux.cjs');
const {createPcmTimeline}=require('./pcm-timeline.cjs');
const exec=promisify(execFile),delay=ms=>new Promise(r=>setTimeout(r,ms));
// Advance capture and the paired mux timeline independently. A short lookahead
// covers batched worklet messages and bounded IPC jitter without delaying only
// audio (which would shift it against events in the rendered Program).
const RECORD_LOOKAHEAD_MS=230,STREAM_LOOKAHEAD_MS=650,PCM_LIMIT_FRAMES=72000,MAX_FRAME_BYTES=4*1024*1024;
const ENCODER_WRITE_TIMEOUT_MS=6000,ENCODER_CLOSE_TIMEOUT_MS=15000,RECORD_VERIFY_TIMEOUT_MS=25000,MP4_REMUX_TIMEOUT_MS=120000;
// The outer worker deadline must cover the actual bounded work it delegates.
// Stream shutdown has no file verification or remux; record finalization does.
function nativeStopTimeoutMs(mode,format){
 const shutdown=ENCODER_WRITE_TIMEOUT_MS+ENCODER_CLOSE_TIMEOUT_MS+5000;
 return mode==='record'?shutdown+RECORD_VERIFY_TIMEOUT_MS+(format==='mp4'?MP4_REMUX_TIMEOUT_MS+RECORD_VERIFY_TIMEOUT_MS:0)+5000:shutdown;
}
// Closed set of failure categories: never forward FFmpeg stderr or the RTMP URL.
function streamFailureCategory(line){
 const t=String(line).toLowerCase();
 if(/netstream\.publish\.(badname|denied)|authentication failed|unauthorized|forbidden|invalid stream key/.test(t))return 'ingest-auth';
 if(/connection reset|broken pipe|connection refused|network is unreachable|connection timed out|i\/o error|input\/output error|error opening output|server error/.test(t))return 'transport';
 if(/error initializing output stream|error while opening encoder|failed to open encoder|cannot load.*nvenc|out of memory|error initializing filter/.test(t))return 'encoder';
 return null;
}
const streamFailureMessage=code=>'Native stream output failed ('+code+').';
const presets=Object.freeze({'720p30':{width:1280,height:720,fps:30,bitrate:3500},'1080p30':{width:1920,height:1080,fps:30,bitrate:5500},'1080p60':{width:1920,height:1080,fps:60,bitrate:6000}});
function selectPreset(name){return presets[name]||presets['720p30']}
function run(exe,args,timeout=RECORD_VERIFY_TIMEOUT_MS){return exec(exe,args,{timeout,maxBuffer:1024*1024,windowsHide:true})}
async function verifyRecording(exe,file){const st=await fs.stat(file);if(st.size<1000)throw Error('Recording is empty');await run(exe,['-v','error','-xerror','-i',file,'-map','0:v:0','-map','0:a:0','-t','1','-f','null','-']);return st.size}
// Synthetic self-test only: an actual audio stream is not proof of audible input.
async function verifyAudibleRecording(exe,file){const {stderr}=await run(exe,['-hide_banner','-i',file,'-map','0:a:0','-t','8','-af','volumedetect','-f','null','-']);const match=stderr.match(/max_volume:\s*(-?[0-9.]+) dB/);if(!match||Number(match[1])<-50)throw Error('Synthetic recording contains no audible test signal');return Number(match[1])}
async function recoverRecording(encoder,source,destination){
 if(typeof source!=='string'||typeof destination!=='string'||!path.isAbsolute(source)||!path.isAbsolute(destination)||!/\.partial\.mkv$/i.test(source)||!['.mkv','.mp4'].includes(path.extname(destination).toLowerCase())||path.resolve(source).toLowerCase()===path.resolve(destination).toLowerCase())throw Error('Select a partial MKV and a new MKV or MP4 destination.');
 const st=await fs.lstat(source);if(!st.isFile()||st.isSymbolicLink()||st.size<1000)throw Error('Partial recording is unavailable or empty.');
 const format=path.extname(destination).toLowerCase()==='.mp4'?'mp4':'matroska',temp=path.join(path.dirname(destination),'.kappadex-recovery-'+randomUUID()+'.tmp');
 const fh=await fs.open(temp,'wx');await fh.close();try{await run(encoder,['-v','error','-nostdin','-protocol_whitelist','file,pipe','-f','matroska','-fflags','+discardcorrupt','-i',source,'-map','0:v:0','-map','0:a:0','-c','copy',...(format==='mp4'?['-movflags','+faststart']:[]),'-f',format,'-y',temp],180000);const bytes=await verifyRecording(encoder,temp);await fs.link(temp,destination);return{bytes,path:destination}}finally{await fs.unlink(temp).catch(()=>{})}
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
async function createNativeOutput({encoder,mode,preset,codec='libx264',capture,target,format='mkv',file,owner,isolatedGameAudio=null,progressTimeoutMs=15000}){
 // Internal synthetic qualification path only; no renderer IPC creates or selects a source.
 if(isolatedGameAudio!==null){const {ProcessPcm}=require('./native-process-audio/pcm.cjs');if(!(isolatedGameAudio instanceof ProcessPcm)||isolatedGameAudio.closed)throw Error('Invalid isolated process PCM source');}
 if(!Number.isFinite(progressTimeoutMs)||progressTimeoutMs<1000||progressTimeoutMs>60000)throw Error('Invalid native progress deadline');
 const p=selectPreset(preset),{width,height,fps,bitrate}=p;
 if(!['libx264','h264_nvenc','h264_qsv','h264_amf'].includes(codec))throw Error('Invalid encoder');
 const state={mode,owner,preset:p,codec,bytes:0,frames:0,dropped:0,audioDropped:0,failed:false,closing:false,error:'',started:performance.now(),audio:Buffer.alloc(0),audioFrames:0,audioReceived:0,audioMissing:0,audioPeak:0,audioLastAt:null,maxAudioBatchGapMs:0,audioUnderflowTicks:0,captureMissed:0,maxCaptureGapMs:0,maxEncoderWriteMs:0,encodedFrames:0,encoderFPS:0,file,format};
 let temporary=null;
 if(mode==='record'){const free=await fs.statfs(path.dirname(file));if(free.bavail*free.bsize<256*1024*1024)throw Error('At least 256 MiB free disk space required.');temporary=file+'.partial.mkv';const f=await fs.open(temporary,'wx');await f.close();state.partial=temporary}
 const args=['-hide_banner','-loglevel','error','-nostats','-progress','pipe:2','-f','matroska','-i','pipe:0','-map','0:v:0','-map','0:a:0','-c:v',codec,...(codec==='libx264'?['-preset','veryfast']:[]),'-vf','scale='+width+':'+height+':flags=fast_bilinear,setsar=1','-pix_fmt','yuv420p','-r',String(fps),'-fps_mode','cfr','-g',String(fps*2),'-b:v',bitrate+'k','-maxrate',bitrate+'k','-bufsize',bitrate*2+'k','-c:a','aac','-b:a','128k','-af','aresample=async=1:first_pts=0'];
 if(mode==='record')args.push('-f','matroska','-y',temporary);else args.push('-f','flv',target);
 let timer=null,captureTimer=null,progressTimer=null,lastEncoderProgress=null;
 const child=spawn(encoder,args,{stdio:['pipe','ignore','pipe'],windowsHide:true,shell:false});
 let settled=false,exitResult=null,stderr='',recordErrorTail='',streamCategory=null;
 state.failureCode=null;state.exitCode=null;state.captureRetries=0;state.recordingTailOmittedMs=0;
 // Recording-only diagnostics. Never retain raw streaming stderr (may contain a key).
 const rememberError=line=>{if(mode==='record'&&line){recordErrorTail=(recordErrorTail+'\n'+line).slice(-2048)}else if(mode==='twitch'&&line){streamCategory??=streamFailureCategory(line)}};
 const diagnostic=()=>recordErrorTail.trim();
 const encoderError=r=>'Encoder exited unexpectedly ('+String(r.code??r.signal??'unknown')+')'+(diagnostic()?': '+diagnostic():'');
 const exited=new Promise(resolve=>{const done=r=>{if(!settled){settled=true;exitResult=r;state.exitCode=Number.isInteger(r.code)?r.code:null;resolve(r);if(!state.closing){state.failed=true;state.failureCode??=streamCategory||'encoder-exit';state.error||=(mode==='twitch'?streamFailureMessage(state.failureCode):encoderError(r));clearTimeout(captureTimer);clearTimeout(timer);clearInterval(progressTimer);isolatedGameAudio?.close()}}};child.once('close',(code,signal)=>{rememberError(stderr.trim());done({code,signal})});child.once('error',()=>done({code:-1}))});
 child.stdin.on('error',()=>{});
 child.stderr.on('data',chunk=>{stderr+=chunk.toString();if(stderr.length>16384)stderr=stderr.slice(-8192);let end;while((end=stderr.indexOf('\n'))>=0){const line=stderr.slice(0,end).trim();stderr=stderr.slice(end+1);const m=line.match(/^(frame|fps|total_size|drop_frames)=(\d+(?:\.\d+)?)/);if(m){const val=Number(m[2]);if(m[1]==='frame'){if(val>state.encodedFrames)lastEncoderProgress=performance.now();state.encodedFrames=Math.max(state.encodedFrames,val)}else if(m[1]==='fps')state.encoderFPS=val;else if(m[1]==='total_size')state.bytes=val;else state.dropped=val}else if(!/^[a-zA-Z0-9_]+=[^\r\n]*$/.test(line))rememberError(line)}});
 const write=buffer=>new Promise((resolve,reject)=>{if(settled||child.stdin.destroyed)return reject(Error('Encoder is unavailable'));const t=setTimeout(()=>{state.failureCode??='encoder-backpressure';state.maxEncoderWriteMs=Math.max(state.maxEncoderWriteMs,ENCODER_WRITE_TIMEOUT_MS);child.kill();reject(Error('Encoder backpressure timeout'))},ENCODER_WRITE_TIMEOUT_MS);const started=performance.now();child.stdin.write(buffer,e=>{state.maxEncoderWriteMs=Math.max(state.maxEncoderWriteMs,performance.now()-started);clearTimeout(t);e?reject(Error('Encoder input failed')):resolve()})});
 const lookahead=mode==='twitch'?STREAM_LOOKAHEAD_MS:RECORD_LOOKAHEAD_MS;
 const period=1000/fps,frameLimit=Math.ceil(lookahead/period)+4;
 let timeline=null;
 let inflight=Promise.resolve(),stopPromise=null,base=0,lastSlot=-1,lastDiskCheck=0;
 let frames=[],lastVideoAt=null,lastSuccessfulCapture=null,captureFailures=0;
 state.addAudio=(bytes,offset)=>{
  if(state.closing||state.failed)return false;
  const b=Buffer.from(bytes);if(!b.length||b.length>65536||b.length%4)return false;
  const now=performance.now();if(state.audioLastAt!==null)state.maxAudioBatchGapMs=Math.max(state.maxAudioBatchGapMs,now-state.audioLastAt);
  if(offset!==undefined){
   if(!timeline){timeline=createPcmTimeline({limit:PCM_LIMIT_FRAMES,startFrame:state.audioFrames});state.audio=Buffer.alloc(0)}
   if(!timeline.add(b,offset))return false;
  }else if(timeline)return false;
  else state.audio=Buffer.concat([state.audio,b]);
  state.audioReceived+=b.length/4;state.audioLastAt=now;
  let peak=0;for(let i=0;i<b.length;i+=2)peak=Math.max(peak,Math.abs(b.readInt16LE(i))/32768);
  state.audioPeak=peak;const max=PCM_LIMIT_FRAMES*4;
  if(state.audio.length>max){const excess=state.audio.length-max;state.audioDropped+=excess/4;state.audio=state.audio.subarray(excess)}
  return true;
 };
 state.clearAudio=()=>{
  timeline?.clear();state.audio=Buffer.alloc(0);state.audioPeak=0;state.audioLastAt=null;return true;
 };
 function takeAudio(n){
  if(timeline){
   const p=timeline.read(n);
   if(p.missing){state.audioMissing+=p.missing;state.audioUnderflowTicks++}
   return p.bytes;
  }
  const length=n*4,b=Buffer.alloc(length),count=Math.min(length,state.audio.length);
  state.audio.copy(b,0,0,count);state.audio=state.audio.subarray(count);
  if(count<length){state.audioMissing+=(length-count)/4;state.audioUnderflowTicks++}
  return b;
 }
 function fail(e){
  if(state.closing||state.failed)return;
  state.failed=true;state.failureCode??=e.message==='Program capture stalled'||e.message==='First Program frame unavailable'?'capture-stall':e.message==='Encoder input failed'||e.message==='Encoder is unavailable'?(streamCategory||'encoder-input'):'capture-failed';if(!state.error)state.error=mode==='twitch'?streamFailureMessage(state.failureCode):e.message;clearTimeout(captureTimer);clearTimeout(timer);clearInterval(progressTimer);
  isolatedGameAudio?.close();child.kill();
 }
 async function captureNext(){
  if(state.closing||state.failed)return;
  const requested=performance.now();let timeout;
  try{
   const jpg=await Promise.race([capture(width,height),new Promise((_,reject)=>{
    timeout=setTimeout(()=>reject(Error('Program capture timed out')),5000);timeout.unref?.();
   })]);
   if(!Buffer.isBuffer(jpg)||jpg.length<32||jpg.length>MAX_FRAME_BYTES||jpg[0]!==255||jpg[1]!==216)throw Error('Program frame invalid');
   if(!state.closing&&!state.failed){
    const ready=performance.now();captureFailures=0;
    if(lastSuccessfulCapture!==null)state.maxCaptureGapMs=Math.max(state.maxCaptureGapMs,ready-lastSuccessfulCapture);
    lastSuccessfulCapture=ready;
    frames.push({at:requested,jpg});
    if(frames.length>frameLimit)frames.shift();
    captureTimer=setTimeout(()=>{void captureNext()},Math.max(0,requested+period-performance.now()));
   }
  }catch(e){
   // A transient compositor rejection must not end an otherwise healthy
   // session. Keep PCM moving; still honor first-frame/last-video deadlines.
   if(!state.closing&&!state.failed&&++captureFailures<=2&&performance.now()-(lastSuccessfulCapture??base)<2000){
    state.captureRetries++;captureTimer=setTimeout(()=>{void captureNext()},Math.min(200,50*2**(captureFailures-1)));
   }else fail(e);
  }finally{clearTimeout(timeout)}
 }
 async function writeSlot(slot,jpg){
  const ts=Math.round(slot*period),audioEnd=Math.round((slot+1)*48000/fps);
  const samples=Math.max(0,audioEnd-state.audioFrames);if(samples>PCM_LIMIT_FRAMES){state.failureCode??="media-timeline-discontinuity";throw Error("Media timeline exceeded bounded catch-up window");}
  const audioTS=Math.round(state.audioFrames/48),audio=takeAudio(samples);
  if(isolatedGameAudio)isolatedGameAudio.mix(audio);state.audioFrames+=samples;
  state.captureMissed+=slot-lastSlot-(jpg?1:0);
  const pcm=packet(2,audioTS,audio);
  if(jpg){
   const video=packet(1,ts,jpg);
   await write(Buffer.concat(audioTS<=ts?[pcm,video]:[video,pcm]));
   lastVideoAt=performance.now();state.frames++;
  }else await write(pcm);
  lastSlot=slot;
 }
 function dueFrame(slot){
  const cutoff=base+(slot+.45)*period;
  let frame=null;while(frames.length&&frames[0].at<=cutoff)frame=frames.shift();
  return frame?.jpg??null;
 }
 async function tick(){if(state.closing||state.failed)return;try{
  if(temporary&&performance.now()-lastDiskCheck>10000){
   lastDiskCheck=performance.now();const free=await fs.statfs(path.dirname(file));
   if(free.bavail*free.bsize<128*1024*1024){state.failureCode??='record-disk';throw Error('Recording stopped: disk space critically low. Partial recording preserved.');}
  }
  if(state.closing||state.failed)return;
  const now=performance.now();
  let slot=Math.max(lastSlot+1,Math.round((now-base-lookahead)/period)),jpg=dueFrame(slot);
  if(lastSlot<0&&!jpg){
   if(now-base>2500)throw Error('First Program frame unavailable');
   timer=setTimeout(()=>{inflight=tick()},10);return;
  }
  if(!jpg&&lastVideoAt!==null&&now-lastVideoAt>2500)throw Error('Program capture stalled');
  await writeSlot(slot,jpg);
  if(!state.closing&&!state.failed){
   const next=base+lookahead+(lastSlot+1)*period;
   timer=setTimeout(()=>{inflight=tick()},Math.max(0,next-performance.now()));
  }
 }catch(e){fail(e)}}
 try{
  await new Promise((resolve,reject)=>{child.once('spawn',resolve);child.once('error',()=>reject(Error('Could not start native encoder')))});
  await write(header(width,height,fps));
 }catch(e){
  // An encoder may fail before its initial mux header reaches stdin. Preserve
  // the same bounded diagnostics as a post-start failure instead of losing
  // the actual reason to a generic EPIPE.
  isolatedGameAudio?.close();child.kill();
  let startupTimer;try{await Promise.race([exited,new Promise(r=>{startupTimer=setTimeout(r,1000)})])}finally{clearTimeout(startupTimer)}
  if(mode==='twitch')throw Error(streamFailureMessage(streamCategory||state.failureCode||'encoder-start'));
  const detail=diagnostic();throw Error(detail?'Encoder startup failed: '+detail+'; partial recording preserved.':e.message+'; partial recording preserved.');
 }
 state.started=base=performance.now();state.clockEpochMs=performance.timeOrigin+base;lastEncoderProgress=base;
 // A responsive stdin is not proof that FFmpeg has encoded or transmitted a frame.
 // The native authority owns this independent deadline even if UI polling fails.
 progressTimer=setInterval(()=>{if(!state.closing&&!state.failed&&performance.now()-lastEncoderProgress>=progressTimeoutMs){state.failureCode='encoder-no-progress';fail(Error('Encoder stopped making output progress'))}},250);progressTimer.unref?.();
 void captureNext();
 timer=setTimeout(()=>{inflight=tick()},lookahead);
 state.stop=()=>stopPromise||(stopPromise=(async()=>{const stopAt=performance.now();
 state.closing=true;clearTimeout(timer);clearTimeout(captureTimer);clearInterval(progressTimer);await inflight.catch(()=>{});
 // Flush only captured, pre-stop recording time. For Twitch, an operator
 // stop does not transmit a delayed tail after their command.
 if(mode==='record'&&!state.failed&&lastSlot>=0)try{
  const requestedLast=Math.floor((stopAt-base)/period)-1;
  // A suspended host has no captured media for that interval. Drain at most
  // the bounded live lookahead plus capture jitter, not hours of invented PCM.
  const last=Math.min(requestedLast,lastSlot+frameLimit);
  state.recordingTailOmittedMs=Math.max(0,Math.round((requestedLast-last)*period));
  for(let slot=lastSlot+1;slot<=last;slot++)await writeSlot(slot,dueFrame(slot));
 }catch(e){state.failed=true;state.error=e.message;child.kill()}
 frames=[];timeline?.clear();state.audio=Buffer.alloc(0);isolatedGameAudio?.close();if(!child.stdin.destroyed)child.stdin.end();let timeout;let done;try{done=await Promise.race([exited,new Promise(resolve=>{timeout=setTimeout(()=>resolve(null),ENCODER_CLOSE_TIMEOUT_MS)})])}finally{clearTimeout(timeout)}if(!done){state.failed=true;state.failureCode??='encoder-stop-timeout';child.kill();state.error=mode==='twitch'?streamFailureMessage(state.failureCode):'Encoder stop timed out. Partial recording preserved.';throw Error(state.error)}if(state.failed||done.code!==0){state.failed=true;if(mode==='twitch'){state.failureCode??=streamCategory||'encoder-exit';state.error=streamFailureMessage(state.failureCode);throw Error(state.error)}if(done.code!==0&&diagnostic()&&!state.error.includes(diagnostic()))state.error=(state.error||encoderError(done))+(!state.error?'':': '+diagnostic());if(!state.error)state.error=encoderError(done);throw Error(state.error+'; partial recording preserved.');}
  if(mode==='record'){await verifyRecording(encoder,temporary);let source=temporary;if(format==='mp4'){source=file+'.partial.mp4';const f=await fs.open(source,'wx');await f.close();await run(encoder,['-v','error','-i',temporary,'-map','0:v:0','-map','0:a:0','-c','copy','-movflags','+faststart','-y',source],MP4_REMUX_TIMEOUT_MS);await verifyRecording(encoder,source)}
   // Never replace an existing recording, including a file created while encoding.
   const fh=await fs.open(source,'r+');try{await fh.sync()}finally{await fh.close()}await fs.link(source,file);await fs.unlink(source);if(format==='mp4')await fs.unlink(temporary);state.bytes=(await fs.stat(file)).size;return{mode,bytes:state.bytes,path:file,frames:state.frames,tailOmittedMs:state.recordingTailOmittedMs};
  }return{mode,bytes:state.bytes,frames:state.frames};
 })());
 state.status=()=>({mode,bytes:state.bytes,frames:state.frames,encodedFrames:state.encodedFrames,encoderFPS:state.encoderFPS,dropped:state.dropped,audioDropped:state.audioDropped,audioReceived:state.audioReceived,audioFrames:state.audioFrames,audioMissing:state.audioMissing,audioUnderflowTicks:state.audioUnderflowTicks,maxAudioBatchGapMs:Math.round(state.maxAudioBatchGapMs),maxCaptureGapMs:Math.round(state.maxCaptureGapMs),programLookaheadMs:lookahead,maxEncoderWriteMs:Math.round(state.maxEncoderWriteMs),audioLateFrames:timeline?.stats().late??0,audioOverlapFrames:timeline?.stats().overlap??0,audioReorderedFrames:timeline?.stats().reordered??0,audioFutureRejected:timeline?.stats().rejected??0,audioRouteDiscarded:timeline?.stats().discarded??0,audioBufferedFrames:timeline?.stats().buffered??state.audio.length/4,audioPeak:state.audioLastAt!==null&&performance.now()-state.audioLastAt<1000?state.audioPeak:0,audioAgeMs:state.audioLastAt===null?null:Math.round(performance.now()-state.audioLastAt),captureMissed:state.captureMissed,failed:state.failed,error:state.error,failureCode:state.failureCode,exitCode:state.exitCode,captureRetries:state.captureRetries,encoderProgressAgeMs:lastEncoderProgress===null?null:Math.round(performance.now()-lastEncoderProgress),recordingTailOmittedMs:state.recordingTailOmittedMs,elapsed:Math.floor((performance.now()-state.started)/1000),preset:p,codec,...(isolatedGameAudio?{isolatedGameAudio:isolatedGameAudio.status()}: {})});
 return state;
}
module.exports={nativeStopTimeoutMs,streamFailureCategory,createNativeOutput,selectPreset,verifyRecording,verifyAudibleRecording,recoverRecording,preflightCodec,exportRecordingClip};
