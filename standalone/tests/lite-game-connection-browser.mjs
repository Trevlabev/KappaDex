import assert from 'node:assert/strict';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {fixture} from './rejuv-collision-fixture.mjs';
const root=fileURLToPath(new URL('../../docs/lite/',import.meta.url));
const mime={'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webm':'video/webm','.mp4':'video/mp4','.webp':'image/webp','.ttf':'font/ttf','.glb':'model/gltf-binary'};
const server=http.createServer(async(req,res)=>{
 try{
  const pathname=new URL(req.url,'http://127.0.0.1').pathname;
  if(!pathname.startsWith('/lite/'))throw Error('route');
  const file=resolve(root,pathname.slice(6)||'index.html');
  if(!file.startsWith(root.endsWith(sep)?root:root+sep))throw Error('outside fixture');
  const bytes=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'});res.end(bytes);
 }catch{res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 const url='http://127.0.0.1:'+server.address().port+'/lite/';
 browser=await chromium.launch({headless:true,...(process.env.KD_CHROMIUM?{executablePath:process.env.KD_CHROMIUM}:{})});
 const page=await browser.newPage({viewport:{width:1280,height:950}}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await page.addInitScript(()=>{
  window.__writeTestSave=async bytes=>{
   // OPFS supplies an actual cloneable permissioned handle without requiring
   // an OS picker. The production code receives it read-only.
   const dir=await navigator.storage.getDirectory(),f=await dir.getFileHandle('synthetic.rxdata',{create:true});
   const writer=await f.createWritable();await writer.write(new Uint8Array(bytes));await writer.close();
  };
  window.showOpenFilePicker=async()=>{
   localStorage.setItem('fixture-picker-count',String(Number(localStorage.getItem('fixture-picker-count'))+1));
   return [await (await navigator.storage.getDirectory()).getFileHandle('synthetic.rxdata')];
  };
  window.confirm=()=>{throw Error('unexpected confirmation')};
 });
 const ready=()=>page.waitForFunction(()=>document.querySelector('#connection')?.textContent==='Browser storage ready');
 const linked=()=>page.waitForFunction(()=>document.querySelector('#kd-link-auto')?.checked&&localStorage.getItem('kd-link-save-resume-v1')==='yes');
 const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('kappadex-lite:v2:draft')).draft);
 const published=()=>page.evaluate(()=>localStorage.getItem('kappadex-lite:v2:state'));
 await page.goto(url);await ready();const before=await published();
 const initial=fixture(7, false, 1, Date.now());
 await page.evaluate(bytes=>window.__writeTestSave(bytes),[...initial]);
 await page.locator('#kd-link-play-open').click();
 assert.equal(await page.locator('#kd-link-live-connect').innerText(),'Connect KappaLink');
 await page.locator('#kd-link-watch').click();await linked();
 const first=await state();
 assert.equal(first.linkEvidence.history.length,1);assert.equal(first.adventureEvents.length,0);assert.equal(await published(),before);
 await page.reload();await ready();await linked();
 await page.waitForFunction(()=>document.querySelector('#kd-link-info').textContent.includes('Save 1'));
 await page.evaluate(bytes=>window.__writeTestSave(bytes),[...fixture(7,true,2)]);
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('kappadex-lite:v2:draft'))?.draft.linkEvidence?.history?.length===2);
 const ids=d=>[...d.party,...d.pc].map(x=>x.instanceId).filter(Boolean).sort();
 assert.deepEqual(ids(await state()),ids(first));
 assert.equal(await page.evaluate(()=>localStorage.getItem('fixture-picker-count')),'1');
 assert.equal(await published(),before);assert.deepEqual(errors,[]);
 console.log('PASS Lite: one permitted file selection imports privately, history is not broadcast, real durable browser handle restores without a picker, subsequent save reconciles without replacing individuals');
}finally{await browser?.close();server.close();}
