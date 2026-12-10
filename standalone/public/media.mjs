// Session-only local device test. No recording, storage, upload, or speaker monitoring.
export function mountMedia({desktop=true,devices=globalThis.navigator?.mediaDevices,Audio=globalThis.AudioContext||globalThis.webkitAudioContext}={}){
 const $=id=>document.getElementById(id),dialog=$('media-dialog'),video=$('media-video'),camera=$('media-camera'),mic=$('media-mic'),meter=$('media-level'),status=$('media-status'),start=$('media-start');
 let stream=null,context=null,frame=0,epoch=0,busy=false;
 const say=t=>status.textContent=t;
 function stop(){epoch++;busy=false;cancelAnimationFrame(frame);frame=0;for(const track of stream?.getTracks()||[])track.stop();stream=null;video.srcObject=null;video.hidden=true;meter.value=0;if(context){void context.close().catch(()=>{});context=null}start.dataset.media='off';$('media-mute').disabled=true;$('media-mute').setAttribute('aria-pressed','false');$('media-mute').textContent='Mute test mic';$('media-retry').disabled=false}
 async function list(){if(!devices?.enumerateDevices)return;const rows=await devices.enumerateDevices();for(const [el,kind,track] of [[camera,'videoinput',stream?.getVideoTracks()[0]],[mic,'audioinput',stream?.getAudioTracks()[0]]]){const prior=track?.getSettings().deviceId||el.value;el.replaceChildren(new Option('System default',''));for(const d of rows.filter(x=>x.kind===kind&&x.deviceId&&x.deviceId!=='default'))el.add(new Option(d.label||(kind==='videoinput'?'Camera ':'Microphone ')+(el.options.length),d.deviceId));if([...el.options].some(o=>o.value===prior))el.value=prior;el.disabled=false}}
 function meterStart(s,token){if(!Audio||!s.getAudioTracks().length)return;try{context=new Audio();const source=context.createMediaStreamSource(s),analyser=context.createAnalyser();analyser.fftSize=1024;source.connect(analyser);const data=new Float32Array(analyser.fftSize);void context.resume().catch(()=>{});const tick=()=>{if(token!==epoch)return;analyser.getFloatTimeDomainData(data);let sum=0;for(const v of data)sum+=v*v;meter.value=Math.min(1,Math.sqrt(sum/data.length)*4);frame=requestAnimationFrame(tick)};tick()}catch{meter.value=0}}
 async function test(){if(busy)return;const v=camera.value,a=mic.value;stop();const token=epoch;busy=true;$('media-retry').disabled=true;say('Requesting camera and microphone permission…');if(!devices?.getUserMedia){busy=false;$('media-retry').disabled=false;say('Device access is unavailable. Open KappaDex on localhost or HTTPS in a supported browser.');return}
  const videoConstraints=v?{deviceId:{exact:v},width:{ideal:1280},height:{ideal:720}}:{width:{ideal:1280},height:{ideal:720}},audioConstraints=a?{deviceId:{exact:a},echoCancellation:true,noiseSuppression:true}:{echoCancellation:true,noiseSuppression:true};
  try{
   let s;try{s=await devices.getUserMedia({video:videoConstraints,audio:audioConstraints})}catch(err){if(token!==epoch)return;const tracks=[];for(const constraints of [{video:videoConstraints,audio:false},{video:false,audio:audioConstraints}]){if(token!==epoch){tracks.forEach(t=>t.stop());return}try{const one=await devices.getUserMedia(constraints);if(token!==epoch){one.getTracks().forEach(t=>t.stop());tracks.forEach(t=>t.stop());return}tracks.push(...one.getTracks())}catch{}}if(!tracks.length)throw err;s=new MediaStream(tracks)}
   if(token!==epoch){s.getTracks().forEach(t=>t.stop());return}stream=s;const hasVideo=s.getVideoTracks().length>0,hasAudio=s.getAudioTracks().length>0;
   if(hasVideo){video.srcObject=s;video.hidden=false;void video.play().catch(()=>{})}
   if(hasAudio){$('media-mute').disabled=false;meterStart(s,token)}
   for(const t of s.getTracks())t.addEventListener('ended',()=>{if(token!==epoch)return;stop();say('A device disconnected. Test again to reconnect.')},{once:true});
   start.dataset.media='ready';say((hasVideo?'Camera ready':'Camera unavailable')+' · '+(hasAudio?'Microphone ready':'Microphone unavailable')+' — local preview only.');
   try{await list()}catch{}
  }catch(e){if(token===epoch)say('Could not access devices: '+(e.name==='NotAllowedError'?'permission denied. Allow camera/microphone in browser settings, then retry.':e.name==='NotFoundError'?'no matching device found. Connect one and retry.':e.name==='NotReadableError'?'device busy or unavailable. Close competing apps and retry.':String(e.message||e)))}finally{if(token===epoch){busy=false;$('media-retry').disabled=false}}
 }
 start.onclick=()=>{if(!dialog.open)dialog.showModal();void test()};
 $('media-retry').onclick=()=>void test();$('media-stop').onclick=()=>{stop();say('Local devices stopped.')};$('media-close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{stop();$('media-obs-password').value=''});dialog.addEventListener('cancel',()=>stop());
 $('media-mute').onclick=()=>{const tracks=stream?.getAudioTracks()||[];if(!tracks.length)return;const muted=tracks.some(t=>t.enabled);for(const t of tracks)t.enabled=!muted;$('media-mute').setAttribute('aria-pressed',String(muted));$('media-mute').textContent=muted?'Unmute test mic':'Mute test mic';if(muted)meter.value=0};
 if(!desktop){$('media-obs-section').hidden=true;$('media-lite-note').hidden=false}
 window.addEventListener('pagehide',stop);
 return {stop:()=>{stop();say('Local test stopped; OBS can access your devices.')}};
}
