import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../public/model.mjs';
const t0='2026-12-13T21:00:00.000Z',t1='2026-12-13T21:12:30.000Z',t2='2026-12-13T21:30:00.000Z';
const start=(s=m.defaults())=>m.startAdventureSession(s,'Synthetic session',{at:t0});
test('legacy schema-1 remains valid and explicit session start survives serialization',()=>{
 assert.equal(typeof m.startAdventureSession,'function');
 const legacy=m.defaults();assert.equal(m.activeAdventureSession(m.cleanState(legacy)),null);
 const started=start(legacy),reload=m.cleanState(JSON.parse(JSON.stringify(started)));
 assert.equal(m.activeAdventureSession(reload).label,'Synthetic session');assert.equal(m.activeAdventureSession(reload).startedAt,t0);assert.equal(m.activeAdventureSession(reload).endedAt,null);assert.equal(legacy.adventureSessions,undefined);
 assert.throws(()=>start(reload),/already active/i);assert.throws(()=>m.startAdventureSession(legacy,' ',{at:t0}),/label/i);
});
test('acquisition and placement associate with active session, not prior or later records',()=>{
 const before=m.acquirePokemon(m.defaults(),{name:'Before'},0),s=start(before),a=m.acquirePokemon(s,{name:'During',shiny:true},1),id=m.activeAdventureSession(a).id;
 assert.ok(a.adventureEvents.slice(0,2).every(e=>!e.sessionId));assert.ok(a.adventureEvents.slice(2).every(e=>e.sessionId===id));
 const ended=m.endAdventureSession(a,{at:t1}),after=m.acquirePokemon(ended,{name:'After'},2);
 assert.ok(after.adventureEvents.slice(-2).every(e=>!e.sessionId));assert.equal(m.activeAdventureSession(after),null);
 const recap=m.adventureSessionRecap(after,id);assert.equal(recap.elapsedMs,750000);assert.equal(recap.events.length,2);assert.equal(recap.captures,1);assert.equal(recap.shinyCaptures,1);assert.equal(recap.events[0].name,'During');
 assert.equal(a.adventureSessions[0].endedAt,null);assert.equal(m.cleanState(after).adventureEvents[2].sessionId,id);
});
test('invalid or overlapping session intervals and orphan associations fail closed',()=>{
 const s=start();assert.throws(()=>m.endAdventureSession(s,{at:'2026-12-13T20:59:59.000Z'}),/before/i);assert.throws(()=>m.endAdventureSession(m.defaults(),{at:t1}),/active/i);
 const ended=m.endAdventureSession(s,{at:t1});assert.throws(()=>m.startAdventureSession(ended,'Too early',{at:t0}),/before/i);
 const second=m.startAdventureSession(ended,'Second',{at:t2});assert.equal(second.adventureSessions.length,2);
 assert.throws(()=>m.cleanState({...second,adventureSessions:[...second.adventureSessions,second.adventureSessions[1]]}),/session/i);
 const a=m.acquirePokemon(s,{name:'During'},0);assert.throws(()=>m.cleanState({...a,adventureSessions:[]}),/session/i);
 assert.throws(()=>m.cleanState({...s,adventureSessions:[{...s.adventureSessions[0],startedAt:'yesterday'}]}),/session/i);
});
test('private session export retains legacy snapshots, notes and accepted observations without publication',()=>{
 let s=start(),id=m.activeAdventureSession(s).id;s=m.acquirePokemon(s,{name:'During'},0);s=m.recordHallOfFame(s,'Synthetic completion',{at:t1});s=m.archivePokemonRecord(s,s.party[0].instanceId,'confirmed-memorial',{at:t1});
 s.journal=[{text:'Private session note',at:t1,sessionId:id}];s.encounterLog=m.recordEncounter([],{area:'Synthetic area',species:'During',outcome:'Caught',at:t1,sessionId:id});s=m.endAdventureSession(s,{at:t2});
 const p=m.exportAdventureRecap(s,{at:t2});assert.equal(p.hallOfFame[0].title,'Synthetic completion');assert.equal(p.archivedPokemon[0].reason,'confirmed-memorial');assert.equal(p.sessions[0].id,id);assert.equal(p.sessions[0].notes.length,1);assert.equal(p.sessions[0].encounters.length,1);assert.equal(p.sessions[0].elapsedMs,1800000);assert.equal(p.notes[0].sessionId,id);
 const pub=m.onAir(s);for(const k of ['adventureSessions','adventureEvents','journal','encounterLog','archivedPokemon','hallOfFame','linkEvidence'])assert.ok(!(k in pub),k);assert.equal(s.catchEvent,null);
 assert.equal(m.exportAdventureRecap(m.defaults(),{at:t2}).sessions.length,0);
});
test('session capacity rejects instead of dropping earlier sessions',()=>{
 assert.equal(typeof m.ADVENTURE_SESSION_LIMIT,'number');const s=m.defaults();s.adventureSessions=Array.from({length:m.ADVENTURE_SESSION_LIMIT},(_,i)=>({id:'session-'+i,label:'Recorded '+i,startedAt:t0,endedAt:t0}));
 assert.throws(()=>m.startAdventureSession(s,'Overflow',{at:t1}),/capacity/i);assert.equal(s.adventureSessions.length,m.ADVENTURE_SESSION_LIMIT);
});
