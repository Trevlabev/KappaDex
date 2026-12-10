// Dedicated Lite output opt-in. Ordinary overlay never receives media.
export function mountLocalOutput({desktop,stage}){
 const hash=location.hash.match(/^#local-media=([0-9a-f-]{36})$/i);if(desktop||!hash||!window.opener)return{attach(){}};
 const token=hash[1],owner=window.opener,tracks={camera:null,game:null,audio:null};let audioEnabled=false;
 const controls=document.createElement('div');controls.className='local-output-controls';const button=document.createElement('button');button.type='button';button.textContent='Enable output audio';const label=document.createElement('span');label.textContent='Local media output · audio off';controls.append(label,button);document.body.append(controls);
 const audio=document.createElement('audio');audio.autoplay=false;audio.muted=true;document.body.append(audio);
 function setAudio(){audio.srcObject=tracks.audio?new MediaStream([tracks.audio]):null;audio.muted=!audioEnabled;if(audioEnabled&&tracks.audio)void audio.play().catch(()=>{audioEnabled=false;audio.muted=true;button.textContent='Enable output audio';label.textContent='Audio blocked; click to enable'})}
 button.onclick=()=>{audioEnabled=!audioEnabled;button.textContent=audioEnabled?'Mute output audio':'Enable output audio';label.textContent=audioEnabled?'Local media output · audio enabled':'Local media output · audio off';setAudio()};
 function attach(){for(const key of ['camera','game']){const region=stage.querySelector('[data-part='+key+']');if(!region)continue;const prior=region.querySelector('video[data-output-media]');if(prior){prior.srcObject=null;prior.remove()}const track=tracks[key];if(!track||track.readyState!=='live')continue;const el=document.createElement('video');el.dataset.outputMedia=key;el.className='local-output-video';el.autoplay=true;el.muted=true;el.playsInline=true;el.srcObject=new MediaStream([track]);region.prepend(el);void el.play().catch(()=>{})}}
 window.kdReceiveLocalMedia=(id,value)=>{if(id!==token||window.opener!==owner)return false;for(const key of ['camera','game','audio']){const track=value?.[key];tracks[key]=track?.kind===(key==='audio'?'audio':'video')&&track.readyState==='live'?track:null}attach();setAudio();return true};
 const monitor=setInterval(()=>{if(owner.closed){for(const k of Object.keys(tracks))tracks[k]=null;attach();setAudio();clearInterval(monitor)}},500);
 window.addEventListener('pagehide',()=>{clearInterval(monitor);delete window.kdReceiveLocalMedia;audio.srcObject=null;for(const v of stage.querySelectorAll('video'))v.srcObject=null});return{attach};
}
