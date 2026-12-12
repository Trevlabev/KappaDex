import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {createHash} from 'node:crypto';
import {createHostedRelay,HOSTED_LIMITS} from '../relay-hosted.mjs';
const digest=x=>createHash('sha256').update(x).digest('hex');
const keys=['a'.repeat(64),'b'.repeat(64),'c'.repeat(64)];
test('hosted pilot enforces exact origin, invitation consumption, session isolation, byte budget and expiry',async()=>{
 let relay,time=100;
 const server=http.createServer(async(req,res)=>{if(!await relay.handle(req,res)){res.writeHead(404);res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port,base=origin+'/lite/__hosted-relay/';
 relay=createHostedRelay({origin,allowLoopback:true,inviteHashes:keys.map(digest),maxConcurrent:2,maxProcessBytes:128*1024*1024,now:()=>time});
 const post=(action,headers={},body)=>fetch(base+action,{method:'POST',headers:{Origin:origin,'X-KD-Relay':'1',...headers},body});
 const invite=key=>({'X-KD-Consent':'hosted-digest','X-KD-Invite':key});
 const session=id=>({'X-KD-Session':id});
 const bytes=Buffer.from([26,69,223,163,7,8]);
 const chunk=(id,seq,b=bytes)=>post('chunk',{...session(id),'X-KD-Sequence':String(seq),'Content-Type':'application/octet-stream'},b);
 try{
  assert.equal((await post('start',{...invite(keys[0]),Origin:'https://example.com'})).status,403);
  assert.equal((await post('start',{'X-KD-Invite':keys[0]})).status,400);
  assert.equal((await post('start',invite('d'.repeat(64)))).status,401);
  const one=await(await post('start',invite(keys[0]))).json();
  assert.equal(one.mode,'hosted-digest');assert.match(one.session,/^[a-f0-9]{48}$/);
  assert.equal((await post('start',invite(keys[0]))).status,401);
  const two=await(await post('start',invite(keys[1]))).json();
  assert.notEqual(one.session,two.session);assert.equal((await post('start',invite(keys[2]))).status,429);
  assert.equal((await chunk('0'.repeat(48),0)).status,404);
  assert.equal((await chunk(two.session,1)).status,409);assert.equal((await chunk(two.session,0)).status,404);
  assert.deepEqual(await(await chunk(one.session,0)).json(),{sequence:0,bytes:bytes.length});
  const receipt=await(await post('finish',session(one.session))).json();
  assert.deepEqual(receipt,{bytes:bytes.length,chunks:1,sha256:digest(bytes),mode:'hosted-digest'});
  assert.equal((await post('finish',session(one.session))).status,404);
  assert.equal((await post('start',invite(keys[2]))).status,429);assert.equal((await(await fetch(base+'status')).json()).available,false);
  // A fresh explicit pilot run has a new budget; expiration never refunds reserved bytes.
  relay.dispose();relay=createHostedRelay({origin,allowLoopback:true,inviteHashes:keys.map(digest),now:()=>time});
  const expired=await(await post('start',invite(keys[0]))).json();time+=HOSTED_LIMITS.sessionMs+1;
  assert.equal((await chunk(expired.session,0)).status,404);assert.equal((await post('start',invite(keys[1]))).status,429);
  relay.dispose();relay=createHostedRelay({origin,allowLoopback:true,inviteHashes:keys.map(digest),now:()=>time});
  const bounded=await(await post('start',invite(keys[0]))).json();
  assert.equal((await chunk(bounded.session,0,Buffer.alloc(HOSTED_LIMITS.maxChunkBytes+1))).status,413);
  assert.equal((await chunk(bounded.session,0)).status,404);assert.equal((await post('start',invite(keys[1]))).status,429);
 }finally{relay.dispose();await new Promise(r=>server.close(r))}
});
test('hosted config fails closed on insecure origin or invalid invitation/budget',()=>{
 const inviteHashes=keys.map(digest);
 assert.throws(()=>createHostedRelay({origin:'http://example.com',inviteHashes}));
 assert.throws(()=>createHostedRelay({origin:'https://example.com/path',inviteHashes}));
 assert.throws(()=>createHostedRelay({origin:'https://example.com',inviteHashes:[]}));
 assert.throws(()=>createHostedRelay({origin:'https://example.com',inviteHashes,maxConcurrent:3}));
});
