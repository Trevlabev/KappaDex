import {linkedIndividualId} from './gameplay-delivery.mjs';
import {associateAdventureEvents,legacyPCLayoutState} from './model.mjs';
// Adapted from Rejuv Board board.py, gamedata.py and static/{boxes,dex}.html.
// Copyright (c) 2026 JB Brawley, MIT; see rejuv-link-MIT.txt.
import {supportedRejuvVersion} from './rejuv-link.mjs';
import {cleanLinkEvidence,LINK_EVIDENCE_LIMIT} from './link-evidence.mjs';
import {cleanState,cleanPokemon,emptySlot,occupiedPokemon,PC_CAPACITY,PC_BOX_COUNT,PC_BOX_SIZE,balls} from './model.mjs';
const members=s=>[...s.party,...s.storage];
const uniqueRows=s=>{const map=new Map(),duplicates=new Set();for(const p of members(s)){if(!p.identity)continue;if(map.has(p.identity))duplicates.add(p.identity);map.set(p.identity,p)}for(const id of duplicates)map.delete(id);return {map,duplicates}};
const place=p=>p.box===null?`Party ${p.slot+1}`:`Box ${p.box+1} / ${p.slot+1}`;
export function compareObservations(previous,next){
 if(!previous)return {status:'baseline',changes:[],unresolved:0};
 if(!previous.trainerIdentity||previous.trainerIdentity!==next.trainerIdentity||previous.version!==next.version)return {status:'different-or-unknown-source',changes:[],unresolved:0};
 if(!Number.isSafeInteger(previous.saveCount)||!Number.isSafeInteger(next.saveCount)||next.saveCount<=previous.saveCount)return {status:'non-increasing-save-count',changes:[],unresolved:0};
 const a=uniqueRows(previous),b=uniqueRows(next),ambiguous=new Set([...a.duplicates,...b.duplicates]),changes=[];
 for(const [id,p] of b.map){if(ambiguous.has(id))continue;const old=a.map.get(id);const name=p.egg?'Egg':p.species;
  if(!old){changes.push({kind:'newly-observed',name,to:place(p)});continue}
  if(old.egg&&!p.egg)changes.push({kind:'egg-no-longer-egg',name});
  else if(!p.egg&&!old.egg&&(old.species!==p.species||old.form!==p.form))changes.push({kind:'identity-label-changed',name,from:old.species});
  if(place(old)!==place(p))changes.push({kind:'placement-changed',name,from:place(old),to:place(p)});
  if(!p.egg&&!old.egg&&old.level!==null&&p.level!==null&&old.level!==p.level)changes.push({kind:'level-changed',name,from:old.level,to:p.level});
  if(!p.egg&&!old.egg&&old.shiny!==null&&p.shiny!==null&&old.shiny!==p.shiny)changes.push({kind:'shiny-flag-changed',name});
 }
 for(const [id,p] of a.map)if(!ambiguous.has(id)&&!b.map.has(id))changes.push({kind:'not-observed',name:p.egg?'Egg':p.species,from:place(p)});
 return {status:'compared',changes,unresolved:ambiguous.size+members(previous).filter(p=>!p.identity).length+members(next).filter(p=>!p.identity).length};
}
export function exactSpecies(catalog,p){if(p.egg)return null;const candidates=(catalog||[]).filter(r=>r.species===p.species&&(typeof p.form==='number'?r.formIndex===p.form:typeof p.form==='string'&&r.form===p.form));return candidates.length===1?candidates[0]:null}
const total=(values,max)=>Array.isArray(values)&&values.length===6&&values.every(v=>Number.isSafeInteger(v)&&v>=0&&v<=max)?values.reduce((a,b)=>a+b,0):null;
export function summarizePokemon(p,catalog={}){
 const data=exactSpecies(catalog.species,p),moveMap=new Map((catalog.moves||[]).map(m=>[m.id,m]));
 return {name:p.egg?'Egg':data?.name||p.species,form:data?.form??p.form??null,types:data?.types?.filter(Boolean)||[],ivTotal:total(p.iv,31),evTotal:total(p.ev,252),baseTotal:total(data?.base,255),moves:(p.moves||[]).map(m=>({id:m.id,name:moveMap.get(m.id)?.name||m.id,pp:m.pp,maxpp:moveMap.get(m.id)?.maxpp??null})),upcoming:data&&Number.isInteger(p.level)?data.moves.filter(m=>Number.isInteger(m.level)&&m.level>p.level).sort((a,b)=>a.level-b.level).slice(0,3).map(m=>({...m,name:moveMap.get(m.id)?.name||m.id})):[],evolutions:data?.evolutions||[],ability:p.ability??null,item:p.item??null};
}
export function filterObservedPokemon(s,catalog,{query='',location='all',sort='placement',shiny=false}={}){
 const q=String(query).toLowerCase().slice(0,128);const rows=members(s).filter(p=>(location==='all'||(location==='party'?p.box===null:p.box!==null))&&(!shiny||p.shiny===true)).map(p=>({p,summary:summarizePokemon(p,catalog)})).filter(({p,summary})=>[summary.name,p.nickname,summary.form].some(x=>String(x??'').toLowerCase().includes(q)));
 if(sort==='iv')rows.sort((a,b)=>(b.summary.ivTotal??-1)-(a.summary.ivTotal??-1));if(sort==='level')rows.sort((a,b)=>(b.p.level??-1)-(a.p.level??-1));if(sort==='name')rows.sort((a,b)=>a.summary.name.localeCompare(b.summary.name));return rows;
}
export function teamCoverage(s,catalog){
 const types=catalog.types||[],known=new Map(types.map(x=>[x.id,x])),party=s.party.filter(p=>!p.egg),resolved=party.map(p=>exactSpecies(catalog.species,p));
 const effective=(attack,defense)=>{const r=known.get(defense);if(!r||![r.immune,r.weak,r.resist].every(Array.isArray))return null;return r.immune.includes(attack)?0:r.weak.includes(attack)?2:r.resist.includes(attack)?.5:1};
 return {known:resolved.filter(r=>r?.types?.[0]&&r.types.filter(Boolean).every(t=>known.has(t))).length,total:party.length,rows:types.map(t=>{let weak=0,resist=0,immune=0,unknown=0;for(const p of resolved){const ids=[...new Set(p?.types?.filter(Boolean)||[])],f=ids.map(d=>effective(t.id,d));if(!ids.length||f.some(x=>x===null)){unknown++;continue}const m=f.reduce((a,b)=>a*b,1);if(m===0)immune++;else if(m>1)weak++;else if(m<1)resist++}return {type:t.name||t.id,weak,resist,immune,unknown}})};
}
export function dexProgress(s,catalog){const seen=new Set(),owned=new Set(),shiny=new Set();for(const r of s.dex){if(r.forms.some(f=>f.seen||f.owned>0))seen.add(r.species);if(r.forms.some(f=>f.owned>0))owned.add(r.species);if(r.forms.some(f=>f.shiny))shiny.add(r.species)}const all=new Set((catalog.species||[]).map(r=>r.species));return {seen:seen.size,owned:owned.size,shiny:shiny.size,catalogSpecies:all.size||null,ownedInCatalog:all.size?[...owned].filter(x=>all.has(x)).length:null}};
// Preserve observed party/box geometry where representable. Never treat a save import as a catch.
// Refuse any existing journey rather than overwrite or merge uncertain identities.
export function bootstrapObservedRoster(state,observation,catalog={}){
 return bootstrapPartitioned(state,observation,catalog);
}
function bootstrapPartitioned(state,observation,catalog,alreadyPartitioned=false){
 const s=cleanState(state);if(s.adventureMilestones?.length||s.adventureSessions?.length||s.party.some(occupiedPokemon)||s.pc.length||s.pendingCaptures.length||s.adventureEvents.length||s.archivedPokemon?.length||s.linkEvidence||s.hallOfFame?.length||s.journal.length||s.encounterLog.length||s.encounters||s.shiny||s.milestones||s.catchEvent||s.catchBatch.length)throw Error('Use a new empty adventure; existing records will not be replaced.');
 if(observation?.schema!=='kappadex.rejuv-observation.v1'||!supportedRejuvVersion(observation.version)||!Array.isArray(observation.party)||!Array.isArray(observation.storage))throw Error('Unsupported observation');
 if(observation.storage.length>PC_CAPACITY)throw Error('Source PC exceeds KappaDex capacity; no records imported.');
 if(!alreadyPartitioned)observation=partitionObservation(observation).observation;
 const slots=new Set(),ids=new Set(),counts=Array(PC_BOX_COUNT).fill(0),placements=Object.create(null),cells=Object.create(null),party=Array.from({length:6},emptySlot),pc=[];
 const mapBall=new Map(balls.filter(b=>b!=='Custom'&&b!=='Not set').map(b=>[b.normalize('NFD').replace(/[^a-zA-Z]/g,'').toUpperCase(),b]));
 const convert=p=>{if(typeof p.identity!=='string'||!(hex64.test(p.identity)||heldKey.test(p.identity)))throw Error('Unresolved source identity; no records imported.');if(ids.has(p.identity))throw Error('Duplicate source identity; no records imported.');ids.add(p.identity);const d=exactSpecies(catalog.species,p);const name=p.egg?'Egg':d?.name||p.species;if(typeof name!=='string'||!name.trim()||name.length>48||(p.nickname?.length??0)>40)throw Error('Source name cannot be represented without loss.');if(!p.egg&&p.shiny===null)throw Error('Unknown shiny state; review source before importing.');const hp=Number.isInteger(p.hp)&&p.hp>=0&&Number.isInteger(p.totalHp)&&p.totalHp>0&&p.hp<=p.totalHp?(p.hp===0?0:Math.max(1,Math.round(p.hp/p.totalHp*100))):null;const rawBall=typeof p.ball==='string'?p.ball:Number.isSafeInteger(p.ball)?`Source ball ${p.ball}`:'';const ball=mapBall.get(rawBall)|| (rawBall?'Custom':'Not set');if(rawBall.length>32)throw Error('Source ball label exceeds capacity.');return cleanPokemon({instanceId:crypto.randomUUID(),name,nickname:p.egg?'':p.nickname||'',level:p.egg||p.level===null?'':String(p.level),formLabel:p.egg?'':d?.form|| (p.form!==null?`Source form ${p.form}`:'Unresolved form'),shiny:p.shiny===true,hp,status:hp===0?'Fainted':'Unknown',ball,ballLabel:ball==='Custom'?rawBall:''})};
 for(const p of observation.party){if(p.box!==null||!Number.isInteger(p.slot)||p.slot<0||p.slot>=6||slots.has(p.slot))throw Error('Invalid or duplicate party placement');slots.add(p.slot);party[p.slot]=convert(p)}
 const sourceSlots=new Set();for(const p of observation.storage){if(!Number.isInteger(p.box)||p.box<0||p.box>=PC_BOX_COUNT||!Number.isInteger(p.slot)||p.slot<0||p.slot>=PC_BOX_SIZE||sourceSlots.has(`${p.box}:${p.slot}`)||++counts[p.box]>PC_BOX_SIZE)throw Error('Source box layout exceeds supported capacity; no records imported.');sourceSlots.add(`${p.box}:${p.slot}`);const m=convert(p);pc.push(m);placements[m.instanceId]=p.box;cells[m.instanceId]=p.slot}
 const names=s.pcBoxes.names.map((n,i)=>{const label=observation.progress?.boxNames?.[i];return typeof label==='string'&&label.trim()&&label.length<=32?label:n});
 const next=cleanState({...s,party,pc,pcBoxes:{names,placements,cells}});if(new TextEncoder().encode(JSON.stringify(next)).length>4000000)throw Error('Project storage limit exceeded');return next;
}
// Conservative battle log metadata: no author-specific name guesses or executed text.
export function summarizeBattleLog(text){if(typeof text!=='string'||text.length>2_000_000)throw Error('Battle log too large');const rounds=[...text.matchAll(/^\s*\*+\s*Round\s+(\d+)/gmi)].map(m=>Number(m[1]));const loss=/blacked out|out of usable|whited out/i.test(text);return {rounds:rounds.length,maxRound:rounds.length?rounds.reduce((a,b)=>Math.max(a,b),0):null,outcome:loss?'loss-indicated':'unknown',defeatLines:(text.match(/^.*\bdefeated\b.*$/gmi)||[]).slice(0,20).map(x=>x.slice(0,256))}}

// Explicit, session-bound reconciliation. No raw game IDs, automatic acquisition or publication.
// All existing owned instances must be accounted for; absent members require manual resolution.
export const rejuvRosterFingerprint=s=>JSON.stringify([s.title,s.game,s.party,s.pc,s.pcBoxes,s.pendingCaptures,s.adventureEvents,s.archivedPokemon]);
function observedRows(s){return [...s.party,...s.storage]}
const heldKey=/^@(p:[0-5]|b:(?:[0-9]|[1-4][0-9]):(?:[0-9]|[12][0-9]))$/;
// Placements are snapshot keys, never identity evidence. Ambiguous entries stay distinct
// and are held unchanged across sync. Any change in the held footprint stops the transaction.
export function partitionObservation(o){
 const counts=new Map(),held=new Map();
 for(const p of observedRows(o)){
  if(!p||!(p.identity==null||typeof p.identity==='string'&&hex64.test(p.identity)))throw Error('Invalid source identity; no changes applied.');
  if(p.identity!=null)counts.set(p.identity,(counts.get(p.identity)||0)+1);
 }
 const project=p=>{
  if(p.identity!=null&&counts.get(p.identity)===1)return p;
  const key=p.box===null?'@p:'+p.slot:'@b:'+p.box+':'+p.slot;
  if(!heldKey.test(key)||held.has(key))throw Error('Invalid or duplicate source layout; no changes applied.');
  held.set(key,p.identity??null);
  return {...p,identity:key};
 };
 return {observation:{...o,party:o.party.map(project),storage:o.storage.map(project)},held};
}
export function rejuvCollisionReview(o){
 const {observation,held}=partitionObservation(o);
 return {count:held.size,rows:observedRows(observation)};
}

function rosterRows(s){return [...s.party,...s.pc].filter(occupiedPokemon)}
function verifyLinkObservation(o){if(!o||o.schema!=='kappadex.rejuv-observation.v1'||!supportedRejuvVersion(o.version)||!/^[a-f0-9]{64}$/.test(o.trainerIdentity||'')||!Number.isSafeInteger(o.saveCount)||o.saveCount<0)throw Error('Source identity or save count unresolved; cannot link.');}
// Save snapshots and an operator-matched local catalog can support an evolution
// candidate, not prove its cause or exact time. Retain only session-local source labels.
function observationBaseline(o){return {observationVersion:o.version,observedLabels:new Map(observedRows(o).filter(p=>!heldKey.test(p.identity)).map(p=>[p.identity,Object.freeze({species:p.species,form:p.form,egg:p.egg,shiny:p.shiny})]))}}
export function catalogEvolutionCandidate(binding,o,p,catalog,attestedVersion){
 if(!binding||!supportedRejuvVersion(o?.version)||attestedVersion!==o.version||binding.observationVersion!==o.version||binding.source!==o.trainerIdentity||!Number.isSafeInteger(binding.saveCount)||o.saveCount!==binding.saveCount+1||!binding.links?.has(p?.identity)||!(binding.observedLabels instanceof Map))return null;
 const prior=binding.observedLabels.get(p.identity);
 if(!prior||prior.egg!==false||p.egg!==false||prior.species===p.species||typeof prior.species!=='string'||typeof p.species!=='string')return null;
 const rows=catalog?.species;if(!Array.isArray(rows)||rows.length>20000)return null;
 const from=exactSpecies(rows,prior),to=exactSpecies(rows,p);
 // Source form must be exact; species-only edges cannot resolve a multi-form target.
 if(!from||!to||rows.filter(r=>r.species===p.species).length!==1||![from.formIndex,to.formIndex].every(x=>Number.isSafeInteger(x)&&x>=0&&x<=255))return null;
 if(!Array.isArray(from.evolutions)||!from.evolutions.some(e=>e?.to===p.species&&typeof e.method==='string'&&e.method.trim())||!Array.isArray(to.evolutions)||to.evolutions.some(e=>e?.to===prior.species))return null;
 return {basis:'catalog-consistent',version:o.version,fromSpecies:prior.species,toSpecies:p.species,fromForm:from.formIndex,toForm:to.formIndex,fromSave:binding.saveCount,toSave:o.saveCount};
}
export function bindObservedRoster(state,o){verifyLinkObservation(o);const {observation,held}=partitionObservation(o);o=observation;const links=new Map();for(const p of observedRows(o)){const member=p.box===null?state.party[p.slot]:null;if(p.box===null){if(!occupiedPokemon(member))throw Error('Missing imported party slot');links.set(p.identity,member.instanceId)}}
 const boxRows=o.storage; if(boxRows.length!==state.pc.length)throw Error('Imported PC no longer matches');boxRows.forEach((p,i)=>links.set(p.identity,state.pc[i].instanceId));if(links.size!==observedRows(o).length)throw Error('Duplicate source identity');return {links,source:o.trainerIdentity,saveCount:o.saveCount,expected:rejuvRosterFingerprint(state),held,...observationBaseline(o)};}
// Session-only reservations are never serialized, published or used to
// decide admission. Only the existing immediate-next-save gate can claim one.
const reservations=new WeakMap();
export function reserveLiveIds(binding,links,saveCount){
 const entry={links,saveCount};
 reservations.set(binding,entry);
 return ()=>{if(reservations.get(binding)===entry)reservations.delete(binding)};
}
export function reconcileObservedRoster(state,o,catalog={},choices=new Map(),binding=null,{reservation=null,automatic=false,at=new Date().toISOString(),evolutionCatalogVersion=null}={}){
 verifyLinkObservation(o);const {observation,held}=partitionObservation(o);o=observation;const s=cleanState(state);if(s.pendingCaptures.length)throw Error('Resolve pending captures before linking.');
 if(binding){const prior=binding.held??new Map();if(prior.size!==held.size||[...held].some(([k,id])=>!prior.has(k)||prior.get(k)!==id))throw Error('Unresolved identities changed position, appeared, or disappeared. Existing records were preserved; review the source before continuing.');if(binding.observationVersion&&binding.observationVersion!==o.version)throw Error('Source version changed; review before continuing.');if(binding.source!==o.trainerIdentity)throw Error('Different source; clear the link and pair manually.');if(o.saveCount<=binding.saveCount||o.saveCount<(binding.partialSave??0))throw Error('Save count has not advanced.');if(binding.expected!==rejuvRosterFingerprint(s))throw Error('Draft roster or history changed since last link; clear link and review pairing.');}
 else if(automatic)throw Error('Manual pairing required.');
 const original=rosterRows(s),archived=new Map((s.archivedPokemon||[]).map(x=>[x.pokemon.instanceId,x])),byId=new Map([...original.map(p=>[p.instanceId,p]),...[...archived].map(([id,row])=>[id,row.pokemon])]),used=new Set(),links=new Map(),events=[];
 // Reuse the strict geometry, size and identity conversion of bootstrap without touching existing state.
 const empty=cleanState({...s,party:[],pc:[],pcBoxes:undefined,pendingCaptures:[],adventureEvents:[],journal:[],encounterLog:[],archivedPokemon:undefined,linkEvidence:undefined,hallOfFame:undefined,adventureSessions:undefined,adventureMilestones:undefined,encounters:0,shiny:0,milestones:0,catchEvent:null,catchBatch:[]});
 const converted=bootstrapPartitioned(empty,o,catalog,true);const placements=Object.create(null),cells=Object.create(null);
 const convert=(p,fresh,where)=>{
  const priorId=binding?.links.get(p.identity),isHeld=held.has(p.identity);
  const choice=priorId??choices.get(p.identity)??(!binding&&!original.length&&!archived.size?'@new':undefined);
  if(isHeld&&priorId){
   const old=byId.get(priorId);if(!old||used.has(priorId)||choices.has(p.identity))throw Error('Unresolved snapshot record changed; no changes applied.');
   used.add(priorId);links.set(p.identity,priorId);return old;
  }
  if(isHeld&&choice!=='@new')throw Error('A colliding or missing identity cannot be assigned to an existing individual.');
  if(automatic&&(!priorId||choice==='@new'))throw Error('New observation requires manual review.');if(!choice)throw Error('Choose a pairing or explicitly mark every unlinked observation as new.');
  if(priorId&&choices.has(p.identity)&&choices.get(p.identity)!==priorId)throw Error('Existing session identity cannot be reassigned.');
  const old=choice==='@new'?null:byId.get(choice);if(choice!=='@new'&&!old)throw Error('Selected Pokémon is no longer present.');if(old&&used.has(old.instanceId))throw Error('A KappaDex Pokémon cannot be paired twice.');
  if(old)used.add(old.instanceId);
  const previousSource=binding?.observedLabels?.get(p.identity);
  const sourceLabelChanged=previousSource&&(previousSource.species!==p.species||previousSource.form!==p.form||previousSource.egg!==p.egg);
  const candidate=old&&priorId&&!archived.has(old.instanceId)?catalogEvolutionCandidate(binding,o,p,catalog,evolutionCatalogVersion):null;
  const manual=old?.image&&old.artSource==='Local file';
  const sameArt=manual||old&&!p.egg&&!sourceLabelChanged&&old.name===fresh.name&&old.formLabel===fresh.formLabel&&old.shiny===fresh.shiny;
  const reserved=!old&&!isHeld&&reservation===reservations.get(binding)&&reservation?.saveCount<=o.saveCount?
   reservation.links.get(p.identity):null;
  const provisional=!old&&!isHeld&&binding?linkedIndividualId(p.identity):null;
  const knownProvisional=provisional&&s.adventureEvents.some(e=>e.id===provisional&&e.pokemonId===provisional&&e.runtimeAcquisition);
  const member=cleanPokemon({...fresh,instanceId:old?.instanceId??(reserved&&!byId.has(reserved)?reserved:knownProvisional&&!byId.has(provisional)?provisional:fresh.instanceId),...(sameArt?{image:old.image,artSource:old.artSource,artFrames:old.artFrames}:{}),...(old&&!p.egg&&p.nickname==null?{nickname:old.nickname}:{}),...(old&&p.level==null&&!p.egg?{level:old.level}:{}),...(old&&!p.egg&&p.ball==null?{ball:old.ball,ballLabel:old.ballLabel}:{})});
  const previousPlace=old?(archived.has(old.instanceId)?'Archived record':s.party.some(x=>x.instanceId===old.instanceId)?'Party '+(s.party.findIndex(x=>x.instanceId===old.instanceId)+1):'Box '+(s.pcBoxes.placements[old.instanceId]+1)+' · slot '+(s.pcBoxes.cells[old.instanceId]+1)):null;
  links.set(p.identity,member.instanceId);
  if(!isHeld&&(!old||sourceLabelChanged||candidate||JSON.stringify(old)!==JSON.stringify(member)||where!==previousPlace))events.push({id:crypto.randomUUID(),kind:'link-observed',pokemonId:member.instanceId,name:member.name,shiny:member.shiny,ball:member.ball,at,level:member.level,hp:member.hp,status:member.status,previousName:old?.name||'',previousLevel:old?.level||'',observedPlacement:where,previousPlacement:previousPlace||'',...(candidate?{evolutionCandidate:candidate}:{})});
  return member;
 };
 const party=Array.from({length:6},emptySlot);for(const p of o.party)party[p.slot]=convert(p,converted.party[p.slot],'Party '+(p.slot+1));
 const pc=o.storage.map((p,i)=>{const m=convert(p,converted.pc[i],'Box '+(p.box+1)+' · slot '+(p.slot+1));placements[m.instanceId]=p.box;cells[m.instanceId]=p.slot;return m});
 if(original.some(p=>!used.has(p.instanceId)))throw Error('Existing Pokémon not observed or paired. No records removed; explicitly archive absent records or review pairing before syncing.');
 if(binding&&[...binding.links.keys()].some(id=>!links.has(id)))throw Error('Previously linked Pokémon no longer observed. No records removed.');
 const next=cleanState({...s,party,pc,pcBoxes:{names:s.pcBoxes.names,placements,cells},...(s.archivedPokemon?{archivedPokemon:s.archivedPokemon.filter(x=>!used.has(x.pokemon.instanceId))}:{}),adventureEvents:[...s.adventureEvents,...associateAdventureEvents(s,events)]});
 if(new TextEncoder().encode(JSON.stringify(next)).length>4000000)throw Error('Project storage limit exceeded; no changes applied.');
 return {next,changes:events.length,binding:{links,source:o.trainerIdentity,saveCount:o.saveCount,expected:rejuvRosterFingerprint(next),held,...observationBaseline(o)}};
}
// KD-A03: private review suggestions only. No mutation, persistence or effects.
// This function is inserted into rejuv-intelligence.mjs; it receives the exact
// existing roster fingerprint and owned instance IDs from its adapter.
export function planNewObservationReview({observation:o,binding:b,fingerprint,ownedIds,archivedCount,pendingCount,choiceCount}) {
 const reject=reason=>({status:'review-required',reason,rows:[]});
 const hex=/^[a-f0-9]{64}$/;
 if(!b||!(b.links instanceof Map)||!(b.observedLabels instanceof Map))return reject('A current accepted pairing is required.');
 if(typeof fingerprint!=='string'||b.expected!==fingerprint)return reject('Draft roster or history changed; review pairing manually.');
 if(!o||o.schema!=='kappadex.rejuv-observation.v1'||!supportedRejuvVersion(o.version)||o.version!==b.observationVersion||!hex.test(b.source||'')||o.trainerIdentity!==b.source)return reject('Source identity or version changed or is unresolved.');
 if(!Number.isSafeInteger(b.saveCount)||b.saveCount<0||!Number.isSafeInteger(o.saveCount)||(o.saveCount!==b.saveCount+1&&!(b.partialSave===o.saveCount&&o.saveCount>b.saveCount)))return reject('An adjacent, advancing save is required.');
 if(pendingCount!==0||archivedCount!==0)return reject('Pending placements or archived records need manual review.');
 if(choiceCount!==0)return reject('Existing manual choices must not be overwritten.');
 if(!Array.isArray(ownedIds)||ownedIds.length>1506||ownedIds.some(x=>typeof x!=='string'||!x)||new Set(ownedIds).size!==ownedIds.length||b.links.size!==ownedIds.length||b.observedLabels.size!==b.links.size)return reject('Prior pairing is incomplete or ambiguous.');
 const owned=new Set(ownedIds),paired=new Set();
 for(const [id,instance] of b.links){if(!hex.test(id)||!owned.has(instance)||paired.has(instance)||!b.observedLabels.has(id))return reject('Prior pairing is incomplete or ambiguous.');paired.add(instance);}
 if(!Array.isArray(o.party)||!Array.isArray(o.storage)||o.party.length>6||o.storage.length>1500)return reject('Unsupported roster geometry.');
 const identities=new Set(),positions=new Set(),rows=[];
 for(const [list,party] of [[o.party,true],[o.storage,false]])for(const p of list){
  if(!p||typeof p.identity!=='string'||!hex.test(p.identity)||identities.has(p.identity))return reject('Missing or duplicate source identity.');
  const valid=Number.isInteger(p.slot)&&p.slot>=0&&(party?p.box===null&&p.slot<6:Number.isInteger(p.box)&&p.box>=0&&p.box<50&&p.slot<30);
  if(!valid)return reject('Unsupported roster geometry.');
  const position=party?'party:'+p.slot:'pc:'+p.box+':'+p.slot;
  if(positions.has(position))return reject('Duplicate source placement.');
  positions.add(position);identities.add(p.identity);
  if(b.links.has(p.identity))continue;
  if(typeof p.egg!=='boolean'||(!p.egg&&(typeof p.species!=='string'||!p.species.trim()||p.species.length>48||typeof p.shiny!=='boolean'))||(p.nickname!=null&&(typeof p.nickname!=='string'||p.nickname.length>40)))return reject('New individual has unresolved source attributes.');
  rows.push({identity:p.identity,name:p.egg?'Egg':p.species,placement:party?'Party '+(p.slot+1):'Box '+(p.box+1)+' / '+(p.slot+1),egg:p.egg,shiny:p.egg?null:p.shiny,acquisition:'unknown'});
 }
 for(const id of b.links.keys())if(!identities.has(id))return reject('Previously linked individual is absent; no automatic replacement.');
 if(!rows.length)return {status:'no-new-observations',reason:'No unpaired individuals in this adjacent save.',rows:[]};
 return {status:'ready-for-review',reason:'Newly observed individuals only; acquisition method and event time are unknown.',rows};
}


// Adapter uses the canonical state and pairing, never a second roster model.
export function reviewNewObservations(state,o,binding,choices=new Map()){
 const s=cleanState(state),{observation,held}=partitionObservation(o);
 const prior=binding?.held??new Map();
 if(prior.size!==held.size||[...held].some(([k,id])=>!prior.has(k)||prior.get(k)!==id))
  return {status:'review-required',reason:'Unresolved identities changed; existing records preserved.',rows:[]};
 const heldMembers=new Set([...prior.keys()].map(key=>binding?.links.get(key)));
 const eligible=binding?{...binding,links:new Map([...binding.links].filter(([key])=>!prior.has(key)))}:binding;
 const trusted={...observation,party:observation.party.filter(p=>!held.has(p.identity)),storage:observation.storage.filter(p=>!held.has(p.identity))};
 return planNewObservationReview({observation:trusted,binding:eligible,fingerprint:rejuvRosterFingerprint(s),ownedIds:rosterRows(s).filter(p=>!heldMembers.has(p.instanceId)).map(p=>p.instanceId),archivedCount:(s.archivedPokemon||[]).length,pendingCount:s.pendingCaptures.length,choiceCount:choices.size});
}

// Match only the upstream documented icon path with an exact, locally supplied numeric form map.
export function planRejuvIcons(observation,catalog,links,paths){const files=new Map();for(const p of paths){const key=String(p).replaceAll('\\','/').toLowerCase();if(!/(?:^|\/)pokemon\/icon\d{3,}\.png$/.test(key))continue;const name=key.split('/').at(-1);if(files.has(name))files.set(name,null);else files.set(name,p)}
 const rows=[],unresolved=[];for(const p of observedRows(observation)){const d=exactSpecies(catalog.species,p),id=links.get(p.identity);if(p.egg)continue;const label=String(p.species);if(!id||!d||!Number.isSafeInteger(d.dex)||d.dex<1||!Number.isSafeInteger(d.formIndex)||d.formIndex<0||typeof p.shiny!=='boolean'){unresolved.push(label);continue}const path=files.get('icon'+String(d.dex).padStart(3,'0')+'.png');if(!path){unresolved.push(label);continue}rows.push({instanceId:id,path,formIndex:d.formIndex,shiny:p.shiny})}return {rows,unresolved};}
// Presentation preparation is independent of persistence and publication. Resolve
// both forms through the same exact private icon mapping and reject unknown palettes.
export async function prepareObservedEvolution(before,plan,observation,catalog,paths,decode,{stillAuthorized=()=>false,priorBinding=null}={}){
 if(!Number.isSafeInteger(plan?.changes)||plan.changes<1||plan.changes>plan.next.adventureEvents.length||!priorBinding||!stillAuthorized())return null;
 const rows=plan.next.adventureEvents.slice(-plan.changes).filter(e=>e.evolutionCandidate);
 if(rows.length!==1||!stillAuthorized())return null;
 const event=rows[0],e=event.evolutionCandidate;
 const prior=rosterRows(before).filter(p=>p.instanceId===event.pokemonId),after=rosterRows(plan.next).filter(p=>p.instanceId===event.pokemonId);
 const source=observedRows(observation).filter(p=>plan.binding.links.get(p.identity)===event.pokemonId);
 if(prior.length!==1||after.length!==1||source.length!==1||typeof source[0].shiny!=='boolean'||prior[0].shiny!==source[0].shiny||after[0].shiny!==source[0].shiny||observation.version!==e.version||observation.saveCount!==e.toSave)return null;
 const target=source[0],oldLabel=priorBinding.observedLabels?.get(target.identity);if(priorBinding.links?.get(target.identity)!==event.pokemonId||priorBinding.source!==observation.trainerIdentity||priorBinding.saveCount!==e.fromSave||oldLabel?.species!==e.fromSpecies||oldLabel.shiny!==target.shiny||exactSpecies(catalog.species,{...oldLabel,egg:false})?.formIndex!==e.fromForm||target.species!==e.toSpecies||exactSpecies(catalog.species,target)?.formIndex!==e.toForm)return null;
 const from={...target,species:e.fromSpecies,form:e.fromForm,egg:false};
 const find=p=>planRejuvIcons({party:[p],storage:[]},catalog,plan.binding.links,paths).rows[0];
 const old=find(from),fresh=find(target);if(!old||!fresh||old.formIndex!==e.fromForm||fresh.formIndex!==e.toForm)return null;
 const valid=x=>typeof x==='string'&&x.length<=120000&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(x);
 try{
  const previousImage=await decode(old);if(!stillAuthorized()||!valid(previousImage))return null;
  const image=await decode(fresh);if(!stillAuthorized()||!valid(image))return null;
  const next=applyRejuvIcons(plan.next,[{instanceId:event.pokemonId,image}],plan.binding.expected);
  return {plan:{...plan,next,binding:{...plan.binding,expected:rejuvRosterFingerprint(next)}},presentation:{id:event.id,kind:'evolved',name:event.name,previousName:event.previousName,observedEvolution:true,at:Date.parse(event.at),shiny:after[0].shiny,image,artFrames:2,previousImage,previousArtFrames:2}};
 }catch{return null}
}
// No game/source identifier or private history is included in the public receipt.
export function observedEvolutionDelivery(state,presentation,{now=Date.now(),alreadyDelivered=[],authorized=false}={}){
 if(!authorized||presentation?.kind!=='evolved'||presentation.observedEvolution!==true||!Number.isFinite(now)||!Number.isSafeInteger(presentation.at)||now-presentation.at<0||now-presentation.at>120000||alreadyDelivered.includes(presentation.id))return null;
 const event=state.adventureEvents?.findLast(e=>e.id===presentation.id);
 if(!event?.evolutionCandidate||state.adventureEvents.findLast(e=>e.pokemonId===event.pokemonId)!==event||event.name!==presentation.name||event.previousName!==presentation.previousName||Date.parse(event.at)!==presentation.at)return null;
 const members=rosterRows(state).filter(p=>p.instanceId===event.pokemonId);
 const valid=x=>typeof x==='string'&&x.length<=120000&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(x);
 if(members.length!==1||members[0].name!==event.name||members[0].image!==presentation.image||members[0].shiny!==(presentation.shiny===true)||members[0].artSource!=='Private Rejuvenation icon · verified form'||!valid(presentation.image)||!valid(presentation.previousImage)||presentation.artFrames!==2||presentation.previousArtFrames!==2)return null;
 return members[0];
}
export function applyRejuvIcons(state,assets,expected){const s=cleanState(state);if(rejuvRosterFingerprint(s)!==expected)throw Error('Roster changed during artwork extraction.');const membersById=new Map(rosterRows(s).map(p=>[p.instanceId,p])),seen=new Set();for(const a of assets){const p=membersById.get(a.instanceId);if(!p||seen.has(a.instanceId)||p.name==='Egg'||typeof a.image!=='string'||a.image.length>450000||!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(a.image))throw Error('Invalid private artwork assignment');seen.add(a.instanceId);p.image=a.image;p.artSource='Private Rejuvenation icon · verified form';p.artFrames=2;}if(new TextEncoder().encode(JSON.stringify(s)).length>4000000)throw Error('Artwork exceeds project storage budget; no changes applied.');return s;}

// Explicit private pairing checkpoint, separate from schema-1/public projections.
// The digest ties it to the exact local adventure roster/history, not merely a title or trainer name.
const hex64=/^[a-f0-9]{64}$/;
const keyHex=bytes=>Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
const rosterDigest=async state=>keyHex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(rejuvRosterFingerprint(state)))));
async function legacyRosterDigest(state){const legacy=legacyPCLayoutState(state);return legacy?rosterDigest(legacy):null;}
function validateCheckpointLinks(state,entries,held=new Map()){const owned=new Set(rosterRows(state).map(p=>p.instanceId)),used=new Set(),links=new Map();if(!Array.isArray(entries)||entries.length>PC_CAPACITY+6||entries.length!==owned.size)throw Error('Saved pairing does not cover the current roster.');for(const row of entries){if(!Array.isArray(row)||row.length!==2||typeof row[0]!=='string'||!(hex64.test(row[0])||held.has(row[0]))||!owned.has(row[1])||used.has(row[1])||links.has(row[0]))throw Error('Invalid or duplicate saved pairing.');used.add(row[1]);links.set(row[0],row[1]);}if([...held.keys()].some(k=>!links.has(k)))throw Error('Incomplete unresolved pairing.');return links;}
export async function createRejuvCheckpoint(state,binding,key){if(!(key instanceof Uint8Array)||key.length!==32||!binding||!hex64.test(binding.source||'')||!Number.isSafeInteger(binding.saveCount)||binding.saveCount<0||binding.expected!==rejuvRosterFingerprint(state))throw Error('Current pairing is stale or incomplete.');const links=[...binding.links],held=binding.held??new Map();validateCheckpointLinks(state,links,held);return {version:held.size?2:1,...(held.size?{held:[...held],observationVersion:binding.observationVersion??null}:{}),source:binding.source,saveCount:binding.saveCount,partialSave:binding.partialSave,...(binding.deferredNew?.size?{deferredNew:[...binding.deferredNew]}:{}),observationVersion:binding.observationVersion,rosterDigest:await rosterDigest(state),key:keyHex(key),links};}
// 64 hex characters + up to 80 ASCII instance-ID characters, JSON punctuation, and a bounded header.
// Keep all schema-1 pairing rows recoverable after the 50-box expansion.
const MAX_CHECKPOINT_CHARS=1024+(PC_CAPACITY+6)*252;
export async function restoreRejuvCheckpoint(state,raw){if(typeof raw!=='string'||raw.length>MAX_CHECKPOINT_CHARS)throw Error('Invalid saved pairing.');let c;try{c=JSON.parse(raw)}catch{throw Error('Invalid saved pairing.');}if(![1,2].includes(c?.version)||!hex64.test(c.key||'')||!hex64.test(c.source||'')||!hex64.test(c.rosterDigest||'')||!Number.isSafeInteger(c.saveCount)||c.saveCount<0||state.pendingCaptures.length)throw Error('Invalid saved pairing.');if(c.rosterDigest!==await rosterDigest(state)&&c.rosterDigest!==await legacyRosterDigest(state))throw Error('Saved pairing belongs to a different or edited roster. Clear and pair manually.');const held=new Map();if(c.version===2){if(!Array.isArray(c.held)||!c.held.length||c.held.length>PC_CAPACITY+6)throw Error('Invalid unresolved pairing.');for(const e of c.held){if(!Array.isArray(e)||e.length!==2||typeof e[0]!=='string'||!heldKey.test(e[0])||held.has(e[0])||!(e[1]===null||typeof e[1]==='string'&&hex64.test(e[1])))throw Error('Invalid unresolved pairing.');held.set(...e);}}const links=validateCheckpointLinks(state,c.links,held);let deferredNew;if(c.deferredNew!==undefined){if(!Array.isArray(c.deferredNew)||c.deferredNew.length>PC_CAPACITY+6||new Set(c.deferredNew).size!==c.deferredNew.length||c.deferredNew.some(k=>typeof k!=='string'||!hex64.test(k)||links.has(k)))throw Error('Invalid deferred pairing');deferredNew=new Set(c.deferredNew);}return {key:Uint8Array.from(c.key.match(/../g),x=>parseInt(x,16)),binding:{links,held,...(deferredNew?{deferredNew}:{}),...(Number.isSafeInteger(c.partialSave)&&c.partialSave>c.saveCount?{partialSave:c.partialSave}:{}),...(supportedRejuvVersion(c.observationVersion)?{observationVersion:c.observationVersion}:{}),source:c.source,saveCount:c.saveCount,expected:rejuvRosterFingerprint(state)}};}

// Persist before the operator installs the new in-memory draft. A failed storage
// write must not advance the linked identity checkpoint or the visible roster.
export function persistRejuvDraft(next,{live,base,revision,baseFingerprint,liveFingerprint,pendingCatchIds=[],saveDraft}){
 const draft=cleanState(next);if(typeof saveDraft!=='function')throw Error('Draft storage unavailable.');
 if(new TextEncoder().encode(JSON.stringify(draft)).length>4000000)throw Error('Project storage limit exceeded.');
 const dirty=JSON.stringify(draft)!==JSON.stringify(live),baseRevision=dirty?base:revision,fingerprint=dirty?baseFingerprint:liveFingerprint;
 if(!Number.isSafeInteger(baseRevision)||baseRevision<0||typeof fingerprint!=='string'||!fingerprint)throw Error('Published base revision unresolved.');
 const record={draft,baseRevision,dirty,baseFingerprint:fingerprint,pendingCatchIds:[...pendingCatchIds]};
 try{saveDraft(record)}catch{throw Error('Local save failed; prior adventure unchanged.');}return record;
}

// Persist only the explicitly accepted projection, never a raw observation or opaque pairing key.
export function attachLinkEvidence(state,o,catalog,binding,{changes=0,at=new Date().toISOString()}={}){
 verifyLinkObservation(o);if(!binding||binding.source!==o.trainerIdentity||binding.saveCount!==o.saveCount||binding.expected!==rejuvRosterFingerprint(state))throw Error('Link evidence does not match the accepted roster.');
 const dex=dexProgress(o,catalog),locations=(catalog.maps||[]).filter(x=>x.id===o.mapId&&typeof x.name==='string'&&x.name.length<=128),label=locations.length===1?locations[0].name:'';
 const sourceLabel=v=>v==null?'':typeof v==='string'?v:typeof v==='number'&&Number.isFinite(v)?'Source '+String(v):'';const partition=partitionObservation(o),priorMembers=new Map((state.linkEvidence?.members||[]).map(m=>[m.id,m]));const rows=observedRows(partition.observation).map(p=>{const id=binding.links.get(p.identity);if(!id)throw Error('Unpaired Link evidence.');const unresolved=partition.held.has(p.identity),prior=unresolved&&priorMembers.get(id);if(prior)return {...prior,unresolvedIdentity:true};const mark=unresolved?{unresolvedIdentity:true}:{};if(p.egg)return {id,egg:true,...mark};const v=summarizePokemon(p,catalog);return {id,egg:false,...mark,sourceSpecies:p.species,sourceForm:p.form,...(typeof p.female==='boolean'?{sourceFemale:p.female}:{}),name:state.party.find(x=>x.instanceId===id)?.name??state.pc.find(x=>x.instanceId===id)?.name,form:String(v.form??''),level:p.level,hp:p.hp,totalHp:p.totalHp,ability:sourceLabel(v.ability),item:sourceLabel(v.item),nature:sourceLabel(p.nature),status:sourceLabel(p.status),types:v.types.map(sourceLabel),iv:p.iv?.length===6?p.iv:null,ev:p.ev?.length===6?p.ev:null,moves:v.moves.map(m=>({name:sourceLabel(m.name),pp:m.pp,maxpp:m.maxpp}))}}).filter(Boolean);
 const history=[...(state.linkEvidence?.history||[])];if(history.length>=LINK_EVIDENCE_LIMIT)throw Error('Link observation history full; export a backup before further synchronization. No records discarded.');
 history.push({at,version:o.version,saveCount:o.saveCount,mapId:o.mapId,location:label,badges:o.badges,party:o.party.length,pc:o.storage.length,seen:o.dexAvailable===true?dex.seen:null,owned:o.dexAvailable===true?dex.owned:null,shiny:o.dexAvailable===true?dex.shiny:null,questsActive:o.progress?.questsActiveAvailable?o.progress.questsActive.length:null,questsCompleted:o.progress?.questsCompletedAvailable?o.progress.questsCompleted.length:null,changes});
 const next=cleanState({...state,linkEvidence:cleanLinkEvidence({version:1,history,members:rows})});if(new TextEncoder().encode(JSON.stringify(next)).length>4000000)throw Error('Project storage limit exceeded; observation not applied.');return next;
}

// .7 compatibility: keep the installer/UI API and distinguish held entries from extra occurrences.
export function prepareInitialRoster(state,o,catalog={}){
 verifyLinkObservation(o);
 const held=rejuvCollisionReview(o).count, rows=observedRows(o);
 const next=bootstrapObservedRoster(state,o,catalog);
 return {next,paired:bindObservedRoster(next,o),held,collisions:rows.length-new Set(rows.map(p=>p.identity)).size};
}

// Pair a pristine previously imported snapshot using its original save and existing private evidence.
// This never alters a historical record, roster entry, ID, or slot. Refuse plausible-looking substitutes.
export function pairImportedSnapshot(state,o,catalog={}){
 verifyLinkObservation(o);
 const s=cleanState(state), snapshot=s.linkEvidence?.history?.at(-1), rows=observedRows(o);
 if(!snapshot||snapshot.saveCount!==o.saveCount||snapshot.version!==o.version||snapshot.mapId!==o.mapId||
    snapshot.party!==o.party.length||snapshot.pc!==o.storage.length||s.pendingCaptures.length||
    rosterRows(s).length!==rows.length||s.linkEvidence.members.length!==rows.length)
   throw Error('Select the original save used to import this adventure. No records changed.');
 const project=bootstrapObservedRoster(cleanState({schema:1}),o,catalog);
 const bySlot=new Map(s.pc.map(p=>[s.pcBoxes.placements[p.instanceId]+':'+s.pcBoxes.cells[p.instanceId],p]));
 const ordered=o.storage.map(p=>bySlot.get(p.box+':'+p.slot));
 const keys=['name','nickname','level','formLabel','shiny','hp','status','ball','ballLabel'];
 const equivalent=(a,b)=>a&&b&&keys.every(k=>a[k]===b[k]);
 if(!o.party.every(p=>equivalent(s.party[p.slot],project.party[p.slot]))||
    !ordered.every((p,i)=>equivalent(p,project.pc[i])))
   throw Error('Existing records or slots differ from the original import. No automatic matching was done.');
 const pairing=bindObservedRoster({...s,pc:ordered},o);
 pairing.expected=rejuvRosterFingerprint(s);
 const expected=attachLinkEvidence({...s,linkEvidence:undefined},o,catalog,pairing);
 const evidence=new Map(s.linkEvidence.members.map(p=>[p.id,p]));
 const comparable=p=>{if(!p)return '';const {unresolvedIdentity,sourceSpecies,sourceForm,...data}=p;return JSON.stringify(data);};
 if(!expected.linkEvidence.members.every(p=>comparable(p)===comparable(evidence.get(p.id))))
   throw Error('Private observation details differ from the original import. No automatic matching was done.');
 return pairing;
}
// Partial receipts never advance the accepted source or consume its native ticket.
// Freeze both ends of a disputed move, then transitively freeze dependent moves.
export function planWatchedRoster(state,o,catalog,binding,evolutionCatalogVersion=null,{addClearNew=false}={}){
 verifyLinkObservation(o);
 if(!binding||binding.source!==o.trainerIdentity)throw Error('Different source. Select the paired adventure.');
 if(binding.observationVersion&&binding.observationVersion!==o.version)throw Error('Version changed. Verify compatibility before pairing again.');
 if(o.saveCount<=binding.saveCount||o.saveCount<(binding.partialSave??0))throw Error('Save counter reversed or repeated. Check the selected slot.');
 if(binding.expected!==rejuvRosterFingerprint(state))throw Error('Draft changed. Review pairing before applying this save.');
 if(state.pendingCaptures.length)throw Error('Pending captures require placement before synchronization.');
 const {observation,held}=partitionObservation(o),prior=binding.held??new Map();
 const drift=held.size!==prior.size||[...held].some(([k,v])=>!prior.has(k)||prior.get(k)!==v);
 const members=observedRows(observation),incoming=new Map(members.map(p=>[p.identity,p]));
 const added=members.filter(p=>!held.has(p.identity)&&!binding.links.has(p.identity));
 const missing=[...binding.links.keys()].filter(id=>!prior.has(id)&&!incoming.has(id));
 const lastSeen=Math.max(binding.saveCount,binding.partialSave??0);
 const deferredNew=new Set([...(binding.deferredNew??[])].filter(key=>incoming.has(key)&&!binding.links.has(key)));
 if(o.saveCount>lastSeen+1)for(const p of added)deferredNew.add(p.identity);
 if(!drift&&!added.length&&!missing.length)
  return reconcileObservedRoster(state,o,catalog,new Map(),binding,{automatic:true,evolutionCatalogVersion});
 if(missing.length&&!drift)throw Error('Previously linked Pokémon no longer observed. Review missing individuals before resuming.');
 // Only explicit session consent can use the same exhaustive review gate for
 // additions. A skipped save, changed held set, or any missing old ID stays
 // in review. The saved observation is not proof of a capture event.
 if(addClearNew===true&&!drift&&!missing.length&&added.length&&!deferredNew.size&&o.saveCount===binding.saveCount+1){
  const review=reviewNewObservations(state,o,binding);
  if(review.status==='ready-for-review'&&review.rows.length===added.length){
   const selected=new Map(review.rows.map(row=>[row.identity,'@new']));
   const trial=reconcileObservedRoster(state,o,catalog,selected,binding,{reservation:reservations.get(binding)});
   const assumedIds=new Set(review.rows.filter(row=>!row.egg).map(row=>trial.binding.links.get(row.identity)));
   const captures=[];const provisional=new Set(state.adventureEvents.filter(e=>e.runtimeAcquisition).map(e=>e.pokemonId));
   const next=cleanState({...trial.next,adventureEvents:trial.next.adventureEvents.map((e,i)=>{
    if(i<trial.next.adventureEvents.length-trial.changes||e.kind!=='link-observed'||e.previousPlacement||e.previousName||!assumedIds.has(e.pokemonId))return e;
    if(provisional.has(e.pokemonId))return e;
    captures.push(e.id);return {...e,assumedCaught:true};
   })});
   if(new TextEncoder().encode(JSON.stringify(next)).length>4000000)throw Error('Private draft storage limit exceeded; clear addition requires review.');
   return {...trial,next,addedAutomatically:review.rows.length,assumedCatchIds:captures,binding:{...trial.binding,expected:rejuvRosterFingerprint(next)}};
  }
 }

 const s=cleanState(state),owned=rosterRows(s);
 if(owned.length!==binding.links.size||s.archivedPokemon?.length)throw Error('Incomplete pairing or archived records require review.');
 const occupied=new Map(),oldCell=new Map();
 function put(id,cell){occupied.set(cell,id);oldCell.set(id,cell)}
 s.party.forEach((p,i)=>{if(occupiedPokemon(p))put(p.instanceId,'p'+i)});
 for(const p of s.pc)put(p.instanceId,s.pcBoxes.placements[p.instanceId]+':'+s.pcBoxes.cells[p.instanceId]);
 const cell=p=>p.box===null?'p'+p.slot:p.box+':'+p.slot;
 const targets=new Map(),frozen=new Set(),moves=new Map();
 for(const [key,id] of binding.links){
  if(!oldCell.has(id))throw Error('Incomplete pairing. Review the draft.');
  if(prior.has(key)||!incoming.has(key))frozen.add(id);
 }
 for(const p of members){
  const c=cell(p),id=binding.links.get(p.identity);
  if(targets.has(c))throw Error('Duplicate source placement.');
  targets.set(c,id);
  if(!id||held.has(p.identity)){if(occupied.has(c))frozen.add(occupied.get(c))}
  else moves.set(id,c);
 }
 for(const id of frozen){
  const from=targets.get(oldCell.get(id)),to=occupied.get(moves.get(id));
  if(from)frozen.add(from);
  if(to)frozen.add(to);
 }
 // A distinct new row in an empty destination can be imported privately
 // even if unrelated held slots drifted. Never reinterpret a former collision,
 // a missing known individual, or an observation across an unobserved gap.
 const ambiguousIds=new Set(prior.values());
 const safeNew=new Set(addClearNew===true&&!missing.length&&o.saveCount===lastSeen+1
  ?added.filter(p=>!deferredNew.has(p.identity)&&!ambiguousIds.has(p.identity)&&!occupied.has(cell(p))&&typeof p.egg==='boolean'&&(p.egg||(typeof p.species==='string'&&p.species.trim()&&p.species.length<=48&&typeof p.shiny==='boolean'))&&(p.nickname==null||typeof p.nickname==='string'&&p.nickname.length<=40)).map(p=>p.identity):[]);
 const eligible=p=>safeNew.has(p.identity)||(binding.links.has(p.identity)&&!frozen.has(binding.links.get(p.identity)));
 const subset={...observation,party:observation.party.filter(eligible),storage:observation.storage.filter(eligible)};
 const eligibleLinks=new Map([...binding.links].filter(([,id])=>!frozen.has(id)));
 const active=cleanState({...s,party:s.party.map(p=>frozen.has(p.instanceId)?emptySlot():p),pc:s.pc.filter(p=>!frozen.has(p.instanceId))});
 const plan=reconcileObservedRoster(active,subset,catalog,new Map([...safeNew].map(id=>[id,'@new'])),{
  ...binding,links:eligibleLinks,held:new Map(),expected:rejuvRosterFingerprint(active)
 },{automatic:!safeNew.size});
 const pcBoxes=structuredClone(s.pcBoxes);
 for(const p of plan.next.pc)for(const field of ['placements','cells'])pcBoxes[field][p.instanceId]=plan.next.pcBoxes[field][p.instanceId];
 const party=plan.next.party.map((p,i)=>frozen.has(s.party[i].instanceId)?s.party[i]:p);
 const pc=[...plan.next.pc,...s.pc.filter(p=>frozen.has(p.instanceId))];
 pc.sort((a,b)=>pcBoxes.placements[a.instanceId]-pcBoxes.placements[b.instanceId]||pcBoxes.cells[a.instanceId]-pcBoxes.cells[b.instanceId]);
 let next=cleanState({...s,pc,party,pcBoxes,adventureEvents:plan.next.adventureEvents});
 const ids=new Set(rosterRows(next).map(p=>p.instanceId));
 if(ids.size!==owned.length+safeNew.size||owned.some(p=>!ids.has(p.instanceId))||new TextEncoder().encode(JSON.stringify(next)).length>4000000)
  throw Error('Partial roster integrity or size check failed.');
 const observedLabels=new Map(binding.observedLabels);
 for(const [key,label] of plan.binding.observedLabels)observedLabels.set(key,label);
 const links=new Map(binding.links);
 if(safeNew.size){
  const importedIds=new Set();
  for(const key of safeNew){const id=plan.binding.links.get(key);if(!id||links.has(key))throw Error('New record could not be mapped safely.');links.set(key,id);importedIds.add(id)}
  if(next.linkEvidence){
   const accepted=attachLinkEvidence(plan.next,subset,catalog,plan.binding,{changes:plan.changes});
   const addedEvidence=accepted.linkEvidence.members.filter(x=>importedIds.has(x.id));
   if(addedEvidence.length!==importedIds.size)throw Error('New record artwork identity unavailable.');
   next=cleanState({...next,linkEvidence:{...next.linkEvidence,members:[...next.linkEvidence.members,...addedEvidence]}});
  }
  if(new TextEncoder().encode(JSON.stringify(next)).length>4000000)throw Error('Partial roster integrity or size check failed.');
 }
 return {partial:true,changes:plan.changes,next,added:added.length-safeNew.size,frozen:frozen.size,drift,
  ...(safeNew.size?{addedAutomatically:safeNew.size}:{}),
  binding:{...binding,links,observedLabels,deferredNew,partialSave:o.saveCount,expected:rejuvRosterFingerprint(next)}};
}


// Only a recent saved, explicitly marked first observation can announce an
// assumed catch. Never replay it, count it as confirmed, or include an egg.
export function assumedCatchDeliveries(state,ids,{authorized=false,now=Date.now(),alreadyDelivered=[]}={}){
 if(!authorized||!Array.isArray(ids)||!ids.length||ids.length>6||new Set(ids).size!==ids.length)return [];
 const events=state.adventureEvents||[],owned=new Map(rosterRows(state).map(p=>[p.instanceId,p])),out=[];
 for(const id of ids){
  const e=events.findLast(x=>x.id===id),age=now-Date.parse(e?.at);
  if(!e||e.kind!=='link-observed'||!e.assumedCaught||e.previousName||e.previousPlacement||e.name==='Egg'||!Number.isFinite(age)||age<0||age>120000||alreadyDelivered.includes(id)||events.findLast(x=>x.pokemonId===e.pokemonId)!==e)return [];
  const p=owned.get(e.pokemonId);if(!p||p.name!==e.name||p.shiny!==e.shiny)return [];
  out.push({id,member:p});
 }
 return out;
}
