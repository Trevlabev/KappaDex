import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {defaults} from '../public/model.mjs';
import {observeRejuvSave} from '../public/rejuv-link.mjs';
import {bootstrapObservedRoster,bindObservedRoster,reconcileObservedRoster} from '../public/rejuv-intelligence.mjs';
import {liveSession,unpackLive} from '../public/kappalink-live.mjs';
const now=1700000000000,frame={session:now+'-1',seq:1,time:now};
function context(saved){
 const draft=bootstrapObservedRoster(defaults(),saved);
 return {draft,saved,binding:bindObservedRoster(draft,saved),now};
}
function sample(){
 const row={box:null,slot:0,identity:'b'.repeat(64),species:'TEST',egg:false,form:null,shiny:false,level:5,hp:4,totalHp:8};
 return {schema:'kappadex.rejuv-observation.v1',trainerIdentity:'a'.repeat(64),version:'14.0.27',saveCount:1,party:[row],storage:[]};
}
test('protocol, capability, freshness and length gates',()=>{
 const s='KDL1 rejuv14 roster,map,badges '+frame.session+' 1 '+now+' 1\nx';
 assert.equal(unpackLive(Buffer.from(s),now).seq,1);
 for(const invalid of [s+'x',s.slice(0,-1),s.replace('KDL1','KDL2'),s.replace('map','xyz'),'']){
  assert.throws(()=>unpackLive(Buffer.from(invalid),now));
 }
 assert.throws(()=>unpackLive(Buffer.from(s),now+6001));
});
test('private projection, stable PC identity, gap, rollback, replay, saved convergence',()=>{
 const o=sample(),c=context(o),s=liveSession(),before=JSON.stringify(c.draft);
 const take=(seq,v=o)=>s.accept({...frame,seq},v,c);
 take(1);
 const moved={...o,party:[],storage:[{...o.party[0],box:2,slot:7,hp:0}]};
 const result=take(2,moved);
 assert.equal(result.roster.party.length,6);
 const id=c.draft.party[0].instanceId;
 assert.equal(result.roster.pc[0].instanceId,id);
 assert.equal(result.roster.pcBoxes.cells[id],7);
 assert.deepEqual(result.changes.map(x=>x.kind),['party to PC','HP reached zero']);
 assert.throws(()=>take(2));assert.throws(()=>take(1));
 assert.throws(()=>s.accept({...frame,session:'other',seq:3},o,c));
 assert.equal(take(5).missed,2);
 assert.equal(take(6).aligned,true);
 for(const bad of [{version:'14.0.28'},{trainerIdentity:'c'.repeat(64)},{saveCount:0},{party:[...o.party,...o.party]}])
  assert.throws(()=>take(7,{...o,...bad}));
 assert.equal(take(7).aligned,true);
 s.reset();assert.equal(take(1).changes.length,0);
 assert.equal(JSON.stringify(c.draft),before);
});
test('real Ruby adapter output on synthetic game objects',async t=>{
 const dir=fs.mkdtempSync(join(tmpdir(),'kd-runtime-'));
 t.after(()=>fs.rmSync(dir,{force:true,recursive:true}));
 const fixture=fileURLToPath(new URL('../../adapters/rejuvenation/fixture.rb',import.meta.url));
 const run=spawnSync('ruby',['--disable-gems',fixture],{cwd:dir,timeout:15000});
 if(run.error?.code==='ENOENT')return t.skip('Ruby interpreter unavailable');
 assert.equal(run.status,0,String(run.stderr));
 const read=n=>{
  const data=fs.readFileSync(dir+'/'+n+'.bin');
  const stamp=Number(data.subarray(0,data.indexOf(10)).toString().split(' ')[5]);
  return unpackLive(data,stamp);
 };
 const a=read(1),b=read(2),key=new Uint8Array(32);
 const saved=await observeRejuvSave(a.payload,key),o=await observeRejuvSave(b.payload,key);
 const c=context(saved),s=liveSession();c.now=b.time;
 const old=s.accept(a,saved,c),next=s.accept(b,o,c);
 assert.equal(next.roster.pc.length,942);
 assert.equal(old.roster.party[0].instanceId,next.roster.party[1].instanceId);
 assert.equal(next.changes.length,4);
});
for(const order of ['before','after'])test(`Ruby Graphics alias observer loaded ${order} KappaLink preserves the frame`,t=>{
 const dir=fs.mkdtempSync(join(tmpdir(),'kd-hook-'));
 t.after(()=>fs.rmSync(dir,{force:true,recursive:true}));
 const fixture=fileURLToPath(new URL('../../adapters/rejuvenation/hook-fixture.rb',import.meta.url));
 const run=spawnSync('ruby',['--disable-gems',fixture,order],{cwd:dir,timeout:5000});
 if(run.error?.code==='ENOENT')return t.skip('Ruby interpreter unavailable');
 assert.equal(run.status,0,String(run.stderr).split('\n').slice(0,8).join('\n'));
});
test('persisted transfer confirms once and supersedes provisional state',()=>{
 const o=sample(),c=context(o),s=liveSession();
 const moved={...o,storage:[{...o.party[0],box:2,slot:4}],party:[]};
 const preview=s.accept(frame,moved,c);
 assert.equal(preview.aligned,false);
 assert.equal(c.draft.adventureEvents.length,0);
 const saved={...moved,saveCount:2};
 const plan=reconcileObservedRoster(c.draft,saved,{},new Map(),c.binding,{automatic:true});
 assert.equal(plan.next.adventureEvents.length,1);
 assert.equal(plan.next.pc[0].instanceId,preview.roster.pc[0].instanceId);
 const updated={saved,binding:plan.binding,draft:plan.next,now};
 const match=s.accept({...frame,seq:2},saved,updated);
 assert.equal(match.aligned,true);
 assert.deepEqual(match.changes,[]);
 assert.throws(()=>reconcileObservedRoster(plan.next,saved,{},new Map(),plan.binding,{automatic:true}));
 assert.throws(()=>s.accept({...frame,seq:3},o,updated));
 assert.equal(plan.next.adventureEvents.length,1);
});

test('native game action hooks report successful commits and distinguish colliding runtime objects only in private live decode',async t=>{
 const dir=fs.mkdtempSync(join(tmpdir(),'kd-action-'));
 t.after(()=>fs.rmSync(dir,{force:true,recursive:true}));
 const path=fileURLToPath(new URL('../../adapters/rejuvenation/action-fixture.rb',import.meta.url));
 const p=spawnSync('ruby',['--disable-gems',path],{cwd:dir,timeout:5000});
 if(p.error?.code==='ENOENT')return t.skip('Ruby interpreter unavailable');
 assert.equal(p.status,0,String(p.stderr));
 const bytes=fs.readFileSync(join(dir,'action-frame.bin'));
 const time=Number(bytes.subarray(0,bytes.indexOf(10)).toString().split(' ')[5]);
 const frame=unpackLive(bytes,time),key=new Uint8Array(32);
 const live=await observeRejuvSave(frame.payload,key,{runtime:true});
 assert.deepEqual(live.runtimeActions.map(x=>x.kind),['caught','obtained','storage-move']);
 assert.deepEqual(live.runtimeActions.at(-1).from,[0,3]);
 assert.deepEqual(live.runtimeActions.at(-1).to,[0,9]);
 assert.equal(live.party[0].identity,live.party[1].identity);
 assert.notEqual(live.party[0].runtimeId,live.party[1].runtimeId);
 assert.equal(live.party[0].runtimeId,live.runtimeActions[0].individual);
 const saved=await observeRejuvSave(frame.payload,key);
 assert.equal(saved.runtimeActions,undefined);
 assert.equal(saved.party[0].runtimeId,undefined);
});

test('live worker keeps direct lifecycle actions, private identity and save isolation',async t=>{
 const dir=fs.mkdtempSync(join(tmpdir(),'kd-cycle-'));
 t.after(()=>fs.rmSync(dir,{force:true,recursive:true}));
 const path=fileURLToPath(new URL('../../adapters/rejuvenation/lifecycle-fixture.rb',import.meta.url));
 const p=spawnSync('ruby',['--disable-gems',path],{cwd:dir,timeout:5000});
 if(p.error?.code==='ENOENT')return t.skip('Ruby unavailable');
 assert.equal(p.status,0,String(p.stderr));
 const bytes=fs.readFileSync(join(dir,'cycle.bin')),key=new Uint8Array(32);
 const frame=unpackLive(bytes,Date.now());
 const {decodeLive}=await import('../public/kappalink-live.mjs');
 const old=[globalThis.Worker,globalThis.self];
 try{
  globalThis.self={};
  await import('../public/rejuv-worker.mjs');
  globalThis.Worker=class{
   postMessage(data){self.postMessage=value=>this.onmessage({data:value});self.onmessage({data})}
   terminate(){}
  };
  const o=await decodeLive(frame.payload,key,new AbortController().signal);
  assert.deepEqual(o.runtimeActions.map(a=>a.kind),['evolved','hatched']);
  assert.equal(o.runtimeActions[0].individual,o.party[0].runtimeId);
  assert.match(o.party[0].identity,/^[a-f0-9]{64}$/);
  const save=await observeRejuvSave(frame.payload,key);
  assert.equal(save.party[0].identity,o.party[0].identity);
  assert.equal(save.runtimeActions,undefined);
  const c=context(save),s=liveSession();
  const first=s.accept(frame,o,{...c,now:frame.time});
  assert.equal(first.actions[0].instanceId,c.draft.party[0].instanceId);
  assert.equal(s.accept({...frame,seq:frame.seq+1},o,{...c,now:frame.time}).actions.length,0);
 }finally{[globalThis.Worker,globalThis.self]=old}
});

test('the next unambiguous save confirms the same provisional instance after PC transfer',async()=>{
 const {planWatchedRoster}=await import('../public/rejuv-intelligence.mjs');
 const saved=sample(),c=context(saved),s=liveSession();
 const newcomer={...saved.party[0],identity:'d'.repeat(64),runtimeId:2,slot:1};
 const live={...saved,party:[...saved.party,newcomer]};
 const id=s.accept(frame,live,c).roster.party[1].instanceId;
 const next={...saved,saveCount:2,storage:[{...newcomer,box:0,slot:4}]};
 const confirm=()=>planWatchedRoster(c.draft,next,{},c.binding,null,{addClearNew:true});
 const plan=confirm();
 assert.equal(plan.next.pc[0].instanceId,id);
 assert.equal(plan.assumedCatchIds.length,1);
 assert.equal(plan.next.adventureEvents.length,1);
 s.reset();
 assert.notEqual(confirm().next.pc[0].instanceId,id);
});
test('only a continuous first observation creates provisional capture candidates',()=>{
 const o=sample(),c=context(o),s=liveSession(),take=(seq,v=o)=>s.accept({...frame,seq},v,c);
 const first={...o.party[0],box:0,slot:0,identity:'c'.repeat(64)},egg={...first,slot:1,identity:'d'.repeat(64),egg:true,eggSteps:1};
 assert.deepEqual(take(1).captures,[]);
 const live={...o,storage:[first,egg]},result=take(2,live);
 assert.deepEqual(result.captures.map(p=>p.memberId),[result.roster.pc[0].instanceId]);
 assert.deepEqual(take(3,live).captures,[]);
 assert.deepEqual(take(4).captures,[]);
 assert.deepEqual(take(5,live).captures,[],'A reappearing member is not another catch');
 const gap={...o,storage:[{...first,identity:'e'.repeat(64)}]};
 assert.deepEqual(take(8,gap).captures,[],'Missed frames do not create a catch');
 assert.deepEqual(take(9,gap).captures,[]);
 s.reset();assert.deepEqual(take(1,live).captures,[],'Reconnect does not replay pre-existing observations');
});

test('fresh direct catch reaches publication after a skipped heartbeat, without guessing from roster differences',()=>{
 const saved=sample(),c=context(saved),s=liveSession();
 const first={...saved.party[0],identity:'d'.repeat(64),runtimeId:17,box:0,slot:1};
 const action={id:1,kind:'caught',time:now+1970,species:first.species,individual:17,from:null,to:[0,1]};
 const live={...saved,storage:[first],runtimeActions:[action]};
 assert.deepEqual(s.accept(frame,saved,c).captures,[]);
 const result=s.accept({...frame,seq:3,time:now+2000},live,{...c,now:now+2000});
 assert.equal(result.actions[0].instanceId,result.roster.pc[0].instanceId);
 assert.equal(result.captures.length,1,'A fresh, received game catch must not get stranded in the private notice');
 assert.equal(result.captures[0].memberId,result.roster.pc[0].instanceId);
 assert.equal(result.captures[0].at,action.time);
 assert.deepEqual(s.accept({...frame,seq:4,time:now+2100},live,{...c,now:now+2100}).captures,[]);
 const reloaded=liveSession();
 assert.deepEqual(reloaded.accept({...frame,time:now+2000},live,{...c,now:now+2000}).captures,[],'First connection cannot replay prior catches');
});

test('collision drift freezes only ambiguous records and exposes safe known movement to Program',()=>{
 const o=sample(),base=o.party[0];
 o.party.push({...base,slot:1,identity:'c'.repeat(64)});
 o.storage.push({...base,box:0,slot:0,identity:'d'.repeat(64)});
 const c=context(o),s=liveSession();
 s.accept(frame,o,c);
 const changed={...o,party:[{...o.party[1],slot:0},{...o.party[0],slot:1}],storage:[...o.storage,{...o.storage[0],slot:1}]};
 const next=s.accept({...frame,seq:2},changed,c);
 assert.equal(next.limited,true);
 assert.equal(next.safeParty,true);
 assert.deepEqual(next.roster.party.slice(0,2).map(x=>x.instanceId),c.draft.party.slice(0,2).map(p=>p.instanceId).reverse());
 assert.deepEqual(next.captures??[],[]);
});
