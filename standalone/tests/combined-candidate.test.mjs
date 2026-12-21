import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as model from '../public/model.mjs';
import * as artwork from '../public/private-sprite-preview.mjs';
import * as living from '../public/living-interface.mjs';
import * as twitch from '../relay-twitch-test.mjs';
const root=new URL('../public/',import.meta.url);
test('Chronicle distinguishes confirmed catches from inferred catches and stays derived',()=>{
 const s=model.startAdventureSession(model.defaults(),'Barrage',{at:'2026-12-21T20:00:00.000Z'});
 const id=s.adventureSessions.at(-1).id;
 s.adventureEvents=[{id:'00000000-0000-4000-8000-000000000001',kind:'caught',name:'Foo',at:'2026-12-21T20:01:00.000Z',pokemonId:'foo',shiny:false,sessionId:id},{id:'00000000-0000-4000-8000-000000000002',kind:'caught',name:'Bar',at:'2026-12-21T20:02:00.000Z',pokemonId:'bar',assumedCaught:true,sessionId:id}];
 const original=JSON.stringify(s),recap=model.adventureSessionHighlights(s,id);
 assert.equal(recap.confirmedCaptures,1);
 assert.equal(recap.inferredCaptures,1);
 assert.equal(recap.highlights.at(-1).evidence,'inferred');
 assert.equal(JSON.stringify(s),original);
});
test('exact two-frame catalog media is normalized and retains animation intent',()=>{
 assert.deepEqual(artwork.spriteLayout(128,128,{x:50,y:62,width:25,height:40}),{side:84,width:25,height:40});
 assert.deepEqual(artwork.catalogFramesForAssignment({artFrames:2},false),{prepare:true,persistedFrames:1});
});
test('Living opening and hardware thumbnails are wired in canonical source, not in Program',()=>{
 const home=readFileSync(new URL('index.html',root),'utf8'), overlay=readFileSync(new URL('overlay.html',root),'utf8');
 for(const k of ['play','adventure','studio'])assert.match(home,new RegExp('data-living-tab="'+k+'"'));
 assert.ok(living.assets['field-open.webm']);
 assert.doesNotMatch(overlay,/data-living-tab|kd-field-startup/);
});
test('live Twitch relay is explicit and the bandwidth test remains unchanged',()=>{
 const key='live_fixtureKey123_01';
 assert.match(twitch.twitchTestTarget(key),/\?bandwidthtest=true$/);
 assert.equal(twitch.twitchLiveTarget(key),twitch.TWITCH_INGEST+key);
 assert.throws(()=>twitch.twitchLiveTarget('live_bad?target=bad'));
 assert.ok(twitch.twitchLiveArgs(key).includes('-tls_verify'));
});
test('Timeline labels inferred catches and Chronicle does not count a subsequently confirmed observation twice',()=>{
 const s=model.startAdventureSession(model.defaults(),'Fixture',{at:'2026-12-21T20:00:00.000Z'}),id=s.adventureSessions.at(-1).id;
 const observation={id:'observation-1',kind:'link-observed',name:'Fixture mon',pokemonId:'p1',assumedCaught:true,at:'2026-12-21T20:01:00.000Z',sessionId:id};
 s.adventureEvents=[observation,{id:'inference-2',kind:'caught',name:'Other mon',pokemonId:'p2',assumedCaught:true,at:'2026-12-21T20:02:00.000Z',sessionId:id},{id:'confirmation-3',kind:'caught',name:'Fixture mon',pokemonId:'p1',confirmedFrom:observation.id,at:'2026-12-21T20:03:00.000Z',sessionId:id}];
 s.adventureMilestones=[{id:'badge-1',label:'Fixture badge',kind:'badge',party:[],at:'2026-12-21T20:04:00.000Z',sessionId:id}];
 const result=model.adventureSessionHighlights(s,id);assert.equal(result.confirmedCaptures,1);assert.equal(result.inferredCaptures,1);assert.equal(result.highlights.at(-1).kind,'badge');assert.equal(result.highlights.find(x=>x.id==='confirmation-3').evidence,'confirmed-observation');
 assert.equal(model.adventureTimeline(s).find(x=>x.event?.id==='inference-2').title,'Other mon · Caught (assumed from save)');
 assert.equal(s.adventureEvents.length,3);
});
