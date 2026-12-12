import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,readFile,rm,readdir} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createFlvEncoder,verifyRelayEncoder} from '../relay-flv.mjs';
import {createLoopbackReceiver} from '../relay-loopback.mjs';
const exec=promisify(execFile);
test('real WebM over loopback converts to verified H264/AAC FLV; abort removes incomplete output',{timeout:90000},async t=>{
 const encoder=process.env.KAPPADEX_FFMPEG||'ffmpeg';
 if(!await verifyRelayEncoder(encoder)){if(process.env.CI&&process.platform==='linux')assert.fail('CI Linux requires FFmpeg with libx264/AAC for this integration test');t.skip('FFmpeg unavailable on this host');return}
 const root=await mkdtemp(path.join(os.tmpdir(),'kd-flv-qa-'));let file=null;
 const relay=createLoopbackReceiver({openEncoder:()=>createFlvEncoder({encoder,root,onVerified:p=>{file=p}})});
 const server=http.createServer(async(req,res)=>{if(!await relay.handle(req,res)){res.writeHead(404);res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port,base=origin+'/lite/__relay/';
 const send=(action,headers={},body)=>fetch(base+action,{method:'POST',headers:{Origin:origin,'X-KD-Relay':'1',...headers},body});
 try{
  const sample=path.join(root,'sample.webm');
  await exec(encoder,['-hide_banner','-loglevel','error','-f','lavfi','-i','testsrc2=size=320x180:rate=15','-f','lavfi','-i','sine=frequency=440:sample_rate=48000','-t','2','-c:v','libvpx-vp8','-threads','2','-c:a','libopus','-f','webm','-n',sample],{timeout:20000,windowsHide:true});
  const bytes=await readFile(sample);
  const canceled=await(await send('start')).json();assert.equal(canceled.mode,'flv');
  assert.equal((await send('abort',{'X-KD-Session':canceled.session})).status,200);
  for(let i=0;i<100&&(await readdir(root)).length!==1;i++)await new Promise(r=>setTimeout(r,50));
  assert.deepEqual(await readdir(root),['sample.webm']);
  const opened=await(await send('start')).json();assert.equal(opened.mode,'flv');let seq=0;
  for(let offset=0;offset<bytes.length;offset+=16384){const part=bytes.subarray(offset,offset+16384);const response=await send('chunk',{'X-KD-Session':opened.session,'X-KD-Sequence':String(seq),'Content-Type':'application/octet-stream'},part);assert.equal(response.status,200);const ack=await response.json();assert.equal(ack.sequence,seq++);assert.equal(ack.bytes,offset+part.length)}
  const response=await send('finish',{'X-KD-Session':opened.session});assert.equal(response.status,200);const receipt=await response.json();
  assert.equal(receipt.sha256,createHash('sha256').update(bytes).digest('hex'));assert.equal(receipt.bytes,bytes.length);assert.equal(receipt.chunks,seq);
  assert.equal(receipt.encoding.video,'h264');assert.equal(receipt.encoding.audio,'aac');assert.equal(receipt.encoding.width,1280);assert.equal(receipt.encoding.height,720);
  const flv=await readFile(file);assert.equal(flv.subarray(0,3).toString(),'FLV');assert.equal(flv.length,receipt.encoding.bytes);
  assert.equal((await send('start')).status,409);assert.equal((await(await fetch(base+'status')).json()).available,false)
 }finally{relay.dispose();await new Promise(r=>server.close(r));await rm(root,{recursive:true,force:true})}
});
