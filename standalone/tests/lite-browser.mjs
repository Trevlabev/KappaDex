import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../../docs/lite/',import.meta.url));
const mime={'.html':'text/html','.mjs':'text/javascript','.css':'text/css'};
const server=http.createServer(async(req,res)=>{
 try{const u=new URL(req.url,'http://127.0.0.1');const name=u.pathname==='/'?'index.html':u.pathname.slice(1);const file=path.resolve(root,name);
 if(!file.startsWith(root+path.sep)&&!file.startsWith(root.endsWith(path.sep)?root:root+path.sep))throw Error('outside root');
 if(!mime[path.extname(file)])throw Error('unknown type');
 const bytes=await readFile(file);res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Cache-Control':'no-store'});res.end(bytes);
 }catch{res.writeHead(404);res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});
 const page=await context.newPage(),out=await context.newPage(),errors=[];
 for(const p of [page,out]){p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000)}
 await page.goto(base);await out.goto(base+'/overlay.html');await page.locator('#component-status').waitFor();await out.locator('.team').waitFor();
 const pack={format:'kappadex-vector-pack',version:1,assets:[{id:'test-line',name:'Test line',paths:['M2 2 L22 22'],license:'Synthetic test',source:'Internal test'}]};
 await page.locator('#component-file').setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(pack))});
 await page.locator('#component-catalog button').first().click();await page.locator('#stage [data-component="0"]').waitFor({state:'attached'});
 assert.equal(await out.locator('[data-component]').count(),0);
 await page.locator('[data-component-field="0:x"]').fill('6');await page.locator('[data-component-field="0:x"]').blur();
 assert.equal(await page.locator('#stage [data-component="0"]').getAttribute('x'),'6');
 await page.locator('#publish').click();await out.locator('[data-component="0"]').waitFor({state:'attached'});assert.equal(await out.locator('[data-component="0"]').getAttribute('x'),'6');
 await page.locator('#decor-preview-effect').click();await page.locator('#preview > .kd-celebration').waitFor({state:'attached'});await page.locator('#preview > .kd-celebration').waitFor({state:'detached',timeout:8000});
 await page.locator('#decor-celebrate').check();await page.locator('#publish').click();await out.waitForFunction(()=>JSON.parse(localStorage.getItem('kappadex-lite:v1:published')).decor.celebrate===true);
 await page.locator('#shiny-plus').click();assert.equal(await out.locator('.kd-celebration').count(),0);
 await page.locator('#publish').click();await out.locator('.kd-celebration').waitFor({state:'attached'});await out.locator('.kd-celebration').waitFor({state:'detached',timeout:8000});
 await out.reload();assert.equal(await out.locator('.kd-celebration').count(),0);
 await page.reload();await page.locator('#stage [data-component="0"]').waitFor({state:'attached'});assert.equal(await page.locator('#component-catalog button').count(),2);
 await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.screenshot({path:'kappadex-lite-mobile.png',fullPage:true});assert.deepEqual(errors,[]);console.log('PASS Lite vector library, same-profile publication, effect and reload');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
