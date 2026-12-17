import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createLinkDraftTransaction} from '../link-draft-transaction.mjs';
const clone=structuredClone;
function fixture(overrides={}) {
  let live={schema:1,party:[],catchEvent:null,catchBatch:[],shiny:0}, draft=clone(live), base=3, revision=3, baseFingerprint='published:3',liveFingerprint=baseFingerprint,pendingCatchIds=[],ready=true,blocked=false;
  const envelope=()=>({draft,baseRevision:base,dirty:JSON.stringify(draft)!==JSON.stringify(live),baseFingerprint,pendingCatchIds});
  let raw=JSON.stringify(envelope()), writes=0, installs=0;
  const store={rawDraft:()=>raw,recoveryBlocked:()=>blocked,saveDraft:value=>{writes++;raw=JSON.stringify(value);}};
  const readContext=()=>({draft,live,base,revision,baseFingerprint,liveFingerprint,pendingCatchIds});
  const persist=(next,{live,revision,liveFingerprint,saveDraft})=>{const record={draft:next,baseRevision:revision,dirty:JSON.stringify(next)!==JSON.stringify(live),baseFingerprint:liveFingerprint,pendingCatchIds:[]};saveDraft(record);return record;};
  const install=record=>{installs++;draft=record.draft;base=record.baseRevision;baseFingerprint=record.baseFingerprint;};
  const defaults={store,readContext,canWrite:()=>ready,plan:(s,o)=>({next:{...s,party:o.party}}),persist,install};
  const tx=createLinkDraftTransaction({...defaults,...overrides});
  return {tx,store,defaults,getRaw:()=>raw,setRaw:v=>{raw=v},getWrites:()=>writes,getInstalls:()=>installs,getDraft:()=>draft,edit:()=>{draft={...draft,title:'edited'};},flush:()=>{raw=JSON.stringify(envelope());},publish:()=>{revision++;liveFingerprint='published:'+revision;},setReady:v=>{ready=v},setBlocked:v=>{blocked=v},pending:()=>{pendingCatchIds=['event-a'];}};
}
const obs={party:[{name:'Synthetic'}]};
test('same trusted draft context has stable token; successful private save precedes install and readback',()=>{
  const f=fixture();const t=f.tx.getContext();assert.equal(f.tx.getContext(),t);assert.equal(f.tx.commitDraft(obs,{expectedContext:t}),'committed');assert.equal(f.getWrites(),1);assert.equal(f.getInstalls(),1);assert.deepEqual(f.getDraft().party,obs.party);assert.equal(JSON.parse(f.getRaw()).dirty,true);assert.notEqual(f.tx.getContext(),t);assert.equal(f.tx.commitDraft(obs,{expectedContext:t}),'conflict');
});
test('unsaved edits or external store edits invalidate approval without writing',()=>{
  for(const change of [f=>f.edit(),f=>f.setRaw('external'),f=>{f.edit();f.flush();},f=>f.publish()]){const f=fixture(),t=f.tx.getContext();change(f);assert.equal(f.tx.commitDraft(obs,{expectedContext:t}),'conflict');assert.equal(f.getWrites(),0);assert.equal(f.getInstalls(),0);}
});
test('recovery, pending catch and unresolved base prevent preview',()=>{
  for(const change of [f=>f.setBlocked(true),f=>f.setReady(false),f=>f.pending(),f=>f.publish(),f=>f.setRaw(null)]){const f=fixture();change(f);assert.throws(()=>f.tx.getContext(),/unavailable/);assert.equal(f.getWrites(),0);}
});
test('quota failure before write retains exact original record and allows fresh preview',()=>{
  const f=fixture();const t=f.tx.getContext(),raw=f.getRaw();f.store.saveDraft=()=>{throw Error('QuotaExceededError');};assert.equal(f.tx.commitDraft(obs,{expectedContext:t}),'rejected');assert.equal(f.getRaw(),raw);assert.equal(f.getInstalls(),0);assert.notEqual(f.tx.getContext(),t);
});
test('error after write stops the session rather than treating it as safely retryable',()=>{
  const f=fixture();const t=f.tx.getContext(),save=f.store.saveDraft;f.store.saveDraft=v=>{save(v);throw Error('write outcome uncertain');};assert.equal(f.tx.commitDraft(obs,{expectedContext:t}),'commit-unknown');assert.equal(f.getWrites(),1);assert.equal(f.getInstalls(),0);assert.throws(()=>f.tx.getContext(),/unavailable/);
});
test('unconfirmed readback or install failure is an uncertain commit',()=>{
  const a=fixture();const t=a.tx.getContext();a.store.saveDraft=()=>{};assert.equal(a.tx.commitDraft(obs,{expectedContext:t}),'rejected');assert.equal(a.getInstalls(),0);
  const b=fixture({install:()=>{throw Error('renderer failure');}});assert.equal(b.tx.commitDraft(obs,{expectedContext:b.tx.getContext()}),'commit-unknown');assert.equal(b.getWrites(),1);assert.throws(()=>b.tx.getContext());
});
test('candidate planner cannot mutate original draft or create capture effects',()=>{
  for(const key of ['catchEvent','catchBatch','shiny']){const f=fixture({plan:s=>{s[key]=key==='shiny'?1:{id:'new'};return {next:s};}});const t=f.tx.getContext(),raw=f.getRaw();assert.equal(f.tx.commitDraft(obs,{expectedContext:t}),'rejected');assert.equal(f.getRaw(),raw);assert.equal(f.getWrites(),0);assert.equal(f.getDraft().shiny,0);}
});
test('persistence helper cannot inject effect or publish metadata',()=>{
  for(const patch of [{baseRevision:4},{pendingCatchIds:['event']},{dirty:false},{draft:{schema:1,shiny:5}}]){const f=fixture({persist:(next,opts)=>{const r={draft:next,baseRevision:3,dirty:true,baseFingerprint:'published:3',pendingCatchIds:[],...patch};opts.saveDraft(r);return r;}});assert.equal(f.tx.commitDraft(obs,{expectedContext:f.tx.getContext()}),'rejected');assert.equal(f.getWrites(),0);}
});
test('cancelled transaction or cancellation during plan does not write',()=>{
  const c=new AbortController();const f=fixture({plan:s=>{c.abort();return {next:s};}});assert.equal(f.tx.commitDraft(obs,{expectedContext:f.tx.getContext(),signal:c.signal}),'rejected');assert.equal(f.getWrites(),0);
});
test('asynchronous persistence cannot use an expired save callback',async()=>{
  let attempted=false;const f=fixture({persist:async(next,opts)=>{await Promise.resolve();try{opts.saveDraft({draft:next,baseRevision:3,dirty:true,baseFingerprint:'published:3',pendingCatchIds:[]});}catch{attempted=true;}}});assert.equal(f.tx.commitDraft(obs,{expectedContext:f.tx.getContext()}),'rejected');await Promise.resolve();assert.equal(attempted,true);assert.equal(f.getWrites(),0);
});
test('asynchronous storage completion is unknown even when current raw value is unchanged',async()=>{
  const f=fixture();f.store.saveDraft=async()=>{};assert.equal(f.tx.commitDraft(obs,{expectedContext:f.tx.getContext()}),'commit-unknown');assert.throws(()=>f.tx.getContext());
});
test('persist must use guarded save exactly once and return confirmed envelope',()=>{
  const f=fixture({persist:next=>({draft:next})});assert.equal(f.tx.commitDraft(obs,{expectedContext:f.tx.getContext()}),'commit-unknown');assert.equal(f.getWrites(),0);assert.equal(f.getInstalls(),0);
});
test('oversized draft cannot overwrite previous bytes',()=>{
  const f=fixture({plan:s=>({next:{...s,title:'x'.repeat(4_200_001)}})});assert.equal(f.tx.commitDraft(obs,{expectedContext:f.tx.getContext()}),'rejected');assert.equal(f.getWrites(),0);
});
test('wrapped async storage failure cannot conceal an uncertain write',()=>{
  const f=fixture({persist:(next,opts)=>{const r={draft:next,baseRevision:3,dirty:true,baseFingerprint:'published:3',pendingCatchIds:[]};try{opts.saveDraft(r);}catch{throw Error('wrapped storage failure');}return r;}});f.store.saveDraft=async()=>{};assert.equal(f.tx.commitDraft(obs,{expectedContext:f.tx.getContext()}),'commit-unknown');assert.throws(()=>f.tx.getContext());
});

test('explicit backed-up reset clears stale draft notifications without loosening the normal Link guard',async()=>{
 const {emptyAdventureReset}=await import('../../standalone/public/link-draft-transaction.mjs');
 const next={schema:1,title:'New synthetic adventure',party:[],pc:[],pendingCaptures:[],adventureEvents:[],catchEvent:null,catchBatch:[],shiny:0,encounters:0,milestones:0};
 for(const reset of [false,true]) {
  const f=fixture({plan:()=>({next}),...(reset?{allowDraftChange:emptyAdventureReset}:{})});
  f.getDraft().shiny=3;f.getDraft().catchEvent={id:'previous'};f.flush();
  assert.equal(f.tx.commitDraft(null,{expectedContext:f.tx.getContext()}),reset?'committed':'rejected');
  assert.equal(f.getWrites(),reset?1:0);
 }
 const f=fixture({plan:()=>({next:{...next,catchEvent:{id:'unreviewed'}}}),allowDraftChange:emptyAdventureReset});
 assert.equal(f.tx.commitDraft(null,{expectedContext:f.tx.getContext()}),'rejected');assert.equal(f.getWrites(),0);
});

test('opt-in Link commit preserves the existing effects and queue envelope byte for byte',()=>{
 const f=fixture(), event={id:'event-a',name:'Queued',image:'unchanged'};
 const context=f.defaults.readContext(), queued={...context.draft,catchEvent:event,catchBatch:[event]};
 let current=queued;
 const pendingCatchIds=['event-a'];
 f.setRaw(JSON.stringify({draft:current,baseRevision:3,dirty:true,baseFingerprint:'published:3',pendingCatchIds}));
 const policy={...f.defaults,retainPendingEffects:true,readContext:()=>({...context,draft:current,pendingCatchIds}),
  persist:(next,{saveDraft,pendingCatchIds:ids})=>{
   const save={draft:next,baseRevision:3,dirty:true,baseFingerprint:'published:3',pendingCatchIds:ids};
   saveDraft(save);return save;
  },install:saved=>{current=saved.draft}};
 const tx=createLinkDraftTransaction(policy);
 assert.equal(tx.commitDraft(obs,{expectedContext:tx.getContext()}),'committed');
 assert.deepEqual(JSON.parse(f.getRaw()).pendingCatchIds,['event-a']);
 assert.deepEqual(current.catchBatch,[event]);assert.deepEqual(current.catchEvent,event);
 assert.deepEqual(current.party,obs.party);assert.deepEqual(context.live.catchBatch,[]);
 const rejected=createLinkDraftTransaction({...policy,persist:(next,{saveDraft})=>{
  const value={draft:next,baseRevision:3,dirty:true,baseFingerprint:'published:3',pendingCatchIds:[]};saveDraft(value);return value;
 }});
 assert.equal(rejected.commitDraft(obs,{expectedContext:rejected.getContext()}),'rejected');
 assert.deepEqual(JSON.parse(f.getRaw()).pendingCatchIds,['event-a']);
});
