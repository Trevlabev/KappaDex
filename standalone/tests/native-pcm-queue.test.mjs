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

test('shared media clock prevents cumulative late PCM under seven-percent source clock deficit',async()=>{
 const {createNativePcmClock}=await import('../public/local-output.mjs');const {createPcmTimeline}=await import('../../desktop/pcm-timeline.cjs');
 const source=createNativePcmClock({epochMs:100000}),fixed=createPcmTimeline(),recovered=createPcmTimeline();
 const batch=2048,rate=.93,lookahead=650,wallEnd=132000,events=[];
 for(let i=0;i<Math.floor(wallEnd*48*rate/batch);i++){const sent=(i+1)*batch/(48*rate);events.push({start:i*batch,end:sent,arrival:sent+((i%7)*17)})}
 let index=0,oldMissing=0,newMissing=0;
 for(let now=lookahead;now<wallEnd;now+=100/3){
  while(index<events.length&&events[index].arrival<=now){const e=events[index++],buffer=new Int16Array(batch*2).fill(4200).buffer;fixed.add(Buffer.from(buffer),e.start);const m=source.map(buffer,e.start,100000+e.end);if(m)recovered.add(Buffer.from(m.buffer),m.offset);}
  oldMissing+=fixed.read(1600).missing;newMissing+=recovered.read(1600).missing;
 }
 assert.ok(fixed.stats().late>2_000_000,'fixed sample-origin reproduction must discard millions');
 assert.ok(recovered.stats().late<1600,'clock-mapped present audio must not age out');
 assert.ok(newMissing<oldMissing/3,'recover most available source samples rather than permanently losing mic');
 assert.ok(source.stats().sourceClockReanchors>0);
 assert.ok(newMissing>0,'true source deficit remains explicitly missing');
 console.log(JSON.stringify({oldLate:fixed.stats().late,newLate:recovered.stats().late,oldMissing,newMissing,clock:source.stats()}));
});


test('native status presentation composes every warning and never invokes lifecycle',async()=>{
 const {formatNativeOutputStatus}=await import('../public/local-output.mjs');
 const status={preset:{width:1280,height:720},frames:9,encodedFrames:8,elapsed:2,encoderFPS:30,dropped:0,captureMissed:1,audioReceived:48000,audioMissing:0,audioAgeMs:10};
 for(const mode of ['record','twitch'])for(const sourceClockRecovering of [false,true])for(const encoderFallback of [false,true]){
  const text=formatNativeOutputStatus(status,{mode,sourceClockRecovering,encoderFallback,audioDrops:0});
  assert.match(text,mode==='record'?/^Recording/:/^Twitch encoding/);
  assert.equal(text.includes('SOURCE CLOCK RECOVERING'),sourceClockRecovering);
  assert.equal(text.includes('CPU fallback'),encoderFallback);
  assert.match(text,/PCM 48000 frames \/ missing 0 samples/);
 }
 assert.match(formatNativeOutputStatus(status,{processingLost:true}),/AUDIO PROCESSING LOST/);
 assert.match(formatNativeOutputStatus({...status,audioAgeMs:null}),/AUDIO DELIVERY LOST/);
 assert.match(formatNativeOutputStatus(status,{audioUnavailable:true}),/audio unavailable/);
 assert.match(formatNativeOutputStatus(status,{silent:true}),/audio currently silent/);
 assert.doesNotThrow(()=>formatNativeOutputStatus({}));
 assert.match(formatNativeOutputStatus({...status,encodedFrames:0},{mode:'twitch'}),/^Twitch connecting/);
});

test('transient native clear failure fails closed, then recovers on fresh PCM without replay or a manual route change',async()=>{
 const sent=[],drops=[];let time=0,attempts=0;
 const q=createNativePcmQueue({send:async x=>{sent.push(x);return true},clear:async()=>++attempts>1,onDrop:n=>drops.push(n),now:()=>time,clearRetryMs:250});
 q.reset(true);q.push(1);await settled();
 for(let i=2;i<20;i++)q.push(i);await settled();
 assert.equal(attempts,1,'avoid retry storms under audio packet cadence');assert.deepEqual(sent,[]);
 time=250;q.push(20);await settled();q.push(21);await settled();
 assert.equal(attempts,2);assert.deepEqual(sent,[20,21],'only new PCM crosses the confirmed clear');
 assert.equal(drops.reduce((a,b)=>a+b,0),19);
});
