// Local-only idle media for the private composition preview and authorized Program output.
// Graphics-only receivers never mount this controller. Clips cannot grant capture or audio consent.
import {idleClipKey} from './model.mjs';
import {readMotionClip} from './effects.mjs';
import {sha256} from './motion-package.mjs';
const defaults=Object.freeze({camera:new URL('./idle-hark-kat.webm',import.meta.url).href,game:new URL('./idle-hark-orbital.webm',import.meta.url).href});
const regions=['camera','game'];
const bundledTypes={camera:'video/webm',game:'video/webm'};
const bundledCache=new Map();
// Fetch complete same-origin media before decoding, as with holding-scene assets.
// Bound network work; cache only successful immutable clips, never object URLs.
function readBundled(k){
 if(!bundledCache.has(k)){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
  const job=(async()=>{const r=await fetch(defaults[k],{signal:controller.signal});if(!r.ok)throw Error('Idle HTTP '+r.status);const blob=await r.blob();if(!blob.size||blob.size>16*1024*1024||blob.type.split(';')[0]!==bundledTypes[k])throw Error('Idle asset type or size invalid');return blob})().catch(err=>{bundledCache.delete(k);throw err}).finally(()=>clearTimeout(timer));
  bundledCache.set(k,job);
 }
 return bundledCache.get(k);
}
const delay=(job,ms)=>{let timer;return Promise.race([job,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Idle clip load timed out')),ms)})]).finally(()=>clearTimeout(timer))};
export function usableLiveVideo(video){const t=video?.srcObject?.getVideoTracks?.()[0];return !!t&&t.readyState==='live'&&t.enabled!==false&&!t.muted&&video.readyState>=2&&!video.error&&!video.paused}
export function mountIdleMedia(stage,{preview=false,nativeProgram=false,clock=()=>performance.now()}={}){
 const entries=new Map(),motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');let disposed=false;
 function clearVideo(e){clearTimeout(e.timer);if(e.video){e.video.onloadeddata=e.video.onerror=null;e.video.pause();e.video.removeAttribute('src');e.video.load();e.video.remove();e.video=null}if(e.url){URL.revokeObjectURL(e.url);e.url=null}}
 function drop(k){const e=entries.get(k);if(!e)return;entries.delete(k);clearVideo(e);delete e.region.dataset.idleState;delete e.region.dataset.idleSource;delete e.region.dataset.idleError}
 function current(k,e){return !disposed&&entries.get(k)===e&&e.region.isConnected}
 async function load(k,e){
  const builtIn=e.choice==='default';let customBlob=null;
  if(!builtIn){try{const blob=await delay(readMotionClip(idleClipKey(k,e.choice)),5000);if(blob&&await sha256(blob)===e.choice)customBlob=blob}catch{/* missing/corrupt custom falls back to the bundled loop */}}
  if(!current(k,e))return;
  function error(message){if(!current(k,e))return;clearVideo(e);e.region.dataset.idleState='error';e.region.dataset.idleSource='fallback';e.region.dataset.idleError=String(message).slice(0,200)}
  async function bundled(){try{const blob=await readBundled(k);if(current(k,e))install(blob,'default')}catch(err){error(err?.message||'Idle download failed')}}
  function install(blob,source){
   if(!current(k,e))return;e.url=URL.createObjectURL(blob);const v=e.region.ownerDocument.createElement('video');e.video=v;e.region.dataset.idleState='loading';e.region.dataset.idleSource=source;delete e.region.dataset.idleError;
   v.className='kd-idle-video';v.dataset.idleMedia=k;v.setAttribute('aria-hidden','true');v.muted=v.defaultMuted=true;v.volume=0;v.loop=true;v.autoplay=!motion?.matches;v.playsInline=true;v.preload='auto';v.hidden=true;
   let failed=false;
   const fail=message=>{if(failed||!current(k,e)||e.video!==v)return;failed=true;clearVideo(e);if(source==='custom')void bundled();else error(message)};
   function play(){if(motion?.matches)return;void v.play().catch(err=>{if(!current(k,e)||e.video!==v||motion?.matches||err?.name==='AbortError')return;fail(err?.name||'Idle playback failed')})}
   v.onerror=()=>fail('Idle decode '+(v.error?.code||'unknown')+': '+(v.error?.message||'media error'));
   v.onloadeddata=()=>{if(!current(k,e)||e.video!==v)return;clearTimeout(e.timer);v.hidden=false;e.region.dataset.idleState='ready';e.lastTime=v.currentTime;e.lastProgress=clock();if(motion?.matches)v.pause();else play()};
   e.timer=setTimeout(()=>fail('Idle decode timed out'),15000);v.src=e.url;e.region.append(v);play();
  }
  if(customBlob)install(customBlob,'custom');else await bundled();
 }
 function sync(){if(disposed)return;const hidden=preview&&(stage.ownerDocument?.visibilityState==='hidden'||stage.closest?.('#preview')?.dataset.operatorMonitor==='game');for(const k of regions){const region=stage.querySelector('[data-part='+k+']'),entry=entries.get(k);if(!region){drop(k);continue}if(hidden){drop(k);delete region.dataset.idleLive;continue}const live=region.querySelector('video.local-output-video,video.local-camera-video,video.local-game-video'),usable=usableLiveVideo(live),choice=region.dataset.idleChoice||'default';region.dataset.idleLive=usable?'usable':'unusable';if(usable||choice==='off'){drop(k);region.dataset.idleState=usable?'live':'off';continue}if(entry&&(entry.region!==region||entry.choice!==choice))drop(k);if(!entries.has(k)){const e={region,choice,video:null,url:null,timer:null};entries.set(k,e);region.dataset.idleState='loading';void load(k,e)}else{const e=entries.get(k);if(e.video&&region.dataset.idleState==='ready'){if(motion?.matches){if(!e.video.paused)e.video.pause();e.lastProgress=clock()}else{const v=e.video;const now=clock();if(v.currentTime!==e.lastTime){e.lastTime=v.currentTime;e.lastProgress=now;delete region.dataset.idleError}if(nativeProgram&&v.readyState>=2&&Number.isFinite(v.currentTime)&&now-(e.lastProgress??now)>1500&&now-(e.lastRetry??-Infinity)>2000){e.lastRetry=now;region.dataset.idleError='Idle playback stalled; retrying';if(!v.paused&&!v.seeking){v.pause();try{v.currentTime=Math.min(Math.max(0,(v.duration||0)-.05),v.currentTime+.04);e.lastTime=v.currentTime}catch{}}}if(v.paused&&!e.resuming){e.resuming=true;void v.play().catch(()=>{if(current(k,e)){region.dataset.idleError='Idle resume failed';if(!nativeProgram){clearVideo(e);region.dataset.idleState='error'}}}).finally(()=>{e.resuming=false})}}}}}}
 const timer=setInterval(sync,250);function dispose(){if(disposed)return;disposed=true;clearInterval(timer);for(const k of regions)drop(k);window.removeEventListener('pagehide',dispose)}window.addEventListener('pagehide',dispose,{once:true});sync();return{sync,dispose};
}
