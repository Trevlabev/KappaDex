const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createLinkSession} = require('../link-session.cjs');
const defer = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return {resolve,promise}; };
function fixture(overrides = {}) {
  const calls = [], raw = Buffer.from('private-save'), observation = {version:'14.0.24',party:[{identity:'private'}],storage:[],trainerIdentity:'secret'};
  let revision = 'adventure-a:1', token = {}, stopped = false;
  const reader = {poll:async()=>{calls.push('poll');return {status:'snapshot',bytes:Buffer.from(raw),token};},acknowledge:t=>{calls.push('ack');return !stopped && t===token;},stop:()=>{stopped=true;calls.push('stop');}};
  const defaults = {chooseFile:async()=>'/private/Game.rxdata',openSource:async options=>{calls.push(['open',options]);return reader;},getContext:()=>revision,decode:async bytes=>{assert.deepEqual(bytes,raw);calls.push('decode');return observation;},commitDraft:async(o,options)=>{assert.equal(o,observation);assert.equal(options.expectedContext,revision);calls.push('commit');return 'committed';}};
  const session = createLinkSession({...defaults,...overrides});
  return {session,calls,reader,observation,change:v=>{revision=v;},defaults};
}
test('trusted selection only; preview contains no raw data, path, identity or revision; commit acknowledges after persistence',async()=>{
  const {session,calls}=fixture();assert.deepEqual(await session.select('/malicious/path'),{status:'selected'});
  assert.deepEqual(calls[0],['open',{consent:true,filePath:'/private/Game.rxdata'}]);
  const p=await session.preview();assert.equal(p.status,'preview');assert.deepEqual(Object.keys(p).sort(),['partyCount','status','storageCount','ticket','version']);
  assert.deepEqual(await session.commit(p.ticket),{status:'committed',acknowledged:true});assert.deepEqual(calls.slice(-2),['commit','ack']);assert.equal((await session.commit(p.ticket)).status,'stale');
});
test('cancelled or failed selection never opens a source or exposes exception text',async()=>{
  for(const [chooseFile,status] of [[async()=>null,'cancelled'],[async()=>{throw Error('/private/save')},'unavailable']]){const {session,calls}=fixture({chooseFile});assert.deepEqual(await session.select(),{status});assert.equal(calls.length,0);assert.equal((await session.preview()).status,'stopped');}
});
test('stop during asynchronous selection or reader creation revokes authorization',async()=>{
  const d=defer();const a=fixture({chooseFile:()=>d.promise});const selecting=a.session.select();a.session.stop();d.resolve('/private/save.rxdata');assert.equal((await selecting).status,'stopped');assert.equal(a.calls.length,0);
  const d2=defer(),entered=defer();let closed=false;const b=fixture({openSource:()=>{entered.resolve();return d2.promise;}});const opening=b.session.select();await entered.promise;b.session.stop();d2.resolve({stop:()=>{closed=true;}});assert.equal((await opening).status,'stopped');assert.equal(closed,true);
});
test('invalid, unsupported and over-capacity decode cannot produce a ticket or acknowledgement',async()=>{
  for(const observation of [null,{version:'14.0.25',party:[],storage:[]},{version:'14.0.24',party:Array(7),storage:[]},{version:'14.0.24',party:[],storage:Array(1501)}]){const {session,calls}=fixture({decode:async()=>observation});await session.select();assert.deepEqual(await session.preview(),{status:'rejected'});assert.equal((await session.commit('fake')).status,'stale');assert.ok(!calls.includes('ack'));}
});
test('decode failure clears owned bytes and keeps retry possible without exposing exception',async()=>{
  let owned;const {session,calls}=fixture({decode:async bytes=>{owned=bytes;throw Error('/private/save');}});await session.select();assert.deepEqual(await session.preview(),{status:'rejected'});assert.ok(owned.every(x=>x===0));assert.deepEqual(await session.preview(),{status:'rejected'});assert.ok(!calls.includes('ack'));
});
test('replacement preview invalidates earlier ticket; wrong ticket cannot commit',async()=>{
  const {session,calls}=fixture();await session.select();const a=await session.preview(),b=await session.preview();assert.notEqual(a.ticket,b.ticket);assert.equal((await session.commit(a.ticket)).status,'stale');assert.equal((await session.commit('bad')).status,'stale');assert.equal((await session.commit(b.ticket)).status,'committed');assert.equal(calls.filter(x=>x==='commit').length,1);
});
test('revision changes during decode or before commit invalidate preview without writing',async()=>{
  const d=defer(),entered=defer();const a=fixture({decode:()=>{entered.resolve();return d.promise;}});await a.session.select();const p=a.session.preview();await entered.promise;a.change('adventure-b:1');d.resolve(a.observation);assert.equal((await p).status,'conflict');
  const b=fixture();await b.session.select();const ticket=(await b.session.preview()).ticket;b.change('adventure-a:2');assert.deepEqual(await b.session.commit(ticket),{status:'conflict'});assert.ok(!b.calls.includes('commit'));
});
test('commit conflicts and rejected writes do not acknowledge; retries require a fresh preview',async()=>{
  for(const status of ['conflict','rejected']){const {session,calls}=fixture({commitDraft:async()=>status});await session.select();const p=await session.preview();assert.equal((await session.commit(p.ticket)).status,status);assert.equal((await session.commit(p.ticket)).status,'stale');assert.equal((await session.preview()).status,'preview');assert.ok(!calls.includes('ack'));}
});
test('ambiguous persistence result stops source to prevent blind replay',async()=>{
  for(const commitDraft of [async()=>undefined,async()=>{throw Error('uncertain write')}]){const {session,calls}=fixture({commitDraft});await session.select();const p=await session.preview();assert.deepEqual(await session.commit(p.ticket),{status:'commit-unknown'});assert.equal((await session.preview()).status,'stopped');assert.ok(!calls.includes('ack'));}
});
test('stop during decode invalidates pending result and overlapping commands are bounded',async()=>{
  const d=defer(),entered=defer();let signal;const {session,observation}=fixture({decode:(_,opts)=>{signal=opts.signal;entered.resolve();return d.promise;}});await session.select();const p=session.preview();await entered.promise;assert.equal((await session.select()).status,'busy');assert.equal((await session.preview()).status,'busy');assert.equal((await session.commit('fake')).status,'busy');session.stop();assert.equal(signal.aborted,true);d.resolve(observation);assert.equal((await p).status,'stopped');
});
test('successful persistence during stop is honestly reported, but never acknowledged on revoked source',async()=>{
  const d=defer(),entered=defer();const {session,calls}=fixture({commitDraft:()=>{entered.resolve();return d.promise;}});await session.select();const p=await session.preview();const committing=session.commit(p.ticket);await entered.promise;session.stop();d.resolve('committed');assert.deepEqual(await committing,{status:'committed',acknowledged:false});assert.ok(!calls.includes('ack'));assert.equal((await session.preview()).status,'stopped');
});
test('unsafe source or failed acknowledgement stops session and requires reselection',async()=>{
  const a=fixture();a.reader.poll=async()=>({status:'blocked',path:'/private/path'});await a.session.select();assert.deepEqual(await a.session.preview(),{status:'blocked'});assert.equal((await a.session.preview()).status,'stopped');
  const b=fixture();b.reader.acknowledge=()=>false;await b.session.select();const p=await b.session.preview();assert.deepEqual(await b.session.commit(p.ticket),{status:'committed',acknowledged:false});assert.equal((await b.session.preview()).status,'stopped');
});
test('acknowledgement exception cannot misreport a confirmed write',async()=>{const a=fixture();a.reader.acknowledge=()=>{throw Error('lost reader');};await a.session.select();const p=await a.session.preview();assert.deepEqual(await a.session.commit(p.ticket),{status:'committed',acknowledged:false});assert.equal((await a.session.preview()).status,'stopped');});
