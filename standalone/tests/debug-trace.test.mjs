import test from 'node:test';
import assert from 'node:assert/strict';
import {installTracePlatform,startTrace,stopTrace,traceSnapshot,traceNote,traceStep,traceBridge} from '../public/debug-trace.mjs';
import {debugArchive,debugReport} from '../public/diagnostics.mjs';

test('trace is opt-in, captures bounded facts and spans, and never stores payloads or private diagnostics',async()=>{
 const secret='FAKE_secret_/Users/private/input.rxdata?q=nickname';
 const api={request:async(url,init)=>({url,ok:false,status:503,body:init.body}),
  saveDraft(){throw new Error(secret)},nativeLink:{select:async()=>({path:secret,secret,cancelled:true}),preview:async()=>({secret})}};
 installTracePlatform(api);
 await api.request('/api/profiles?id='+secret,{method:'POST',body:secret});
 assert.equal(traceSnapshot().events.length,0);
 startTrace();
 await traceStep('draft.reset',{call:()=>api.request('/api/profiles?id='+secret,{method:'POST',body:secret})});
 assert.throws(()=>api.saveDraft({secret}),new RegExp('FAKE_secret'));
 await api.nativeLink.select();await api.nativeLink.preview();
 const studio=traceBridge({start:async()=>({ok:false,secret}),audio:async()=>({secret})},'native-studio');await studio.start();await studio.audio();
 traceNote(secret,{result:'failed'});traceNote('link.plan',{result:secret,held:4,path:secret});
 const {events}=traceSnapshot();
 const req=events.find(e=>e.type==='end'&&e.code==='api.POST.profiles');
 assert.equal(req.result,'failed');assert.equal(req.status,503);
 assert.ok(events.some(e=>e.n===req.span&&e.type==='begin'));
 assert.ok(events.some(e=>e.code==='native-link.select'&&e.result==='cancelled'));
 assert.ok(events.some(e=>e.code==='native-studio.start'&&e.result==='failed'));
 assert.ok(!events.some(e=>['native-link.preview','native-studio.audio',secret].includes(e.code)));
 assert.ok(events.some(e=>e.code==='link.plan'&&e.held===4&&!('result' in e)));
 const capture=Buffer.from(await debugArchive().arrayBuffer());
 assert.ok(capture.includes('trace.ndjson'));assert.ok(!capture.includes(secret));assert.equal(debugReport().version,2);
 stopTrace();const n=traceSnapshot().events.length;await api.nativeLink.select();assert.equal(traceSnapshot().events.length,n);
});
test('ring stays within budget and stale completion cannot escape into a new trace',async()=>{
 startTrace();
 let release;const pending=traceStep('link.file',{call:()=>new Promise(r=>{release=r})});
 stopTrace();startTrace();release();await pending;
 assert.deepEqual(traceSnapshot().events.map(e=>e.code),['start']);
 for(let i=0;i<5100;i++)traceNote('link.plan',{held:i});
 const state=traceSnapshot();
 assert.equal(state.events.length,5000);assert.equal(state.dropped,101);
 assert.equal(state.events[0].n,102);assert.equal(state.events.at(-1).held,5099);
 assert.ok((await debugArchive().arrayBuffer()).byteLength<2*1024*1024);
 stopTrace();
});
