import test from 'node:test';
import assert from 'node:assert/strict';
import {createNativePcmQueue} from '../public/local-output.mjs';
const settled=()=>new Promise(resolve=>setImmediate(resolve));
test('temporary renderer-to-encoder stall keeps ordered Program audio',async()=>{
 const sent=[],drops=[];let release;
 const q=createNativePcmQueue({send:async x=>{sent.push(x);if(x===1)await new Promise(r=>release=r);return true},clear:async()=>true,onDrop:n=>drops.push(n)});
 [1,2,3,4].forEach(x=>q.push(x));assert.deepEqual(sent,[1]);release();await settled();
 assert.deepEqual(sent,[1,2,3,4]);assert.deepEqual(drops,[]);
});
test('bounded overflow drops the oldest, then a route change flushes stale PCM before recovery',async()=>{
 const sent=[],drops=[];let release;
 const q=createNativePcmQueue({send:async x=>{sent.push(x);if(x===1)await new Promise(r=>release=r);return true},clear:async()=>{sent.push('clear');return true},onDrop:n=>drops.push(n)});
 [1,2,3,4,5].forEach(x=>q.push(x));assert.deepEqual(drops,[1]);
 q.reset(true);q.push(6);release();await settled();
 assert.deepEqual(sent,[1,'clear',6]);
});
test('failed native clear cannot forward newly queued audio',async()=>{
 const sent=[],drops=[];const q=createNativePcmQueue({send:async x=>{sent.push(x);return true},clear:async()=>false,onDrop:n=>drops.push(n)});
 q.reset(true);q.push(1);await settled();q.push(2);await settled();assert.deepEqual(sent,[]);assert.deepEqual(drops,[1,1]);
});
