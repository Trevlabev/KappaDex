import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {fixture} from './rejuv-collision-fixture.mjs';
const dir=await mkdtemp(join(tmpdir(),'kd-program-browser-')),url='http://127.0.0.1:4288';
const child=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,PORT:'4288',KAPPADEX_DATA_DIR:dir},stdio:['ignore','ignore','inherit','ipc']});
let browser;
async function wait(page,predicate,arg){
 for(let i=0;i<170;i++){if(await page.evaluate(predicate,arg))return;await new Promise(r=>setTimeout(r,60))}
 throw Error('Not observed on '+page.url()+': '+String(predicate));
}
try{
 for(let i=0;i<60;i++){try{if((await fetch(url+'/api/state')).ok)break}catch{}await new Promise(r=>setTimeout(r,50))}
 browser=await chromium.launch({headless:true,...(process.env.KD_CHROMIUM?{executablePath:process.env.KD_CHROMIUM}:{})});
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),overlay=await browser.newPage(),errors=[];
 page.setDefaultTimeout(9000);overlay.setDefaultTimeout(9000);
 const phases=step=>console.log(step);
 for(const p of [page,overlay])p.on('pageerror',e=>errors.push(String(e)));
 page.on('dialog',d=>d.accept());
 await page.addInitScript(()=>{
  window.kdIconRequests=[];
  window.kdNativeLive={sprite:async key=>{
   if(key.presentation!=='party'||key.species!=='FIXTUREMON'||key.form!==0)return {status:'missing'};
   window.kdIconRequests.push(key);
   const c=document.createElement('canvas');c.width=256;c.height=64;
   const ctx=c.getContext('2d');ctx.fillStyle='red';ctx.fillRect(5,10,55,52);ctx.fillStyle='blue';ctx.fillRect(69,10,55,52);
   const bytes=new Uint8Array(await (await new Promise(resolve=>c.toBlob(resolve,'image/png'))).arrayBuffer());
   return {status:'sprite',bytes,frames:2,crop:{x:0,y:0,width:128,height:64}};
  }};
 });
 const clean=()=>fetch(url+'/api/state').then(r=>r.json());
 const initial=fixture(7),swapped=fixture(7,true,1),afterSave=fixture(7,true,2),newRuntime=fixture(8,true,2),afterCatch=fixture(8,true,3);
 await page.goto(url);await wait(page,()=>document.querySelector('#connection')?.textContent==='Local server connected');
 await page.locator('#workspace-nav [data-workspace=archive]').click();
 await page.locator('#kd-link-archive-open').click();
 await page.evaluate(([one,two,three])=>{
  const stamp=Date.now();window.kdSavedFixture=1;
  window.showOpenFilePicker=async()=>[{getFile:async()=>new File([new Uint8Array([one,two,three][window.kdSavedFixture-1])],'synthetic.rxdata',{lastModified:stamp+window.kdSavedFixture})}];
 },[[...initial],[...afterSave],[...afterCatch]]);
 await page.locator('#kd-link-watch').click();
 await page.locator('#kd-link-apply-watch').click();
 await wait(page,()=>document.querySelector('#kd-link-status')?.textContent.startsWith('Roster imported'));
 await page.locator('#publish').click();await wait(page,()=>document.documentElement.dataset.publishedRevision==='1');
 const sent=await clean(),incoming=sent.state.pc[0].instanceId;
 await overlay.goto(url+'/overlay');await wait(overlay,()=>document.documentElement.dataset.revision==='1');
 await page.evaluate(([a,b,c,d])=>{
  const stamp=Date.now();window.kdFixtureFrame=1;
  window.showDirectoryPicker=async()=>({name:'KappaLink',getFileHandle:async()=>({getFile:async()=>{
   const seq=window.kdFixtureFrame,bytes=new Uint8Array(seq===1?a:seq<=4?b:seq===5?c:d);
   return new File(['KDL1 rejuv14 roster,map,badges '+stamp+'-1 '+seq+' '+Date.now()+' '+bytes.length+'\n',bytes],'live.kdl');
  }})});
 },[[...initial],[...swapped],[...afterSave],[...newRuntime]]);
 const runtime=page.locator('#kd-link-runtime');
 await runtime.locator(':scope > summary').click();
 if(!(await runtime.locator('details').first().evaluate(e=>e.open)))await runtime.locator('details summary').first().click();
 await runtime.getByRole('button',{name:'Connect live folder',exact:true}).click();
 await runtime.getByText(/Tracked fields match save/).waitFor();
 await page.locator('#workspace-nav [data-workspace=live]').click();
 await page.evaluate(()=>{window.kdFixtureFrame=2});
 await wait(page,id=>document.querySelector('#quick-party .quick-mon')?.dataset.member===id,incoming);
 assert.equal(await page.locator('#quick-party .quick-art').first().evaluate(e=>e.getBoundingClientRect().width)>=64,true);
 await wait(page,()=>{const img=document.querySelector('#quick-party .quick-art img');return img?.dataset.artReady==='true'&&img.src.startsWith('data:image/png;base64,')&&atob(img.src.split(',')[1]).includes('acTL')});
 assert.ok(await page.evaluate(()=>window.kdIconRequests.length>0));
 const icon=page.locator('#quick-party .quick-art img').first();
 const hashes=new Set();
 for(let i=0;i<5;i++){hashes.add((await icon.screenshot()).toString('base64'));if(hashes.size>1)break;await new Promise(r=>setTimeout(r,180))}
 assert.ok(hashes.size>1,'Native icon frames did not change in the actual Play card');

 phases('Play cards animate');
 // Drop the one-shot catch message only in the opened Program window.
 // The independent overlay retains normal EventSource delivery.
 await page.context().addInitScript(()=>{
  if(!location.hash.startsWith('#local-media='))return;
  const subscribe=EventSource.prototype.addEventListener;
  EventSource.prototype.addEventListener=function(name,...args){if(name!=='live-catch')return subscribe.call(this,name,...args)};
 });
 const [program]=await Promise.all([page.waitForEvent('popup'),page.locator('#local-output-open').click()]);
 program.setDefaultTimeout(9000);
 program.on('pageerror',e=>errors.push(String(e)));
 await program.setViewportSize({width:514,height:422});
 await program.waitForURL(/\/overlay\?.*filled=1.*#local-media=/);
 const firstSprite='#stage [data-party-slot="0"] img';
 for(const p of [program,overlay]){
  assert.equal(await p.locator('#stage [data-party-slot="0"]').getAttribute('data-pokemon-id'),sent.state.party[0].instanceId);
  await p.waitForFunction(selector=>{
   const img=document.querySelector(selector);
   return img?.naturalWidth>0&&img.src.startsWith('data:image/png;base64,')&&atob(img.src.split(',')[1]).includes('acTL');
  },firstSprite,{timeout:7500}).catch(()=>{throw Error('Published lineup has no decoded native sprite in '+(p===program?'the opened Program window':'the independent overlay')+' with auto-publish off')});
 }
 phases('Program and overlay decoded native sprites');
 const programSprite=program.locator(firstSprite),programFrames=new Set();
 // Clip the actual Program pixels instead of screenshotting a moving locator,
 // which would require the projected sprite's layout animation to stop.
 for(let i=0;i<7;i++){
  const b=await programSprite.boundingBox();
  assert.ok(b?.width>12&&b.height>12,'Program sprite is not visible');
  const frame=await program.screenshot({clip:{x:Math.floor(b.x+2),y:Math.floor(b.y+2),width:Math.floor(b.width-4),height:Math.floor(b.height-4)}});
  const color=await program.evaluate(async encoded=>{
   const img=new Image();img.src='data:image/png;base64,'+encoded;await img.decode();
   const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
   const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
   const data=ctx.getImageData(0,0,c.width,c.height).data;
   let red=0,blue=0;
   for(let j=0;j<data.length;j+=4){
    if(data[j]>170&&data[j+1]<75&&data[j+2]<75)red++;
    if(data[j+2]>170&&data[j+1]<75&&data[j]<75)blue++;
   }
   return red>40&&red>blue*3?'red':blue>40&&blue>red*3?'blue':'';
  },frame.toString('base64'));
  if(color)programFrames.add(color);
  if(programFrames.size===2)break;
  await new Promise(r=>setTimeout(r,130));
 }
 assert.deepEqual([...programFrames].sort(),['blue','red'],'Both native icon frames must reach actual Program pixels');
 assert.equal(sent.state.party[0].image,'','Derived preview must not be stored in the published Adventure');
 assert.equal(await overlay.locator('#stage [data-party-slot="0"]').getAttribute('data-pokemon-id'),sent.state.party[0].instanceId);
 await page.evaluate(()=>{window.kdFixtureFrame=3});
 await wait(page,id=>document.querySelector('#quick-party .quick-mon')?.dataset.member===id,incoming);
 await page.locator('#kd-live-mode').evaluate(el=>{el.checked=true;el.dispatchEvent(new Event('change',{bubbles:true}))});
 for(const p of [overlay,program])await wait(p,id=>document.querySelector('#stage [data-party-slot="0"]')?.dataset.pokemonId===id,incoming,{timeout:9000});
 phases('Authorized Program roster observed');
 assert.deepEqual(await clean(),sent);
 assert.equal(await overlay.locator('html').getAttribute('data-revision'),'1');
 // Advance the disk save, but keep the last runtime sequence temporarily.
 // Start with a fresh heartbeat to isolate this test from the stale timer.
 await page.evaluate(()=>{window.kdFixtureFrame=4});
 await new Promise(r=>setTimeout(r,600));
 await page.evaluate(()=>{window.kdSavedFixture=2;document.querySelector('#kd-link-check-now').click()});
 await wait(page,id=>JSON.parse(localStorage.getItem('kappadex-draft-v1')).draft.party[0].instanceId===id,incoming);
 await new Promise(r=>setTimeout(r,600));
 assert.equal(await overlay.locator('#stage [data-party-slot="0"]').getAttribute('data-pokemon-id'),incoming);
 assert.deepEqual(await clean(),sent);
 await page.locator('#kd-live-mode').evaluate(el=>{el.checked=false;el.dispatchEvent(new Event('change',{bubbles:true}))});
 await wait(overlay,id=>document.querySelector('#stage [data-party-slot="0"]')?.dataset.pokemonId===id,sent.state.party[0].instanceId);
 await wait(program,id=>document.querySelector('#stage [data-party-slot=\"0\"]')?.dataset.pokemonId===id,sent.state.party[0].instanceId);
 phases('Published roster restored');
 await program.locator(firstSprite).waitFor();
 // Verify a fresh baseline after a save, then observe a new catch sent to PC.
 await page.evaluate(()=>{window.kdFixtureFrame=5});
 await new Promise(r=>setTimeout(r,800));
 assert.equal(await program.locator('.kd-catch').count(),0,'Party movement, opt-out and save alone must not announce catches');
 await page.locator('#kd-live-mode').evaluate(el=>{el.checked=true;el.dispatchEvent(new Event('change',{bubbles:true}))});
 await page.locator('#kd-monitor-game').click();
 await page.evaluate(()=>{window.kdFixtureFrame=6});
 await page.locator('#preview > .kd-catch[data-kind=caught]').waitFor({timeout:6500});
 for(const p of [program,overlay])await p.locator('.kd-catch[data-kind=caught]').waitFor({timeout:6500});
 assert.deepEqual(await program.evaluate(()=>[window.kdProgramHealth().catchReceived,window.kdProgramHealth().catchRendered]),[1,1]);
 const catchId=await program.locator('.kd-catch').getAttribute('data-event-id');
 assert.ok(catchId);
 assert.equal(await overlay.locator('.kd-catch').getAttribute('data-event-id'),catchId);
 assert.equal(await page.locator('#preview > .kd-catch').getAttribute('data-event-id'),catchId);
 // Verify paint, not just insertion: the Program pixels change when we hide only the catch.
 for(const [p,where] of [[page,'#preview'],[program,'#output']]){
  const popup=p.locator(where+' > .kd-catch');
  assert.equal(await popup.evaluate(e=>getComputedStyle(e).visibility),'visible');
  await popup.evaluate(e=>e.getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=3300}));
  const box=await popup.boundingBox(),clip={x:Math.ceil(box.x),y:Math.ceil(box.y),width:Math.floor(box.width)-2,height:Math.floor(box.height)-2};
  const withPopup=await p.screenshot({clip});
  await popup.evaluate(e=>e.style.visibility='hidden');
  const withoutPopup=await p.screenshot({clip});
  await popup.evaluate(e=>e.style.visibility='');
  assert.notDeepEqual(withPopup,withoutPopup,'Capture popup must paint into '+where+' pixels');
 }
 assert.deepEqual(await clean(),sent,'A live catch must not change persisted roster or graphics');
 const fresh=await browser.newPage();await fresh.goto(url+'/overlay');
 await wait(fresh,()=>document.documentElement.dataset.revision==='1');
 assert.equal(await fresh.locator('.kd-catch').count(),0,'Opening a viewer must not replay a prior catch');await fresh.close();
 await page.evaluate(()=>{window.kdSavedFixture=3;document.querySelector('#kd-link-check-now').click()});
 await wait(page,id=>JSON.parse(localStorage.getItem('kappadex-draft-v1')).draft.pc.some(p=>p.instanceId===id),catchId);
 await program.locator('.kd-catch').waitFor({state:'detached',timeout:7500});
 assert.deepEqual(await clean(),sent,'Saving an already announced catch must not publish it again or publish unrelated data');
 phases('Unsaved catch visibly paints in Play Game Input and 514×422 Program, reaches independent overlay, does not replay on open, and imports once on save');
 await program.close();
 assert.deepEqual(errors,[]);
 console.log('PASS actual Program popup and independent overlay render the published linked icons without auto-publish; Program animates, follows authorized live movement, restores published icons on opt-out, and does not modify the Adventure');
}finally{
 await browser?.close();
 if(child.exitCode===null){const exited=new Promise(ok=>child.once('exit',ok));child.send('shutdown');await exited}
 await rm(dir,{force:true,recursive:true});
}
