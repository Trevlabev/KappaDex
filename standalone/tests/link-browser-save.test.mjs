import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readStableRejuvSave} from '../public/rejuv-link.mjs';
const file=(text,mtime=1,size=text.length)=>({size,lastModified:mtime,arrayBuffer:async()=>new TextEncoder().encode(text).buffer});
const reader=(...files)=>({getFile:async()=>{assert.ok(files.length);return files.shift();}});
const noWait=async()=>{};
test('stable watch snapshots return the exact second read and content digest',async()=>{
 const stable=await readStableRejuvSave(reader(file('save'),file('save')),{settle:noWait});
 assert.equal(new TextDecoder().decode(stable.bytes),'save');assert.match(stable.digest,/^[0-9a-f]{64}$/);
});
test('same-size same-mtime content change is not treated as stable',async()=>{
 assert.equal(await readStableRejuvSave(reader(file('saveA'),file('saveB')),{settle:noWait}),null);
});
test('metadata replacement during settling is not delivered',async()=>{
 assert.equal(await readStableRejuvSave(reader(file('save',1),file('save',2)),{settle:noWait}),null);
});
test('invalid and truncated snapshots reject before decoding',async()=>{
 for(const f of [file(''),file('save',1,32*1024*1024+1),file('save',1,5)])await assert.rejects(readStableRejuvSave(reader(f),{settle:noWait}),/oversized|Incomplete/);
});
test('watch cancellation during settling or second read suppresses stale data',async()=>{
 let active=true;assert.equal(await readStableRejuvSave(reader(file('save')),{settle:async()=>{active=false;},active:()=>active}),null);
 active=true;const f=file('save');f.arrayBuffer=async()=>{active=false;return new TextEncoder().encode('save').buffer};
 assert.equal(await readStableRejuvSave(reader(file('save'),f),{settle:noWait,active:()=>active}),null);
});
