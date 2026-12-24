const test=require('node:test'),assert=require('node:assert/strict');
const {createPcmTimeline}=require('../pcm-timeline.cjs');
const buf=(...x)=>{const b=Buffer.alloc(x.length*4);x.forEach((n,i)=>{b.writeInt16LE(n,i*4);b.writeInt16LE(-n,i*4+2)});return b};
const left=b=>Array.from({length:b.length/4},(_,i)=>b.readInt16LE(i*4));
test('late syllables cannot replay into a later slot after a true underrun',()=>{
 const q=createPcmTimeline({fade:0});
 assert.equal(q.add(buf(1,2),0),true);
 assert.deepEqual(left(q.read(4).bytes),[1,2,0,0]);
 assert.equal(q.add(buf(3,4,5,6),2),true);
 assert.deepEqual(left(q.read(2).bytes),[5,6]);
 assert.equal(q.stats().late,2);
});
test('queued overlap, route clear and current source positions stay isolated',()=>{
 const q=createPcmTimeline({fade:0,limit:12,startFrame:1000000});
 assert.equal(q.add(buf(10,20,30),1000000),true);
 assert.equal(q.add(buf(99,40),1000002),true);
 assert.deepEqual(left(q.read(2).bytes),[10,20]);
 q.clear();assert.equal(q.stats().discarded,2);
 assert.equal(q.add(buf(55),1000004),true);
 assert.equal(q.add(buf(66),1000021),false);
 assert.deepEqual(left(q.read(4).bytes),[0,0,55,0]);
 assert.equal(q.stats().overlap,1);
 assert.equal(q.stats().rejected,1);
});
test('an uncontested timeline is bit exact, real silence is not stored as stale speech',()=>{
 const q=createPcmTimeline();
 const data=buf(100,0,300,400,300,100);
 assert.equal(q.add(data,0),true);
 const out=q.read(6);
 assert.equal(out.missing,0);
 assert.deepEqual(out.bytes,data);
});
test('out-of-order PCM fills unoccupied earlier samples without replacing accepted audio',{timeout:1000},()=>{
 const q=createPcmTimeline({fade:0,limit:64});
 assert.equal(q.add(buf(6,7,8),5),true);
 assert.equal(q.add(buf(1,2,3),0),true);
 assert.equal(q.add(buf(99,4,5,99),2),true);
 const r=q.read(8);assert.equal(r.missing,0);assert.deepEqual(left(r.bytes),[1,2,3,4,5,6,7,8]);assert.equal(q.stats().overlap,2);
});
