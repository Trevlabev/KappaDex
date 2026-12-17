import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,cleanState,onAir,occupiedPokemon,adventureTimeline} from '../public/model.mjs';
import {bootstrapObservedRoster,bindObservedRoster,reconcileObservedRoster,attachLinkEvidence,createRejuvCheckpoint,restoreRejuvCheckpoint,rejuvCollisionReview,reviewNewObservations} from '../public/rejuv-intelligence.mjs';
const id=n=>(n+1).toString(16).padStart(64,'0');
const mk=(n,box,slot)=>({identity:id(n),box,slot,species:'FIXTUREMON',nickname:'Synthetic '+n,form:0,egg:false,shiny:false,level:5,hp:10,totalHp:10});
function observation(total,collision=false){
 const rows=Array.from({length:total},(_,n)=>mk(n,n<6?null:Math.floor((n-6)/30),n<6?n:(n-6)%30));
 if(collision)for(let n=0;n<6;n++)rows[total-1-n].identity=rows[20+n].identity;
 return {schema:'kappadex.rejuv-observation.v1',version:'14.0.27',trainerIdentity:'a'.repeat(64),saveCount:100,party:rows.slice(0,6),storage:rows.slice(6),dex:[]};
}
function setup(o){const seed=bootstrapObservedRoster(defaults(),o),binding=bindObservedRoster(seed,o);return {state:attachLinkEvidence(seed,o,{},binding),binding}}
const list=s=>[...s.party.filter(occupiedPokemon),...s.pc].map(p=>p.instanceId);
function across(o,step=1){const n=structuredClone(o);n.saveCount+=step;const p=n.party[0],q=n.storage[0];n.party[0]={...q,box:null,slot:0};n.storage[0]={...p,box:0,slot:0};return n}
test('944 entries / 938 source pairs import separately, no matching forms needed',()=>{
 const o=observation(944,true);assert.equal(new Set([...o.party,...o.storage].map(p=>p.identity)).size,938);
 const {state,binding}=setup(o);
 assert.equal(state.pc.length,938);assert.equal(list(state).length,new Set(list(state)).size);assert.equal(list(state).length,944);
 assert.equal(rejuvCollisionReview(o).count,12);assert.equal(binding.held.size,12);
 assert.equal(state.linkEvidence.members.length,944);assert.equal(state.linkEvidence.members.filter(x=>x.unresolvedIdentity).length,12);assert.equal(state.adventureEvents.length,0);
 assert.equal(state.pc[14].nickname,'Synthetic 20');assert.equal(state.pc.at(-1).nickname,'Synthetic 943');
 assert.ok(!('linkEvidence' in onAir(state)));assert.ok(!JSON.stringify(onAir(state)).includes(o.trainerIdentity));
});
test('known party/PC transfer syncs through held collisions and survives private checkpoint restore',async()=>{
 const o=observation(944,true),{state,binding}=setup(o),old=structuredClone(state),n=across(o);
 // Deliberately change untrusted payload with the same ambiguous pair and slot. Never reassign it.
 n.storage.at(-1).nickname='Do not overwrite';n.storage.at(-1).level=99;
 const c=await createRejuvCheckpoint(state,binding,new Uint8Array(32));assert.equal(c.version,2);
 const restored=await restoreRejuvCheckpoint(state,JSON.stringify(c));assert.equal(restored.binding.held.size,12);
 const plan=reconcileObservedRoster(state,n,{},new Map(),restored.binding,{automatic:true});
 assert.equal(plan.next.party[0].instanceId,state.pc[0].instanceId);assert.equal(plan.next.pc[0].instanceId,state.party[0].instanceId);
 assert.equal(plan.changes,2);assert.deepEqual(plan.next.pc.at(-1),state.pc.at(-1));assert.deepEqual(state,old);
 const accepted=attachLinkEvidence(plan.next,n,{},plan.binding,{changes:plan.changes});
 assert.throws(()=>reconcileObservedRoster(accepted,n,{},new Map(),plan.binding,{automatic:true}),/not advanced/);
 const noChange=reconcileObservedRoster(accepted,{...n,saveCount:n.saveCount+1},{},new Map(),plan.binding,{automatic:true});
 assert.equal(noChange.changes,0);assert.deepEqual(list(noChange.next),list(accepted));
});
test('changed ambiguity and formerly unique collisions stop atomically; missing IDs are held',()=>{
 const o=observation(944,true);o.storage[70].identity=null;
 const {state,binding}=setup(o);assert.equal(binding.held.size,13);
 const future=across(o),snapshot=JSON.stringify(state);
 future.storage.pop();
 assert.throws(()=>reconcileObservedRoster(state,future,{},new Map(),binding,{automatic:true}),/Unresolved identities changed/);
 assert.equal(JSON.stringify(state),snapshot);
 const bad=across(o); bad.storage[5].identity=bad.storage[8].identity;
 assert.throws(()=>reconcileObservedRoster(state,bad,{},new Map(),binding,{automatic:true}),/Unresolved identities changed/);
 const fake=structuredClone(o);fake.storage[0].identity='@b:0:0';assert.throws(()=>bootstrapObservedRoster(defaults(),fake),/Invalid source identity/);
});
test('138-member synthetic round trip and schema-1 pairing migration preserve identities',async()=>{
 const o=observation(138),{state,binding}=setup(o),c=await createRejuvCheckpoint(state,binding,new Uint8Array(32));
 assert.equal(c.version,1);
 const restored=await restoreRejuvCheckpoint(state,JSON.stringify(c));
 const plan=reconcileObservedRoster(state,across(o),{},new Map(),restored.binding,{automatic:true});
 assert.equal(plan.next.party[0].instanceId,state.pc[0].instanceId);
 assert.deepEqual(list(plan.next).sort(),list(state).sort());
});
test('existing records require explicit matches, but existing history alone does not require hundreds of matches',()=>{
 const o=observation(138),{state}=setup(o);
 assert.throws(()=>reconcileObservedRoster(state,o),/Choose a pairing/);
 const existingHistory=cleanState({...defaults(),encounters:3});
 const plan=reconcileObservedRoster(existingHistory,o);
 assert.equal(plan.next.encounters,3);assert.equal(list(plan.next).length,138);
 assert.equal(new Set(list(plan.next)).size,138);
});
test('new observation review works alongside held slots; acceptance never identifies a held individual',()=>{
 const o=observation(944,true),{state,binding}=setup(o),n=structuredClone(o);
 n.saveCount++;n.storage.push(mk(1500,40,0));
 const review=reviewNewObservations(state,n,binding);
 assert.equal(review.status,'ready-for-review');assert.equal(review.rows.length,1);
 const plan=reconcileObservedRoster(state,n,{},new Map([[id(1500),'@new']]),binding);
 assert.equal(list(plan.next).length,945);assert.equal(plan.binding.held.size,12);
});

test('serialized synthetic 14.0.27 data decodes in both sizes and preserves source pairs and moves',async()=>{
 const [{observeRejuvSave},{fixture}]=await Promise.all([import('../public/rejuv-link.mjs'),import('./rejuv-collision-fixture.mjs')]);
 for(const total of [138,944]){
  const key=new Uint8Array(32),o=await observeRejuvSave(fixture(total),key),future=await observeRejuvSave(fixture(total,true),key);
  assert.equal(new Set([...o.party,...o.storage].map(x=>x.identity)).size,total===944?938:138);
  const {state,binding}=setup(o),plan=reconcileObservedRoster(state,future,{},new Map(),binding,{automatic:true});
  assert.equal(plan.next.party[0].instanceId,state.pc[0].instanceId);
  assert.equal(plan.next.pc[0].instanceId,state.party[0].instanceId);
  assert.equal(list(plan.next).length,total);
 }
});

test('2975 → 2978: hold 12 ambiguous records and newcomer, advance independent roster, review once',async()=>{
 const {planWatchedRoster}=await import('../public/rejuv-intelligence.mjs');
 const a=observation(945,true);a.saveCount=2975;
 const {state,binding}=setup(a),b=across(a,3);
 b.storage.push(mk(990,31,9));b.party[1].level=11;
 const first=planWatchedRoster(state,b,{},binding);
 assert.equal(first.partial,true);assert.equal(first.binding.saveCount,2975);
 assert.equal(first.next.party[1].level,'11');assert.equal(first.next.party[0].instanceId,state.pc[0].instanceId);
 assert.equal(first.next.pc.length,939);assert.deepEqual(first.next.pc[14],state.pc[14]);
 assert.deepEqual(first.next.linkEvidence,state.linkEvidence);
 assert.deepEqual(list(first.next).sort(),list(state).sort());
 assert.equal(reviewNewObservations(first.next,b,first.binding).rows.length,1);
 assert.equal(planWatchedRoster(first.next,b,{},first.binding).changes,0);
 const later=structuredClone(b);later.saveCount++;later.party[1].level=12;
 const second=planWatchedRoster(first.next,later,{},first.binding);
 assert.equal(second.next.party[1].level,'12');
 const full=reconcileObservedRoster(second.next,later,{},new Map([[id(990),'@new']]),second.binding);
 assert.equal(full.changes,1);assert.equal(full.next.pc.length,940);
 assert.equal(full.binding.saveCount,2979);
 assert.throws(()=>planWatchedRoster(second.next,b,{},second.binding));
});
test('moving collision freezes affected cells without blocking unrelated levels',async()=>{
 const {planWatchedRoster}=await import('../public/rejuv-intelligence.mjs');
 const a=observation(944,true),{state,binding}=setup(a),b=structuredClone(a);
 b.saveCount++;b.party[2].level=13;
 const [x,y]=[b.storage[14],b.storage[1]];
 b.storage[14]={...y,slot:14};b.storage[1]={...x,slot:1};
 const r=planWatchedRoster(state,b,{},binding);
 assert.equal(r.next.party[2].level,'13');
 for(const p of [state.pc[1],state.pc[14]])assert.equal(r.next.pcBoxes.cells[p.instanceId],state.pcBoxes.cells[p.instanceId]);
 assert.equal(r.next.adventureEvents.length,1);
});
test('runtime freezes paired collisions while showing a trusted unsaved level',async()=>{
 const {liveSession}=await import('../public/kappalink-live.mjs');
 const saved=observation(945,true),{state:draft,binding}=setup(saved);
 const live=liveSession(),now=Date.now(),frame={time:now,session:'t',seq:1};
 const c={draft,binding,saved,now};
 live.accept(frame,saved,c);
 const o=structuredClone(saved);o.party[1].level=13;o.storage[14].level=12;
 const r=live.accept({...frame,seq:2},o,c);
 assert.equal(r.roster.party[1].level,'13');assert.equal(r.roster.pc[14].level,'5');
 assert.equal(r.held,12);assert.equal(r.changes.length,1);
 o.storage[14].identity=id(990);
 const limited=live.accept({...frame,seq:3},o,c);
 assert.equal(limited.limited,true);assert.equal(limited.roster.party[1].level,'13');
 assert.equal(limited.roster.pc[14].instanceId,draft.pc[14].instanceId);assert.equal(limited.roster.pc[14].level,'5');
 assert.equal(limited.changes.length,0);
 assert.equal(live.accept({...frame,seq:4},o,c).limited,true);
 assert.equal(live.accept({...frame,seq:5},saved,c).aligned,true);
 assert.equal(draft.party[1].level,'5');
});

test('opt-in privately adds a clear newcomer who takes a full-party slot, preserving every known and held individual',async()=>{
 const {planWatchedRoster}=await import('../public/rejuv-intelligence.mjs');
 const a=observation(946,true);a.saveCount=2979;
 const {state,binding}=setup(a),b=structuredClone(a);b.saveCount++;
 const prior=b.party[0];b.party[0]=mk(1800,null,0);b.storage.push({...prior,box:31,slot:10});b.party[2].level=16;
 const priorOutput=onAir(state),off=planWatchedRoster(state,b,{},binding);
 assert.equal(off.partial,true);assert.equal(list(off.next).length,946);
 assert.equal(off.next.party[0].instanceId,state.party[0].instanceId);
 const on=planWatchedRoster(state,b,{},binding,null,{addClearNew:true});
 assert.equal(on.addedAutomatically,1);
 assert.equal(on.binding.saveCount,2980);
 assert.equal(on.binding.held.size,12);
 assert.equal(list(on.next).length,947);
 assert.equal(new Set(list(on.next)).size,947);
 assert.ok(list(state).every(x=>list(on.next).includes(x)));
 assert.equal(on.binding.links.get(prior.identity),state.party[0].instanceId);
 assert.equal(on.next.pcBoxes.placements[state.party[0].instanceId],31);
 assert.equal(on.next.party[2].level,'16');
 const observed=on.next.adventureEvents.find(x=>x.pokemonId===on.next.party[0].instanceId);
 assert.equal(observed.kind,'link-observed');
 assert.equal(observed.assumedCaught,true);
 assert.match(adventureTimeline(cleanState(on.next)).find(e=>e.event?.id===observed.id).title,/Caught \(assumed from save\)/);
 assert.equal(on.next.encounters,state.encounters);
 assert.deepEqual(onAir(state),priorOutput);
 assert.throws(()=>planWatchedRoster(on.next,b,{},on.binding,null,{addClearNew:true}),/reversed or repeated/);
 const c={...b,saveCount:2981};
 assert.equal(planWatchedRoster(on.next,c,{},on.binding,null,{addClearNew:true}).changes,0);
});

test('opt-in does not replace disappearing individuals, claim a colliding newcomer, or infer additions across skipped saves',async()=>{
 const {planWatchedRoster}=await import('../public/rejuv-intelligence.mjs');
 const a=observation(138),{state,binding}=setup(a);
 const missing=structuredClone(a);missing.saveCount++;missing.party[0]=mk(900,null,0);
 assert.throws(()=>planWatchedRoster(state,missing,{},binding,null,{addClearNew:true}),/no longer observed/);
 const colliding=structuredClone(a);colliding.saveCount++;colliding.storage.push({...colliding.party[0],box:20,slot:0});
 const conflict=planWatchedRoster(state,colliding,{},binding,null,{addClearNew:true});
 assert.equal(conflict.partial,true);assert.equal(conflict.addedAutomatically,undefined);
 assert.deepEqual(list(conflict.next).sort(),list(state).sort());
 const skipped=structuredClone(a);skipped.saveCount+=2;skipped.storage.push(mk(901,20,0));
 const gap=planWatchedRoster(state,skipped,{},binding,null,{addClearNew:true});
 assert.equal(gap.partial,true);assert.equal(list(gap.next).length,138);
});

test('only recent assumed catches with explicit consent can produce an overlay delivery',async()=>{
 const {planWatchedRoster,assumedCatchDeliveries}=await import('../public/rejuv-intelligence.mjs');
 const {cleanCatchEvent}=await import('../public/model.mjs');
 const a=observation(138),{state,binding}=setup(a),b=structuredClone(a);b.saveCount++;
 b.storage.push(mk(1800,22,0));
 b.storage.push({...mk(1801,22,1),egg:true});
 const plan=planWatchedRoster(state,b,{},binding,null,{addClearNew:true});
 assert.equal(plan.addedAutomatically,2);assert.equal(plan.assumedCatchIds.length,1);
 const ids=plan.assumedCatchIds,ctx={authorized:true};
 assert.deepEqual(assumedCatchDeliveries(plan.next,ids),[]);
 assert.deepEqual(assumedCatchDeliveries(plan.next,ids,{...ctx,alreadyDelivered:ids}),[]);
 assert.deepEqual(assumedCatchDeliveries(plan.next,ids,{...ctx,now:Date.now()+121000}),[]);
 assert.deepEqual(assumedCatchDeliveries(plan.next,[ids[0],ids[0]],ctx),[]);
 const [delivery]=assumedCatchDeliveries(plan.next,ids,ctx);
 assert.equal(delivery.member.nickname,'Synthetic 1800');
 const packet=cleanCatchEvent({id:delivery.id,name:delivery.member.name,at:Date.now(),kind:'caught',assumedCaught:true});
 assert.equal(packet.assumedCaught,true);
 assert.equal(cleanCatchEvent({...packet,kind:'gift'}).assumedCaught,undefined);
 assert.ok(!JSON.stringify(onAir(plan.next)).includes('assumedCaught'));
});

test('streaming sync imports independent clear newcomers while moved collision rows stay held',async()=>{
 const {planWatchedRoster}=await import('../public/rejuv-intelligence.mjs');
 const a=observation(946,true);a.saveCount=2980;
 const {state,binding}=setup(a),b=structuredClone(a);b.saveCount++;
 const [x,y]=[b.storage[14],b.storage[1]];
 b.storage[14]={...y,slot:14};b.storage[1]={...x,slot:1};
 b.storage.push(mk(1900,41,1));b.party[2].level=19;
 const plan=planWatchedRoster(state,b,{},binding,null,{addClearNew:true});
 assert.equal(plan.partial,true);assert.equal(plan.binding.saveCount,2980);
 assert.equal(plan.binding.partialSave,2981);assert.equal(plan.addedAutomatically,1);
 assert.equal(plan.next.party[2].level,'19');
 for(const p of [state.pc[1],state.pc[14]])assert.equal(plan.next.pcBoxes.cells[p.instanceId],state.pcBoxes.cells[p.instanceId]);
 assert.ok(list(state).every(x=>list(plan.next).includes(x)));
 assert.equal(plan.next.pc.length,941);
 const newId=plan.binding.links.get(id(1900));
 assert.ok(plan.next.linkEvidence.members.some(x=>x.id===newId&&x.sourceForm===0));
 assert.deepEqual(plan.next.linkEvidence.history,state.linkEvidence.history);
 assert.equal(plan.assumedCatchIds,undefined);
 const again=planWatchedRoster(plan.next,b,{},plan.binding,null,{addClearNew:true});
 assert.equal(again.changes,0);assert.deepEqual(list(again.next),list(plan.next));
 const c=structuredClone(b);c.saveCount++;c.storage.push(mk(1901,41,2));
 const later=planWatchedRoster(again.next,c,{},again.binding,null,{addClearNew:true});
 assert.equal(later.addedAutomatically,1);
 assert.notEqual(later.binding.links.get(id(1901)),newId);
 assert.deepEqual(onAir(state).party,onAir(plan.next).party.map((p,i)=>i===2?onAir(state).party[i]:p));
});


test('live preview keeps showing safe updates after a partially accepted saved baseline',async()=>{
 const {planWatchedRoster}=await import('../public/rejuv-intelligence.mjs');
 const {liveSession}=await import('../public/kappalink-live.mjs');
 const a=observation(946,true),{state,binding}=setup(a),b=structuredClone(a);b.saveCount++;
 const [x,y]=[b.storage[14],b.storage[1]];
 b.storage[14]={...y,slot:14};b.storage[1]={...x,slot:1};
 const plan=planWatchedRoster(state,b,{},binding);
 const live=structuredClone(b);live.party[2].level=79;
 const result=liveSession().accept({time:Date.now(),session:'t',seq:1},live,{saved:b,binding:plan.binding,draft:plan.next});
 assert.equal(result.limited,true);assert.equal(result.roster.party[2].level,'79');assert.equal(result.roster.pc[14].instanceId,state.pc[14].instanceId);
 assert.equal(plan.next.party[2].level,'5');assert.deepEqual(result.roster.adventureEvents,plan.next.adventureEvents);
});
