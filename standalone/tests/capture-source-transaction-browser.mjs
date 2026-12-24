import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
const dir=await mkdtemp(join(tmpdir(),'kd-share-transaction-')),origin='http://127.0.0.1:4395';
const child=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,PORT:'4395',KAPPADEX_DATA_DIR:dir},stdio:['ignore','ignore','inherit','ipc']});
let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch(origin+'/api/state')).ok)break}catch{}await new Promise(r=>setTimeout(r,40))}
 browser=await chromium.launch({headless:true,args:['--no-sandbox']});const context=await browser.newContext({viewport:{width:1440,height:1000}});
 await context.addInitScript(()=>{
  if(location.pathname!=='/')return;
  window.fixtureCaptures=[];window.fixtureInvalidCapture=false;
  Object.defineProperty(navigator.mediaDevices,'getDisplayMedia',{configurable:true,value:async()=>{
   const canvas=document.createElement('canvas');canvas.width=320;canvas.height=180;const x=canvas.getContext('2d');x.fillStyle='#345e77';x.fillRect(0,0,320,180);
   const picture=canvas.captureStream(15),video=picture.getVideoTracks()[0];
   if(window.fixtureInvalidCapture){video.stop();window.fixtureCaptures.push({video});return new MediaStream([video]);}
   window.fixtureCaptures.push({video});return picture;
  }})
 });
 const p=await context.newPage();p.setDefaultTimeout(10000);await p.goto(origin);await p.locator('#connection').filter({hasText:'Local server connected'}).waitFor();
 await p.locator('#kd-live-tools [data-live-tool=all]').click();
 const share=async()=>{if(!await p.locator('#game-capture').isVisible())await p.locator('#kd-input-menu-toggle').click();await p.locator('#game-capture').click()};
 await share();await p.waitForFunction(()=>window.fixtureCaptures.length===1&&document.querySelector('#stage .local-game-video')?.srcObject);
 p.on('dialog',d=>d.accept());const opening=p.waitForEvent('popup');await p.locator('#local-output-open').click();const o=await opening;
 await o.locator('[data-output-media=game]').waitFor({state:'attached'});
 const priorId=await p.evaluate(()=>window.fixtureCaptures[0].video.id);
 await p.evaluate(()=>{window.fixtureInvalidCapture=true});await share();
 await p.waitForFunction(()=>window.fixtureCaptures.length===2&&!document.querySelector('#game-capture').disabled);
 assert.equal(await p.evaluate(()=>window.fixtureCaptures[0].video.readyState),'live','invalid replacement must not release the accepted capture');
 await o.waitForFunction(id=>document.querySelector('[data-output-media=game]')?.srcObject?.getVideoTracks()[0]?.id===id,priorId);
 await p.evaluate(()=>{window.fixtureInvalidCapture=false});await share();
 await p.waitForFunction(()=>window.fixtureCaptures.length===3&&!document.querySelector('#game-capture').disabled);
 const nextId=await p.evaluate(()=>window.fixtureCaptures[2].video.id);assert.notEqual(nextId,priorId);
 assert.equal(await p.evaluate(()=>window.fixtureCaptures[0].video.readyState),'ended');
 await o.waitForFunction(id=>document.querySelector('[data-output-media=game]')?.srcObject?.getVideoTracks()[0]?.id===id,nextId);
 console.log('PASS accepted game capture survives rejected replacement; successful replacement changes Program exactly once and releases old track.');
}finally{await browser?.close();if(child.exitCode===null){const done=new Promise(r=>child.once('exit',r));child.send('shutdown');await done}await rm(dir,{recursive:true,force:true})}
