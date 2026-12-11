// Dedicated program output opt-in. Ordinary OBS overlay never receives media.
import {holdingScenes} from './model.mjs';
export function mountLocalOutput({desktop,stage}){
 const hash=location.hash.match(/^#local-media=([0-9a-f-]{36})$/i);if(!hash||!window.opener)return{attach(){}};
 const token=hash[1],owner=window.opener,tracks={camera:null,game:null,audio:null};let audioEnabled=false,audioTrack=null;
 const controls=document.createElement('div');controls.className='local-output-controls';const button=document.createElement('button');button.type='button';button.textContent='Enable output audio';const label=document.createElement('span');label.textContent='Local media output · audio off';controls.append(label,button);document.body.append(controls);
 const audio=document.createElement('audio');audio.autoplay=false;audio.muted=true;document.body.append(audio);
 function setAudio(){const holding=holdingScenes.includes(stage.dataset.scene);if(audioTrack!==tracks.audio){audioTrack=tracks.audio;audio.srcObject=audioTrack?new MediaStream([audioTrack]):null}if(holding||!audioTrack){audioEnabled=false;audio.pause()}button.disabled=holding||!audioTrack;button.textContent=audioEnabled?'Mute output audio':'Enable output audio';audio.muted=!audioEnabled||holding;label.textContent=holding?'Holding screen · audio suppressed':audioEnabled?'Local media output · audio enabled':audioTrack?'Local media output · audio off':'Local media output · no audio shared';if(audioEnabled&&audioTrack&&audio.paused)void audio.play().catch(()=>{audioEnabled=false;audio.muted=true;button.textContent='Enable output audio';label.textContent='Audio blocked; click to enable'})}
 button.onclick=()=>{if(button.disabled)return;audioEnabled=!audioEnabled;button.textContent=audioEnabled?'Mute output audio':'Enable output audio';label.textContent=audioEnabled?'Local media output · audio enabled':'Local media output · audio off';setAudio()};
 function attach(){for(const key of ['camera','game']){const region=stage.querySelector('[data-part='+key+']');if(!region)continue;const prior=region.querySelector('video[data-output-media]');const track=tracks[key];if(prior&&track?.readyState==='live'&&prior.srcObject?.getVideoTracks()[0]===track)continue;if(prior){prior.srcObject=null;prior.remove()}if(!track||track.readyState!=='live')continue;const el=document.createElement('video');el.dataset.outputMedia=key;el.className='local-output-video';el.autoplay=true;el.muted=true;el.playsInline=true;el.srcObject=new MediaStream([track]);region.prepend(el);void el.play().catch(()=>{})}}
 window.kdReceiveLocalMedia=(id,value)=>{if(id!==token||window.opener!==owner)return false;for(const key of ['camera','game','audio']){const track=value?.[key];tracks[key]=track?.kind===(key==='audio'?'audio':'video')&&track.readyState==='live'?track:null}attach();setAudio();if(!value){audioEnabled=false;audio.muted=true;button.textContent='Enable output audio';label.textContent='Media disconnected · audio off'}return true};
 mountRecording({stage,controls,tracks});setAudio();const monitor=setInterval(()=>{if(owner.closed){for(const k of Object.keys(tracks))tracks[k]=null;attach();setAudio();clearInterval(monitor)}},500);
 window.addEventListener('pagehide',()=>{clearInterval(monitor);delete window.kdReceiveLocalMedia;audio.srcObject=null;for(const v of stage.querySelectorAll('video'))v.srcObject=null});return{attach(){attach();setAudio()}};
}

function mountRecording({stage,controls,tracks}){
 if(!window.kdStudio)return;
 const status=document.createElement('span');status.id='studio-output-status';status.setAttribute('role','status');status.textContent='Studio output · ready';
 const record=document.createElement('button');record.id='studio-record';record.textContent='Record WebM';record.type='button';
 const stream=document.createElement('button');stream.id='studio-stream';stream.textContent='Twitch';stream.type='button';
 const stop=document.createElement('button');stop.id='studio-stop';stop.textContent='Stop output';stop.type='button';stop.disabled=true;
 const config=document.createElement('div');config.className='studio-stream-config';config.hidden=true;
 const key=document.createElement('input');key.type='password';key.placeholder='Twitch stream key';key.autocomplete='off';key.setAttribute('aria-label','Twitch stream key');
 const test=document.createElement('input');test.type='checkbox';test.checked=true;const testLabel=document.createElement('label');testLabel.append(test,' Bandwidth test (not public)');
 const go=document.createElement('button');go.type='button';go.textContent='Start Twitch output';const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancel';config.append(key,testLabel,go,cancel);
 controls.append(status,record,stream,stop,config);
 let recorder=null,capture=null,frameStop=null,audioContext=null,mixed=null,source=null,chain=Promise.resolve(),pending=0,starting=false,failed='',timer=0;
 function updateAudio(){if(!audioContext||!mixed)return;try{source?.disconnect();source=null;const track=tracks.audio;if(track?.readyState==='live'&&!holdingScenes.includes(stage.dataset.scene)){source=audioContext.createMediaStreamSource(new MediaStream([track]));source.connect(mixed)}}catch{}}
 function cleanup(){clearInterval(timer);frameStop?.();frameStop=null;capture?.getTracks().forEach(t=>t.stop());capture=null;if(audioContext){void audioContext.close().catch(()=>{});audioContext=null}mixed=null;source=null;document.body.classList.remove('studio-recording');record.disabled=stream.disabled=false;stop.disabled=true;recorder=null;starting=false}
 function finish(){if(recorder&&recorder.state!=='inactive')recorder.stop()}
 window.kdStopStudioOutput=finish;window.kdStudioOutputInfo=()=>({active:starting||!!recorder,status:status.textContent});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&recorder){e.preventDefault();finish()}});
 async function start(mode){
  if(starting||recorder)return;starting=true;record.disabled=stream.disabled=true;status.textContent='Preparing '+mode+'…';failed='';chain=Promise.resolve();pending=0;
  try{
   if(!window.kdStudio.frame||!window.MediaRecorder)throw Error('Native recording unavailable.');
   const secret=key.value;key.value='';config.hidden=true;
   const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=720;const graphics=canvas.getContext('2d',{alpha:false});
   if(!graphics||!canvas.captureStream)throw Error('Canvas video capture unavailable.');
   const paint=async()=>{const bytes=await window.kdStudio.frame();const image=await createImageBitmap(new Blob([bytes],{type:'image/jpeg'}));try{graphics.drawImage(image,0,0,1280,720)}finally{image.close()}};
   document.body.classList.add('studio-recording');
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   await paint();
   capture=canvas.captureStream(30);
   const video=capture.getVideoTracks()[0];if(!video)throw Error('No composition video track.');
   let running=true,frameTimer=0;frameStop=()=>{running=false;clearTimeout(frameTimer)};
   const loop=async()=>{const startedAt=performance.now();try{await paint()}catch(e){if(running){failed='Program capture failed: '+e.message;finish();}return}if(running)frameTimer=setTimeout(loop,Math.max(0,1000/30-(performance.now()-startedAt)))};
   void loop();
   const result=await window.kdStudio.start({mode,...(mode==='twitch'?{key:secret,test:test.checked}:{})});if(result.canceled){cleanup();status.textContent='Output canceled';return}
   audioContext=new AudioContext();mixed=audioContext.createMediaStreamDestination();await audioContext.resume();updateAudio();
   const output=new MediaStream([video,...mixed.stream.getAudioTracks()]);
   const mime=['video/webm;codecs=vp8,opus','video/webm;codecs=vp9,opus','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));if(!mime)throw Error('No supported WebM recorder.');
   recorder=new MediaRecorder(output,{mimeType:mime,videoBitsPerSecond:4500000,audioBitsPerSecond:128000});
   recorder.ondataavailable=e=>{if(!e.data.size||failed)return;pending+=e.data.size;if(pending>32*1024*1024){failed='Encoder or disk cannot keep up.';finish();return}chain=chain.then(async()=>{try{await window.kdStudio.chunk(await e.data.arrayBuffer())}finally{pending-=e.data.size}}).catch(err=>{failed=String(err.message||err);finish()})};
   recorder.onerror=()=>{failed='MediaRecorder error';finish()};
   recorder.onstop=async()=>{try{await chain;const result=await window.kdStudio.finish();status.textContent=failed?'Output stopped: '+failed:result?.mode==='record'?'Saved '+(result.bytes/1048576).toFixed(1)+' MiB · '+result.path:'Encoder stopped.'}catch(e){status.textContent='Output stopped: '+e.message}finally{cleanup()}};
   video.addEventListener('ended',finish,{once:true});
   document.body.classList.add('studio-recording');stop.disabled=false;const settings=video.getSettings();status.textContent=mode==='record'?'Recording '+(settings.width||1280)+' × '+(settings.height||720):'Encoding Twitch output · verify Twitch Inspector';
   recorder.start(1000);let lastTrack=tracks.audio,lastScene=stage.dataset.scene;
   timer=setInterval(async()=>{if(lastTrack!==tracks.audio||lastScene!==stage.dataset.scene){lastTrack=tracks.audio;lastScene=stage.dataset.scene;updateAudio()}try{const s=await window.kdStudio.status();if(!s||s.failed){failed='Output encoder stopped';finish()}}catch{failed='Output connection lost';finish()}},500);
  }catch(e){try{await window.kdStudio.finish()}catch{}cleanup();status.textContent='Could not start: '+e.message}
 }
 record.onclick=()=>void start('record');stream.onclick=()=>{config.hidden=!config.hidden;if(!config.hidden)key.focus()};cancel.onclick=()=>{key.value='';config.hidden=true};go.onclick=()=>void start('twitch');stop.onclick=finish;
 window.addEventListener('pagehide',()=>{finish();capture?.getTracks().forEach(t=>t.stop())},{once:true});
}
