import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,cleanState,onAir} from '../public/model.mjs';
import {decodeConduit,planConduit,conduitRosterSignature} from '../public/conduit.mjs';
const now=Date.now(),catalog={game:'awentities',catalogVersion:'0.116.0-alpha',fallback:'assets/awentities/fallback.webp',entities:{'AWE-001':{id:'AWE-001',name:'Whisplet',front:'assets/awentities/entities/AWE-001-front.webp',affinities:['Memetic']},'AWE-002':{id:'AWE-002',name:'Whisper',front:null,affinities:['Memetic']}},affinities:{Memetic:{id:'ORC-01',name:'Memetic',icon:'assets/awentities/affinities/memetic.webp'}}};
const member=(id,entityId='AWE-001',placement='party',slot=0)=>({instanceId:id,entityId,placement,slot:placement==='party'?slot:null,level:5});
const event=(id,kind,instanceId='ICS-00000001',entityId='AWE-001',previousEntityId)=>({eventId:id,kind,instanceId,entityId,...(previousEntityId?{previousEntityId}:{})});
const frame=(sequence,roster,events=[],more={})=>decodeConduit(JSON.stringify({protocol:'conduit/1',game:'awentities',saveId:'save-one',sessionId:'session-one',sequence,observedAt:now,gameVersion:'0.116.0-alpha',catalogVersion:'0.116.0-alpha',location:'Directorate',roster,events,...more}),now);
const plan=(s,f,connected=true)=>planConduit(s,f,catalog,{continuous:connected,now});
const base=()=>plan(defaults(),frame(0,[member('ICS-00000001')]),false).next;
test('first connection silently provisions native entity with affinity, and private metadata is excluded on air',()=>{
 const result=plan(defaults(),frame(0,[member('ICS-00000001')],[event('history','starter')]),false);
 assert.equal(result.effects.length,0);assert.equal(result.next.game,'AWEntities: IRREGULAR');assert.equal(result.next.party[0].name,'Whisplet');assert.equal(result.next.party[0].awe.sprite,'assets/awentities/entities/AWE-001-front.webp');assert.equal(result.next.party[0].awe.affinities[0].name,'Memetic');assert.equal(result.next.adventureEvents.length,0);assert.equal(onAir(result.next).conduitLink,undefined);assert.deepEqual(cleanState(result.next),result.next);
});
test('two same species remain distinct and a committed binding is delivered once',()=>{
 let prior=base();const next=plan(prior,frame(1,[member('ICS-00000001'),member('ICS-00000002','AWE-001','party',1)],[event('binding-two','binding','ICS-00000002')]));
 assert.notEqual(next.next.party[0].instanceId,next.next.party[1].instanceId);assert.equal(next.effects[0].kind,'caught');assert.equal(next.next.adventureEvents.length,1);assert.equal(plan(next.next,frame(1,[member('ICS-00000001'),member('ICS-00000002','AWE-001','party',1)],[event('binding-two','binding','ICS-00000002')])).effects.length,0);
});
test('evolution, containment, and return keep identity and historical names',()=>{
 const one=plan(base(),frame(1,[member('ICS-00000001','AWE-002')],[event('evolved','evolution','ICS-00000001','AWE-002','AWE-001')]));
 assert.equal(one.effects[0].kind,'evolved');assert.equal(one.effects[0].previousName,'Whisplet');assert.equal(one.next.party[0].awe.sprite,catalog.fallback);
 const two=plan(one.next,frame(2,[member('ICS-00000001','AWE-002','containment')],[event('deposit','containment','ICS-00000001','AWE-002')]));
 assert.equal(two.effects[0].kind,'deposited');assert.equal(two.next.pc[0].instanceId,one.next.party[0].instanceId);
 const three=plan(two.next,frame(3,[member('ICS-00000001','AWE-002','party',2)],[event('withdraw','party_exchange','ICS-00000001','AWE-002')]));
 assert.equal(three.effects[0].kind,'withdrawn');assert.equal(three.next.party[2].instanceId,two.next.pc[0].instanceId);assert.equal(three.next.adventureEvents[0].previousName,'Whisplet');
});
test('gap and reconnect import silently, wrong save and unrelated roster reject',()=>{
 const p=base();assert.equal(plan(p,frame(3,[member('ICS-00000001'),member('ICS-00000002','AWE-001','party',1)],[event('gap','binding','ICS-00000002')])).effects.length,0);
 assert.throws(()=>plan(p,frame(1,[member('ICS-00000001')],[],{saveId:'different'})),/different save/);
 const other=defaults();other.party[0].name='Pikachu';assert.throws(()=>plan(other,frame(0,[member('ICS-00000001')]),false),/new Adventure/);
 assert.throws(()=>plan(p,frame(1,[])),/missing/);
});
test('reject malformed, stale and duplicate roster entries and unsafe asset path',()=>{
 assert.throws(()=>frame(2,[member('ICS-00000001'),member('ICS-00000001','AWE-002','party',1)]),/roster/i);
 assert.throws(()=>frame(2,[member('ICS-00000001')],[],{observedAt:now-7000}),/header/i);
 const bad=structuredClone(catalog);bad.entities['AWE-001'].front='https://site.invalid/steal.png';
 assert.throws(()=>planConduit(defaults(),frame(0,[member('ICS-00000001')]),bad,{continuous:false,now}),/asset/i);
});
test('actual native Godot synthetic gameplay receipts reconcile all published event kinds and exact roster',async()=>{
 const {readFile}=await import('node:fs/promises');
 const frames=JSON.parse(await readFile(new URL('./fixtures/conduit-actual-godot.json',import.meta.url),'utf8'));
 const canonical=JSON.parse(await readFile(new URL('../public/assets/awentities/catalog.json',import.meta.url),'utf8'));
 let state=defaults(),priorSave=null;const kinds=new Set(),seen=new Set();
 for(const {phase,snapshot} of frames){
  if(priorSave!==snapshot.saveId){state=defaults();priorSave=snapshot.saveId;}
  const frame=decodeConduit(JSON.stringify(snapshot),snapshot.observedAt);
  const response=planConduit(state,frame,canonical,{continuous:true,now:snapshot.observedAt});
  const next=response.next;
  assert.deepEqual(next.party.flatMap((p,slot)=>p.instanceId?[[p.awe.entityId,slot,p.instanceId]]:[]),snapshot.roster.filter(x=>x.placement==='party').map(x=>[x.entityId,x.slot,'awe-'+x.instanceId]),phase);
  assert.equal(next.pc.length,snapshot.roster.filter(x=>x.placement==='containment').length,phase);
  for(const row of snapshot.roster){const p=[...next.party,...next.pc].find(x=>x.instanceId==='awe-'+row.instanceId);assert.equal(p.hp,row.hp??null,phase+' HP');}
  for(const effect of response.effects){assert.ok(!seen.has(effect.id),phase+' duplicate');seen.add(effect.id);kinds.add(effect.aweEffect.kind);if(effect.aweEffect.kind==='boss_reveal')assert.equal(effect.aweEffect.member,undefined)}
  if(phase==='starter_heartbeat'||phase==='boss_reveal_unchanged'||phase==='restored_baseline')assert.equal(response.effects.length,0,phase);
  state=cleanState(next);
 }
 assert.deepEqual([...kinds].sort(),['artifact_ritual','battle_victory','binding','boss_reveal','containment','evolution','party_exchange','realm_transition','starter']);
});
