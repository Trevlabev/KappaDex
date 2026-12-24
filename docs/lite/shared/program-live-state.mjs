// An accepted publication is the sole authority. This store projects only
// transient presentation onto it; it never writes Adventure or design data.
import {cleanPokemon,cleanCatchEvent,occupiedPokemon,holdingScenes,onAir} from './model.mjs';
import {programEvent,deliverySurface,deliveryId,DELIVERY_MS,CATCH_ART_BUDGET,withoutCatchArtwork} from './gameplay-delivery.mjs';
import {catchPlacement} from './effects.mjs';
export const PARTY_TTL=5500,CATCH_TTL=6000;
export const samePublication=(a,b)=>a?.instance===b?.instance&&a?.revision===b?.revision;
const failure=(status,reason)=>({status,reason,accepted:false,active:false,changed:false});
const ok=(active=false,changed=false)=>({status:200,accepted:true,active,changed});
const partySignature=p=>JSON.stringify(p);
// Identify the published Adventure from accepted, stable instance links,
 // not a title alone. Require a matching anchor even after a process restart.
export const deliveryScope=(state,legacy)=>({
 label:JSON.stringify([state.title,state.game,state.scene]),
 anchors:[...(state.linkEvidence?.members||[])].filter(p=>!p.unresolvedIdentity).map(p=>p.id).slice(0,12),
 legacy
});
const scoped=(r,pub)=>{
 const current=deliveryScope(pub.state,pub.instance);
 return r.scope.label===current.label&&(r.scope.anchors.length?r.scope.anchors.some(x=>current.anchors.includes(x)):r.scope.legacy===current.legacy);
};
export function createDeliveryJournal(now=Date.now){
 let rows=new Map();
 // Keep the receipt independent from its optional presentation. Only retain
 // a bounded window of thumbnails while a receiver still needs the event.
 function snapshot(){
  const t=now();let budget=CATCH_ART_BUDGET;
  return [...rows.values()].reverse().map(r=>{
   if(!r.event.image)return r;
   if(r.rendered.length===2||t-r.admitted>DELIVERY_MS||r.event.image.length>budget)return {...r,event:withoutCatchArtwork(r.event)};
   budget-=r.event.image.length;return r;
  }).reverse();
 }
 function restore(items){
  rows=new Map();
  for(const x of (Array.isArray(items)?items.slice(-2048):[])){
   const event=programEvent(x?.event);
   if(!event||typeof x.scope?.label!=='string'||x.scope.label.length>400||typeof x.scope.legacy!=='string'||!Array.isArray(x.scope.anchors)||x.scope.anchors.length>12||!Number.isSafeInteger(x.admitted)||!Array.isArray(x.rendered))continue;
   rows.set(event.id,{event,scope:x.scope,admitted:x.admitted,rendered:x.rendered.filter(deliverySurface).slice(0,2)});
  }
 }
 function admit(pub,raw){
  const event=programEvent(raw),t=now();
  if(!event||event.at>t+1000||t-event.at>DELIVERY_MS)return failure(422,'invalid-or-expired-event');
  if(rows.has(event.id)){
   const r=rows.get(event.id);
   return scoped(r,pub)?{...ok(),delivery:r.rendered.includes('program')?'rendered':'admitted'}:failure(409,'adventure-changed');
  }
  if(rows.size>=2048){
   const evict=[...rows].find(([,r])=>r.admitted+DELIVERY_MS<t);
   if(!evict)return failure(429,'catch-buffer-full');
   rows.delete(evict[0]);
  }
  rows.set(event.id,{event,scope:deliveryScope(pub.state,pub.instance),admitted:t,rendered:[]});
  return {...ok(false,true),delivery:'admitted'};
 }
 function acknowledge(pub,id,surface){
  if(!deliveryId(id)||!deliverySurface(surface))return failure(400,'bad-render-receipt');
  const row=rows.get(id);
  if(!row||!scoped(row,pub))return failure(404,'unknown-render-receipt');
  if(row.rendered.includes(surface))return ok();
  row.rendered=[...row.rendered,surface];
  if(row.rendered.length===2)row.event=withoutCatchArtwork(row.event);
  return ok(false,true);
 }
 function live(pub){
  if(holdingScenes.includes(pub.state.scene)||!pub.state.decor.catchAlerts)return [];
  const t=now();
  const available=snapshot().filter(r=>scoped(r,pub)&&t-r.admitted<=DELIVERY_MS&&r.rendered.length<2&&pub.state.decor.popups[r.event.kind]?.enabled);
  const pending=new Set(['program','overlay'].flatMap(role=>available.filter(r=>!r.rendered.includes(role)).slice(0,16)));
  return available.filter(r=>pending.has(r)).map(r=>({event:r.event,rendered:r.rendered.slice()}));
 }
 return {snapshot,restore,admit,acknowledge,live};
}
export function createProgramLiveState(now=Date.now){
 let roster=null,art=null;const receipts=new Map();
 const prune=t=>{for(const [id,r] of receipts)if(t-r.at>120000)receipts.delete(id)};
 const current=(entry,pub,t)=>entry&&samePublication(entry,pub)&&entry.until>t?entry:null;
 function write(pub,body,kind){
  if(!samePublication(body,pub)||pub.revision<1)return failure(409,'revision-changed');
  const t=now(),state=pub.state;
  if(kind==='party'){
   const artOnly=body.mode==='published-art',prior=artOnly?art:roster;
   if(body.party===null){
    if(artOnly)art=null;else roster=null;
    return ok(false,!!current(prior,pub,t));
   }
   if(holdingScenes.includes(state.scene))return failure(409,'holding');
   if(!Array.isArray(body.party)||body.party.length!==6||body.party.some(p=>!p||typeof p!=='object'||Array.isArray(p)))return failure(400,'invalid-party');
   let rows=body.party.map(p=>cleanPokemon({...p,artSource:''})),members=rows.filter(occupiedPokemon);
   const ids=new Set(members.map(p=>p.instanceId));
   if(ids.has('')||ids.size!==members.length)return failure(400,'invalid-identities');
   if(artOnly){
    if(rows.some((p,i)=>p.instanceId!==state.party[i].instanceId))return failure(409,'published-party-changed');
    // Only the missing visual asset can change here. Manual overrides win.
    rows=state.party.map((p,i)=>p.image||!p.instanceId||!rows[i].image?p:{...p,image:rows[i].image,artFrames:rows[i].artFrames});
   }
   const signature=partySignature(rows),changed=current(prior,pub,t)?.signature!==signature;
   const next={instance:pub.instance,revision:pub.revision,until:t+PARTY_TTL,rows,signature};
   if(artOnly)art=next;else roster=next;
   return ok(true,changed);
  }
  const prepared=prepareEvent(pub,body,kind);
  prepared.commit?.();
  return prepared.result;
 }
 // Validate without exposing the event until the caller has persisted its receipt.
 function prepareEvent(pub,body,kind){
  if(!samePublication(body,pub)||pub.revision<1)return {result:failure(409,'revision-changed')};
  const t=now(),state=pub.state;
  if(kind!=='catch'&&kind!=='event')return {result:failure(400,'unknown-output-kind')};
  if(holdingScenes.includes(state.scene))return {result:failure(200,'holding')};
  if(!state.decor.catchAlerts)return {result:failure(200,'effects-disabled')};
  const raw=body.event,event=cleanCatchEvent(raw&&{...raw,image:'',artFrames:1});
  if(!event?.kind||kind==='catch'&&event.kind!=='caught'||kind==='catch'&&event.assumedCaught!==true||kind==='event'&&event.kind==='caught'||!state.decor.popups[event.kind]?.enabled||!catchPlacement(state.layouts[state.scene],state.decor.popups[event.kind])||t-event.at>CATCH_TTL||event.at-t>1000)return {result:failure(400,'invalid-or-expired-event')};
  prune(t);if(receipts.has(event.id))return {result:ok()};
  if(receipts.size>=256)return {result:failure(429,'catch-buffer-full')};
  return {result:ok(false,true),commit:()=>receipts.set(event.id,{instance:pub.instance,revision:pub.revision,at:now(),event})};
 }
 const partyActive=pub=>!!(current(roster,pub,now())||current(art,pub,now()));
 const projectionKey=pub=>{const t=now(),r=current(roster,pub,t)??current(art,pub,t);return r?.signature??null};
 function project(pub){
  const t=now(),r=current(roster,pub,t)??current(art,pub,t);
  prune(t);
  return {...pub,state:onAir(r?{...pub.state,party:r.rows}:pub.state),liveCatches:[...receipts.values()].filter(x=>samePublication(x,pub)&&t-x.at<=CATCH_TTL).slice(-6).map(x=>x.event)};
 }
 return {write,prepareEvent,project,partyActive,projectionKey};
}
// Fences out a released/suspended writer's delayed messages and retries.
export function createLivePacketCursor(){
 let last=null;
 return p=>{
  if(!p||typeof p.writer!=='string'||!p.writer||!Number.isFinite(p.epoch)||!Number.isSafeInteger(p.serial)||p.serial<1)return false;
  if(last&&(p.epoch<last.epoch||p.epoch===last.epoch&&(p.writer<last.writer||p.writer===last.writer&&p.serial<=last.serial)))return false;
  last=p;return true;
 };
}

// Local Program is a filled composition in both editions. Keep the existing
// independent browser-source defaults and honor explicit transparency.
export function programPresentation(params,{desktop=false,hasLocalMedia=false}={}){
 const fillEmpty=params.get('transparent')!=='1'&&(hasLocalMedia||!desktop||params.get('filled')==='1');
 const requested=params.get('view');
 return {fillEmpty,view:requested==='clean'||requested==='monitor'?requested:hasLocalMedia||fillEmpty?'monitor':'clean'};
}
