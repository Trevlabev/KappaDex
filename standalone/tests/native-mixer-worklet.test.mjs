import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const code=readFileSync(new URL('../public/native-pcm-worklet.mjs',import.meta.url),'utf8');
const ceil=Math.round(32767*10**(-2/20));
function fixture(){
 const messages=[];let Worklet;
 vm.runInNewContext(code,{sampleRate:48000,AudioWorkletProcessor:class{port={postMessage:data=>messages.push(data)}},registerProcessor:(_name,C)=>{Worklet=C}});
 const engine=new Worklet();
 const block=(v)=>new Float32Array(128).fill(v);
 function process(m=[],g=[],a=[],blocks=16){
  for(let i=0;i<blocks;i++)engine.process([m.map(block),g.map(block),a.map(block)],[[block(0),block(0)]]);
  return messages.at(-1);
 }
 return {process,messages,clear:n=>engine.port.onmessage({data:{clear:n}})};
}
test('separate mic, game and cue inputs sum once and preserve stereo below the ceiling',()=>{
 const f=fixture(),r=f.process([.1],[.25,-.25],[.1,.05]),samples=new Int16Array(r.buffer);
 assert.ok(Math.abs(samples[0]/32767-.45)<.0001);
 assert.ok(Math.abs(samples[1]/32767+.10)<.0001);
 assert.ok(Math.abs(r.micPeak-.1)<.0001&&r.gamePeak===.25);
 assert.equal(r.limitedFrames,0);
});
test('overload is peak-limited with the same attenuation on both channels',()=>{
 const f=fixture(),r=f.process([.8,.3],[.8,.1]),samples=new Int16Array(r.buffer);
 assert.equal(samples[0],ceil);
 assert.equal(samples[1],Math.round(ceil*.25));
 assert.equal(r.limitedFrames,2048);
});
test('hard route revocation discards the unfinished block and its old generation',()=>{
 const f=fixture();f.process([.8],[.3],[],8);
 assert.equal(f.messages.length,0);
 f.clear(7);
 const r=f.process([],[.20,-.20]),samples=new Int16Array(r.buffer);
 assert.equal(r.generation,7);assert.equal(r.micPeak,0);
 assert.ok(samples.every((value,i)=>value===(i%2?-6553:6553)));
});
