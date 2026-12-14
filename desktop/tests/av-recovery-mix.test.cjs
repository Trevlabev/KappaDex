'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {createNativeOutput}=require('../native-output.cjs');
const {ProcessPcm}=require('../native-process-audio/pcm.cjs');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const ff=(args)=>execFileSync('ffmpeg',['-nostdin','-v','error',...args],{timeout:20000,maxBuffer:4*1024*1024});
// Real encoder, exclusively generated local pixels and PCM; no capture APIs or network.
test('independent synthetic microphone and game PCM survive native output once at intended gain',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'kd-mix-'));let s,timer;
 const game=new ProcessPcm({consent:true,gain:.5});
 try{
  const jpg=ff(['-f','lavfi','-i','color=c=blue:s=1280x720','-frames:v','1','-threads','1','-f','mjpeg','pipe:1']);
  const file=path.join(dir,'mix.mkv');
  s=await createNativeOutput({encoder:'ffmpeg',mode:'record',preset:'720p30',capture:async()=>jpg,owner:1,file,isolatedGameAudio:game});
  let n=0;
  timer=setInterval(()=>{const m=Buffer.alloc(3840),g=Buffer.alloc(3840);for(let i=0;i<960;i++,n++){const a=Math.round(4096*Math.sin(2*Math.PI*440*n/48000)),b=Math.round(8192*Math.sin(2*Math.PI*997*n/48000));for(const c of [0,2]){m.writeInt16LE(a,i*4+c);g.writeInt16LE(b,i*4+c)}}s.addAudio(m);game.push(g)},20);
  await delay(2600);clearInterval(timer);timer=null;await s.stop();
  const decoded=ff(['-xerror','-i',file,'-map','0:a:0','-f','s16le','pipe:1']);
  const amplitude=f=>{const values=[],block=4800;for(let start=0;start+block<=decoded.length/4;start+=block){let re=0,im=0;for(let i=0;i<block;i++){const v=decoded.readInt16LE((start+i)*4)/32768;re+=v*Math.cos(2*Math.PI*f*i/48000);im+=v*Math.sin(2*Math.PI*f*i/48000)}values.push(2*Math.hypot(re,im)/block)}assert.ok(values.length>=10);values.sort((a,b)=>a-b);return values[Math.floor(values.length/2)]};
  const mic=amplitude(440),selected=amplitude(997),unexpected=amplitude(2200);console.log({mic,selected,unexpected});
  assert.ok(mic>.06&&mic<.17,'microphone missing or duplicated');assert.ok(selected>.06&&selected<.17,'selected game PCM missing or duplicated');assert.ok(unexpected<.015,'unexpected signal');
  assert.equal(s.status().isolatedGameAudio.closed,true);assert.equal(s.status().isolatedGameAudio.clippedSamples,0);assert.equal(s.status().isolatedGameAudio.queuedFrames,0);
 }finally{if(timer)clearInterval(timer);if(s&&!s.closing)await s.stop().catch(()=>{});await fs.rm(dir,{recursive:true,force:true})}
});
test('invalid or closed isolated ingress is rejected before creating output files',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'kd-mix-invalid-'));try{const opts={encoder:'ffmpeg',mode:'record',preset:'720p30',file:path.join(dir,'invalid.mkv'),capture:async()=>Buffer.alloc(0)};
 const closed=new ProcessPcm({consent:true});closed.close();for(const source of [{},closed])await assert.rejects(createNativeOutput({...opts,isolatedGameAudio:source}),/Invalid isolated process PCM source/);assert.deepEqual(await fs.readdir(dir),[]);
 }finally{await fs.rm(dir,{recursive:true,force:true})}
});
test('failed frame capture closes isolated ingress and preserves recoverable partial output',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'kd-mix-fail-'));let s;const game=new ProcessPcm({consent:true});
 try{const file=path.join(dir,'failure.mkv');s=await createNativeOutput({encoder:'ffmpeg',mode:'record',preset:'720p30',capture:async()=>Buffer.alloc(0),owner:1,file,isolatedGameAudio:game});
  for(let i=0;i<100&&!s.status().failed;i++)await delay(20);
  assert.equal(s.status().failed,true);assert.equal(game.closed,true);assert.equal(game.push(Buffer.alloc(4)),false);await assert.rejects(s.stop(),/frame invalid|Encoder exited unexpectedly/);assert.deepEqual(await fs.readdir(dir),['failure.mkv.partial.mkv']);
 }finally{if(s&&!s.closing)await s.stop().catch(()=>{});await fs.rm(dir,{recursive:true,force:true})}
});
