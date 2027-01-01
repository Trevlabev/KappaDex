// Dedicated program output opt-in. Ordinary OBS overlay never receives media.
import {holdingScenes} from './model.mjs';
import {trackHealth,recordingMetrics} from './diagnostics.mjs';
import {probeLoopback,openLoopbackTransport,probeHostedRelay,openHostedTransport} from './broadcast-transport.mjs';
import {refreshStartingMedia} from './effects.mjs';
import {mountIdleMedia} from './idle-media.mjs';
import {createProgramCuePlayer} from './kenney-cues.mjs';
function programTrace(phase,result){
 // The owner accepts calls only from its authenticated local Program window.
 try{window.opener?.kdProgramDiagnostic?.(window,phase,result)}catch{}
}
// Deduplicate identical authorized tracks; never infer that distinct devices are the same source.
export function uniqueNativeAudio(inputs){const seen=new Set();return (Array.isArray(inputs)?inputs:[]).filter(x=>{const t=x?.track;if(t?.kind!=='audio'||t.readyState!=='live'||seen.has(t.id||t))return false;seen.add(t.id||t);return true}).map(x=>({track:x.track,gain:Math.max(0,Math.min(1,Number(x.gain)||0)),...(['mic','game'].includes(x.role)?{role:x.role}:{})}))}
// Keep bounded pending PCM across a short IPC delay. A route
// change discards waiting PCM and clears the native buffer before forwarding
// the new route, so muted/holding audio can't be replayed from this queue.
export function createNativePcmQueue({send,clear,onDrop=()=>{},limit=3,now=()=>performance.now(),clearRetryMs=250}){
 let pending=[],busy=false,generation=0,needsClear=false,blocked=false,retryAt=0;
 async function drain(){
  if(busy)return;busy=true;
  try{
   while(needsClear||(!blocked&&pending.length)){
    const ticket=generation;
    if(needsClear){
     needsClear=false;
     let ok=false;try{ok=await clear()===true}catch{}
     if(ticket!==generation)continue;
     blocked=!ok;
     if(blocked){onDrop(pending.length);pending=[];needsClear=false;retryAt=now()+clearRetryMs;}
    }else{
     const buffer=pending.shift();let ok=false;try{ok=await send(buffer)===true}catch{}
     if(!ok&&ticket===generation)onDrop(1);
    }
   }
  }finally{busy=false;}
 }
 return {
  push(buffer){if(blocked&&!needsClear){if(now()<retryAt){onDrop(1);return;}needsClear=true;}if(pending.length>=limit){pending.shift();onDrop(1)}pending.push(buffer);void drain()},
  reset(clearNative=false){generation++;pending=[];blocked=false;retryAt=0;needsClear=clearNative;void drain()}
 };
}
// Map the AudioContext sample clock to the encoder's shared monotonic epoch.
// AudioContext can undershoot elapsed wall time on a loaded Windows machine.
// Packet arrival alone is not presentation time: subtract the worklet queue age,
// preserve source continuity over ordinary jitter, and recover persistent clock
// slip without replaying stale batches or manufacturing missing samples.
export function createNativePcmClock({epochMs,slipMs=60}={}){
 if(!Number.isFinite(epochMs)||!Number.isFinite(slipMs)||slipMs<10||slipMs>250)throw Error('Invalid Program audio clock');
 const RATE=48,slip=slipMs*RATE;
 let lastSourceEnd=null,lastTargetEnd=null,reanchors=0,gapFrames=0,lateSourceFrames=0,maxSlipMs=0;
 function map(buffer,startFrame,endMs){
  if(!(buffer instanceof ArrayBuffer)||!buffer.byteLength||buffer.byteLength%4||!Number.isSafeInteger(startFrame)||startFrame<0||!Number.isFinite(endMs))return null;
  const n=buffer.byteLength/4,sourceEnd=startFrame+n,observedEnd=Math.round((endMs-epochMs)*RATE);
  if(!Number.isSafeInteger(observedEnd)||observedEnd<=0||lastSourceEnd!==null&&startFrame<lastSourceEnd){lateSourceFrames+=n;return null;}
  let target=observedEnd-n;
  if(lastSourceEnd!==null){
   const gap=startFrame-lastSourceEnd,expected=lastTargetEnd+gap,error=target-expected;
   maxSlipMs=Math.max(maxSlipMs,Math.round(Math.abs(error)/RATE));
   // Short window preserves the exact PCM sequence despite scheduler jitter.
   // A positive persistent divergence is a real missing-time interval; we
   // place current samples on the live media clock instead of permanent loss.
   if(error>slip){gapFrames+=error;reanchors++;}
   else target=expected;
   // Never advance audio far into the future to disguise a stalled producer.
   if(target+n>observedEnd+250*RATE){lateSourceFrames+=n;return null;}
  }
  lastSourceEnd=sourceEnd;lastTargetEnd=target+n;
  const skip=Math.max(0,-target);if(skip>=n){lateSourceFrames+=n;return null;}
  return {buffer:skip?buffer.slice(skip*4):buffer,offset:Math.max(0,target)};
 }
 return {map,stats:()=>({sourceClockReanchors:reanchors,sourceClockGapFrames:gapFrames,sourceClockRejectedFrames:lateSourceFrames,sourceClockMaxSlipMs:maxSlipMs})};
}
// Only high-signal effects actually initiated in Program are marker candidates.
// Labels describe the graphics, not an independently verified gameplay action.
const motionMarkerLabels=Object.freeze({caught:'Capture',shiny:'Shiny',evolved:'Evolution',hatched:'Hatching',badge:'Badge',deposited:'PC deposit',withdrawn:'PC withdrawal',swapped:'Party swap','party-entry':'Party entry',gift:'Gift',trade:'Trade',starter:'Starter',memorial:'Memorial'});
// Private sidecar, independent from adventure state and public output. The elapsed
// Program monotonic clock is an estimate, not a calibrated encoded-media timestamp.
export function createRecordingMarkers({now=()=>performance.now(),limit=500}={}){
 let id=null,start=0,last=0,markers=[],result=null,auto=false,autoSince=0,seen=new Set();
 if(!Number.isInteger(limit)||limit<1||limit>500)throw Error('Invalid recording marker capacity.');
 function elapsed(){const t=now();if(!Number.isFinite(t)||t<start||t<last)throw Error('Recording clock moved backwards or is unavailable.');last=t;return Math.round(t-start)}
 const room=()=>{if(markers.length>=limit)throw Error('Recording marker capacity reached.');};
 return {
  begin(recordingId){const t=now();if(typeof recordingId!=='string'||! /^[A-Za-z0-9_-]{1,80}$/.test(recordingId)||!Number.isFinite(t))throw Error('Invalid recording clock or identifier.');id=recordingId;start=last=t;markers=[];result=null;auto=false;seen.clear();},
  mark(label){if(!id)throw Error('No active recording.');if(typeof label!=='string'||!label.trim()||label.trim().length>80||/[\u0000-\u001f\u007f]/.test(label))throw Error('Enter a valid marker label.');room();const row={label:label.trim(),offsetMs:elapsed()};markers.push(row);return {...row}},
  setAuto(recordingId,enabled){if(!id||recordingId!==id||typeof enabled!=='boolean')return false;if(enabled&&!auto){try{elapsed();autoSince=last}catch{return false}}auto=enabled;return true},
  info(){return {active:id!==null,recordingId:id,auto,exportable:!!result?.media,count:id?markers.length:result?.markers.length??null}},
  markMotion({kind,eventId,started}={}){if(!id||!auto||!Object.hasOwn(motionMarkerLabels,kind)||typeof eventId!=='string'||! /^[0-9a-f-]{36}$/i.test(eventId)||seen.has(eventId.toLowerCase())||!Number.isFinite(started)||started<start||started<autoSince)return null;elapsed();if(started>last||last-started>1000)return null;room();const offsetMs=Math.round(started-start);const row={label:'Program effect · '+motionMarkerLabels[kind],offsetMs,source:'program-effect',kind};markers.push(row);seen.add(eventId.toLowerCase());return {...row}},
  finish(){if(!id)throw Error('No active recording.');result={schema:1,recordingId:id,clock:'program-monotonic-estimate',elapsedMs:elapsed(),markers:markers.map(x=>({...x})).sort((a,b)=>a.offsetMs-b.offsetMs)};id=null;auto=false;seen.clear();return structuredClone(result)},
  cancel(){id=null;markers=[];result=null;auto=false;seen.clear()},
  associateMedia(name,bytes,{tailOmittedMs=0}={}){if(!result||id)throw Error('No finished recording.');if(typeof name!=='string'||!name||name.length>255||/[\\/\u0000-\u001f\u007f]/.test(name)||!Number.isSafeInteger(bytes)||bytes<1)throw Error('Invalid media identity.');result.media={name,bytes};if(Number.isSafeInteger(tailOmittedMs)&&tailOmittedMs>0)result.media.tailOmittedMs=tailOmittedMs;return structuredClone(result)},
  result(){return result?structuredClone(result):null},get active(){return id!==null}
 };
}
// Reject events outside the actual Program stage; never inspect names or art.
export function programMotionMarker(stage,event){const d=event?.detail,p=d?.popup;if(!stage?.parentElement||event.target!==stage.parentElement||holdingScenes.includes(stage.dataset.scene)||!p?.isConnected||p.parentElement!==stage.parentElement||!p.classList?.contains('kd-catch')||p.dataset?.kind!==d.kind)return null;return {kind:d.kind,eventId:p.dataset.eventId,started:d.started};}
function markerControls(controls,ledger,prefix,stage){
 const input=document.createElement('input'),mark=document.createElement('button'),download=document.createElement('button'),status=document.createElement('span'),auto=document.createElement('input'),autoLabel=document.createElement('label');
 input.id=prefix+'-marker-label';input.placeholder='Highlight label';input.maxLength=80;input.setAttribute('aria-label','Private recording marker label');mark.id=prefix+'-mark';mark.type='button';mark.textContent='Add marker';download.id=prefix+'-markers-export';download.type='button';download.textContent='Export marker JSON';status.setAttribute('role','status');auto.type='checkbox';auto.id=prefix+'-auto-markers';autoLabel.append(auto,' Mark Program effects (this recording only)');
 const sync=()=>{const x=ledger.info();mark.disabled=input.disabled=auto.disabled=!x.active;auto.checked=x.auto;download.disabled=!x.exportable};
 auto.onchange=()=>{const x=ledger.info();ledger.setAuto(x.recordingId,auto.checked);sync()};
 const describe=row=>{status.textContent='Private marker · '+(row.offsetMs/1000).toFixed(1)+'s (estimated)';return row};
 mark.onclick=()=>{try{describe(ledger.mark(input.value||'Highlight'));input.value=''}catch(e){status.textContent=e.message}};
 download.onclick=()=>{const data=ledger.result();if(!data?.media)return;const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='KappaDex-markers-'+data.recordingId+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 window.kdRecordingMarkerInfo=()=>ledger.info();window.kdAddRecordingMarker=label=>describe(ledger.mark(label));window.kdSetRecordingAutoMarkers=(recordingId,enabled)=>{const ok=ledger.setAuto(recordingId,enabled);sync();return ok};window.kdExportRecordingMarkers=()=>{if(!ledger.result()?.media)return false;download.click();return true};
 const onMotion=event=>{if(!ledger.info().auto)return;const d=programMotionMarker(stage,event);if(!d)return;try{const row=ledger.markMotion(d);if(row)describe(row)}catch(e){status.textContent=e.message;ledger.setAuto(ledger.info().recordingId,false);sync()}};
 document.addEventListener('kd-motion-play',onMotion);window.addEventListener('pagehide',()=>{document.removeEventListener('kd-motion-play',onMotion)},{once:true});
 controls.append(input,mark,autoLabel,download,status);sync();return sync;
}

export function normalizeProgramPreflight(value){
 const clean=v=>{
  const state=['missing','muted','quiet','signal'].includes(v?.state)?v.state:'missing';
  const level=state==='quiet'||state==='signal'?Math.max(0,Math.min(1,Number.isFinite(v?.level)?v.level:0)):0;
  return {state:state==='signal'&&level<.004?'quiet':state,level};
 };
 return {game:clean(value?.game),mic:clean(value?.mic),route:['windows','capture'].includes(value?.route)?value.route:'none',...(value?.deviceChanged===true?{deviceChanged:true}:{})};
}

// A combined game+mic peak cannot verify commentary. Public Twitch start
// asks once when separate input evidence is missing, muted or silent. The
// creator may intentionally continue without commentary; never change gains.
export function programStartWarnings(value,{holding=false,gameConnected=false}={}){
 const v=normalizeProgramPreflight(value),warnings=[];
 if(v.deviceChanged)warnings.push('Audio devices changed. Verify Windows Sound and both input meters.');
 if(holding)return warnings;
 if(gameConnected&&v.game.state!=='signal')warnings.push('No game audio signal was detected. Check the selected capture input or Windows playback.');
 if(v.mic.state!=='signal')warnings.push(v.mic.state==='muted'?'Microphone is muted or excluded from the broadcast.':v.mic.state==='missing'?'No microphone is connected.':'No audible microphone signal is detected. Speak to verify commentary.');
 return warnings;
}

export function mountLocalOutput({desktop,stage}){
 const hash=location.hash.match(/^#local-media=([0-9a-f-]{36})$/i);if(!hash||!window.opener)return{attach(){},native:false};
 const native=!!window.kdStudio;const idle=mountIdleMedia(stage,{nativeProgram:native});const token=hash[1],owner=window.opener,tracks={camera:null,game:null,audio:null,nativeAudio:[],gameAudioLoopback:false};let audioEnabled=false,audioTrack=null,audioAttempt=0;window.kdLocalOutputInstance=crypto.randomUUID();
 const controls=document.createElement('div');controls.className='local-output-controls';const button=document.createElement('button');button.type='button';button.id='kd-headphone-monitor';const monitorOn=native?'Enable headphone monitoring':'Enable output audio',monitorOff=native?'Mute headphone monitoring':'Mute output audio';button.textContent=monitorOn;button.title=native?'Local listening only; does not mute the native broadcast or recording. Leave off when listening to the game directly.':desktop?'Enable sound in this shared output tab':'Local listening only for local recordings. Relay tests still require audible tab sharing.';const label=document.createElement('span');label.textContent='Local media output · audio off';const clean=document.createElement('button');clean.type='button';clean.id='kd-output-clean';clean.textContent='Clean output';clean.title='Hide operator controls; press H or use the Control Room to restore them';clean.setAttribute('aria-keyshortcuts','H');clean.onclick=()=>window.kdSetOutputView?.('clean');controls.append(label,button,clean);document.body.append(controls);
 const audio=document.createElement('audio');audio.autoplay=false;audio.muted=true;document.body.append(audio);
 function setAudio(){
  const holding=holdingScenes.includes(stage.dataset.scene);
  if(audioTrack!==tracks.audio){audioAttempt++;audioTrack=tracks.audio;audio.srcObject=audioTrack?new MediaStream([audioTrack]):null}
  // Scene policy temporarily suppresses playback; it must not revoke the user's authorization.
  if(!audioTrack)audioEnabled=false;
  if(native&&tracks.gameAudioLoopback)audioEnabled=false;const effective=!!audioTrack&&audioEnabled&&!holding;
  if(!effective){audioAttempt++;audio.pause()}
  button.disabled=holding||!audioTrack||(native&&tracks.gameAudioLoopback);button.textContent=audioEnabled?monitorOff:monitorOn;button.setAttribute('aria-pressed',String(audioEnabled));audio.muted=!effective;
  label.textContent=native&&tracks.gameAudioLoopback?'Headphone monitoring disabled · computer audio loopback would echo':holding?(['starting','intermission'].includes(stage.dataset.scene)&&stage.dataset.startingMedia==='true'?'Holding scene · game/mic suppressed; scene music separate':'Holding screen · audio suppressed'):effective?(native?'Headphone monitoring on · broadcast audio separate':'Local media output · audio enabled'):audioTrack?(native?'Headphone monitoring off · broadcast audio separate':'Local media output · audio off'):'Local media output · no audio shared';
  if(effective&&audio.paused){const attempt=++audioAttempt;void audio.play().catch(()=>{if(attempt!==audioAttempt||holdingScenes.includes(stage.dataset.scene)||!audioEnabled)return;audioEnabled=false;audio.muted=true;button.textContent=monitorOn;label.textContent='Audio blocked; click to enable'})}
 }
 button.onclick=()=>{if(button.disabled)return;audioEnabled=!audioEnabled;setAudio()};
 function attach(){for(const key of ['camera','game']){const region=stage.querySelector('[data-part='+key+']');if(!region)continue;const prior=region.querySelector('video[data-output-media]');const track=tracks[key];if(prior&&track?.readyState==='live'&&prior.srcObject?.getVideoTracks()[0]===track){region.dataset.localOutputMedia='active';if(native&&prior.paused)void prior.play().catch(()=>{});continue}if(prior){prior.srcObject=null;prior.remove()}if(!track||track.readyState!=='live'){delete region.dataset.localOutputMedia;continue}const el=document.createElement('video');el.dataset.outputMedia=key;el.className='local-output-video';el.autoplay=true;el.muted=true;el.playsInline=true;el.srcObject=new MediaStream([track]);region.dataset.localOutputMedia='active';region.prepend(el);void el.play().catch(()=>{if(el.isConnected&&el.parentElement===region)delete region.dataset.localOutputMedia})}idle.sync()}
 window.kdReceiveLocalMedia=(id,value)=>{if(id!==token||window.opener!==owner)return false;document.documentElement.dataset.cameraFit=value?.cameraFit==='cover'?'cover':'contain';for(const key of ['camera','game','audio']){const track=value?.[key];tracks[key]=track?.kind===(key==='audio'?'audio':'video')&&track.readyState==='live'?track:null}tracks.nativeAudio=native?uniqueNativeAudio(value?.nativeAudio):[];tracks.gameAudioLoopback=native&&value?.gameAudioLoopback===true;attach();setAudio();recording?.sceneChanged();browserRecording?.sceneChanged();if(!value){recording?.inputPreflight(null);audioEnabled=false;audio.muted=true;button.textContent=monitorOn;label.textContent='Media disconnected · audio off'}return true};
 if(native)window.kdReceiveInputPreflight=(id,value)=>{
  if(id!==token||window.opener!==owner||owner.closed)return false;
  recording?.inputPreflight(value);return true;
 };
 window.kdLocalMediaHealth=()=>{const holding=holdingScenes.includes(stage.dataset.scene);return{receiver:window.kdLocalOutputInstance?.slice(0,8)||'',camera:trackHealth(tracks.camera,stage.querySelector('[data-output-media=camera]'),!!stage.querySelector('[data-part=camera]')),game:trackHealth(tracks.game,stage.querySelector('[data-output-media=game]'),!!stage.querySelector('[data-part=game]')),audio:holding?'suppressed by scene':!audioTrack||audioTrack.readyState!=='live'?'not shared':!audioEnabled?'not authorized':audio.muted||audio.paused?'muted or paused':'playing'}};
 programTrace('open','connected');const recording=mountRecording({stage,controls,tracks}),browserRecording=!desktop&&!window.kdStudio?mountBrowserRecording({stage,controls,owner,audioIssue:()=>programAudioIssue({holding:holdingScenes.includes(stage.dataset.scene),track:audioTrack,enabled:audioEnabled,paused:audio.paused,muted:audio.muted,holdingAudio:stage.dataset.startingAudio}),programAudio:()=>resolveDirectProgramAudio(stage,tracks.audio)}):null;setAudio();const monitor=setInterval(()=>{if(owner.closed){browserRecording?.dispose();for(const k of Object.keys(tracks))tracks[k]=k==='nativeAudio'?[]:null;attach();setAudio();recording?.sceneChanged();clearInterval(monitor)}else if(native)attach()},500);
 window.addEventListener('pagehide',()=>{idle.dispose();browserRecording?.dispose();clearInterval(monitor);delete window.kdReceiveLocalMedia;delete window.kdReceiveInputPreflight;delete window.kdLocalOutputInstance;delete window.kdLocalMediaHealth;audio.srcObject=null;for(const v of stage.querySelectorAll('video'))v.srcObject=null});return{native:!!window.kdStudio,attach(){attach();setAudio();recording?.sceneChanged();browserRecording?.sceneChanged()}};
}

// An audio track can exist while its PCM is silent. Observe the selected capture
// stream without playing it, changing permissions, or retaining samples.
export function recordingAudioStatus({samples=0,peak=0,unavailable=false,interrupted=false}={}){
 const signal=samples>0&&peak>=0.001?'signal detected':samples>0?'no signal detected':'not measured';
 return {signal,samples,interrupted,peakDbfs:samples>0&&peak>0?Math.round(20*Math.log10(peak)*10)/10:null,unavailable:!!unavailable};
}
export function createRecordingAudioProbe(stream,{Audio=globalThis.AudioContext||globalThis.webkitAudioContext,context=null,closeContext=true}={}){
 let ctx=context,inputs=[],samples=0,peak=0,unavailable=false,interrupted=false,closed=false;
 try{ctx??=new Audio();if(!ctx)throw Error('Audio analysis unavailable');for(const track of stream.getAudioTracks()){
  const source=ctx.createMediaStreamSource(new MediaStream([track])),analyser=ctx.createAnalyser();analyser.fftSize=2048;source.connect(analyser);inputs.push({track,source,analyser,data:new Float32Array(analyser.fftSize)});
 }if(!inputs.length)unavailable=true;}catch{unavailable=true}
 function sample(){if(closed||unavailable||ctx?.state!=='running')return;try{for(const x of inputs){if(x.track.readyState!=='live'||x.track.muted||!x.track.enabled){interrupted=true;continue}x.analyser.getFloatTimeDomainData(x.data);let framePeak=0;for(const v of x.data)if(Number.isFinite(v))framePeak=Math.max(framePeak,Math.abs(v));peak=Math.max(peak,framePeak);samples++;}}catch{unavailable=true}}
 return {sample,interrupt(){interrupted=true},status(){return recordingAudioStatus({samples,peak,unavailable,interrupted})},close(){if(closed)return;closed=true;for(const x of inputs)try{x.source.disconnect();x.analyser.disconnect()}catch{}inputs=[];if(closeContext)try{void ctx?.close().catch(()=>{})}catch{}}};
}
export function programAudioIssue({holding=false,track=null,enabled=false,paused=true,muted=true,holdingAudio='off'}={}){
 if(holding)return holdingAudio==='on'?'':'Scene music is not playing; game/mic audio is suppressed in holding scenes.';
 if(!track||track.readyState!=='live')return 'No mixed game/mic audio is shared. In Control Room, connect an audio source and enable Allow mixed audio in local output.';
 if(!enabled||muted||paused)return 'Program audio is off or blocked. Click Enable output audio and verify the mixer before recording.';
 if(track.muted||!track.enabled)return 'The shared game/mic track is muted. Check the input and mixer.';
 return '';
}
// The direct local-recorder bus borrows only the explicitly shared mixed input.
// Holding scenes select their published media, never game/mic; no speaker output.
export function resolveDirectProgramAudio(stage,track){
 const scene=stage.dataset.scene;
 if(holdingScenes.includes(scene)){
  const video=['starting','intermission'].includes(scene)&&stage.dataset.startingMedia==='true'?stage.querySelector('video[data-starting-media]:not([hidden])'):null;
  return {kind:video?'scene':'none',holding:true,video:video||null,track:null};
 }
 return {kind:track?.kind==='audio'&&track.readyState==='live'?'mixed':'none',holding:false,track:track?.kind==='audio'&&track.readyState==='live'?track:null,video:null};
}
export function directProgramIssue(input){
 if(input?.kind==='mixed'&&input.track?.enabled&&!input.track.muted)return '';
 if(input?.kind==='scene'&&typeof input.video?.captureStream==='function')return '';
 return 'No authorized Program audio source is ready. Connect and share game/mic audio, or enable published scene media.';
}
// A stable, session-owned destination survives mute, source replacement and scene changes.
// Captured scene tracks are owned; upstream game/mic tracks are borrowed and never stopped.
export function createDirectProgramBus(ctx){
 const destination=ctx.createMediaStreamDestination();let source=null,active=null,video=null,sceneStream=null,closed=false,interrupted=false,hadSource=false;
 const output=destination.stream.getAudioTracks()[0];if(!output)throw Error('Program audio destination unavailable.');
 // Keep the audio clock continuous even when every authorized source is absent or muted.
 const clock=ctx.createConstantSource();clock.offset.value=0;clock.connect(destination);clock.start();
 function disconnect(){try{source?.disconnect()}catch{}source=null;active=null;}
 function clearScene(){for(const t of sceneStream?.getTracks()||[])t.stop();sceneStream=null;video=null;}
 function sync(input){
  if(closed)return;
  if(input?.kind==='scene'&&input.video){
   if(video!==input.video){disconnect();clearScene();video=input.video;try{sceneStream=video.captureStream()}catch{interrupted=true}}
  }else if(video){disconnect();clearScene()}
  const track=input?.kind==='mixed'?input.track:input?.kind==='scene'?sceneStream?.getAudioTracks().find(t=>t.readyState==='live'):null;
  const usable=track?.kind==='audio'&&track.readyState==='live'&&track.enabled&&!track.muted;
  if(!usable){if(hadSource&&(input?.kind!=='none'||!input?.holding))interrupted=true;disconnect();return;}
  if(active===track)return;
  disconnect();try{source=ctx.createMediaStreamSource(new MediaStream([track]));source.connect(destination);active=track;hadSource=true}catch{disconnect();interrupted=true}
 }
 return {track:output,sync,hasSource:()=>!!active,interrupted:()=>interrupted,close(){if(closed)return;closed=true;disconnect();clearScene();try{clock.stop();clock.disconnect()}catch{}output.stop();try{destination.disconnect()}catch{}}};
}
// Browser program-stream proof: explicitly selected, identity-verified self-tab only.
// Browser local recording and explicitly authorized relay output; no persistent credentials.
function mountBrowserRecording({stage,controls,owner,audioIssue,programAudio}){
 const devices=navigator.mediaDevices,MAX_BYTES=64*1024*1024,MAX_MS=60000,LIVE_BYTES=512*1024*1024,LIVE_MS=900000;
 const record=document.createElement('button'),status=document.createElement('span'),download=document.createElement('a');
 record.type='button';record.id='kd-browser-record';record.textContent='Record 60s test';record.title='Record this clean program tab with the authorized Program mix. Headphone monitoring is independent. Stop with Escape or the Control Room.';
 const relayButton=document.createElement('button');relayButton.type='button';relayButton.id='kd-browser-relay-test';relayButton.textContent='Local relay test';relayButton.title='Send verified program-tab WebM chunks to this localhost QA receiver only; no Twitch transmission.';relayButton.hidden=true;controls.append(relayButton);
 const relayKey=document.createElement('input');relayKey.type='password';relayKey.id='kd-twitch-test-key';relayKey.placeholder='Twitch stream key';relayKey.setAttribute('aria-label','Twitch bandwidth test stream key');relayKey.autocomplete='off';relayKey.maxLength=205;relayKey.hidden=true;controls.append(relayKey);let relayModeName='digest';
 status.id='kd-browser-record-status';status.setAttribute('role','status');download.id='kd-browser-record-download';download.textContent='Download test WebM';download.hidden=true;controls.append(record,status,download);
 const handle=window.kdLocalOutputInstance;let supported=false;
 try{if(typeof devices?.getDisplayMedia==='function'&&typeof devices.setCaptureHandleConfig==='function'&&typeof MediaRecorder==='function'){devices.setCaptureHandleConfig({handle,exposeOrigin:true,permittedOrigins:[location.origin]});supported=true}}catch{}
 let session=null,url='',saved=false,bytes=0,state='idle',priorView='monitor',disposed=false,lastMetrics=null,lastRelay=null,lastAudio=null,lastAudioRoute=null;const markers=createRecordingMarkers(),syncMarkers=markerControls(controls,markers,'kd-browser',stage);
 function report(next,message){state=next;status.textContent=message;record.disabled=relayButton.disabled=!supported||disposed||!!session;document.documentElement.dataset.browserRecording=state}
 const stopTracks=stream=>{for(const track of stream?.getTracks()||[])track.stop()};
 const revoke=()=>{if(url)URL.revokeObjectURL(url);url='';download.hidden=true;download.removeAttribute('href');saved=false;bytes=0};
 download.onclick=()=>{saved=true};
 const matching=track=>{try{const h=track.getCaptureHandle?.();return track.getSettings().displaySurface==='browser'&&h?.handle===handle&&h?.origin===location.origin}catch{return false}};
 function restore(){document.body.classList.remove('kd-browser-recording');if(!disposed)window.kdSetOutputView?.(priorView)}
 function finish(x,{discard=false,message=''}={}){
  if(session!==x)return;
  if(discard)x.discard=true;if(message)x.message=message;
  clearTimeout(x.timer);
  if(markers.active){try{markers.finish()}catch{markers.cancel()}}syncMarkers();
  if(x.recorder&&x.recorder.state!=='inactive'){if(state!=='stopping')report('stopping',x.live?'Stopping Twitch Program output…':'Finalizing local test…');try{x.recorder.stop();return}catch{x.discard=true}}
  settle(x);
 }
 async function settle(x){
  if(session!==x||x.settling)return;x.settling=true;
  clearTimeout(x.timer);clearInterval(x.identityTimer);clearInterval(x.audioTimer);x.probe?.sample();lastAudio=x.probe?.status()??recordingAudioStatus({unavailable:true});lastAudioRoute=x.bus?'direct-program':x.transport?'tab-audio-relay':null;if(x.bus?.interrupted())lastAudio={...lastAudio,interrupted:true};x.probe?.close();x.bus?.close();try{if(x.audioContext?.state!=='closed')void x.audioContext?.close().catch(()=>{})}catch{}
  if(x.transport){try{if(x.discard)await x.transport.abort();else{const receipt=await x.transport.finish();if(x.live){lastRelay={...receipt,verified:false};}else{const blob=new Blob(x.chunks),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');if(receipt.sha256!==hash||receipt.bytes!==blob.size)throw Error('Loopback integrity verification failed.');lastRelay={...receipt,verified:true};}if(receipt.encoding||receipt.mode==='hosted-digest'){relayButton.hidden=true;relayKey.hidden=true;relayKey.value=''}}}catch(e){x.discard=true;x.message=String(e?.message||'Loopback failed.').slice(0,200);void x.transport.abort()}}
  if(session!==x)return;stopTracks(x.stream);session=null;restore();
  if(disposed)return;
  if(x.live){report(x.discard?'error':'ready',x.discard?x.message||'Twitch output stopped.':(x.message?x.message+' ':'')+'Twitch relay ended. Encoder receipt received; check Twitch for delivery. No local recording was retained.');return}
  if(x.discard||!x.chunks.length){markers.cancel();syncMarkers();report('error',x.message||'No recording saved.');return}
  lastMetrics=recordingMetrics(x.size,performance.now()-x.started,x.settings,x.recorder.mimeType);const blob=new Blob(x.chunks,{type:x.recorder.mimeType||'video/webm'});if(!blob.size||blob.size>MAX_BYTES){markers.cancel();syncMarkers();report('error','Recording exceeded the local test size limit.');return}
  if(markers.active){try{markers.finish()}catch{markers.cancel()}}syncMarkers();revoke();url=URL.createObjectURL(blob);bytes=blob.size;download.href=url;download.download='KappaDex-program-test-'+new Date().toISOString().replace(/[:.]/g,'-')+'.webm';download.hidden=false;try{markers.associateMedia(download.download,blob.size)}catch{markers.cancel()}syncMarkers();
  report('ready',(lastRelay?.mode==='hosted-twitch-test'?'Hosted Twitch test encoder completed · check Inspector for ingest health · ':lastRelay?.encoding?.mode==='twitch-bandwidth-test'?'Twitch test encoder completed · check Inspector for ingest health · ':lastRelay?.mode==='hosted-flv'?'Hosted FLV verified · temporary output deleted · ':lastRelay?.encoding?'Local FLV verified · H.264/AAC · ':lastRelay?.mode==='hosted-digest'?'Hosted transfer verified · '+lastRelay.chunks+' chunks · ':lastRelay?'Local relay verified · '+lastRelay.chunks+' chunks · ':'Test ready · ')+(bytes/1048576).toFixed(2)+' MiB · download in program monitor. '+(lastAudio.signal==='signal detected'?'Captured input signal detected (not decoded-file verification).':lastAudio.signal==='no signal detected'?'WARNING: No audio signal detected; recording may be silent.':'WARNING: Audio signal not measured; verify playback.')+(lastAudio.interrupted?' Audio input was interrupted.':'')+(x.message?' '+x.message:''));
 }
 async function start(relayMode=false){
  if(!supported||disposed||session)return;
  if(!document.documentElement.dataset.revision){report('error','Wait for the published program to load.');return}
  const live=relayMode&&relayModeName==='hosted-twitch-live';
  const issue=relayMode&&!live?audioIssue?.():directProgramIssue(programAudio?.());if(issue){if(relayMode){report('error',issue+' Enable the Program mix before starting relay output.');return}if(!confirm(issue+'\n\nRecord an intentionally silent test anyway?')){report('error',issue+' Recording not started.');return}}
  if(!live&&url&&!saved&&!confirm('Replace the unsaved local test recording?'))return;
  let testKey=null;if(relayMode&&relayModeName==='twitch-test'){if(relayKey.value.length<13||!relayKey.value.startsWith('live_')||/[^A-Za-z0-9_]/.test(relayKey.value)){report('error','Enter your Twitch stream key in the password field.');return}if(!confirm('Send up to 60 seconds of this program video and audio to Twitch bandwidth-test ingest? Public viewing is disabled by the mandatory test flag. Check Twitch Inspector.'))return;testKey=relayKey.value;relayKey.value=''}else if(relayMode&&['hosted-digest','hosted-flv','hosted-twitch-test','hosted-twitch-live'].includes(relayModeName)){if(!/^[a-f0-9]{64}$/.test(relayKey.value)){report('error','Enter a valid one-time relay invitation.');return}if(!confirm(live?'Start a potentially public Twitch stream on the channel configured by this relay operator? Send the clean Program view and authorized audio mix for up to 15 minutes or 512 MiB, whichever comes first. This uses your one-time invitation. Chat sign-in is separate.':relayModeName==='hosted-twitch-test'?'Send up to 60 seconds of verified program video and audio through this private relay to its operator-configured Twitch channel in mandatory bandwidth-test mode? The operator controls the destination account. No public-viewing mode. The invitation is consumed on admission.':relayModeName==='hosted-flv'?'Send up to 60 seconds of verified program video and audio to the private hosted encoder? A temporary FLV is created for validation, then deleted. No Twitch forwarding. The invitation is consumed on admission.':'Send up to 60 seconds of this verified program video and audio to the private hosted relay for byte-integrity testing? The relay does not forward to Twitch or retain media. The invitation is consumed on admission.'))return;testKey=relayKey.value;relayKey.value=''}if(!live){revoke();markers.cancel();syncMarkers();}lastMetrics=null;lastRelay=null;lastAudio=null;lastAudioRoute=null;priorView=document.documentElement.dataset.outputView||'monitor';
  const x={live,stream:null,recorder:null,chunks:[],size:0,timer:0,identityTimer:0,discard:false,message:'',transport:null,settling:false,audioTimer:0,probe:null,audioContext:null,bus:null};session=x;
  try{const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(Audio){x.audioContext=new Audio();void x.audioContext.resume().catch(()=>{})}}catch{}
  document.body.classList.add('kd-browser-recording');window.kdSetOutputView?.('clean');report('requesting',relayMode&&!live?'Choose THIS KappaDex program tab and enable tab audio. No other source is accepted.':'Choose THIS KappaDex program tab. Audio comes directly from the authorized Program mix.');
  try{
   const stream=await devices.getDisplayMedia({video:{displaySurface:'browser',frameRate:{ideal:30,max:30}},audio:relayMode&&!live,preferCurrentTab:true,selfBrowserSurface:'include',surfaceSwitching:'exclude',monitorTypeSurfaces:'exclude'});
   if(disposed||session!==x){stopTracks(stream);return}
   x.stream=stream;const video=stream.getVideoTracks()[0];
   if(!video||!matching(video))throw Error('Selected source is not the verified KappaDex program tab. Nothing recorded.');
   let encodingStream=stream;
   if(relayMode&&!live){if(!stream.getAudioTracks().some(t=>t.readyState==='live'))throw Error('Tab audio was not shared. Retry and enable tab audio.')}
   else{
    // Never encode returned tab audio alongside the direct mix, even if a browser supplies it.
    for(const t of stream.getAudioTracks())t.stop();
    if(!x.audioContext||x.audioContext.state!=='running')throw Error('Program audio engine did not start. Reopen Program output and retry.');
    x.bus=createDirectProgramBus(x.audioContext);x.bus.sync(programAudio?.());
    encodingStream=new MediaStream([video,x.bus.track]);
   }
   const mimeType=['video/webm;codecs=vp8,opus','video/webm;codecs=vp9,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
   if(!mimeType)throw Error('This browser cannot encode the WebM test format.');
   if(relayMode){const transport=await (['hosted-digest','hosted-flv','hosted-twitch-test','hosted-twitch-live'].includes(relayModeName)?openHostedTransport:openLoopbackTransport)({mode:relayModeName,key:testKey,isValid:()=>session===x&&!x.discard&&matching(video),onError:e=>finish(x,{discard:true,message:e.message})});testKey=null;if(session!==x||disposed){void transport.abort();stopTracks(stream);return}x.transport=transport}
   x.probe=createRecordingAudioProbe(encodingStream,{context:x.audioContext,closeContext:false});x.audioTimer=setInterval(()=>{x.bus?.sync(programAudio?.());if(x.bus?.interrupted())x.probe.interrupt();x.probe.sample();const a=x.probe.status();if(session===x&&state==='recording')status.textContent=(live?'Sending clean Program to Twitch relay · ':relayMode?'Recording relay A/V test · ':'Recording local A/V test · ')+(a.signal==='signal detected'?'audio signal detected':a.signal==='no signal detected'?'no audio signal detected — check mixer':'checking audio signal')+(live?' · max 15 minutes · Escape or Control Room stops.':' · max 60 seconds · Escape or Control Room stops.')},200);
   const rec=new MediaRecorder(encodingStream,{mimeType,videoBitsPerSecond:3500000,audioBitsPerSecond:128000});x.recorder=rec;x.settings=video.getSettings();x.started=performance.now();
   rec.ondataavailable=e=>{if(session!==x||x.discard||!e.data?.size)return;x.size+=e.data.size;if(x.size>(live?LIVE_BYTES:MAX_BYTES)){finish(x,{discard:true,message:'Program transfer size limit reached.'});return}if(!matching(video)){finish(x,{discard:true,message:'Capture source changed. Recording discarded for privacy.'});return}if(!live)x.chunks.push(e.data);if(x.transport){try{x.transport.push(e.data)}catch(e){finish(x,{discard:true,message:e.message})}}};
   rec.onstop=()=>settle(x);rec.onerror=()=>finish(x,{discard:true,message:'Browser encoder failed.'});
   const identityChanged=()=>{if(session===x&&!matching(video))finish(x,{discard:true,message:'Capture source changed. Recording discarded for privacy.'})};
   video.addEventListener('capturehandlechange',identityChanged);video.addEventListener('ended',()=>finish(x),{once:true});
   for(const track of encodingStream.getAudioTracks())track.addEventListener('ended',()=>{x.probe?.interrupt();finish(x,{message:'Tab audio ended.'})},{once:true});
   x.identityTimer=setInterval(identityChanged,500);
   rec.start(500);if(!relayMode){try{markers.begin(crypto.randomUUID())}catch{markers.cancel()}syncMarkers()}x.timer=setTimeout(()=>finish(x,{message:live?'15-minute relay pilot limit reached.':''}),live?LIVE_MS:MAX_MS);
   report('recording',live?'Sending clean Program to Twitch relay · public broadcast may be live · Escape or Control Room stops.':(relayMode?(relayModeName==='twitch-test'?'Twitch bandwidth test · ':relayModeName==='hosted-twitch-test'?'Hosted Twitch bandwidth test · ':relayModeName==='hosted-flv'?'Hosted encoding test · ':relayModeName==='hosted-digest'?'Hosted transfer test · ':'Local relay A/V test · '):'Recording local A/V test · ')+'max 60 seconds · Escape or Control Room stops.');
  }catch(e){if(session===x)finish(x,{discard:true,message:e?.name==='NotAllowedError'?'Tab sharing canceled or denied. Nothing recorded.':String(e?.message||'Program capture failed.').slice(0,200)})}
 }
 record.onclick=()=>void start();relayButton.onclick=()=>void start(true);void probeHostedRelay().then(available=>available||probeLoopback()).then(available=>{if(!disposed){relayButton.hidden=!available;relayModeName=available?.mode||'digest';if(['hosted-digest','hosted-flv','hosted-twitch-test','hosted-twitch-live'].includes(relayModeName)){relayKey.hidden=false;relayKey.placeholder='One-time relay invitation';relayKey.setAttribute('aria-label','One-time relay invitation');relayButton.textContent=relayModeName==='hosted-twitch-live'?'Stream Program to Twitch':relayModeName==='hosted-twitch-test'?'Private hosted Twitch bandwidth test':relayModeName==='hosted-flv'?'Private hosted encoding test':'Private hosted transfer test';relayButton.title=relayModeName==='hosted-twitch-live'?'Potentially public Twitch output via the authorized relay. One invitation, up to 15 minutes or 512 MiB; chat is separate.':relayModeName==='hosted-twitch-test'?'Forward program media to the operator-configured Twitch channel in bandwidth-test mode only. Check Twitch Inspector.':relayModeName==='hosted-flv'?'Convert program media to temporary FLV and delete after verification; no Twitch forwarding.':'Send program media to the invite-only digest receiver; no Twitch forwarding.'}else if(relayModeName==='twitch-test'){relayKey.hidden=false;relayButton.textContent='Start Twitch bandwidth test';relayButton.title='Send verified program-tab media to Twitch test ingest only; check inspector.twitch.tv.'}else if(available?.mode==='flv'){relayButton.textContent='Local FLV test';relayButton.title='Convert verified program media to a local H.264/AAC FLV file. No Twitch transmission. Find the verified path in the relay terminal.'}}});
 window.kdBrowserRecordingInfo=()=>({active:!!session,state,status:status.textContent,bytes,audio:session?.probe?.status()||lastAudio,audioRoute:session?.bus?'direct-program':session?.transport?'tab-audio-relay':lastAudioRoute,relay:session?.transport?.stats()||lastRelay,metrics:session?.started?recordingMetrics(session.size,performance.now()-session.started,session.settings,session.recorder.mimeType):lastMetrics});
 window.kdStopBrowserRecording=()=>{if(session)finish(session,{discard:state==='requesting',message:state==='requesting'?'Tab selection canceled.':''})};
 const escape=e=>{if(e.key==='Escape'&&session){e.preventDefault();window.kdStopBrowserRecording()}};
 document.addEventListener('keydown',escape);
 report(supported?'idle':'unsupported',supported?'Private local A/V test · no upload':'Verified tab recording needs a compatible Chromium browser.');
 const sceneChanged=()=>session?.bus?.sync(programAudio?.());stage.addEventListener('kd-starting-media',sceneChanged);
 return{sceneChanged,dispose(){if(disposed)return;disposed=true;markers.cancel();syncMarkers();stage.removeEventListener('kd-starting-media',sceneChanged);document.removeEventListener('keydown',escape);if(session){const x=session;x.discard=true;void x.transport?.abort();clearTimeout(x.timer);clearInterval(x.identityTimer);clearInterval(x.audioTimer);x.probe?.close();x.bus?.close();try{if(x.audioContext?.state!=='closed')void x.audioContext?.close().catch(()=>{})}catch{}try{if(x.recorder?.state!=='inactive')x.recorder?.stop()}catch{}stopTracks(x.stream);session=null}relayKey.value='';revoke();restore();delete window.kdBrowserRecordingInfo;delete window.kdStopBrowserRecording}};
}

// Rendering an operator status is not an encoder lifecycle action. Keep all
// presentation strings in one pure function, including simultaneous warnings.
export function formatNativeOutputStatus(s,{mode='record',audioDrops=0,audioUnavailable=false,processingLost=false,silent=false,sourceClockRecovering=false,encoderFallback=false}={}){
 const num=(value,fallback='—')=>Number.isFinite(value)?value:fallback;
 const bits=[mode==='record'?'Recording':s?.encodedFrames>0?'Twitch encoding':'Twitch connecting',num(s?.preset?.width)+'×'+num(s?.preset?.height),num(s?.frames)+' captured / '+num(s?.encodedFrames)+' encoded',num(s?.elapsed)+'s',num(s?.encoderFPS)+' fps','drops '+num(s?.dropped,0),'audio gaps '+num(audioDrops,0)];
 if(Number.isFinite(s?.captureMissed))bits.push('capture pacing misses '+s.captureMissed);
 if(Number.isFinite(s?.audioReceived))bits.push('PCM '+s.audioReceived+' frames / missing '+num(s.audioMissing)+' samples');
 if(audioUnavailable)bits.push('audio unavailable; recording video');
 else if(processingLost)bits.push('WARNING: AUDIO PROCESSING LOST');
 else if(s?.audioAgeMs===null||s?.audioAgeMs>1000)bits.push('WARNING: AUDIO DELIVERY LOST');
 else if(silent)bits.push('audio currently silent');
 if(sourceClockRecovering)bits.push('WARNING: SOURCE CLOCK RECOVERING — test audio continuity');
 if(encoderFallback)bits.push('CPU fallback');
 return bits.join(' · ');
}

function mountRecording({stage,controls,tracks}){
 if(!window.kdStudio)return;
 const el=(tag,id,text)=>{const e=document.createElement(tag);e.id=id;if(text)e.textContent=text;return e},status=el('span','studio-output-status','Studio output · ready'),record=el('button','studio-record','Record'),stream=el('button','studio-stream','Twitch'),stop=el('button','studio-stop','Stop output');
 status.setAttribute('role','status');for(const b of [record,stream,stop])b.type='button';stop.disabled=true;
 const selector=(id,choices)=>{const select=el('select',id);for(const [v,t] of choices)select.add(new Option(t,v));return select};
 const preset=selector('studio-preset',[['720p30','720p30'],['1080p30','1080p30'],['1080p60','1080p60 (experimental)']]),format=selector('studio-format',[['mkv','MKV (recovery-safe)'],['mp4','MP4']]),codec=selector('studio-codec',[['libx264','CPU H.264'],['h264_nvenc','NVIDIA NVENC'],['h264_qsv','Intel Quick Sync'],['h264_amf','AMD AMF']]);
 let outputPrefs={};try{outputPrefs=JSON.parse(localStorage.getItem('kd-studio-output-v1')||'{}')}catch{};for(const select of [preset,format,codec]){const v=outputPrefs[select.id];if([...select.options].some(o=>o.value===v))select.value=v;select.addEventListener('change',()=>{try{localStorage.setItem('kd-studio-output-v1',JSON.stringify(Object.fromEntries([preset,format,codec].map(s=>[s.id,s.value]))))}catch{}})}
 preset.setAttribute('aria-label','Output resolution and FPS');format.setAttribute('aria-label','Recording format');codec.setAttribute('aria-label','Video encoder');
 const config=el('div','studio-stream-config');config.className='studio-stream-config';config.hidden=true;
 const key=el('input','studio-key');key.type='password';key.placeholder='Twitch stream key';key.autocomplete='off';key.setAttribute('aria-label','Twitch stream key');
 const test=el('input','studio-test');test.type='checkbox';test.checked=true;const testLabel=document.createElement('label');testLabel.append(test,' Bandwidth test (not public)');
 const go=el('button','studio-go','Start Twitch output'),cancel=el('button','studio-cancel','Cancel');go.type=cancel.type='button';config.append(key,testLabel,go,cancel);const cueToggle=el('input','studio-cues');cueToggle.type='checkbox';try{cueToggle.checked=localStorage.getItem('kd-cues-enabled')==='yes'}catch{};cueToggle.onchange=()=>{cancelCues();try{localStorage.setItem('kd-cues-enabled',cueToggle.checked?'yes':'no')}catch{}};const cueStyle=selector('studio-cue-style',[['synth','Synthesized'],['kenney','Acquired cues']]);cueStyle.setAttribute('aria-label','Native Program event sound style');cueStyle.title='Acquired cues enter the encoder only when Event sounds is enabled. Selection is not persisted.';cueStyle.onchange=()=>cancelCues();const cueStatus=el('span','studio-cue-status','');cueStatus.setAttribute('role','status');const cueLabel=document.createElement('label');cueLabel.append(cueToggle,' Event sounds');const recover=el('button','studio-recover','Recover recording');recover.type='button';recover.onclick=async()=>{recover.disabled=record.disabled=stream.disabled=true;try{const r=await window.kdStudio.recover();status.textContent=r.canceled?'Recovery canceled':'Recovered '+(r.bytes/1048576).toFixed(1)+' MiB · '+r.path}catch(e){status.textContent='Recovery failed: '+e.message}finally{recover.disabled=record.disabled=stream.disabled=false}};controls.append(status,preset,format,codec,cueLabel,cueStyle,cueStatus,record,stream,stop,recover,config);
 const markers=createRecordingMarkers(),syncMarkers=markerControls(controls,markers,'kd-studio',stage);let running=false,starting=false,stopping=false,encoderFallback=false,ctx=null,source=null,processor=null,aux=null,timer=0,lastScene='',lastInputs=[],mixStats={},audioDrops=0,lastOutputMetrics=null,nativeOutputMode=null,mixNodes=[],peak=0,pcmBatches=0,lastPCM=0,nativeStatus=null,nativeSessionId=null,pcmGeneration=0,statusEpoch=0,statusPollBusy=false,statusReadUnavailable=false;const meter=el('meter','studio-audio-meter');meter.min=0;meter.max=1;meter.value=0;meter.setAttribute('aria-label','Native broadcast audio peak');const audioLabel=el('span','studio-audio-status','Audio signal not tested');controls.append(meter,audioLabel);const allowSilent=el('input','studio-allow-silent');allowSilent.type='checkbox';const silentLabel=document.createElement('label');silentLabel.append(allowSilent,' Allow silent output');controls.append(silentLabel);const voices=new Set();let cueObserver=null,startingNode=null,startingVideo=null;
 const inputCheck=el('div','studio-input-preflight');inputCheck.className='studio-input-preflight';
 const routeLabel=el('strong','studio-input-route');
 const inputRows=Object.fromEntries(['game','mic'].map(key=>{
  const row=el('label','studio-input-'+key),meter=el('meter','studio-input-'+key+'-level'),label=el('span','studio-input-'+key+'-status');
  meter.min=0;meter.max=1;meter.value=0;row.append(key==='game'?'Game / Windows ':'Microphone ',meter,label);inputCheck.append(row);return [key,{meter,label}];
 }));
 const inputWarning=el('small','studio-audio-input-warning');inputWarning.className='studio-audio-input-warning';inputWarning.setAttribute('role','status');inputCheck.prepend(routeLabel);inputCheck.append(inputWarning);controls.append(inputCheck);
 let observedInput=normalizeProgramPreflight();
 function inputPreflight(value){
  observedInput=normalizeProgramPreflight(value);
  const holding=holdingScenes.includes(stage.dataset.scene),route=observedInput.route;
  routeLabel.textContent=holding?'Holding scene suppresses game and mic':route==='windows'?'Windows playback (all apps)':route==='capture'?'Selected capture audio':'No game audio source';
  const warnings=programStartWarnings(observedInput,{holding,gameConnected:!!tracks.game});inputWarning.textContent=warnings.join(' ');inputWarning.hidden=!warnings.length;
  for(const key of ['game','mic']){
   const {state,level}=observedInput[key],row=inputRows[key];
   row.meter.value=holding?0:level;
   row.label.textContent=holding?'Suppressed':({missing:'Not connected',muted:'Muted or excluded',quiet:'No audible signal',signal:'Signal'})[state];
  }
 }
 inputPreflight(null);
 let nativeClock=null,maxWorkletQueueMs=0;
 const pcmQueue=createNativePcmQueue({send:p=>window.kdStudio.audio(p.buffer,p.offset,p.sessionId),clear:()=>window.kdStudio.clearAudio(nativeSessionId),limit:24,onDrop:n=>{audioDrops+=n}});
 const acquiredCues=createProgramCuePlayer({allowed:(detail,context,destination)=>running&&!stopping&&cueToggle.checked&&cueStyle.value==='kenney'&&ctx===context&&aux===destination&&!holdingScenes.includes(stage.dataset.scene)&&detail.popup.parentElement===stage.parentElement,report:t=>{cueStatus.textContent=t}});
 function gainInputs(){return (tracks.nativeAudio||[]).filter(p=>p.track.readyState==='live').map((p,i)=>({...p,role:p.role||(i===0?'mic':'game')}))}
 function audioPolicy(){return holdingScenes.includes(stage.dataset.scene)?stage.dataset.scene:'live'}
 function disconnectInputs(){
  try{source?.disconnect()}catch{}source=null;
  for(const n of mixNodes){try{n.source.disconnect()}catch{}try{n.gain.disconnect()}catch{}}
  mixNodes=[];
 }
 function updateAudio(inputs=gainInputs()){
  if(!ctx||!processor)return;
  disconnectInputs();peak=0;pcmBatches=0;processor.port.postMessage({clear:++pcmGeneration});
  try{
   const scene=audioPolicy(),video=stage.querySelector('video[data-starting-media]:not([hidden])');
   if(scene!=='live'){
    if(['starting','intermission'].includes(scene)&&stage.dataset.startingMedia==='true'&&video){
     if(startingVideo!==video){startingNode?.disconnect();startingVideo=video;startingNode=ctx.createMediaElementSource(video);video.currentTime=0}
     source=startingNode;video.muted=false;source.connect(aux);void video.play().catch(()=>{});
    }
    return;
   }
   for(const input of inputs){
    const src=ctx.createMediaStreamSource(new MediaStream([input.track])),gain=ctx.createGain();
    gain.gain.value=input.gain;gain.connect(processor,0,input.role==='game'?1:0);src.connect(gain);
    mixNodes.push({source:src,gain,track:input.track});
   }
  }catch(e){disconnectInputs();audioLabel.textContent='Audio routing failed: '+e.message}
 }
 function sceneChanged(){
  if(!ctx||!processor||stopping)return;
  const inputs=gainInputs(),scene=audioPolicy(),previous=lastInputs;
  const rebuild=scene!==lastScene||scene==='live'&&(inputs.length!==previous.length||inputs.some((p,i)=>p.track!==previous[i].track||p.role!==previous[i].role||previous[i].gain>0&&p.gain===0));
  lastScene=scene;lastInputs=inputs;
  if(rebuild){pcmQueue.reset(running);if(scene!=='live')cancelCues();updateAudio(inputs);return;}
  if(scene!=='live')return;
  for(const [i,p] of inputs.entries()){
   if(p.gain===previous[i]?.gain)continue;
   const param=mixNodes.find(n=>n.track===p.track)?.gain.gain;
   if(param){const t=ctx.currentTime;param.cancelAndHoldAtTime(t);param.linearRampToValueAtTime(p.gain,t+.015);}
  }
 }
 stage.addEventListener('kd-starting-media',()=>{if((running||starting)&&!stopping&&audioPolicy()!=='live'&&processor){pcmQueue.reset(running);updateAudio()}});

 function cancelCues(){acquiredCues.stop();cueStatus.textContent='';cueObserver?.disconnect();cueObserver=null;for(const o of voices)try{o.stop()}catch{}voices.clear()}
 function cleanup(){statusEpoch++;statusPollBusy=false;statusReadUnavailable=false;nativeSessionId=null;nativeClock=null;pcmQueue.reset();clearInterval(timer);cancelCues();disconnectInputs();try{aux?.disconnect();processor?.disconnect();processor?.port.close()}catch{}nativeStatus=null;meter.value=0;audioLabel.textContent='Audio signal not tested';if(ctx)void ctx.close().catch(()=>{});if(startingVideo){startingVideo.muted=true;startingNode=null;startingVideo=null;refreshStartingMedia(stage,true)}ctx=source=processor=aux=null;document.body.classList.remove('studio-recording');record.disabled=stream.disabled=recover.disabled=false;preset.disabled=format.disabled=codec.disabled=false;stop.disabled=true;allowSilent.disabled=false;allowSilent.checked=false;running=starting=stopping=false}
 async function finish(initialFailure=null){if(!running||stopping)return;programTrace('stop','started');const lease=nativeSessionId;stopping=true;pcmQueue.reset();cancelCues();clearInterval(timer);status.textContent='Finalizing output…';try{if(markers.active){try{markers.finish()}catch{markers.cancel()}}syncMarkers();try{const last=await window.kdStudio.status(lease);if(last)lastOutputMetrics={...last,mode:nativeOutputMode,rendererAudioDrops:audioDrops,maxWorkletQueueMs,...nativeClock?.stats(),...mixStats}}catch{}const r=await window.kdStudio.finish(lease);programTrace('finish',r?.ok===false?'failed':'ok');if(r?.mode!=='record')markers.cancel();else{try{markers.associateMedia(r.path.split(/[\\/]/).pop(),r.bytes,{tailOmittedMs:r.tailOmittedMs})}catch{markers.cancel()}}syncMarkers();if(Number.isSafeInteger(r?.tailOmittedMs)&&r.tailOmittedMs>0)lastOutputMetrics={...lastOutputMetrics,recordingTailOmittedMs:r.tailOmittedMs};status.textContent=r?.mode==='record'?'Saved '+(r.bytes/1048576).toFixed(1)+' MiB · '+r.path+(r.tailOmittedMs>0?' · '+(r.tailOmittedMs/1000).toFixed(1)+'s uncaptured tail omitted':''):'Encoder stopped.'}catch(e){programTrace('finish','failed');markers.cancel();syncMarkers();status.textContent='Output stopped: '+(initialFailure||lastOutputMetrics?.error||e.message)}finally{cleanup()}}
 document.addEventListener('kd-motion-play',event=>{if(!running||stopping||!cueToggle.checked||!ctx||!processor||holdingScenes.includes(stage.dataset.scene)||event.target!==stage.parentElement)return;const d=event.detail;if(!d?.popup?.isConnected||d.popup.parentElement!==stage.parentElement)return;cancelCues();if(cueStyle.value==='kenney'){cueObserver=new MutationObserver(()=>{if(!d.popup.isConnected)cancelCues()});cueObserver.observe(d.popup.parentElement,{childList:true});void acquiredCues.play(d,ctx,aux);return}const notes=({caught:[523,659,784],shiny:[659,880,1047],evolved:[392,523,784],fainted:[330,262,196],recovered:[440,587,659],'level-up':[523,659,880],deposited:[523,392,262],withdrawn:[262,392,523],swapped:[440,587,440],escaped:[392,294],badge:[523,659,784,1047],memorial:[262,330]})[d.kind]||[440,554];const offset=d.kind==='caught'?d.duration*.5625/1000:.08,begin=ctx.currentTime+Math.max(.03,offset-(performance.now()-d.started)/1000);for(const [i,hz] of notes.entries()){const o=ctx.createOscillator(),gain=ctx.createGain(),t=begin+i*.115;o.type='sine';o.frequency.value=hz;gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.055,t+.018);gain.gain.exponentialRampToValueAtTime(.0001,t+.21);o.connect(gain);gain.connect(aux);voices.add(o);o.onended=()=>{voices.delete(o);o.disconnect();gain.disconnect()};o.start(t);o.stop(t+.23)}cueObserver=new MutationObserver(()=>{if(!d.popup.isConnected)cancelCues()});cueObserver.observe(d.popup.parentElement,{childList:true})});
 window.kdStartStudioRecording=()=>void start('record');window.kdStopStudioOutput=()=>void finish();window.kdStudioOutputInfo=()=>({active:starting||running,status:status.textContent,metrics:nativeStatus?{...nativeStatus,mode:nativeOutputMode,rendererAudioDrops:audioDrops,statusReadUnavailable,maxWorkletQueueMs,...nativeClock?.stats(),...mixStats}:null,lastMetrics:lastOutputMetrics,audioStatus:audioLabel.textContent});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&running){e.preventDefault();void finish()}});
 async function start(mode){const phase=mode==='record'?'record':'stream';if(starting||running){programTrace(phase,'blocked');return;}let nativeAttempted=false,initiallyQuiet=false,audioUnavailable=false;programTrace(phase,'started');markers.cancel();syncMarkers();starting=true;record.disabled=stream.disabled=recover.disabled=preset.disabled=format.disabled=codec.disabled=true;status.textContent='Preparing native encoder…';audioDrops=0;mixStats={};lastOutputMetrics=null;
  try{const secret=key.value;key.value='';peak=0;pcmBatches=0;lastPCM=0;maxWorkletQueueMs=0;pcmQueue.reset();allowSilent.disabled=true;
   // Build and validate the audio graph before creating an encoder or transmitting.
   try{ctx=new AudioContext({sampleRate:48000});if(ctx.sampleRate!==48000)throw Error('48 kHz audio unavailable');
   const resume=ctx.resume();await Promise.race([Promise.all([resume,ctx.audioWorklet.addModule(new URL('./native-pcm-worklet.mjs',import.meta.url))]),new Promise((_,reject)=>setTimeout(()=>reject(Error('Audio engine did not start; click Record or Twitch in Program output.')),3000))]);
   processor=new AudioWorkletNode(ctx,'kappadex-pcm',{numberOfInputs:3,numberOfOutputs:1,outputChannelCount:[2],channelCount:2,channelCountMode:'explicit'});aux=ctx.createGain();aux.connect(processor,0,2);processor.connect(ctx.destination);
   // The hot path only reads samples and counters. Updating the meter is
   // paced separately; frame capture and DOM work must not create PCM churn.
   processor.port.onmessage=e=>{
    const {buffer,startFrame,peak:p,generation,micPeak,gamePeak,limitedFrames}=e.data||{};
    if(generation!==pcmGeneration||!(buffer instanceof ArrayBuffer)||!Number.isSafeInteger(startFrame)||startFrame<0)return;
    mixStats={mixMicPeakPercent:(micPeak||0)*100,mixGamePeakPercent:(gamePeak||0)*100,mixOutPeakPercent:(p||0)*100,mixLimitedFrames:limitedFrames||0};
    pcmBatches++;lastPCM=performance.now();peak=Math.max(peak,p||0);
    if(!running||stopping||!nativeClock)return;
    const n=buffer.byteLength/4,queueMs=Math.max(0,(ctx.currentTime-(startFrame+n)/48000)*1000);
    maxWorkletQueueMs=Math.max(maxWorkletQueueMs,Math.round(queueMs));
    const placed=nativeClock.map(buffer,startFrame,performance.timeOrigin+performance.now()-queueMs);
    if(placed&&nativeSessionId)pcmQueue.push({...placed,sessionId:nativeSessionId});
   };
   lastInputs=gainInputs();lastScene=audioPolicy();updateAudio(lastInputs);status.textContent='Checking broadcast audio — speak or play game audio';await new Promise(r=>setTimeout(r,1200));
   if(ctx.state!=='running'||pcmBatches<3)throw Error('Audio processing did not start. Reopen Program output and retry.');
   }catch(error){
    if(mode!=='record')throw error;
    audioUnavailable=true;try{processor?.disconnect();processor?.port.close();if(ctx)void ctx.close().catch(()=>{});}catch{}
    processor=ctx=null;programTrace('audio-ready','failed');
   }
   initiallyQuiet=audioUnavailable||peak<.001;
   if(mode!=='record'&&initiallyQuiet&&!allowSilent.checked)throw Error('No audible mic/game signal detected. Check input gains or explicitly select Allow silent output.');
   const audioNotice=audioUnavailable?' · audio unavailable':initiallyQuiet?' · no audio detected':'';
   if(!audioUnavailable)programTrace('audio-ready',initiallyQuiet?'waiting':'ok');
   status.textContent=mode==='record'?'Choose where to save the recording'+audioNotice:'Preparing Twitch encoder…';
   config.hidden=true;document.body.classList.add('studio-recording');await new Promise(r=>{let done=false;const finish=()=>{if(!done){done=true;r()}};setTimeout(finish,150);requestAnimationFrame(()=>requestAnimationFrame(finish))});
   nativeAttempted=true;const result=await window.kdStudio.start({mode,format:format.value,preset:preset.value,codec:codec.value,...(mode==='twitch'?{key:secret,test:test.checked}:{})});if(result.canceled){programTrace(phase,'cancelled');cleanup();status.textContent='Output canceled';return}
   if(typeof result.sessionId!=='string'||!result.sessionId)throw Error('Missing native output session identity');nativeSessionId=result.sessionId;
   programTrace('encoder','ok');programTrace(phase,'ok');sceneChanged();
   nativeClock=ctx?createNativePcmClock({epochMs:Number.isFinite(result.clockEpochMs)?result.clockEpochMs:performance.timeOrigin+performance.now()}):null;running=true;starting=false;nativeOutputMode=mode;if(mode==='record'){try{markers.begin(crypto.randomUUID())}catch{markers.cancel()}syncMarkers()}stop.disabled=false;encoderFallback=result.fallback===true;status.textContent=(mode==='twitch'?'Twitch connecting · awaiting encoder progress · ':'Preparing recording · ')+result.preset.width+' × '+result.preset.height+(encoderFallback?' · GPU unavailable, using CPU':'');
   const pollEpoch=++statusEpoch,pollLease=nativeSessionId;statusPollBusy=false;
   timer=setInterval(async()=>{
    if(stopping||!running||statusPollBusy||pollEpoch!==statusEpoch)return;
    statusPollBusy=true;
    try{
     // Native health controls lifecycle. A presentation exception must never
     // masquerade as an encoder exit or send an early stop command.
     let s;try{s=await window.kdStudio.status(pollLease)}catch{
      if(pollEpoch===statusEpoch&&running&&!stopping){statusReadUnavailable=true;programTrace('encoder','waiting');status.textContent='Native status temporarily unavailable · output not stopped; retrying';}
      return;
     }
     if(pollEpoch!==statusEpoch||stopping||!running)return;
     statusReadUnavailable=false;nativeStatus=s;
     if(s)lastOutputMetrics={...s,mode:nativeOutputMode,rendererAudioDrops:audioDrops,maxWorkletQueueMs,...nativeClock?.stats(),...mixStats};
     if(!s||s.failed){programTrace('encoder','failed');void finish(s?.error||'Encoder unavailable');return;}
     try{
      sceneChanged();
      const level=mixStats.mixOutPeakPercent/100||0;meter.value=Math.min(1,level);
      audioLabel.textContent=(level>.001?'Audio signal':'No audible signal')+' · '+(20*Math.log10(Math.max(.00001,level))).toFixed(1)+' dBFS';
      status.textContent=formatNativeOutputStatus(s,{mode,audioDrops,audioUnavailable,processingLost:performance.now()-lastPCM>1000,silent:meter.value<.001&&!holdingScenes.includes(stage.dataset.scene),sourceClockRecovering:!!nativeClock?.stats().sourceClockReanchors,encoderFallback});
     }catch{status.textContent=(mode==='record'?'Recording':s?.encodedFrames>0?'Twitch encoding':'Twitch connecting')+' · Output active; operator status display unavailable';}
    }finally{if(pollEpoch===statusEpoch)statusPollBusy=false}
   },500);
  }catch(e){programTrace(phase,'failed');if(nativeAttempted&&nativeSessionId)try{await window.kdStudio.finish(nativeSessionId)}catch{}cleanup();status.textContent='Could not start: '+e.message}}
 record.onclick=()=>void start('record');stream.onclick=()=>{config.hidden=!config.hidden;if(!config.hidden)key.focus()};cancel.onclick=()=>{key.value='';config.hidden=true};go.onclick=()=>{
  const warnings=programStartWarnings(observedInput,{holding:holdingScenes.includes(stage.dataset.scene),gameConnected:!!tracks.game});
  if(!test.checked&&warnings.length&&!window.confirm(warnings.join('\n\n')+'\n\nStart public Twitch output anyway?'))return;
  void start('twitch');
 };stop.onclick=()=>void finish();window.addEventListener('pagehide',()=>void finish(),{once:true});return{sceneChanged,inputPreflight};
}
