import platform from './platform.mjs';
import {celebrate,shouldCelebrate,publishedCatchEvents,positionCatch,createPopupQueue,syncStartingMedia,syncStartingCountdown,setStartingAudio} from './effects.mjs';
import {cleanState,scenes,holdingScenes} from './model.mjs';
import {renderStage,fit} from './render.mjs';
import {mountLocalOutput} from './local-output.mjs';
const wrap=document.querySelector('#output'),stage=document.querySelector('#stage'),scene=new URLSearchParams(location.search).get('scene');
const local=mountLocalOutput({desktop:platform.desktop,stage});
// An explicit gesture is required when a browser rejects audible autoplay. Native encoder audio is independently routed.
const unlock=document.createElement('button');unlock.type='button';unlock.id='starting-output-audio';unlock.textContent='Enable scene music';unlock.hidden=true;document.body.append(unlock);
function updateAudioUnlock(){unlock.hidden=local.native||!['starting','intermission'].includes(stage.dataset.scene)||stage.dataset.startingAudio!=='blocked'}
stage.addEventListener('kd-starting-media-status',updateAudioUnlock);unlock.onclick=()=>void setStartingAudio(stage,true);
const params=new URLSearchParams(location.search),fillEmpty=params.get('transparent')!=='1'&&(!platform.desktop||params.get('filled')==='1');
let revision=-1,instance='',previous=null,activeLayout=null;const popups=createPopupQueue(wrap);
const events=platform.events(true);
events.onerror=()=>{previous=null;popups.cancel()};
events.onmessage=e=>{try{const d=JSON.parse(e.data);if(d.instance===instance&&d.revision<revision)return;const s=cleanState(d.state);instance=d.instance||'';revision=d.revision;renderStage(stage,s,false,'',scenes.includes(scene)?scene:s.scene,false,fillEmpty);syncStartingMedia(stage,local.native);syncStartingCountdown(stage,s.startingCountdown);local.attach();fit(wrap,stage);activeLayout=s.layouts[scenes.includes(scene)?scene:s.scene];const current={instance,revision,shiny:s.shiny,enabled:s.decor.celebrate,catchEnabled:s.decor.catchAlerts,catchEvent:s.catchEvent,catchBatch:s.catchBatch,holding:holdingScenes.includes(scenes.includes(scene)?scene:s.scene)};popups.update({instance,scene:scenes.includes(scene)?scene:s.scene,enabled:current.catchEnabled,holding:current.holding,theme:s.theme,layout:activeLayout,settings:s.decor.popups});const named=publishedCatchEvents(previous,current);for(const event of named)popups.push(event);if(!named.length&&!current.holding&&shouldCelebrate(previous,current))celebrate(wrap,s.theme);previous=current;document.documentElement.dataset.revision=String(revision);document.documentElement.dataset.outputTheme=s.theme.style}catch(err){console.error(err)}};
new ResizeObserver(()=>{fit(wrap,stage);positionCatch(wrap,activeLayout)}).observe(wrap);

// Only the isolated development server exposes this endpoint.
if(platform.desktop){let devInstance='';const check=async()=>{try{const r=await platform.request('/api/dev-version');if(r.status===404)return false;if(!r.ok)return true;const d=await r.json();if(devInstance&&devInstance!==d.instance){location.reload();return false}devInstance=d.instance;return true}catch{return true}};void (async()=>{if(!await check())return;const timer=setInterval(async()=>{if(!await check())clearInterval(timer)},2500);window.addEventListener('pagehide',()=>clearInterval(timer),{once:true})})()}
