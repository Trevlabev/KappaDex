import test from 'node:test';
import assert from 'node:assert/strict';
import {createEventSubLifecycle} from '../twitch-eventsub-lifecycle.mjs';
const T=Date.parse('2026-12-12T20:00:00Z'),type='channel.chat.message';
const modTypes=['channel.chat.clear','channel.chat.clear_user_messages','channel.chat.message_delete'];
const fixture=(opts={})=>{let elapsed=0,serial=0;const c=createEventSubLifecycle({readerId:'123',clock:()=>elapsed,wallNow:()=>T+elapsed,...opts});return {c,jump:n=>{elapsed+=n},advance:n=>{elapsed+=n;return c.tick()},send:(g,message_type,payload,extra={})=>c.receive(g,JSON.stringify({metadata:{message_id:'frame-'+ ++serial,message_type,message_timestamp:new Date(T+elapsed).toISOString(),...extra},payload}))}};
const welcome=(id='socket-a')=>({session:{id,status:'connected',keepalive_timeout_seconds:10,reconnect_url:null}});
const sub=(session_id='socket-a',id='sub-a',kind=type)=>({id,type:kind,version:'1',status:'enabled',condition:{broadcaster_user_id:'123',user_id:'123'},transport:{method:'websocket',session_id}});
const notification=(subscription=sub(),message_id='chat-1')=>({subscription,event:{broadcaster_user_id:'123',chatter_user_id:'456',chatter_user_login:'viewer',chatter_user_name:'Viewer',message_id,message:{text:'fixture'},source_message_id:null,source_broadcaster_user_id:null,is_source_only:null}});
const meta={subscription_type:type,subscription_version:'1'};
const reconnect=(url='wss://eventsub.wss.twitch.tv?fixture=1')=>({session:{id:'socket-a',status:'reconnecting',reconnect_url:url}});
function ack(f,gen,session='socket-a',chatId='sub-a',first){
 let actions=first;
 for(let i=0;i<modTypes.length;i++){if(actions)assert.equal(actions[0].body.type,modTypes[i]);actions=f.c.subscribed(gen,sub(session,'mod-'+i,modTypes[i]));assert.equal(f.c.status().moderationReady,false)}
 assert.equal(actions[0].body.type,type);assert.deepEqual(f.c.subscribed(gen,sub(session,chatId)),[]);assert.equal(f.c.status().state,'connected');assert.equal(f.c.status().moderationReady,true);assert.equal(f.c.status().subscriptionCount,4);f.advance(1)
}
function ready(f){assert.deepEqual(f.c.start(),[{kind:'connect',generation:1,url:'wss://eventsub.wss.twitch.tv/ws'}]);const a=f.send(1,'session_welcome',welcome());assert.equal(a.length,1);assert.deepEqual(a[0],{kind:'subscribe',generation:1,body:{type:modTypes[0],version:'1',condition:{broadcaster_user_id:'123',user_id:'123'},transport:{method:'websocket',session_id:'socket-a'}}});ack(f,1,'socket-a','sub-a',a)}
test('explicit start, welcome, scoped subscription and private intake',()=>{const f=fixture();assert.deepEqual(f.c.snapshot(),[]);ready(f);assert.deepEqual(f.c.start(),[]);f.send(1,'notification',notification(),meta);assert.equal(f.c.snapshot()[0].messageId,'chat-1');assert.equal(f.c.status().buffered,1);assert.deepEqual(f.c.stop(),[{kind:'close',generation:1}]);assert.deepEqual(f.c.snapshot(),[]);assert.equal(f.c.status().state,'stopped');assert.deepEqual(f.c.start(),[])});
test('rejects wrong session, wrong subscription and stale callbacks',()=>{const f=fixture();ready(f);f.send(99,'notification',notification(),meta);f.send(1,'notification',notification(sub('wrong')),meta);f.send(1,'notification',notification(sub('socket-a','wrong')),meta);assert.equal(f.c.snapshot().length,0);assert.deepEqual(f.c.failed(99),[]);assert.equal(f.c.status().state,'connected')});
test('welcome and subscribe deadlines close and back off',()=>{const f=fixture();f.c.start();assert.deepEqual(f.advance(9999),[]);assert.deepEqual(f.advance(1),[{kind:'close',generation:1}]);assert.equal(f.c.status().state,'retry');assert.deepEqual(f.advance(999),[]);assert.equal(f.advance(1)[0].generation,2);f.send(2,'session_welcome',welcome());assert.deepEqual(f.advance(10000),[{kind:'close',generation:2}]);assert.equal(f.c.status().gaps,2)});
test('valid keepalive extends watchdog; expiry closes and retries',()=>{const f=fixture();ready(f);f.advance(8999);f.send(1,'session_keepalive',{});assert.deepEqual(f.advance(9000),[]);assert.deepEqual(f.advance(1000),[]);assert.deepEqual(f.advance(1000),[]);assert.deepEqual(f.advance(500),[{kind:'close',generation:1}]);assert.equal(f.c.status().keepaliveTimeouts,1);assert.equal(f.c.status().state,'retry')});
test('planned handover keeps old socket until welcome and preserves dedupe',()=>{const f=fixture();ready(f);f.send(1,'notification',notification(),meta);const actions=f.send(1,'session_reconnect',reconnect());assert.deepEqual(actions,[{kind:'connect',generation:2,url:'wss://eventsub.wss.twitch.tv?fixture=1'}]);f.send(1,'notification',notification(sub(),'chat-2'),meta);assert.equal(f.c.status().buffered,2);assert.deepEqual(f.send(2,'session_welcome',welcome('socket-b')),[{kind:'close',generation:1}]);f.send(2,'notification',notification(sub('socket-b'),'chat-1'),meta);f.send(1,'notification',notification(sub(),'late'),meta);f.send(2,'notification',notification(sub('socket-b'),'chat-3'),meta);assert.deepEqual(f.c.snapshot().map(x=>x.messageId),['chat-1','chat-2','chat-3']);assert.equal(f.c.status().gaps,0)});
test('unexpected disconnect resubscribes but preserves accepted message IDs',()=>{const f=fixture();ready(f);f.send(1,'notification',notification(),meta);f.c.failed(1);f.advance(1000);f.send(2,'session_welcome',welcome('socket-b'));ack(f,2,'socket-b','sub-b');f.send(2,'notification',notification(sub('socket-b','sub-b')),meta);f.send(2,'notification',notification(sub('socket-b','sub-b'),'new'),meta);assert.deepEqual(f.c.snapshot().map(x=>x.messageId),['new']);assert.equal(f.c.status().gaps,1)});
test('reconnect URLs restricted to exact Twitch secure host',()=>{for(const url of ['ws://eventsub.wss.twitch.tv/ws','wss://evil.test/ws','wss://eventsub.wss.twitch.tv.evil.test/ws','wss://eventsub.wss.twitch.tv@evil.test/ws','wss://user@eventsub.wss.twitch.tv/ws','wss://eventsub.wss.twitch.tv:444/ws','wss://eventsub.wss.twitch.tv/other','wss://eventsub.wss.twitch.tv/ws#x']){const f=fixture();ready(f);const a=f.send(1,'session_reconnect',reconnect(url));assert.deepEqual(a,[{kind:'close',generation:1}]);assert.equal(f.c.status().state,'retry')}});
test('revocation stops both handover sockets and erases buffered data',()=>{const f=fixture();ready(f);f.send(1,'notification',notification(),meta);f.send(1,'session_reconnect',reconnect());const s={...sub(),status:'authorization_revoked'};assert.deepEqual(f.send(1,'revocation',{subscription:s},meta),[{kind:'close',generation:1},{kind:'close',generation:2}]);assert.equal(f.c.status().state,'revoked');assert.deepEqual(f.c.snapshot(),[]);assert.deepEqual(f.advance(60000),[]);assert.deepEqual(f.send(2,'session_welcome',welcome('socket-b')),[])});
test('retry budget is finite and late subscription acknowledgements cannot revive session',()=>{const f=fixture({maxRetries:1});f.c.start();f.c.failed(1);f.advance(1000);f.send(2,'session_welcome',welcome());assert.deepEqual(f.c.failed(2),[{kind:'close',generation:2}]);assert.equal(f.c.status().state,'failed');assert.deepEqual(f.c.subscribed(2,sub()),[]);assert.deepEqual(f.advance(60000),[])});
test('invalid acknowledgement and fatal authorization loss fail safely',()=>{const f=fixture();f.c.start();f.send(1,'session_welcome',welcome());assert.deepEqual(f.c.subscribed(1,sub('wrong')),[{kind:'close',generation:1}]);assert.equal(f.c.status().state,'retry');f.advance(1000);assert.deepEqual(f.c.failed(2,{fatal:true}),[{kind:'close',generation:2}]);assert.equal(f.c.status().state,'failed');assert.deepEqual(f.c.snapshot(),[])});
test('handover timeout enters bounded fresh reconnect; stop cancels pending generation',()=>{const f=fixture();ready(f);f.send(1,'session_reconnect',reconnect());assert.deepEqual(f.advance(30000),[{kind:'close',generation:1},{kind:'close',generation:2}]);f.advance(1000);assert.deepEqual(f.c.stop(),[{kind:'close',generation:3}]);assert.deepEqual(f.send(3,'session_welcome',welcome()),[]);assert.deepEqual(f.advance(60000),[])});
const moderation=(kind,event={},session='socket-a',index=modTypes.indexOf(kind))=>({subscription:sub(session,'mod-'+index,kind),event:{broadcaster_user_id:'123',...event}});
const emitMod=(f,kind,event={},extra={})=>f.send(1,'notification',moderation(kind,event),{subscription_type:kind,subscription_version:'1',...extra});
test('all four acknowledgements are required; known early moderation preserves deletion tombstone',()=>{const f=fixture();f.c.start();f.send(1,'session_welcome',welcome());for(let i=0;i<3;i++)f.c.subscribed(1,sub('socket-a','mod-'+i,modTypes[i]));assert.equal(f.c.status().moderationReady,false);assert.deepEqual(f.c.snapshot(),[]);emitMod(f,modTypes[2],{message_id:'chat-1',target_user_id:'456'});f.c.subscribed(1,sub());f.advance(1);f.send(1,'notification',notification(),meta);assert.deepEqual(f.c.snapshot(),[]);assert.equal(f.c.status().moderationReady,true);assert.equal(f.c.status().suppressed,1)});
test('delete removes displayed message and suppresses later arrival; wrong subscription cannot remove',()=>{const f=fixture();ready(f);f.send(1,'notification',notification(),meta);f.send(1,'notification',moderation(modTypes[2],{message_id:'chat-1',target_user_id:'456'},'socket-a',99),{subscription_type:modTypes[2],subscription_version:'1'});assert.equal(f.c.snapshot().length,1);emitMod(f,modTypes[2],{message_id:'chat-1',target_user_id:'456'});assert.deepEqual(f.c.snapshot(),[]);emitMod(f,modTypes[2],{message_id:'future',target_user_id:'456'});f.advance(1);f.send(1,'notification',notification(sub(),'future'),meta);assert.deepEqual(f.c.snapshot(),[]);assert.equal(f.c.status().moderatedRemoved,1);assert.equal(f.c.status().suppressed,1)});
test('clear-user removes only target and suppresses messages at/before clear timestamp',()=>{const f=fixture();ready(f);f.send(1,'notification',notification(),meta);const other=notification(sub(),'other');other.event.chatter_user_id='789';f.send(1,'notification',other,meta);emitMod(f,modTypes[1],{target_user_id:'456'});assert.deepEqual(f.c.snapshot().map(x=>x.messageId),['other']);f.send(1,'notification',notification(sub(),'old'),meta);assert.deepEqual(f.c.snapshot().map(x=>x.messageId),['other']);f.advance(1);f.send(1,'notification',notification(sub(),'new'),meta);assert.deepEqual(f.c.snapshot().map(x=>x.messageId),['other','new'])});
test('full clear empties buffer, rejects delayed frames and duplicate notice cannot clear newer text',()=>{const f=fixture();ready(f);f.send(1,'notification',notification(),meta);const at='2026-12-12T20:00:00.001Z';emitMod(f,modTypes[0],{},{message_id:'clear-1',message_timestamp:at});assert.deepEqual(f.c.snapshot(),[]);f.advance(1);f.send(1,'notification',notification(sub(),'old'),{...meta,message_timestamp:at});f.send(1,'notification',notification(sub(),'new'),meta);emitMod(f,modTypes[0],{},{message_id:'clear-1',message_timestamp:at});assert.deepEqual(f.c.snapshot().map(x=>x.messageId),['new'])});
test('revocation of any moderation subscription or malformed bound notification fails closed',()=>{for(const malformed of [false,true]){const f=fixture();ready(f);f.send(1,'notification',notification(),meta);const kind=modTypes[2],payload=moderation(kind,malformed?{}:{target_user_id:'456',message_id:'chat-1'});if(!malformed)payload.subscription.status='authorization_revoked';const actions=f.send(1,malformed?'notification':'revocation',payload,{subscription_type:kind,subscription_version:'1'});assert.deepEqual(actions,[{kind:'close',generation:1}]);assert.equal(f.c.status().moderationReady,false);assert.equal(f.c.status().state,malformed?'failed':'revoked');assert.deepEqual(f.c.snapshot(),[])}});
test('unconfirmed moderation notification or a wrong acknowledgement type cannot establish readiness',()=>{const f=fixture();f.c.start();f.send(1,'session_welcome',welcome());const a=emitMod(f,modTypes[0]);assert.deepEqual(a,[{kind:'close',generation:1}]);assert.equal(f.c.status().state,'failed');assert.equal(f.c.status().moderationReady,false);assert.deepEqual(f.c.snapshot(),[]);const g=fixture();g.c.start();g.send(1,'session_welcome',welcome());assert.deepEqual(g.c.subscribed(1,sub()),[{kind:'close',generation:1}]);assert.equal(g.c.status().state,'retry')});
test('fresh reconnect clears stale buffer immediately and rejects messages before readiness',()=>{const f=fixture();ready(f);f.send(1,'notification',notification(),meta);f.c.failed(1);assert.deepEqual(f.c.snapshot(),[]);assert.equal(f.c.status().moderationReady,false);f.advance(1000);f.send(2,'session_welcome',welcome('socket-b'));ack(f,2,'socket-b','sub-b');f.send(2,'notification',notification(sub('socket-b','sub-b'),'old'),{...meta,message_timestamp:'2026-12-12T20:00:00.001Z'});assert.deepEqual(f.c.snapshot(),[])});
test('unreadable, oversized or unrecognized frame cannot leave a possibly unmoderated visible buffer',()=>{for(const raw of ['bad-json','x'.repeat(65537),'null',JSON.stringify({metadata:{message_type:'unsupported'}})]){const f=fixture();ready(f);f.send(1,'notification',notification(),meta);assert.deepEqual(f.c.receive(1,raw),[{kind:'close',generation:1}]);assert.equal(f.c.status().moderationReady,false);assert.equal(f.c.status().moderationFailure,'unreadable-eventsub-frame');assert.deepEqual(f.c.snapshot(),[])}});

test('audience observer receives only accepted messages and moderation once, loss synchronously',()=>{const events=[],f=fixture({onEvent:e=>events.push(e)});ready(f);f.send(1,'notification',notification(),meta);f.send(1,'notification',notification(),meta);assert.equal(events.filter(e=>e.kind==='message').length,1);emitMod(f,modTypes[2],{message_id:'chat-1',target_user_id:'456'},{message_id:'del-1'});emitMod(f,modTypes[2],{message_id:'chat-1',target_user_id:'456'},{message_id:'del-1'});assert.equal(events.filter(e=>e.kind==='moderation').length,1);f.c.failed(1);assert.equal(events.at(-1).kind,'loss');});
test('an idle keepalive arriving just after the advertised interval preserves the private feed',()=>{
 const f=fixture();ready(f);f.send(1,'notification',notification(),meta);
 assert.deepEqual(f.advance(10149),[],'Grace for a keepalive sent at the idle boundary');
 f.send(1,'session_keepalive',{});
 f.send(1,'notification',notification(sub(),'after-keepalive'),meta);
 assert.deepEqual(f.c.snapshot().map(e=>e.messageId),['chat-1','after-keepalive']);
 assert.equal(f.c.status().gaps,0);
 f.send(1,'notification',notification(sub(),'after-keepalive'),meta);
 assert.equal(f.c.status().chatNotifications,3);
 assert.equal(f.c.status().rejectedNotifications,1);
});
test('a watchdog callback delayed by host scheduling allows one turn for the already-queued keepalive',()=>{
 const f=fixture();ready(f);f.send(1,'notification',notification(),meta);
 // No timer or socket callbacks reached JS for 13 s; Twitch sent its heartbeat
 // at 10 s. The watchdog job executes before the queued socket delivery.
 f.jump(13000);
 assert.deepEqual(f.c.tick(),[]);
 f.send(1,'session_keepalive',{},{message_timestamp:new Date(T+10001).toISOString()});
 f.send(1,'notification',notification(sub(),'after-stall'),meta);
 assert.deepEqual(f.c.snapshot().map(x=>x.messageId),['chat-1','after-stall']);
 assert.equal(f.c.status().keepaliveTimeouts,0);
});
test('a stable established session replenishes the retry budget after real connection losses',()=>{
 const f=fixture({maxRetries:1});ready(f);f.c.failed(1);f.advance(1000);f.send(2,'session_welcome',welcome('socket-b'));ack(f,2,'socket-b','sub-b');
 for(let i=0;i<7;i++){f.advance(9900);f.send(2,'session_keepalive',{});}
 f.c.failed(2);
 assert.equal(f.c.status().state,'retry');assert.equal(f.c.status().gaps,2);
 f.advance(1000);f.c.failed(3);
 assert.equal(f.c.status().state,'failed','A rapid second failure still exhausts the bounded retry budget');
});
test('a stale keepalive cannot turn a scheduler grace window into an indefinite connected state',()=>{
 const f=fixture();ready(f);
 f.send(1,'session_keepalive',{});f.jump(14500);
 assert.deepEqual(f.c.tick(),[]);
 f.send(1,'session_keepalive',{},{message_timestamp:new Date(T+1).toISOString()});
 assert.equal(f.c.status().keepalivesSeen,1);
 assert.deepEqual(f.advance(1250),[{kind:'close',generation:1}]);
 assert.equal(f.c.status().keepaliveTimeouts,1);
 assert.equal(f.c.status().watchdogDeferrals,1);
});

test('receipt counters distinguish unbound and stale frames from accepted notifications without exposing text',()=>{
 const f=fixture();ready(f);
 f.send(1,'notification',notification(sub('wrong')),meta);
 f.send(1,'notification',notification(),{...meta,message_timestamp:'2000-01-01T00:00:00Z'});
 f.send(1,'notification',notification(),meta);
 const s=f.c.status();
 assert.equal(s.rawChatNotifications,3);assert.equal(s.unboundChatNotifications,1);
 assert.equal(s.staleChatNotifications,1);assert.equal(s.chatNotifications,1);
 assert.equal(f.c.snapshot().length,1);assert.ok(!JSON.stringify(s).includes('fixture'));
});

test('opaque Twitch envelope ID and RFC3339 offset/nanoseconds pass the same authenticated admission and deduplication',()=>{
 const f=fixture();ready(f);
 const metadata={...meta,message_id:'AQID+opaque/id=42:notification',message_timestamp:'2026-12-12T15:00:00.070000001-05:00'};
 const payload=notification();
 // Use a current timestamp in the fixture clock, with the same UTC instant.
 f.advance(70);
 f.send(1,'notification',payload,metadata);
 assert.equal(f.c.snapshot().length,1);assert.equal(f.c.status().acceptedChatNotifications,1);
 f.send(1,'notification',payload,metadata);assert.equal(f.c.status().acceptedChatNotifications,1);
 f.send(1,'notification',notification(sub(),'bad-id'),{...metadata,message_id:'invalid\ncontrol'});
 f.send(1,'notification',notification(sub(),'bad-time'),{...metadata,message_id:'valid',message_timestamp:'2026-02-30T20:00:00Z'});
 f.send(1,'notification',notification(sub(),'future'),{...metadata,message_id:'future',message_timestamp:'2026-12-13T20:00:00Z'});
 assert.equal(f.c.status().chatRejections['invalid-envelope-id'],1);
 assert.equal(f.c.status().chatRejections['invalid-envelope-timestamp'],1);
 assert.equal(f.c.status().chatRejections['future-envelope'],1);
 assert.equal(f.c.snapshot().length,1);
});
