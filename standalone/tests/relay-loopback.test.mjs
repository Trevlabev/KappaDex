import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {createHash} from 'node:crypto';
import {createLoopbackReceiver} from '../relay-loopback.mjs';
test('loopback receiver rejects cross-origin, concurrent sessions, bad sequence and enforces digest receipts',async()=>{
 let time=0;const relay=createLoopbackReceiver({now:()=>time});
 const server=http.createServer(async(req,res)=>{if(!await relay.handle(req,res)){res.writeHead(404);res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port,base=origin+'/lite/__relay/';
 const send=(action,headers={},body)=>fetch(base+action,{method:'POST',headers:{Origin:origin,'X-KD-Relay':'1',...headers},body});
 try{
  assert.equal((await send('start',{Origin:'https://example.com'})).status,403);
  const start=await send('start');assert.equal(start.status,201);const {session}=await start.json();
  const h={'X-KD-Session':session};assert.equal((await send('start')).status,409);
  const bytes=Buffer.from([26,69,223,163,1,2,3]),chunkHeaders={...h,'Content-Type':'application/octet-stream'};
  assert.equal((await send('chunk',{...chunkHeaders,'X-KD-Sequence':'1'},bytes)).status,409);
  assert.equal((await send('chunk',{...chunkHeaders,'X-KD-Sequence':'0'},Buffer.alloc(2*1024*1024+1))).status,413);
  const ack=await(await send('chunk',{...chunkHeaders,'X-KD-Sequence':'0'},bytes)).json();assert.deepEqual(ack,{sequence:0,bytes:bytes.length});
  assert.equal((await send('chunk',{...chunkHeaders,'X-KD-Sequence':'0'},bytes)).status,409);
  const next=Buffer.from([4,5]);assert.equal((await send('chunk',{...chunkHeaders,'X-KD-Sequence':'1'},next)).status,200);
  const receipt=await(await send('finish',h)).json();assert.deepEqual(receipt,{bytes:9,chunks:2,sha256:createHash('sha256').update(bytes).update(next).digest('hex')});
  assert.equal((await send('finish',h)).status,404);
  const again=await(await send('start')).json();time=76000;assert.equal((await send('finish',{'X-KD-Session':again.session})).status,404);
  const aborted=await(await send('start')).json();assert.equal((await send('abort',{'X-KD-Session':aborted.session})).status,200);assert.equal((await(await fetch(base+'status')).json()).active,false)
 }finally{relay.dispose();await new Promise(r=>server.close(r))}
});
