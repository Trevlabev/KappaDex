// KD-09B2 protocol coordinator. No socket, HTTP, token, timer, or project I/O.
// A private, explicitly authorized transport must execute returned actions and
// report callbacks with their original generation. Never expose actions to UI.
import {createTwitchChatIntake} from './twitch-chat.mjs';
const TYPE='channel.chat.message';
const URL_BASE='wss://eventsub.wss.twitch.tv/ws';
const uid=v=>typeof v==='string'&&/^\d{1,30}$/.test(v);
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
const sessionId=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,256}$/.test(v);
const seconds=v=>Number.isInteger(v)&&v>=10&&v<=600;
const fresh=(v,now)=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/.test(v)&&Number.isFinite(Date.parse(v))&&Date.parse(v)>=now-600000&&Date.parse(v)<=now+30000;
function safeReconnect(value){
  if(typeof value!=='string'||value.length>4096||/[\s\\]/u.test(value))return false;
  try{const u=new URL(value);return u.protocol==='wss:'&&u.hostname==='eventsub.wss.twitch.tv'&&!u.port&&!u.username&&!u.password&&!u.hash&&['/','/ws'].includes(u.pathname)}catch{return false}
}
export function createEventSubLifecycle({readerId,broadcasterId=readerId,clock=()=>performance.now(),wallNow=Date.now,maxRetries=3}={}){
  if(!uid(readerId)||!uid(broadcasterId)||typeof clock!=='function'||typeof wallNow!=='function'||!Number.isInteger(maxRetries)||maxRetries<0||maxRetries>5)throw new TypeError('Invalid EventSub configuration');
  let state='idle',active=null,pending=null,intake=null,subscription=null,generation=0,retries=0,gaps=0,retryAt=0;
  const closeAction=s=>({kind:'close',generation:s.generation});
  function closeSockets(){const actions=[active,pending].filter(Boolean).map(closeAction);active=null;pending=null;subscription=null;return actions}
  function finish(next){const actions=closeSockets();intake?.close();intake=null;retryAt=0;state=next;return actions}
  function connect(url,transfer=false){pending={generation:++generation,transfer,deadline:clock()+(transfer?30000:10000)};state=transfer?'handover':'connecting';return [{kind:'connect',generation,url}]}
  function retry(){const actions=closeSockets();gaps++;if(retries>=maxRetries)return [...actions,...finish('failed')];retryAt=clock()+Math.min(30000,1000*2**retries++);state='retry';return actions}
  function start(){return state==='idle'?connect(URL_BASE):[]}
  function stop(){return state==='stopped'?[]:finish('stopped')}
  function tick(){const t=clock();if(state==='retry'&&t>=retryAt)return connect(URL_BASE);if(pending&&t>=pending.deadline)return retry();if(active&&state==='connected'&&t>=active.deadline)return retry();return []}
  function matches(s,session){return id(s?.id)&&s.type===TYPE&&s.version==='1'&&s.condition?.broadcaster_user_id===broadcasterId&&s.condition?.user_id===readerId&&s.transport?.method==='websocket'&&s.transport.session_id===session}
  function subscribed(gen,s){const actions=tick();if(state!=='subscribing'||!pending||pending.generation!==gen)return actions;
    if(!matches(s,pending.sessionId)||s.status!=='enabled')return [...actions,...retry()];
    subscription=s.id;if(intake)intake.rebind(subscription);else intake=createTwitchChatIntake({readerId,broadcasterId,subscriptionId:subscription,now:wallNow});
    active={...pending,deadline:clock()+pending.keepaliveMs};pending=null;state='connected';return actions
  }
  function failed(gen,{fatal=false}={}){if(![active,pending].some(s=>s?.generation===gen))return [];return fatal?finish('failed'):retry()}
  function receive(gen,raw){const actions=tick();const socket=[active,pending].find(s=>s?.generation===gen);if(!socket)return actions;
    if(typeof raw!=='string'||raw.length>65536||Buffer.byteLength(raw,'utf8')>65536)return actions;
    let obj;try{obj=JSON.parse(raw)}catch{return actions}const m=obj?.metadata,p=obj?.payload;
    if(!id(m?.message_id)||!fresh(m.message_timestamp,wallNow()))return actions;
    if(m.message_type==='session_welcome'&&socket===pending&&['connecting','handover'].includes(state)){
      const s=p?.session;if(!sessionId(s?.id)||s.status!=='connected'||!seconds(s.keepalive_timeout_seconds))return [...actions,...retry()];
      socket.sessionId=s.id;socket.keepaliveMs=s.keepalive_timeout_seconds*1000;
      if(socket.transfer){const old=active;active={...socket,deadline:clock()+socket.keepaliveMs};pending=null;state='connected';return [...actions,closeAction(old)]}
      socket.deadline=clock()+Math.min(10000,socket.keepaliveMs);state='subscribing';return [...actions,{kind:'subscribe',generation:gen,body:{type:TYPE,version:'1',condition:{broadcaster_user_id:broadcasterId,user_id:readerId},transport:{method:'websocket',session_id:s.id}}}]
    }
    if(socket!==active){if(state==='subscribing'&&m.message_type==='notification')gaps++;return actions}
    if(m.message_type==='session_keepalive'){socket.deadline=clock()+socket.keepaliveMs;return actions}
    if(m.message_type==='session_reconnect'&&state==='connected'){
      const s=p?.session;if(s?.id!==socket.sessionId||s.status!=='reconnecting'||!safeReconnect(s.reconnect_url))return [...actions,...retry()];
      return [...actions,...connect(s.reconnect_url,true)]
    }
    const sub=p?.subscription;if(!matches(sub,socket.sessionId)||sub.id!==subscription||m.subscription_type!==TYPE||m.subscription_version!=='1')return actions;
    if(m.message_type==='revocation')return [...actions,...finish('revoked')];
    if(m.message_type==='notification'&&sub.status==='enabled'){socket.deadline=clock()+socket.keepaliveMs;intake.ingest(raw)}
    return actions
  }
  return Object.freeze({start,stop,tick,receive,subscribed,failed,snapshot:()=>intake?.snapshot()??[],status:()=>({state,retries,gaps,buffered:intake?.status().size??0,dropped:intake?.status().dropped??0})});
}
