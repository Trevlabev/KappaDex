import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {defaults} from '../public/model.mjs';
import {decodeConduit,planConduit} from '../public/conduit.mjs';
const refreshed=JSON.parse(await readFile(new URL('../public/assets/awentities/catalog.json',import.meta.url),'utf8'));
const base=structuredClone(refreshed);
for(const id of ['AWE-081','AWE-082','AWE-099','AWE-100'])base.entities[id].front=null;
const now=Date.now();
const frame=(species,sequence,events=[])=>decodeConduit(JSON.stringify({protocol:'conduit/1',game:'awentities',saveId:'test-save',sessionId:'test-session',sequence,observedAt:now,gameVersion:'0.158.0-alpha',catalogVersion:'0.116.0-alpha',location:'Relay 06',roster:[{instanceId:'ICS-00000001',entityId:species,placement:'party',slot:0,level:16,hp:100}],events}),now);
test('all four current species resolve native art and official affinity after connection',()=>{
 for(const species of ['AWE-081','AWE-082','AWE-099','AWE-100']){
  const r=planConduit(defaults(),frame(species,0),refreshed,{continuous:false,now});
  assert.equal(r.next.party[0].awe.sprite,refreshed.entities[species].front);assert.ok(!r.next.party[0].awe.fallback);
  assert.deepEqual(r.next.party[0].awe.affinities.map(x=>x.name),refreshed.entities[species].affinities);
  assert.equal(r.effects.length,0);
 }
});
test('same-sequence catalog update silently upgrades prior fallback, preserves identity/custom art, no replay',()=>{
 let old=planConduit(defaults(),frame('AWE-099',0),base,{continuous:false,now}).next;
 assert.equal(old.party[0].awe.fallback,true);
 old.party[0].nickname='Test nickname';
 const r=planConduit(old,frame('AWE-099',0),refreshed,{continuous:false,now});
 assert.ok(!r.next.party[0].awe.fallback);
 assert.equal(r.next.party[0].nickname,'Test nickname');
 assert.equal(r.next.party[0].instanceId,old.party[0].instanceId);
 assert.equal(r.effects.length,0);assert.equal(r.next.adventureEvents.length,0);
 assert.strictEqual(planConduit(r.next,frame('AWE-099',0),refreshed,{continuous:true,now}).next,r.next);
});
test('committed Relaygon evolution maintains exact identity and canonical refreshed art',()=>{
 const old=planConduit(defaults(),frame('AWE-099',0),refreshed,{continuous:false,now}).next;
 const r=planConduit(old,frame('AWE-100',1,[{eventId:'evolution-one',kind:'evolution',instanceId:'ICS-00000001',entityId:'AWE-100',previousEntityId:'AWE-099'}]),refreshed,{continuous:true,now});
 assert.equal(r.next.party[0].name,'Relaygon');assert.equal(r.next.party[0].awe.sprite,refreshed.entities['AWE-100'].front);
 assert.equal(r.effects[0].aweEffect.previous.entityId,'AWE-099');assert.equal(r.effects[0].kind,'evolved');
 assert.equal(r.next.party[0].instanceId,old.party[0].instanceId);
});
