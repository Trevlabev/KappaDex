import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeRejuvMarshal,observeRejuvSave,rejuvSpriteRect} from '../public/rejuv-link.mjs';
import {defaults,cleanState,onAir,archivePokemonRecord,recordHallOfFame} from '../public/model.mjs';
import {bootstrapObservedRoster,bindObservedRoster,attachLinkEvidence,reconcileObservedRoster,compareObservations} from '../public/rejuv-intelligence.mjs';
import {referenceTypes} from '../public/species-reference.mjs';
// Three synthetic Ruby Marshal 4.8 fixtures, generated using Ruby Marshal.dump on
// plain test-only classes. No actual game saves, assets, or trainer information.
const first=Buffer.from('BAh7CkkiDFRyYWluZXIGOgZFVG86DFRyYWluZXIKOghAaWRpA0DiAToOQHNlY3JldElEaQMGEg86C0BwYXJ0eVsIbzoMUG9rZW1vbhI6EEBwZXJzb25hbElEaQ86D0B0cmFpbmVySURpA0DiAToNQHNwZWNpZXM6DlNZTlRIRVRJQzoKQGZvcm1pADoKQG5hbWVJIg5TWU5USEVUSUMGOwBGOgtAbGV2ZWxpCjoPQHNoaW55ZmxhZ0Y6DkBlZ2dzdGVwc2kAOghAaHBpEToNQHRvdGFsaHBpFDoLQG1vdmVzWwA6CEBpdlsLaQZpB2kIaQlpCmkLOghAZXZbC2kAaQBpAGkAaQBpADBvOwoSOwtpEDsMaQNA4gE7DToPSElEREVOX0VHRzsPaQA7EEkiD0hJRERFTl9FR0cGOwBGOxFpBjsSRjsTaWk7FGkROxVpFDsWWwA7F1sLaQZpB2kIaQlpCmkLOxhbC2kAaQBpAGkAaQBpADoMQGJhZGdlc1sHVEY6DUBwb2tlZGV4bzoMUG9rZWRleAY6DUBkZXhMaXN0ewBJIhNQb2tlbW9uU3RvcmFnZQY7AFRvOhNQb2tlbW9uU3RvcmFnZQY6C0Bib3hlc1sGbzoPUG9rZW1vbkJveAc7EEkiElN5bnRoZXRpYyBCb3gGOwBUOg1AcG9rZW1vblsHbzsKEjsLaRE7DGkDQOIBOw06EVNZTlRIRVRJQ19QQzsPaQA7EEkiEVNZTlRIRVRJQ19QQwY7AEY7EWkKOxJGOxNpADsUaRE7FWkUOxZbADsXWwtpBmkHaQhpCWkKaQs7GFsLaQBpAGkAaQBpAGkAMEkiC3N5c3RlbQY7AFRvOhJQb2tlbW9uU3lzdGVtBzoSQGdhbWVfdmVyc2lvbkkiDDE0LjAuMjAGOwBUOhBAc2F2ZV9jb3VudGkGSSILbWFwX2lkBjsAVGkGSSISUG9rZW1vbkdsb2JhbAY7AFRvOhJQb2tlbW9uR2xvYmFsAA==','base64');
const advanced=Buffer.from('BAh7CkkiDFRyYWluZXIGOgZFVG86DFRyYWluZXIKOghAaWRpA0DiAToOQHNlY3JldElEaQMGEg86C0BwYXJ0eVsIbzoMUG9rZW1vbhI6EEBwZXJzb25hbElEaQ86D0B0cmFpbmVySURpA0DiAToNQHNwZWNpZXM6DlNZTlRIRVRJQzoKQGZvcm1pADoKQG5hbWVJIg5TWU5USEVUSUMGOwBGOgtAbGV2ZWxpCzoPQHNoaW55ZmxhZ0Y6DkBlZ2dzdGVwc2kAOghAaHBpEToNQHRvdGFsaHBpFDoLQG1vdmVzWwA6CEBpdlsLaQZpB2kIaQlpCmkLOghAZXZbC2kAaQBpAGkAaQBpADBvOwoSOwtpEDsMaQNA4gE7DToPSElEREVOX0VHRzsPaQA7EEkiD0hJRERFTl9FR0cGOwBGOxFpBjsSRjsTaWk7FGkROxVpFDsWWwA7F1sLaQZpB2kIaQlpCmkLOxhbC2kAaQBpAGkAaQBpADoMQGJhZGdlc1sHVEY6DUBwb2tlZGV4bzoMUG9rZWRleAY6DUBkZXhMaXN0ewBJIhNQb2tlbW9uU3RvcmFnZQY7AFRvOhNQb2tlbW9uU3RvcmFnZQY6C0Bib3hlc1sGbzoPUG9rZW1vbkJveAc7EEkiElN5bnRoZXRpYyBCb3gGOwBUOg1AcG9rZW1vblsHbzsKEjsLaRE7DGkDQOIBOw06EVNZTlRIRVRJQ19QQzsPaQA7EEkiEVNZTlRIRVRJQ19QQwY7AEY7EWkKOxJGOxNpADsUaRE7FWkUOxZbADsXWwtpBmkHaQhpCWkKaQs7GFsLaQBpAGkAaQBpAGkAMEkiC3N5c3RlbQY7AFRvOhJQb2tlbW9uU3lzdGVtBzoSQGdhbWVfdmVyc2lvbkkiDDE0LjAuMjAGOwBUOhBAc2F2ZV9jb3VudGkHSSILbWFwX2lkBjsAVGkGSSISUG9rZW1vbkdsb2JhbAY7AFRvOhJQb2tlbW9uR2xvYmFsAA==','base64');
const wrongVersion=Buffer.from('BAh7CkkiDFRyYWluZXIGOgZFVG86DFRyYWluZXIKOghAaWRpA0DiAToOQHNlY3JldElEaQMGEg86C0BwYXJ0eVsIbzoMUG9rZW1vbhI6EEBwZXJzb25hbElEaQ86D0B0cmFpbmVySURpA0DiAToNQHNwZWNpZXM6DlNZTlRIRVRJQzoKQGZvcm1pADoKQG5hbWVJIg5TWU5USEVUSUMGOwBGOgtAbGV2ZWxpCjoPQHNoaW55ZmxhZ0Y6DkBlZ2dzdGVwc2kAOghAaHBpEToNQHRvdGFsaHBpFDoLQG1vdmVzWwA6CEBpdlsLaQZpB2kIaQlpCmkLOghAZXZbC2kAaQBpAGkAaQBpADBvOwoSOwtpEDsMaQNA4gE7DToPSElEREVOX0VHRzsPaQA7EEkiD0hJRERFTl9FR0cGOwBGOxFpBjsSRjsTaWk7FGkROxVpFDsWWwA7F1sLaQZpB2kIaQlpCmkLOxhbC2kAaQBpAGkAaQBpADoMQGJhZGdlc1sHVEY6DUBwb2tlZGV4bzoMUG9rZWRleAY6DUBkZXhMaXN0ewBJIhNQb2tlbW9uU3RvcmFnZQY7AFRvOhNQb2tlbW9uU3RvcmFnZQY6C0Bib3hlc1sGbzoPUG9rZW1vbkJveAc7EEkiElN5bnRoZXRpYyBCb3gGOwBUOg1AcG9rZW1vblsHbzsKEjsLaRE7DGkDQOIBOw06EVNZTlRIRVRJQ19QQzsPaQA7EEkiEVNZTlRIRVRJQ19QQwY7AEY7EWkKOxJGOxNpADsUaRE7FWkUOxZbADsXWwtpBmkHaQhpCWkKaQs7GFsLaQBpAGkAaQBpAGkAMEkiC3N5c3RlbQY7AFRvOhJQb2tlbW9uU3lzdGVtBzoSQGdhbWVfdmVyc2lvbkkiDDE0LjAuMTkGOwBUOhBAc2F2ZV9jb3VudGkGSSILbWFwX2lkBjsAVGkGSSISUG9rZW1vbkdsb2JhbAY7AFRvOhJQb2tlbW9uR2xvYmFsAA==','base64');
const key=new Uint8Array(32);
async function setup(){const a=await observeRejuvSave(first,key);let s=bootstrapObservedRoster(defaults(),a);const b=bindObservedRoster(s,a);s=attachLinkEvidence(s,a,{},b);return {a,s,b}}
test('Recovered Rejuvenation parser decodes only bounded data and rejects unsupported version',async()=>{
 assert.throws(()=>decodeRejuvMarshal(first.subarray(0,10)),/Marshal/);
 assert.throws(()=>decodeRejuvMarshal(Uint8Array.of(4,8,255)),/unsupported/);
 await assert.rejects(()=>observeRejuvSave(wrongVersion,key),/Unverified save version/);
 const {a}=await setup();assert.equal(a.party.length,2);assert.equal(a.party[1].slot,2);assert.equal(a.party[1].species,'EGG');assert.equal(a.storage.length,1);assert.equal(a.badges,1);
 const text=JSON.stringify(a);for(const secret of ['123456','987654','HIDDEN_EGG','personalID','trainerID'])assert.ok(!text.includes(secret));
 assert.notEqual((await observeRejuvSave(first,new Uint8Array(32).fill(7))).trainerIdentity,a.trainerIdentity);
});
test('Accepted save advances the same instance and refuses stale or absent source',async()=>{
 const {a,s,b}=await setup();const prior=JSON.stringify(s),o=await observeRejuvSave(advanced,key);
 const {next,binding}=reconcileObservedRoster(s,o,{},new Map(),b,{automatic:true});
 assert.equal(next.party[0].instanceId,s.party[0].instanceId);assert.equal(next.party[0].level,'6');assert.equal(next.pc[0].instanceId,s.pc[0].instanceId);assert.equal(next.party[2].name,'Egg');assert.equal(JSON.stringify(s),prior);
 const withEvidence=attachLinkEvidence(next,o,{},binding);assert.equal(withEvidence.linkEvidence.history.length,2);assert.equal(withEvidence.catchEvent,s.catchEvent);
 assert.throws(()=>reconcileObservedRoster(s,a,{},new Map(),b,{automatic:true}),/not advanced/);
 assert.throws(()=>reconcileObservedRoster(s,{...o,storage:[]},{},new Map(),b,{automatic:true}),/not observed/);
 assert.throws(()=>bootstrapObservedRoster(s,o),/empty adventure/);
 assert.throws(()=>reconcileObservedRoster(s,{...o,trainerIdentity:'f'.repeat(64)},{},new Map(),b,{automatic:true}),/Different source/);
});
test('Link evidence, archived records and completion snapshots stay private',async()=>{
 const {s}=await setup();const id=s.party[0].instanceId;
 const done=recordHallOfFame(s,'Synthetic completion');const archived=archivePokemonRecord(done,id,'confirmed-memorial');
 assert.equal(archived.archivedPokemon[0].pokemon.instanceId,id);assert.equal(archived.hallOfFame[0].party[0].instanceId,id);assert.equal(s.party[0].instanceId,id);
 const state=cleanState({...archived,linkWidget:{enabled:true,badges:true,dex:true,location:true}});const pub=onAir(state);
 for(const k of ['linkEvidence','linkWidget','archivedPokemon','hallOfFame','adventureEvents','pc'])assert.ok(!(k in pub),k);
 assert.match(pub.linkWidgetText,/1 badges observed/);assert.doesNotMatch(pub.linkWidgetText,/Map 1/);
 assert.doesNotMatch(JSON.stringify(state.linkEvidence),/trainerIdentity|eggSteps|HIDDEN_EGG/);
 assert.equal(cleanState(state).hallOfFame[0].party[0].name,'SYNTHETIC');
});
test('Recovered artwork crop uses explicit verified form geometry; reference types are independent',()=>{
 assert.throws(()=>rejuvSpriteRect({kind:'icon-pair',width:256,height:128,formIndex:1}),/Unverified/);
 assert.deepEqual(rejuvSpriteRect({kind:'icon-pair',width:256,height:128,formIndex:1,shiny:true,verifiedLayout:true}),{x:128,y:64,width:128,height:64});
 assert.throws(()=>rejuvSpriteRect({kind:'icon-pair',width:256,height:128,formIndex:2,verifiedLayout:true}),/Unsupported/);
 assert.deepEqual(referenceTypes(25),['electric']);
});
test('Both KappaLink paths coexist without conflicting static or dynamically mounted IDs',()=>{
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');const panel=readFileSync(new URL('../public/rejuv-panel.mjs',import.meta.url),'utf8');const manual=html.match(/<details id="kd-link-tools">[\s\S]*?<\/details>/)[0];
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length);
 assert.ok(html.includes('id="kd-link-host"'));assert.ok(manual.includes('id="kd-ironmon-status"'));
 for(const id of [...manual.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]))assert.ok(!panel.includes("'"+id+"'"),id);
});

// Synthetic-only compatibility cases. No creator save or personal identity is embedded.
test('14.0.24 read, fifty-box import, checkpoint and silent sync preserve identities',async()=>{
 const fixture=Buffer.from(first);const offset=fixture.indexOf(Buffer.from('14.0.20'));assert.ok(offset>=0);fixture.write('14.0.24',offset);
 const o=await observeRejuvSave(fixture,key);assert.equal(o.version,'14.0.24');
 const prototype=o.storage[0];o.storage=Array.from({length:60},(_,i)=>({...prototype,identity:(i+1000).toString(16).padStart(64,'0'),box:i<30?48:49,slot:i%30}));
 o.progress.boxNames=Array.from({length:50},(_,i)=>'Synthetic Box '+(i+1));
 let s=bootstrapObservedRoster(defaults(),o);let binding=bindObservedRoster(s,o);s=attachLinkEvidence(s,o,{},binding);
 assert.equal(s.pc.length,60);assert.equal(s.pcBoxes.names.length,50);assert.equal(s.pcBoxes.names[49],'Synthetic Box 50');
 assert.equal(s.pcBoxes.placements[s.pc[29].instanceId],48);assert.equal(s.pcBoxes.placements[s.pc[59].instanceId],49);
 const {next,binding:updated}=reconcileObservedRoster(s,{...o,saveCount:o.saveCount+1},{},new Map(),binding,{automatic:true});
 const after=attachLinkEvidence(next,{...o,saveCount:o.saveCount+1},{},updated);
 assert.deepEqual(after.pc.map(p=>p.instanceId),s.pc.map(p=>p.instanceId));assert.deepEqual(after.pcBoxes.placements,s.pcBoxes.placements);assert.equal(after.linkEvidence.history.length,2);assert.ok(!('linkEvidence' in onAir(after)));
 assert.throws(()=>bootstrapObservedRoster(defaults(),{...o,storage:[{...prototype,box:50,slot:0}]}),/layout/);
 assert.throws(()=>bootstrapObservedRoster(defaults(),{...o,storage:[{...prototype,box:49,slot:30}]}),/layout/);
 const unknown=Buffer.from(fixture);unknown.write('14.0.25',offset);await assert.rejects(()=>observeRejuvSave(unknown,key),/Unverified save version/);
});

// Source bytes are synthetic. A changed species label is not proof of an in-game evolution.
// Preserve the actual save-to-save evidence and never reuse old species artwork.
test('14.0.24 synthetic species transition retains identity, clears stale art and rejects repeat or rollback',async()=>{
 const baseline=Buffer.from(first),after=Buffer.from(advanced);
 for(const bytes of [baseline,after]){const offset=bytes.indexOf('14.0.20');assert.ok(offset>=0);bytes.write('14.0.24',offset);}
 const firstName=after.indexOf('SYNTHETIC');const secondName=after.indexOf('SYNTHETIC',firstName+9);
 assert.ok(firstName>=0&&secondName>firstName);after.write('EVOLVEDXX',firstName);after.write('EVOLVEDXX',secondName);
 const a=await observeRejuvSave(baseline,key),b=await observeRejuvSave(after,key);
 assert.equal(a.version,'14.0.24');assert.equal(b.version,'14.0.24');assert.equal(a.party[0].identity,b.party[0].identity);assert.equal(b.party[0].species,'EVOLVEDXX');
 let state=bootstrapObservedRoster(defaults(),a);const id=state.party[0].instanceId;
 state=cleanState({...state,party:state.party.map((p,i)=>i===0?{...p,image:'data:image/png;base64,AAAA',artSource:'synthetic-only'}:p)});
 const binding=bindObservedRoster(state,a);state=attachLinkEvidence(state,a,{},binding);
 const before=JSON.stringify(state),comparison=compareObservations(a,b);
 assert.equal(comparison.status,'compared');assert.ok(comparison.changes.some(e=>e.kind==='identity-label-changed'&&e.from==='SYNTHETIC'&&e.name==='EVOLVEDXX'));
 const plan=reconcileObservedRoster(state,b,{},new Map(),binding,{automatic:true});
 const result=attachLinkEvidence(plan.next,b,{},plan.binding,{changes:plan.changes});
 assert.equal(result.party[0].instanceId,id);assert.equal(result.party[0].name,'EVOLVEDXX');assert.equal(result.party[0].image,'');assert.equal(result.party[0].artSource,'');
 const events=result.adventureEvents.filter(e=>e.pokemonId===id);assert.equal(events.length,1);assert.equal(events[0].kind,'link-observed');assert.equal(events[0].previousName,'SYNTHETIC');assert.equal(events[0].name,'EVOLVEDXX');
 assert.equal(result.linkEvidence.history.length,2);assert.deepEqual(result.catchBatch,state.catchBatch);assert.deepEqual(result.catchEvent,state.catchEvent);assert.equal(JSON.stringify(state),before);
 for(const old of [a,b])assert.throws(()=>reconcileObservedRoster(result,old,{},new Map(),plan.binding,{automatic:true}),/not advanced/);
});
