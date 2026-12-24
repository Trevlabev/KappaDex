// Actual desktop audience coordinator, EventSub transport, intake, private reader,
// redacted projection and both real browser surfaces. Only provider OAuth and
// socket/Helix I/O are fixtures. No Twitch credential or real stream is used.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createTwitchAudience} from '../twitch-audience.mjs';
const dir=await mkdtemp(join(tmpdir(),'kd-twitch-actual-')),url='http://127.0.0.1:4394';
const child=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,PORT:'4394',KAPPADEX_DATA_DIR:dir},stdio:['ignore','ignore','inherit','ipc']});
let browser;
const sockets=[],subscriptions=new Map(),calls=[];
let auth={userId:'123',token:'fixture-private-never-public',deadline:Date.now()+600000},serial=0;
const channelType='channel.chat.message',deleteType='channel.chat.message_delete';
class FixtureSocket{
 constructor(address){assert.equal(address,'wss://eventsub.wss.twitch.tv/ws');this.handlers=new Map();this.closed=false;sockets.push(this)}
 addEventListener(name,fn){this.handlers.set(name,fn)}
 emit(name,event){this.handlers.get(name)?.(event)}
 close(){this.closed=true;this.emit('close',{code:1000})}
}
const audience=createTwitchAudience({session:{getAuthorization:()=>auth,disconnect:()=>{auth=null}},clientId:'fixtureclient123',openSocket:address=>new FixtureSocket(address),
 request:async (address,options)=>{
  assert.equal(address,'https://api.twitch.tv/helix/eventsub/subscriptions');assert.equal(options.headers.Authorization,'Bearer '+auth.token);
  const request=JSON.parse(options.body);assert.equal(request.condition.broadcaster_user_id,'123');assert.equal(request.condition.user_id,'123');calls.push(request.type);
  const response={...request,id:'sub-'+request.type.replaceAll('.','-'),status:'enabled'};subscriptions.set(request.type,response);
  return Response.json({data:[response]},{status:202});
 }});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const frame=(type,payload,extra={})=>sockets.at(-1).emit('message',{data:JSON.stringify({metadata:{message_id:'fixture+frame/'+ ++serial+'=',message_type:type,message_timestamp:new Date().toISOString().replace('Z','000001Z'),...extra},payload})});
const welcome=()=>frame('session_welcome',{session:{id:'fixture-session',status:'connected',keepalive_timeout_seconds:30,reconnect_url:null}});
const event=(type,body)=>frame('notification',{subscription:subscriptions.get(type),event:{broadcaster_user_id:'123',...body}},{subscription_type:type,subscription_version:'1'});
const chat=(id,text)=>event(channelType,{chatter_user_id:'456',chatter_user_login:'fixtureviewer',chatter_user_name:'Fixture viewer',message_id:id,message:{text},source_message_id:null,source_broadcaster_user_id:null,is_source_only:false,color:'#39ff99',badges:[{set_id:'subscriber'}]});
const readState=async()=>await(await fetch(url+'/api/state')).json();
try{
 for(let i=0;i<100;i++){try{if((await fetch(url+'/api/state')).ok)break}catch{}await delay(50)}
 browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const ctx=await browser.newContext({viewport:{width:1440,height:1000}});
 const callsToProvider=[],errors=[];
 await ctx.route('**/*',route=>{if(route.request().url().startsWith(url+'/'))return route.continue();callsToProvider.push(route.request().url());return route.abort()});
 await ctx.route('**/api/twitch/**',async route=>{
  const path=new URL(route.request().url()).pathname,prefix='/api/twitch/';
  try{
   if(path===prefix+'status')return route.fulfill({json:{configured:true,state:auth?'connected':'disconnected',login:auth?'fixture':undefined,busy:false}});
   if(path===prefix+'chat/start')return route.fulfill({json:audience.start()});
   if(path===prefix+'chat/snapshot')return route.fulfill({json:audience.snapshot()});
   if(path===prefix+'chat/stop')return route.fulfill({json:audience.stop()});
   if(path===prefix+'program')return route.fulfill({json:audience.program()});
   if(path.startsWith(prefix+'audience/'))return route.fulfill({json:audience.action(path.split('/').at(-1),route.request().postDataJSON()??{})});
   throw Error('Unexpected fixture API '+path);
  }catch(e){return route.fulfill({status:409,json:{error:e.message}})}
 });
 const p=await ctx.newPage(),o=await ctx.newPage();for(const q of [p,o]){q.setDefaultTimeout(12000);q.on('pageerror',e=>errors.push(e.message))}
 p.on('dialog',d=>d.accept());
 await p.goto(url);await o.goto(url+'/overlay');await p.locator('#connection').filter({hasText:'Local server connected'}).waitFor();
 const before=await readState();
 await p.locator('#twitch-setup').click();await p.locator('#twitch-connect').click();
 for(let i=0;i<100&&!sockets.length;i++)await delay(20);
 assert.equal(sockets.length,1,'only explicit connect opens the socket');welcome();
 for(let i=0;i<100&&!audience.status().moderationReady;i++)await delay(20);
 assert.equal(audience.status().subscriptionCount,4);assert.equal(calls.length,4);
 await p.locator('#kd-chat-status').filter({hasText:'Test in @fixture'}).waitFor();
 await delay(60);chat('private-msg','Private before broadcast');
 await p.getByText('Private before broadcast',{exact:true}).waitFor();
 await p.locator('#twitch-open-private-chat').click();
 const publicControl=p.locator('#kd-chat-publish');await publicControl.waitFor({state:'visible'});await publicControl.click();
 await p.getByText('Chat output enabled · new messages only',{exact:true}).waitFor();
 await p.locator('#workspace-nav [data-workspace="design"]').click();await p.locator('#preview-mode [data-preview="draft"]').click();
 const pp=p.locator('#stage .kd-twitch-program-chat'),op=o.locator('#stage .kd-twitch-program-chat');
 await delay(50);chat('public-msg','Actually passed through real EventSub');
 await pp.getByText('Actually passed through real EventSub',{exact:false}).waitFor();await op.getByText('Actually passed through real EventSub',{exact:false}).waitFor();
 assert.equal(await pp.innerText(),await op.innerText());assert.ok(!(await pp.innerText()).includes('Private before broadcast'));
 assert.equal(audience.status().acceptedChatNotifications,2);assert.equal(audience.status().rawChatNotifications,2);
 const projection=JSON.stringify(audience.program());for(const forbidden of ['fixture-private-never-public','private-msg','public-msg','viewerId','fixtureviewer'])assert.ok(!projection.includes(forbidden));
 event(deleteType,{target_user_id:'456',message_id:'public-msg'});
 await pp.getByText('Actually passed through real EventSub',{exact:false}).waitFor({state:'detached'});await op.getByText('Actually passed through real EventSub',{exact:false}).waitFor({state:'detached'});
 chat('new-msg','After moderation');await op.getByText('After moderation',{exact:false}).waitFor();
 sockets[0].emit('close',{code:4006});
 await pp.waitFor({state:'detached'});await op.waitFor({state:'detached'});
 assert.equal(audience.program().chatEnabled,false);assert.equal(audience.status().gaps,1);
 assert.deepEqual(await readState(),before);assert.deepEqual(errors,[]);assert.deepEqual(callsToProvider,[]);
 console.log('PASS real EventSub intake → private chat → explicit redacted projection → actual Preview/Program, moderation, disconnect and unchanged Adventure.');
}finally{audience.stop();await browser?.close();if(child.exitCode===null){const done=new Promise(r=>child.once('exit',r));child.send('shutdown');await done}await rm(dir,{recursive:true,force:true})}
