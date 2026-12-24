import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
const dir=await mkdtemp(join(tmpdir(),'kd-chat-setup-')),url='http://127.0.0.1:4292';
const child=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,PORT:'4292',KAPPADEX_DATA_DIR:dir},stdio:['ignore','ignore','inherit','ipc']});
let browser;
try{
 for(let i=0;i<60;i++){try{if((await fetch(url+'/api/state')).ok)break}catch{}await new Promise(r=>setTimeout(r,50))}
 browser=await chromium.launch({headless:true,...(process.env.KD_CHROMIUM?{executablePath:process.env.KD_CHROMIUM}:{})});
 const page=await browser.newPage({viewport:{width:1440,height:1000}});page.setDefaultTimeout(9000);
 let messages=[{messageId:'test',displayName:'Fixture',text:'Local chat test',timestamp:new Date().toISOString(),color:'#39ff99',badges:['moderator','subscriber','invalid-badge']}];
 let starts=0, status={supported:true,state:'idle',subscriptionCount:0,moderationReady:false};
 await page.route('**/api/twitch/**',route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==='/api/twitch/status')return route.fulfill({json:{configured:true,state:'connected',login:'fixture',busy:false}});
  if(path==='/api/twitch/chat/start'){
   starts++;status=starts===1?{...status,state:'failed',lastFailure:'subscription-rejected'}:{supported:true,state:'connected',subscriptionCount:4,moderationReady:true};
   return route.fulfill({json:status});
  }
  if(path==='/api/twitch/chat/snapshot')return route.fulfill({json:{status,messages:status.moderationReady?messages:[]}});
  return route.abort();
 });
 await page.goto(url);
 await page.locator('#twitch-setup').click();
 const connect=page.getByRole('button',{name:'Connect private chat',exact:true}).and(page.locator('#twitch-connect'));
 await connect.waitFor();assert.equal(starts,0,'Page load must not start private chat');
 await connect.click();
 await page.getByText('Twitch refused a chat subscription.',{exact:false}).waitFor();
 assert.equal(starts,1);
 await connect.click();
 await page.getByText('Local chat test',{exact:true}).waitFor();
 assert.equal(starts,2);assert.equal(await page.locator('#twitch-setup-status').textContent(),'Chat ready');
 await page.locator('#twitch-open-private-chat').click();
 await page.locator('#kd-twitch-dock').getByText('Local chat test',{exact:true}).waitFor();
 assert.equal(await page.locator('#kd-twitch-dock #kd-private-chat').count(),1);
 assert.equal(starts,2,'opening the reader must not start another subscription');
 assert.equal(await page.locator('#kd-twitch-dock #kd-chat-open-channel').getAttribute('href'),'https://www.twitch.tv/fixture');
 assert.match(await page.locator('#kd-chat-status').textContent(),/1 message received/);
 assert.equal(await page.locator('#kd-chat-messages .kd-chat-user-color').count(),1);assert.equal(await page.locator('#kd-chat-messages .kd-chat-badges small').count(),2);assert.doesNotMatch(await page.locator('#kd-chat-messages').innerText(),/invalid-badge/);
 await page.locator('#kd-chat-follow').click();messages.push({messageId:'test2',displayName:'Second Fixture',text:'Another moderated test',timestamp:new Date().toISOString()});await page.getByRole('button',{name:'Refresh chat',exact:true}).click();await page.getByText('Another moderated test',{exact:true}).waitFor();await page.locator('#kd-chat-unread').filter({hasText:'1 new'}).waitFor();
 messages=messages.filter(m=>m.messageId!=='test2');await page.getByRole('button',{name:'Refresh chat',exact:true}).click();await page.getByText('Another moderated test',{exact:true}).waitFor({state:'detached'});assert.equal(await page.locator('#kd-chat-unread').isVisible(),false);await page.locator('#kd-chat-follow').click();
 await page.locator('#kd-chat-font-size').selectOption('18');assert.equal(await page.locator('#kd-chat-messages .kd-timeline-copy p').evaluate(e=>getComputedStyle(e).fontSize),'18px');
 const d=await page.evaluate(async()=> (await import('/diagnostics.mjs')).debugReport().current.twitch);
 assert.equal(d.chatReady,true);assert.equal(d.subscriptions,4);assert.ok(!JSON.stringify(d).includes('fixture'));
 console.log('PASS signed-in operator can start/retry private chat in one place; partial failure is actionable, all four subscriptions unlock messages, and debug facts are private and redacted');
}finally{
 await browser?.close();
 if(child.exitCode===null){const exited=new Promise(ok=>child.once('exit',ok));child.send('shutdown');await exited}
 await rm(dir,{force:true,recursive:true});
}
