import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import nativeOutput from '../../desktop/native-output.cjs';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,extname,resolve,sep} from 'node:path';
import http from 'node:http';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {fixture} from './rejuv-collision-fixture.mjs';
const livingProof=process.env.KD_LIVING_BUNDLE_PROOF==='1';
const lite=process.argv.includes('--lite'),recordEvidence=process.env.KD_PROGRAM_RECORD_PROOF==='1';
const dir=await mkdtemp(join(tmpdir(),'kd-program-browser-'));
const url='http://127.0.0.1:'+(lite?'4389':'4288')+(lite?'/lite/':'');
const outputUrl=lite?url+'overlay.html':url+'/overlay';
const draftKey=lite?'kappadex-lite:v2:draft':'kappadex-draft-v1';
const child=lite?null:spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,PORT:'4288',KAPPADEX_DATA_DIR:dir},stdio:['ignore','ignore','inherit','ipc']});
const webroot=fileURLToPath(new URL('../../docs/lite/',import.meta.url));
const web=lite?http.createServer(async(req,res)=>{
 const file=resolve(webroot,new URL(req.url,url).pathname.slice('/lite/'.length)||'index.html');
 const types={'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.ttf':'font/ttf','.webm':'video/webm',...(livingProof?{'.webp':'image/webp','.json':'application/json'}:{}),'.bin':'application/octet-stream','.mp4':'video/mp4'};
 try{
  if(!file.startsWith(webroot)||!types[extname(file)])throw Error('Unknown fixture asset');
  const body=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)],'Cache-Control':'no-store'});res.end(body);
 }catch{res.writeHead(404);res.end()}
}):null;
if(web)await new Promise(r=>web.listen(4389,'127.0.0.1',r));
let browser;
async function wait(page,predicate,arg){
 for(let i=0;i<170;i++){if(await page.evaluate(predicate,arg))return;await new Promise(r=>setTimeout(r,60))}
 throw Error('Not observed on '+page.url()+': '+String(predicate));
}
try{
 if(!lite)for(let i=0;i<60;i++){try{if((await fetch(url+'/api/state')).ok)break}catch{}await new Promise(r=>setTimeout(r,50))}
 browser=await chromium.launch({headless:true,...(process.env.KD_CHROMIUM?{executablePath:process.env.KD_CHROMIUM}:{})});
 const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage(),overlay=await context.newPage(),errors=[];
 await context.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort());
 page.setDefaultTimeout(9000);overlay.setDefaultTimeout(9000);
 const phases=step=>console.log((lite?'Lite':'Studio')+' · '+step);
 for(const p of [page,overlay])p.on('pageerror',e=>errors.push(String(e)));
 page.on('dialog',d=>d.accept());
 if(!lite)await page.addInitScript(()=>{
  window.kdIconRequests=[];
  window.kdNativeLive={sprite:async key=>{
   if(key.species!=='FIXTUREMON'||key.form!==0)return {status:'missing'};
   if(key.presentation&&key.presentation!=='party')return {status:'missing'};
   window.kdIconRequests.push(key);
   const c=document.createElement('canvas');c.width=256;c.height=64;
   const ctx=c.getContext('2d');ctx.fillStyle='red';ctx.fillRect(5,10,55,52);ctx.fillStyle='blue';ctx.fillRect(69,10,55,52);
   const bytes=new Uint8Array(await (await new Promise(resolve=>c.toBlob(resolve,'image/png'))).arrayBuffer());
   if(key.presentation==='party')return {status:'sprite',bytes,frames:2,crop:{x:0,y:0,width:128,height:64}};
   const {animateNativeIcon}=await import('/private-sprite-preview.mjs');
   const png=await animateNativeIcon(new Blob([bytes],{type:'image/png'}),{x:0,y:0,width:128,height:64});
   const square=await createImageBitmap(png);const size=square.width;square.close();
   return {status:'sprite',bytes:new Uint8Array(await png.arrayBuffer()),animated:true,crop:{x:0,y:0,width:size,height:size}};
  }};
 });
 const clean=()=>lite?page.evaluate(()=>JSON.parse(localStorage.getItem('kappadex-lite:v2:state'))):fetch(url+'/api/state').then(r=>r.json());
 const initial=fixture(7),swapped=fixture(7,true,1),afterSave=fixture(7,true,2),afterCatch=fixture(9,true,3);
 await page.goto(url);await wait(page,l=>document.querySelector('#connection')?.textContent===(l?'Browser storage ready':'Local server connected'),lite);
 if(lite){
  const art=await page.evaluate(()=>{
   const c=document.createElement('canvas');c.width=128;c.height=64;const ctx=c.getContext('2d');
   ctx.fillStyle='red';ctx.fillRect(5,10,55,52);ctx.fillStyle='blue';ctx.fillRect(69,10,55,52);
   return c.toDataURL('image/png').split(',')[1];
  });
  const path='library/battle/fixturemon/front/normal.png',catalog={schema:1,source:'synthetic fixture',species:[{id:'fixturemon',display_name:'Fixturemon'}],sprites:[{path,species:'fixturemon',kind:'battle-sprite',pose:'front',palette:'normal',form_index:0,frame_count:2,frame_layout:'horizontal'}]};
  await mkdir(join(dir,'library/battle/fixturemon/front'),{recursive:true});
  await writeFile(join(dir,path),Buffer.from(art,'base64'));
  await writeFile(join(dir,'catalog.json'),JSON.stringify(catalog));
  await page.locator('#browser-library-folder').setInputFiles(dir);
  await wait(page,()=>document.querySelector('#quick-library-status')?.textContent==='1 species ready');
 }

 await page.locator('#workspace-nav [data-workspace=archive]').click();
 if(livingProof){await wait(page,()=>{const i=document.querySelector('.kd-living-console img');return i?.complete&&i.naturalWidth>0&&!i.closest('[hidden]')});phases('Bundled Field Unit decoded on first launch with no manual import');}
 await page.locator('#kd-link-archive-open').click();
 await page.evaluate(([one,two,three])=>{
  const stamp=Date.now();window.kdSavedFixture=1;
  window.showOpenFilePicker=async()=>[{getFile:async()=>new File([new Uint8Array([one,two,three][window.kdSavedFixture-1])],'synthetic.rxdata',{lastModified:stamp+window.kdSavedFixture})}];
 },[[...initial],[...afterSave],[...afterCatch]]);
 await page.locator('#kd-link-watch').click();
 await wait(page,()=>document.querySelector('#kd-link-auto')?.checked);
 await page.locator('#publish').click();await wait(page,()=>document.documentElement.dataset.publishedRevision==='1');
 const sent=await clean(),incoming=sent.state.pc[0].instanceId;
 await overlay.goto(outputUrl);await wait(overlay,()=>document.documentElement.dataset.revision==='1');
 await page.evaluate(([a,b,c])=>{
  const stamp=Date.now();window.kdFixtureFrame=1;
  window.showDirectoryPicker=async()=>({name:'KappaLink',getFileHandle:async()=>({getFile:async()=>{
   const seq=window.kdFixtureFrame,bytes=new Uint8Array(seq===1?a:seq<=4?b:seq===5?c:window.kdDirectCatch);
   return new File(['KDL1 rejuv14 roster,map,badges '+stamp+'-1 '+seq+' '+Date.now()+' '+bytes.length+'\n',bytes],'live.kdl');
  }})});
 },[[...initial],[...swapped],[...afterSave]]);
 const runtime=page.locator('#kd-link-runtime');
 await runtime.locator(':scope > summary').click();
 if(!lite&&!(await runtime.locator('details').first().evaluate(e=>e.open)))await runtime.locator('details summary').first().click();
 await page.locator('#kd-link-live-connect').click();
 await wait(page,()=>document.querySelector('#kd-link-live-status')?.textContent.includes('Tracked fields match save'));
 await page.locator('#workspace-nav [data-workspace=live]').click();
 await page.evaluate(()=>{window.kdFixtureFrame=2});
 await wait(page,id=>document.querySelector('#quick-party .quick-mon')?.dataset.member===id,incoming);
 assert.equal(await page.locator('#quick-party .quick-art').first().evaluate(e=>e.getBoundingClientRect().width)>=64,true);
 await wait(page,()=>{const img=document.querySelector('#quick-party .quick-art img');return img?.dataset.artReady==='true'&&img.src.startsWith('data:image/png;base64,')&&atob(img.src.split(',')[1]).includes('acTL')});
 if(!lite)assert.ok(await page.evaluate(()=>window.kdIconRequests.length>0));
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
 await program.waitForURL(lite?/\/lite\/overlay\.html.*#local-media=/:/\/overlay\?.*filled=1.*#local-media=/);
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
 await wait(page,({key,id})=>JSON.parse(localStorage.getItem(key)).draft.party[0].instanceId===id,{key:draftKey,id:incoming});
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
 await page.evaluate(bytes=>{window.kdDirectCatch=bytes;window.kdFixtureFrame=7},[...fixture(9,true,2,Date.now(),2)]);
 await page.locator('#preview > .kd-catch[data-kind=caught]').waitFor({timeout:6500});
 for(const [surface,p] of [['Program',program],['Overlay',overlay]]){
  try{await p.locator('.kd-catch[data-kind=caught]').waitFor({timeout:6500})}
  catch(error){console.error(surface,await p.evaluate(()=>window.kdProgramHealth?.()),await p.evaluate(()=>localStorage.getItem('kappadex-lite:v2:program-delivery')),errors);throw error}
 }
 await wait(program,()=>window.kdProgramHealth().catchRendered===1);
 assert.equal(await program.evaluate(()=>window.kdProgramHealth().catchDropped),0);
 assert.equal(await page.locator('.kd-runtime-notice .kd-catch[data-kind=caught]').count(),0,'A routed direct catch must not open a private popup instead');
 if(livingProof){await wait(program,()=>{const v=document.querySelector('.kd-catch [data-media=playing] video');return v?.videoWidth>0&&!v.paused});phases('Real bundled Relay clip decoded in Program for the same caught event');}
 for(const [p,target] of [[page,'#preview'],[program,'#output'],[overlay,'#output']]){
  await p.waitForFunction(selector=>{
   const popup=document.querySelector(selector+' > .kd-catch[data-kind=caught]');
   const sprite=popup?.querySelector('.kd-catch-identity .kd-catch-pokemon img');
   return sprite?.complete&&sprite.naturalWidth>0&&popup.textContent.includes('FIXTUREMON')&&
     sprite.src.startsWith('data:image/png;base64,')&&atob(sprite.src.split(',')[1]).includes('acTL');
  },target,{timeout:3500}).catch(()=>{throw Error('PC-only realtime catch is missing its decoded animated sprite next to the name in '+target+' ('+p.url()+')')});
 }
 const catchId=await program.locator('.kd-catch').getAttribute('data-event-id');
 assert.ok(catchId);
 assert.equal(await overlay.locator('.kd-catch').getAttribute('data-event-id'),catchId);
 assert.equal(await page.locator('#preview > .kd-catch').getAttribute('data-event-id'),catchId);
 // Verify paint, not just insertion: the Program pixels change when we hide only the catch.
 for(const [p,where] of [[page,'#preview'],[program,'#output']]){
  const popup=p.locator(where+' > .kd-catch');
  assert.equal(await popup.evaluate(e=>getComputedStyle(e).visibility),'visible');
  await popup.evaluate(e=>e.getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=3300}));
  const placement=await popup.evaluate(e=>{
   const art=e.querySelector('.kd-catch-pokemon');
   const name=e.querySelector('.kd-catch-copy');
   const full=art.getBoundingClientRect().width>0&&Number(getComputedStyle(art).opacity)>0&&art.getBoundingClientRect().right<=name.getBoundingClientRect().left;
   const prior=e.dataset.compact;e.dataset.compact='true';
   const compact=getComputedStyle(art).display!=='none'&&art.offsetWidth===26;
   e.dataset.compact=prior;
   return {full,compact};
  });
  assert.deepEqual(placement,{full:true,compact:true},'Catch artwork remains visible alongside its text, including compact Program rails');
  const box=await popup.boundingBox(),clip={x:Math.ceil(box.x),y:Math.ceil(box.y),width:Math.floor(box.width)-2,height:Math.floor(box.height)-2};
  const withPopup=await p.screenshot({clip});
  await popup.evaluate(e=>e.style.visibility='hidden');
  const withoutPopup=await p.screenshot({clip});
  await popup.evaluate(e=>e.style.visibility='');
  assert.notDeepEqual(withPopup,withoutPopup,'Capture popup must paint into '+where+' pixels');
 }
 if(recordEvidence){
  await program.setViewportSize({width:1280,height:720});
  const popup=program.locator('#output > .kd-catch');
  const shown=await program.screenshot({type:'jpeg',quality:90});
  await popup.evaluate(e=>{e.style.visibility='hidden'});
  const hidden=await program.screenshot({type:'jpeg',quality:90});
  await popup.evaluate(e=>{e.style.visibility=''});
  const box=await popup.boundingBox();
  const w=Math.floor(box.width/2)*2,h=Math.floor(box.height/2)*2,x=Math.floor(box.x/2)*2,y=Math.floor(box.y/2)*2;
  const region=['-vf','crop='+[w,h,x,y].join(':')+',scale=48:32:flags=area','-frames:v','1','-pix_fmt','rgb24','-threads','1','-f','rawvideo','pipe:1'];
  const decode=frame=>execFileSync('ffmpeg',['-v','error','-f','mjpeg','-i','pipe:0',...region],{input:frame});
  const distance=(u,v)=>u.reduce((sum,q,i)=>sum+Math.abs(q-v[i]),0)/u.length;
  const on=decode(shown),off=decode(hidden),delta=distance(on,off);
  assert.ok(delta>10,'Actual Program alert contrast: '+delta);
  let frame=hidden;
  const file=join(dir,'actual-program-pixels.mkv');
  const session=await nativeOutput.createNativeOutput({encoder:'ffmpeg',mode:'record',preset:'720p30',owner:1,file,capture:async()=>frame});
  try{
   await new Promise(r=>setTimeout(r,750));
   frame=shown;await new Promise(r=>setTimeout(r,750));
   await session.stop();
  }finally{if(!session.closing)await session.stop().catch(()=>{})}
  const sample=t=>execFileSync('ffmpeg',['-v','error','-ss',String(t),'-i',file,...region]);
  const start=sample(.2),end=sample(.8);
  assert.ok(distance(start,off)<delta*.25,'Baseline frame should not contain Catch');
  assert.ok(distance(end,on)<delta*.25,'The encoded catch frame should match the actual Program capture');
  assert.ok(distance(end,off)>delta*.75,'The catch painted into the encoded recording');
  console.log('PASS actual Program snapshots → KappaDex native encoder → decoded H.264 catch pixels', {delta,baseline:distance(start,off),recordedCatch:distance(end,on)});
 }
 assert.deepEqual(await clean(),sent,'A live catch must not change persisted roster or graphics');
 const second=program.locator('.kd-catch[data-kind=caught]').filter({hasText:'Caught'});
 await wait(program,id=>{const e=document.querySelector('.kd-catch[data-kind=caught]');return e?.dataset.eventId&&e.dataset.eventId!==id&&e.getBoundingClientRect().width>0&&window.kdProgramHealth().catchRendered===2},catchId,10000);
 const secondId=await second.getAttribute('data-event-id');assert.notEqual(secondId,catchId);
 const beforeSave=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).draft.adventureEvents.filter(e=>e.runtimeAcquisition==='direct').map(e=>e.pokemonId),draftKey);
 assert.deepEqual(new Set(beforeSave),new Set([catchId,secondId]));
 await wait(overlay,()=>window.kdProgramHealth().catchRendered===2);
 const fresh=await context.newPage();await fresh.goto(outputUrl);
 await wait(fresh,()=>document.documentElement.dataset.revision==='1');
 assert.equal(await fresh.locator('.kd-catch').count(),0,'Opening a viewer must not replay a prior catch');await fresh.close();
 await page.evaluate(()=>{window.kdSavedFixture=3;document.querySelector('#kd-link-check-now').click()});
 await wait(page,({key,ids})=>ids.every(id=>JSON.parse(localStorage.getItem(key)).draft.pc.some(p=>p.instanceId===id)),{key:draftKey,ids:[catchId,secondId]});
 assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).draft.adventureEvents.filter(e=>e.runtimeAcquisition==='direct').length,draftKey),2);
 assert.equal(await program.evaluate(()=>window.kdProgramHealth().catchRendered),2);
 await program.locator('.kd-catch').waitFor({state:'detached',timeout:7500});
 assert.deepEqual(await clean(),sent,'Saving an already announced catch must not publish it again or publish unrelated data');
 phases('The catch sprite is decoded next to the name on all three surfaces');
 phases('Two distinct unsaved catches across a skipped heartbeat render in Program and independent overlay, are recorded before the save, do not replay on open, and reconcile exactly once on save');
 await page.locator('#workspace-nav [data-workspace=archive]').click();
 await page.locator('#kd-collection-search').fill('fixturemon');
 const card=page.locator('#discovery-grid .discovery-card .discovery-art img').first();
 await card.scrollIntoViewIfNeeded();
 await card.waitFor({state:'visible'});
 await wait(page,()=>{const img=document.querySelector('#discovery-grid .discovery-art img');return img?.dataset.artReady==='true'&&img.naturalWidth>16});
 for(const part of ['data:image/png;base64,','acTL'])assert.equal(await card.evaluate((img,key)=>key==='acTL'?atob(img.src.split(',')[1]).includes(key):img.src.startsWith(key),part),true);
 assert.deepEqual(await clean(),sent,'Collection art must not become a publishing write');
 console.log('PASS Collection resolves the same exact animated local artwork, with real decoded pixels and no publishing mutation.');

 if(livingProof){
  await page.evaluate(()=>{document.querySelector('#kd-live-mode').checked=false;document.querySelector('#kd-pc-archive').click();});
  await wait(page,()=>document.querySelector('#kd-trainer-box')?.dataset.livingPack==='true');
  await page.locator('#kd-pc-box').selectOption('0');
  await page.locator('#kd-trainer-box').waitFor({state:'visible'});

  const member=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).draft.party[0].instanceId,draftKey);
  await page.evaluate(()=>{document.querySelector('#kd-pc-slot').value='0';document.querySelector('#kd-pc-deposit').click();});
  await wait(page,({key,member})=>JSON.parse(localStorage.getItem(key)).draft.pc.some(p=>p.instanceId===member),{key:draftKey,member});
  await wait(page,()=>{const v=document.querySelector('#kd-trainer-box video[data-kind="deposited"]');return v?.videoWidth>0&&!v.paused});
  assert.equal(await program.locator('.kd-catch[data-kind=deposited]').count(),0,'a private PC transfer cannot publish its own effect');
  await page.evaluate(()=>document.querySelector('#publish').click());
  await wait(program,()=>{const v=document.querySelector('.kd-catch[data-kind="deposited"] [data-media=playing] video');return v?.videoWidth>0&&!v.paused});
  await program.locator('.kd-catch[data-kind=deposited]').waitFor({state:'detached',timeout:8000});
  await page.evaluate(member=>document.querySelector('[data-pc-id="'+member+'"]').click(),member);
  await wait(page,({key,member})=>JSON.parse(localStorage.getItem(key)).draft.party[0]?.instanceId===member,{key:draftKey,member});
  await wait(page,()=>{const v=document.querySelector('#kd-trainer-box video[data-kind="withdrawn"]');return v?.videoWidth>0&&!v.paused});
  assert.equal(await program.locator('.kd-catch[data-kind=withdrawn]').count(),0);
  await page.evaluate(()=>document.querySelector('#publish').click());
  await wait(program,()=>{const v=document.querySelector('.kd-catch[data-kind="withdrawn"] [data-media=playing] video');return v?.videoWidth>0&&!v.paused});
  const latest=await clean();assert.equal(latest.state.party[0].instanceId,member);
  phases('PC deposit and withdrawal decode distinct tray clips; only explicit Publish displays the same transfer in Program');
 }


 // The actual Replay button uses the saved party, not the live-catch lane.
 await page.evaluate(()=>{document.querySelector('#kd-link-live-disconnect').click();
  const mode=document.querySelector('#kd-live-mode');mode.checked=false;mode.dispatchEvent(new Event('change',{bubbles:true}));
 });
 await page.locator('#workspace-nav [data-workspace=live]').click();
 const replay=page.getByRole('button',{name:/^Replay capture announcement slot/}).first();
 await replay.waitFor({state:'visible'});
 const beforeReplay=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).draft,draftKey);
 assert.ok(beforeReplay.party.some(p=>p.name==='FIXTUREMON'&&p.nickname&&p.nickname!==p.name&&!p.image));
 const revisionBeforeReplay=(await clean()).revision;
 await replay.click();
 await wait(page,key=>JSON.parse(localStorage.getItem(key)).draft.catchBatch.some(e=>e.kind==='caught'),draftKey);
 assert.equal((await clean()).revision,revisionBeforeReplay,'Replay queues without auto-publishing a dirty draft');
 await page.evaluate(()=>document.querySelector('#publish').click());
 for(const p of [program,overlay]){
  await p.locator('.kd-catch[data-kind=caught]').waitFor({timeout:7000});
  await p.waitForFunction(()=>{
   const popup=document.querySelector('.kd-catch[data-kind=caught]');
   const image=popup?.querySelector('.kd-catch-identity .kd-catch-pokemon img');
   return popup?.textContent.includes('FIXTUREMON')&&image?.complete&&image.naturalWidth>0&&atob(image.src.split(',')[1]).includes('acTL');
  },null,{timeout:3000}).catch(()=>{throw Error('Manual Replay lost the exact local animated sprite on '+p.url())});
 }
 const afterReplay=(await clean()).state;
 assert.deepEqual(afterReplay.party,beforeReplay.party);
 assert.deepEqual(afterReplay.pc,beforeReplay.pc);
 assert.deepEqual(afterReplay.adventureEvents,beforeReplay.adventureEvents);
 phases('Manual Replay renders the exact animated sprite without creating another catch or changing roster');
 await program.close();
 assert.deepEqual(errors,[]);
 console.log('PASS actual Program popup and independent overlay render the published linked icons without auto-publish; Program animates, follows authorized live movement, restores published icons on opt-out, and does not modify the Adventure');
}finally{
 await browser?.close();
 if(child?.exitCode===null){const exited=new Promise(ok=>child.once('exit',ok));child.send('shutdown');await exited}
 if(web){web.closeAllConnections();await new Promise(r=>web.close(r))}
 await rm(dir,{force:true,recursive:true});
}
