import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
// A supported Twitch workspace must not be hidden by legacy edition CSS.
const liteCss=readFileSync(new URL('../docs/lite/shared/style.css',import.meta.url),'utf8');
assert.doesNotMatch(liteCss,/body\[data-edition=lite\][^{}]*\[data-(?:tab|desk)=twitch\][^{}]*\{[^{}]*display\s*:\s*none/);
assert.match(liteCss,/body\[data-edition=lite\] \[data-tab=obs\],body\[data-edition=lite\] \[data-desk=obs\]\{display:none!important\}/);
console.log('Lite Twitch setup CSS gate: Twitch workspace reachable, native OBS hidden');
import {createLitePlatform,initial,LEGACY_DRAFT,LEGACY_LIVE,DRAFT,LIVE,PROFILES} from '../docs/lite/shared/platform.mjs';
import {renderStage} from '../docs/lite/shared/render.mjs';
const mem=new Map();let fail=false;
const store={getItem:k=>mem.has(k)?mem.get(k):null,setItem:(k,v)=>{if(fail)throw new DOMException('full','QuotaExceededError');mem.set(k,v)}};
const p=createLitePlatform({storage:()=>store,listen:()=>{},lock:fn=>fn()});
const draft=initial(),published=initial();draft.party[0].name='Draft';draft.journal=[{text:'private note',at:''}];draft.encounterLog=[{area:'Secret',species:'Synthetic',outcome:'Seen',at:''}];published.party[0].name='Published';
const oldDraft=JSON.stringify(draft),oldLive=JSON.stringify(published);mem.set(LEGACY_DRAFT,oldDraft);mem.set(LEGACY_LIVE,oldLive);
const loaded=p.loadDraft(s=>JSON.stringify(s));assert.equal(loaded.dirty,true);assert.equal(loaded.draft.journal[0].text,'private note');assert.equal(loaded.baseRevision,0);
p.saveDraft(loaded);assert.equal(mem.get(LEGACY_DRAFT),oldDraft);assert.equal(mem.get(LEGACY_LIVE),oldLive);
const read=async(url,opt)=>await p.request(url,opt);
const put=(revision,state)=>read('/api/state',{method:'PUT',body:JSON.stringify({revision,state})});
assert.equal((await (await read('/api/state')).json()).state.party[0].name,'Published');
let res=await put(0,draft);assert.equal(res.status,200);let value=await res.json();assert.equal(value.revision,1);assert.equal(value.state.journal[0].text,'private note');
const pub=(await (await read('/api/state?broadcast=1')).json()).state;assert.equal(pub.party[0].name,'Draft');assert.ok(!('journal' in pub));assert.ok(!('encounterLog' in pub));assert.ok(!('challengeRules' in pub));
const before=mem.get(LIVE);assert.equal((await put(0,published)).status,409);assert.equal(mem.get(LIVE),before);fail=true;assert.equal((await put(1,published)).status,503);assert.equal(mem.get(LIVE),before);assert.throws(()=>p.saveDraft(loaded));fail=false;
const asset={id:'test-line',name:'Test line',paths:['M2 2L22 22'],license:'Synthetic test',source:'Internal'};draft.decor.components=[{asset,x:4,y:120,size:24,color:'accent',opacity:100}];draft.decor.celebrate=true;
res=await put(1,draft);assert.equal(res.status,200);const next=(await res.json()).state;assert.deepEqual(next.decor.components,draft.decor.components);
const el={style:{},dataset:{},innerHTML:''};renderStage(el,next,false,'',next.scene,false);assert.match(el.innerHTML,/data-component="0"/);assert.doesNotMatch(el.innerHTML,/Secret|private note|data-drag=/);
res=await read('/api/profiles',{method:'POST',body:JSON.stringify({name:'Test',state:draft})});assert.equal(res.status,201);const id=(await res.json()).id;assert.equal((await (await read('/api/profiles?id='+id)).json()).state.journal[0].text,'private note');
assert.equal((await read('/api/profiles',{method:'PATCH',body:JSON.stringify({id,action:'rename',name:'Renamed'})})).status,200);
assert.equal((await (await read('/api/profiles')).json()).entries[0].name,'Renamed');
assert.equal((await read('/api/profiles',{method:'PATCH',body:JSON.stringify({id,action:'delete'})})).status,200);
assert.equal((await read('/api/twitch/start',{method:'POST'})).status,400);assert.equal((await (await read('/api/twitch/status')).json()).state,'unconfigured');
const raw=mem.get(DRAFT);mem.set(DRAFT,'broken');const corrupted=createLitePlatform({storage:()=>store,listen:()=>{},lock:fn=>fn()});assert.throws(()=>corrupted.loadDraft(JSON.stringify));assert.throws(()=>corrupted.saveDraft(loaded));assert.equal(mem.get(DRAFT),'broken');assert.equal((await corrupted.request('/api/state',{method:'PUT',body:JSON.stringify({revision:2,state:published})})).status,503);mem.set(DRAFT,raw);
const concurrent=createLitePlatform({storage:()=>store,listen:()=>{},lock:fn=>fn()});concurrent.loadDraft(JSON.stringify);p.saveDraft({...loaded,dirty:false});assert.throws(()=>concurrent.saveDraft(loaded));
assert.equal(mem.get(LEGACY_DRAFT),oldDraft);assert.equal(mem.get(LEGACY_LIVE),oldLive);
console.log('Lite adapter: legacy recovery, revision conflict, quota, private output, graphics, profiles, concurrent draft and unsupported endpoints passed');

 // Independent extended-session fixture: many consecutive commits, reopen and quota failure.
 const longMem=new Map();let longFail=false;
 const longStore={getItem:k=>longMem.get(k)??null,setItem:(k,v)=>{if(longFail)throw new DOMException('full','QuotaExceededError');longMem.set(k,v)}};
 const reopen=()=>createLitePlatform({storage:()=>longStore,listen:()=>{},lock:fn=>fn()});
 let session=reopen(),state=initial();state.journal=[{text:'SOAK PRIVATE',at:''}];
 const {stageCapture,placePendingCapture,transferPokemon,progressPokemon}=await import('../docs/lite/shared/model.mjs');
 for(let i=0;i<7;i++){state=stageCapture(state,{name:'Soak '+i,level:'5'},'caught');state=placePendingCapture(state,state.pendingCaptures[0].pokemon.instanceId,i<6?i:'pc')}
 const original=state.party[0].instanceId,stored=state.pc[0].instanceId;
 let rev=0;
 const publish=()=>session.request('/api/state',{method:'PUT',body:JSON.stringify({revision:rev,state})});
 for(let i=0;i<48;i++){
  state=transferPokemon(state,{slot:0,pcId:state.pc[0].instanceId});state=progressPokemon(state,0,i%4<2?'up':'down');
  const response=await publish();assert.equal(response.status,200);rev=(await response.json()).revision;
  assert.equal(rev,i+1);if(i%8===7){session=reopen();const saved=await (await session.request('/api/state')).json();assert.deepEqual(saved.state,state);assert.equal(saved.revision,rev)}
 }
 assert.equal(state.party[0].instanceId,original);assert.equal(state.pc[0].instanceId,stored);assert.equal(new Set([...state.party,...state.pc].map(p=>p.instanceId)).size,7);
 const oldPublication=longMem.get(LIVE);longFail=true;assert.equal((await publish()).status,503);assert.equal(longMem.get(LIVE),oldPublication);longFail=false;
 const recovered=reopen().recovery();assert.equal(recovered.records[LIVE],oldPublication);
 const output=(await (await session.request('/api/state?broadcast=1')).json()).state;for(const key of ['journal','pc','adventureEvents','pendingCaptures'])assert.ok(!(key in output));
 console.log('Lite extended session: 48 publications, six reopens, 96 gameplay operations, exact identity and recovery data, quota rollback and private output passed');

// KD-11A: preserve original data on oversized import or recovery.
{
 const {JOURNAL_LIMIT,ENCOUNTER_LIMIT}=await import('../docs/lite/shared/model.mjs');
 const mem=new Map();const storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
 const open=()=>createLitePlatform({storage:()=>storage,listen:()=>{},lock:fn=>fn()});
 const valid=initial();valid.journal=Array.from({length:JOURNAL_LIMIT},(_,i)=>({text:'Private '+i,at:''}));valid.encounterLog=Array.from({length:ENCOUNTER_LIMIT},(_,i)=>({area:'Fixture',species:'Pokemon '+i,outcome:'Seen',at:''}));
 const wrapper=draft=>({version:2,draft,dirty:true,baseRevision:1,baseFingerprint:'fixture'});
 const publication=JSON.stringify({version:2,revision:1,instance:'fixture',state:valid});mem.set(LIVE,publication);mem.set(DRAFT,JSON.stringify(wrapper(valid)));
 const platform=open();assert.deepEqual(platform.loadDraft(JSON.stringify).draft,valid);
 for(const key of ['journal','encounterLog']){
  const over=structuredClone(valid);over[key].push(over[key][0]);const rawDraft=mem.get(DRAFT);
  assert.throws(()=>platform.saveDraft(wrapper(over)),/no records were discarded/);assert.equal(mem.get(DRAFT),rawDraft);
  const response=await platform.request('/api/state',{method:'PUT',body:JSON.stringify({revision:1,state:over})});assert.equal(response.status,503);assert.match((await response.json()).error,/no records were discarded/);assert.equal(mem.get(LIVE),publication);
  const raw=JSON.stringify(wrapper(over));mem.set(DRAFT,raw);const broken=open();assert.throws(()=>broken.loadDraft(JSON.stringify),/Original storage is retained/);assert.equal(broken.recoveryBlocked(),true);assert.throws(()=>broken.saveDraft(wrapper(valid)));assert.equal(broken.recovery().records[DRAFT],raw);assert.equal((await broken.request('/api/state',{method:'PUT',body:JSON.stringify({revision:1,state:valid})})).status,503);assert.equal(mem.get(LIVE),publication);mem.set(DRAFT,rawDraft);
 }
 console.log('KD-11A Lite archive capacity: both boundaries, no silent truncation, exact raw recovery and publication preservation passed');
}
{
 const {livingDex,pokemonBiography,stageCapture,placePendingCapture,progressPokemon}=await import('../docs/lite/shared/model.mjs');
 let s=stageCapture(initial(),{name:'Lite Fixture',formLabel:'Explicit Form',shiny:true},'caught');const id=s.pendingCaptures[0].pokemon.instanceId;s=placePendingCapture(s,id,0);s=progressPokemon(s,0,'evolved','Lite Evolved');
 const dex=livingDex(s);assert.equal(dex.entries.length,2);assert.equal(dex.completion,null);assert.equal(dex.entries.find(x=>x.name==='Lite Fixture').acquisitions,1);assert.equal(pokemonBiography(s,id).current.name,'Lite Evolved');
 console.log('Lite living Dex and biography: shared derivation, immutable acquisition and unknown completion passed');
}
{
 const {historicalPartyEvidence,encounterStatistics}=await import('../docs/lite/shared/model.mjs');
 const s=initial();s.adventureEvents=[{id:'e1',pokemonId:'p1',name:'Fixture',kind:'party-entry',level:'5'},{id:'e2',pokemonId:'p1',name:'Fixture',kind:'deposited'}];s.encounterLog=[{area:'Private route',species:'Fixture',outcome:'Seen',at:''}];
 assert.equal(historicalPartyEvidence(s,'e1').members[0].slot,null);assert.equal(historicalPartyEvidence(s,'e1').complete,false);assert.deepEqual(historicalPartyEvidence(s,'e2').members,[]);assert.equal(encounterStatistics(s).areas[0].total,1);console.log('Lite historical membership evidence and encounter statistics passed');
}

// Run the actual private Link transaction against both canonical storage adapters.
const {execFileSync}=await import('node:child_process');
const {fileURLToPath}=await import('node:url');
execFileSync(process.execPath,['--test',fileURLToPath(new URL('../standalone/tests/link-private-adapter.mjs',import.meta.url))],{stdio:'inherit'});

// Real BroadcastChannel semantics are also exercised by the Chromium workflow;
// this deterministic adapter fixture isolates the two-writer failure.
{
 const values=new Map(),peers=[];let time=Date.now(),held=false;
 const storage=()=>({getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)});
 const channel=()=>{const self={postMessage:m=>{for(const x of peers)if(x!==self)x.onmessage?.({data:structuredClone(m)})}};peers.push(self);return self};
 const writerLock=async fn=>{if(held)return fn(null);held=true;try{return await fn({name:'test'})}finally{held=false}};
 const args={storage,channel,writerLock,listen:()=>{},lock:fn=>fn(),now:()=>time,epoch:()=>++time};
 const a=createLitePlatform(args),b=createLitePlatform(args),out=createLitePlatform(args);
 const state=initial();state.scene='gameplay';
 const pub=await (await a.request('/api/state',{method:'PUT',body:JSON.stringify({state,revision:0})})).json();
 const raw=values.get(LIVE);
 const send=(tab,name)=>{const party=structuredClone(pub.state.party);party[0]={name,instanceId:crypto.randomUUID()};return tab.request('/api/live-party',{method:'PUT',body:JSON.stringify({instance:pub.instance,revision:pub.revision,party})})};
 const view=()=>out.request('/api/state?broadcast=1').then(r=>r.json());
 assert.equal((await send(a,'First game')).status,200);
 assert.equal((await send(b,'Other game')).status,409);
 assert.equal((await view()).state.party[0].name,'First game');
 assert.equal(values.get(LIVE),raw);
 await a.releaseLiveOutput();await Promise.resolve();
 assert.equal((await send(b,'Other game')).status,200);
 assert.equal((await view()).state.party[0].name,'Other game');
 time+=6000;assert.equal((await view()).state.party[0].name,'');
 await b.releaseLiveOutput();
 assert.equal((await send(createLitePlatform({...args,writerLock:null}),'No lock')).status,503);
 console.log('PASS one volatile Lite writer, safe handoff, unavailable capability, and publication isolation');
}
{
 const original=await (await read('/api/state')).json();
 for(let i=0;i<12;i++)assert.equal((await read('/api/profiles',{method:'POST',body:JSON.stringify({name:'Reusable '+i,state:draft})})).status,201);
 const old=JSON.parse(mem.get(PROFILES));
 const r=await read('/api/profiles',{method:'POST',body:JSON.stringify({name:'Before starting a new adventure',kind:'adventure',state:draft})});
 assert.equal(r.status,201);const {id}=await r.json();
 assert.deepEqual(JSON.parse(mem.get(PROFILES)).filter(x=>x.kind==='named'),old);
 assert.equal((await (await read('/api/profiles?id='+id)).json()).state.journal[0].text,'private note');
 assert.deepEqual(await (await read('/api/state')).json(),original);
 console.log('Lite: 12 reusable profiles do not block a separate private Adventure backup');
}
