import {defaults,cleanState} from './model.mjs';
const DRAFT_KEY='kappadex-draft-v1';
const RECOVERY_ERROR='Saved draft needs recovery. Original storage is retained; export raw draft recovery data from Saved adventures & recovery before repairing.';
export function createDesktopDraftStore({storage=()=>globalThis.localStorage}={}){
 let blocked=false;
 function loadDraft(){
  if(blocked)throw Error(RECOVERY_ERROR);
  try{const raw=storage().getItem(DRAFT_KEY);if(raw===null)return null;const value=JSON.parse(raw);if(!value||typeof value!=='object'||Array.isArray(value)||typeof value.dirty!=='boolean'||!value.draft)throw Error('Invalid draft');cleanState(value.draft);return value}catch{blocked=true;throw Error(RECOVERY_ERROR)}
 }
 function encodeDraft(value){cleanState(value.draft);return JSON.stringify(value)}
 function saveDraft(value){if(blocked)throw Error(RECOVERY_ERROR);storage().setItem(DRAFT_KEY,encodeDraft(value))}
 return {loadDraft,saveDraft,encodeDraft,recoveryBlocked:()=>blocked,rawDraft:()=>storage().getItem(DRAFT_KEY)};
}
const drafts=createDesktopDraftStore();
function configure(){
 const details=document.querySelector('[data-desk=project] details');if(!details)return;
 const b=document.createElement('button');b.type='button';b.textContent='Export raw draft recovery data';b.onclick=()=>{
  try{const raw=drafts.rawDraft();if(raw===null){b.textContent='No saved draft found';return}const url=URL.createObjectURL(new Blob([raw],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='kappadex-desktop-draft-recovery.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);b.textContent='Export raw draft recovery data'}catch{b.textContent='Unable to read saved draft storage'}
 };details.append(b);
}
export default {
 desktop:true, nativeLink:globalThis.kdNativeLink??null,nativeConduit:globalThis.kdNativeConduit??null,nativeLive:globalThis.kdNativeLive??null, twitch:true, application:'KappaDex Live', initial:defaults, configure,
 request:(url,options)=>fetch(url,options),events:(broadcast=false)=>new EventSource('/api/events'+(broadcast?'?broadcast=1':'')),
 outputUrl:scene=>location.origin+'/overlay'+(scene?'?scene='+encodeURIComponent(scene):''),
 loadDraft:drafts.loadDraft, saveDraft:drafts.saveDraft, encodeDraft:drafts.encodeDraft, rawDraft:drafts.rawDraft, recoveryBlocked:drafts.recoveryBlocked,
 connection:online=>online?'Local server connected':'Disconnected',publishLabel:'Publish output',publishedLabel:'Published output',
 profileLimit:'12 named profiles · 20 adventure backups · 5 checkpoints'
};
