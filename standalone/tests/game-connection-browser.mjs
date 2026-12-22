// Focused browser lifecycle against the real desktop managers. The binding
// substitutes the two native picker results, never Windows, a real game or Twitch.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {EventEmitter} from 'node:events';
import {mkdtemp,mkdir,writeFile,readFile,rm,rename} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {fixture} from './rejuv-collision-fixture.mjs';
import nativeObservation from '../../desktop/link-native-observation.cjs';
import liveSetup from '../../desktop/link-live-setup.cjs';
const base=await mkdtemp(join(tmpdir(),'kd-game-connection-'));
const port='4282',url='http://127.0.0.1:'+port,game=join(base,'Rejuvenation'),profile=join(base,'profile'),save=join(base,'Game.rxdata'),frame=join(game,'KappaLink','live.kdl');
const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,PORT:port,KAPPADEX_DATA_DIR:join(base,'data')},stdio:['ignore','ignore','inherit','ipc']});
let browser;
try{
 await mkdir(join(game,'patch'),{recursive:true});await mkdir(join(game,'Data'));await mkdir(profile);
 await writeFile(join(game,'Game.ini'),'Title=Pokémon Rejuvenation');
 await writeFile(join(game,'Modding.txt'),'Use patch/Mods');
 await writeFile(join(game,'Rejuvenation.exe'),'MZ synthetic');
 const original=fixture(7);await writeFile(save,original);
 const adapter=fileURLToPath(new URL('../../adapters/rejuvenation/KappaLink.rb',import.meta.url));
 const editor=Object.assign(new EventEmitter(),{mainFrame:{url:url+'/',routingId:1,processId:1},isDestroyed:()=>false});
 const caller={sender:editor,senderFrame:editor.mainFrame};
 let choose=save,remembered=null,live,source,selection=0;
 function restart(){
  source?.dispose();
  source=nativeObservation.createNativeObservationBridge({origin:url,getEditor:()=>editor,chooseFile:async()=>{selection++;return choose},
   rememberSource:async(identity,file)=>{remembered={identity,file}},recallSource:async identity=>remembered?.identity===identity?remembered.file:null,
   forgetSource:async()=>{remembered=null}});
  live=liveSetup.createLiveSetup({profile,adapter});
 }
 restart();
 for(let i=0;i<80;i++){try{if((await fetch(url+'/api/state')).ok)break}catch{}await new Promise(r=>setTimeout(r,80))}
 browser=await chromium.launch({headless:true,...(process.env.KD_CHROMIUM?{executablePath:process.env.KD_CHROMIUM}:{} )});
 const ctx=await browser.newContext({viewport:{width:1440,height:1000}});
 const p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 await ctx.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
 await p.exposeFunction('fixtureSaveCall',(method,...args)=>source[method](caller,...args));
 await p.exposeFunction('fixtureLiveCall',async(method,...args)=>{
  if(method==='install')return live.install(game,{version:args[0],consent:true});
  const r=await live[method](...args);
  return r?.bytes?{status:r.status,bytes:Buffer.from(r.bytes).toString('base64')}:r;
 });
 await p.addInitScript(()=>{
  window.kdNativeLink=Object.fromEntries(['select','resume','remember','forget','preview','acknowledge','stop'].map(m=>[m,(...a)=>window.fixtureSaveCall(m,...a)]));
  window.kdNativeLive=Object.fromEntries(['install','resume','read','sprite','lineage','forget'].map(m=>[m,async(...a)=>{
   const r=await window.fixtureLiveCall(m,...a);if(r&&typeof r.bytes==='string')r.bytes=Uint8Array.from(atob(r.bytes),c=>c.charCodeAt(0));return r;
  }]));
  window.kdConfirmCount=0;window.confirm=()=>{window.kdConfirmCount++;return false};
 });
 const ready=()=>p.waitForFunction(()=>document.querySelector('#connection')?.textContent==='Local server connected'&&document.querySelector('#kd-save-readiness')?.textContent==='Draft saved locally');
 const text=(id,value)=>p.waitForFunction(({id,value})=>document.getElementById(id)?.textContent.includes(value),{id,value});
 const stored=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('kappadex-draft-v1')).draft);
 const published=()=>fetch(url+'/api/state').then(r=>r.json());
 const baseline=()=>p.waitForFunction(()=>document.querySelector('#kd-link-auto').checked&&localStorage.getItem('kd-link-save-resume-v1')==='yes');
 const publishBefore=(await published()).state;
 await p.goto(url);await ready();
 await p.locator('#kd-link-play-open').click();
 const select=p.locator('#kd-link-native-watch'),connect=p.locator('#kd-link-live-install');
 assert.equal(await select.innerText(),'Connect Game Save');assert.equal(await connect.innerText(),'Connect KappaLink');
 assert.ok(await select.isVisible()&&await connect.isVisible());
 await select.click();await baseline();assert.ok(remembered?.file===save);
 const first=await stored();assert.equal(first.linkEvidence.history.length,1);
 const backups=await fetch(url+'/api/profiles').then(r=>r.json());
 assert.ok(backups.entries?.some(x=>x.kind==='adventure'&&x.name.startsWith('Before game link:')));
 assert.equal(first.adventureEvents.length,0);assert.deepEqual((await published()).state,publishBefore);
 assert.equal(await p.evaluate(()=>window.kdConfirmCount),0);
 assert.equal(selection,1);
 choose=null;await select.click();await baseline();assert.equal(selection,2);
 assert.deepEqual((await stored()).pc,first.pc);
 await connect.click();await text('kd-link-live-status','Restart Rejuvenation');
 await assert.rejects(readFile(frame),{code:'ENOENT'});
 const snapshot=async(payload,{session,seq,time=Date.now()})=>{
  const meta=Buffer.from('KDL1 rejuv14 roster,map,badges '+session+' '+seq+' '+time+' '+payload.length+'\n');
  await writeFile(frame+'.temp',Buffer.concat([meta,payload]));await rename(frame+'.temp',frame);
 };
 const sid=Date.now()+'-1';
 await snapshot(original,{session:sid,seq:1,time:Date.now()-60000});
 await p.waitForTimeout(700);
 assert.match(await p.locator('#kd-link-live-status').textContent(),/Restart Rejuvenation/);
 await snapshot(original,{session:sid,seq:2});await text('kd-link-live-status','Connected — receiving live updates');
 await rm(frame);
 await text('kd-link-live-status','Reconnecting');
 await snapshot(original,{session:Date.now()+'-2',seq:1});
 await text('kd-link-live-status','Connected — receiving live updates');
 await rm(frame);restart();await p.reload();await ready();await baseline();
 await text('kd-link-live-status','Restart Rejuvenation');
 await p.waitForFunction(()=>document.querySelector('#kd-link-status').textContent.includes('accepted save unchanged'));
 const next=fixture(7,true,2);await writeFile(save+'.tmp',next);await rename(save+'.tmp',save);
 await p.waitForFunction(()=>JSON.parse(localStorage.getItem('kappadex-draft-v1'))?.draft.linkEvidence?.history?.length===2);
 const final=await stored();
 const ids=d=>[...d.party,...d.pc].map(x=>x.instanceId).filter(Boolean).sort();assert.deepEqual(ids(final),ids(first));
 assert.deepEqual(final.layouts,first.layouts);assert.deepEqual(final.theme,first.theme);assert.deepEqual(final.decor,first.decor);
 assert.deepEqual((await published()).state,publishBefore);assert.deepEqual(await readFile(save),next);
 assert.equal(selection,2,'reload must not invoke the native picker');assert.deepEqual(errors,[]);
 console.log('PASS Desktop shared onboarding: two picker actions, no confirmation, private import, cancellation preserves the watcher, stale heartbeat rejected, reconnect after game restart, pairing and watch restored on app reload, identity/design preserved');
}finally{
 await browser?.close();server.kill();await rm(base,{recursive:true,force:true});
}
