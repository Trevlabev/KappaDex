import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {defaults} from '../public/model.mjs';
import {decodeConduit,planConduit,acceptedConduitParty,conduitPartyForProgram} from '../public/conduit.mjs';
import {createProgramLiveState} from '../public/program-live-state.mjs';
const catalog=JSON.parse(await readFile(new URL('../public/assets/awentities/catalog.json',import.meta.url),'utf8'));
const manifest=JSON.parse(await readFile(new URL('../public/assets/awentities/manifest.json',import.meta.url),'utf8'));
const old=structuredClone(catalog);
const ids=['AWE-067','AWE-068','AWE-069','AWE-070','AWE-089','AWE-090','AWE-130'];
for(const id of ids)for(const key of ['front','back','icon'])old.entities[id][key]=null;
const now=Date.now();
const frame=(species,sequence,events=[],hp=100)=>decodeConduit(JSON.stringify({protocol:'conduit/1',game:'awentities',saveId:'test-save',sessionId:'test-session',sequence,observedAt:now,gameVersion:'0.173.0-alpha',catalogVersion:'0.116.0-alpha',location:'Directorate',roster:[{instanceId:'ICS-00000001',entityId:species,placement:'party',slot:0,level:16,hp}],events}),now);
test('all 21 authored resources are exact bytes; catalog matches browser Lite mirror',async()=>{
 const lite=JSON.parse(await readFile(new URL('../../docs/lite/shared/assets/awentities/catalog.json',import.meta.url),'utf8'));
 assert.deepEqual(lite,catalog);
 const liteManifest=JSON.parse(await readFile(new URL('../../docs/lite/shared/assets/awentities/manifest.json',import.meta.url),'utf8'));assert.deepEqual(liteManifest,manifest);
 assert.equal(Object.keys(catalog.entities).length,151);
 assert.ok(catalog.coverage.completeEntityArt>=72);
 assert.equal(catalog.coverage.completeEntityArt+catalog.coverage.missingEntityArt+catalog.coverage.partialEntityArt,151);
 for(const id of ids)for(const side of ['front','back','icon']){
  const record=manifest.files['entities/'+id+'-'+side+'.webp'];
  const data=await readFile(new URL('../public/'+catalog.entities[id][side],import.meta.url));
  const mirror=await readFile(new URL('../../docs/lite/shared/'+catalog.entities[id][side],import.meta.url));
  assert.ok(data.equals(mirror));assert.equal(createHash('sha256').update(data).digest('hex'),record.sha256);
 }
});
for(const id of ids)test('native initial link resolves '+id+' and never leaks unapproved party',()=>{
 const f=frame(id,0);
 const r=planConduit(defaults(),f,catalog,{continuous:false,now});
 assert.equal(r.next.party[0].awe.sprite,catalog.entities[id].front);
 assert.ok(!r.next.party[0].awe.fallback);
 assert.deepEqual(r.next.party[0].awe.affinities.map(x=>x.name),catalog.entities[id].affinities);
 assert.equal(r.effects.length,0);
 const accepted=acceptedConduitParty(r.next,f);
 assert.equal(conduitPartyForProgram(r.next,defaults(),accepted,now),null);
 const program=conduitPartyForProgram(r.next,r.next,accepted,now);assert.equal(program[0].awe.sprite,catalog.entities[id].front);
 const pL=createProgramLiveState(()=>now),pub={instance:'instance-one',revision:4,state:r.next};
 assert.ok(pL.write(pub,{instance:pub.instance,revision:pub.revision,party:program,mode:'live'},'party').accepted);
 assert.equal(pL.project(pub).state.party[0].awe.sprite,catalog.entities[id].front);
});
for(const id of ids)test('same-sequence fallback upgrades silently '+id,()=>{
 const f=frame(id,0);
 let previous=planConduit(defaults(),f,old,{continuous:false,now}).next;
 assert.equal(previous.party[0].awe.fallback,true);
 previous.party[0].nickname='Field partner';
 const result=planConduit(previous,f,catalog,{continuous:false,now});
 assert.ok(!result.next.party[0].awe.fallback);assert.equal(result.next.party[0].nickname,'Field partner');
 assert.equal(result.next.party[0].instanceId,previous.party[0].instanceId);
 assert.deepEqual(result.effects,[]);assert.equal(result.next.adventureEvents.length,0);
 assert.strictEqual(planConduit(result.next,f,catalog,{continuous:true,now}).next,result.next);
});
for(const [a,b] of [['AWE-067','AWE-068'],['AWE-069','AWE-070'],['AWE-089','AWE-090']])test('canonical evolution '+a+' -> '+b,()=>{
 const prior=planConduit(defaults(),frame(a,0),catalog,{continuous:false,now}).next;
 const r=planConduit(prior,frame(b,1,[{eventId:'evolution-one',kind:'evolution',instanceId:'ICS-00000001',entityId:b,previousEntityId:a}],63),catalog,{continuous:true,now});
 assert.equal(r.next.party[0].instanceId,prior.party[0].instanceId);
 assert.equal(r.next.party[0].awe.sprite,catalog.entities[b].front);
 assert.equal(r.effects[0].aweEffect.previous.entityId,a);assert.equal(r.effects[0].kind,'evolved');
 assert.equal(r.next.party[0].hp,63);
});
for(const name of ['alder','memetic'])test('actual native 0.173 envelope from earned '+name+' save resolves all party art and Program',async()=>{
 const raw=await readFile(new URL('./fixtures/conduit-0173-'+name+'-earned.json',import.meta.url),'utf8');const parsed=JSON.parse(raw);
 assert.equal(parsed.gameVersion,'0.173.0-alpha');assert.equal(parsed.catalogVersion,'0.116.0-alpha');
 const t=parsed.observedAt;const frame=decodeConduit(raw,t);
 const r=planConduit(defaults(),frame,catalog,{continuous:false,now:t});assert.deepEqual(r.effects,[]);
 const owned=frame.roster.filter(x=>x.placement==='party');assert.ok(owned.some(x=>ids.includes(x.entityId)));
 for(const row of owned){const p=r.next.party[row.slot];assert.equal(p.awe.sprite,catalog.entities[row.entityId].front);assert.ok(!p.awe.fallback);assert.equal(p.hp,row.hp)}
 const accepted=acceptedConduitParty(r.next,frame);assert.equal(conduitPartyForProgram(r.next,defaults(),accepted,t),null);
 const party=conduitPartyForProgram(r.next,r.next,accepted,t);const program=createProgramLiveState(()=>t),pub={instance:'instance-one',revision:7,state:r.next};
 assert.equal(program.write(pub,{instance:pub.instance,revision:pub.revision,party,mode:'live'},'party').accepted,true);
 for(const row of owned){assert.equal(program.project(pub).state.party[row.slot].awe.sprite,catalog.entities[row.entityId].front)}
});
