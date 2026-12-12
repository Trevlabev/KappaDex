// Opt-in, loopback-only QA receiver. No Twitch, FFmpeg, CORS, persistence or user accounts.
import {createHash,randomBytes} from 'node:crypto';
const PREFIX='/lite/__relay/',MAX_CHUNK=2*1024*1024,MAX_TOTAL=64*1024*1024,TTL=75000;
export function createLoopbackReceiver({now=Date.now}={}){
 let active=null;
 const expire=()=>{if(active&&now()>=active.expires)active=null};
 const json=(res,code,value)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value))};
 const reject=(req,res,code,message)=>{req.resume();json(res,code,{error:message});return true};
 async function handle(req,res){
  const pathname=new URL(req.url,'http://127.0.0.1').pathname;if(!pathname.startsWith(PREFIX))return false;
  expire();const host=req.headers.host||'',port=req.socket.localPort;
  if(req.socket.remoteAddress!=='127.0.0.1'||host!=='127.0.0.1:'+port)return reject(req,res,403,'Loopback only');
  const action=pathname.slice(PREFIX.length);
  if(action==='status'&&req.method==='GET'){json(res,200,{protocol:'kd-loopback-v1',active:!!active});return true}
  if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['x-kd-relay']!=='1')return reject(req,res,403,'Same-origin explicit request required');
  if(action==='start'){
   if(req.headers['content-length']&&req.headers['content-length']!=='0'||req.headers['transfer-encoding'])return reject(req,res,400,'Unexpected request body');
   if(active)return reject(req,res,409,'A loopback test is already active');
   active={id:randomBytes(24).toString('hex'),expires:now()+TTL,bytes:0,next:0,hash:createHash('sha256'),busy:false};
   json(res,201,{session:active.id});return true
  }
  const x=active;if(!x||req.headers['x-kd-session']!==x.id)return reject(req,res,404,'No matching session');
  if(action==='abort'){active=null;json(res,200,{aborted:true});return true}
  if(x.busy)return reject(req,res,409,'Concurrent request rejected');
  if(action==='finish'){
   if(!x.next)return reject(req,res,409,'No encoded media received');
   active=null;json(res,200,{bytes:x.bytes,chunks:x.next,sha256:x.hash.digest('hex')});return true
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
   x.hash.update(bytes);x.bytes+=count;const sequence=x.next++;
   json(res,200,{sequence,bytes:x.bytes});
  }catch{if(active===x)active=null;if(!res.headersSent&&!res.destroyed)json(res,400,{error:'Incomplete or invalid media; session discarded'})}finally{x.busy=false}
  return true
 }
 return{handle,dispose(){active=null}}
}
