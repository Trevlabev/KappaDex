// Real server CSP and real image decode; only the external sprite is synthetic.
import {chromium} from 'playwright';import {spawn} from 'node:child_process';import {mkdtemp,readFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import assert from 'node:assert/strict';
const dir=await mkdtemp(join(tmpdir(),'kd-art-ui-')),url='http://127.0.0.1:4389';
const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,PORT:'4389',KAPPADEX_DATA_DIR:dir},stdio:'ignore'});
let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch(url+'/api/state')).ok)break}catch{}await new Promise(r=>setTimeout(r,60))}
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage();page.setDefaultTimeout(10000);let attempts=0;
 await page.route('**/*',r=>{const u=r.request().url();if(u.startsWith(url+'/'))return r.continue();if(u.startsWith('https://raw.githubusercontent.com/PokeAPI/sprites/')){
  attempts++;if(attempts===1)return r.fulfill({status:404,headers:{'access-control-allow-origin':'*'}});
  return r.fulfill({contentType:'image/png',headers:{'access-control-allow-origin':'*'},body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNQb5z4HwAERQI5cRNBMgAAAABJRU5ErkJggg==','base64')});
 }return r.abort()});
 const result=await page.goto(url);assert.match(result.headers()['content-security-policy'],/img-src 'self' data: blob: https:\/\/static-cdn\.jtvnw\.net\/emoticons\/v2\/;/);
 await page.waitForFunction(()=>document.querySelector('#connection')?.textContent==='Local server connected');
 await page.evaluate(async()=>{
  window.fixture=await import('/private-sprite-preview.mjs');const p={name:'Pikachu',instanceId:'fixture',nickname:'Should not leave device',formLabel:'Regular',shiny:false};const source={id:'fixture',name:'Pikachu',form:'Regular',sourceSpecies:'PIKACHU',sourceForm:0,egg:false};
  window.baseFixture=p;const target=document.createElement('div');target.id='test-preview';target.style.cssText='position:fixed;top:10px;left:10px;z-index:1000;width:80px;height:80px';document.body.append(target);
  if(document.querySelector('#kd-link-base-previews').checked)throw Error('Remote preview was not opt-in');
  if(window.fixture.privateBaseVariant({...p,formLabel:'Source form 3'}))throw Error('Incorrect unknown form');
  window.fixture.setPrivateBasePreviews(true);
  const img=window.fixture.privateSpriteElement(window.fixture.privateArtworkIdentity(p,source));img.style.cssText='width:64px;height:64px';target.append(img);
 });
 try{await page.waitForFunction(()=>{const i=document.querySelector('#test-preview img');return i?.alt==='Base species preview, not exact game artwork'&&i.src.startsWith('data:image/png')&&i.complete&&i.naturalWidth>0;});}
 catch(e){const sprite=await page.locator('#test-preview img').evaluate(i=>({alt:i.alt,mime:i.src.slice(0,30),width:i.naturalWidth,ready:i.dataset.artReady||''}));throw Error('Private sprite did not render (fetch attempts='+attempts+'): '+JSON.stringify(sprite),{cause:e})}
 assert.equal(attempts,2);
 assert.equal(await page.evaluate(()=>!!window.baseFixture.image),false);
 // An existing, unchanged PC roster must refresh when previews are enabled.
 await page.reload();
 await page.waitForFunction(()=>document.querySelector('#connection')?.textContent==='Local server connected');
 await page.locator('#workspace-nav [data-workspace=archive]').click();
 await page.locator('#kd-link-archive-open').click();
 const fixtureText=await readFile(new URL('./rejuv-convergence.test.mjs',import.meta.url),'utf8');
 const savedFixture=Buffer.from(fixtureText.match(/const first=Buffer\.from\('([^']+)'/)[1],'base64');
 const species=savedFixture.indexOf('SYNTHETIC_PC');
 assert.ok(species>=0);
 savedFixture.write('CRABOMINABLE',species,'ascii');
 await page.locator('#kd-link-save').setInputFiles({name:'synthetic.rxdata',mimeType:'application/octet-stream',buffer:savedFixture});
 page.on('dialog',dialog=>dialog.accept());
 await page.locator('#kd-link-apply').click();
 await page.waitForFunction(()=>document.querySelector('#kd-link-status')?.textContent.startsWith('Roster imported'));
 await page.locator('#kd-pc-box').selectOption('0');
 const pc=page.locator('#kd-trainer-cells [data-trainer-position="0"] .kd-pc-art img');
 await pc.waitFor({state:'visible'});
 assert.equal(await pc.getAttribute('data-art-ready'),null);
 const option=page.locator('#kd-link-base-previews');
 for(const disclosure of (await option.locator('xpath=ancestor::details').all()).reverse()){
  if(!await disclosure.evaluate(e=>e.open))await disclosure.locator(':scope > summary').click();
 }
 await option.check();
 await pc.scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>{const i=document.querySelector('#kd-trainer-cells [data-trainer-position="0"] .kd-pc-art img');return i?.dataset.artReady==='true'&&i.complete&&i.naturalWidth===1});
 assert.match(await pc.getAttribute('alt'),/Base species preview/);
 const kept=await page.evaluate(()=>JSON.parse(localStorage.getItem('kappadex-draft-v1')).draft.pc[0]);
 assert.equal(kept.image,'');assert.equal(kept.name,'CRABOMINABLE');assert.equal(kept.nickname,'SYNTHETIC_PC');
 await page.locator('#kd-collection-search').fill('CRABOMINABLE');
 const collection=page.locator('#discovery-grid .discovery-card .discovery-art img');
 await collection.scrollIntoViewIfNeeded({timeout:2500});
 await page.waitForFunction(()=>{const i=document.querySelector('#discovery-grid .discovery-card .discovery-art img');return i?.dataset.artReady==='true'&&i.complete&&i.naturalWidth===1});
 assert.match(await collection.getAttribute('alt'),/Base species preview/);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('kappadex-draft-v1')).draft.pc[0].image),'');
 await option.uncheck();
 await page.waitForFunction(()=>!document.querySelector('#discovery-grid .discovery-art img')?.hasAttribute('data-art-ready'));
 console.log('PASS Collection and PC show the shared resolved sprite without assigning it; opt-out removes the preview.');
 console.log('PASS retained PC Pokémon refreshes visibly after artwork preference changes, without modifying the roster');
 console.log('PASS opt-in sprite preview retries allowed CORS fetch, decodes under existing CSP, and never assigns artwork or infers custom forms.');
}finally{await browser?.close();server.kill();await rm(dir,{recursive:true,force:true})}
