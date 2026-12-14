// Browser adapter for the same audience engine used by Desktop. A Web Lock owns
// the authorization and live chat session in exactly one editor tab. Receivers
// request only a redacted, explicitly enabled program projection over an
// ephemeral same-origin BroadcastChannel. No OAuth credentials or chat history
// are persisted or relayed to another tab.
import {createBrowserTwitchSession,PUBLIC_TWITCH_CLIENT_ID} from './twitch-browser-session.mjs';
import {createTwitchAudience} from './twitch-audience.mjs';
import {parseAudienceProgram} from './twitch-panel.mjs';
const PROGRAM='kappadex-twitch-program-v1';
const LOCK='kappadex-twitch-editor-v1';
const requestId=()=>crypto.randomUUID();
const validId=v=>typeof v==='string'&&/^[a-f0-9-]{36}$/i.test(v);
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export function createBrowserTwitchApi({clientId=PUBLIC_TWITCH_CLIENT_ID,redirectUri=new URL('../twitch-auth.html',import.meta.url).href,network=globalThis.fetch,channel=globalThis.BroadcastChannel?name=>new BroadcastChannel(name):null,locks=globalThis.navigator?.locks,openSocket=globalThis.WebSocket?url=>new WebSocket(url):null,sessionFactory=createBrowserTwitchSession,audienceFactory=createTwitchAudience,listen=(fn)=>globalThis.addEventListener?.('pagehide',fn),timeout=600}={}){
 const session=sessionFactory({clientId,redirectUri,request:network,channel});
 const audience=audienceFactory({session,clientId,request:network,openSocket});
 const supported=!!(channel&&locks?.request&&openSocket&&globalThis.crypto?.subtle);
 let owner=false,disposed=false,acquiring=null,release=null,programChannel=null,generation=0,notice='',validationTimer=null;
 function status(){const s=session.status();return {...s,configured:supported&&s.configured,message:!supported?'Browser Twitch requires a secure context, WebSocket, BroadcastChannel and Web Locks. Try a current browser or Desktop.':notice||s.message}}
 function project(){return parseAudienceProgram(audience.program())}
 function relinquish(){owner=false;if(validationTimer!==null){clearInterval(validationTimer);validationTimer=null}programChannel?.close();programChannel=null;const r=release;release=null;r?.()}
 function stop(){generation++;audience.stop();session.disconnect();relinquish();notice='';return status()}
 function reconcile(){const s=session.status();if(owner&&s.state!=='connected'&&s.state!=='pending'&&!s.busy){audience.stop();relinquish()}return status()}
 function acquire(){if(owner)return Promise.resolve(true);if(acquiring)return acquiring;const g=generation;acquiring=new Promise(resolve=>{try{void locks.request(LOCK,{mode:'exclusive',ifAvailable:true},async lock=>{if(!lock||disposed||generation!==g){resolve(false);return}try{programChannel=channel(PROGRAM);owner=true;validationTimer=setInterval(()=>{if(owner)void session.validate().then(reconcile)},60000);validationTimer?.unref?.();programChannel.onmessage=e=>{if(!owner||e.data?.kind!=='request'||!validId(e.data.id))return;const result=project();if(owner)programChannel.postMessage({kind:'program',id:e.data.id,value:result});reconcile()};await new Promise(done=>{release=done;resolve(true)})}catch{relinquish();resolve(false)}}).catch(()=>resolve(false))}catch{resolve(false)}}).finally(()=>{acquiring=null});return acquiring}
 async function readProgram(signal){if(signal?.aborted)throw Error('Canceled');if(owner)return project();if(!supported||disposed)return parseAudienceProgram(null);
  // An absent editor is normal. Each request receives only a fresh reply to its
  // unique nonce; no cached output survives a stopped tab or lost connection.
  return new Promise(resolve=>{const ch=channel(PROGRAM),id=requestId();let settled=false;const finish=value=>{if(settled)return;settled=true;clearTimeout(timer);signal?.removeEventListener('abort',cancel);ch.close();resolve(parseAudienceProgram(value))};const cancel=()=>finish(null);const timer=setTimeout(cancel,timeout);signal?.addEventListener('abort',cancel,{once:true});ch.onmessage=e=>{if(e.data?.kind==='program'&&e.data.id===id)finish(e.data.value)};try{ch.postMessage({kind:'request',id})}catch{cancel()}})
 }
 function body(options,max=2048){if(typeof options.body!=='string'||options.body.length>max)throw Error('Invalid audience request');const v=JSON.parse(options.body);if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Invalid audience request');return v}
 async function request(path,options={}){
  if(disposed)return json({error:'Editor closed'},503);if(options.signal?.aborted)return json({error:'Canceled'},409);
  const method=options.method||'GET';
  try{
   if(method==='GET'&&path==='/api/twitch/program')return json(await readProgram(options.signal));
   if(method==='GET'&&path==='/api/twitch/status'){if(owner)await session.validate();return json(reconcile())}
   if(method!=='POST'||options.headers?.['Content-Type']!=='application/json')return json({error:'JSON request required'},400);
   const v=body(options),keys=Object.keys(v).sort().join(',');
   if(path==='/api/twitch/start'&&keys===''){
    if(!supported)return json(status());const g=generation;notice='';if(!await acquire()){notice='Twitch is already connected or being set up in another KappaDex tab. Disconnect there first.';return json(status())}
    if(g!==generation||options.signal?.aborted||disposed){relinquish();return json(status())}await session.start();return json(reconcile())
   }
   if(path==='/api/twitch/disconnect'&&keys==='')return json(stop());
   if(path==='/api/twitch/check'&&keys===''){if(owner)await session.check();return json(reconcile())}
   if(!owner)return json({error:'Connect Twitch in this editor first'},409);
   if(path.startsWith('/api/twitch/chat/')&&keys===''){
    const action=path.split('/').pop();if(['start','stop','snapshot'].includes(action))return json(audience[action]());
   }
   if(path.startsWith('/api/twitch/audience/')){
    const action=path.split('/').pop(),expected=action==='poll-open'?'options,question':action==='hide'?'messageId':'';
    if(!['status','chat-enable','chat-disable','hide','poll-open','poll-close','poll-show','poll-hide','poll-reset','highlights-enable','highlights-disable','highlights-clear'].includes(action)||keys!==expected||action==='hide'&&(typeof v.messageId!=='string'||!(/^[A-Za-z0-9_-]{1,128}$/).test(v.messageId)))return json({error:'Invalid audience request'},400);
    try{return json(audience.action(action,v))}catch(e){return json({error:typeof e?.message==='string'&&e.message.length<=160?e.message:'Audience action rejected'},409)}
   }
   return json({error:'Unknown Twitch action'},404)
  }catch{return json({error:'Twitch action unavailable. Check setup and retry.'},409)}
 }
 function dispose(){disposed=true;stop()}
 listen(dispose);return Object.freeze({request,dispose});
}
let instance;
export function browserTwitchRequest(path,options){instance??=createBrowserTwitchApi();return instance.request(path,options)}
