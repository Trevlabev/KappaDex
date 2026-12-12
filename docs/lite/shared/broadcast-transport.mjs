// Local-only test transport. One ordered HTTP request at a time, no external destination.
const PATH='/lite/__relay/',MAX_CHUNK=2*1024*1024,MAX_PENDING=8*1024*1024,MAX_TOTAL=64*1024*1024;
export function loopbackAllowed(){return location.protocol==='http:'&&location.hostname==='127.0.0.1'}
export async function probeLoopback(){
 if(!loopbackAllowed())return false;
 try{const r=await fetch(PATH+'status',{cache:'no-store',signal:AbortSignal.timeout(2000)});if(!r.ok)return false;const info=await r.json();return info.protocol==='kd-loopback-v1'&&info.available!==false?{mode:info.mode==='flv'?'flv':'digest'}:false}catch{return false}
}
export async function openLoopbackTransport({onError=()=>{},isValid=()=>true}={}){
 if(!loopbackAllowed())throw Error('Loopback transport is restricted to the local development server.');
 const controller=new AbortController();
 async function request(action,session='',body=null,seq=null,signal=controller.signal){
  const headers={'X-KD-Relay':'1'};if(session)headers['X-KD-Session']=session;if(seq!==null)headers['X-KD-Sequence']=String(seq);if(body)headers['Content-Type']='application/octet-stream';
  const response=await fetch(PATH+action,{method:'POST',headers,body,cache:'no-store',signal:AbortSignal.any([signal,AbortSignal.timeout(action==='finish'?35000:5000)])});
  if(!response.ok)throw Error('Loopback '+action+' failed (HTTP '+response.status+').');
  return response.json()
 }
 const opened=await request('start'),id=opened.session;if(!/^[a-f0-9]{48}$/.test(id||''))throw Error('Invalid loopback session receipt.');
 let next=0,pending=0,total=0,acked=0,chunks=0,tail=Promise.resolve(),error=null,closed=false,finishing=false,cleanup=null;
 function abort(){if(cleanup)return cleanup;closed=true;controller.abort();cleanup=request('abort',id,null,null,new AbortController().signal).catch(()=>{});return cleanup}
 function fail(e){if(error||closed)return;error=e instanceof Error?e:Error(String(e));void abort();onError(error)}
 function push(blob){
  if(closed||finishing||error)throw error||Error('Loopback session is closed.');
  if(!isValid())throw Error('Capture identity changed.');
  if(!blob?.size)return;
  if(blob.size>MAX_CHUNK||pending+blob.size>MAX_PENDING||total+blob.size>MAX_TOTAL){const e=Error('Loopback queue or session limit exceeded. Test stopped; no media silently dropped.');fail(e);throw e}
  const seq=next++;pending+=blob.size;total+=blob.size;
  tail=tail.then(async()=>{if(error||closed)return;if(!isValid())throw Error('Capture identity changed.');const ack=await request('chunk',id,blob,seq);if(ack.sequence!==seq||ack.bytes!==acked+blob.size)throw Error('Loopback acknowledgement mismatch.');acked=ack.bytes;chunks++}).catch(fail).finally(()=>{pending-=blob.size});
 }
 async function finish(){
  if(error)throw error;if(closed||finishing)throw Error('Loopback session is closed.');finishing=true;
  try{await tail;if(error||closed)throw error||Error('Loopback session aborted.');if(!isValid())throw Error('Capture identity changed.');const receipt=await request('finish',id);if(receipt.bytes!==total||receipt.chunks!==next||!(/^[a-f0-9]{64}$/.test(receipt.sha256)))throw Error('Loopback receipt mismatch.');if(opened.mode==='flv'&&(!receipt.encoding||receipt.encoding.format!=='flv'||receipt.encoding.video!=='h264'||receipt.encoding.audio!=='aac'||receipt.encoding.bytes<1000))throw Error('FLV verification receipt missing.');closed=true;return receipt}catch(e){void abort();throw e}
 }
 return{push,finish,abort,stats:()=>({pendingBytes:pending,sentBytes:acked,acknowledgedChunks:chunks})}
}
