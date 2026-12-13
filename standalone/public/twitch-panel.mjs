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
export function mountTwitchPanel(){
 const $=id=>document.getElementById(id),status=$('twitch-status'),start=$('twitch-connect'),cancel=$('twitch-disconnect'),link=$('twitch-activate'),code=$('twitch-code'),help=$('twitch-help'),panel=$('twitch-panel');
 if(!status||!start||!cancel||!link||!code||!help||!panel)return;
 let pending=false,inFlight=false,nextCheck=0,authGeneration=0,authRequest=null,nextChat=0,rendered='';
 const section=document.createElement('section');section.id='kd-private-chat';const heading=document.createElement('h4');heading.textContent='Private Twitch chat';const explanation=document.createElement('p');explanation.textContent='Operator-only text feed. Start explicitly after authorization. Chat is shown only after all four read-only subscriptions are acknowledged. Twitch deletions and clears are applied locally; Hide is local and does not moderate Twitch. Live provider acceptance remains unverified. No chat is published.';
 const state=document.createElement('p');state.id='kd-chat-status';state.setAttribute('role','status');const actions=document.createElement('div');actions.className='actions';const connect=document.createElement('button');connect.type='button';connect.id='kd-chat-start';connect.textContent='Start chat';const stop=document.createElement('button');stop.type='button';stop.id='kd-chat-stop';stop.textContent='Stop chat';const refreshChat=document.createElement('button');refreshChat.type='button';refreshChat.textContent='Refresh chat';actions.append(connect,stop,refreshChat);const rows=document.createElement('div');rows.id='kd-chat-messages';rows.setAttribute('aria-label','Private chat messages');section.append(heading,explanation,state,actions,rows);panel.append(section);
 function renderChat(v){const s=v.status;connect.disabled=!v.authorized||v.busy||ACTIVE.has(s.state)||s.state==='unavailable'||s.supported===false;stop.disabled=!v.authorized||v.busy||(!ACTIVE.has(s.state)&&s.state!=='unavailable');refreshChat.disabled=!v.authorized||v.busy;const statusText=!v.authorized?'Authorize your Twitch account first.':(s.supported===false?'Chat transport unavailable in this runtime.':s.state+' · '+v.messages.length+' visible · '+s.buffered+' buffered · '+s.dropped+' dropped · '+s.gaps+' connection gaps · '+s.retries+' retries · '+s.subscriptionCount+'/4 subscriptions · '+(s.moderationReady?'Moderation subscribed':'Chat withheld')+' · '+s.moderatedRemoved+' removed · '+s.suppressed+' suppressed')+(s.moderationFailure?' · '+s.moderationFailure:'')+(s.lastFailure?' · '+s.lastFailure:'')+(v.notice?' · '+v.notice:'');if(state.textContent!==statusText)state.textContent=statusText;
  const fingerprint=JSON.stringify(v.messages);if(fingerprint===rendered)return;rendered=fingerprint;rows.replaceChildren();if(!v.messages.length){const p=document.createElement('p');p.textContent='No visible messages.';rows.append(p)}
  for(const m of v.messages){const item=document.createElement('article');item.className='kd-history-row';const copy=document.createElement('div');copy.className='kd-timeline-copy';const name=document.createElement('strong');name.textContent=m.displayName||'Unknown viewer';const text=document.createElement('p');text.textContent=m.text;text.style.overflowWrap='anywhere';const time=document.createElement('small');time.textContent=m.timestamp;copy.append(name,text,time);const hide=document.createElement('button');hide.type='button';hide.textContent='Hide locally';hide.setAttribute('aria-label','Hide message locally from '+(m.displayName||'viewer'));hide.onclick=()=>{if(reader.hide(m.messageId))(rows.querySelector('button')||refreshChat).focus()};item.append(copy,hide);rows.append(item)}
 }
 const reader=createPrivateChatReader({onChange:renderChat});renderChat(reader.view());connect.onclick=()=>void reader.action('start');stop.onclick=()=>void reader.action('stop');refreshChat.onclick=()=>void reader.action('snapshot');
 function render(s){
  pending=s.state==='pending';nextCheck=Date.now()+Math.max(pending?1000:5000,(s.retryIn||0)*1000);
  start.disabled=!s.configured||s.busy||pending||s.state==='connected';cancel.disabled=!s.busy&&!pending&&s.state!=='connected';
  link.hidden=!pending;code.hidden=!pending;if(pending){link.href=s.verificationUrl;code.textContent='Authorization code: '+s.userCode}else{link.removeAttribute('href');code.textContent=''}
  const title={unconfigured:'Studio setup required',disconnected:'Not connected',pending:'Waiting for authorization',connected:'Connected as '+s.login}[s.state]||'Unknown';if(status.textContent!==title)status.textContent=title;
  const chip=$('quick-twitch'),label=$('quick-twitch-status');if(chip&&label){chip.dataset.state=s.state==='connected'?'ready':pending?'checking':'idle';label.textContent=s.state==='connected'?'Connected':pending?'Authorize':s.configured?'Not connected':'Setup required'}
  help.textContent=s.state==='unconfigured'?'A registered GreenKappa Labs Twitch public-client ID must be configured in the application runtime. No streamer token is required.':s.message||'Connect your channel using Twitch. Private chat requires a separate explicit action.';
  reader.setAuthorized(s.state==='connected');
 }
 async function action(name){
  if(inFlight&&name!=='disconnect')return;if(name==='disconnect'){reader.setAuthorized(false);authRequest?.abort()}
  const g=++authGeneration,c=new AbortController();authRequest=c;inFlight=true;if(name==='start'||name==='check')cancel.disabled=false;
  try{const signal=AbortSignal.any([c.signal,AbortSignal.timeout(20000)]),res=await fetch('/api/twitch/'+name,name==='status'?{cache:'no-store',signal}:{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',signal});if(!res.ok)throw Error('Local integration unavailable');const data=await res.json();if(g===authGeneration)render(data)}
  catch{if(g===authGeneration){reader.setAuthorized(false);if($('quick-twitch')){$('quick-twitch').dataset.state='idle';$('quick-twitch-status').textContent='Unavailable'}status.textContent='Local integration unavailable';help.textContent='Check KappaDex is running, then try again.'}}
  finally{if(g===authGeneration){inFlight=false;authRequest=null}}
 }
 start.onclick=()=>action('start');cancel.onclick=()=>action('disconnect');const refresh=()=>action('status');document.querySelector('[data-tab="twitch"]')?.addEventListener('click',refresh);refresh();
 setInterval(()=>{const now=Date.now();if(pending&&now>=nextCheck)action('check');else if(!pending&&document.visibilityState!=='hidden'&&now>=nextCheck){nextCheck=now+5000;refresh()}if(!panel.hidden&&document.visibilityState!=='hidden'&&reader.view().authorized&&now>=nextChat){nextChat=now+2000;void reader.action('snapshot')}},1000);
}
