import platform from './platform.mjs';
import {FRONTEND_BUILD,APP_VERSION} from './diagnostics.mjs';
import {celebrate,shouldCelebrate,publishedCatchEvents,positionCatch,createPopupQueue,syncStartingMedia,syncStartingCountdown,setStartingAudio} from './effects.mjs';
import {cleanCatchEvent,cleanState,scenes,holdingScenes} from './model.mjs';
import {renderStage,fit} from './render.mjs';
import {warmHoldingPresets} from './holding-presets.mjs';
import {programPresentation} from './program-live-state.mjs';
import {mountLocalOutput} from './local-output.mjs';
const wrap=document.querySelector('#output'),stage=document.querySelector('#stage'),scene=new URLSearchParams(location.search).get('scene');
const params=new URLSearchParams(location.search);
const hasLocalMedia=!!window.opener&&/^#local-media=[0-9a-f-]{36}$/i.test(location.hash);
const root=document.documentElement;root.dataset.frontendBuild=FRONTEND_BUILD;root.dataset.outputConnection='waiting';
const {fillEmpty,view:initialView}=programPresentation(params,{desktop:platform.desktop,hasLocalMedia});
// The view is presentation-only. Neither switching views nor hiding controls grants audio permission.
function setOutputView(view,remember=true){
 if(!['clean','monitor'].includes(view)||view==='monitor'&&document.body.classList.contains('kd-browser-recording'))return false;
 root.dataset.outputView=view;
 if(view==='clean'&&document.activeElement?.closest('.local-output-controls,#starting-output-audio'))document.activeElement.blur();
 if(remember){const url=new URL(location.href);url.searchParams.set('view',view);try{history.replaceState(history.state,'',url.href)}catch{}}
 return true;
}
window.kdSetOutputView=view=>setOutputView(view);
setOutputView(initialView,false);
document.addEventListener('keydown',event=>{
 if(event.key.toLowerCase()!=='h'||event.repeat||event.ctrlKey||event.altKey||event.metaKey||event.shiftKey||event.target?.closest?.('input,textarea,select,[contenteditable=true]')||document.body.classList.contains('studio-recording'))return;
 event.preventDefault();setOutputView(root.dataset.outputView==='clean'?'monitor':'clean');
});
const local=mountLocalOutput({desktop:platform.desktop,stage});
// An explicit gesture is required when a browser rejects audible autoplay. Native encoder audio is independently routed.
const unlock=document.createElement('button');unlock.type='button';unlock.id='starting-output-audio';unlock.textContent='Enable scene music';unlock.title='Enable scene music in monitor view. Press H to hide output controls.';unlock.hidden=true;document.body.append(unlock);
function updateAudioUnlock(){unlock.hidden=local.native||!['starting','intermission'].includes(stage.dataset.scene)||stage.dataset.startingAudio!=='blocked'}
stage.addEventListener('kd-starting-media-status',updateAudioUnlock);unlock.onclick=()=>void setStartingAudio(stage,true);
let revision=-1,instance='',previous=null,activeLayout=null;const popups=createPopupQueue(wrap);
let catchInstance='',catchReceived=0,catchQueued=0,catchDropped=0,catchRendered=0;
const surface=hasLocalMedia?'program':'overlay',pendingDelivery=new Map(),painted=new Set(),deliveredLocally=new Set();
let receiptTimer=null;
function reportRender(id){
 painted.add(id);
 const send=async()=>{
  let again=false;
  for(const id of painted){
   try{
    const r=await platform.request('/api/program-rendered',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,surface}),signal:AbortSignal.timeout(2000)});
    if(r.ok||[400,404].includes(r.status))painted.delete(id);else again=true;
   }catch{again=true}
  }
  receiptTimer=again?setTimeout(()=>void send(),800):null;
 };
 if(receiptTimer===null){receiptTimer=setTimeout(()=>void send(),0)}
}
function tryDeliver(){
 for(const [id,e] of pendingDelivery){
  if(deliveredLocally.has(id)||Date.now()-e.at>120000){pendingDelivery.delete(id);continue;}
  if(popups.push({...e,fromLive:true})){
   catchReceived++;catchQueued++;
  }
 }
}
function receiveDeliveries(rows){
 pendingDelivery.clear();
 for(const r of Array.isArray(rows)?rows:[]){
  const e=cleanCatchEvent(r.event);
  if(e?.deliveryVersion===1&&e.kind&&!r.rendered?.includes(surface)&&!deliveredLocally.has(e.id))pendingDelivery.set(e.id,e);
 }
 tryDeliver();
}
const seenCatches=new Set();
function rememberCatch(id){
 if(seenCatches.has(id))return false;
 seenCatches.add(id);
 if(seenCatches.size>256)seenCatches.delete(seenCatches.values().next().value);
 return true;
}
wrap.addEventListener('kd-motion-play',e=>{
 const popup=e.detail?.popup;
 if(popup?.dataset.liveCapture!=='true')return;
 if(popup.dataset.deliveryVersion!=='1'){catchRendered++;return;}
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  const rect=popup.getBoundingClientRect();
  if(!popup.isConnected||!rect.width||!rect.height||getComputedStyle(popup).visibility==='hidden'){deliveredLocally.delete(popup.dataset.eventId);return;}
  const id=popup.dataset.eventId;
  if(deliveredLocally.has(id))return;
  deliveredLocally.add(id);pendingDelivery.delete(id);
  if(deliveredLocally.size>256)deliveredLocally.delete(deliveredLocally.values().next().value);
  catchRendered++;reportRender(id);
 }));
});
const retryDelivery=setInterval(tryDeliver,450);
window.addEventListener('pagehide',()=>clearInterval(retryDelivery),{once:true});
function applyLiveCatches(d){
 const baseline=catchInstance!==instance;
 if(baseline){catchInstance=instance;seenCatches.clear()}
 const rows=Array.isArray(d.liveCatches)?d.liveCatches.slice(-6):[];
 for(const raw of rows){
  const e=cleanCatchEvent(raw);
  if(!e?.kind||(e.kind==='caught'&&e.assumedCaught!==true)||!rememberCatch(e.id)||baseline)continue;
  catchReceived++;
  if(popups.push({...e,fromLive:true}))catchQueued++;else catchDropped++;
 }
}
window.kdProgramHealth=()=>({build:FRONTEND_BUILD,version:APP_VERSION,connection:root.dataset.outputConnection,revision:root.dataset.revision??null,scene:stage.dataset.scene||'unknown',view:root.dataset.outputView,holding:{state:stage.dataset.startingState||'off',source:stage.dataset.startingSource||'',attempt:Number(stage.dataset.startingAttempt)||0,audio:stage.dataset.startingAudio||'off'},media:window.kdLocalMediaHealth?.()||null,recording:window.kdBrowserRecordingInfo?.()||null,catchReceived,catchQueued,catchDropped,catchRendered});
let audienceProgram=null;if(platform.twitch)void import('./twitch-panel.mjs').then(m=>{audienceProgram=m.mountAudienceProgram(stage,()=>root.dataset.outputConnection==='connected',platform.request)});
let preloaded=false;const events=platform.events(true);
events.onerror=()=>{root.dataset.outputConnection='disconnected';previous=null;pendingDelivery.clear();audienceProgram?.clear()};
events.onmessage=e=>{try{const d=JSON.parse(e.data);if(d.instance===instance&&d.revision<revision)return;const s=cleanState(d.state);if(!preloaded){preloaded=true;void warmHoldingPresets(['starting-soon','be-right-back'].filter(k=>k==='starting-soon'?s.decor.startingMedia:s.decor.intermissionMedia))}instance=d.instance||'';revision=d.revision;renderStage(stage,s,false,'',scenes.includes(scene)?scene:s.scene,false,fillEmpty,typeof d.state.linkWidgetText==='string'&&d.state.linkWidgetText.length<=180?d.state.linkWidgetText:'');syncStartingMedia(stage,local.native);syncStartingCountdown(stage,s.startingCountdown);local.attach();fit(wrap,stage);activeLayout=s.layouts[scenes.includes(scene)?scene:s.scene];const current={instance,revision,shiny:s.shiny,enabled:s.decor.celebrate,catchEnabled:s.decor.catchAlerts,catchEvent:s.catchEvent,catchBatch:s.catchBatch,holding:holdingScenes.includes(scenes.includes(scene)?scene:s.scene)};popups.update({instance,scene:scenes.includes(scene)?scene:s.scene,enabled:current.catchEnabled,holding:current.holding,theme:s.theme,layout:activeLayout,settings:s.decor.popups});const named=publishedCatchEvents(previous,current);applyLiveCatches(d);receiveDeliveries(d.delivery);for(const event of named)if(rememberCatch(event.id))popups.push(event);if(!named.length&&!current.holding&&shouldCelebrate(previous,current))celebrate(wrap,s.theme);previous=current;root.dataset.outputConnection='connected';document.documentElement.dataset.revision=String(revision);document.documentElement.dataset.outputTheme=s.theme.style;audienceProgram?.apply()}catch(err){root.dataset.outputConnection='render-error';audienceProgram?.clear();console.error(err)}};
new ResizeObserver(()=>{fit(wrap,stage);positionCatch(wrap,activeLayout)}).observe(wrap);

// Only the isolated development server exposes this endpoint.
if(platform.desktop){let devInstance='';const check=async()=>{try{const r=await platform.request('/api/dev-version');if(r.status===404)return false;if(!r.ok)return true;const d=await r.json();if(devInstance&&devInstance!==d.instance){location.reload();return false}devInstance=d.instance;return true}catch{return true}};void (async()=>{if(!await check())return;const timer=setInterval(async()=>{if(!await check())clearInterval(timer)},2500);window.addEventListener('pagehide',()=>clearInterval(timer),{once:true})})()}
