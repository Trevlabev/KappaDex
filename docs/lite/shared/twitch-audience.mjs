// Private local-server coordinator. No connection until explicit start.
import {createEventSubTransport} from './twitch-eventsub-transport.mjs';
import {chatPresentationMetadata} from './twitch-chat.mjs';
const terminal=new Set(['stopped','failed','revoked']);
// Read-only Twitch audience features. No viewer identifiers enter public output or project storage.
const ready=s=>s?.moderationReady===true&&s.subscriptionCount===4&&['connected','handover'].includes(s.state);
const validLabel=(v,max)=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=max&&!/[\u0000-\u001f\u007f-\u009f]/u.test(v);
export function createAudienceEngagement({now=Date.now,maxVoters=10000}={}){
 if(!Number.isInteger(maxVoters)||maxVoters<1||maxVoters>10000)throw new RangeError('Invalid poll capacity');
 let chatEnabled=false,pollShown=false,poll=null,gaps=null,eligible=new Set(),votes=new Map(),seen=new Set(),highlightsEnabled=false,highlightStart=0,highlightSeen=new Set(),highlights=new Map();
 const summary=()=>poll?{question:poll.question,options:poll.options.map((label,i)=>({label,votes:poll.counts[i]})),state:poll.state,reason:poll.reason,total:poll.counts.reduce((a,b)=>a+b,0)}:null;
 const status=()=>({chatEnabled,pollShown,poll:summary(),highlights:{enabled:highlightsEnabled,count:highlights.size}});
 function clearHighlights(){highlights.clear();highlightSeen.clear();}
 function finish(state,reason=null){if(poll?.state==='open'){poll.state=state;poll.reason=reason;votes.clear();seen.clear()}if(state==='interrupted')pollShown=false}
 function loss(){highlightsEnabled=false;clearHighlights();chatEnabled=false;eligible.clear();pollShown=false;finish('interrupted','Connection or moderation continuity lost. Results are partial.')}
 function reset(){loss();poll=null;gaps=null;return status()}
 function sync(s){if(!ready(s)||gaps!==null&&gaps!==s.gaps)loss();gaps=s?.gaps??null;return status()}
 function action(name,body,s){sync(s);
  if(name==='status')return status();
  if(name==='highlights-disable'){highlightsEnabled=false;clearHighlights();return status()}
  if(name==='highlights-clear'){clearHighlights();highlightStart=now();return status()}
  if(name==='chat-disable'){chatEnabled=false;eligible.clear();return status()}
  if(name==='poll-hide'){pollShown=false;return status()}
  if(name==='poll-close'){finish('closed');return status()}
  if(name==='poll-reset'){if(poll?.state==='open')throw Error('Close voting before resetting.');poll=null;pollShown=false;return status()}
  if(name==='hide'){eligible.delete(body.messageId);return status()}
  if(!ready(s))throw Error('Start moderated Twitch chat first.');
  if(name==='highlights-enable'){if(!highlightsEnabled){highlightStart=now();if(!Number.isFinite(highlightStart))throw Error('Local clock unavailable.');clearHighlights();highlightsEnabled=true}return status()}
  if(name==='chat-enable'){if(!chatEnabled){eligible.clear();chatEnabled=true}return status()}
  if(name==='poll-show'){if(!poll||!['open','closed'].includes(poll.state))throw Error('Open a poll first.');pollShown=true;return status()}
  if(name==='poll-open'){
   if(poll?.state==='open')throw Error('Close the current poll first.');
   const {question,options}=body;if(!validLabel(question,80)||!Array.isArray(options)||options.length<2||options.length>4||options.some(x=>!validLabel(x,36))||new Set(options.map(x=>x.toLowerCase())).size!==options.length)throw Error('Enter a question and two to four distinct choices.');
   const openedAt=now();if(!Number.isFinite(openedAt))throw Error('Local clock unavailable.');poll={question,options:options.slice(),counts:options.map(()=>0),state:'open',reason:null,openedAt};pollShown=false;votes.clear();seen.clear();return status()
  }
  throw Error('Unknown audience action.');
 }
 function observe(e){
  if(e.kind==='loss'){loss();return}
  if(e.kind==='message'){
   const m=e.entry,choice=/^!vote[ \t]+([1-4])$/i.exec(m.text.trim());
   if(/^!highlight$/i.test(m.text.trim())){if(highlightsEnabled&&Date.parse(m.timestamp)>highlightStart&&!highlightSeen.has(m.viewerId)&&highlightSeen.size<maxVoters){highlightSeen.add(m.viewerId);highlights.set(m.viewerId,m.messageId)}return}
   if(chatEnabled&&!choice){eligible.add(m.messageId);while(eligible.size>100)eligible.delete(eligible.values().next().value)}
   if(!choice||poll?.state!=='open'||Number(choice[1])>poll.options.length||Date.parse(m.timestamp)<=poll.openedAt||seen.has(m.viewerId))return;
   if(seen.size>=maxVoters){finish('interrupted','Vote capacity reached. Results are partial.');return}
   const i=Number(choice[1])-1;seen.add(m.viewerId);votes.set(m.viewerId,{messageId:m.messageId,i});poll.counts[i]++;return
  }
  if(e.kind==='moderation')for(const [viewer,id] of highlights){if(e.type==='channel.chat.clear'||e.type==='channel.chat.clear_user_messages'&&viewer===e.viewerId||e.type==='channel.chat.message_delete'&&id===e.messageId)highlights.delete(viewer)}
  if(e.kind==='moderation'&&poll?.state==='open')for(const [viewer,v] of votes){if(e.type==='channel.chat.clear'||e.type==='channel.chat.clear_user_messages'&&viewer===e.viewerId||e.type==='channel.chat.message_delete'&&v.messageId===e.messageId){poll.counts[v.i]--;votes.delete(viewer)}}
 }
 function program(s,messages){sync(s);const chat=chatEnabled&&ready(s)?messages.filter(m=>eligible.has(m.messageId)).slice(-8).map(m=>{const text=m.text.slice(0,240);return {name:m.displayName.slice(0,40),text,...chatPresentationMetadata(m,text)}}):[];return {chatEnabled:chatEnabled&&ready(s),chat,poll:pollShown&&ready(s)?summary():null}}
 return Object.freeze({status,action,observe,sync,reset,program});
}

export function createTwitchAudience({session,clientId,openSocket=typeof WebSocket==='function'?url=>new WebSocket(url):null,request=globalThis.fetch,transportFactory=createEventSubTransport}={}){
  let transport=null,handledTerminal=false;const engagement=createAudienceEngagement();
  const supported=typeof openSocket==='function';
  const idle=()=>({supported,state:'idle',buffered:0,dropped:0,retries:0,gaps:0,lastFailure:null,moderationReady:false,moderationFailure:null,subscriptionCount:0,moderatedRemoved:0,suppressed:0});
  function synchronize(){
    if(!transport){engagement.sync(idle());return idle()}
    // snapshot synchronously checks expiry/token identity and clears private data.
    transport.snapshot();let s=transport.status();
    if(!handledTerminal&&(s.state==='revoked'||s.lastFailure==='authorization-rejected')){handledTerminal=true;session.disconnect()}
    const result={supported,...s};engagement.sync(result);return result;
  }
  function start(){
    const current=synchronize();
    if(!supported)return {...current,lastFailure:'websocket-unavailable'};
    if(transport&&!terminal.has(current.state))return current;
    const auth=session.getAuthorization();if(!auth)return {...current,lastFailure:'authorization-required'};
    handledTerminal=false;transport=transportFactory({clientId,readerId:auth.userId,getAuthorization:session.getAuthorization,openSocket,request,onEvent:engagement.observe});
    transport.start();return synchronize();
  }
  function stop(){transport?.stop();transport=null;handledTerminal=false;engagement.reset();return idle()}
  function snapshot(){const status=synchronize();return {status,messages:transport?.snapshot()??[],engagement:engagement.status()}}
  function action(name,body){return engagement.action(name,body,synchronize())}
  function program(){const status=synchronize();return engagement.program(status,transport?.snapshot()??[])}
  return Object.freeze({start,stop,status:synchronize,snapshot,action,program});
}
