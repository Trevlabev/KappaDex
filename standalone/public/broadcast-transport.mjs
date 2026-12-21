// Ordered, bounded browser Program transport. Hosted live is explicitly admitted.
const LOOPBACK_PATH='/lite/__relay/',HOSTED_PATH='/lite/__hosted-relay/',MAX_CHUNK=2*1024*1024,MAX_PENDING=8*1024*1024,MAX_TOTAL=64*1024*1024;
export function loopbackAllowed(){return location.protocol==='http:'&&location.hostname==='127.0.0.1'}
export async function probeLoopback(){
 if(!loopbackAllowed())return false;
 try{const r=await fetch(LOOPBACK_PATH+'status',{cache:'no-store',signal:AbortSignal.timeout(2000)});if(!r.ok)return false;const info=await r.json();return info.protocol==='kd-loopback-v1'&&info.available!==false?{mode:['flv','twitch-test'].includes(info.mode)?info.mode:'digest'}:false}catch{return false}
}
export async function probeHostedRelay(){
 if(location.protocol!=='https:'&&!loopbackAllowed())return false;
 try{const r=await fetch(HOSTED_PATH+'status',{cache:'no-store',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(2000)});if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))return false;const h=await r.json();return h.protocol==='kd-hosted-v1'&&['hosted-digest','hosted-flv','hosted-twitch-test','hosted-twitch-live'].includes(h.mode)&&h.available?{mode:h.mode}:false}catch{return false}
}
export async function openLoopbackTransport(options={}){
 if(!loopbackAllowed())throw Error('Loopback transport is restricted to the local development server.');return openTransport(LOOPBACK_PATH,options)
}
export async function openHostedTransport(options={}){
 if(location.protocol!=='https:'&&!loopbackAllowed())throw Error('Secure origin required.');const mode=options.mode||'hosted-digest';if(!['hosted-digest','hosted-flv','hosted-twitch-test','hosted-twitch-live'].includes(mode))throw Error('Invalid hosted relay mode.');return openTransport(HOSTED_PATH,{...options,mode})
}
async function openTransport(PATH,{onError=()=>{},isValid=()=>true,mode='digest',key=null}={}){
 const maxTotal=mode==='hosted-twitch-live'?512*1024*1024:MAX_TOTAL;
 const controller=new AbortController();
 async function request(action,session='',body=null,seq=null,signal=controller.signal){
  const headers={'X-KD-Relay':'1'};if(session)headers['X-KD-Session']=session;if(seq!==null)headers['X-KD-Sequence']=String(seq);if(body)headers['Content-Type']=action==='start'?'text/plain':'application/octet-stream';if(action==='start'&&mode==='twitch-test')headers['X-KD-Consent']='bandwidth-test';if(action==='start'&&['hosted-digest','hosted-flv','hosted-twitch-test','hosted-twitch-live'].includes(mode)){headers['X-KD-Consent']=mode;headers['X-KD-Invite']=key}
  const response=await fetch(PATH+action,{method:'POST',headers,body,cache:'no-store',redirect:'error',credentials:'omit',signal:AbortSignal.any([signal,AbortSignal.timeout(action==='finish'?38000:5000)])});
  if(!response.ok)throw Error('Loopback '+action+' failed (HTTP '+response.status+').');
  return response.json()
 }
 let opened;try{opened=await request('start','',mode==='twitch-test'?key:null)}finally{key=null}const id=opened.session;if(!/^[a-f0-9]{48}$/.test(id||''))throw Error('Invalid loopback session receipt.');
 let encoderStats=null,next=0,pending=0,total=0,acked=0,chunks=0,tail=Promise.resolve(),error=null,closed=false,finishing=false,cleanup=null;
 function abort(){if(cleanup)return cleanup;closed=true;controller.abort();cleanup=request('abort',id,null,null,new AbortController().signal).catch(()=>{});return cleanup}
 if(opened.mode!==mode){void abort();throw Error('Relay mode changed. Reload the monitor.');}
 function fail(e){if(error||closed)return;error=e instanceof Error?e:Error(String(e));void abort();onError(error)}
 function push(blob){
  if(closed||finishing||error)throw error||Error('Loopback session is closed.');
  if(!isValid())throw Error('Capture identity changed.');
  if(!blob?.size)return;
  if(blob.size>MAX_CHUNK||pending+blob.size>MAX_PENDING||total+blob.size>maxTotal){const e=Error('Loopback queue or session limit exceeded. Test stopped; no media silently dropped.');fail(e);throw e}
  const seq=next++;pending+=blob.size;total+=blob.size;
  tail=tail.then(async()=>{if(error||closed)return;if(!isValid())throw Error('Capture identity changed.');const ack=await request('chunk',id,blob,seq);if(ack.sequence!==seq||ack.bytes!==acked+blob.size)throw Error('Loopback acknowledgement mismatch.');acked=ack.bytes;chunks++;if(ack.encoder)encoderStats=ack.encoder}).catch(fail).finally(()=>{pending-=blob.size});
 }
 async function finish(){
  if(error)throw error;if(closed||finishing)throw Error('Loopback session is closed.');finishing=true;
  try{await tail;if(error||closed)throw error||Error('Loopback session aborted.');if(!isValid())throw Error('Capture identity changed.');const receipt=await request('finish',id);if(receipt.bytes!==total||receipt.chunks!==next||!(/^[a-f0-9]{64}$/.test(receipt.sha256)))throw Error('Loopback receipt mismatch.');if(['hosted-digest','hosted-flv','hosted-twitch-test','hosted-twitch-live'].includes(mode)&&receipt.mode!==mode)throw Error('Hosted relay receipt mismatch.');if(['hosted-flv','hosted-twitch-test','hosted-twitch-live'].includes(mode)&&(!receipt.encoding||receipt.encoding.retained!==false))throw Error('Hosted encoder cleanup receipt missing.');if(['twitch-test','hosted-twitch-test'].includes(mode)&&(!receipt.encoding||receipt.encoding.mode!=='twitch-bandwidth-test'||receipt.encoding.ingestVerified!==false||!Number.isSafeInteger(receipt.encoding.frames)||receipt.encoding.frames<1))throw Error('Twitch test encoder receipt missing.');if(mode==='hosted-twitch-live'&&(!receipt.encoding||receipt.encoding.mode!=='twitch-live'||receipt.encoding.ingestVerified!==false||receipt.encoding.format!=='flv'||receipt.encoding.video!=='h264'||receipt.encoding.audio!=='aac'||!Number.isSafeInteger(receipt.encoding.frames)||receipt.encoding.frames<1))throw Error('Twitch live encoder receipt missing.');if(['flv','hosted-flv'].includes(opened.mode)&&(!receipt.encoding||receipt.encoding.format!=='flv'||receipt.encoding.video!=='h264'||receipt.encoding.audio!=='aac'||receipt.encoding.bytes<1000))throw Error('FLV verification receipt missing.');closed=true;return receipt}catch(e){void abort();throw e}
 }
 return{push,finish,abort,stats:()=>({pendingBytes:pending,sentBytes:acked,acknowledgedChunks:chunks,encoder:encoderStats})}
}
