import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cueForKind,cueBytes,createCueAuditioner} from '../public/kenney-cues.mjs';
import {popupKinds,defaults,projectFingerprint} from '../public/model.mjs';
const expected=JSON.parse(`{"confirmation":"063564703b6094d70718a3e787a55cc9141611e4ecd6b6637f8828f79b4a8c3a","select":"aec0c31ea934a35936ae0d2ab8fac8123c93aa5647f935853a58dbaf90278b7a","drop":"692ee3a6f1821402ca649ff735bee9591dc4846c8098fc7d6a90fd15fa57c1af","open":"a27c6bb0df7da1e6af5dd5937593c98bc58b6e513f42fe6a3254cd6a6949c648","switch":"3b74efad87f1e69dbd1d05c5ad952ab90859b5a3d11da6ec5bd79b4f03b42afa","error":"46e67425d16339772e8d328fb36a49426c9467418686e11beeb71ff84b0f6433"}`);
test('licensed cue bytes match acquired source, cover supported events, and never infer unknown or memorial sound',()=>{
 for(const [cue,sha] of Object.entries(expected)){const data=cueBytes(cue);assert.equal(Buffer.from(data.slice(0,4)).toString(),'OggS');assert.equal(createHash('sha256').update(data).digest('hex'),sha)}
 assert.equal(cueBytes('constructor'),null);assert.equal(cueForKind('constructor'),null);assert.equal(cueForKind('memorial'),null);assert.equal(cueForKind('unsupported'),null);
 assert.deepEqual(new Set(popupKinds.filter(k=>k!=='memorial').map(cueForKind)),new Set(Object.keys(expected)));
});
function harness(){const audio=[],urls=[],revoked=[],messages=[];let seq=0;const a=createCueAuditioner({makeAudio:()=>{const p={pauseCount:0,loadCount:0,paused:true,pause(){this.pauseCount++;this.paused=true},removeAttribute(k){assert.equal(k,'src');delete this.src},load(){this.loadCount++},play(){this.paused=false;return new Promise((resolve,reject)=>{this.resolve=resolve;this.reject=reject})}};audio.push(p);return p},makeUrl:blob=>{assert.equal(blob.type,'audio/ogg');const url='blob:'+ ++seq;urls.push(url);return url},revokeUrl:url=>revoked.push(url),onStatus:m=>messages.push(m)});return {a,audio,urls,revoked,messages}}
test('audition is explicit, bounded to one voice, local-only, and releases media on switch and stop',async()=>{
 const h=harness(),state=defaults(),before=projectFingerprint(state);assert.equal(h.audio.length,0);assert.equal(h.a.active(),false);assert.equal(h.a.audition('caught'),true);assert.equal(h.audio[0].volume,.25);assert.equal(h.a.active(),true);const stale=h.audio[0].onended;
 assert.equal(h.a.audition('deposited'),true);assert.deepEqual(h.revoked,['blob:1']);assert.equal(h.audio[0].pauseCount,1);assert.equal(h.audio[0].loadCount,1);assert.equal(h.audio[0].src,undefined);stale();h.audio[0].reject(Error('old promise'));await Promise.resolve();assert.equal(h.a.active(),true);assert.deepEqual(h.revoked,['blob:1']);
 h.a.stop();assert.equal(h.a.active(),false);assert.deepEqual(h.revoked,['blob:1','blob:2']);h.a.stop();assert.deepEqual(h.revoked,['blob:1','blob:2']);assert.equal(h.a.audition('memorial'),false);assert.equal(h.audio.length,2);assert.equal(projectFingerprint(state),before);
});
test('end, decoding error and rejected playback release resources and report status',async()=>{const h=harness();h.a.audition('hatched');h.audio[0].onended();assert.equal(h.a.active(),false);assert.match(h.messages.at(-1),/complete/);h.a.audition('status');h.audio[1].onerror();assert.equal(h.a.active(),false);assert.match(h.messages.at(-1),/unavailable/);h.a.audition('badge');h.audio[2].reject(Error('gesture denied'));await Promise.resolve();await Promise.resolve();assert.equal(h.a.active(),false);assert.match(h.messages.at(-1),/blocked/);assert.deepEqual(h.revoked,['blob:1','blob:2','blob:3'])});

// Actual licensed bytes; deterministic fake Web Audio nodes verify only routing,
// scheduling, cancellation and ownership, not physical output.
import {createProgramCuePlayer} from '../public/kenney-cues.mjs';
function programHarness(){
 let ms=1000,allowed=true,resolveDecode,decodeMode='ok',decodeCalls=0;
 const destination={encoder:true},source=[],gains=[],reports=[];let decoded={duration:.4,numberOfChannels:1,length:2,getChannelData:()=>Float32Array.of(.5,-1)};
 const ctx={state:'running',currentTime:20,decodeAudioData(bytes){decodeCalls++;assert.equal(Buffer.from(bytes).subarray(0,4).toString(),'OggS');if(decodeMode==='wait')return new Promise(r=>resolveDecode=r);if(decodeMode==='fail')return Promise.reject(Error('decode error'));return Promise.resolve(decoded)},createBufferSource(){const n={stops:0,disconnects:0,connect(x){this.connected=x},disconnect(){this.disconnects++},start(...args){this.startArgs=args},stop(){this.stops++}};source.push(n);return n},createGain(){const n={gain:{value:0},disconnects:0,connect(x){this.connected=x},disconnect(){this.disconnects++}};gains.push(n);return n}};
 const player=createProgramCuePlayer({allowed:()=>allowed,now:()=>ms,report:s=>reports.push(s)});
 const d={kind:'caught',duration:4800,started:1000,popup:{isConnected:true}};
 return {player,d,ctx,destination,source,gains,reports,set ms(v){ms=v},set allowed(v){allowed=v},set decodeMode(v){decodeMode=v},resolveDecode:()=>resolveDecode(decoded),set decoded(v){decoded=v},get decodeCalls(){return decodeCalls}};
}
test('Program acquired cue is explicitly authorized, encoder-only, timed to capture beat, bounded gain and one voice',async()=>{
 const h=programHarness();h.allowed=false;assert.equal(await h.player.play(h.d,h.ctx,h.destination),false);assert.equal(h.decodeCalls,0);h.allowed=true;assert.equal(await h.player.play(h.d,h.ctx,h.destination),true);assert.equal(h.source[0].connected,h.gains[0]);assert.equal(h.gains[0].connected,h.destination);assert.equal(h.gains[0].gain.value,.08);assert.deepEqual(h.source[0].startArgs,[22.7,0,.4]);assert.equal(h.player.active(),true);assert.equal(await h.player.play({...h.d,kind:'deposited'},h.ctx,h.destination),true);assert.equal(h.source[0].stops,1);assert.equal(h.gains[0].disconnects,1);h.source[1].onended();assert.equal(h.player.active(),false);assert.equal(h.gains[1].disconnects,1);
});
test('cancel, authorization revocation, detached popup and late decode never route stale audio',async()=>{
 for(const revoke of [h=>h.player.stop(),h=>{h.allowed=false},h=>{h.d.popup.isConnected=false},h=>{h.ctx.state='closed'},h=>{h.ms=4801}]){const h=programHarness();h.decodeMode='wait';const p=h.player.play(h.d,h.ctx,h.destination);revoke(h);h.resolveDecode();assert.equal(await p,false);assert.equal(h.source.length,0);assert.equal(h.player.active(),false)}
});
test('unsupported and memorial cues are silent, decode failure is recoverable, stop is idempotent',async()=>{
 const h=programHarness();for(const kind of ['memorial','unknown','constructor'])assert.equal(await h.player.play({...h.d,kind},h.ctx,h.destination),false);assert.equal(h.decodeCalls,0);h.decodeMode='fail';assert.equal(await h.player.play(h.d,h.ctx,h.destination),false);assert.match(h.reports.at(-1),/unavailable/);h.decodeMode='ok';assert.equal(await h.player.play(h.d,h.ctx,h.destination),true);h.player.stop();h.player.stop();assert.equal(h.source[0].stops,1);assert.equal(h.source[0].disconnects,1);assert.equal(h.gains[0].disconnects,1);
});

test('decoded overshoot is limited per cue; nonfinite or oversized decoded data is rejected',async()=>{
 const h=programHarness();h.decoded={duration:.4,numberOfChannels:1,length:2,getChannelData:()=>Float32Array.of(.1,-2)};assert.equal(await h.player.play(h.d,h.ctx,h.destination),true);assert.equal(h.gains[0].gain.value,.04);h.decoded={duration:.4,numberOfChannels:1,length:2,getChannelData:()=>Float32Array.of(NaN,1)};assert.equal(await h.player.play(h.d,h.ctx,h.destination),false);h.decoded={duration:.4,numberOfChannels:1,length:192001,getChannelData:()=>{throw Error('must not decode')}};assert.equal(await h.player.play(h.d,h.ctx,h.destination),false);assert.equal(h.source.length,1);
});
