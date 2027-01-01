// CONDUIT: committed save-projection adapter. No independent adventure storage.
import {cleanState,defaults,emptySlot,PC_CAPACITY,activeSessionReference} from './model.mjs';
import {AWE_GAME,aweEntityId,aweAssetPath,conduitId,cleanAwe,aweEventKinds} from './conduit-presentation.mjs';
export const CONDUIT_MAX=2097152, CONDUIT_TTL=6000;
const fail=s=>{throw Error(s)};
const validVersion=x=>typeof x==='string'&&/^[A-Za-z0-9_.-]{1,48}$/.test(x);
export function decodeConduit(raw,now=Date.now()){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>CONDUIT_MAX)fail('CONDUIT size');
 const o=JSON.parse(raw);
 if(!o||o.protocol!=='conduit/1'||o.game!=='awentities'||!conduitId(o.saveId)||!conduitId(o.sessionId)||!Number.isSafeInteger(o.sequence)||o.sequence<0||!Number.isSafeInteger(o.observedAt)||now-o.observedAt>CONDUIT_TTL||o.observedAt-now>1000||!validVersion(o.gameVersion)||!validVersion(o.catalogVersion))fail('Invalid or stale CONDUIT header');
 if(!Array.isArray(o.roster)||o.roster.length>PC_CAPACITY+6||!Array.isArray(o.events)||o.events.length>128)fail('CONDUIT bounds');
 if(o.location!==undefined&&(typeof o.location!=='string'||o.location.length>100||/[\x00-\x1f]/.test(o.location)))fail('Invalid location');
 const ids=new Set(),slots=new Set(),events=new Set();
 const roster=o.roster.map(r=>{
  if(!r||typeof r.instanceId!=='string'||!/^[A-Za-z0-9_-]{1,70}$/.test(r.instanceId)||!aweEntityId(r.entityId)||ids.has(r.instanceId)||!Number.isSafeInteger(r.level)||r.level<1||r.level>1000)fail('Invalid CONDUIT roster');
  ids.add(r.instanceId);
  if(r.hp!==undefined&&(!Number.isInteger(r.hp)||r.hp<0||r.hp>100))fail('Invalid committed specimen health');
  if(r.placement==='party'){if(!Number.isInteger(r.slot)||r.slot<0||r.slot>5||slots.has(r.slot))fail('Invalid party slot');slots.add(r.slot)}
  else if(r.placement!=='containment'||r.slot!==null)fail('Invalid placement');
  return {instanceId:r.instanceId,entityId:r.entityId,placement:r.placement,slot:r.slot,level:r.level,...(r.hp!==undefined?{hp:r.hp}:{})};
 });
 if(roster.filter(r=>r.placement==='containment').length>PC_CAPACITY)fail('Containment capacity exceeded');
 const actions=o.events.map(e=>{
  if(!e||!conduitId(e.eventId)||events.has(e.eventId)||!aweEventKinds.includes(e.kind)||!(e.instanceId===null||ids.has(e.instanceId))||!(e.entityId===null||aweEntityId(e.entityId))||(e.previousEntityId!==undefined&&e.previousEntityId!==null&&!aweEntityId(e.previousEntityId)))fail('Invalid CONDUIT event');
  events.add(e.eventId);
  return {eventId:e.eventId,kind:e.kind,instanceId:e.instanceId,entityId:e.entityId,...(e.previousEntityId?{previousEntityId:e.previousEntityId}:{})};
 });
 return {protocol:o.protocol,game:o.game,saveId:o.saveId,sessionId:o.sessionId,sequence:o.sequence,observedAt:o.observedAt,gameVersion:o.gameVersion,catalogVersion:o.catalogVersion,location:o.location||'',roster,events:actions};
}
const members=s=>[...s.party,...s.pc].filter(p=>p.instanceId||p.name);
const memberId=id=>'awe-'+id;
export function conduitRosterSignature(s){
 const row=(p,placement,slot)=>[p.instanceId,p.awe?.entityId||'',p.name,p.level,p.hp,placement,slot];
 return JSON.stringify([...s.party.flatMap((p,i)=>p.instanceId||p.name?[row(p,'party',i)]:[]),...s.pc.map(p=>row(p,'containment',null)).sort((a,b)=>String(a[0]).localeCompare(b[0]))]);
}
function empty(s){
 return !members(s).length&&!s.pc.length&&!s.linkEvidence&&!s.pendingCaptures.length&&!s.adventureEvents.length&&!s.journal.length&&!s.encounterLog.length&&!s.archivedPokemon?.length&&!s.hallOfFame?.length&&!s.adventureSessions?.length&&!s.adventureMilestones?.length&&!s.encounters&&!s.milestones&&!s.shiny&&!s.catchEvent&&!s.catchBatch.length;
}
function record(catalog,id){
 const ent=catalog?.entities?.[id];if(!ent||ent.id!==id||typeof ent.name!=='string'||!ent.name.trim()||ent.name.length>48)fail('Catalog lacks '+id+'; install current bundled catalog');
 const sprite=ent.front||catalog.fallback;
 if(!aweAssetPath(sprite))fail('Unsafe canonical asset path');
 const aff=(ent.affinities||[]).filter(key=>key!=='Unknown').map(key=>{
  const a=catalog.affinities?.[key]||Object.values(catalog.affinities||{}).find(a=>a.name.toLowerCase()===String(key).toLowerCase());
  if(!a||!aweAssetPath(a.icon))fail('Missing affinity asset: '+key);
  return {name:a.name,icon:a.icon};
 });
 return {name:ent.name,awe:cleanAwe({entityId:id,sprite,affinities:aff,fallback:!ent.front})};
}
function priorPlacement(s,id){const slot=s.party.findIndex(p=>p.instanceId===id);return slot>=0?'party':s.pc.some(p=>p.instanceId===id)?'containment':null;}
function motionKind(e,old,current,before,after){
 if(!current||current.awe.entityId!==e.entityId)return null;
 switch(e.kind){
 case 'starter':case 'binding': return old?null:e.kind==='starter'?'starter':'caught';
 case 'evolution':return old&&old.awe.entityId!==current.awe.entityId&&(!e.previousEntityId||e.previousEntityId===old.awe.entityId)?'evolved':null;
 case 'party_exchange':case 'containment':return old&&before!==after?after==='containment'?'deposited':'withdrawn':old&&before==='party'&&after==='party'?'swapped':null;
 default:return null;
 }
}
export function planConduit(s,frame,catalog,{continuous=false,now=Date.now()}={}){
 if(!catalog||catalog.game!=='awentities'||catalog.catalogVersion!==frame.catalogVersion)fail('Game and bundled catalog versions differ; update KappaDex.');
 const previous=s.conduitLink;
 if(!previous&&!empty(s))fail('Start a new Adventure before pairing AWEntities; existing game remains unchanged.');
 if(previous&&previous.saveId!==frame.saveId)fail('A different save is active. Start a new Adventure or restore its paired profile.');
 if(previous&&previous.signature!==conduitRosterSignature(s))fail('Linked roster was edited. Restore the paired Adventure before resuming.');
 if(previous?.sessionId===frame.sessionId&&frame.sequence<previous.sequence)return {next:s,effects:[],status:'ignored'};
 const prior=new Map(members(s).map(p=>[p.instanceId,p]));
 const incoming=new Set(frame.roster.map(r=>memberId(r.instanceId)));
 if(previous&&[...prior.keys()].some(id=>!incoming.has(id)))fail('Previously committed specimen is missing; review the game save before continuing. No record removed.');
 const party=Array.from({length:6},emptySlot),pc=[];
 for(const r of frame.roster){
  const id=memberId(r.instanceId),old=prior.get(id),info=record(catalog,r.entityId),same=old?.awe?.entityId===r.entityId;
  const p={...emptySlot(),...info,instanceId:id,level:String(r.level),hp:r.hp??null,status:r.hp===undefined?'Unknown':r.hp===0?'Fainted':'Healthy',artSource:'AWEntities · Bundled original artwork',...(same?{nickname:old.nickname,image:old.image,artFrames:old.artFrames}:old?{nickname:old.nickname}:{})};
  if(r.placement==='party')party[r.slot]=p;else pc.push(p);
 }
 const projected={...s,game:AWE_GAME,party,pc};
 if(!previous){
  if(s.title===defaults().title)projected.title='An Irregular Adventure';
  if(s.note===defaults().note)projected.note='No spoilers. Observe the phenomenon.';
  if(JSON.stringify(s.theme)===JSON.stringify(defaults().theme))projected.theme={...defaults('expedition').theme,accent:'#cb9d59',background:'#101419',surface:'#222a33',foreground:'#edf0f2'};
  if(JSON.stringify(s.decor.partyDisplay)===JSON.stringify(defaults().decor.partyDisplay))projected.decor={...s.decor,partyDisplay:{...s.decor.partyDisplay,balls:false,level:true,species:true}};
  if(JSON.stringify(s.decor.idleMedia)===JSON.stringify(defaults().decor.idleMedia))projected.decor={...projected.decor,idleMedia:{game:'off',camera:'off'}};
 }
 // Normalize placement through the same shared Adventure/PC model.
 let next=cleanState(projected),signature=conduitRosterSignature(next);
 if(previous?.sessionId===frame.sessionId&&frame.sequence===previous.sequence){
  if(signature!==previous.signature||frame.location!==previous.location)fail('Same CONDUIT sequence contains conflicting content');
  // A newer bundled art library can resolve a previously valid fallback
  // without any new game event. Refresh only canonical presentation metadata;
  // keep the exact specimen IDs, user customization and committed receipts.
  const current=new Map(members(next).map(p=>[p.instanceId,p.awe]));
  let artworkChanged=false;
  const refresh=p=>{
   const awe=current.get(p.instanceId);
   if(!awe||JSON.stringify(awe)===JSON.stringify(p.awe))return p;
   artworkChanged=true;return {...p,awe};
  };
  const refreshedParty=s.party.map(refresh),refreshedPC=s.pc.map(refresh);
  return artworkChanged?{next:cleanState({...s,party:refreshedParty,pc:refreshedPC}),effects:[],status:'catalog-refreshed'}:{next:s,effects:[],status:'unchanged'};
 }
 const direct=continuous&&previous?.sessionId===frame.sessionId&&frame.sequence===previous.sequence+1;
 const effects=[],history=[...s.adventureEvents],known=new Set([...(previous?.receivedEvents||[]),...history.map(e=>e.conduitEventId).filter(Boolean)]);
 const receipts=new Set(previous?.receivedEvents||[]);
 if(direct){
  const current=new Map(members(next).map(p=>[p.instanceId,p]));
  for(const e of frame.events){
   if(known.has(e.eventId))continue;
   // Generic host/realm cues never expose a boss's name, asset or narrative text.
   if(e.instanceId===null&&['battle_victory','boss_reveal','artifact_ritual','realm_transition'].includes(e.kind)){
    const kinds={battle_victory:'badge',boss_reveal:'encountered',artifact_ritual:'status',realm_transition:'status'};
    effects.push({id:globalThis.crypto.randomUUID(),kind:kinds[e.kind],name:'Directorate',at:now,aweEffect:{kind:e.kind}});known.add(e.eventId);receipts.add(e.eventId);continue;
   }
   const id=memberId(e.instanceId||''),old=prior.get(id),member=current.get(id),kind=motionKind(e,old,member,priorPlacement(s,id),priorPlacement(next,id));
   if(!kind||kind==='swapped'&&s.party.findIndex(p=>p.instanceId===id)===next.party.findIndex(p=>p.instanceId===id))continue;
   const uuid=globalThis.crypto.randomUUID(),at=new Date(now).toISOString(),previousName=kind==='evolved'?old.name:'';
   history.push({id:uuid,conduitEventId:e.eventId,kind,pokemonId:id,name:member.name,level:member.level,at,previousName,...activeSessionReference(s)});
   known.add(e.eventId);receipts.add(e.eventId);
   effects.push({id:uuid,kind,name:member.name,at:now,aweEffect:{kind:e.kind,member:member.awe,...(kind==='evolved'?{previous:old.awe}:{})},...(kind==='evolved'?{previousName,observedEvolution:true}:{})});
  }
 }
 for(const e of frame.events)receipts.add(e.eventId);
 next=cleanState({...next,adventureEvents:history,conduitLink:{saveId:frame.saveId,sessionId:frame.sessionId,sequence:frame.sequence,signature,location:frame.location,receivedEvents:[...receipts].slice(-128)}});
 return {next,effects,status:direct?'committed':'baseline'};
}

// A native Program roster is a transient, fresh, accepted party projection.
// The normal draft transaction must have accepted the underlying observation
// first. This is not publication, and never grants authority to a new case.
export function acceptedConduitParty(state,frame){
 const link=state?.conduitLink;
 if(!link||!frame||link.saveId!==frame.saveId||link.sessionId!==frame.sessionId||link.sequence!==frame.sequence||
    link.signature!==conduitRosterSignature(state)||state.party.length!==6)return null;
 return {saveId:link.saveId,sessionId:link.sessionId,sequence:link.sequence,signature:link.signature,
   freshUntil:frame.observedAt+CONDUIT_TTL,party:state.party.map(p=>({...p,awe:p.awe?structuredClone(p.awe):undefined}))};
}
export function conduitPartyForProgram(draft,published,accepted,now=Date.now()){
 const link=draft?.conduitLink,authority=published?.conduitLink;
 if(!accepted||accepted.freshUntil<=now||!link||!authority||draft.game!==AWE_GAME||published.game!==AWE_GAME||
    authority.signature!==conduitRosterSignature(published)||authority.saveId!==accepted.saveId||link.saveId!==accepted.saveId||link.sessionId!==accepted.sessionId||
    link.sequence!==accepted.sequence||link.signature!==accepted.signature||conduitRosterSignature(draft)!==accepted.signature)return null;
 // Project exclusively accepted gameplay facts and canonical art. Preserve
 // already-published customization for the same entity only; private form,
 // artwork or nickname edits never leak through the live Party channel.
 const byId=new Map(published.party.filter(p=>p.instanceId).map(p=>[p.instanceId,p]));
 return accepted.party.map(p=>{
  if(!p.instanceId)return emptySlot();
  if(!p.awe)fail('Invalid accepted AWEntities specimen');
  const old=byId.get(p.instanceId),same=old?.awe?.entityId===p.awe.entityId;
  return {...emptySlot(),instanceId:p.instanceId,name:p.name,level:p.level,hp:p.hp,status:p.status,awe:structuredClone(p.awe),
    ...(same?{nickname:old.nickname,image:old.image,artFrames:old.artFrames}:{})};
 });
}
