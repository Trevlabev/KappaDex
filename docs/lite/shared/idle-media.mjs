// Local-only idle media for the private composition preview and authorized Program output.
// Graphics-only receivers never mount this controller. Clips cannot grant capture or audio consent.
import {idleClipKey} from './model.mjs';
import {readMotionClip} from './effects.mjs';
import {sha256} from './motion-package.mjs';
const defaults=Object.freeze({camera:new URL('./idle-hark-kat.webm',import.meta.url).href,game:new URL('./idle-hark-orbital.mp4',import.meta.url).href});
const regions=['camera','game'];
const delay=(job,ms)=>{let timer;return Promise.race([job,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Idle clip load timed out')),ms)})]).finally(()=>clearTimeout(timer))};
export function usableLiveVideo(video){const t=video?.srcObject?.getVideoTracks?.()[0];return !!t&&t.readyState==='live'&&t.enabled!==false&&!t.muted&&video.readyState>=2&&!video.error&&!video.paused}
export function mountIdleMedia(stage,{preview=false}={}){
 const entries=new Map(),motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');let disposed=false;
 function clearVideo(e){clearTimeout(e.timer);if(e.video){e.video.onloadeddata=e.video.onerror=null;e.video.pause();e.video.removeAttribute('src');e.video.load();e.video.remove();e.video=null}if(e.url){URL.revokeObjectURL(e.url);e.url=null}}
 function drop(k){const e=entries.get(k);if(!e)return;entries.delete(k);clearVideo(e);delete e.region.dataset.idleState;delete e.region.dataset.idleSource}
 function current(k,e){return !disposed&&entries.get(k)===e&&e.region.isConnected}
 async function load(k,e){
  const builtIn=e.choice==='default';let custom=false;
  if(!builtIn){try{const blob=await delay(readMotionClip(idleClipKey(k,e.choice)),5000);if(blob&&await sha256(blob)===e.choice){if(!current(k,e))return;e.url=URL.createObjectURL(blob);custom=true}}catch{/* missing/corrupt custom falls back to the bundled loop */}}
  if(!current(k,e))return;
  function install(src,source){
   if(!current(k,e))return;const v=e.region.ownerDocument.createElement('video');e.video=v;e.region.dataset.idleState='loading';e.region.dataset.idleSource=source;
   v.className='kd-idle-video';v.dataset.idleMedia=k;v.setAttribute('aria-hidden','true');v.muted=v.defaultMuted=true;v.volume=0;v.loop=true;v.playsInline=true;v.preload='auto';v.hidden=true;
   let failed=false;
   const fail=()=>{if(failed||!current(k,e)||e.video!==v)return;failed=true;clearVideo(e);if(source==='custom')install(defaults[k],'default');else{e.region.dataset.idleState='error';e.region.dataset.idleSource='fallback'}};
   v.onerror=fail;v.onloadeddata=()=>{if(!current(k,e)||e.video!==v)return;clearTimeout(e.timer);v.hidden=false;e.region.dataset.idleState='ready';if(motion?.matches)v.pause();else void v.play().catch(fail)};
   e.timer=setTimeout(fail,12000);v.src=src;e.region.append(v);if(!motion?.matches)void v.play().catch(fail);
  }
  install(custom?e.url:defaults[k],custom?'custom':'default');
 }
 function sync(){if(disposed)return;const hidden=preview&&(stage.ownerDocument?.visibilityState==='hidden'||stage.closest?.('#preview')?.dataset.operatorMonitor==='game');for(const k of regions){const region=stage.querySelector('[data-part='+k+']'),entry=entries.get(k);if(!region){drop(k);continue}if(hidden){drop(k);delete region.dataset.idleLive;continue}const live=region.querySelector('video.local-output-video,video.local-camera-video,video.local-game-video'),usable=usableLiveVideo(live),choice=region.dataset.idleChoice||'default';region.dataset.idleLive=usable?'usable':'unusable';if(usable||choice==='off'){drop(k);region.dataset.idleState=usable?'live':'off';continue}if(entry&&(entry.region!==region||entry.choice!==choice))drop(k);if(!entries.has(k)){const e={region,choice,video:null,url:null,timer:null};entries.set(k,e);region.dataset.idleState='loading';void load(k,e)}else{const e=entries.get(k);if(e.video&&region.dataset.idleState==='ready'){if(motion?.matches&&!e.video.paused)e.video.pause();else if(!motion?.matches&&e.video.paused)void e.video.play().catch(()=>{if(current(k,e)){clearVideo(e);region.dataset.idleState='error'}})}}}}
 const timer=setInterval(sync,250);function dispose(){if(disposed)return;disposed=true;clearInterval(timer);for(const k of regions)drop(k);window.removeEventListener('pagehide',dispose)}window.addEventListener('pagehide',dispose,{once:true});sync();return{sync,dispose};
}
