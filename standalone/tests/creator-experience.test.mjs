import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,acquirePokemon,recordAdventureMilestone,startAdventureSession,creatorExperience,filterCollection,livingDex,onAir,recordEncounter,progressPokemon} from '../public/model.mjs';
const at='2026-12-14T04:00:00.000Z';
test('journey summary remains private and empty evidence stays empty',()=>{
 const s=defaults(),before=structuredClone(s);assert.deepEqual(creatorExperience(s),{recent:[],memories:[],badges:0,milestones:0,sessions:0,activeSession:null});assert.deepEqual(s,before);
 let a=startAdventureSession(s,'Fixture session',{at});a=recordAdventureMilestone(a,'Fixture badge','badge',{at});a=recordAdventureMilestone(a,'Fixture quest','quest',{at});const original=structuredClone(a),projection=onAir(a),view=creatorExperience(a);assert.equal(view.badges,1);assert.equal(view.milestones,2);assert.equal(view.sessions,1);assert.equal(view.activeSession,'Fixture session');assert.equal(view.memories.length,2);assert.deepEqual(a,original);assert.deepEqual(onAir(a),projection);
});
test('recent captures are bounded, case-insensitive unique, recorded only and do not infer a ball',()=>{
 let s=defaults();s=acquirePokemon(s,{name:'Fixture A',ball:'Ultra Ball'},0);s=acquirePokemon(s,{name:'fixture a'},1);s=acquirePokemon(s,{name:'Fixture B',ball:'Not set'},2);s.encounterLog=recordEncounter([],{area:'Test',species:'Only seen',outcome:'Seen',at},false);const before=structuredClone(s);const rows=creatorExperience(s).recent;assert.equal(rows.length,2);assert.ok(rows.some(r=>r.name==='Fixture B'&&r.ball===null));assert.ok(!rows.some(r=>r.name==='Only seen'));assert.deepEqual(s,before);
 const e=s.adventureEvents.find(e=>e.kind==='caught'&&e.name==='Fixture B');s.adventureEvents.push({...e,name:'Conflicting name'});assert.ok(!creatorExperience(s).recent.some(x=>x.name==='Conflicting name'||x.name==='Fixture B'));
});
test('collection filters separate current placement, shiny evidence and encounter-only records',()=>{
 let s=defaults();s=acquirePokemon(s,{name:'Fixture A',shiny:true},0);s.encounterLog=recordEncounter([],{area:'Test',species:'Only seen',outcome:'Seen',at},false);const rows=livingDex(s).entries,original=structuredClone(rows);assert.deepEqual(filterCollection(rows,'','owned').map(x=>x.name),['Fixture A']);assert.deepEqual(filterCollection(rows,'shiny','shiny').map(x=>x.name),['Fixture A']);assert.deepEqual(filterCollection(rows,'','encounter').map(x=>x.name),['Only seen']);assert.deepEqual(filterCollection(rows,'','archived'),[]);assert.deepEqual(filterCollection(rows,'fixture','all').map(x=>x.name),['Fixture A']);assert.deepEqual(rows,original);
});
