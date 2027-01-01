// Session-only local device test. No recording, storage, upload, or speaker monitoring.
// An unavailable explicit selection must not fall through to a newly inserted
// system-default endpoint. Preserve the requested ID privately until the
// creator chooses another device or explicitly selects System default.
export function preferredMediaSelection(rows,{kind,requested='',explicit=false,active='',saved=''}={}){
 const prior=explicit?requested:active||requested||saved||'';
 const value=prior==='default'?'':prior;
 const available=typeof value==='string'&&(value===''||rows.some(d=>d.kind===kind&&d.deviceId===value));
 return {value,available};
}
export function mountMedia({desktop=true,devices=globalThis.navigator?.mediaDevices,Audio=globalThis.AudioContext||globalThis.webkitAudioContext,onChange=()=>{}}={}){
 const $=id=>document.getElementById(id),dialog=$('media-dialog'),video=$('media-video'),camera=$('media-camera'),mic=$('media-mic'),meter=$('media-level'),status=$('media-status'),start=$('media-start');
 let devicePrefs={};try{devicePrefs=JSON.parse(localStorage.getItem('kd-camera-device-v1')||'{}')}catch{};let stream=null,context=null,frame=0,epoch=0,busy=false,keepPreview=false,previewVideo=null,previewStream=null,testMicMuted=false;
 const applyFit=()=>{document.documentElement.dataset.cameraFit=$('media-fit').value==='cover'?'cover':'contain'};$('media-fit').onchange=applyFit;applyFit();
 const say=t=>status.textContent=t;
 function stopMeter(){cancelAnimationFrame(frame);frame=0;meter.value=0;if(context){void context.close().catch(()=>{});context=null}}
 function detachPreview(){if(previewVideo){previewVideo.srcObject=null;previewVideo.remove();previewVideo=null}previewStream=null;document.querySelectorAll("#stage [data-local-camera]").forEach(e=>e.removeAttribute("data-local-camera"));clearLabels();}
 function attachPreview(){if(!keepPreview||!stream?.getVideoTracks().some(t=>t.readyState==="live")){detachPreview();return}const region=document.querySelector("#stage [data-part=camera]");if(!region){detachPreview();return}if(previewVideo?.parentElement===region)return;detachPreview();previewStream=new MediaStream(stream.getVideoTracks().filter(t=>t.readyState==='live'));previewVideo=document.createElement("video");previewVideo.className="local-camera-video";previewVideo.autoplay=true;previewVideo.muted=true;previewVideo.playsInline=true;previewVideo.setAttribute("aria-label","Live local camera preview");previewVideo.srcObject=previewStream;region.dataset.localCamera="active";region.prepend(previewVideo);const tag=document.createElement("span");tag.className="local-camera-label";tag.textContent="LOCAL CAMERA · NOT ON AIR";previewVideo.insertAdjacentElement("afterend",tag);void previewVideo.play().catch(()=>{});}
 function clearLabels(){document.querySelectorAll("#stage .local-camera-label").forEach(e=>e.remove())}
 function stop(){epoch++;busy=false;keepPreview=false;detachPreview();clearLabels();$("media-preview-stop").hidden=true;$("media-use-preview").disabled=true;cancelAnimationFrame(frame);frame=0;for(const track of stream?.getTracks()||[])track.stop();stream=null;video.srcObject=null;video.hidden=true;meter.value=0;if(context){void context.close().catch(()=>{});context=null}start.dataset.media='off';$('media-mute').disabled=true;$('media-mute').setAttribute('aria-pressed',String(testMicMuted));$('media-mute').textContent=testMicMuted?'Unmute test mic':'Mute test mic';$('media-retry').disabled=false;onChange()}
 async function list(){if(!devices?.enumerateDevices)return;const rows=await devices.enumerateDevices();for(const [el,kind,track] of [[camera,'videoinput',stream?.getVideoTracks()[0]],[mic,'audioinput',stream?.getAudioTracks()[0]]]){const prior=preferredMediaSelection(rows,{kind,requested:el.value,explicit:el.dataset.chosen==='true',active:track?.getSettings().deviceId,saved:devicePrefs[kind]});el.replaceChildren(new Option('System default',''));for(const d of rows.filter(x=>x.kind===kind&&x.deviceId&&x.deviceId!=='default'))el.add(new Option(d.label||(kind==='videoinput'?'Camera ':'Microphone ')+(el.options.length),d.deviceId));if(prior.value&&!prior.available){const missing=new Option('Previously selected device unavailable — choose another',prior.value);missing.disabled=true;el.add(missing);}if([...el.options].some(o=>o.value===prior.value))el.value=prior.value;el.disabled=false}}
 function meterStart(s,token){if(!Audio||!s.getAudioTracks().length)return;try{context=new Audio();const source=context.createMediaStreamSource(s),analyser=context.createAnalyser();analyser.fftSize=1024;source.connect(analyser);const data=new Float32Array(analyser.fftSize);void context.resume().catch(()=>{});const tick=()=>{if(token!==epoch)return;analyser.getFloatTimeDomainData(data);let sum=0;for(const v of data)sum+=v*v;meter.value=Math.min(1,Math.sqrt(sum/data.length)*4);frame=requestAnimationFrame(tick)};tick()}catch{meter.value=0}}
 async function test(){if(busy)return;const v=camera.dataset.chosen==='true'?camera.value:camera.value||devicePrefs.videoinput||'',a=mic.dataset.chosen==='true'?mic.value:mic.value||devicePrefs.audioinput||'';stop();const token=epoch;busy=true;$('media-retry').disabled=true;say('Requesting camera and microphone permission…');if(!devices?.getUserMedia){busy=false;$('media-retry').disabled=false;say('Device access is unavailable. Open KappaDex on localhost or HTTPS in a supported browser.');return}
  const videoConstraints=v?{deviceId:{exact:v},width:{ideal:1280},height:{ideal:720}}:{width:{ideal:1280},height:{ideal:720}},audioConstraints=a?{deviceId:{exact:a},echoCancellation:true,noiseSuppression:true}:{echoCancellation:true,noiseSuppression:true};
  try{
   await list();let s;try{s=await devices.getUserMedia({video:videoConstraints,audio:audioConstraints})}catch(err){if(token!==epoch)return;const tracks=[];for(const constraints of [{video:videoConstraints,audio:false},{video:false,audio:audioConstraints}]){if(token!==epoch){tracks.forEach(t=>t.stop());return}try{const one=await devices.getUserMedia(constraints);if(token!==epoch){one.getTracks().forEach(t=>t.stop());tracks.forEach(t=>t.stop());return}tracks.push(...one.getTracks())}catch{}}if(!tracks.length)throw err;s=new MediaStream(tracks)}
   if(token!==epoch){s.getTracks().forEach(t=>t.stop());return}stream=s;devicePrefs={videoinput:camera.dataset.chosen==='true'?v:s.getVideoTracks()[0]?.getSettings().deviceId||v,audioinput:mic.dataset.chosen==='true'?a:s.getAudioTracks()[0]?.getSettings().deviceId||a};try{localStorage.setItem('kd-camera-device-v1',JSON.stringify(devicePrefs))}catch{};const hasVideo=s.getVideoTracks().length>0,hasAudio=s.getAudioTracks().length>0;
   if(hasVideo){video.srcObject=s;video.hidden=false;void video.play().catch(()=>{})}
   if(hasAudio){for(const track of s.getAudioTracks())track.enabled=!testMicMuted;$('media-mute').disabled=false;$('media-mute').setAttribute('aria-pressed',String(testMicMuted));$('media-mute').textContent=testMicMuted?'Unmute test mic':'Mute test mic';meterStart(s,token)}
   for(const t of s.getTracks())t.addEventListener('ended',()=>{
    if(token!==epoch||stream!==s)return;
    const remaining=s.getTracks().filter(track=>track.readyState==='live');
    if(!remaining.length){stop();say('Local devices disconnected. Test again to reconnect.');return}
    s.removeTrack(t);
    if(t.kind==='video'){video.srcObject=null;video.hidden=true;detachPreview()}
    else{stopMeter();$('media-mute').disabled=true;$('media-mute').setAttribute('aria-pressed',String(testMicMuted));$('media-mute').textContent=testMicMuted?'Unmute test mic':'Mute test mic'}
    start.dataset.media='ready';$('media-use-preview').disabled=false;attachPreview();onChange();
    say((t.kind==='video'?'Camera':'Microphone')+' disconnected · '+(t.kind==='video'?'microphone':'camera')+' remains active. Test again to reconnect.');
   },{once:true});
   start.dataset.media='ready';$('media-use-preview').disabled=!hasVideo&&!hasAudio;say((hasVideo?'Camera ready':'Camera unavailable')+' · '+(hasAudio?'Microphone ready':'Microphone unavailable')+' — local preview only.');
   try{await list()}catch{}
  }catch(e){if(token===epoch)say('Could not access devices: '+(e.name==='NotAllowedError'?'permission denied. Allow camera/microphone in browser settings, then retry.':e.name==='NotFoundError'?'no matching device found. Connect one and retry.':e.name==='NotReadableError'?'device busy or unavailable. Close competing apps and retry.':String(e.message||e)))}finally{if(token===epoch){busy=false;$('media-retry').disabled=false}}
 }
 for(const el of [camera,mic])el.onchange=()=>{el.dataset.chosen='true'};
 start.onclick=()=>{if(!dialog.open)dialog.showModal();if(stream?.getTracks().some(t=>t.readyState==='live')){say('Devices connected. Choose Use in main preview to continue.');return}void test()};
 $('media-use-preview').onclick=()=>{if(!stream?.getTracks().some(t=>t.readyState==='live'))return;keepPreview=true;$('media-preview-stop').hidden=false;attachPreview();onChange();dialog.close()};
 $('media-preview-stop').onclick=()=>{stop();say('Local devices stopped.')};
 $('media-retry').onclick=()=>void test();$('media-stop').onclick=()=>{stop();say('Local devices stopped.')};$('media-close').onclick=()=>{stop();dialog.close()};dialog.addEventListener('close',()=>{if(!keepPreview)stop();$('media-obs-password').value=''});dialog.addEventListener('cancel',()=>stop());
 $('media-mute').onclick=()=>{const tracks=stream?.getAudioTracks()||[];if(!tracks.length)return;const muted=tracks.some(t=>t.enabled);testMicMuted=muted;for(const t of tracks)t.enabled=!muted;$('media-mute').setAttribute('aria-pressed',String(muted));$('media-mute').textContent=muted?'Unmute test mic':'Mute test mic';if(muted)meter.value=0;onChange()};
 if(!desktop){$('media-obs-section').hidden=true;$('media-lite-note').hidden=false}
 window.addEventListener('pagehide',stop);
 return {attachPreview,openSettings:()=>{if(!dialog.open)dialog.showModal();say('Review the selected devices, then Test again to reconnect if needed.');void list().catch(()=>say('Device inventory is unavailable.'));},getPreviewStream:()=>keepPreview?stream:null,getSelectedMicId:()=>mic.dataset.chosen==='true'?mic.value:stream?.getAudioTracks()[0]?.getSettings?.().deviceId||mic.value||devicePrefs.audioinput||'',stop:()=>{stop();say('Local test stopped; OBS can access your devices.')}};
}
