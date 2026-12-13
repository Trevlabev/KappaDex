import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeRejuvMarshal,observeRejuvSave,rejuvSpriteRect} from '../public/rejuv-link.mjs';
import {defaults,cleanState,onAir,archivePokemonRecord,recordHallOfFame} from '../public/model.mjs';
import {bootstrapObservedRoster,bindObservedRoster,attachLinkEvidence,reconcileObservedRoster} from '../public/rejuv-intelligence.mjs';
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
