import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeRejuvMarshal,observeRejuvSave,rejuvSpriteRect} from '../public/rejuv-link.mjs';
import {defaults,cleanState,onAir,archivePokemonRecord,recordHallOfFame,cleanCatchEvent,restorePendingCatches} from '../public/model.mjs';
import {reviewNewObservations,bootstrapObservedRoster,bindObservedRoster,attachLinkEvidence,reconcileObservedRoster,compareObservations,prepareObservedEvolution,observedEvolutionDelivery,rejuvRosterFingerprint} from '../public/rejuv-intelligence.mjs';
import {publishedCatchEvents} from '../public/effects.mjs';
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

// Catalog rows below are synthetic relationship fixtures, not Rejuvenation content.
async function evolutionSetup(){
 const before=Buffer.from(first),after=Buffer.from(advanced);
 for(const bytes of [before,after])bytes.write('14.0.24',bytes.indexOf('14.0.20'));
 const n=after.indexOf('SYNTHETIC');after.write('EVOLVEDXX',n);after.write('EVOLVEDXX',after.indexOf('SYNTHETIC',n+9));
 const a=await observeRejuvSave(before,key),o=await observeRejuvSave(after,key);
 const species=[{species:'SYNTHETIC',formIndex:0,form:'Base',name:'Synthetic',moves:[],evolutions:[{to:'EVOLVEDXX',method:'Level',parameter:6}]},{species:'EVOLVEDXX',formIndex:0,form:'Base',name:'Evolved',moves:[],evolutions:[]}];
 const catalog={species};let s=bootstrapObservedRoster(defaults(),a,catalog);const b=bindObservedRoster(s,a);s=attachLinkEvidence(s,a,catalog,b);
 return {a,o,catalog,s,b};
}
test('Catalog-consistent evolution candidate is durable private evidence, never an inferred gameplay event',async()=>{
 const {o,catalog,s,b}=await evolutionSetup();const id=s.party[0].instanceId;
 const plan=reconcileObservedRoster(s,o,catalog,new Map(),b,{automatic:true,evolutionCatalogVersion:'14.0.24'});
 const result=attachLinkEvidence(plan.next,o,catalog,plan.binding,{changes:plan.changes});
 const e=result.adventureEvents.find(e=>e.pokemonId===id);assert.equal(e.kind,'link-observed');assert.equal(result.party[0].instanceId,id);assert.equal(e.previousName,'Synthetic');assert.equal(e.name,'Evolved');
 assert.deepEqual(e.evolutionCandidate,{basis:'catalog-consistent',version:'14.0.24',fromSpecies:'SYNTHETIC',toSpecies:'EVOLVEDXX',fromForm:0,toForm:0,fromSave:1,toSave:2});
 assert.deepEqual(cleanState(JSON.parse(JSON.stringify(result))).adventureEvents,result.adventureEvents);
 assert.ok(!JSON.stringify(onAir(result)).includes('evolutionCandidate'));assert.deepEqual(result.catchBatch,s.catchBatch);assert.deepEqual(result.catchEvent,s.catchEvent);
 assert.throws(()=>reconcileObservedRoster(result,o,catalog,new Map(),plan.binding,{automatic:true,evolutionCatalogVersion:'14.0.24'}),/not advanced/);
 const bad=structuredClone(result);bad.adventureEvents.find(e=>e.pokemonId===id).evolutionCandidate.toSave=99;assert.equal(cleanState(bad).adventureEvents.find(e=>e.pokemonId===id).evolutionCandidate,undefined);
});
test('Evolution evidence fails closed for absent catalog attestation, skipped saves, changed version, restored baseline, ambiguous forms or missing edge',async()=>{
 const {o,catalog,s,b}=await evolutionSetup();const classify=(options={})=>reconcileObservedRoster(s,options.o||o,options.catalog||catalog,new Map(),options.binding||b,{automatic:true,evolutionCatalogVersion:'14.0.24',...options.opts}).next.adventureEvents.find(e=>e.pokemonId===s.party[0].instanceId);
 for(const options of [
  {opts:{evolutionCatalogVersion:null}},{opts:{evolutionCatalogVersion:'14.0.20'}},{o:{...o,saveCount:3}},{binding:{...b,observationVersion:undefined,observedLabels:undefined}},
  {catalog:{species:catalog.species.map((r,i)=>i===0?{...r,evolutions:[]}:r)}},
  {catalog:{species:[...catalog.species,{...catalog.species[1],form:'Other',formIndex:1}]}},
  {catalog:{species:[...catalog.species,{...catalog.species[0]}]}},
  {catalog:{species:catalog.species.map((r,i)=>i===1?{...r,evolutions:[{to:'SYNTHETIC',method:'Level'}]}:r)}}
 ])assert.equal(classify(options).evolutionCandidate,undefined);
});

// Generated synthetic 128×64 icon pairs; no game art or real save bytes.
const transitionArt=["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAABACAYAAADS1n9/AAABXklEQVR4nO3cwW0CQQyF4Q1KL6EZ0kxSRtIMNAPVkNNG0Qqk7IzHY/v93wkuxm95DMuFZQEAAAAAAABQ34vVoNPX9W41678un0ez/Xtlzd89YEbwrZlFyJ7/0PPCEcIvy7w9KuRvLkCU8CvvfarkbypAtPArr70q5e/6CkB+uwsQtf2r0ftVy88JII4CiKMA4l5HDT5/vP0+fv++TZ/jLUv+ISfA36UfPfee4y1TfvMCPFty7/JWc7xly889gDgKIM68AM9uVPbewFjN8ZYt/5ATYLtk69JWc7xlyj/sZ6DVslne9K0s+bkHEEcBxFEAcRRAHAUQRwHEUQBxFEAcBRBHAcRRAHEUQBwFEEcBxFEAcRRAHAUQRwHEUQBxFEAcBRC3uwCR/prtkdH7VcvPCSCuqQBRPwVee1XK33wCRLsI3vtUyd/1FRDlIszao0J+/ivYiHp+AAAAAAAABPcDjUObLJtzDbcAAAAASUVORK5CYII=", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAABACAYAAADS1n9/AAABXklEQVR4nO3cwW0CQQyF4Q1KR6EOUkBSXlIA1AE1kdNG0Qqk7IzHY/v93wkuxm95DMuFZQEAAAAAAABQ34vVoK/T9W41678+L0ez/Xtlzd89YEbwrZlFyJ7/0PPCEcIvy7w9KuRvLkCU8CvvfarkbypAtPArr70q5e/6CkB+uwsQtf2r0ftVy88JII4CiKMA4l5HDf44v/0+/n6/TZ/jLUv+ISfA36UfPfee4y1TfvMCPFty7/JWc7xly889gDgKIM68AM9uVPbewFjN8ZYt/5ATYLtk69JWc7xlyj/sZ6DVslne9K0s+bkHEEcBxFEAcRRAHAUQRwHEUQBxFEAcBRBHAcRRAHEUQBwFEEcBxFEAcRRAHAUQRwHEUQBxFEAcBRC3uwCR/prtkdH7VcvPCSCuqQBRPwVee1XK33wCRLsI3vtUyd/1FRDlIszao0J+/ivYiHp+AAAAAAAABPcDHJWbYOLtq7IAAAAASUVORK5CYII="];
async function transitionSetup(){
 const {o,catalog,s,b}=await evolutionSetup();catalog.species.forEach((r,i)=>r.dex=i+1);
 const plan=reconcileObservedRoster(s,o,catalog,new Map(),b,{automatic:true,evolutionCatalogVersion:'14.0.24'});
 assert.equal(plan.changes,1);const paths=['Pokemon/icon001.png','Pokemon/icon002.png'],reads=[];
 const decode=async r=>{reads.push(r);return transitionArt[r.path===paths[0]?0:1]};
 return {o,catalog,s,b,plan,paths,reads,decode};
}
test('Observed evolution resolves exact old/new private icon pairs before commit, retains identity and projects only a bounded labeled presentation',async()=>{
 const {o,catalog,s,b,plan,paths,reads,decode}=await transitionSetup();const before=JSON.stringify(s),unprepared=JSON.stringify(plan.next);
 const ready=await prepareObservedEvolution(s,plan,o,catalog,paths,decode,{stillAuthorized:()=>true,priorBinding:b});assert.ok(ready);
 assert.deepEqual(reads.map(r=>[r.path,r.formIndex,r.shiny]),[[paths[0],0,false],[paths[1],0,false]]);
 assert.equal(ready.plan.next.party[0].instanceId,s.party[0].instanceId);assert.equal(ready.plan.next.party[0].image,transitionArt[1]);assert.equal(ready.presentation.previousImage,transitionArt[0]);assert.equal(ready.plan.binding.expected,rejuvRosterFingerprint(ready.plan.next));assert.equal(JSON.stringify(s),before);assert.equal(JSON.stringify(plan.next),unprepared);
 const committed=attachLinkEvidence(ready.plan.next,o,catalog,ready.plan.binding,{changes:ready.plan.changes});assert.deepEqual(committed.catchBatch,s.catchBatch);assert.equal(committed.adventureEvents.at(-1).kind,'link-observed');assert.ok(committed.adventureEvents.at(-1).evolutionCandidate);
 const presentation=cleanCatchEvent(ready.presentation);assert.equal(presentation.observedEvolution,true);assert.equal(presentation.previousName,'Synthetic');assert.equal(presentation.name,'Evolved');assert.equal(presentation.previousImage,transitionArt[0]);assert.equal(presentation.image,transitionArt[1]);
 assert.equal(observedEvolutionDelivery(committed,presentation,{authorized:true,now:presentation.at}).instanceId,s.party[0].instanceId);
 for(const options of [{authorized:false,now:presentation.at},{authorized:true,now:presentation.at+120001},{authorized:true,now:presentation.at-1},{authorized:true,now:presentation.at,alreadyDelivered:[presentation.id]}])assert.equal(observedEvolutionDelivery(committed,presentation,options),null);
 for(const bad of [{...presentation,previousImage:''},{...presentation,image:transitionArt[0]},{...presentation,previousName:'Wrong'},{...presentation,observedEvolution:false}])assert.equal(observedEvolutionDelivery(committed,bad,{authorized:true,now:presentation.at}),null);
 const outgoing=onAir(cleanState({...committed,catchEvent:presentation,catchBatch:[presentation]}));assert.equal(outgoing.catchEvent.previousImage,transitionArt[0]);assert.equal(outgoing.catchEvent.image,transitionArt[1]);assert.ok(!('adventureEvents' in outgoing));assert.ok(!('linkEvidence' in outgoing));assert.ok(!('pc' in outgoing));assert.ok(!JSON.stringify(outgoing.catchEvent).includes('pokemonId'));
 const baseline={instance:'synthetic-output',revision:1,catchEnabled:true,holding:false,catchBatch:[]},published={...baseline,revision:2,catchEvent:presentation,catchBatch:[presentation]};assert.deepEqual(publishedCatchEvents(baseline,published,presentation.at).map(e=>e.id),[presentation.id]);assert.deepEqual(publishedCatchEvents(null,published,presentation.at),[]);assert.deepEqual(publishedCatchEvents(published,{...published,revision:3},presentation.at),[]);assert.deepEqual(restorePendingCatches(committed,[presentation.id],published),[]);
});
test('Evolution art preparation is opt-in and fails closed for canceled reads, ambiguous paths, missing art, missing prior source palette, and zero new events',async()=>{
 const {o,catalog,s,b,plan,paths,decode}=await transitionSetup();const options={stillAuthorized:()=>true,priorBinding:b};
 assert.equal(await prepareObservedEvolution(s,plan,o,catalog,paths,decode),null);
 assert.equal(await prepareObservedEvolution(s,plan,o,catalog,paths.slice(0,1),decode,options),null);
 assert.equal(await prepareObservedEvolution(s,plan,o,catalog,[...paths,'Other/Pokemon/icon001.png'],decode,options),null);
 assert.equal(await prepareObservedEvolution(s,{...plan,changes:0},o,catalog,paths,decode,options),null);
 assert.equal(await prepareObservedEvolution(s,plan,o,catalog,paths,async()=>{throw Error('decode failed')},options),null);
 const old=new Map(b.observedLabels);old.set(o.party[0].identity,{...old.get(o.party[0].identity),shiny:null});assert.equal(await prepareObservedEvolution(s,plan,o,catalog,paths,decode,{...options,priorBinding:{...b,observedLabels:old}}),null);
 let armed=true,count=0;const canceled=await prepareObservedEvolution(s,plan,o,catalog,paths,async()=>{count++;armed=false;return transitionArt[0]},{...options,stillAuthorized:()=>armed});assert.equal(canceled,null);assert.equal(count,1);
});

// KD-A03: synthetic observation only, reuse actual canonical pairing and reconciliation.
test('adjacent new observations can be staged for review without inferring capture',async()=>{
 const {a,s,b}=await setup();const before=JSON.stringify(s),sourceId='f'.repeat(64);
 const o={...a,saveCount:a.saveCount+1,party:[...a.party,{...a.party[0],identity:sourceId,slot:1}]};
 const review=reviewNewObservations(s,o,b);
 assert.equal(review.status,'ready-for-review');assert.equal(review.rows.length,1);
 assert.equal(review.rows[0].identity,sourceId);assert.equal(review.rows[0].acquisition,'unknown');
 assert.equal(review.rows[0].placement,'Party 2');assert.equal(JSON.stringify(s),before);
 assert.throws(()=>reconcileObservedRoster(s,o,{},new Map(),b,{automatic:true}),/manual review/);
 const choices=new Map([[sourceId,'@new']]);
 assert.equal(reviewNewObservations(s,o,b,choices).status,'review-required');
 const plan=reconcileObservedRoster(s,o,{},choices,b);
 assert.equal(plan.next.party[0].instanceId,s.party[0].instanceId);
 assert.notEqual(plan.next.party[1].instanceId,s.party[0].instanceId);
 assert.ok(plan.next.adventureEvents.some(e=>e.kind==='link-observed'&&e.pokemonId===plan.next.party[1].instanceId));
 assert.deepEqual(plan.next.catchBatch,s.catchBatch);assert.deepEqual(plan.next.catchEvent,s.catchEvent);
 const accepted=attachLinkEvidence(plan.next,o,{},plan.binding,{changes:plan.changes});
 assert.equal(reviewNewObservations(accepted,o,plan.binding).status,'review-required');
 assert.ok(!('adventureEvents' in onAir(accepted)));assert.ok(!('linkEvidence' in onAir(accepted)));
 assert.equal(JSON.stringify(s),before);
});
