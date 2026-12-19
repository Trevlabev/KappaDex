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
 const initial=fixture(7),swapped=fixture(7,true,1),afterSave=fixture(7,true,2);
 await page.goto(url);await wait(page,()=>document.querySelector('#connection')?.textContent==='Local server connected');
 await page.locator('#workspace-nav [data-workspace=archive]').click();
 await page.locator('#kd-link-archive-open').click();
 await page.evaluate(([one,two])=>{
  const stamp=Date.now();window.kdSavedFixture=1;
  window.showOpenFilePicker=async()=>[{getFile:async()=>new File([new Uint8Array(window.kdSavedFixture===1?one:two)],'synthetic.rxdata',{lastModified:stamp+window.kdSavedFixture})}];
 },[[...initial],[...afterSave]]);
 await page.locator('#kd-link-watch').click();
 await page.locator('#kd-link-apply-watch').click();
 await wait(page,()=>document.querySelector('#kd-link-status')?.textContent.startsWith('Roster imported'));
 await page.locator('#publish').click();await wait(page,()=>document.documentElement.dataset.publishedRevision==='1');
 const sent=await clean(),incoming=sent.state.pc[0].instanceId;
 await overlay.goto(url+'/overlay');await wait(overlay,()=>document.documentElement.dataset.revision==='1');
 await page.evaluate(([a,b])=>{
  const stamp=Date.now();window.kdFixtureFrame=1;
  window.showDirectoryPicker=async()=>({name:'KappaLink',getFileHandle:async()=>({getFile:async()=>{
   const seq=window.kdFixtureFrame,bytes=new Uint8Array(seq===1?a:b);
   return new File(['KDL1 rejuv14 roster,map,badges '+stamp+'-1 '+seq+' '+Date.now()+' '+bytes.length+'\n',bytes],'live.kdl');
  }})});
 },[[...initial],[...swapped]]);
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
 const [program]=await Promise.all([page.waitForEvent('popup'),page.locator('#local-output-open').click()]);
 program.setDefaultTimeout(9000);
 program.on('pageerror',e=>errors.push(String(e)));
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
 await program.close();
 assert.deepEqual(errors,[]);
 console.log('PASS actual Program popup and independent overlay render the published linked icons without auto-publish; Program animates, follows authorized live movement, restores published icons on opt-out, and does not modify the Adventure');
}finally{
 await browser?.close();
 if(child.exitCode===null){const exited=new Promise(ok=>child.once('exit',ok));child.send('shutdown');await exited}
 await rm(dir,{force:true,recursive:true});
}
