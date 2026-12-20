import test from 'node:test';
import assert from 'node:assert/strict';
import {pollStudioReadiness} from '../public/capture.mjs';
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('readiness polls slowly at rest, quickly during preparation, and stops on disposal',async()=>{
 const states=[{phase:'idle'},{phase:'checking'},{phase:'downloading'},{phase:'ready',ready:true}];
 const updates=[],delays=[];let next,canceled=false;
 const stop=pollStudioReadiness({read:async()=>states.shift(),update:s=>updates.push(s.phase),schedule:(fn,ms)=>{next=fn;delays.push(ms);return 1},cancel:()=>{canceled=true}});
 await flush();for(let i=0;i<3;i++){await next();await flush()}
 assert.deepEqual(updates,['idle','checking','downloading','ready']);assert.deepEqual(delays,[5000,1200,1200,5000]);stop();assert.equal(canceled,true);await next();assert.equal(updates.length,4);
});
test('in-flight readiness response after disposal cannot update UI or schedule more work',async()=>{
 let resolve,updates=0,scheduled=0;
 const stop=pollStudioReadiness({read:()=>new Promise(r=>{resolve=r}),update:()=>updates++,schedule:()=>scheduled++,cancel:()=>{}});
 stop();resolve({phase:'ready'});await flush();assert.equal(updates,0);assert.equal(scheduled,0);
});
test('readiness failure retries at bounded idle cadence',async()=>{
 let delay;const stop=pollStudioReadiness({read:async()=>{throw Error('offline')},update:()=>assert.fail(),schedule:(fn,ms)=>{delay=ms},cancel:()=>{}});await flush();assert.equal(delay,5000);stop();
});
