// Exercises the actual editor + Program UI in Chromium with a synthetic Electron
// bridge. This does not qualify the installed Windows encoder or capture hardware.
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import assert from 'node:assert/strict';
const dir=await mkdtemp(join(tmpdir(),'kd-record-ui-')),url='http://127.0.0.1:4378';
const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,PORT:'4378',KAPPADEX_DATA_DIR:dir},stdio:'ignore'});
let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch(url+'/api/state')).ok)break}catch{}await new Promise(r=>setTimeout(r,60))}
 browser=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required']});
 const context=await browser.newContext({bypassCSP:true,viewport:{width:1280,height:850}});
 await context.addInitScript(()=>{
  window.recordingProbe={start:[],finish:0};window.statusPolls=0;window.fixtureStatusReject=0;window.fixtureLease=null;window.audioProbe={active:false,received:0,clears:0,hold:false,offsets:[]};
  Object.defineProperty(window,'kdStudio',{value:{
   readiness:async()=>({ready:true}),
   start:async options=>{window.recordingProbe.start.push(options.mode);audioProbe.offsets=[];if(audioProbe.hold)await new Promise(r=>window.releaseNativeStart=r);audioProbe.active=true;window.fixtureLease='test-session-'+recordingProbe.start.length;return{sessionId:window.fixtureLease,preset:{width:1280,height:720}};},
   finish:async sessionId=>{if(sessionId!==window.fixtureLease)return null;window.recordingProbe.finish++;audioProbe.active=false;return{mode:'record',bytes:1048576,path:'synthetic.mkv'};},
   status:async sessionId=>{if(sessionId!==window.fixtureLease)return null;window.statusPolls++;if(window.fixtureStatusReject>0){window.fixtureStatusReject--;throw Error('Synthetic status IPC timeout')}return {preset:{width:1280,height:720},frames:12,encodedFrames:25,audioAgeMs:10,audioFrames:16000,audioMissing:3200}},
   audio:async (buffer,offset,sessionId)=>{if(sessionId!==window.fixtureLease||!audioProbe.active)return false;audioProbe.offsets.push({offset,frames:buffer.byteLength/4});if(new Int16Array(buffer).some(x=>Math.abs(x)>100))audioProbe.received++;return true},clearAudio:async sessionId=>{if(sessionId!==window.fixtureLease)return false;audioProbe.clears++;return audioProbe.active}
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
 // A transient monitor/presentation exception must not release the open Program.
 await program.evaluate(()=>{const original=window.kdReceiveInputPreflight;window.kdReceiveInputPreflight=(...args)=>{window.kdReceiveInputPreflight=original;window.preflightFaultInjected=true;throw Error('Synthetic presentation failure')}});
 await program.waitForFunction(()=>window.preflightFaultInjected===true);
 await editor.waitForFunction(()=>document.querySelector('#studio-record-status')?.textContent.startsWith('Recording in progress'));
 assert.equal(await program.evaluate(()=>recordingProbe.finish),0,'a presentation exception must not stop recording');
 await editor.locator('#studio-stop-main').waitFor({state:'visible',timeout:3500});
 // A rejected read-only status IPC is not an encoder failure or stop command.
 const priorPoll=await program.evaluate(()=>{window.fixtureStatusReject=1;return window.statusPolls});
 await program.waitForFunction(n=>window.statusPolls>=n+2,priorPoll);
 assert.equal(await program.evaluate(()=>recordingProbe.finish),0,'status read error must not stop recording');
 await editor.locator('#studio-stop-main').waitFor({state:'visible',timeout:3500});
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
 const offsets=await program.evaluate(()=>audioProbe.offsets);
 assert.ok(offsets.length>=3&&offsets.every(x=>Number.isSafeInteger(x.offset)&&x.offset>=0&&x.frames>0),'renderer must stamp the PCM before calling native IPC');
 assert.ok(offsets.slice(1).every((x,i)=>x.offset===offsets[i].offset+offsets[i].frames),'continuous renderer PCM must keep exact, contiguous sample positions');
 await program.waitForFunction(base=>statusPolls>=base+4,pollBase);assert.equal(await program.evaluate(()=>recordingProbe.finish),1,'healthy Twitch encoder must survive at least four status updates');assert.match(await program.locator('#studio-output-status').innerText(),/^Twitch encoding ·/);
 assert.equal(await program.evaluate(()=>audioProbe.clears),0,'do not clear a native session that has not started');
 await program.evaluate(()=>useTestRoute(.5,2));
 await program.waitForFunction(()=>audioProbe.clears===1);
 await editor.waitForFunction(async()=>{
  const {debugReport}=await import('/diagnostics.mjs'),m=debugReport().current.media;
  return m?.streamEncoding===true&&m.recording===false&&m.sourceFrames===12&&m.encoderFrames===25&&m.audioOutputFrames===16000&&m.audioMissing===3200&&m.rendererAudioDrops===0;
 },null,{timeout:3500});
 await program.evaluate(()=>window.kdStopStudioOutput());
 console.log('PASS transient native status IPC rejection retries without stopping the recording.');
 console.log('PASS transient Program monitor failure does not disconnect the running recording or orphan its Stop control.');
 console.log('PASS the synthetic Program audio remains audible if the route changes during Twitch startup and clears once during an active session.');
 console.log('PASS a silent local recording starts and saves from visible controls without consent prompts; silent Twitch remains gated.');

}finally{await browser?.close();server.kill();await rm(dir,{recursive:true,force:true})}
