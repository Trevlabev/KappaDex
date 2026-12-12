import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {mkdtemp,rm,readFile,appendFile} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {initializeRelayLedger,openRelayLedger} from '../relay-admissions.mjs';
import {createHostedRelay,HOSTED_LIMITS} from '../relay-hosted.mjs';
const hash=v=>createHash('sha256').update(v).digest('hex');
const keys=['a'.repeat(64),'b'.repeat(64),'c'.repeat(64)],allocation=HOSTED_LIMITS.maxSessionBytes;
test('durable ledger refuses missing file, concurrent writer, replay, reset and damaged tail',async()=>{
 const directory=await mkdtemp(path.join(os.tmpdir(),'kd-admission-'));const config={directory,origin:'https://example.com',allocation,budget:allocation*2};
 let ledger;
 try{
  await assert.rejects(openRelayLedger(config));
  await initializeRelayLedger(config);await assert.rejects(initializeRelayLedger(config));
  ledger=await openRelayLedger(config);await assert.rejects(openRelayLedger(config),/locked/);
  assert.ok(ledger.reserve(hash(keys[0])));assert.equal(ledger.reserve(hash(keys[0])),false);
  await ledger.close();ledger=null;
  await assert.rejects(openRelayLedger({...config,budget:allocation}));
  ledger=await openRelayLedger(config);assert.ok(ledger.hasConsumed(hash(keys[0])));assert.equal(ledger.snapshot().reserved,allocation);
  assert.ok(ledger.reserve(hash(keys[1])));assert.equal(ledger.available(),false);assert.equal(ledger.reserve(hash(keys[2])),false);
  await ledger.close();ledger=null;
  const file=path.join(directory,'relay-admissions.v1.jsonl');const raw=await readFile(file,'utf8');assert.ok(!raw.includes(keys[0])&&!raw.includes(keys[1]));
  await appendFile(file,'{"partial":');await assert.rejects(openRelayLedger(config),/truncated/);
 }finally{await ledger?.close();await rm(directory,{recursive:true,force:true})}
});
test('HTTP admission is durable before token issuance; abort and restart do not refund; allowlist revocation',async()=>{
 const directory=await mkdtemp(path.join(os.tmpdir(),'kd-admission-http-'));const origin='https://example.com',config={directory,origin,allocation,budget:allocation*2};
 let ledger,relay;
 const server=http.createServer(async(req,res)=>{if(!await relay.handle(req,res)){res.writeHead(404);res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/lite/__hosted-relay/';
 const start=key=>fetch(base+'start',{method:'POST',headers:{Origin:origin,'X-KD-Relay':'1','X-KD-Consent':'hosted-digest','X-KD-Invite':key}});
 try{
  await initializeRelayLedger(config);ledger=await openRelayLedger(config);relay=createHostedRelay({origin,inviteHashes:keys.map(hash),ledger});
  const admission=await start(keys[0]);assert.equal(admission.status,201);const {session}=await admission.json();assert.equal(ledger.snapshot().reserved,allocation);
  const aborted=await fetch(base+'abort',{method:'POST',headers:{Origin:origin,'X-KD-Relay':'1','X-KD-Session':session}});assert.equal(aborted.status,200);
  relay.dispose();await ledger.close();ledger=await openRelayLedger(config);relay=createHostedRelay({origin,inviteHashes:[keys[0],keys[2]].map(hash),ledger});
  assert.equal((await start(keys[0])).status,401);assert.equal((await start(keys[1])).status,401);
  assert.equal((await start(keys[2])).status,201);assert.equal(ledger.snapshot().reserved,2*allocation);
  relay.dispose();await ledger.close();ledger=await openRelayLedger(config);relay=createHostedRelay({origin,inviteHashes:[hash('d'.repeat(64))],ledger});
  assert.equal((await start('d'.repeat(64))).status,429);assert.equal((await(await fetch(base+'status')).json()).available,false);
 }finally{relay?.dispose();await ledger?.close();await new Promise(r=>server.close(r));await rm(directory,{recursive:true,force:true})}
});
