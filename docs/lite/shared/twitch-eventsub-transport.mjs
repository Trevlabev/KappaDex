// KD-09B2: private EventSub I/O adapter. Dependencies and an already-verified
// authorization provider are injected by the server; no implicit connection.
import {createEventSubLifecycle} from './twitch-eventsub-lifecycle.mjs';
const SUBSCRIPTIONS='https://api.twitch.tv/helix/eventsub/subscriptions';
const terminal=new Set(['stopped','revoked','failed']);
async function readResponse(response){
  const reader=response.body?.getReader();if(!reader)throw new Error('Missing subscription response');
  let bytes=0;const chunks=[];
  try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>65536){await reader.cancel();throw new Error('Subscription response too large')}chunks.push(value)}}finally{reader.releaseLock()}
  const body=new Uint8Array(bytes);let offset=0;for(const chunk of chunks){body.set(chunk,offset);offset+=chunk.byteLength}return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(body));
}
export function createEventSubTransport({clientId,readerId,broadcasterId=readerId,getAuthorization,openSocket,request,clock=()=>performance.now(),wallNow=Date.now,setIntervalFn=setInterval,clearIntervalFn=clearInterval,maxRetries=3,onEvent=()=>{}}={}){
  if(typeof clientId!=='string'||!/^[A-Za-z0-9]{10,80}$/.test(clientId)||![getAuthorization,openSocket,request,setIntervalFn,clearIntervalFn].every(v=>typeof v==='function'))throw new TypeError('Invalid private transport dependencies');
  const lifecycle=createEventSubLifecycle({readerId,broadcasterId,clock,wallNow,maxRetries,onEvent});
  const sockets=new Map();let pinnedToken=null,timer=null,lastFailure=null;
  function authorization(){try{const a=getAuthorization();return a?.userId===readerId&&typeof a.token==='string'&&a.token.length>0&&a.token.length<=2048&&!/[\s\u0000-\u001f\u007f]/u.test(a.token)&&Number.isFinite(a.deadline)&&a.deadline>wallNow()?a:null}catch{return null}}
  function close(gen){const record=sockets.get(gen);if(!record)return;sockets.delete(gen);record.abort?.abort();try{record.socket.close()}catch{/* stale callbacks are ignored */}}
  function clean(){const state=lifecycle.status().state;if(state==='connected')lastFailure=null;if(!terminal.has(state))return;for(const gen of sockets.keys())close(gen);if(timer!==null){clearIntervalFn(timer);timer=null}pinnedToken=null}
  function stop(reason='operator-stop'){lastFailure=reason;dispatch(lifecycle.stop());return status()}
  function current(){const a=authorization();if(!a||a.token!==pinnedToken){stop('authorization-lost');return null}return a}
  function fail(gen,reason,fatal=false){lastFailure=reason;dispatch(lifecycle.failed(gen,{fatal}))}
  async function subscribe(action,record){
    const a=current();if(!a)return;const controller=new AbortController();record.abort=controller;
    try{
      const response=await request(SUBSCRIPTIONS,{method:'POST',redirect:'error',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(8000)]),headers:{Authorization:'Bearer '+a.token,'Client-Id':clientId,'Content-Type':'application/json'},body:JSON.stringify(action.body)});
      if(sockets.get(action.generation)!==record||!current()){await response.body?.cancel().catch(()=>{});return}
      if(response.status!==202){await response.body?.cancel().catch(()=>{});const fatal=response.status<500;fail(action.generation,response.status===429?'rate-limited':response.status===401||response.status===403?'authorization-rejected':'subscription-rejected',fatal);return}
      const data=await readResponse(response);
      if(sockets.get(action.generation)!==record||!current())return;
      dispatch(lifecycle.subscribed(action.generation,Array.isArray(data?.data)&&data.data.length===1?data.data[0]:null));
    }catch{if(sockets.get(action.generation)===record)fail(action.generation,'subscription-request-failed')}
    finally{if(record.abort===controller)record.abort=null}
  }
  function dispatch(actions){
    for(const action of actions){
      if(action.kind==='close'){close(action.generation);continue}
      if(!current())break;
      if(action.kind==='connect'){
        let socket;try{socket=openSocket(action.url)}catch{fail(action.generation,'socket-open-failed');continue}
        const record={socket,abort:null};sockets.set(action.generation,record);
        const isCurrent=()=>sockets.get(action.generation)===record;
        try{
          socket.addEventListener('message',event=>{if(isCurrent()&&current())dispatch(lifecycle.receive(action.generation,event.data))});
          socket.addEventListener('error',()=>{if(isCurrent())fail(action.generation,'socket-error')});
          socket.addEventListener('close',event=>{if(isCurrent())fail(action.generation,'socket-closed',[4001,4002].includes(event.code))});
        }catch{fail(action.generation,'socket-interface-failed',true)}
      }else if(action.kind==='subscribe'){
        const record=sockets.get(action.generation);if(record)void subscribe(action,record);
      }
    }
    clean()
  }
  function pulse(){if(pinnedToken!==null&&current())dispatch(lifecycle.tick())}
  function start(){
    if(lifecycle.status().state!=='idle')return status();const a=authorization();if(!a){lastFailure='authorization-required';return status()}
    pinnedToken=a.token;lastFailure=null;timer=setIntervalFn(pulse,250);timer?.unref?.();dispatch(lifecycle.start());return status()
  }
  function status(){return {...lifecycle.status(),lastFailure}}
  return Object.freeze({start,stop:()=>stop(),status,snapshot:()=>pinnedToken!==null&&current()?lifecycle.snapshot():[]});
}
