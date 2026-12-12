import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createHostedRelay} from '../relay-hosted.mjs';
import {handleLocalHealth,readOperatorKey} from '../relay-hosted-ops.mjs';
test('credential reader accepts bounded systemd credential, rejects malformed or ambiguous source',async()=>{
 const root=await mkdtemp(path.join(os.tmpdir(),'kd-credential-'));const key='live_synthetic_12345678',file=path.join(root,'twitch-key');
 try{
  await writeFile(file,key+'\n',{mode:0o600});assert.equal(await readOperatorKey({directory:root}),key);
  assert.equal(await readOperatorKey({environmentKey:key}),key);
  await assert.rejects(readOperatorKey({directory:root,environmentKey:key}),/one credential source/);
  await writeFile(file,key+'?bandwidthtest=false');await assert.rejects(readOperatorKey({directory:root}),/invalid/);
  await writeFile(file,'a'.repeat(500));await assert.rejects(readOperatorKey({directory:root}),/invalid/)
 }finally{await rm(root,{recursive:true,force:true})}
});
test('operator health is loopback-only; exhausted allocation remains healthy; no credential disclosure',async()=>{
 const key='a'.repeat(64);let relay;
 const server=http.createServer(async(req,res)=>{if(handleLocalHealth(req,res,relay)||await relay.handle(req,res))return;res.writeHead(404);res.end()});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 relay=createHostedRelay({origin,allowLoopback:true,inviteHashes:[createHash('sha256').update(key).digest('hex')]});
 try{
  let response=await fetch(origin+'/__kd_relay_health');assert.equal(response.status,200);let health=await response.json();assert.equal(health.healthy,true);assert.equal(health.available,true);assert.ok(!JSON.stringify(health).includes(key));
  assert.equal((await fetch(origin+'/__kd_relay_health',{headers:{'X-Forwarded-For':'192.0.2.1'}})).status,404);
  assert.equal((await fetch(origin+'/__kd_relay_health',{method:'POST'})).status,404);
  const admitted=await(await fetch(origin+'/lite/__hosted-relay/start',{method:'POST',headers:{Origin:origin,'X-KD-Relay':'1','X-KD-Consent':'hosted-digest','X-KD-Invite':key}})).json();
  health=await(await fetch(origin+'/__kd_relay_health')).json();assert.equal(health.activeSessions,1);assert.equal(health.available,false);assert.equal(health.healthy,true);assert.equal(health.reservedBytes,67108864);assert.ok(!JSON.stringify(health).includes(admitted.session));
  await relay.dispose();assert.equal((await fetch(origin+'/__kd_relay_health')).status,503)
 }finally{await relay.dispose();await new Promise(r=>server.close(r))}
});
