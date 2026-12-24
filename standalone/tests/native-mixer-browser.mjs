// Exercises the actual editor + Program UI in Chromium with a synthetic Electron
// bridge. This does not qualify the installed Windows encoder or capture hardware.
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import assert from 'node:assert/strict';
const dir=await mkdtemp(join(tmpdir(),'kd-mixer-ui-')),url='http://127.0.0.1:4382';
const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,PORT:'4382',KAPPADEX_DATA_DIR:dir},stdio:'ignore'});
let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch(url+'/api/state')).ok)break}catch{}await new Promise(r=>setTimeout(r,60))}
 browser=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required']});
 const context=await browser.newContext({bypassCSP:true,viewport:{width:1280,height:850}});
 await context.addInitScript(()=>{
  window.recordingProbe={start:[],finish:0};window.statusPolls=0;window.fixtureLease=null;window.fixtureNativeFailed=false;window.audioProbe={active:false,received:0,clears:0,hold:false,peak:0,clipped:0,frames:0};
  Object.defineProperty(window,'kdStudio',{value:{
   readiness:async()=>({ready:true}),
   start:async options=>{window.recordingProbe.start.push(options.mode);if(audioProbe.hold)await new Promise(r=>window.releaseNativeStart=r);audioProbe.active=true;window.fixtureLease='test-session-'+recordingProbe.start.length;return{sessionId:window.fixtureLease,preset:{width:1280,height:720}};},
   finish:async sessionId=>{if(sessionId!==window.fixtureLease)return null;window.recordingProbe.finish++;audioProbe.active=false;if(window.fixtureNativeFailed)throw Error('Fixture encoder failure');return{mode:'record',bytes:1048576,path:'synthetic.mkv'};},
   status:async sessionId=>{if(sessionId!==window.fixtureLease)return null;window.statusPolls++;return {preset:{width:1280,height:720},frames:12,encodedFrames:25,audioAgeMs:10,audioFrames:16000,audioMissing:3200,...(window.fixtureNativeFailed?{failed:true,error:'Native encoder fixture failure'}:{})}},
   audio:async (buffer,offset,sessionId)=>{if(sessionId!==window.fixtureLease||!audioProbe.active)return false;const samples=new Int16Array(buffer);
   if(samples.some(x=>Math.abs(x)>100))audioProbe.received++;
   for(const x of samples){audioProbe.peak=Math.max(audioProbe.peak,Math.abs(x));if(Math.abs(x)===32767)audioProbe.clipped++;audioProbe.frames++}
   return true},clearAudio:async sessionId=>{if(sessionId!==window.fixtureLease)return false;audioProbe.clears++;return audioProbe.active}
  }});
 });
 await context.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
 const editor=await context.newPage();editor.setDefaultTimeout(12000);
 await editor.goto(url);await editor.waitForFunction(()=>document.querySelector('#connection')?.textContent==='Local server connected');
 const opening=editor.waitForEvent('popup');await editor.locator('#studio-record-main').click();
 const program=await opening;program.setDefaultTimeout(12000);
 await program.waitForFunction(()=>recordingProbe.start.length===1);
 assert.deepEqual(await program.evaluate(()=>recordingProbe.start),['record']);
 assert.equal(await program.locator('#studio-allow-silent').isChecked(),false);
 await program.waitForFunction(()=>statusPolls>=4);assert.equal(await program.evaluate(()=>recordingProbe.finish),0,'healthy recording must not automatically stop during status polling');assert.match(await program.locator('#studio-output-status').innerText(),/^Recording ·/);
 await editor.locator('#studio-stop-main').click();
 await editor.waitForFunction(()=>document.querySelector('#studio-record-status')?.textContent.startsWith('Saved '));
 assert.deepEqual(await program.evaluate(()=>recordingProbe),{start:['record'],finish:1});
 await program.getByRole('button',{name:'Twitch',exact:true}).click();
 await program.locator('#studio-key').fill('synthetic-test-not-a-real-key');
 await program.getByRole('button',{name:'Start Twitch output',exact:true}).click();
 await program.waitForFunction(()=>document.querySelector('#studio-output-status')?.textContent.includes('No audible mic/game signal'));
 assert.deepEqual(await program.evaluate(()=>recordingProbe),{start:['record'],finish:1});
 // The real Program audio graph changes while the native stream-start dialog is pending.
 await program.evaluate(async()=>{
  const context=new AudioContext({sampleRate:48000}),dest=context.createMediaStreamDestination(),other=context.createMediaStreamDestination(),third=context.createMediaStreamDestination(),osc=context.createOscillator();
  const gain=context.createGain();gain.gain.value=.1;osc.connect(gain);gain.connect(dest);gain.connect(other);gain.connect(third);osc.start();await context.resume();
  const token=location.hash.split('=')[1],track=dest.stream.getAudioTracks()[0];
  const sources=[track,other.stream.getAudioTracks()[0],third.stream.getAudioTracks()[0]];
  window.useTestRoute=(gain,i=0)=>window.kdReceiveLocalMedia(token,{nativeAudio:[{track:sources[i],gain,role:'mic'}]});
  audioProbe.hold=true;useTestRoute(1);
 });
 if(!(await program.locator("#studio-key").isVisible()))await program.getByRole('button',{name:'Twitch',exact:true}).click();
 await program.locator('#studio-key').fill('synthetic-test-not-a-real-key');
 await program.getByRole('button',{name:'Start Twitch output',exact:true}).click();
 await program.waitForFunction(()=>typeof releaseNativeStart==='function');
 await program.evaluate(()=>useTestRoute(.7,1));
 await program.waitForTimeout(100);
 await program.evaluate(()=>releaseNativeStart());
 const pollBase=await program.evaluate(()=>statusPolls);
 await program.waitForFunction(()=>audioProbe.received>2,null,{timeout:3500});
 await program.waitForFunction(base=>statusPolls>=base+4,pollBase);assert.equal(await program.evaluate(()=>recordingProbe.finish),1,'healthy Twitch encoder must survive at least four status updates');assert.match(await program.locator('#studio-output-status').innerText(),/^Twitch encoding ·/);
 assert.equal(await program.evaluate(()=>audioProbe.clears),0,'do not clear a native session that has not started');
 await program.evaluate(()=>useTestRoute(.5,2));
 await program.waitForFunction(()=>audioProbe.clears===1);
 await editor.waitForFunction(async()=>{
  const {debugReport}=await import('/diagnostics.mjs'),m=debugReport().current.media;
  return m?.streamEncoding===true&&m.recording===false&&m.sourceFrames===12&&m.encoderFrames===25&&m.audioOutputFrames===16000&&m.audioMissing===3200&&m.rendererAudioDrops===0;
 },null,{timeout:3500});

 await program.evaluate(async()=>{
  const ctx=new AudioContext({sampleRate:48000}),clock=ctx.createOscillator(),mi=ctx.createGain(),ga=ctx.createGain();
  // Two distinct tracks with coherent peaks deliberately stress final headroom.
  const sources=[ctx.createMediaStreamDestination(),ctx.createMediaStreamDestination()];
  clock.frequency.value=720;mi.gain.value=.82;ga.gain.value=.82;
  clock.connect(mi).connect(sources[0]);clock.connect(ga).connect(sources[1]);clock.start();await ctx.resume();
  const tracks=sources.map(s=>s.stream.getAudioTracks()[0]);
  window.auditSend=(a,b)=>window.kdReceiveLocalMedia(location.hash.split('=')[1],{nativeAudio:[{track:tracks[0],gain:a,role:'mic'},{track:tracks[1],gain:b,role:'game'}]});
  window.resetAudit=()=>{audioProbe.peak=0;audioProbe.clipped=0;audioProbe.frames=0};
  auditSend(1,0);
 });
 await program.waitForFunction(()=>audioProbe.clears===2);
 await program.evaluate(()=>resetAudit());
 await program.waitForFunction(()=>audioProbe.frames>=48000);
 const solo=await program.evaluate(()=>({samples:audioProbe.frames,clipped:audioProbe.clipped,peak:audioProbe.peak}));
 assert.equal(solo.clipped,0);
 await program.evaluate(()=>{resetAudit();auditSend(1,1)});
 await program.waitForFunction(()=>audioProbe.frames>=48000);
 assert.equal(await program.evaluate(()=>audioProbe.clears),2,'Unmuting and changing only gains must not reset the mix');
 const mixed=await program.evaluate(()=>({samples:audioProbe.frames,clipped:audioProbe.clipped,peak:audioProbe.peak}));
 assert.equal(mixed.clipped,0,'Two hot tracks must not hard-clip at conversion');
 assert.ok(mixed.peak<=26029&&mixed.peak>=24800,'Stereo peak protection should target -2 dBFS, rather than mute the mix');
 await program.evaluate(()=>{resetAudit();auditSend(.9,.5)});
 await program.waitForFunction(()=>audioProbe.frames>=24000);
 assert.equal(await program.evaluate(()=>audioProbe.clears),2,'A nonzero fader move must not clear PCM');
 await program.evaluate(()=>auditSend(0,.5));
 await program.waitForFunction(()=>audioProbe.clears===3);
 await program.evaluate(()=>resetAudit());
 await program.waitForFunction(()=>audioProbe.frames>=48000);
 const remaining=await program.evaluate(()=>({peak:audioProbe.peak,clipped:audioProbe.clipped}));
 assert.ok(remaining.peak>=12800&&remaining.peak<=14000,'Hard mute must purge old mix but leave the other input audible at its own gain');
 assert.equal(remaining.clipped,0);
 await editor.waitForFunction(async()=>{
  const {debugReport}=await import('/diagnostics.mjs'),m=debugReport().current.media;
  return m?.mixGamePeakPercent>0&&m.mixMicPeakPercent===0&&m.mixLimitedFrames>0;
 },null,{timeout:3500});
 console.log('MIXER',JSON.stringify({solo,mixed,remaining,liveFaderClears:0,hardMuteClears:1}));

 await program.evaluate(()=>{window.fixtureNativeFailed=true});
 await program.waitForFunction(()=>recordingProbe.finish===2);
 await program.waitForFunction(()=>document.querySelector('#studio-output-status')?.textContent==='Output stopped: Native encoder fixture failure');
 assert.equal(await program.evaluate(()=>recordingProbe.finish),2,'real native failure must stop exactly once');
 console.log('PASS verified native health failure stops exactly once and retains the original error.');

 console.log('PASS the synthetic Program audio remains audible if the route changes during Twitch startup and clears once during an active session.');
 console.log('PASS a silent local recording starts and saves from visible controls without consent prompts; silent Twitch remains gated.');

}finally{await browser?.close();server.kill();await rm(dir,{recursive:true,force:true})}
