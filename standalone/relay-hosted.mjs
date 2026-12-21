// Private invite-only hosted transport: digest, disposable FLV, or operator-bound Twitch test.
// Optional durable admission ledger; in-memory mode is retained only for isolated QA.
import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
const PREFIX='/lite/__hosted-relay/';
const MiB=1024*1024;
export const HOSTED_LIMITS=Object.freeze({maxInvites:16,maxConcurrent:2,maxSessionBytes:64*MiB,maxProcessBytes:128*MiB,maxChunkBytes:2*MiB,maxChunks:256,sessionMs:75000});
export const HOSTED_LIVE_LIMITS=Object.freeze({...HOSTED_LIMITS,maxConcurrent:1,maxSessionBytes:512*MiB,maxProcessBytes:512*MiB,maxChunks:2048,sessionMs:915000});
const hash=value=>createHash('sha256').update(value).digest();
export function createHostedRelay({origin,inviteHashes,maxConcurrent=1,maxProcessBytes=64*MiB,now=Date.now,allowLoopback=false,ledger=null,openWorker=null,mode=openWorker?'hosted-flv':'hosted-digest'}={}){
 const limits=mode==='hosted-twitch-live'?HOSTED_LIVE_LIMITS:HOSTED_LIMITS;
 const parsed=new URL(origin);
 if(parsed.origin!==origin||!(parsed.protocol==='https:'||allowLoopback&&parsed.protocol==='http:'&&parsed.hostname==='127.0.0.1'))throw Error('An exact HTTPS origin is required.');
 if(!Array.isArray(inviteHashes)||inviteHashes.length<1||inviteHashes.length>limits.maxInvites||inviteHashes.some(h=>typeof h!=='string'||!(/^[a-f0-9]{64}$/.test(h)))||new Set(inviteHashes).size!==inviteHashes.length)throw Error('Configure 1–16 distinct SHA-256 invite hashes.');
 if(!Number.isInteger(maxConcurrent)||maxConcurrent<1||maxConcurrent>limits.maxConcurrent||!Number.isSafeInteger(maxProcessBytes)||maxProcessBytes<1||maxProcessBytes>limits.maxProcessBytes)throw Error('Invalid relay budget.');
 if(openWorker!==null&&(typeof openWorker!=='function'||maxConcurrent!==1||!ledger))throw Error('Hosted encoding requires durable ledger and one worker.');
 if(!['hosted-digest','hosted-flv','hosted-twitch-test','hosted-twitch-live'].includes(mode)||!!openWorker!==(mode!=='hosted-digest'))throw Error('Invalid hosted relay mode.');
 if(mode==='hosted-twitch-live'&&(!ledger||ledger.snapshot?.().budget!==limits.maxSessionBytes||maxProcessBytes!==limits.maxProcessBytes))throw Error('Live Twitch requires its own bounded ledger.');
 const invites=inviteHashes.map(h=>Buffer.from(h,'hex')),sessions=new Map(),retiring=new Set();
 let reserved=0,disposed=false,cleanupFailed=false;
 const json=(res,status,value)=>{if(!res.destroyed&&!res.headersSent){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});res.end(JSON.stringify(value))}};
 function reject(req,res,status,error){req.resume();json(res,status,{error});return true}
 function remove(x){
  if(sessions.get(x.id)!==x)return x.cleanup||Promise.resolve();
  sessions.delete(x.id);clearTimeout(x.timer);x.canceled=true;
  if(!openWorker)return Promise.resolve();
  retiring.add(x);
  x.cleanup=(async()=>{try{await x.opening?.catch(()=>{});await x.worker?.abort()}catch{cleanupFailed=true}finally{retiring.delete(x)}})();
  return x.cleanup
 }
 function expire(){for(const x of sessions.values())if(now()>=x.expires)remove(x)}
 // Reserve the full maximum per admitted session; never refund on abort or failure.
 // With the default 64 MiB process budget this permits exactly one session per run.
 const available=()=>!disposed&&!cleanupFailed&&retiring.size===0&&invites.some(h=>!ledger?.hasConsumed(h.toString('hex')))&&(ledger?ledger.available():reserved+limits.maxSessionBytes<=maxProcessBytes)&&sessions.size<maxConcurrent;
 async function handle(req,res){
  const pathname=new URL(req.url,'http://127.0.0.1').pathname;if(!pathname.startsWith(PREFIX))return false;
  expire();const action=pathname.slice(PREFIX.length);
  if(disposed)return reject(req,res,503,'Relay disabled');
  if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin'&&req.headers['sec-fetch-site']!=='none')return reject(req,res,403,'Same-origin only');
  if(action==='status'&&req.method==='GET'){json(res,200,{protocol:'kd-hosted-v1',mode,available:available()});return true}
  if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-kd-relay']!=='1')return reject(req,res,403,'Same-origin request required');
  if(req.headers['transfer-encoding'])return reject(req,res,400,'Fixed body length required');
  if(action!=='chunk'&&req.headers['content-length']&&req.headers['content-length']!=='0')return reject(req,res,400,'Unexpected request body');
  if(action==='start'){
   if(req.headers['x-kd-consent']!==mode)return reject(req,res,400,'Explicit media transfer consent required');
   const invite=req.headers['x-kd-invite'];if(typeof invite!=='string'||!(/^[a-f0-9]{64}$/.test(invite)))return reject(req,res,401,'Invalid invitation');
   const digest=hash(invite),i=invites.findIndex(candidate=>timingSafeEqual(candidate,digest));
   if(i<0||ledger?.hasConsumed(digest.toString('hex')))return reject(req,res,401,'Invalid or consumed invitation');
   if(!available()||sessions.size>=maxConcurrent)return reject(req,res,429,'Relay capacity unavailable');
   if(ledger){try{if(!ledger.reserve(digest.toString('hex')))return reject(req,res,429,'Durable relay capacity unavailable')}catch{return reject(req,res,503,'Admission ledger unavailable')}}else reserved+=limits.maxSessionBytes;
   invites.splice(i,1);
   const id=randomBytes(24).toString('hex'),x={id,expires:now()+limits.sessionMs,bytes:0,next:0,digest:createHash('sha256'),busy:!!openWorker,timer:null,worker:null,opening:null,canceled:false,cleanup:null};
   sessions.set(id,x);x.timer=setTimeout(()=>remove(x),limits.sessionMs);x.timer.unref?.();
   if(openWorker){
    x.opening=Promise.resolve().then(()=>openWorker()).then(worker=>{x.worker=worker});
    try{await x.opening;if(sessions.get(id)!==x){await x.cleanup;return reject(req,res,409,'Admission expired')}x.busy=false}
    catch{cleanupFailed=true;await remove(x);return reject(req,res,503,'Encoder worker unavailable; operator review required')}
   }
   json(res,201,{session:id,mode});return true
  }
  const id=req.headers['x-kd-session'],x=typeof id==='string'?sessions.get(id):null;
  if(!x)return reject(req,res,404,'No matching session');
  if(action==='abort'){await remove(x);json(res,200,{aborted:true});return true}
  if(x.busy)return reject(req,res,409,'Concurrent request rejected');
  if(action==='finish'){
   if(!x.next)return reject(req,res,409,'No media received');
   x.busy=true;
   try{
    let encoding=null;
    if(x.worker){clearTimeout(x.timer);x.expires=now()+35000;x.timer=setTimeout(()=>{void remove(x)},35000);x.timer.unref?.();encoding=await x.worker.finish();if(sessions.get(id)!==x||encoding?.retained!==false||encoding.format!=='flv'||encoding.video!=='h264'||encoding.audio!=='aac'||['hosted-twitch-test','hosted-twitch-live'].includes(mode)&&(encoding.mode!==(mode==='hosted-twitch-live'?'twitch-live':'twitch-bandwidth-test')||encoding.ingestVerified!==false||!Number.isSafeInteger(encoding.frames)||encoding.frames<1))throw Error('Worker verification failed')}
    const receipt={bytes:x.bytes,chunks:x.next,sha256:x.digest.digest('hex'),mode,...(encoding?{encoding}:{})};
    await remove(x);if(cleanupFailed)throw Error('Worker cleanup failed');json(res,200,receipt);return true
   }catch{await remove(x);return reject(req,res,422,'Hosted encoder verification or cleanup failed')}
  }
  if(action!=='chunk')return reject(req,res,404,'Unknown action');
  const length=Number(req.headers['content-length']);
  if(req.headers['content-type']!=='application/octet-stream'||!Number.isSafeInteger(length)||length<1||length>limits.maxChunkBytes||x.bytes+length>limits.maxSessionBytes||x.next>=limits.maxChunks){remove(x);return reject(req,res,413,'Media limit reached; session closed')}
  if(req.headers['x-kd-sequence']!==String(x.next)){remove(x);return reject(req,res,409,'Sequence mismatch; session closed')}
  x.busy=true;
  try{
   let count=0;const parts=[];
   for await(const part of req){count+=part.length;if(count>length||count>limits.maxChunkBytes||sessions.get(id)!==x||now()>=x.expires)throw Error('Invalid chunk');parts.push(part)}
   if(count!==length||sessions.get(id)!==x||now()>=x.expires)throw Error('Incomplete or expired chunk');
   const bytes=Buffer.concat(parts,count);
   if(x.next===0&&(bytes.length<4||!bytes.subarray(0,4).equals(Buffer.from([26,69,223,163]))))throw Error('Invalid WebM header');
   if(x.worker)await x.worker.write(bytes);if(sessions.get(id)!==x||now()>=x.expires)throw Error('Expired or canceled');x.digest.update(bytes);x.bytes+=count;json(res,200,{sequence:x.next++,bytes:x.bytes,...(['hosted-twitch-test','hosted-twitch-live'].includes(mode)&&x.worker?.stats?{encoder:x.worker.stats()}: {})});
  }catch{remove(x);json(res,400,{error:'Invalid media; session closed'})}finally{x.busy=false}
  return true
 }
 return{handle,health(){expire();const durable=ledger?.snapshot?.();return{healthy:!disposed&&!cleanupFailed&&(!ledger||durable?.healthy===true),available:available(),mode,activeSessions:sessions.size,retiringWorkers:retiring.size,reservedBytes:durable?.reserved??reserved,budgetBytes:durable?.budget??maxProcessBytes}},async dispose(){disposed=true;const pending=[...sessions.values()].map(remove);invites.length=0;await Promise.all([...pending,...[...retiring].map(x=>x.cleanup)])}}
}
