// Private local-server coordinator. No connection until explicit start.
import {createEventSubTransport} from './twitch-eventsub-transport.mjs';
const terminal=new Set(['stopped','failed','revoked']);
export function createTwitchAudience({session,clientId,openSocket=typeof WebSocket==='function'?url=>new WebSocket(url):null,request=globalThis.fetch,transportFactory=createEventSubTransport}={}){
  let transport=null,handledTerminal=false;
  const supported=typeof openSocket==='function';
  const idle=()=>({supported,state:'idle',buffered:0,dropped:0,retries:0,gaps:0,lastFailure:null,moderationReady:false,moderationFailure:null,subscriptionCount:0,moderatedRemoved:0,suppressed:0});
  function synchronize(){
    if(!transport)return idle();
    // snapshot synchronously checks expiry/token identity and clears private data.
    transport.snapshot();let s=transport.status();
    if(!handledTerminal&&(s.state==='revoked'||s.lastFailure==='authorization-rejected')){handledTerminal=true;session.disconnect()}
    return {supported,...s};
  }
  function start(){
    const current=synchronize();
    if(!supported)return {...current,lastFailure:'websocket-unavailable'};
    if(transport&&!terminal.has(current.state))return current;
    const auth=session.getAuthorization();if(!auth)return {...current,lastFailure:'authorization-required'};
    handledTerminal=false;transport=transportFactory({clientId,readerId:auth.userId,getAuthorization:session.getAuthorization,openSocket,request});
    transport.start();return synchronize();
  }
  function stop(){transport?.stop();transport=null;handledTerminal=false;return idle()}
  function snapshot(){const status=synchronize();return {status,messages:transport?.snapshot()??[]}}
  return Object.freeze({start,stop,status:synchronize,snapshot});
}
