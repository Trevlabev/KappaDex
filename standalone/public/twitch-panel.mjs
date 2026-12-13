// Desktop operator-only account and private chat view. No project, overlay or storage writes.
const ACTIVE=new Set(['connecting','subscribing','connected','handover','retry']);
const STATES=new Set(['idle','stopped','failed','revoked','connecting','subscribing','connected','handover','retry']);
const empty=(state='idle')=>({supported:null,state,buffered:0,dropped:0,gaps:0,retries:0,lastFailure:null,moderationReady:false,moderationFailure:null,subscriptionCount:0,moderatedRemoved:0,suppressed:0});
const number=v=>Number.isSafeInteger(v)&&v>=0?v:0;
const statusFields=s=>{if(typeof s?.supported!=='boolean'||!STATES.has(s.state))throw Error('Invalid chat status');return {supported:s.supported,state:s.state,buffered:number(s.buffered),dropped:number(s.dropped),gaps:number(s.gaps),retries:number(s.retries),lastFailure:typeof s.lastFailure==='string'?s.lastFailure.slice(0,80):null,moderationReady:s.moderationReady===true&&s.subscriptionCount===4,moderationFailure:typeof s.moderationFailure==='string'?s.moderationFailure.slice(0,80):null,subscriptionCount:Math.min(4,number(s.subscriptionCount)),moderatedRemoved:number(s.moderatedRemoved),suppressed:number(s.suppressed)}};
const messagesFields=rows=>{if(!Array.isArray(rows)||rows.length>100)throw Error('Invalid chat buffer');return rows.filter(m=>typeof m?.messageId==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(m.messageId)&&typeof m.displayName==='string'&&m.displayName.length<=100&&typeof m.text==='string'&&m.text.length<=2000&&typeof m.timestamp==='string'&&m.timestamp.length<=40).map(m=>({messageId:m.messageId,displayName:m.displayName,text:m.text,timestamp:m.timestamp}))};
export function createPrivateChatReader({request=globalThis.fetch,onChange=()=>{}}={}){
 let authorized=false,busy=false,generation=0,operation=null,status=empty(),messages=[],hidden=new Set(),notice='';
 function view(){return {authorized,busy,status:{...status},messages:messages.filter(m=>!hidden.has(m.messageId)).map(m=>({...m})),notice}}
 function notify(){onChange(view())}
 function setAuthorized(value){const next=value===true;if(next===authorized)return;authorized=next;generation++;operation?.abort();operation=null;busy=false;status=empty();messages=[];hidden.clear();notice='';notify()}
 async function action(name){
  if(!authorized||busy||!['start','stop','snapshot'].includes(name)||name==='start'&&(ACTIVE.has(status.state)||status.state==='unavailable'||status.supported===false))return view();
  const g=++generation,c=new AbortController();operation=c;busy=true;notice='';if(name==='stop')messages=[];notify();
  try{const res=await request('/api/twitch/chat/'+name,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',cache:'no-store',signal:AbortSignal.any([c.signal,AbortSignal.timeout(8000)])});if(!res.ok)throw Error('Unavailable');const data=await res.json();if(g!==generation||!authorized)return view();
   status=statusFields(name==='snapshot'?data.status:data);if(name==='snapshot')messages=status.moderationReady&&['connected','handover'].includes(status.state)?messagesFields(data.messages):[];else if(!ACTIVE.has(status.state))messages=[];
   if(!ACTIVE.has(status.state))hidden.clear();
  }catch{if(g===generation){status=empty('unavailable');messages=[];notice='Local chat status unavailable. No messages shown; try Stop chat or refresh.'}}
  finally{if(g===generation){busy=false;operation=null;notify()}}return view()
 }
 function hide(id){if(!messages.some(m=>m.messageId===id))return false;if(hidden.size>=4096&&!hidden.has(id)){notice='Local hide limit reached; stop chat to reset the view.';notify();return false}hidden.add(id);notify();return true}
 return Object.freeze({view,setAuthorized,action,hide});
}
// A single explicit operator request can authorize and then start private chat.
// Reload, cancel, failed authorization and disconnect never implicitly start it.
export function createChatSetupIntent(){
 let requested=false;
 return Object.freeze({begin(){requested=true},cancel(){requested=false},observe(s){if(!requested)return false;if(s?.state==='connected'&&!s.busy){requested=false;return true}if(s?.state!=='pending'&&!s?.busy)requested=false;return false},pending:()=>requested});
}
export function chatSetupPresentation(auth,chat){
 if(!auth)return {label:'Checking…',state:'checking',step:'Checking local Twitch integration.'};
 if(auth.state==='unavailable')return {label:'Unavailable',state:'error',step:'Local connection unavailable. Check KappaDex and reopen Twitch setup.'};
 if(!auth.configured)return {label:'Setup required',state:'error',step:'Twitch public-client registration is required.'};
 if(auth.state==='pending')return {label:'Approve on Twitch',state:'checking',step:'2 · Approve on Twitch, then return here.'};
 if(auth.state!=='connected')return {label:auth.busy?'Connecting…':'Not connected',state:auth.busy?'checking':'idle',step:'1 · Connect your Twitch account.'};
 if(chat.status.moderationReady&&chat.status.subscriptionCount===4&&['connected','handover'].includes(chat.status.state))return {label:'Chat ready',state:'ready',step:'3 · Private chat ready. Open your channel and send a test message; no stream required.'};
 if(chat.busy||ACTIVE.has(chat.status.state))return {label:'Connecting chat…',state:'checking',step:'3 · Connecting private chat ('+chat.status.subscriptionCount+'/4 subscriptions).'};
 if(chat.status.supported===false)return {label:'Chat unavailable',state:'error',step:'3 · This runtime cannot open Twitch chat. Use the current Desktop build.'};
 if(chat.status.state==='unavailable'||['failed','revoked'].includes(chat.status.state)||chat.status.lastFailure||chat.status.moderationFailure)return {label:'Chat needs attention',state:'error',step:'3 · Chat not ready. Check diagnostics, refresh or stop and retry.'};
 return {label:'Account authorized',state:'checking',step:'3 · Select Start chat to enable the private reader.'};
}
export function mountTwitchPanel(){
 const $=id=>document.getElementById(id),status=$('twitch-status'),start=$('twitch-connect'),cancel=$('twitch-disconnect'),link=$('twitch-activate'),code=$('twitch-code'),help=$('twitch-help'),panel=$('twitch-panel');
 if(!status||!start||!cancel||!link||!code||!help||!panel)return;
 let pending=false,inFlight=false,nextCheck=0,authGeneration=0,authRequest=null,nextChat=0,rendered='',auth=null,userCode='',authKind='';const intent=createChatSetupIntent();const copyCode=$('twitch-copy-code'),codeFeedback=$('twitch-code-feedback'),deviceStep=$('twitch-device-step'),channel=$('twitch-test-channel');
 function showProgress(v){const p=chatSetupPresentation(auth,v);$('twitch-setup').dataset.state=p.state;$('twitch-setup-status').textContent=p.label;$('twitch-setup-progress').textContent=p.step;const chip=$('quick-twitch'),label=$('quick-twitch-status');if(chip&&label){chip.dataset.state=p.state;label.textContent=p.label}}
 const section=document.createElement('section');section.id='kd-private-chat';const heading=document.createElement('h4');heading.textContent='Private Twitch chat';const explanation=document.createElement('p');explanation.textContent='Operator-only text feed. Use guided setup or explicitly select Start chat after authorization. Chat is shown only after all four read-only subscriptions are acknowledged. Twitch deletions and clears are applied locally; Hide is local and does not moderate Twitch. Live provider acceptance remains unverified. No chat is published.';
 const state=document.createElement('p');state.id='kd-chat-status';state.setAttribute('role','status');const actions=document.createElement('div');actions.className='actions';const connect=document.createElement('button');connect.type='button';connect.id='kd-chat-start';connect.textContent='Start chat';const stop=document.createElement('button');stop.type='button';stop.id='kd-chat-stop';stop.textContent='Stop chat';const refreshChat=document.createElement('button');refreshChat.type='button';refreshChat.textContent='Refresh chat';actions.append(connect,stop,refreshChat);const rows=document.createElement('div');rows.id='kd-chat-messages';rows.setAttribute('aria-label','Private chat messages');section.append(heading,explanation,state,actions,rows);panel.append(section);
 function renderChat(v){showProgress(v);const s=v.status;connect.disabled=!v.authorized||v.busy||ACTIVE.has(s.state)||s.state==='unavailable'||s.supported===false;stop.disabled=!v.authorized||v.busy||(!ACTIVE.has(s.state)&&s.state!=='unavailable');refreshChat.disabled=!v.authorized||v.busy;const statusText=!v.authorized?'Authorize your Twitch account first.':(s.supported===false?'Chat transport unavailable in this runtime.':s.state+' · '+v.messages.length+' visible · '+s.buffered+' buffered · '+s.dropped+' dropped · '+s.gaps+' connection gaps · '+s.retries+' retries · '+s.subscriptionCount+'/4 subscriptions · '+(s.moderationReady?'Moderation subscribed':'Chat withheld')+' · '+s.moderatedRemoved+' removed · '+s.suppressed+' suppressed')+(s.moderationFailure?' · '+s.moderationFailure:'')+(s.lastFailure?' · '+s.lastFailure:'')+(v.notice?' · '+v.notice:'');if(state.textContent!==statusText)state.textContent=statusText;
  const fingerprint=JSON.stringify(v.messages);if(fingerprint===rendered)return;rendered=fingerprint;rows.replaceChildren();if(!v.messages.length){const p=document.createElement('p');p.textContent='No visible messages.';rows.append(p)}
  for(const m of v.messages){const item=document.createElement('article');item.className='kd-history-row';const copy=document.createElement('div');copy.className='kd-timeline-copy';const name=document.createElement('strong');name.textContent=m.displayName||'Unknown viewer';const text=document.createElement('p');text.textContent=m.text;text.style.overflowWrap='anywhere';const time=document.createElement('small');time.textContent=m.timestamp;copy.append(name,text,time);const hide=document.createElement('button');hide.type='button';hide.textContent='Hide locally';hide.setAttribute('aria-label','Hide message locally from '+(m.displayName||'viewer'));hide.onclick=()=>{if(reader.hide(m.messageId))(rows.querySelector('button')||refreshChat).focus()};item.append(copy,hide);rows.append(item)}
 }
 const reader=createPrivateChatReader({onChange:renderChat});renderChat(reader.view());connect.onclick=()=>void reader.action('start');stop.onclick=()=>void reader.action('stop');refreshChat.onclick=()=>void reader.action('snapshot');
 function render(s){
  auth=s;pending=s.state==='pending';nextCheck=Date.now()+Math.max(pending?1000:5000,(s.retryIn||0)*1000);
  start.disabled=!s.configured||s.busy||pending||s.state==='connected';cancel.disabled=!s.busy&&!pending&&s.state!=='connected';
  link.hidden=!pending;code.hidden=!pending;copyCode.hidden=!pending;deviceStep.hidden=!pending;if(pending){link.href=s.verificationUrl;userCode=s.userCode;code.textContent=s.userCode}else{link.removeAttribute('href');userCode='';code.textContent='';codeFeedback.textContent=''}channel.hidden=s.state!=='connected'||!/^[A-Za-z0-9_]{1,25}$/.test(s.login||'');if(channel.hidden)channel.removeAttribute('href');else channel.href='https://www.twitch.tv/'+s.login;
  const title={unconfigured:'Studio setup required',disconnected:'Not connected',pending:'Waiting for authorization',connected:'Connected as '+s.login}[s.state]||'Unknown';if(status.textContent!==title)status.textContent=title;
  help.textContent=s.state==='unconfigured'?'A registered GreenKappa Labs Twitch public-client ID must be configured in the application runtime. No streamer token is required.':s.message||'Connect your channel using Twitch. The guided Connect Twitch & start chat action enables only private chat.';
  reader.setAuthorized(s.state==='connected');showProgress(reader.view());if(intent.observe(s))void reader.action('start');
 }
 async function action(name){
  if(inFlight&&name!=='disconnect'&&!(name==='start'&&authKind==='status'))return;if(inFlight&&name==='start')authRequest?.abort();if(name==='disconnect'){intent.cancel();auth={configured:true,state:'disconnected',busy:true};reader.setAuthorized(false);showProgress(reader.view());authRequest?.abort();userCode='';deviceStep.hidden=true;link.removeAttribute('href');code.textContent='';}
  const g=++authGeneration,c=new AbortController();authRequest=c;authKind=name;inFlight=true;if(name==='start'||name==='check'){start.disabled=true;cancel.disabled=false;}
  try{const signal=AbortSignal.any([c.signal,AbortSignal.timeout(20000)]),res=await fetch('/api/twitch/'+name,name==='status'?{cache:'no-store',signal}:{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',signal});if(!res.ok)throw Error('Local integration unavailable');const data=await res.json();if(g===authGeneration)render(data)}
  catch{if(g===authGeneration){intent.cancel();auth={state:'unavailable'};pending=false;userCode='';deviceStep.hidden=true;link.removeAttribute('href');code.textContent='';channel.hidden=true;channel.removeAttribute('href');reader.setAuthorized(false);showProgress(reader.view());start.disabled=true;cancel.disabled=false;status.textContent='Local integration unavailable';help.textContent='Check KappaDex is running, then try again.'}}
  finally{if(g===authGeneration){inFlight=false;authRequest=null;authKind=''}}
 }
 start.onclick=()=>{if(inFlight&&authKind!=='status')return;intent.begin();void action('start')};cancel.onclick=()=>action('disconnect');copyCode.onclick=async()=>{const value=userCode;if(!value)return;try{await navigator.clipboard.writeText(value);if(userCode===value)codeFeedback.textContent='Code copied. Open Twitch to approve.'}catch{if(userCode===value){const range=document.createRange();range.selectNodeContents(code);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);codeFeedback.textContent='Code selected. Copy it manually.'}}};const refresh=()=>action('status');const tab=document.querySelector('[data-tab="twitch"]');tab?.addEventListener('click',refresh);tab?.addEventListener('kd-twitch-open',refresh);refresh();
 setInterval(()=>{const now=Date.now();if(pending&&now>=nextCheck)action('check');else if(!pending&&document.visibilityState!=='hidden'&&now>=nextCheck){nextCheck=now+5000;refresh()}if(document.visibilityState!=='hidden'&&reader.view().authorized&&now>=nextChat){nextChat=now+2000;void reader.action('snapshot')}},1000);
}
