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
 const context=await browser.newContext({viewport:{width:1280,height:850}});
 await context.addInitScript(()=>{
  window.recordingProbe={start:[],finish:0};
  Object.defineProperty(window,'kdStudio',{value:{
   readiness:async()=>({ready:true}),
   start:async options=>{window.recordingProbe.start.push(options.mode);return{preset:{width:1280,height:720}};},
   finish:async()=>{window.recordingProbe.finish++;return{mode:'record',bytes:1048576,path:'synthetic.mkv'};},
   status:async()=>({preset:{width:1280,height:720},frames:25,encodedFrames:25,audioAgeMs:10}),
   audio:async()=>true,clearAudio:async()=>true
  }});
 });
 await context.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
 const editor=await context.newPage();editor.setDefaultTimeout(12000);
 await editor.goto(url);await editor.waitForFunction(()=>document.querySelector('#connection')?.textContent==='Local server connected');
 const opening=editor.waitForEvent('popup');await editor.locator('#studio-record-main').click();
 const program=await opening;program.setDefaultTimeout(12000);
 const silent=program.getByRole('button',{name:'Record without detected audio'});
 await silent.waitFor();
 assert.deepEqual(await program.evaluate(()=>recordingProbe),{start:[],finish:0});
 await editor.waitForFunction(()=>document.querySelector('#studio-record-status')?.textContent.includes('No audible mic/game signal'));
 assert.equal(await program.locator('#studio-allow-silent').isChecked(),false);
 await silent.click();
 await program.waitForFunction(()=>recordingProbe.start.length===1);
 assert.deepEqual(await program.evaluate(()=>recordingProbe.start),['record']);
 await editor.locator('#studio-stop-main').click();
 await editor.waitForFunction(()=>document.querySelector('#studio-record-status')?.textContent.startsWith('Saved '));
 assert.deepEqual(await program.evaluate(()=>recordingProbe),{start:['record'],finish:1});
 assert.equal(await program.locator('#studio-allow-silent').isChecked(),false);
 await program.getByRole('button',{name:'Record',exact:true}).click();await silent.waitFor();
 assert.deepEqual(await program.evaluate(()=>recordingProbe),{start:['record'],finish:1});
 console.log('PASS silent preflight is visible, no native start/stop before consent, one local recording can save, and silence consent is not retained.');
}finally{await browser?.close();server.kill();await rm(dir,{recursive:true,force:true})}
