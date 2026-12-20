import {test} from 'node:test';
import assert from 'node:assert/strict';
import {uniqueNativeAudio} from '../public/local-output.mjs';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
test('native input routing deduplicates identical live tracks, clamps gain and excludes ended tracks',()=>{
 const a={id:'a',kind:'audio',readyState:'live'},b={id:'b',kind:'audio',readyState:'live'},c={id:'c',kind:'audio',readyState:'ended'};
 assert.deepEqual(uniqueNativeAudio([{track:a,gain:1},{track:a,gain:.5},{track:{...a},gain:1},{track:b,gain:2},{track:c,gain:1},{track:null,gain:1}]),[{track:a,gain:1},{track:b,gain:1}]);
 assert.deepEqual(uniqueNativeAudio([{track:a,gain:0}]),[{track:a,gain:0}]);assert.deepEqual(uniqueNativeAudio(null),[]);
});
test('native PCM worklet forwards audible input while speaker output stays zero',async()=>{
 let Processor;const batches=[];const context=vm.createContext({sampleRate:48000,AudioWorkletProcessor:class{constructor(){this.port={postMessage:x=>batches.push(x)}}},registerProcessor:(name,klass)=>{assert.equal(name,'kappadex-pcm');Processor=klass}});
 vm.runInContext(await readFile(new URL('../public/native-pcm-worklet.mjs',import.meta.url),'utf8'),context);const p=new Processor();
 for(let block=0;block<16;block++){const l=Float32Array.from({length:128},(_,i)=>.2*Math.sin(2*Math.PI*440*(block*128+i)/48000)),r=Float32Array.from(l,x=>x*.5),output=[new Float32Array(128),new Float32Array(128)];assert.equal(p.process([[l,r]],[output]),true);assert.ok(output.every(x=>x.every(n=>n===0)))}
 assert.equal(batches.length,1);const b=Buffer.from(batches[0].buffer);assert.equal(b.length,8192);assert.ok(batches[0].peak>.19);for(let i=0;i<2048;i++){assert.ok(Math.abs(b.readInt16LE(i*4)-Math.round(.2*Math.sin(2*Math.PI*440*i/48000)*32767))<=1);assert.ok(Math.abs(b.readInt16LE(i*4+2)-Math.round(.1*Math.sin(2*Math.PI*440*i/48000)*32767))<=1)}
 p.port.onmessage({data:{clear:9}});for(let i=0;i<16;i++)p.process([],[[new Float32Array(128),new Float32Array(128)]]);assert.equal(batches[1].generation,9);assert.equal(batches[1].peak,0);assert.ok(Buffer.from(batches[1].buffer).every(x=>x===0));
});
test('invalid samples cannot arm native signal detection or contaminate the other channel',async()=>{
 let Processor;const batches=[];
 vm.runInNewContext(await readFile(new URL('../public/native-pcm-worklet.mjs',import.meta.url),'utf8'),{
  sampleRate:48000,AudioWorkletProcessor:class{constructor(){this.port={postMessage:x=>batches.push(x)}}},
  registerProcessor:(_,klass)=>{Processor=klass}
 });
 const p=new Processor(),left=new Float32Array(128).fill(Infinity),right=new Float32Array(128).fill(-Infinity);
 left[0]=NaN;
 for(let k=0;k<16;k++)p.process([[left,right]],[]);
 assert.equal(batches[0].peak,0);
 assert.ok(Buffer.from(batches[0].buffer).every(x=>x===0));
 right.fill(.5);
 for(let k=0;k<16;k++)p.process([[left,right]],[]);
 assert.equal(batches[1].peak,.5);
 const b=Buffer.from(batches[1].buffer);
 assert.equal(b.readInt16LE(4),0);assert.equal(b.readInt16LE(6),16384);
});
