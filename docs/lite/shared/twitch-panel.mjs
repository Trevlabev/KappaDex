// Shared operator controls and explicitly opted-in redacted program projection.
import {updateDebugState} from './diagnostics.mjs';
const ACTIVE=new Set(['connecting','subscribing','connected','handover','retry']);
const STATES=new Set(['idle','stopped','failed','revoked','connecting','subscribing','connected','handover','retry']);
const empty=(state='idle')=>({supported:null,state,buffered:0,dropped:0,gaps:0,retries:0,lastFailure:null,moderationReady:false,moderationFailure:null,subscriptionCount:0,moderatedRemoved:0,suppressed:0});
const number=v=>Number.isSafeInteger(v)&&v>=0?v:0;
const statusFields=s=>{if(typeof s?.supported!=='boolean'||!STATES.has(s.state))throw Error('Invalid chat status');return {supported:s.supported,state:s.state,buffered:number(s.buffered),dropped:number(s.dropped),gaps:number(s.gaps),retries:number(s.retries),keepaliveTimeouts:number(s.keepaliveTimeouts),keepalivesSeen:number(s.keepalivesSeen),watchdogDeferrals:number(s.watchdogDeferrals),retryStreak:number(s.retryStreak),chatNotifications:number(s.chatNotifications),rejectedNotifications:number(s.rejectedNotifications),lastFailure:typeof s.lastFailure==='string'?s.lastFailure.slice(0,80):null,moderationReady:s.moderationReady===true&&s.subscriptionCount===4,moderationFailure:typeof s.moderationFailure==='string'?s.moderationFailure.slice(0,80):null,subscriptionCount:Math.min(4,number(s.subscriptionCount)),moderatedRemoved:number(s.moderatedRemoved),suppressed:number(s.suppressed)}};
const messagesFields=rows=>{if(!Array.isArray(rows)||rows.length>100)throw Error('Invalid chat buffer');return rows.filter(m=>typeof m?.messageId==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(m.messageId)&&typeof m.displayName==='string'&&m.displayName.length<=100&&typeof m.text==='string'&&m.text.length<=2000&&typeof m.timestamp==='string'&&m.timestamp.length<=40).map(m=>({messageId:m.messageId,displayName:m.displayName,text:m.text,timestamp:m.timestamp}))};
export function createPrivateChatReader({request=globalThis.fetch,onChange=()=>{}}={}){
 let authorized=false,busy=false,generation=0,operation=null,status=empty(),messages=[],hidden=new Set(),notice='',engagement=null;
 function view(){return {authorized,busy,status:{...status},messages:messages.filter(m=>!hidden.has(m.messageId)).map(m=>({...m})),notice,engagement:engagement?structuredClone(engagement):null}}
 function notify(){onChange(view())}
 function setAuthorized(value){const next=value===true;if(next===authorized)return;authorized=next;generation++;operation?.abort();operation=null;busy=false;status=empty();messages=[];hidden.clear();notice='';engagement=null;notify()}
 async function action(name){
  if(!authorized||busy||!['start','stop','snapshot'].includes(name)||name==='start'&&(ACTIVE.has(status.state)||status.state==='unavailable'||status.supported===false))return view();
  const g=++generation,c=new AbortController();operation=c;busy=true;notice='';if(name==='stop')messages=[];notify();
  try{const res=await request('/api/twitch/chat/'+name,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',cache:'no-store',signal:AbortSignal.any([c.signal,AbortSignal.timeout(8000)])});if(!res.ok)throw Error('Unavailable');const data=await res.json();if(g!==generation||!authorized)return view();
   status=statusFields(name==='snapshot'?data.status:data);if(name==='snapshot')engagement=data.engagement??null;else if(name==='stop')engagement=null;if(name==='snapshot')messages=status.moderationReady&&['connected','handover'].includes(status.state)?messagesFields(data.messages):[];else if(!ACTIVE.has(status.state))messages=[];
   if(!ACTIVE.has(status.state))hidden.clear();
  }catch{if(g===generation){status={...empty('unavailable'),lastFailure:'local-chat-status-unavailable'};messages=[];engagement=null;notice='Local chat status unavailable. No messages shown; try Stop chat or refresh.'}}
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
 if(chat.status.moderationReady&&chat.status.subscriptionCount===4&&['connected','handover'].includes(chat.status.state))return {label:'Chat ready',state:'ready',step:'3 · Private chat connected. Open the reader to see whether messages arrive.'};
 if(chat.busy||ACTIVE.has(chat.status.state)&&!chat.status.lastFailure&&!chat.status.moderationFailure)return {label:'Connecting chat…',state:'checking',step:'3 · Connecting private chat ('+chat.status.subscriptionCount+'/4 subscriptions).'};
 if(chat.status.supported===false)return {label:'Chat unavailable',state:'error',step:'3 · This runtime cannot open Twitch chat. Check browser capability or use the current Desktop build.'};
 if(chat.status.state==='unavailable'||['failed','revoked'].includes(chat.status.state)||chat.status.lastFailure||chat.status.moderationFailure)return {label:'Chat needs attention',state:'error',step:chatFailureHint(chat.status)};
 return {label:'Account authorized',state:'checking',step:'Select Connect private chat. This does not start a stream or show chat on Program.'};
}
export function chatFailureHint(s){
 const reason=s.moderationFailure||s.lastFailure;
 if(s.state==='unavailable')return 'Could not read local chat status. Select Refresh chat before reconnecting.';
 if(reason==='authorization-rejected'||reason==='authorization-lost'||reason==='authorization-required')return 'Twitch rejected chat authorization. Disconnect and reconnect your Twitch account.';
 if(reason==='rate-limited')return 'Twitch is limiting connection attempts. Wait before retrying.';
 if(s.moderationFailure)return 'Twitch moderation updates were not verified. Chat stays private and hidden until its connection is ready.';
 if(reason==='subscription-rejected')return 'Twitch refused a chat subscription. Reconnect your account; if it still fails, export a debug ZIP.';
 if(reason?.startsWith('socket-')||reason==='subscription-request-failed')return 'The Twitch chat connection failed. Check your connection and try Connect private chat again.';
 return 'Chat is not ready. Try Connect private chat again; if it still fails, export a debug ZIP.';
}
export function mountTwitchPanel(api){
 const request=api?.request??globalThis.fetch;
 const $=id=>document.getElementById(id),status=$('twitch-status'),start=$('twitch-connect'),cancel=$('twitch-disconnect'),link=$('twitch-activate'),code=$('twitch-code'),help=$('twitch-help'),panel=$('twitch-panel');
 if(!status||!start||!cancel||!link||!code||!help||!panel)return;
 let pending=false,inFlight=false,nextCheck=0,authGeneration=0,authRequest=null,nextChat=0,rendered='',auth=null,userCode='',authKind='';const intent=createChatSetupIntent();const copyCode=$('twitch-copy-code'),codeFeedback=$('twitch-code-feedback'),deviceStep=$('twitch-device-step'),channel=$('twitch-test-channel');
 function showProgress(v){const p=chatSetupPresentation(auth,v);$('twitch-setup').dataset.state=p.state;$('twitch-setup-status').textContent=p.label;$('twitch-setup-progress').textContent=p.step;const chip=$('quick-twitch'),label=$('quick-twitch-status');if(chip&&label){chip.dataset.state=p.state;label.textContent=p.label}}
 const section=document.createElement('section');section.id='kd-private-chat';const heading=document.createElement('h4');heading.textContent='Private Twitch chat';const explanation=document.createElement('p');explanation.textContent='Operator-only text feed. Connect your account, then open the private reader. This does not start a stream or put chat on Program. Broadcast chat is a separate opt-in.';
 const state=document.createElement('p');state.id='kd-chat-status';state.setAttribute('role','status');const actions=document.createElement('div');actions.className='actions';const connect=document.createElement('button');connect.type='button';connect.id='kd-chat-start';connect.textContent='Connect private chat';const stop=document.createElement('button');stop.type='button';stop.id='kd-chat-stop';stop.textContent='Stop chat';const refreshChat=document.createElement('button');refreshChat.type='button';refreshChat.textContent='Refresh chat';actions.append(connect,stop,refreshChat);const rows=document.createElement('div');rows.id='kd-chat-messages';rows.setAttribute('aria-label','Private chat messages');section.append(heading,explanation,state,actions,rows);panel.append(section);
 // One private reader and one set of message nodes: the dock only relocates the existing view.
 const inspector=$('inspector'),inspectorHead=inspector?.querySelector('.inspector-head');
 const openReader=document.createElement('button');openReader.type='button';openReader.id='twitch-open-private-chat';openReader.textContent='Open private chat in Play';openReader.hidden=true;start.after(openReader);
 const chatChannel=document.createElement('a');chatChannel.id='kd-chat-open-channel';chatChannel.target='_blank';chatChannel.rel='noopener noreferrer';chatChannel.textContent='Open my Twitch chat to test';chatChannel.hidden=true;actions.append(chatChannel);
 let focusReader=()=>{heading.tabIndex=-1;heading.focus()};
 if(inspectorHead){
  const dock=document.createElement('section');dock.id='kd-twitch-dock';dock.hidden=true;dock.setAttribute('aria-label','Private Twitch chat dock');
  const controls=document.createElement('div');controls.className='kd-twitch-dock-controls';const closeDock=document.createElement('button');closeDock.type='button';closeDock.textContent='Close chat';const setupDock=document.createElement('button');setupDock.type='button';setupDock.textContent='Twitch setup';setupDock.onclick=()=>$('twitch-setup').click();controls.append(setupDock,closeDock);dock.append(controls);inspectorHead.after(dock);
  const toggle=document.createElement('button');toggle.type='button';toggle.id='kd-chat-dock-toggle';toggle.textContent='Chat';toggle.setAttribute('aria-controls',dock.id);toggle.setAttribute('aria-pressed','false');inspectorHead.append(toggle);
  let dockOpen=false;
  function placeChat(){const show=dockOpen&&panel.hidden;const target=show?dock:panel;if(section.parentElement!==target)target.append(section);dock.hidden=!show;toggle.setAttribute('aria-pressed',String(dockOpen));toggle.title=dockOpen?'Close private chat dock':'Open private chat dock';}
  openReader.onclick=()=>{api?.openPlayForChat?.();dockOpen=true;placeChat();focusReader()};
  toggle.onclick=()=>{dockOpen=!dockOpen;placeChat();if(dockOpen&&panel.hidden)focusReader()};closeDock.onclick=()=>{dockOpen=false;placeChat();toggle.focus()};
  new MutationObserver(placeChat).observe(panel,{attributes:true,attributeFilter:['hidden']});placeChat();
 }
 let audienceControls=null;
 function renderChat(v){showProgress(v);audienceControls?.render(v);const s=v.status;const connected=auth?.state==='connected';const ready=connected&&s.moderationReady&&s.subscriptionCount===4&&['connected','handover'].includes(s.state);openReader.hidden=!connected||!inspectorHead;
  chatChannel.hidden=!ready||!/^[A-Za-z0-9_]{1,25}$/.test(auth?.login||'');if(chatChannel.hidden)chatChannel.removeAttribute('href');else chatChannel.href='https://www.twitch.tv/'+auth.login;
  if(connected){start.textContent=ACTIVE.has(s.state)?'Private chat connecting…':'Connect private chat';if(ready)start.textContent='Private chat connected';start.disabled=v.busy||ACTIVE.has(s.state)||s.state==='unavailable'||s.supported===false;}
  updateDebugState('twitch',{account:connected,chatReady:s.moderationReady,subscriptions:s.subscriptionCount,messagesVisible:v.messages.length,gaps:s.gaps,retries:s.retries,keepaliveTimeouts:s.keepaliveTimeouts,keepalivesSeen:s.keepalivesSeen,watchdogDeferrals:s.watchdogDeferrals,retryStreak:s.retryStreak,notifications:s.chatNotifications,rejected:s.rejectedNotifications,evicted:s.dropped,result:s.moderationReady?'ready':s.moderationFailure||s.lastFailure||s.state==='unavailable'?'error':connected?'updated':'disconnected',failure:s.moderationFailure?'moderation':s.lastFailure||null});
  connect.disabled=!v.authorized||v.busy||ACTIVE.has(s.state)||s.state==='unavailable'||s.supported===false;stop.disabled=!v.authorized||v.busy||(!ACTIVE.has(s.state)&&s.state!=='unavailable');refreshChat.disabled=!v.authorized||v.busy;const statusText=ready?(v.messages.length===0?'Connected · waiting for the first visible message. Open your Twitch channel and send a test message. No stream required.':`Connected · ${v.messages.length} message${v.messages.length===1?'':'s'} received and visible`):!v.authorized?'Authorize your Twitch account first.':(s.supported===false?'Chat transport unavailable in this runtime.':s.state+' · '+v.messages.length+' visible · '+s.buffered+' buffered · '+s.dropped+' older messages removed from buffer · '+s.gaps+' connection gaps · '+s.retries+' retries · '+s.subscriptionCount+'/4 subscriptions · '+(s.moderationReady?'Moderation subscribed':'Chat withheld')+' · '+s.moderatedRemoved+' removed · '+s.suppressed+' suppressed')+(s.moderationFailure?' · '+s.moderationFailure:'')+(s.lastFailure?' · '+s.lastFailure:'')+(v.notice?' · '+v.notice:'');if(state.textContent!==statusText)state.textContent=statusText;
  const fingerprint=JSON.stringify(v.messages);if(fingerprint===rendered)return;rendered=fingerprint;const oldScroll=rows.scrollTop,follow=rows.scrollHeight-rows.clientHeight-oldScroll<24;rows.replaceChildren();if(!v.messages.length){const p=document.createElement('p');p.textContent='No visible messages.';rows.append(p)}
  for(const m of v.messages){const item=document.createElement('article');item.className='kd-history-row';const copy=document.createElement('div');copy.className='kd-timeline-copy';const name=document.createElement('strong');name.textContent=m.displayName||'Unknown viewer';const text=document.createElement('p');text.textContent=m.text;text.style.overflowWrap='anywhere';const time=document.createElement('small');time.textContent=m.timestamp;copy.append(name,text,time);const hide=document.createElement('button');hide.type='button';hide.textContent='Hide locally';hide.setAttribute('aria-label','Hide message locally from '+(m.displayName||'viewer'));hide.onclick=()=>{if(reader.hide(m.messageId)){void audienceControls?.hideMessage(m.messageId);(rows.querySelector('button')||refreshChat).focus()}};item.append(copy,hide);rows.append(item)}
  rows.scrollTop=follow?rows.scrollHeight:oldScroll;
 }
 const reader=createPrivateChatReader({request,onChange:renderChat});renderChat(reader.view());audienceControls=mountAudienceControls(api,reader,panel);audienceControls?.render(reader.view());connect.onclick=()=>void reader.action('start');stop.onclick=()=>void reader.action('stop');refreshChat.onclick=()=>void reader.action('snapshot');
 function render(s){
  auth=s;pending=s.state==='pending';nextCheck=Date.now()+Math.max(pending?1000:5000,(s.retryIn||0)*1000);
  start.disabled=!s.configured||s.busy||pending||s.state==='connected';if(s.state!=='connected')start.textContent='Connect Twitch & start chat';cancel.disabled=!s.busy&&!pending&&s.state!=='connected';
  link.hidden=!pending;code.hidden=!pending||!s.userCode;copyCode.hidden=!pending||!s.userCode;deviceStep.hidden=!pending;if(pending){link.href=s.verificationUrl;userCode=s.userCode||'';code.textContent=userCode}else{link.removeAttribute('href');userCode='';code.textContent='';codeFeedback.textContent=''}channel.hidden=s.state!=='connected'||!/^[A-Za-z0-9_]{1,25}$/.test(s.login||'');if(channel.hidden)channel.removeAttribute('href');else channel.href='https://www.twitch.tv/'+s.login;
  const title={unconfigured:'Studio setup required',disconnected:'Not connected',pending:'Waiting for authorization',connected:'Connected as '+s.login}[s.state]||'Unknown';if(status.textContent!==title)status.textContent=title;
  help.textContent=s.state==='unconfigured'?'A registered GreenKappa Labs Twitch public-client ID must be configured in the application runtime. No streamer token is required.':s.message||'Connect your channel using Twitch. The guided Connect Twitch & start chat action enables only private chat.';
  reader.setAuthorized(s.state==='connected');renderChat(reader.view());if(intent.observe(s))void reader.action('start');
 }
 async function action(name){
  if(inFlight&&name!=='disconnect'&&!(name==='start'&&authKind==='status'))return;if(inFlight&&name==='start')authRequest?.abort();if(name==='disconnect'){intent.cancel();auth={configured:true,state:'disconnected',busy:true};reader.setAuthorized(false);showProgress(reader.view());authRequest?.abort();userCode='';deviceStep.hidden=true;link.removeAttribute('href');code.textContent='';}
  const g=++authGeneration,c=new AbortController();authRequest=c;authKind=name;inFlight=true;if(name==='start'||name==='check'){start.disabled=true;cancel.disabled=false;}
  try{const signal=AbortSignal.any([c.signal,AbortSignal.timeout(20000)]),res=await request('/api/twitch/'+name,name==='status'?{cache:'no-store',signal}:{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',signal});if(!res.ok)throw Error('Local integration unavailable');const data=await res.json();if(g===authGeneration)render(data)}
  catch{if(g===authGeneration){intent.cancel();auth={state:'unavailable'};pending=false;userCode='';deviceStep.hidden=true;link.removeAttribute('href');code.textContent='';channel.hidden=true;channel.removeAttribute('href');reader.setAuthorized(false);showProgress(reader.view());start.disabled=true;cancel.disabled=false;status.textContent='Local integration unavailable';help.textContent='Check KappaDex is running, then try again.'}}
  finally{if(g===authGeneration){inFlight=false;authRequest=null;authKind=''}}
 }
 start.onclick=()=>{if(auth?.state==='connected'){void reader.action('start');return}if(inFlight&&authKind!=='status')return;intent.begin();void action('start')};cancel.onclick=()=>action('disconnect');copyCode.onclick=async()=>{const value=userCode;if(!value)return;try{await navigator.clipboard.writeText(value);if(userCode===value)codeFeedback.textContent='Code copied. Open Twitch to approve.'}catch{if(userCode===value){const range=document.createRange();range.selectNodeContents(code);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);codeFeedback.textContent='Code selected. Copy it manually.'}}};const refresh=()=>action('status');const tab=document.querySelector('[data-tab="twitch"]');tab?.addEventListener('click',refresh);tab?.addEventListener('kd-twitch-open',refresh);refresh();
 document.addEventListener('visibilitychange',()=>{if(pending&&document.visibilityState==='visible')void action('check')});
 setInterval(()=>{const now=Date.now();if(pending&&now>=nextCheck)action('check');else if(!pending&&document.visibilityState!=='hidden'&&now>=nextCheck){nextCheck=now+5000;refresh()}if(document.visibilityState!=='hidden'&&reader.view().authorized&&now>=nextChat){nextChat=now+2000;void reader.action('snapshot')}},1000);
}

// Explicit operator controls; no automatic project publication or provider write.
export function mountAudienceControls(api,reader,panel){
 const request=api?.request??globalThis.fetch;
 const $=id=>document.getElementById(id),pollPanel=document.querySelector('[data-desk="poll"]');if(!pollPanel||!api?.get||!api?.mutate)return null;
 const el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e};
 const button=(id,label,fn)=>{const b=el('button',label);b.id=id;b.type='button';b.onclick=fn;return b};
 const chatSection=el('section');chatSection.id='kd-twitch-public-controls';chatSection.append(el('h4','Broadcast chat'),el('p','Off by default. New moderated messages appear in the published Chat region when enabled. Viewers may post spoilers or inappropriate text; supervise the feed. No stream is started.'));
 const chatStatus=el('p','Chat output off');chatStatus.setAttribute('role','status');const message=el('p');message.setAttribute('role','status');
 const votePanel=el('section');votePanel.id='kd-twitch-voting';votePanel.append(el('h3','Twitch viewer voting'),el('p','Enter your question and 2–4 distinct choices above. Open voting, then ask viewers to type !vote 1, !vote 2, !vote 3 or !vote 4. First eligible vote per viewer counts. Poll results are separate from manual votes until you copy them.'));
 const voteStatus=el('p','Connect Twitch chat to begin.');voteStatus.setAttribute('role','status');const results=el('div');results.id='kd-twitch-vote-results';const voteMessage=el('p');voteMessage.setAttribute('role','status');
 let busy=false,last=null,engagement=null;const canUse=()=>last?.authorized&&last.status.moderationReady&&last.status.subscriptionCount===4&&['connected','handover'].includes(last.status.state);
 function inform(text){message.textContent=text;voteMessage.textContent=text}
 async function action(name,body={}){if(busy)return false;busy=true;refresh();try{const r=await request('/api/twitch/audience/'+name,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(8000)});const data=await r.json();if(!r.ok)throw Error(data.error||'Audience action unavailable');engagement=data;inform('');return true}catch(e){inform('Audience action not confirmed: '+e.message+'. Refresh or stop chat if output status is uncertain.');return false}finally{busy=false;refresh();void reader.action('snapshot')}}
 const enable=button('kd-chat-publish','Show live chat on output',()=>{if(confirm('Show new moderated Twitch messages in the published Chat region? Viewers may post spoilers.'))void action('chat-enable')});
 const disable=button('kd-chat-unpublish','Hide chat output',()=>void action('chat-disable'));
 const goPoll=button('kd-twitch-open-polls','Open audience polls',()=> $('quick-poll').click());chatSection.append(chatStatus,enable,disable,goPoll,message);panel.append(chatSection);
 const highlightSection=el('section');highlightSection.append(el('h4','Viewer highlight requests'),el('p','Opt in to receive private !highlight requests. One contribution per viewer until cleared. No clips, chat messages, or stream actions are sent.'));const highlightStatus=el('p');highlightStatus.setAttribute('role','status');const highlightEnable=button('kd-highlight-enable','Enable requests',()=>void action('highlights-enable')),highlightDisable=button('kd-highlight-disable','Disable requests',()=>void action('highlights-disable')),highlightClear=button('kd-highlight-clear','Clear count',()=>void action('highlights-clear'));highlightSection.append(highlightStatus,highlightEnable,highlightDisable,highlightClear);panel.append(highlightSection);
 const open=button('kd-twitch-poll-open','Open Twitch voting',()=>{const p=api.get().poll;void action('poll-open',{question:p.question.trim(),options:p.options.map(x=>x.label.trim()).filter(Boolean)})});
 const close=button('kd-twitch-poll-close','Close Twitch voting',()=>void action('poll-close'));
 const show=button('kd-twitch-poll-show','Show Twitch poll on output',()=>{if(confirm('Display this Twitch poll in the published ticker?'))void action('poll-show')});
 const hide=button('kd-twitch-poll-hide','Hide Twitch poll output',()=>void action('poll-hide'));
 const reset=button('kd-twitch-poll-reset','Discard Twitch tally',()=>{if(confirm('Discard the current Twitch tally?'))void action('poll-reset')});
 const copy=button('kd-twitch-poll-copy','Copy closed result to manual draft',()=>{const p=engagement?.poll;if(p?.state!=='closed')return;const draft=api.get().poll,labels=draft.options.map(x=>x.label.trim()).filter(Boolean);if(draft.question.trim()!==p.question||JSON.stringify(labels)!==JSON.stringify(p.options.map(x=>x.label))){inform('The manual poll question or choices changed. Restore matching choices before copying.');return}if(!confirm('Replace manual draft vote counts with this closed Twitch result? This does not publish the draft.'))return;api.mutate(s=>{let i=0;for(const option of s.poll.options){option.votes=option.label.trim()?p.options[i++].votes:0}s.poll.closed=true});api.refreshPoll?.();inform('Result copied to draft. Publish explicitly to update manual graphics.')});
 const goSetup=button('kd-poll-twitch-setup','Twitch setup',()=> $('twitch-setup').click());votePanel.append(voteStatus,results,goSetup,open,close,show,hide,copy,reset,voteMessage);pollPanel.append(votePanel);
 function refresh(){const p=engagement?.poll,ready=!!canUse();chatStatus.textContent=engagement?.chatEnabled&&ready?'Chat output enabled · new messages only':ready?'Chat output off':'Chat output unavailable · connect moderated chat';voteStatus.textContent=p?p.state+' · '+p.total+' votes'+(p.reason?' · '+p.reason:'')+(engagement.pollShown?' · output enabled':' · output hidden'):ready?'Ready to open Twitch voting.':'Connect Twitch chat to begin.';
  const text=p?[p.question,...p.options.map((o,i)=>'!vote '+(i+1)+' · '+o.label+' — '+o.votes)].join('\n'):'';if(results.textContent!==text){results.textContent=text;results.style.whiteSpace='pre-line'}
  const h=engagement?.highlights;highlightStatus.textContent=h?.enabled&&ready?h.count+' distinct viewer requests · private':'Highlight requests off';highlightEnable.disabled=busy||!ready||!!h?.enabled;highlightDisable.disabled=busy||!last?.authorized||!h?.enabled;highlightClear.disabled=busy||!ready||!h?.enabled;
  enable.disabled=busy||!ready||!!engagement?.chatEnabled;disable.disabled=busy||!last?.authorized;open.disabled=busy||!ready||p?.state==='open';close.disabled=busy||p?.state!=='open';show.disabled=busy||!ready||!p||!['open','closed'].includes(p.state)||!!engagement?.pollShown;hide.disabled=busy||!last?.authorized;copy.disabled=busy||p?.state!=='closed';reset.disabled=busy||!p||p.state==='open';}
 function render(v){last=v;if(!v.authorized)engagement=null;else if(!busy&&!v.busy)engagement=v.engagement??null;refresh()}
 refresh();return {render,hideMessage:async id=>{try{const r=await request('/api/twitch/audience/hide',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messageId:id}),cache:'no-store',signal:AbortSignal.timeout(3000)});if(!r.ok)throw Error('Hide unavailable')}catch{inform('Local hide applied, but output hide was not confirmed. Hide chat output or stop chat.')} }};
}
// Output reads only the explicitly enabled, redacted, in-memory projection.
export function parseAudienceProgram(value){
 const chatEnabled=value?.chatEnabled===true;const chat=chatEnabled&&Array.isArray(value.chat)&&value.chat.length<=8?value.chat.filter(x=>typeof x?.name==='string'&&x.name.length<=40&&typeof x.text==='string'&&x.text.length<=240).map(x=>({name:x.name,text:x.text})):[];
 const p=value?.poll,ok=p&&['open','closed'].includes(p.state)&&typeof p.question==='string'&&p.question.length<=80&&Array.isArray(p.options)&&p.options.length>=2&&p.options.length<=4&&p.options.every(o=>typeof o?.label==='string'&&o.label.length<=36&&Number.isSafeInteger(o.votes)&&o.votes>=0&&o.votes<=10000);
 return {chatEnabled,chat,poll:ok?{question:p.question,state:p.state,options:p.options.map(o=>({label:o.label,votes:o.votes}))}:null};
}
export function mountAudienceProgram(stage,isConnected,request=globalThis.fetch){
 let projection=parseAudienceProgram(null),busy=false,version=0;const originals=new WeakMap();
 function apply(){const show=isConnected()&&!['starting','intermission','ending'].includes(stage.dataset.scene),chat=stage.querySelector('[data-part="chat"]'),footer=stage.querySelector('[data-part="footer"] .ticker span');
  const existing=chat?.querySelector('.kd-twitch-program-chat');if(!show||!projection.chatEnabled){existing?.remove()}else if(chat){let node=existing;if(!node){node=document.createElement('div');node.className='kd-twitch-program-chat';chat.append(node)}const key=JSON.stringify(projection.chat);if(node.dataset.content!==key){node.dataset.content=key;node.replaceChildren();const title=document.createElement('strong');title.textContent='TWITCH CHAT';node.append(title);for(const m of projection.chat){const line=document.createElement('p'),name=document.createElement('b');name.textContent=m.name+': ';line.append(name,document.createTextNode(m.text));node.append(line)}}}
  if(footer){const p=show?projection.poll:null;if(p){if(!originals.has(footer))originals.set(footer,footer.textContent);footer.textContent=(p.state==='closed'?'TWITCH RESULT · ':'VOTE IN CHAT · ')+p.question+' — '+p.options.map((o,i)=>(p.state==='open'?'!vote '+(i+1)+' ':'')+o.label+' '+o.votes).join(' / ')}else if(originals.has(footer)){footer.textContent=originals.get(footer);originals.delete(footer)}}
 }
 function clear(){version++;projection=parseAudienceProgram(null);apply()}
 async function tick(){if(!isConnected()){clear();return}if(busy)return;busy=true;const v=version;try{const r=await request('/api/twitch/program',{cache:'no-store',signal:AbortSignal.timeout(1500)});if(!r.ok)throw Error('Unavailable');const data=await r.json();if(v!==version||!isConnected())return;projection=parseAudienceProgram(data);apply()}catch{clear()}finally{busy=false}}
 const timer=setInterval(()=>void tick(),1000);window.addEventListener('pagehide',()=>{clearInterval(timer);clear()},{once:true});void tick();return {apply,clear};
}
