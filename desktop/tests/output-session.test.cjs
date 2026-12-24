const test=require('node:test'),assert=require('node:assert/strict');
const {createOutputSessionAuthority}=require('../output-session.cjs');
function fixture(){let seq=0;const results=[];return {results,authority:createOutputSessionAuthority({idFactory:()=>String(++seq),onComplete:r=>results.push(r)})}}
function mock({wait=null,fail=false}={}){let stops=0;return {status:()=>({frames:12}),get stops(){return stops},async stop(){stops++;if(wait)await wait;if(fail)throw Error('Fixture encoder failure');return {mode:'record',path:'fixture.mkv'}}}}
test('reservation serializes launch and stale owner/lease never writes or stops a replacement',async()=>{
 const {authority:a}=fixture(),one=a.reserve(1,'record');assert.throws(()=>a.reserve(1,'record'),/already exists/);
 const w=mock();assert.equal(await a.attach(one,w),true);
 assert.equal(a.workerFor(2,one.id),null);assert.equal(a.workerFor(1,'wrong'),null);assert.equal(a.workerFor(1,one.id),w);
 assert.equal(await a.finish(2,one.id),null);assert.equal(w.stops,0);
 await a.finish(1,one.id);assert.equal(w.stops,1);
 const two=a.reserve(1,'twitch'),w2=mock();await a.attach(two,w2);
 assert.equal(a.workerFor(1,one.id),null);await a.finish(1,one.id);assert.equal(w2.stops,0);
 await a.finish(1,two.id);
});
test('native failure, explicit stop and duplicate stop share one finalization',async()=>{
 const {authority:a,results}=fixture(),ticket=a.reserve(1,'record');let resolve;const w=mock({wait:new Promise(r=>resolve=r)});await a.attach(ticket,w);
 const p=a.reportWorkerFailure(ticket),q=a.finish(1,ticket.id);assert.equal(p,q);assert.equal(a.snapshot().phase,'stopping');assert.equal(a.workerFor(1,ticket.id),null);
 await Promise.resolve();assert.equal(w.stops,1);resolve();await p;assert.equal(a.busy(),false);assert.equal(results.length,1);assert.equal(a.status(1,ticket.id).sessionPhase,'stopped');
});
test('closed owner during modal/startup cancels reservation and reaps eventual orphan before release',async()=>{
 const {authority:a}=fixture(),ticket=a.reserve(5,'twitch');await a.cancelOwner(5);assert.equal(a.snapshot().phase,'cancelled');assert.equal(a.mayStart(ticket),false);assert.throws(()=>a.reserve(5,'record'));
 const w=mock();assert.equal(await a.attach(ticket,w),false);assert.equal(w.stops,1);assert.equal(a.busy(),false);
 const next=a.reserve(5,'twitch');assert.notEqual(next.id,ticket.id);assert.equal(a.releaseReservation(ticket),false);a.releaseReservation(next);
});
test('failed worker stop retains terminal failure for exact owner without blocking next launch',async()=>{
 const {authority:a}=fixture(),ticket=a.reserve(1,'twitch'),w=mock({fail:true});await a.attach(ticket,w);
 await assert.rejects(a.reportWorkerFailure(ticket),/Fixture encoder failure/);assert.equal(a.busy(),false);assert.equal(a.status(1,ticket.id).sessionPhase,'failed');assert.equal(a.status(2,ticket.id),null);
 await assert.rejects(a.finish(1,ticket.id),/Fixture encoder failure/);assert.equal(w.stops,1);const next=a.reserve(1,'record');a.releaseReservation(next);
});
test('completion notification failure cannot masquerade as native failure',async()=>{
 const a=createOutputSessionAuthority({onComplete:()=>{throw Error('UI fault')}}),t=a.reserve(2,'record');await a.attach(t,mock());assert.equal((await a.finish(2,t.id)).mode,'record');assert.equal(a.status(2,t.id).sessionPhase,'stopped');
});
