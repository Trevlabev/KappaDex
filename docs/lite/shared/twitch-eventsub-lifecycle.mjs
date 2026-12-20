// KD-09B2 protocol coordinator. No socket, HTTP, token, timer, or project I/O.
// A private, explicitly authorized transport must execute returned actions and
// report callbacks with their original generation. Never expose actions to UI.
import {createTwitchChatIntake} from './twitch-chat.mjs';
const TYPE='channel.chat.message';
const TYPES=Object.freeze(['channel.chat.clear','channel.chat.clear_user_messages','channel.chat.message_delete',TYPE]);
const URL_BASE='wss://eventsub.wss.twitch.tv/ws';
const uid=v=>typeof v==='string'&&/^\d{1,30}$/.test(v);
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
const sessionId=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,256}$/.test(v);
// Twitch can send the idle keepalive at the advertised interval. Allow bounded
// transit and scheduling jitter on established sockets, not during setup.
const KEEPALIVE_GRACE_MS=1500;
const nextDeadline=(now,ms)=>now+ms+KEEPALIVE_GRACE_MS;
const seconds=v=>Number.isInteger(v)&&v>=10&&v<=600;
const fresh=(v,now)=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/.test(v)&&Number.isFinite(Date.parse(v))&&Date.parse(v)>=now-600000&&Date.parse(v)<=now+30000;
function safeReconnect(value){
  if(typeof value!=='string'||value.length>4096||/[\s\\]/u.test(value))return false;
  try{const u=new URL(value);return u.protocol==='wss:'&&u.hostname==='eventsub.wss.twitch.tv'&&!u.port&&!u.username&&!u.password&&!u.hash&&['/','/ws'].includes(u.pathname)}catch{return false}
}
export function createEventSubLifecycle({readerId,broadcasterId=readerId,clock=()=>performance.now(),wallNow=Date.now,maxRetries=3,onEvent=()=>{}}={}){
  if(!uid(readerId)||!uid(broadcasterId)||typeof clock!=='function'||typeof wallNow!=='function'||!Number.isInteger(maxRetries)||maxRetries<0||maxRetries>5)throw new TypeError('Invalid EventSub configuration');
  let state='idle',active=null,pending=null,intake=null,subscriptions=new Map(),generation=0,retries=0,gaps=0,retryAt=0,moderationFailure=null,keepaliveTimeouts=0,chatNotifications=0,rejectedNotifications=0;
  const closeAction=s=>({kind:'close',generation:s.generation});
  function closeSockets(){const actions=[active,pending].filter(Boolean).map(closeAction);active=null;pending=null;subscriptions.clear();return actions}
  function finish(next){onEvent({kind:'loss'});const actions=closeSockets();intake?.close();intake=null;retryAt=0;state=next;return actions}
  function connect(url,transfer=false){pending={generation:++generation,transfer,deadline:clock()+(transfer?30000:10000)};state=transfer?'handover':'connecting';return [{kind:'connect',generation,url}]}
  function retry(){onEvent({kind:'loss'});const actions=closeSockets();intake?.resetForGap(wallNow());gaps++;if(retries>=maxRetries)return [...actions,...finish('failed')];retryAt=clock()+Math.min(30000,1000*2**retries++);state='retry';return actions}
  function start(){return state==='idle'?connect(URL_BASE):[]}
  function stop(){return state==='stopped'?[]:finish('stopped')}
  function tick(){const t=clock();if(state==='retry'&&t>=retryAt)return connect(URL_BASE);if(pending&&t>=pending.deadline)return retry();if(active&&state==='connected'&&t>=active.deadline){keepaliveTimeouts++;return retry()}return []}
  function matches(s,session,type){return id(s?.id)&&TYPES.includes(type)&&s.type===type&&s.version==='1'&&s.condition?.broadcaster_user_id===broadcasterId&&s.condition?.user_id===readerId&&s.transport?.method==='websocket'&&s.transport.session_id===session}
  function subscribeAction(socket){const type=TYPES[subscriptions.size];return {kind:'subscribe',generation:socket.generation,body:{type,version:'1',condition:{broadcaster_user_id:broadcasterId,user_id:readerId},transport:{method:'websocket',session_id:socket.sessionId}}}}
  function subscribed(gen,s){const actions=tick();if(state!=='subscribing'||!pending||pending.generation!==gen)return actions;
    const type=TYPES[subscriptions.size];if(!matches(s,pending.sessionId,type)||s.status!=='enabled'||[...subscriptions.values()].includes(s.id))return [...actions,...retry()];
    subscriptions.set(type,s.id);
    if(!intake)intake=createTwitchChatIntake({readerId,broadcasterId,subscriptionId:s.id,now:wallNow});
    if(subscriptions.size<TYPES.length){pending.deadline=clock()+Math.min(10000,pending.keepaliveMs);return [...actions,subscribeAction(pending)]}
    intake.rebind(s.id);
    intake.resetForGap(wallNow());active={...pending,deadline:nextDeadline(clock(),pending.keepaliveMs)};pending=null;state='connected';moderationFailure=null;return actions
  }
  function failed(gen,{fatal=false}={}){if(![active,pending].some(s=>s?.generation===gen))return [];return fatal?finish('failed'):retry()}
  function receive(gen,raw){const actions=tick();const socket=[active,pending].find(s=>s?.generation===gen);if(!socket)return actions;
    const malformed=()=>{moderationFailure='unreadable-eventsub-frame';return [...actions,...finish('failed')]};
    if(typeof raw!=='string'||raw.length>65536||new TextEncoder().encode(raw).byteLength>65536)return malformed();
    let obj;try{obj=JSON.parse(raw)}catch{return malformed()}const m=obj?.metadata,p=obj?.payload;
    if(!m||typeof m!=='object'||!['session_welcome','session_keepalive','session_reconnect','notification','revocation'].includes(m.message_type))return malformed();
    const type=m?.subscription_type,sub=p?.subscription;
    const bound=matches(sub,socket.sessionId,type)&&subscriptions.get(type)===sub.id&&m.subscription_version==='1',boundModeration=type!==TYPE&&bound&&m.message_type==='notification';
    if(!id(m?.message_id)||!fresh(m.message_timestamp,wallNow())){
      if(boundModeration||bound&&m.message_type==='revocation'){moderationFailure='invalid-moderation-frame';return [...actions,...finish('failed')]}
      return actions
    }
    if(m.message_type==='session_welcome'&&socket===pending&&['connecting','handover'].includes(state)){
      const s=p?.session;if(!sessionId(s?.id)||s.status!=='connected'||!seconds(s.keepalive_timeout_seconds))return [...actions,...retry()];
      socket.sessionId=s.id;socket.keepaliveMs=s.keepalive_timeout_seconds*1000;
      if(socket.transfer){const old=active;active={...socket,deadline:nextDeadline(clock(),socket.keepaliveMs)};pending=null;state='connected';return [...actions,closeAction(old)]}
      socket.deadline=clock()+Math.min(10000,socket.keepaliveMs);state='subscribing';return [...actions,subscribeAction(socket)]
    }
    if(boundModeration&&sub.status!=='enabled'){moderationFailure='invalid-moderation-status';return [...actions,...finish('failed')]}
    if(socket!==active){
      if(state==='subscribing'&&m.message_type==='revocation'&&matches(p?.subscription,socket.sessionId,m.subscription_type)&&subscriptions.get(m.subscription_type)===p.subscription.id&&m.subscription_version==='1')return [...actions,...finish('revoked')];
      // No chat is exposed during partial subscriptions; the final readiness watermark rejects older frames.
      if(state==='subscribing'&&m.message_type==='notification'){
        if(boundModeration){const result=intake.moderate(type,p.event,m.message_timestamp,m.message_id);if(!result.accepted){moderationFailure=result.reason;return [...actions,...finish('failed')]}}
        else if(type!==TYPE&&matches(sub,socket.sessionId,type)){moderationFailure='unconfirmed-moderation-subscription';return [...actions,...finish('failed')]}
        else gaps++;
      }
      return actions
    }
    if(m.message_type==='session_keepalive'){socket.deadline=nextDeadline(clock(),socket.keepaliveMs);return actions}
    if(m.message_type==='session_reconnect'&&state==='connected'){
      const s=p?.session;if(s?.id!==socket.sessionId||s.status!=='reconnecting'||!safeReconnect(s.reconnect_url))return [...actions,...retry()];
      return [...actions,...connect(s.reconnect_url,true)]
    }
    if(!matches(sub,socket.sessionId,type)||sub.id!==subscriptions.get(type)||m.subscription_version!=='1')return actions;
    if(m.message_type==='revocation')return [...actions,...finish('revoked')];
    if(m.message_type==='notification'&&sub.status==='enabled'){
      socket.deadline=nextDeadline(clock(),socket.keepaliveMs);
      if(type===TYPE){chatNotifications++;const result=intake.ingest(raw);if(!result.accepted)rejectedNotifications++;if(result.accepted)onEvent({kind:'message',entry:result.entry});else if(result.reason==='dedupe-capacity'){moderationFailure=result.reason;return [...actions,...finish('failed')]}}
      else {const result=intake.moderate(type,p.event,m.message_timestamp,m.message_id);if(!result.accepted){moderationFailure=result.reason;return [...actions,...finish('failed')]}if(!result.duplicate)onEvent({kind:'moderation',type,messageId:p.event.message_id,viewerId:p.event.target_user_id})}
    }
    return actions
  }
  return Object.freeze({start,stop,tick,receive,subscribed,failed,snapshot:()=>state==='connected'||state==='handover'?intake?.snapshot()??[]:[],status:()=>({state,retries,gaps,keepaliveTimeouts,chatNotifications,rejectedNotifications,moderationReady:state==='connected'||state==='handover',moderationFailure,subscriptionCount:subscriptions.size,buffered:intake?.status().size??0,dropped:intake?.status().dropped??0,...(intake?.moderationStatus()??{moderatedRemoved:0,suppressed:0})})});
}
