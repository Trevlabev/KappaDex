import confetti from './vendor-confetti.mjs';
import platform from './platform.mjs';
import {readBundledHoldingClip} from './holding-presets.mjs';
import {cleanPopupSettings,popupKind,popupText,popupSpecs,cleanCatchBatch,cleanCatchEvent,cleanStartingCountdown,startingRemainingMs,startingClockText} from './model.mjs';

// An initial snapshot, reconnect, skipped revision or counter reset is never a celebration.
export function shouldCelebrate(previous,next){
 return !!(previous&&next&&previous.instance&&previous.instance===next.instance&&
 Number.isSafeInteger(previous.revision)&&Number.isSafeInteger(next.revision)&&next.revision===previous.revision+1&&
 previous.enabled===true&&next.enabled===true&&Number.isSafeInteger(previous.shiny)&&Number.isSafeInteger(next.shiny)&&next.shiny>previous.shiny);
}
export function celebrate(container,theme){
 if(!container||container.clientWidth<1||container.clientHeight<1||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return false;
 if(container.querySelector(':scope > .kd-celebration'))return false;
 const canvas=document.createElement('canvas');
 canvas.className='kd-celebration';canvas.setAttribute('aria-hidden','true');
 canvas.width=Math.min(1920,container.clientWidth);canvas.height=Math.min(1080,container.clientHeight);
 container.append(canvas);
 const fire=confetti.create(canvas,{resize:false,useWorker:false,disableForReducedMotion:true});
 const colors=[theme.accent,theme.foreground,theme.style==='emerald-signal'?'#C9A247':'#ffffff'].filter(x=>/^#[0-9a-f]{6}$/i.test(x||''));
 let timer;
 const finish=()=>{clearTimeout(timer);fire.reset();canvas.remove()};
 try{
  timer=setTimeout(finish,5000);
  Promise.resolve(fire({particleCount:theme.style==='emerald-signal'?32:80,spread:theme.style==='emerald-signal'?55:85,startVelocity:theme.style==='emerald-signal'?20:30,gravity:.9,ticks:theme.style==='emerald-signal'?105:140,origin:{x:.5,y:.45},colors,disableForReducedMotion:true})).then(finish,finish);
  return true;
 }catch{finish();return false}
}

// A catch is a named, explicitly published event, not a party edit or an initial snapshot.
export function publishedCatchEvents(previous,next,now=Date.now()){
 if(!previous||!next||!previous.instance||!(previous.instance===next.instance||previous.instance==='lite-v1'&&previous.revision===0&&next.revision===1&&!!next.instance)||!Number.isSafeInteger(previous.revision)||next.revision!==previous.revision+1||next.catchEnabled!==true||next.holding)return [];
 const old=new Set([...cleanCatchBatch(previous.catchBatch),cleanCatchEvent(previous.catchEvent)].filter(Boolean).map(e=>e.id));
 const seen=new Set(),events=[...cleanCatchBatch(next.catchBatch),cleanCatchEvent(next.catchEvent)].filter(Boolean);
 return events.filter(e=>{if(old.has(e.id)||seen.has(e.id)||now-e.at< -5000||now-e.at>120000)return false;seen.add(e.id);return true});
}
export function shouldShowCatch(previous,next,now=Date.now()){return publishedCatchEvents(previous,next,now).length>0}
// Canonical 1920×1080 geometry. Camera/chat/party are protected; game can
// host a modest transparent alert. If no safe full-sized zone, use a compact
// text-only header/footer message rather than obscure a creator's face.
const valid=r=>r?.visible&&['x','y','w','h'].every(k=>Number.isFinite(r[k]))&&r.w>0&&r.h>0;
const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const inside=r=>r.x>=0&&r.y>=0&&r.x+r.w<=1920&&r.y+r.h<=1080;
export function catchPlacement(layout,options={}){
 const blocks=Object.entries(layout||{}).filter(([,r])=>valid(r));
 const protectedRects=blocks.filter(([k])=>k!=='game').map(([,r])=>r);
 const game=layout?.game, size=Math.max(.75,Math.min(1.25,(Number(options.size)||100)/100)),w=Math.round(560*size),h=Math.round(222*size),pad=28;
 const safe=r=>inside(r)&&protectedRects.every(b=>!overlap(r,b));
 if(valid(game)&&game.w>=w+2*pad&&game.h>=h+2*pad){
  const positions={'top-right':[game.x+game.w-w-pad,game.y+pad],'center-top':[game.x+(game.w-w)/2,game.y+pad],'top-left':[game.x+pad,game.y+pad],'bottom-right':[game.x+game.w-w-pad,game.y+game.h-h-pad],'bottom-center':[game.x+(game.w-w)/2,game.y+game.h-h-pad],'bottom-left':[game.x+pad,game.y+game.h-h-pad]};const order=[options.anchor,...Object.keys(positions)].filter((k,i,a)=>positions[k]&&a.indexOf(k)===i);for(const k of order){const [x,y]=positions[k];
   const r={x,y,w,h,compact:false};if(safe(r))return r;
  }
 }
 // Prefer empty composition space (not another capture or existing graphics).
 for(const y of [120,360,600,780])for(const x of [1332,680,28]){
  const r={x,y,w,h,compact:false};if(safe(r)&&blocks.every(([,b])=>!overlap(r,b)))return r;
 }
 // Compact typography-only fallback on a graphic rail. Never overlap capture.
 const captures=blocks.filter(([k])=>['game','camera','chat','party'].includes(k)).map(([,r])=>r);
 for(const rail of [layout?.footer,layout?.header]){
  if(!valid(rail)||rail.w<320||rail.h<38)continue;
  const width=Math.min(640,rail.w-24),height=Math.min(76,rail.h-4);
  const r={x:rail.x+(rail.w-width)/2,y:rail.y+(rail.h-height)/2,w:width,h:height,compact:true};
  if(inside(r)&&captures.every(b=>!overlap(r,b)))return r;
 }
 return null;
}
export function positionCatch(container,layout){
 const popup=container?.querySelector(':scope > .kd-catch');if(!popup)return false;
 const rect=catchPlacement(layout,{size:Number(popup.dataset.size),anchor:popup.dataset.anchor}),stage=container.querySelector('#stage');
 if(!rect||!stage){popup.remove();return false}
 const a=stage.getBoundingClientRect(),b=container.getBoundingClientRect(),scale=a.width/1920;
 if(!(scale>0)){popup.remove();return false}
 popup.dataset.compact=String(rect.compact);const z=rect.compact?1:rect.w/560;
 Object.assign(popup.style,{left:(a.left-b.left-container.clientLeft+rect.x*scale)+'px',top:(a.top-b.top-container.clientTop+rect.y*scale)+'px',width:(rect.w/z)+'px',height:(rect.h/z)+'px',transform:'scale('+(scale*z)+')'});
 return true;
}

// Device-local production clips. No asset bytes in project JSON or public output state.
const MOTION_LIMIT=16*1024*1024;
function clipStore(mode,op){
 return new Promise((resolve,reject)=>{if(!globalThis.indexedDB)return reject(Error('Local animation storage unavailable'));const request=indexedDB.open('kappadex-motion-v1',1);
 request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('clips'))request.result.createObjectStore('clips')};
 request.onerror=()=>reject(request.error);request.onsuccess=()=>{const db=request.result;let value;try{const tx=db.transaction('clips',mode),r=op(tx.objectStore('clips'));r.onsuccess=()=>value=r.result;tx.oncomplete=()=>{db.close();resolve(value)};tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||Error('Animation storage failed'))}}catch(e){db.close();reject(e)}}});
}
const motionURL=kind=>'/api/motion?kind='+encodeURIComponent(kind);
export async function motionClipStatus(kind){if(platform.desktop){const r=await platform.request(motionURL(kind)+'&status=1');if(!r.ok)throw Error('Animation storage unavailable');return (await r.json()).available}return !!(await clipStore('readonly',s=>s.getKey(kind)))}
export async function readMotionClip(kind){if(platform.desktop){if(!await motionClipStatus(kind))return null;const r=await platform.request(motionURL(kind));if(!r.ok)throw Error('Animation unavailable');return r.blob()}return (await clipStore('readonly',s=>s.get(kind)))||null}
export async function saveMotionClip(kind,file){if(!file||file.size<32||file.size>MOTION_LIMIT)throw Error('Choose a WebM no larger than 16 MB.');const signature=Array.from(new Uint8Array(await file.slice(0,4).arrayBuffer())).join(',');if(signature!=='26,69,223,163')throw Error('Invalid WebM signature.');
 const clip=new Blob([file],{type:'video/webm'});const url=URL.createObjectURL(clip);
 let metadata;try{metadata=await new Promise((resolve,reject)=>{const video=document.createElement('video');const finish=error=>{const info={width:video.videoWidth,height:video.videoHeight,duration:Number.isFinite(video.duration)?video.duration:null};clearTimeout(timer);video.onloadedmetadata=video.onerror=null;video.removeAttribute('src');video.load();error?reject(error):resolve(info)};const timer=setTimeout(()=>finish(Error('Animation metadata could not be decoded.')),5000);video.onloadedmetadata=()=>{if(!video.videoWidth||!video.videoHeight||video.videoWidth>2048||video.videoHeight>2048||Number.isFinite(video.duration)&&(video.duration<.2||video.duration>(['starting-soon','be-right-back'].includes(kind)?180:20)))finish(Error('Use a 0.2–'+(['starting-soon','be-right-back'].includes(kind)?180:20)+' second video, no larger than 2048 × 2048.'));else finish()};video.onerror=()=>finish(Error('Browser could not decode the WebM.'));video.preload='metadata';video.src=url})}finally{URL.revokeObjectURL(url)}
 if(platform.desktop){const r=await platform.request(motionURL(kind),{method:'PUT',headers:{'Content-Type':'video/webm'},body:clip});if(!r.ok)throw Error((await r.json()).error||'Could not store animation')}else await clipStore('readwrite',s=>s.put(clip,kind));return metadata;
}
export async function removeMotionClip(kind){if(platform.desktop){const r=await platform.request(motionURL(kind),{method:'DELETE'});if(!r.ok)throw Error('Could not remove animation')}else await clipStore('readwrite',s=>s.delete(kind))}
function playProductionClip(popup,icon,kind,duration,started){
 if(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches||popup.dataset.compact==='true')return;
 void (async()=>{let url,video;const dispose=()=>{if(video){video.pause();video.removeAttribute('src');video.load();video.remove()}if(url)URL.revokeObjectURL(url);delete icon.dataset.media};
 try{const clip=await readMotionClip(kind);if(!clip||!popup.isConnected||performance.now()-started>duration*.5)return;
 url=URL.createObjectURL(clip);video=document.createElement('video');video.className='kd-production-motion';video.muted=true;video.playsInline=true;video.autoplay=false;video.preload='auto';
 video.addEventListener('loadedmetadata',()=>{if(Number.isFinite(video.duration)&&video.duration>0){video.playbackRate=Math.max(.1,Math.min(8,video.duration/(duration/1000)));video.currentTime=Math.min(video.duration-.01,Math.max(0,(performance.now()-started)/duration*video.duration))}void video.play().catch(dispose)},{once:true});
 video.addEventListener('playing',()=>{if(popup.isConnected)icon.dataset.media='playing';else dispose()},{once:true});
 video.addEventListener('error',dispose,{once:true});icon.append(video);video.src=url;
 setTimeout(dispose,Math.max(0,duration-(performance.now()-started))+80);
 }catch{dispose()}})();
}

export function showCatch(container,event,theme,layout,settings){
 const started=performance.now();
 const kind=popupKind(event),cfg=cleanPopupSettings(settings)[kind];if(!container||!event?.name||!cfg.enabled||!catchPlacement(layout,cfg))return false;
 container.querySelector(':scope > .kd-catch')?.remove();
 const popup=document.createElement('div');popup.className='kd-catch';popup.setAttribute('role','status');
 const accent=/^#[0-9a-f]{6}$/i.test(theme?.accent||'')?theme.accent:'#77e6c3';
 popup.dataset.kind=kind;if(event.id)popup.dataset.eventId=event.id;popup.dataset.shiny=String(event.shiny===true);popup.dataset.theme=theme?.style==='emerald-signal'?'emerald-signal':'standard';popup.dataset.size=String(cfg.size);popup.dataset.anchor=cfg.anchor;popup.style.setProperty('--catch-accent',accent);popup.style.setProperty('--event-color',cfg.color);popup.style.setProperty('--event-duration',cfg.duration+'ms');popup.style.setProperty('--ring-delay',Math.round(cfg.duration*(kind==='caught'?.5625:.12))+'ms');popup.style.setProperty('--ring-duration',Math.round(cfg.duration*.13)+'ms');popup.style.setProperty('--reveal-delay',Math.round(cfg.duration*(kind==='caught'?.59375:.12))+'ms');popup.style.setProperty('--reveal-duration',Math.round(cfg.duration*.06)+'ms');
 const icon=document.createElement('div');icon.className='kd-catch-visual';icon.setAttribute('aria-hidden','true');
 // Original procedural fallback, with closed-shell confirmation and runtime identity.
 const colors={'Poké Ball':'#d85a57','Great Ball':'#426dbb','Ultra Ball':'#34393d','Master Ball':'#9162b1','Premier Ball':'#f5efe5','Friend Ball':'#7ab15e','Luxury Ball':'#4b3937','Quick Ball':'#e6c759','Dusk Ball':'#3d7059','Heal Ball':'#eeb1c5','Dive Ball':'#6ccde1','Net Ball':'#4f9da5','Repeat Ball':'#cf7863','Timer Ball':'#bfc1c6','Beast Ball':'#417ea9','Love Ball':'#dc8eb7','Dream Ball':'#ad83c4','Safari Ball':'#848e5b','Sport Ball':'#e0753c','Level Ball':'#e5b345','Lure Ball':'#459cae','Moon Ball':'#4b567c','Heavy Ball':'#646d84','Fast Ball':'#ed9e35','Nest Ball':'#a9bd67','Cherish Ball':'#b74b62','Park Ball':'#e9c977'};
 popup.style.setProperty('--capture-ball',colors[event.ball]||'#d85a57');
 icon.innerHTML='<span class="kd-catch-ring"></span><svg class="kd-catch-token" viewBox="0 0 120 120" aria-hidden="true"><path d="M10 60a50 50 0 0 0 100 0Z" fill="#fff8e7" stroke="#142126" stroke-width="6"/><g class="kd-capture-upper"><path d="M10 60a50 50 0 0 1 100 0Z" fill="var(--capture-ball)" stroke="#142126" stroke-width="6"/><path d="M29 35q12-15 28-14" stroke="#fff" stroke-opacity=".72" stroke-width="5" stroke-linecap="round" fill="none"/></g><g class="kd-capture-lock"><path d="M10 60h100" stroke="#142126" stroke-width="8"/><circle cx="60" cy="60" r="16" fill="#142126"/><circle class="kd-catch-latch" cx="60" cy="60" r="10" fill="#fff8e7"/></g></svg>';
 if(kind!=='caught'){const glyphs={encountered:'<circle cx="60" cy="60" r="37"/><path d="M86 86l22 22M60 35v50M35 60h50"/>',shiny:'<path d="M60 9l13 36 38 15-38 13-13 38-13-38-38-13 38-15z"/>',fainted:'<path d="M60 102L15 58Q-1 18 31 17Q49 17 60 37Q71 17 89 17Q121 18 105 58Z"/><path d="M60 37L44 55l25 9-15 19"/>',evolved:'<circle cx="60" cy="60" r="28"/><path d="M60 8v14M60 98v14M8 60h14M98 60h14M23 23l10 10M87 87l10 10M97 23L87 33M33 87L23 97"/>','level-up':'<path d="M22 55l38-35 38 35M22 87l38-35 38 35"/>',hatched:'<path d="M60 9C36 9 15 51 15 76c0 43 90 43 90 0C105 51 84 9 60 9Z"/><path d="M18 65l27-10 14 13 14-20 29 14"/>',recovered:'<path d="M47 15h26v32h32v26H73v32H47V73H15V47h32z"/>',escaped:'<path d="M12 25h60v70H12M46 60h65M88 37l23 23-23 23"/>'};icon.innerHTML='<span class="kd-catch-ring"></span><svg class="kd-event-glyph" viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">'+(glyphs[kind]||({deposited:'<rect x="21" y="22" width="78" height="76" rx="8"/><path d="M60 9v61m-18-18 18 18 18-18M37 88h46"/>',withdrawn:'<rect x="21" y="22" width="78" height="76" rx="8"/><path d="M60 85V25m-18 18 18-18 18 18"/>',swapped:'<path d="M16 39h88L81 16M104 39 81 62M104 82H16l23-23M16 82l23 23"/>','party-entry':'<path d="M60 16v88M16 60h88"/><circle cx="60" cy="60" r="43"/>',badge:'<path d="m60 10 30 15 15 35-15 35-30 15-30-15-15-35 15-35Z"/><path d="m39 60 14 14 29-29"/>',memorial:'<path d="M60 103V20M36 44h48"/><circle cx="60" cy="60" r="45"/>',gift:'<rect x="20" y="43" width="80" height="60" rx="5"/><path d="M60 43v60M14 43h92M60 43C15 43 22 10 45 18l15 25c45 0 38-33 15-25Z"/>',trade:'<path d="M16 40h88l-20-20M104 40 84 60M104 80H16l20-20M16 80l20 20"/>',starter:'<path d="m60 9 14 36 37 15-37 14-14 37-14-37-37-14 37-15Z"/>',damaged:'<path d="M67 12 28 65h27l-4 43 41-58H65Z"/>',status:'<circle cx="60" cy="60" r="44"/><path d="M60 31v35M60 88h.1"/>'})[kind]||glyphs.encountered)+'</svg>'}
 for(let i=0;i<Math.min(20,(theme?.style==='emerald-signal'?Math.min(cfg.particles,8):cfg.particles)+(event.shiny===true?4:0));i++){const star=document.createElement('span');star.className='kd-catch-star';const angle=(i*36+12)*Math.PI/180;star.style.setProperty('--dx',Math.round(Math.cos(angle)*(72+(i%3)*12))+'px');star.style.setProperty('--dy',Math.round(Math.sin(angle)*(53+(i%3)*8))+'px');star.style.setProperty('--delay',Math.round(cfg.duration*((kind==='caught'?.5625:.14)+(i%3)*.0125))+'ms');star.style.setProperty('--star-size',(9+i%3*4)+'px');icon.append(star)}
 const copy=document.createElement('strong');copy.className='kd-catch-copy';const name=String(event.name).trim().slice(0,48);copy.textContent=popupText(kind,name)+(kind==='caught'&&event.shiny===true?' ✦':'');copy.style.setProperty('--catch-font',name.length>26?'28px':name.length>18?'35px':'46px');
 const identity=document.createElement('div');identity.className='kd-catch-identity';
 if(typeof event.image==='string'&&event.image.length<=120000&&/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(event.image)){
  const art=document.createElement('span');art.className='kd-catch-pokemon'+(event.artFrames===2?' strip':'');const img=document.createElement('img');img.src=event.image;img.alt='';art.append(img);identity.append(art);
 }
 identity.append(copy);popup.append(icon,identity);container.append(popup);
 if(!positionCatch(container,layout))return false;
 playProductionClip(popup,icon,kind,cfg.duration,started);
 container.dispatchEvent(new CustomEvent('kd-motion-play',{bubbles:true,detail:{kind,duration:cfg.duration,started,popup,shiny:event.shiny===true}}));
 setTimeout(()=>popup.remove(),cfg.duration);return true;
}

// A bounded FIFO on each published output; the operator still queues one event per publish.
export function createPopupQueue(container){
 let pending=[],timer=0,current=null,context=null;
 function cancel(){clearTimeout(timer);timer=0;pending=[];current=null;container.querySelector(':scope > .kd-catch')?.remove()}
 function drain(){if(current||!context||!context.enabled||context.holding)return;while(pending.length){const event=pending.shift(),cfg=cleanPopupSettings(context.settings)[popupKind(event)];if(!cfg.enabled||Date.now()-event.at>120000)continue;if(showCatch(container,event,context.theme,context.layout,context.settings)){current=event;timer=setTimeout(()=>{current=null;timer=0;drain()},cfg.duration+80);return}}}
 function update(next){if(context&&(context.scene!==next.scene||context.instance!==next.instance&&context.instance!=='lite-v1'))cancel();context=next;if(!next.enabled||next.holding){cancel();return}if(current&&!cleanPopupSettings(next.settings)[popupKind(current)].enabled){cancel();return}positionCatch(container,next.layout);drain()}
 return {update,cancel,get active(){return !!current||pending.length>0},push(event){if(!context?.enabled||context.holding||!cleanPopupSettings(context.settings)[popupKind(event)].enabled)return false;if(pending.length>=5)return false;pending.push(event);drain();return true}};
}

// A private, full-screen starting-soon clip can contain its own stereo music.
// Its lifetime is tied to the selected/published scene, not to state revisions.
const startingMedia=new WeakMap();
function reportStarting(stage,state,audio='off',detail=''){stage.dataset.startingState=state;stage.dataset.startingAudio=audio;stage.dataset.startingError=detail;stage.dispatchEvent(new Event('kd-starting-media-status'))}
export async function setStartingAudio(stage,enabled){
 const current=startingMedia.get(stage),v=current?.video;if(!v||current.disposed||v.hidden)return false;
 v.muted=!enabled;
 try{await v.play();if(current.disposed)return false;reportStarting(stage,'playing',enabled?'on':'muted');return true}
 catch{if(current.disposed)return false;v.muted=true;void v.play().catch(()=>{});reportStarting(stage,'playing',enabled?'blocked':'muted');return false}
}
export function syncStartingMedia(stage,silent=true){
 const scene=stage.dataset.scene,kind=scene==='starting'?'starting-soon':scene==='intermission'?'be-right-back':'',active=!!kind&&stage.dataset.startingMedia==='true',key=kind+'|'+(stage.dataset.startingMediaRevision||'');let current=startingMedia.get(stage);
 if(!active||current&&(current.key!==key||current.silent!==silent)){
  if(current){startingMedia.delete(stage);current.dispose();stage.dispatchEvent(new Event('kd-starting-media'))}current=null;
 }
 if(!active){const status=kind?'disabled':'off';if(stage.dataset.startingState!==status)reportStarting(stage,status);return}
 if(current){if(!current.disposed&&current.video&&current.video.parentNode!==stage)stage.append(current.video);if(!current.disposed&&current.label&&current.label.parentNode!==stage)stage.append(current.label);if(!current.retryAt||Date.now()<current.retryAt)return;startingMedia.delete(stage);current.dispose()}
 current={key,silent,video:null,disposed:false,retryAt:0,dispose(){this.disposed=true;if(this.video){this.video.pause();this.video.removeAttribute('src');this.video.load();this.video.remove()}this.label?.remove();if(this.url)URL.revokeObjectURL(this.url)}};
 startingMedia.set(stage,current);reportStarting(stage,'loading');
 const fail=(state,detail='')=>{if(current.disposed)return;current.dispose();current.retryAt=Date.now()+1500;reportStarting(stage,state,'off',detail);stage.dispatchEvent(new Event('kd-starting-media'))};
 void (async()=>{try{
  let blob=null;try{blob=await readMotionClip(kind)}catch{}if(current.disposed)return;const source=blob?'local':'bundled';if(!blob)blob=await readBundledHoldingClip(kind);if(current.disposed)return;if(!blob){fail('missing');return}
  const v=document.createElement('video');current.video=v;current.url=URL.createObjectURL(blob);v.className='kd-starting-media';v.dataset.startingMedia='true';v.dataset.holdingKind=kind;v.dataset.holdingSource=source;v.loop=true;v.playsInline=true;v.muted=true;v.preload='auto';v.setAttribute('aria-label',kind==='starting-soon'?'Starting soon animation':'Be right back animation');v.hidden=true;
  v.onloadeddata=()=>{if(current.disposed)return;v.hidden=false;if(kind==='be-right-back'&&source==='local'){const label=document.createElement('div');label.className='kd-brb-label';label.dataset.startingMedia='true';label.textContent='BE RIGHT BACK';current.label=label;stage.append(label)}reportStarting(stage,'playing',v.muted?'muted':'on');stage.dispatchEvent(new Event('kd-starting-media'));if(!silent)void setStartingAudio(stage,true)};
  v.onerror=()=>fail('error','Video decoder error '+(v.error?.code||'unknown')+'.');v.src=current.url;stage.append(v);try{await v.play()}catch(e){if(!current.disposed)fail('error','Video playback: '+(e?.name||'unknown error')+'.')}
 }catch(e){fail('error',String(e?.message||'Media loading failed.').slice(0,240))}})();
}
export function refreshStartingMedia(stage,silent=true){const current=startingMedia.get(stage);if(current){startingMedia.delete(stage);current.dispose();stage.dispatchEvent(new Event('kd-starting-media'))}syncStartingMedia(stage,silent)}

// Scene-local presentation. Each output derives time from the same published deadline.
const countdownDisplays=new WeakMap();
export function syncStartingCountdown(stage,value){
 const c=cleanStartingCountdown(value),active=stage.dataset.scene==='starting'&&c.visible;let view=countdownDisplays.get(stage);
 if(!active){if(view){clearInterval(view.interval);view.element.remove();countdownDisplays.delete(stage)}return}
 if(!view){
  const element=document.createElement('div'),label=document.createElement('small'),clock=document.createElement('strong'),status=document.createElement('span');
  element.className='kd-starting-countdown';element.dataset.startingCountdown='true';element.setAttribute('role','timer');element.setAttribute('aria-label','Stream countdown');element.setAttribute('aria-live','off');label.textContent='STARTING SOON';clock.className='kd-countdown-clock';status.className='kd-countdown-label';
  element.append(label,clock,status);stage.append(element);
  view={element,clock,status,value:c,interval:null};countdownDisplays.set(stage,view);
 }
 view.value=c;if(view.element.parentNode!==stage)stage.append(view.element);
 const draw=()=>{if(stage.dataset.scene!=='starting'||!view.value.visible)return;const now=Date.now(),ms=startingRemainingMs(view.value,now),text=startingClockText(view.value,now),label=ms===0?'STARTING SHORTLY':view.value.deadline?'UNTIL THE ADVENTURE':'COUNTDOWN PAUSED';if(view.clock.textContent!==text)view.clock.textContent=text;if(view.status.textContent!==label)view.status.textContent=label;if(ms===0&&view.interval!==null){clearInterval(view.interval);view.interval=null}};
 draw();if(c.deadline&&startingRemainingMs(c)>0&&view.interval===null)view.interval=setInterval(draw,200);
 else if(!c.deadline&&view.interval!==null){clearInterval(view.interval);view.interval=null}
}
