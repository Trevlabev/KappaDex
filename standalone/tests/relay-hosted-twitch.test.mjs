import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {mkdtemp,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createHostedRelay,HOSTED_LIMITS} from '../relay-hosted.mjs';
import {initializeRelayLedger,openRelayLedger} from '../relay-admissions.mjs';
import {createHostedTwitchFactory} from '../relay-hosted-twitch.mjs';
const hash=v=>createHash('sha256').update(v).digest('hex');
test('operator-bound hosted Twitch test: durable admission, exact consent, no client key, single-use worker and redacted receipt',async()=>{
 const root=await mkdtemp(path.join(os.tmpdir(),'kd-hosted-twitch-')),origin='https://example.com',invite='a'.repeat(64),key='live_synthetic_12345678',allocation=HOSTED_LIMITS.maxSessionBytes;
 let ledger,relay,server,opened=0,aborted=0,committed=0,written=0;
 try{
  const config={directory:root,origin,budget:allocation,allocation};await initializeRelayLedger(config);ledger=await openRelayLedger(config);
  const factory=createHostedTwitchFactory({encoder:'ffmpeg',key,makeEncoder:async options=>{opened++;assert.equal(options.key,key);assert.equal(options.strictCleanup,true);assert.equal(options.childEnv.KAPPADEX_RELAY_TWITCH_KEY,undefined);assert.equal(options.childEnv.KAPPADEX_RELAY_INVITE_HASHES,undefined);assert.equal(ledger.snapshot().reserved,allocation);
   return{async write(b){written+=b.length},stats:()=>({frames:3,bytes:1234}),async finish(){return{format:'flv',video:'h264',audio:'aac',mode:'twitch-bandwidth-test',frames:3,bytes:1234,ingestVerified:false}},commit(){committed++},async abort(){aborted++}}
  }});
  relay=createHostedRelay({origin,inviteHashes:[hash(invite)],ledger,mode:'hosted-twitch-test',openWorker:factory});
  server=http.createServer(async(req,res)=>{if(!await relay.handle(req,res)){res.writeHead(404);res.end()}});await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port+'/lite/__hosted-relay/';
  const post=(action,headers={},body)=>fetch(base+action,{method:'POST',headers:{Origin:origin,'X-KD-Relay':'1',...headers},body});
  const h={'X-KD-Consent':'hosted-twitch-test','X-KD-Invite':invite};
  assert.equal((await(await fetch(base+'status')).json()).mode,'hosted-twitch-test');
  assert.equal((await post('start',{...h,'X-KD-Consent':'hosted-flv'})).status,400);
  assert.equal((await post('start',h,key)).status,400);assert.equal(opened,0);assert.equal(ledger.snapshot().reserved,0);
  const response=await post('start',h);assert.equal(response.status,201);const admitted=await response.json();assert.equal(admitted.mode,'hosted-twitch-test');assert.equal(opened,1);
  assert.equal((await post('start',h)).status,401);await assert.rejects(factory(),/consumed/);
  const session={'X-KD-Session':admitted.session},data=Buffer.from([26,69,223,163,1,2]);
  const ack=await(await post('chunk',{...session,'X-KD-Sequence':'0','Content-Type':'application/octet-stream'},data)).json();assert.equal(ack.encoder.frames,3);assert.equal(written,data.length);
  const end=await post('finish',session);assert.equal(end.status,200);const receipt=await end.json();assert.equal(receipt.sha256,hash(data));assert.equal(receipt.encoding.ingestVerified,false);assert.equal(receipt.encoding.retained,false);assert.equal(committed,1);assert.equal(aborted,1);
  assert.ok(!JSON.stringify([admitted,ack,receipt]).includes(key));assert.ok(!JSON.stringify([admitted,ack,receipt]).includes(invite))
 }finally{await relay?.dispose();if(server)await new Promise(r=>server.close(r));await ledger?.close();await rm(root,{recursive:true,force:true})}
});
test('invalid hosted test credential fails before worker construction',()=>{assert.throws(()=>createHostedTwitchFactory({key:'live_fake?bandwidthtest=false'}),/credential|key/)});

test('Twitch live stays behind distinct consent and a dedicated durable allocation; no external network in fixture',async()=>{
 const {HOSTED_LIVE_LIMITS}=await import('../relay-hosted.mjs');
 const root=await mkdtemp(path.join(os.tmpdir(),'kd-live-fixture-')),origin='https://example.com',invite='1'.repeat(64),key='live_synthetic_1234',alloc=HOSTED_LIVE_LIMITS.maxSessionBytes;
 let ledger,relay,server,opens=0;
 const fake=createHostedTwitchFactory({live:true,key,makeEncoder:async()=>{opens++;return{async write(){},stats:()=>({frames:1}),async finish(){return {format:'flv',video:'h264',audio:'aac',mode:'twitch-live',frames:1,ingestVerified:false}},commit(){},async abort(){}}}});
 try{
  await initializeRelayLedger({directory:root,origin,budget:alloc,allocation:alloc});
  ledger=await openRelayLedger({directory:root,origin,budget:alloc,allocation:alloc});
  assert.throws(()=>createHostedRelay({origin,inviteHashes:[hash(invite)],ledger,mode:'hosted-twitch-live',openWorker:fake}),/own bounded ledger/);
  relay=createHostedRelay({origin,inviteHashes:[hash(invite)],ledger,maxProcessBytes:alloc,mode:'hosted-twitch-live',openWorker:fake});
  server=http.createServer((req,res)=>void relay.handle(req,res));
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port+'/lite/__hosted-relay/';
  const post=(action,headers={},body)=>fetch(base+action,{method:'POST',headers:{Origin:origin,'X-KD-Relay':'1',...headers},body});
  assert.equal((await post('start',{'X-KD-Consent':'hosted-twitch-test','X-KD-Invite':invite})).status,400);
  assert.equal(opens,0);
  const res=await post('start',{'X-KD-Consent':'hosted-twitch-live','X-KD-Invite':invite});
  assert.equal(res.status,201);const receipt=await res.json();assert.equal(receipt.mode,'hosted-twitch-live');
  const session={'X-KD-Session':receipt.session};
  assert.equal((await post('chunk',{...session,'X-KD-Sequence':'0','Content-Type':'application/octet-stream'},Buffer.from([26,69,223,163,0]))).status,200);
  const end=await(await post('finish',session)).json();
  assert.equal(end.encoding.mode,'twitch-live');assert.equal(end.encoding.retained,false);assert.equal(end.encoding.ingestVerified,false);
  assert.doesNotMatch(JSON.stringify(end),new RegExp(key+'|'+invite));assert.equal(ledger.snapshot().reserved,alloc);
 }finally{await relay?.dispose();if(server)await new Promise(r=>server.close(r));await ledger?.close();await rm(root,{recursive:true,force:true});}
});
