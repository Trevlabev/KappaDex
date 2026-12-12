// Opt-in loopback-only QA receiver; optional fixed local FLV sink. No Twitch or CORS.
import {createHash,randomBytes} from 'node:crypto';
const PREFIX='/lite/__relay/',MAX_CHUNK=2*1024*1024,MAX_TOTAL=64*1024*1024,TTL=75000;
export function createLoopbackReceiver({now=Date.now,openEncoder=null}={}){
 let active=null,verifiedOutput=false;
 function remove(x){if(active===x)active=null;clearTimeout(x.timer);return x.encoder?.abort()}
 function arm(x,ms){clearTimeout(x.timer);x.expires=now()+ms;x.timer=setTimeout(()=>{void remove(x)},ms);x.timer.unref?.()}
 const expire=()=>{if(active&&now()>=active.expires)void remove(active)};
 const json=(res,code,value)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value))};
 const reject=(req,res,code,message)=>{req.resume();json(res,code,{error:message});return true};
 async function handle(req,res){
  const pathname=new URL(req.url,'http://127.0.0.1').pathname;if(!pathname.startsWith(PREFIX))return false;
  expire();const host=req.headers.host||'',port=req.socket.localPort;
  if(req.socket.remoteAddress!=='127.0.0.1'||host!=='127.0.0.1:'+port)return reject(req,res,403,'Loopback only');
  const action=pathname.slice(PREFIX.length);
  if(action==='status'&&req.method==='GET'){json(res,200,{protocol:'kd-loopback-v1',active:!!active,mode:openEncoder?'flv':'digest',available:!verifiedOutput});return true}
  if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['x-kd-relay']!=='1')return reject(req,res,403,'Same-origin explicit request required');
  if(action==='start'){
   if(req.headers['content-length']&&req.headers['content-length']!=='0'||req.headers['transfer-encoding'])return reject(req,res,400,'Unexpected request body');
   if(active)return reject(req,res,409,'A loopback test is already active');
   if(verifiedOutput)return reject(req,res,409,'One verified FLV per server run; restart intentionally for another test');
   const x={id:randomBytes(24).toString('hex'),expires:0,bytes:0,next:0,hash:createHash('sha256'),busy:true,encoder:null,timer:null};active=x;arm(x,TTL);
   try{if(openEncoder)x.encoder=await openEncoder();if(active!==x){await x.encoder?.abort();return reject(req,res,409,'Session expired')}x.busy=false;json(res,201,{session:x.id,mode:openEncoder?'flv':'digest'});return true}
   catch{await remove(x);return reject(req,res,503,'Local encoder could not start')}
  }
  const x=active;if(!x||req.headers['x-kd-session']!==x.id)return reject(req,res,404,'No matching session');
  if(action==='abort'){void remove(x);json(res,200,{aborted:true});return true}
  if(x.busy)return reject(req,res,409,'Concurrent request rejected');
  if(action==='finish'){
   if(!x.next)return reject(req,res,409,'No encoded media received');
   x.busy=true;
   try{
    let encoding=null;if(x.encoder){arm(x,35000);encoding=await x.encoder.finish();if(active!==x)throw Error('Session canceled');x.encoder.commit();verifiedOutput=true}
    active=null;clearTimeout(x.timer);json(res,200,{bytes:x.bytes,chunks:x.next,sha256:x.hash.digest('hex'),...(encoding?{encoding}:{})});return true
   }catch{await remove(x);return reject(req,res,422,'Local FLV conversion failed or was canceled')}
  }
  if(action!=='chunk')return reject(req,res,404,'Unknown action');
  const length=Number(req.headers['content-length']),seq=req.headers['x-kd-sequence'];
  if(req.headers['content-type']!=='application/octet-stream'||!Number.isSafeInteger(length)||length<1||length>MAX_CHUNK||x.bytes+length>MAX_TOTAL)return reject(req,res,413,'Media chunk/session limit');
  if(seq!==String(x.next))return reject(req,res,409,'Invalid sequence');
  x.busy=true;
  try{
   let count=0;const blocks=[];for await(const block of req){count+=block.length;if(count>length||count>MAX_CHUNK)throw Error('Chunk too large');blocks.push(block)}
   if(active!==x||now()>=x.expires||count!==length)throw Error('Session expired or incomplete chunk');
   const bytes=Buffer.concat(blocks,count);
   if(x.next===0&&(bytes.length<4||!bytes.subarray(0,4).equals(Buffer.from([26,69,223,163]))))throw Error('Expected WebM header');
   if(x.encoder)await x.encoder.write(bytes);if(active!==x)throw Error('Session canceled');x.hash.update(bytes);x.bytes+=count;const sequence=x.next++;
   json(res,200,{sequence,bytes:x.bytes});
  }catch{void remove(x);if(!res.headersSent&&!res.destroyed)json(res,400,{error:'Incomplete or invalid media; session discarded'})}finally{x.busy=false}
  return true
 }
 return{handle,dispose(){if(active)void remove(active)}}
}
