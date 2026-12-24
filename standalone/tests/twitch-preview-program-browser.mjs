import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import http from 'node:http';
import {chromium} from 'playwright';
const lite=process.argv.includes('--lite'),dir=await mkdtemp(join(tmpdir(),'kd-chat-output-')),port=lite?4392:4293,origin='http://127.0.0.1:'+port,url=origin+(lite?'/lite/':'/'),root=resolve(fileURLToPath(new URL('../../docs/lite/',import.meta.url)));
let projection={chatEnabled:false,chat:[],poll:null},writes=0,reads=0,emoteReads=0;
const child=lite?null:spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,PORT:String(port),KAPPADEX_DATA_DIR:dir},stdio:['ignore','ignore','inherit','ipc']});
const web=lite?http.createServer(async(req,res)=>{
 const path=new URL(req.url,origin).pathname;
 if(path==='/api/twitch/program'){reads++;res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(projection));return}
 const f=resolve(root,path.slice('/lite/'.length)||'index.html');if(!f.startsWith(root+sep)&&f!==join(root,'index.html')){res.writeHead(404).end();return}
 const mime={'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.ttf':'font/ttf','.webm':'video/webm','.mp4':'video/mp4','.webp':'image/webp','.json':'application/json','.glb':'model/gltf-binary','.bin':'application/octet-stream'};
 try{let bytes=await readFile(f);if(path==='/lite/shared/platform.mjs'){
 // Only the provider projection endpoint is replaced by an isolated fixture.
 // All state, publish, scene and renderer paths use the actual Lite adapter.
 const s=bytes.toString(),marker='export default createLitePlatform();';assert.ok(s.includes(marker));bytes=Buffer.from(s.replace(marker,'const fixturePlatform=createLitePlatform(),real=fixturePlatform.request;fixturePlatform.request=(url,options)=>url==="/api/twitch/program"?fetch(url,options):real(url,options);export default fixturePlatform;'));
 }res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes)}catch{res.writeHead(404).end()}
}):null;
if(web)await new Promise(r=>web.listen(port,'127.0.0.1',r));
let browser;
try{
 if(child)for(let i=0;i<100;i++){try{if((await fetch(origin+'/api/state')).ok)break}catch{}await new Promise(r=>setTimeout(r,50))}
 browser=await chromium.launch({headless:true,...(process.env.KD_CHROMIUM?{executablePath:process.env.KD_CHROMIUM}:{}),args:['--no-sandbox']});
 const ctx=await browser.newContext({viewport:{width:1440,height:1000}}),p=await ctx.newPage(),o=await ctx.newPage(),errors=[];for(const q of [p,o])q.on('pageerror',e=>errors.push(e.message));
 await ctx.route('**/*',r=>{const u=r.request().url();if(u.startsWith(origin))return r.continue();if(u==='https://static-cdn.jtvnw.net/emoticons/v2/25/static/light/1.0'){emoteReads++;return r.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jhXcAAAAASUVORK5CYII=','base64')})}return r.abort()});
 if(!lite)await ctx.route('**/api/twitch/**',r=>{const path=new URL(r.request().url()).pathname;if(r.request().method()!=='GET'&&path!=='/api/twitch/chat/snapshot')writes++;if(path==='/api/twitch/program'){reads++;return r.fulfill({json:projection})}if(path==='/api/twitch/status')return r.fulfill({json:{configured:true,state:'connected',login:'fixture',busy:false}});if(path==='/api/twitch/chat/snapshot')return r.fulfill({json:{status:{supported:true,state:'connected',subscriptionCount:4,moderationReady:true},messages:[{displayName:'PRIVATE',messageId:'private-message',text:'Private reader ONLY',timestamp:new Date().toISOString()}]}});return r.fulfill({json:{}})});
 await p.goto(url);await o.goto(lite?url+'overlay.html':origin+'/overlay');await p.locator('#connection').filter({hasText:lite?'Browser storage ready':'Local server connected'}).waitFor({timeout:15000});
 await p.locator('#workspace-nav [data-workspace="design"]').click();await p.locator('#preview-mode [data-preview="draft"]').click();await p.locator('#kd-chat-rehearsal').waitFor();await o.locator('#stage [data-part="chat"]').waitFor({state:'attached'});
 const pp=p.locator('#stage [data-part="chat"] .kd-twitch-program-chat'),op=o.locator('#stage [data-part="chat"] .kd-twitch-program-chat'),revision=async()=>lite?p.evaluate(()=>localStorage.getItem('kappadex-lite:v2:state')):(await(await fetch(origin+'/api/state')).json()).revision,originalRev=await revision();
 assert.equal(await pp.count(),0);assert.equal(await op.count(),0);
 await p.locator('#kd-chat-rehearsal').click();await pp.getByText('CHAT REHEARSAL · PRIVATE').waitFor();assert.equal(await op.count(),0);assert.equal(await revision(),originalRev);
 if(process.env.KD_EVIDENCE_DIR)await p.screenshot({path:join(process.env.KD_EVIDENCE_DIR,(lite?'lite':'studio')+'-private-chat-rehearsal.png')});
 await p.locator('#kd-chat-rehearsal-case').selectOption('burst');await pp.getByText('Rehearsal 8:',{exact:false}).waitFor();assert.equal(await pp.locator('.kd-twitch-chat-messages p').count(),8);assert.equal(await op.count(),0);assert.equal(emoteReads,0);
 await p.locator('#kd-chat-rehearsal-case').selectOption('empty');await pp.getByText('Waiting for chat').waitFor();assert.equal(await op.count(),0);
 await p.locator('#kd-chat-rehearsal').click();await pp.waitFor({state:'detached'});
 projection={chatEnabled:true,chat:[{name:'Viewer fixture',text:'<img src=x onerror=alert(1)>'},{name:'Second viewer',text:'Great capture!'}],poll:null};
 await pp.getByText('Great capture!',{exact:false}).waitFor();await op.getByText('Great capture!',{exact:false}).waitFor();assert.equal(await pp.innerText(),await op.innerText());assert.equal(await pp.locator('img').count()+await op.locator('img').count(),0);assert.doesNotMatch(await pp.innerText(),/Private reader ONLY/);
 if(process.env.KD_EVIDENCE_DIR){await p.screenshot({path:join(process.env.KD_EVIDENCE_DIR,(lite?'lite':'studio')+'-chat-preview.png')});await o.screenshot({path:join(process.env.KD_EVIDENCE_DIR,(lite?'lite':'studio')+'-chat-program.png')})}
 await p.locator('#scenes [data-scene="starting"]').click();await pp.waitFor({state:'detached'});assert.match(await op.innerText(),/Great capture/);assert.equal(await revision(),originalRev);
 await p.locator('#scenes [data-scene="balanced"]').click();await pp.getByText('Great capture!',{exact:false}).waitFor();
 projection={chatEnabled:true,chat:[{name:'Second viewer',text:'Great capture!'}],poll:null};await pp.getByText('Viewer fixture',{exact:false}).waitFor({state:'detached'});await op.getByText('Viewer fixture',{exact:false}).waitFor({state:'detached'});
 // Actual editor controls mutate only draft appearance. Publishing a disposable
 // fixture is the only operation that changes the Program style.
 projection={chatEnabled:true,chat:[{name:'Rival',text:'What a lucky catch!'},{name:'Trail scout',text:'Next stop: the mountain.'},{name:'Field guide',text:'Look at that team!'},{name:'Viewer',text:'Great capture!'}],poll:null};
 await pp.getByText('Field guide:',{exact:false}).waitFor();await p.locator('#kd-chat-customize').click();await p.locator('#kd-chat-display-style').selectOption('cards');await p.locator('#kd-chat-display-fontSize').fill('30');await p.locator('#kd-chat-display-maxMessages').fill('3');await p.locator('#kd-chat-display-maxMessages').press('Tab');
 await p.locator('#stage[data-chat-style=cards][data-chat-count="3"]').waitFor({state:'attached'});assert.equal(await o.locator('#stage').getAttribute('data-chat-style'),'panel');assert.equal(await pp.locator('.kd-twitch-chat-messages p').count(),3);assert.equal(await revision(),originalRev);
 p.on('dialog',d=>d.accept());await p.locator('#publish').click();await o.locator('#stage[data-chat-style=cards][data-chat-count="3"]').waitFor({state:'attached'});await o.waitForFunction(()=>{const rows=[...document.querySelectorAll('.kd-twitch-chat-messages p')];return rows.length===3&&rows.some(r=>r.textContent.includes('Field guide:'))&&rows.some(r=>r.textContent.includes('Great capture!'))});assert.equal(await op.locator('.kd-twitch-chat-messages p').count(),3);const publishedRev=await revision();assert.notEqual(publishedRev,originalRev);
 if(process.env.KD_EVIDENCE_DIR){await p.screenshot({path:join(process.env.KD_EVIDENCE_DIR,(lite?'lite':'studio')+'-chat-style-cards.png')});await o.screenshot({path:join(process.env.KD_EVIDENCE_DIR,(lite?'lite':'studio')+'-chat-style-program.png')})}
 // Exercise artist-facing presets, real emote image decode, expiry and draft-only changes.
 await p.locator('#kd-chat-display-preset').selectOption('transparent');
 await p.locator('#stage[data-chat-style=minimal][data-chat-transparent=true]').waitFor({state:'attached'});
 assert.equal(await o.locator('#stage').getAttribute('data-chat-style'),'cards');
 if(process.env.KD_EVIDENCE_DIR)await p.screenshot({path:join(process.env.KD_EVIDENCE_DIR,(lite?'lite':'studio')+'-chat-transparent.png')});
 await p.locator('#kd-chat-display-preset').selectOption('lowerThird');
 await p.locator('#kd-chat-display details summary').click();
 await p.locator('#kd-chat-display-showEmotes').check();await p.locator('#kd-chat-display-showBadges').check();await p.locator('#kd-chat-display-showTime').check();
 const now=Date.now();
 projection={chatEnabled:true,chat:[{name:'Expired fixture',text:'Old message',at:now-181000},{name:'Field guide',text:'Hi Kappa!',at:now,badges:['moderator'],color:'#79bd89',emotes:[{start:3,end:8,id:'25'}]}],poll:null};
 await pp.locator('img.kd-chat-emote').waitFor();await p.waitForFunction(()=>{const img=document.querySelector('#stage img.kd-chat-emote');return img?.complete&&img.naturalWidth>0});assert.equal(await pp.getByText('Old message').count(),0);assert.equal(await pp.locator('.kd-chat-badge-label').textContent(),'moderator');assert.equal(await pp.locator('time').count(),1);
 assert.equal(await pp.locator('.kd-twitch-chat-messages').evaluate(e=>getComputedStyle(e).flexDirection),'row');assert.equal(await p.locator('#stage [data-part=chat]>.placeholder').evaluate(e=>getComputedStyle(e).display),'none');
 assert.equal(await op.locator('img.kd-chat-emote').count(),0);assert.equal(await revision(),publishedRev);
 await p.locator('#publish').click();await o.locator('#stage[data-chat-style=ticker]').waitFor({state:'attached'});await o.waitForFunction(()=>{const img=document.querySelector('#stage img.kd-chat-emote');return img?.complete&&img.naturalWidth>0});
 assert.equal(await op.getByText('Old message').count(),0);assert.ok(emoteReads>0);
 if(process.env.KD_EVIDENCE_DIR){await p.screenshot({path:join(process.env.KD_EVIDENCE_DIR,(lite?'lite':'studio')+'-chat-lowerthird.png')});await o.screenshot({path:join(process.env.KD_EVIDENCE_DIR,(lite?'lite':'studio')+'-chat-lowerthird-program.png')})}
 const richRev=await revision();assert.notEqual(richRev,publishedRev);
 await p.locator('#kd-chat-display-showIntermission').check();
 await p.locator('#scenes [data-scene="intermission"]').click();await pp.getByText('Field guide:',{exact:false}).waitFor();assert.equal(await p.locator('#stage').getAttribute('data-chat-intermission'),'true');assert.equal(await o.locator('#stage').getAttribute('data-scene'),'balanced');
 await p.locator('#publish').click();await o.locator('#stage[data-scene=intermission][data-chat-intermission=true]').waitFor({state:'attached'});await op.getByText('Field guide:',{exact:false}).waitFor();assert.equal(await o.locator('#stage [data-part=chat]').evaluate(e=>getComputedStyle(e).zIndex),'96');
 if(process.env.KD_EVIDENCE_DIR)await o.screenshot({path:join(process.env.KD_EVIDENCE_DIR,(lite?'lite':'studio')+'-chat-intermission.png')});
 await p.locator('#scenes [data-scene="starting"]').click();await pp.waitFor({state:'detached'});assert.match(await op.innerText(),/Field guide/);
 await p.locator('#scenes [data-scene="intermission"]').click();await pp.getByText('Field guide:',{exact:false}).waitFor();const intermissionRev=await revision();assert.notEqual(intermissionRev,richRev);
 projection={chatEnabled:false,chat:[],poll:null};await pp.waitFor({state:'detached'});await op.waitFor({state:'detached'});assert.equal(await revision(),intermissionRev);assert.equal(writes,0);assert.ok(reads>0);assert.deepEqual(errors,[]);
 console.log((lite?'Lite':'Studio')+' actual shared renderer: private rehearsal only, authorized projection parity, safe text, draft holding scene independent, moderation update and opt-out clear both, no writes.');
}finally{await browser?.close();if(child&&child.exitCode===null){const done=new Promise(r=>child.once('exit',r));child.send('shutdown');await done}if(web)await new Promise(r=>web.close(r));await rm(dir,{recursive:true,force:true})}
