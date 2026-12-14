import {test} from 'node:test';
import assert from 'node:assert/strict';
import {recordingAudioStatus,programAudioIssue,createRecordingAudioProbe} from '../public/local-output.mjs';
const track={kind:'audio',readyState:'live',enabled:true,muted:false};
test('missing audio share, disabled monitor, paused playback, and muted track are distinguished',()=>{
 assert.match(programAudioIssue(),/No mixed/);
 assert.match(programAudioIssue({track}),/off or blocked/);
 assert.match(programAudioIssue({track,enabled:true,paused:true,muted:false}),/off or blocked/);
 assert.match(programAudioIssue({track:{...track,muted:true},enabled:true,paused:false,muted:false}),/muted/);
 assert.equal(programAudioIssue({track,enabled:true,paused:false,muted:false}),'');
 assert.match(programAudioIssue({holding:true,track,enabled:true,paused:false,muted:false}),/suppressed/);
 assert.equal(programAudioIssue({holding:true,holdingAudio:'on'}),'');
});
test('track existence is not signal evidence; distinguish unmeasured, silent, signal, and interrupted',()=>{
 assert.equal(recordingAudioStatus().signal,'not measured');assert.equal(recordingAudioStatus({samples:3,peak:0}).signal,'no signal detected');assert.equal(recordingAudioStatus({samples:4,peak:.0009}).signal,'no signal detected');
 assert.deepEqual(recordingAudioStatus({samples:4,peak:.1,interrupted:true}),{signal:'signal detected',samples:4,interrupted:true,peakDbfs:-20,unavailable:false});
});
test('probe never connects to speakers or stops borrowed tracks; sample silence and signal; dispose once',()=>{
 let peak=0,closed=0,disconnects=0;const old=globalThis.MediaStream;globalThis.MediaStream=class{constructor(tracks){this.tracks=tracks}};
 const t={...track};const analyser={fftSize:0,getFloatTimeDomainData(data){data.fill(peak)},disconnect(){disconnects++}};const source={connect(x){assert.equal(x,analyser)},disconnect(){disconnects++}};const context={state:'running',createMediaStreamSource(s){assert.deepEqual(s.tracks,[t]);return source},createAnalyser(){return analyser},async close(){closed++}};
 try{const p=createRecordingAudioProbe({getAudioTracks:()=>[t]},{context});p.sample();assert.equal(p.status().signal,'no signal detected');peak=.2;p.sample();assert.equal(p.status().signal,'signal detected');t.muted=true;p.sample();assert.equal(p.status().interrupted,true);p.close();p.close();assert.equal(closed,1);assert.equal(disconnects,2);assert.equal(t.readyState,'live')}finally{globalThis.MediaStream=old}
});

test('direct recording preflight uses authorized source rather than monitor state',async()=>{
 const {resolveDirectProgramAudio,directProgramIssue}=await import('../public/local-output.mjs');
 const video={captureStream(){}},stage={dataset:{scene:'balanced',startingMedia:'true'},querySelector:()=>video};
 assert.equal(directProgramIssue(resolveDirectProgramAudio(stage,track)),'');
 assert.match(directProgramIssue(resolveDirectProgramAudio(stage,null)),/No authorized/);
 stage.dataset.scene='intermission';const holding=resolveDirectProgramAudio(stage,track);assert.equal(holding.kind,'scene');assert.equal(holding.track,null);assert.equal(holding.video,video);assert.equal(directProgramIssue(holding),'');
 stage.dataset.scene='ending';stage.dataset.startingMedia='false';assert.equal(resolveDirectProgramAudio(stage,track).track,null);
});
test('direct bus retains its output track, suppresses game in holding, and only stops owned tracks',async()=>{
 const {createDirectProgramBus}=await import('../public/local-output.mjs');
 const old=globalThis.MediaStream;globalThis.MediaStream=class{constructor(tracks){this.tracks=tracks}};
 const makeTrack=(kind='audio')=>({kind,readyState:'live',enabled:true,muted:false,stop(){this.readyState='ended'}});
 const original=makeTrack(),replacement=makeTrack(),output=makeTrack(),sceneAudio=makeTrack(),sceneVideo=makeTrack('video');
 const dest={stream:{getAudioTracks:()=>[output]},disconnect(){}};let connected=[],disconnected=[];
 const ctx={createConstantSource:()=>({offset:{value:1},connect(d){assert.equal(d,dest)},start(){},stop(){},disconnect(){}}),createMediaStreamDestination:()=>dest,createMediaStreamSource(s){return{connect(d){assert.equal(d,dest);connected.push(s.tracks[0])},disconnect(){disconnected.push(s.tracks[0])}}}};
 try{const bus=createDirectProgramBus(ctx);bus.sync({kind:'mixed',track:original});bus.sync({kind:'mixed',track:original});assert.equal(connected.length,1);bus.sync({kind:'scene',video:{captureStream:()=>({getAudioTracks:()=>[sceneAudio],getTracks:()=>[sceneAudio,sceneVideo]})}});assert.deepEqual(connected,[original,sceneAudio]);assert.equal(original.readyState,'live');bus.sync({kind:'mixed',track:replacement});assert.equal(sceneAudio.readyState,'ended');assert.equal(sceneVideo.readyState,'ended');assert.equal(bus.track,output);assert.equal(bus.hasSource(),true);replacement.muted=true;bus.sync({kind:'mixed',track:replacement});assert.equal(bus.hasSource(),false);assert.equal(bus.interrupted(),true);bus.close();bus.close();assert.equal(output.readyState,'ended');assert.equal(replacement.readyState,'live');assert.deepEqual(disconnected,[original,sceneAudio,replacement]);}finally{globalThis.MediaStream=old}
});
