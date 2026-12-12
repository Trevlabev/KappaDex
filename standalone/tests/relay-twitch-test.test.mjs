import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {twitchTestTarget,twitchTestArgs} from '../relay-twitch-test.mjs';
import {createLoopbackReceiver} from '../relay-loopback.mjs';
test('fixed secure Twitch ingest and mandatory bandwidth flag; reject destination injection',()=>{
 const key='live_synthetic_12345678';
 assert.equal(twitchTestTarget(key),'rtmps://ingest.global-contribute.live-video.net/app/'+key+'?bandwidthtest=true');
 assert.equal(twitchTestArgs(key).at(-1),twitchTestTarget(key));assert.ok(twitchTestArgs(key).includes('-tls_verify'));
 for(const bad of [key+'?bandwidthtest=false',key+'/evil',key+'\n','https://example.com',''])assert.throws(()=>twitchTestTarget(bad))
});
test('Twitch test receiver requires consent and bounded key; mock encoder only, no external connection',async()=>{
 const key='live_synthetic_12345678';let opened=0;
 const relay=createLoopbackReceiver({mode:'twitch-test',openEncoder:async secret=>{assert.equal(secret,key);opened++;return{write:async()=>{},stats:()=>({frames:3,bytes:1234}),finish:async()=>({format:'flv',video:'h264',audio:'aac',mode:'twitch-bandwidth-test',frames:3,bytes:1234,ingestVerified:false}),commit(){},abort(){}}}});
 const server=http.createServer(async(req,res)=>{if(!await relay.handle(req,res)){res.writeHead(404);res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,base=origin+'/lite/__relay/';
 const send=(action,headers={},body)=>fetch(base+action,{method:'POST',headers:{Origin:origin,'X-KD-Relay':'1',...headers},body});
 try{const h={'X-KD-Consent':'bandwidth-test','Content-Type':'text/plain'};assert.equal((await send('start',{'Content-Type':'text/plain'},key)).status,400);assert.equal(opened,0);assert.equal((await send('start',h,key+'?bandwidthtest=false')).status,503);assert.equal(opened,0);
 const started=await(await send('start',h,key)).json();assert.equal(started.mode,'twitch-test');assert.equal(opened,1);assert.ok(!JSON.stringify(started).includes(key));
 const id={'X-KD-Session':started.session};const ack=await(await send('chunk',{...id,'X-KD-Sequence':'0','Content-Type':'application/octet-stream'},Buffer.from([26,69,223,163,1,2,3]))).json();assert.equal(ack.encoder.frames,3);
 const receipt=await(await send('finish',id)).json();assert.equal(receipt.encoding.ingestVerified,false);assert.ok(!JSON.stringify(receipt).includes(key));assert.equal((await send('start',h,key)).status,409)
 }finally{relay.dispose();await new Promise(r=>server.close(r))}
});
