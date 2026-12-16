import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';import {tmpdir} from 'node:os';import assert from 'node:assert/strict';
const dir=await mkdtemp(join(tmpdir(),'kd-adventure-test-')),url='http://127.0.0.1:4377';
const node=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,PORT:'4377',KAPPADEX_DATA_DIR:dir},stdio:'ignore'});
let browser;
try{
 for(let i=0;i<120;i++){try{if((await fetch(url+'/api/state')).ok)break}catch{}await new Promise(r=>setTimeout(r,50))}
 browser=await chromium.launch({headless:true});
 const setup=async()=>{
  const p=await browser.newPage({viewport:{width:1400,height:900}});p.setDefaultTimeout(6000);
  await p.addInitScript(()=>{window.prompt=()=>{throw Error('prompt() is not supported.')};});
  await p.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
  await p.goto(url);await p.waitForFunction(()=>document.querySelector('#connection')?.textContent==='Local server connected');
  return p;
 };
 const page=await setup(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const pub=()=>fetch(url+'/api/state?broadcast=1').then(r=>r.json());
 const published=await pub();
 const current=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('kappadex-draft-v1')));
 await page.locator('#kd-new-adventure').click();await page.locator('#kd-new-adventure-dialog').waitFor();
 await page.keyboard.press('Escape');assert.equal(await page.locator('#kd-new-adventure-dialog').isVisible(),false);
 assert.equal((await fetch(url+'/api/profiles').then(r=>r.json())).entries.filter(x=>x.kind==='named').length,0);
 // Populate an independent private project; nothing in the published state is changed.
 const seeded=await page.evaluate(async()=>{const server=await(await fetch('/api/state')).json();const old=JSON.parse(localStorage.getItem('kappadex-draft-v1')||'null');const model=await import('/model.mjs');const draft=model.cleanState({...(old?.draft||server.state),title:'Ivern-shaped test',shiny:3,catchEvent:{id:'8eb407ff-7659-4fae-885c-c637f20bf928',name:'Synthetic capture',at:100,kind:'caught'},journal:[{text:'Preserve test journal',at:''}],party:[{name:'Pikachu',nickname:'Test only',level:'9',instanceId:'test001'}]});return {draft,dirty:true,baseRevision:server.revision,baseFingerprint:model.projectFingerprint(model.cleanState(server.state)),pendingCatchIds:[]};});
 await page.addInitScript(rec=>{if(!sessionStorage.getItem('seededTest')){sessionStorage.setItem('seededTest','1');localStorage.setItem('kappadex-draft-v1',JSON.stringify(rec));}},seeded);
 await page.reload();await page.waitForFunction(()=>document.querySelector('#connection')?.textContent==='Local server connected');
 const before=(await current()).draft;assert.equal(before.party[0].instanceId,'test001');assert.equal(before.shiny,3);assert.equal(before.catchEvent.name,'Synthetic capture');
 let failNext=true;await page.route(url+'/api/profiles',r=>r.request().method()==='POST'&&failNext?r.fulfill({status:503,json:{error:'Test backup is unavailable'}}):r.fallback());
 const open=()=>page.locator('#kd-new-adventure').click();const start=()=>page.locator('#kd-new-adventure-submit').click();
 await open();await page.locator('#kd-new-adventure-name').fill('New fixture');await start();await page.waitForFunction(()=>document.querySelector('#kd-new-adventure-message').textContent==='Test backup is unavailable');
 assert.deepEqual((await current()).draft,before);assert.deepEqual(await pub(),published);
 failNext=false;await start();await page.waitForFunction(()=>document.querySelector('#toast').textContent.startsWith('New adventure ready')).catch(async e=>{console.error(await page.locator('#kd-new-adventure-message').textContent());throw e});
 const after=(await current()).draft;assert.equal(after.title,'New fixture');assert.equal(after.party[0].name,'');assert.equal(after.journal.length,0);assert.equal(after.shiny,0);assert.equal(after.catchEvent,null);assert.deepEqual(after.layouts,before.layouts);assert.deepEqual(await pub(),published);
 const items=(await fetch(url+'/api/profiles').then(r=>r.json())).entries.filter(x=>x.kind==='named');assert.equal(items.length,1);
 const saved=await fetch(url+'/api/profiles?id='+items[0].id).then(r=>r.json());assert.deepEqual(saved.state,before);
 await page.reload();await page.waitForFunction(()=>document.querySelector('#connection')?.textContent==='Local server connected');assert.equal((await current()).draft.title,'New fixture');assert.deepEqual(errors,[]);
 await page.locator('#quick-projects').click();
 await page.locator('#profile-list').selectOption(items[0].id);
 await page.locator('#profile-rename').click();
 const prompt=page.getByRole('dialog',{name:'Rename saved profile'});
 await prompt.getByRole('textbox').fill('Verified backup name');
 await prompt.getByRole('button',{name:'Continue'}).click();
 await page.waitForFunction(()=>document.querySelector('#profile-list')?.textContent.includes('Verified backup name'));
 assert.deepEqual((await fetch(url+'/api/profiles?id='+items[0].id).then(r=>r.json())).state,before);
 assert.deepEqual(await pub(),published);
 console.log('PASS named profile rename uses in-app input without changing backed-up data.');
 console.log('PASS patched Windows-style prompt rejection, cancel, backup failure, exact roster and journal backup, new draft persistence, retained design, reload and no publication.');
}finally{await browser?.close();node.kill();await rm(dir,{recursive:true,force:true});}
