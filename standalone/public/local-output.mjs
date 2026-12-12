// Dedicated program output opt-in. Ordinary OBS overlay never receives media.
import {holdingScenes} from './model.mjs';
import {trackHealth,recordingMetrics} from './diagnostics.mjs';
import {probeLoopback,openLoopbackTransport,probeHostedRelay,openHostedTransport} from './broadcast-transport.mjs';
import {refreshStartingMedia} from './effects.mjs';
export function mountLocalOutput({desktop,stage}){
 const hash=location.hash.match(/^#local-media=([0-9a-f-]{36})$/i);if(!hash||!window.opener)return{attach(){},native:false};
 const token=hash[1],owner=window.opener,tracks={camera:null,game:null,audio:null};let audioEnabled=false,audioTrack=null,audioAttempt=0;window.kdLocalOutputInstance=crypto.randomUUID();
 const controls=document.createElement('div');controls.className='local-output-controls';const button=document.createElement('button');button.type='button';button.textContent='Enable output audio';const label=document.createElement('span');label.textContent='Local media output · audio off';const clean=document.createElement('button');clean.type='button';clean.id='kd-output-clean';clean.textContent='Clean output';clean.title='Hide operator controls; press H or use the Control Room to restore them';clean.setAttribute('aria-keyshortcuts','H');clean.onclick=()=>window.kdSetOutputView?.('clean');controls.append(label,button,clean);document.body.append(controls);
 const audio=document.createElement('audio');audio.autoplay=false;audio.muted=true;document.body.append(audio);
 function setAudio(){
  const holding=holdingScenes.includes(stage.dataset.scene);
  if(audioTrack!==tracks.audio){audioAttempt++;audioTrack=tracks.audio;audio.srcObject=audioTrack?new MediaStream([audioTrack]):null}
  // Scene policy temporarily suppresses playback; it must not revoke the user's authorization.
  if(!audioTrack)audioEnabled=false;
  const effective=!!audioTrack&&audioEnabled&&!holding;
  if(!effective){audioAttempt++;audio.pause()}
  button.disabled=holding||!audioTrack;button.textContent=audioEnabled?'Mute output audio':'Enable output audio';audio.muted=!effective;
  label.textContent=holding?(['starting','intermission'].includes(stage.dataset.scene)&&stage.dataset.startingMedia==='true'?'Holding scene · game/mic suppressed; scene music separate':'Holding screen · audio suppressed'):effective?'Local media output · audio enabled':audioTrack?'Local media output · audio off':'Local media output · no audio shared';
  if(effective&&audio.paused){const attempt=++audioAttempt;void audio.play().catch(()=>{if(attempt!==audioAttempt||holdingScenes.includes(stage.dataset.scene)||!audioEnabled)return;audioEnabled=false;audio.muted=true;button.textContent='Enable output audio';label.textContent='Audio blocked; click to enable'})}
 }
 button.onclick=()=>{if(button.disabled)return;audioEnabled=!audioEnabled;button.textContent=audioEnabled?'Mute output audio':'Enable output audio';label.textContent=audioEnabled?'Local media output · audio enabled':'Local media output · audio off';setAudio()};
 function attach(){for(const key of ['camera','game']){const region=stage.querySelector('[data-part='+key+']');if(!region)continue;const prior=region.querySelector('video[data-output-media]');const track=tracks[key];if(prior&&track?.readyState==='live'&&prior.srcObject?.getVideoTracks()[0]===track){region.dataset.localOutputMedia='active';continue}if(prior){prior.srcObject=null;prior.remove()}if(!track||track.readyState!=='live'){delete region.dataset.localOutputMedia;continue}const el=document.createElement('video');el.dataset.outputMedia=key;el.className='local-output-video';el.autoplay=true;el.muted=true;el.playsInline=true;el.srcObject=new MediaStream([track]);region.dataset.localOutputMedia='active';region.prepend(el);void el.play().catch(()=>{if(el.isConnected&&el.parentElement===region)delete region.dataset.localOutputMedia})}}
 window.kdReceiveLocalMedia=(id,value)=>{if(id!==token||window.opener!==owner)return false;document.documentElement.dataset.cameraFit=value?.cameraFit==='cover'?'cover':'contain';for(const key of ['camera','game','audio']){const track=value?.[key];tracks[key]=track?.kind===(key==='audio'?'audio':'video')&&track.readyState==='live'?track:null}attach();setAudio();if(!value){audioEnabled=false;audio.muted=true;button.textContent='Enable output audio';label.textContent='Media disconnected · audio off'}return true};
 window.kdLocalMediaHealth=()=>{const holding=holdingScenes.includes(stage.dataset.scene);return{receiver:window.kdLocalOutputInstance?.slice(0,8)||'',camera:trackHealth(tracks.camera,stage.querySelector('[data-output-media=camera]'),!!stage.querySelector('[data-part=camera]')),game:trackHealth(tracks.game,stage.querySelector('[data-output-media=game]'),!!stage.querySelector('[data-part=game]')),audio:holding?'suppressed by scene':!audioTrack||audioTrack.readyState!=='live'?'not shared':!audioEnabled?'not authorized':audio.muted||audio.paused?'muted or paused':'playing'}};
 const recording=mountRecording({stage,controls,tracks}),browserRecording=!desktop&&!window.kdStudio?mountBrowserRecording({stage,controls,owner}):null;setAudio();const monitor=setInterval(()=>{if(owner.closed){browserRecording?.dispose();for(const k of Object.keys(tracks))tracks[k]=null;attach();setAudio();clearInterval(monitor)}},500);
 window.addEventListener('pagehide',()=>{browserRecording?.dispose();clearInterval(monitor);delete window.kdReceiveLocalMedia;delete window.kdLocalOutputInstance;delete window.kdLocalMediaHealth;audio.srcObject=null;for(const v of stage.querySelectorAll('video'))v.srcObject=null});return{native:!!window.kdStudio,attach(){attach();setAudio();recording?.sceneChanged()}};
}

// Browser program-stream proof: explicitly selected, identity-verified self-tab only.
// No relay, upload, Twitch credentials or persistent recording data.
function mountBrowserRecording({stage,controls,owner}){
 const devices=navigator.mediaDevices,MAX_BYTES=64*1024*1024,MAX_MS=60000;
 const record=document.createElement('button'),status=document.createElement('span'),download=document.createElement('a');
 record.type='button';record.id='kd-browser-record';record.textContent='Record 60s test';record.title='Record this clean program tab and its shared tab audio locally. Select this tab and share tab audio. Stop with Escape or the Control Room.';
 const relayButton=document.createElement('button');relayButton.type='button';relayButton.id='kd-browser-relay-test';relayButton.textContent='Local relay test';relayButton.title='Send verified program-tab WebM chunks to this localhost QA receiver only; no Twitch transmission.';relayButton.hidden=true;controls.append(relayButton);
 const relayKey=document.createElement('input');relayKey.type='password';relayKey.id='kd-twitch-test-key';relayKey.placeholder='Twitch stream key';relayKey.setAttribute('aria-label','Twitch bandwidth test stream key');relayKey.autocomplete='off';relayKey.maxLength=205;relayKey.hidden=true;controls.append(relayKey);let relayModeName='digest';
 status.id='kd-browser-record-status';status.setAttribute('role','status');download.id='kd-browser-record-download';download.textContent='Download test WebM';download.hidden=true;controls.append(record,status,download);
 const handle=window.kdLocalOutputInstance;let supported=false;
 try{if(typeof devices?.getDisplayMedia==='function'&&typeof devices.setCaptureHandleConfig==='function'&&typeof MediaRecorder==='function'){devices.setCaptureHandleConfig({handle,exposeOrigin:true,permittedOrigins:[location.origin]});supported=true}}catch{}
 let session=null,url='',saved=false,bytes=0,state='idle',priorView='monitor',disposed=false,lastMetrics=null,lastRelay=null;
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
  if(x.recorder&&x.recorder.state!=='inactive'){if(state!=='stopping')report('stopping','Finalizing local test…');try{x.recorder.stop();return}catch{x.discard=true}}
  settle(x);
 }
 async function settle(x){
  if(session!==x||x.settling)return;x.settling=true;
  clearTimeout(x.timer);clearInterval(x.identityTimer);
  if(x.transport){try{if(x.discard)await x.transport.abort();else{const receipt=await x.transport.finish();const blob=new Blob(x.chunks),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');if(receipt.sha256!==hash||receipt.bytes!==blob.size)throw Error('Loopback integrity verification failed.');lastRelay={...receipt,verified:true};if(receipt.encoding||receipt.mode==='hosted-digest'){relayButton.hidden=true;relayKey.hidden=true;relayKey.value=''}}}catch(e){x.discard=true;x.message=String(e?.message||'Loopback failed.').slice(0,200);void x.transport.abort()}}
  if(session!==x)return;stopTracks(x.stream);session=null;restore();
  if(disposed)return;
  if(x.discard||!x.chunks.length){report('error',x.message||'No recording saved.');return}
  lastMetrics=recordingMetrics(x.size,performance.now()-x.started,x.settings,x.recorder.mimeType);const blob=new Blob(x.chunks,{type:x.recorder.mimeType||'video/webm'});if(!blob.size||blob.size>MAX_BYTES){report('error','Recording exceeded the local test size limit.');return}
  revoke();url=URL.createObjectURL(blob);bytes=blob.size;download.href=url;download.download='KappaDex-program-test-'+new Date().toISOString().replace(/[:.]/g,'-')+'.webm';download.hidden=false;
  report('ready',(lastRelay?.encoding?.mode==='twitch-bandwidth-test'?'Twitch test encoder completed · check Inspector for ingest health · ':lastRelay?.encoding?'Local FLV verified · H.264/AAC · ':lastRelay?.mode==='hosted-digest'?'Hosted transfer verified · '+lastRelay.chunks+' chunks · ':lastRelay?'Local relay verified · '+lastRelay.chunks+' chunks · ':'Test ready · ')+(bytes/1048576).toFixed(2)+' MiB · download in program monitor.');
 }
 async function start(relayMode=false){
  if(!supported||disposed||session)return;
  if(!document.documentElement.dataset.revision){report('error','Wait for the published program to load.');return}
  if(url&&!saved&&!confirm('Replace the unsaved local test recording?'))return;
  let testKey=null;if(relayMode&&relayModeName==='twitch-test'){if(relayKey.value.length<13||!relayKey.value.startsWith('live_')||/[^A-Za-z0-9_]/.test(relayKey.value)){report('error','Enter your Twitch stream key in the password field.');return}if(!confirm('Send up to 60 seconds of this program video and audio to Twitch bandwidth-test ingest? Public viewing is disabled by the mandatory test flag. Check Twitch Inspector.'))return;testKey=relayKey.value;relayKey.value=''}else if(relayMode&&relayModeName==='hosted-digest'){if(!/^[a-f0-9]{64}$/.test(relayKey.value)){report('error','Enter a valid one-time relay invitation.');return}if(!confirm('Send up to 60 seconds of this verified program video and audio to the private hosted relay for byte-integrity testing? The relay does not forward to Twitch or retain media. The invitation is consumed on admission.'))return;testKey=relayKey.value;relayKey.value=''}revoke();lastMetrics=null;lastRelay=null;priorView=document.documentElement.dataset.outputView||'monitor';
  const x={stream:null,recorder:null,chunks:[],size:0,timer:0,identityTimer:0,discard:false,message:'',transport:null,settling:false};session=x;
  document.body.classList.add('kd-browser-recording');window.kdSetOutputView?.('clean');report('requesting','Choose THIS KappaDex program tab and enable tab audio. No other source is accepted.');
  try{
   const stream=await devices.getDisplayMedia({video:{displaySurface:'browser',frameRate:{ideal:30,max:30}},audio:true,preferCurrentTab:true,selfBrowserSurface:'include',surfaceSwitching:'exclude',monitorTypeSurfaces:'exclude'});
   if(disposed||session!==x){stopTracks(stream);return}
   x.stream=stream;const video=stream.getVideoTracks()[0];
   if(!video||!matching(video))throw Error('Selected source is not the verified KappaDex program tab. Nothing recorded.');
   if(!stream.getAudioTracks().some(t=>t.readyState==='live'))throw Error('Tab audio was not shared. Retry and enable tab audio.');
   const mimeType=['video/webm;codecs=vp8,opus','video/webm;codecs=vp9,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
   if(!mimeType)throw Error('This browser cannot encode the WebM test format.');
   if(relayMode){const transport=await (relayModeName==='hosted-digest'?openHostedTransport:openLoopbackTransport)({mode:relayModeName,key:testKey,isValid:()=>session===x&&!x.discard&&matching(video),onError:e=>finish(x,{discard:true,message:e.message})});testKey=null;if(session!==x||disposed){void transport.abort();stopTracks(stream);return}x.transport=transport}
   const rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:3500000,audioBitsPerSecond:128000});x.recorder=rec;x.settings=video.getSettings();x.started=performance.now();
   rec.ondataavailable=e=>{if(session!==x||x.discard||!e.data?.size)return;x.size+=e.data.size;if(x.size>MAX_BYTES){finish(x,{discard:true,message:'Local recording size limit reached.'});return}if(!matching(video)){finish(x,{discard:true,message:'Capture source changed. Recording discarded for privacy.'});return}x.chunks.push(e.data);if(x.transport){try{x.transport.push(e.data)}catch(e){finish(x,{discard:true,message:e.message})}}};
   rec.onstop=()=>settle(x);rec.onerror=()=>finish(x,{discard:true,message:'Browser encoder failed.'});
   const identityChanged=()=>{if(session===x&&!matching(video))finish(x,{discard:true,message:'Capture source changed. Recording discarded for privacy.'})};
   video.addEventListener('capturehandlechange',identityChanged);video.addEventListener('ended',()=>finish(x),{once:true});
   for(const track of stream.getAudioTracks())track.addEventListener('ended',()=>finish(x,{message:'Tab audio ended.'}),{once:true});
   x.identityTimer=setInterval(identityChanged,500);
   rec.start(500);x.timer=setTimeout(()=>finish(x),MAX_MS);
   report('recording',(relayMode?(relayModeName==='twitch-test'?'Twitch bandwidth test · ':relayModeName==='hosted-digest'?'Hosted transfer test · ':'Local relay A/V test · '):'Recording local A/V test · ')+'max 60 seconds · Escape or Control Room stops.');
  }catch(e){if(session===x)finish(x,{discard:true,message:e?.name==='NotAllowedError'?'Tab sharing canceled or denied. Nothing recorded.':String(e?.message||'Program capture failed.').slice(0,200)})}
 }
 record.onclick=()=>void start();relayButton.onclick=()=>void start(true);void probeLoopback().then(available=>available||probeHostedRelay()).then(available=>{if(!disposed){relayButton.hidden=!available;relayModeName=available?.mode||'digest';if(relayModeName==='hosted-digest'){relayKey.hidden=false;relayKey.placeholder='One-time relay invitation';relayKey.setAttribute('aria-label','One-time relay invitation');relayButton.textContent='Private hosted transfer test';relayButton.title='Send program media to the invite-only digest receiver; no Twitch forwarding.'}else if(relayModeName==='twitch-test'){relayKey.hidden=false;relayButton.textContent='Start Twitch bandwidth test';relayButton.title='Send verified program-tab media to Twitch test ingest only; check inspector.twitch.tv.'}else if(available?.mode==='flv'){relayButton.textContent='Local FLV test';relayButton.title='Convert verified program media to a local H.264/AAC FLV file. No Twitch transmission. Find the verified path in the relay terminal.'}}});
 window.kdBrowserRecordingInfo=()=>({active:!!session,state,status:status.textContent,bytes,relay:session?.transport?.stats()||lastRelay,metrics:session?.started?recordingMetrics(session.size,performance.now()-session.started,session.settings,session.recorder.mimeType):lastMetrics});
 window.kdStopBrowserRecording=()=>{if(session)finish(session,{discard:state==='requesting',message:state==='requesting'?'Tab selection canceled.':''})};
 const escape=e=>{if(e.key==='Escape'&&session){e.preventDefault();window.kdStopBrowserRecording()}};
 document.addEventListener('keydown',escape);
 report(supported?'idle':'unsupported',supported?'Private local A/V test · no upload':'Verified tab recording needs a compatible Chromium browser.');
 return{dispose(){if(disposed)return;disposed=true;document.removeEventListener('keydown',escape);if(session){const x=session;x.discard=true;void x.transport?.abort();clearTimeout(x.timer);clearInterval(x.identityTimer);try{if(x.recorder?.state!=='inactive')x.recorder?.stop()}catch{}stopTracks(x.stream);session=null}relayKey.value='';revoke();restore();delete window.kdBrowserRecordingInfo;delete window.kdStopBrowserRecording}};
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
 const go=el('button','studio-go','Start Twitch output'),cancel=el('button','studio-cancel','Cancel');go.type=cancel.type='button';config.append(key,testLabel,go,cancel);const cueToggle=el('input','studio-cues');cueToggle.type='checkbox';try{cueToggle.checked=localStorage.getItem('kd-cues-enabled')==='yes'}catch{};cueToggle.onchange=()=>{try{localStorage.setItem('kd-cues-enabled',cueToggle.checked?'yes':'no')}catch{}};const cueLabel=document.createElement('label');cueLabel.append(cueToggle,' Event sounds');const recover=el('button','studio-recover','Recover recording');recover.type='button';recover.onclick=async()=>{recover.disabled=record.disabled=stream.disabled=true;try{const r=await window.kdStudio.recover();status.textContent=r.canceled?'Recovery canceled':'Recovered '+(r.bytes/1048576).toFixed(1)+' MiB · '+r.path}catch(e){status.textContent='Recovery failed: '+e.message}finally{recover.disabled=record.disabled=stream.disabled=false}};controls.append(status,preset,format,codec,cueLabel,record,stream,stop,recover,config);
 let running=false,starting=false,stopping=false,encoderFallback=false,ctx=null,source=null,processor=null,silent=null,timer=0,lastTrack=null,lastScene='',audioPending=false,audioDrops=0;const voices=new Set();let cueObserver=null,startingNode=null,startingVideo=null;
 function updateAudio(){if(!ctx||!processor)return;try{source?.disconnect();source=null;
 const holding=holdingScenes.includes(stage.dataset.scene),video=stage.querySelector('video[data-starting-media]:not([hidden])');
 if(holding){if(['starting','intermission'].includes(stage.dataset.scene)&&stage.dataset.startingMedia==='true'&&video){if(startingVideo!==video){startingNode?.disconnect();startingVideo=video;startingNode=ctx.createMediaElementSource(video);video.currentTime=0}source=startingNode;video.muted=false;source.connect(processor);void video.play().catch(()=>{})}return}
 const track=tracks.audio;if(track?.readyState==='live'){source=ctx.createMediaStreamSource(new MediaStream([track]));source.connect(processor)}}catch{source=null}}
 function sceneChanged(){if(!running||stopping)return;if(lastTrack!==tracks.audio||lastScene!==stage.dataset.scene){lastTrack=tracks.audio;lastScene=stage.dataset.scene;void window.kdStudio.clearAudio().catch(()=>{});if(holdingScenes.includes(lastScene))cancelCues();updateAudio()}}
 stage.addEventListener('kd-starting-media',()=>{if(running&&!stopping){void window.kdStudio.clearAudio().catch(()=>{});updateAudio()}});

 function cancelCues(){cueObserver?.disconnect();cueObserver=null;for(const o of voices)try{o.stop()}catch{}voices.clear()}
 function cleanup(){clearInterval(timer);cancelCues();try{source?.disconnect();processor?.disconnect();silent?.disconnect()}catch{}if(ctx)void ctx.close().catch(()=>{});if(startingVideo){startingVideo.muted=true;startingNode=null;startingVideo=null;refreshStartingMedia(stage,true)}ctx=source=processor=silent=null;document.body.classList.remove('studio-recording');record.disabled=stream.disabled=recover.disabled=false;preset.disabled=format.disabled=codec.disabled=false;stop.disabled=true;running=starting=stopping=false}
 async function finish(){if(!running||stopping)return;stopping=true;clearInterval(timer);status.textContent='Finalizing output…';try{const r=await window.kdStudio.finish();status.textContent=r?.mode==='record'?'Saved '+(r.bytes/1048576).toFixed(1)+' MiB · '+r.path:'Encoder stopped.'}catch(e){status.textContent='Output stopped: '+e.message}finally{cleanup()}}
 document.addEventListener('kd-motion-play',event=>{if(!running||!cueToggle.checked||!ctx||!processor||holdingScenes.includes(stage.dataset.scene))return;const d=event.detail;if(!d?.popup?.isConnected)return;cancelCues();const notes=({caught:[523,659,784],shiny:[659,880,1047],evolved:[392,523,784],fainted:[330,262,196],recovered:[440,587,659],'level-up':[523,659,880],deposited:[523,392,262],withdrawn:[262,392,523],swapped:[440,587,440],escaped:[392,294],badge:[523,659,784,1047],memorial:[262,330]})[d.kind]||[440,554];const offset=d.kind==='caught'?d.duration*.5625/1000:.08,begin=ctx.currentTime+Math.max(.03,offset-(performance.now()-d.started)/1000);for(const [i,hz] of notes.entries()){const o=ctx.createOscillator(),gain=ctx.createGain(),t=begin+i*.115;o.type='sine';o.frequency.value=hz;gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.055,t+.018);gain.gain.exponentialRampToValueAtTime(.0001,t+.21);o.connect(gain);gain.connect(processor);voices.add(o);o.onended=()=>{voices.delete(o);o.disconnect();gain.disconnect()};o.start(t);o.stop(t+.23)}cueObserver=new MutationObserver(()=>{if(!d.popup.isConnected)cancelCues()});cueObserver.observe(d.popup.parentElement,{childList:true})});
 window.kdStartStudioRecording=()=>void start('record');window.kdStopStudioOutput=()=>void finish();window.kdStudioOutputInfo=()=>({active:starting||running,status:status.textContent});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&running){e.preventDefault();void finish()}});
 async function start(mode){if(starting||running)return;starting=true;record.disabled=stream.disabled=recover.disabled=preset.disabled=format.disabled=codec.disabled=true;status.textContent='Preparing native encoder…';audioDrops=0;
  try{const secret=key.value;key.value='';config.hidden=true;document.body.classList.add('studio-recording');await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   const result=await window.kdStudio.start({mode,format:format.value,preset:preset.value,codec:codec.value,...(mode==='twitch'?{key:secret,test:test.checked}:{})});if(result.canceled){cleanup();status.textContent='Output canceled';return}
   running=true;starting=false;stop.disabled=false;encoderFallback=result.fallback===true;status.textContent='Encoding '+result.preset.width+' × '+result.preset.height+(encoderFallback?' · GPU unavailable, using CPU':'');
   // Only permitted mixed audio is sent to the native mux. Silence is inserted by the native clock if no track is available.
   try{ctx=new AudioContext({sampleRate:48000});if(ctx.sampleRate!==48000)throw Error('48 kHz audio unavailable');processor=ctx.createScriptProcessor(2048,2,2);silent=ctx.createGain();silent.gain.value=0;processor.connect(silent);silent.connect(ctx.destination);updateAudio();void ctx.resume().catch(()=>{});
    processor.onaudioprocess=e=>{if(!running||stopping||audioPending||(holdingScenes.includes(stage.dataset.scene)&&!(['starting','intermission'].includes(stage.dataset.scene)&&source&&source===startingNode&&startingVideo?.isConnected))){if(audioPending)audioDrops++;return}const l=e.inputBuffer.getChannelData(0),r=e.inputBuffer.numberOfChannels>1?e.inputBuffer.getChannelData(1):l,pcm=new ArrayBuffer(l.length*4),view=new DataView(pcm);for(let i=0;i<l.length;i++){view.setInt16(i*4,Math.round(Math.max(-1,Math.min(1,l[i]))*32767),true);view.setInt16(i*4+2,Math.round(Math.max(-1,Math.min(1,r[i]))*32767),true)}audioPending=true;void window.kdStudio.audio(pcm).catch(()=>{audioDrops++}).finally(()=>{audioPending=false})};
   }catch{status.textContent='Encoder active · audio unavailable, using silence'}
   lastTrack=tracks.audio;lastScene=stage.dataset.scene;
   timer=setInterval(async()=>{if(stopping||!running)return;sceneChanged();try{const s=await window.kdStudio.status();if(!s||s.failed){status.textContent=s?.error||'Encoder unavailable';void finish();return}status.textContent=(mode==='record'?'Recording':'Twitch encoding')+' · '+s.preset.width+'×'+s.preset.height+' · '+s.frames+' captured / '+s.encodedFrames+' encoded · '+s.elapsed+'s · '+s.encoderFPS+' fps · drops '+s.dropped+' · audio gaps '+audioDrops+(encoderFallback?' · CPU fallback':'')}catch{void finish()}},500);
  }catch(e){try{await window.kdStudio.finish()}catch{}cleanup();status.textContent='Could not start: '+e.message}}
 record.onclick=()=>void start('record');stream.onclick=()=>{config.hidden=!config.hidden;if(!config.hidden)key.focus()};cancel.onclick=()=>{key.value='';config.hidden=true};go.onclick=()=>void start('twitch');stop.onclick=()=>void finish();window.addEventListener('pagehide',()=>void finish(),{once:true});return{sceneChanged};
}
