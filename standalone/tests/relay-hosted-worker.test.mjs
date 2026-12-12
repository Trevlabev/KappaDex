import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,readFile,rm,mkdir,lstat} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createHostedRelay,HOSTED_LIMITS} from '../relay-hosted.mjs';
import {initializeRelayLedger,openRelayLedger} from '../relay-admissions.mjs';
import {createHostedFlvWorker,checkHostedScratch} from '../relay-hosted-worker.mjs';
import {verifyRelayEncoder} from '../relay-flv.mjs';
const exec=promisify(execFile),digest=v=>createHash('sha256').update(v).digest('hex');
const keys=['a'.repeat(64),'b'.repeat(64)],origin='https://example.com',allocation=HOSTED_LIMITS.maxSessionBytes;
async function fixture(root,openWorker){
 const config={directory:root,origin,allocation,budget:2*allocation};await initializeRelayLedger(config);const ledger=await openRelayLedger(config);
 const relay=createHostedRelay({origin,inviteHashes:keys.map(digest),ledger,openWorker});
 const server=http.createServer(async(req,res)=>{if(!await relay.handle(req,res)){res.writeHead(404);res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/lite/__hosted-relay/';
 const send=(action,headers={},body)=>fetch(base+action,{method:'POST',headers:{Origin:origin,'X-KD-Relay':'1',...headers},body});
 const start=(key,mode='hosted-flv')=>send('start',{'X-KD-Invite':key,'X-KD-Consent':mode});
 const chunk=(session,seq,bytes)=>send('chunk',{'X-KD-Session':session,'X-KD-Sequence':String(seq),'Content-Type':'application/octet-stream'},bytes);
 return{ledger,relay,send,start,chunk,async close(){await relay.dispose();await new Promise(r=>server.close(r));await ledger.close()}}
}
test('hosted real WebM converts after durable admission; cancellation and successful proof remove scratch',{timeout:90000},async t=>{
 const encoder=process.env.KAPPADEX_FFMPEG||'ffmpeg';
 if(!await verifyRelayEncoder(encoder)){if(process.env.CI&&process.platform==='linux')assert.fail('Required CI encoder missing');t.skip('FFmpeg unavailable');return}
 const root=await mkdtemp(path.join(os.tmpdir(),'kd-hosted-flv-'));let f;
 try{
  f=await fixture(root,()=>createHostedFlvWorker({encoder,root}));
  assert.equal((await f.start(keys[0],'hosted-digest')).status,400);assert.equal(f.ledger.snapshot().reserved,0);
  const canceled=await(await f.start(keys[0])).json();assert.equal(canceled.mode,'hosted-flv');assert.equal(f.ledger.snapshot().reserved,allocation);
  assert.equal((await f.send('abort',{'X-KD-Session':canceled.session})).status,200);await checkHostedScratch(root);
  const sample=path.join(root,'sample.webm');await exec(encoder,['-hide_banner','-loglevel','error','-f','lavfi','-i','testsrc2=size=320x180:rate=15','-f','lavfi','-i','sine=frequency=440:sample_rate=48000','-t','2','-c:v','libvpx','-threads','2','-c:a','libopus','-f','webm','-n',sample],{timeout:20000,windowsHide:true});
  const bytes=await readFile(sample),opened=await(await f.start(keys[1])).json();assert.equal(opened.mode,'hosted-flv');assert.equal(f.ledger.snapshot().reserved,2*allocation);let seq=0;
  for(let offset=0;offset<bytes.length;offset+=16384){const part=bytes.subarray(offset,offset+16384),response=await f.chunk(opened.session,seq++,part);assert.equal(response.status,200)}
  const response=await f.send('finish',{'X-KD-Session':opened.session});assert.equal(response.status,200);const receipt=await response.json();
  assert.equal(receipt.sha256,digest(bytes));assert.equal(receipt.bytes,bytes.length);assert.equal(receipt.chunks,seq);assert.equal(receipt.mode,'hosted-flv');assert.equal(receipt.encoding.video,'h264');assert.equal(receipt.encoding.audio,'aac');assert.equal(receipt.encoding.retained,false);assert.ok(receipt.encoding.bytes>1000);
  await checkHostedScratch(root);assert.equal(f.ledger.available(),false)
 }finally{await f?.close();await rm(root,{recursive:true,force:true})}
});
test('hosted worker requires ledger, preserves charge on failure and refuses stale scratch',async()=>{
 assert.throws(()=>createHostedRelay({origin,inviteHashes:keys.map(digest),openWorker:()=>{}}),/durable ledger/);
 const root=await mkdtemp(path.join(os.tmpdir(),'kd-hosted-worker-'));let f;
 try{
  await mkdir(path.join(root,'hosted-encoder-work'));await assert.rejects(checkHostedScratch(root),/operator review/);await lstat(path.join(root,'hosted-encoder-work'));await rm(path.join(root,'hosted-encoder-work'),{recursive:true});
  f=await fixture(root,async()=>{throw Error('Synthetic startup failure')});assert.equal((await f.start(keys[0])).status,503);assert.equal(f.ledger.snapshot().reserved,allocation);assert.equal((await f.start(keys[0])).status,401);assert.equal((await f.start(keys[1])).status,429)
 }finally{await f?.close();await rm(root,{recursive:true,force:true})}
});
