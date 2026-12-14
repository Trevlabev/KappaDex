import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createDesktopDraftStore} from '../public/platform.mjs';
import {defaults,cleanState,onAir,startAdventureSession,endAdventureSession,adventureSessionRecap,exportAdventureRecap,setPokemonManagement,pokemonManagement,movePCPokemonBatch,pcBoxCounts,recordAdventureMilestone} from '../public/model.mjs';
import {createLinkDraftTransaction} from '../public/link-draft-transaction.mjs';
import {observeRejuvSave} from '../public/rejuv-link.mjs';
import {bootstrapObservedRoster,bindObservedRoster,attachLinkEvidence,persistRejuvDraft,reconcileObservedRoster} from '../public/rejuv-intelligence.mjs';
const source=readFileSync(new URL('./rejuv-convergence.test.mjs',import.meta.url),'utf8');
function fixture(name){const b=Buffer.from(source.match(new RegExp("const "+name+"=Buffer.from\\('([^']+)','base64'\\)"))[1],'base64');const i=b.indexOf(Buffer.from('14.0.20'));assert.ok(i>=0);b.write('14.0.24',i);return b;}
async function setup(lite){
 const mem=new Map(),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
 // Runtime source-only artifact does not include docs/lite. Use the same
 // canonical adapter source, imported against its model with a temporary copy.
 const {createLitePlatform}=await import('../../docs/lite/shared/platform.mjs');
 const store=lite?createLitePlatform({storage:()=>storage,listen:()=>{},lock:f=>f()}):createDesktopDraftStore({storage:()=>storage});
 store.loadDraft(JSON.stringify);
 const live=cleanState(defaults());let draft=structuredClone(live);const base=0,revision=0,baseFingerprint='fixture',liveFingerprint=baseFingerprint;
 store.saveDraft({draft,baseRevision:base,dirty:false,baseFingerprint,pendingCatchIds:[]});
 const tx=createLinkDraftTransaction({store,encodeDraft:store.encodeDraft,readContext:()=>({draft,live,base,revision,baseFingerprint,liveFingerprint,pendingCatchIds:[]}),canWrite:()=>true,plan:(_state,next)=>({next}),persist:persistRejuvDraft,install:record=>{draft=record.draft;}});
 return {tx,store,live,mem,storage,getDraft:()=>draft};
}
for(const lite of [false,true])test((lite?'Lite':'Desktop')+' exact private store envelope, versioned import and next observation remain unpublished',async()=>{
 const f=await setup(lite),key=new Uint8Array(32),original=JSON.stringify(onAir(f.live));const first=await observeRejuvSave(fixture('first'),key);let next=bootstrapObservedRoster(f.getDraft(),first),binding=bindObservedRoster(next,first);next=attachLinkEvidence(next,first,{},binding);
 assert.equal(f.tx.commitDraft(next,{expectedContext:f.tx.getContext()}),'committed');const id=f.getDraft().party[0].instanceId;
 const advanced=await observeRejuvSave(fixture('advanced'),key),plan=reconcileObservedRoster(f.getDraft(),advanced,{},new Map(),binding,{automatic:true});next=attachLinkEvidence(plan.next,advanced,{},plan.binding);
 assert.equal(f.tx.commitDraft(next,{expectedContext:f.tx.getContext()}),'committed');const stored=JSON.parse(f.store.rawDraft());assert.equal(stored.draft.party[0].instanceId,id);assert.equal(stored.draft.party[0].level,'6');assert.equal(stored.draft.linkEvidence.history.length,2);assert.equal(JSON.stringify(onAir(f.live)),original);assert.ok(!('linkEvidence' in onAir(stored.draft)));
 const approval=f.tx.getContext();const storageKey=lite?'kappadex-lite:v2:draft':'kappadex-draft-v1';const changed={...stored,draft:{...stored.draft,title:'External edit'}};f.storage.setItem(storageKey,JSON.stringify(changed));assert.equal(f.tx.commitDraft(next,{expectedContext:approval}),'conflict');assert.equal(f.storage.getItem(storageKey),JSON.stringify(changed));
});

for(const lite of [false,true])test((lite?'Lite':'Desktop')+' private session persists, accepts Link observations without a capture and closes after reload',async()=>{
 const f=await setup(lite),key=new Uint8Array(32),published=JSON.stringify(onAir(f.live)),first=await observeRejuvSave(fixture('first'),key);
 let next=bootstrapObservedRoster(f.getDraft(),first),binding=bindObservedRoster(next,first);next=attachLinkEvidence(next,first,{},binding);
 const commit=state=>assert.equal(f.tx.commitDraft(state,{expectedContext:f.tx.getContext()}),'committed');commit(next);
 commit(startAdventureSession(f.getDraft(),'Private synthetic session',{at:'2026-12-13T21:00:00.000Z'}));
 const active=f.getDraft().adventureSessions[0],advanced=await observeRejuvSave(fixture('advanced'),key),plan=reconcileObservedRoster(f.getDraft(),advanced,{},new Map(),binding,{automatic:true,at:'2026-12-13T21:10:00.000Z'});
 commit(attachLinkEvidence(plan.next,advanced,{},plan.binding));const reload=f.store.loadDraft(JSON.stringify).draft;
 assert.equal(reload.adventureSessions[0].id,active.id);assert.equal(reload.adventureSessions[0].endedAt,null);
 const recap=adventureSessionRecap(reload,active.id);assert.equal(recap.captures,0);assert.ok(recap.events.length>0);assert.ok(recap.events.every(e=>e.kind==='link-observed'&&e.sessionId===active.id));
 commit(endAdventureSession(reload,{at:'2026-12-13T21:15:00.000Z'}));const persisted=f.store.loadDraft(JSON.stringify).draft;
 assert.equal(adventureSessionRecap(persisted,active.id).elapsedMs,900000);assert.equal(exportAdventureRecap(persisted).linkEvidence.history.length,2);assert.equal(JSON.stringify(onAir(f.live)),published);assert.ok(!('adventureSessions' in onAir(persisted)));
 assert.throws(()=>bootstrapObservedRoster(startAdventureSession(defaults(),'Existing session'),first),/empty adventure/);
});

for(const lite of [false,true])test((lite?'Lite':'Desktop')+' private individual management persists through Link sync and atomic box moves',async()=>{
 const f=await setup(lite),key=new Uint8Array(32),original=JSON.stringify(onAir(f.live));const first=await observeRejuvSave(fixture('first'),key);
 let next=bootstrapObservedRoster(f.getDraft(),first),binding=bindObservedRoster(next,first);next=attachLinkEvidence(next,first,{},binding);
 const commit=state=>assert.equal(f.tx.commitDraft(state,{expectedContext:f.tx.getContext()}),'committed');commit(next);
 const partyId=f.getDraft().party[0].instanceId,storedId=f.getDraft().pc[0].instanceId;
 commit(setPokemonManagement(f.getDraft(),partyId,{protected:true,favorite:true}));commit(setPokemonManagement(f.getDraft(),storedId,{favorite:true}));
 const advanced=await observeRejuvSave(fixture('advanced'),key),plan=reconcileObservedRoster(f.getDraft(),advanced,{},new Map(),binding,{automatic:true});commit(attachLinkEvidence(plan.next,advanced,{},plan.binding));
 assert.deepEqual(pokemonManagement(f.getDraft(),partyId),{protected:true,favorite:true});assert.equal(pokemonManagement(f.getDraft(),storedId).favorite,true);
 commit(movePCPokemonBatch(f.getDraft(),[storedId],2));const reloaded=f.store.loadDraft(JSON.stringify).draft;
 assert.equal(reloaded.pcBoxes.placements[storedId],2);assert.equal(pcBoxCounts(reloaded)[2],1);assert.equal(pokemonManagement(reloaded,storedId).favorite,true);assert.equal(pokemonManagement(reloaded,partyId).protected,true);
 assert.equal(JSON.stringify(onAir(f.live)),original);assert.ok(!('pokemonManagement' in onAir(reloaded)));assert.equal(reloaded.catchBatch.length,0);
});

for(const lite of [false,true])test((lite?'Lite':'Desktop')+' private milestone snapshot persists across accepted Link reconciliation',async()=>{
 const f=await setup(lite),key=new Uint8Array(32),original=JSON.stringify(onAir(f.live)),first=await observeRejuvSave(fixture('first'),key);let next=bootstrapObservedRoster(f.getDraft(),first),binding=bindObservedRoster(next,first);const commit=state=>assert.equal(f.tx.commitDraft(state,{expectedContext:f.tx.getContext()}),'committed');commit(attachLinkEvidence(next,first,{},binding));commit(startAdventureSession(f.getDraft(),'Synthetic'));commit(recordAdventureMilestone(f.getDraft(),'Synthetic boss','boss'));const before=structuredClone(f.getDraft().adventureMilestones);const advanced=await observeRejuvSave(fixture('advanced'),key),plan=reconcileObservedRoster(f.getDraft(),advanced,{},new Map(),binding,{automatic:true});commit(attachLinkEvidence(plan.next,advanced,{},plan.binding));const reload=f.store.loadDraft(JSON.stringify).draft;assert.deepEqual(reload.adventureMilestones,before);assert.equal(reload.party[0].level,'6');assert.equal(before[0].party[0].level,'5');assert.equal(JSON.stringify(onAir(f.live)),original);assert.ok(!('adventureMilestones' in onAir(reload)));assert.throws(()=>bootstrapObservedRoster(recordAdventureMilestone(defaults(),'Existing','personal'),first),/empty adventure/);
});
