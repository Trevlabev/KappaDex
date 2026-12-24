const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {createNativeOutput,verifyAudibleRecording}=require('../native-output.cjs');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
test('actual FFmpeg native encoder preserves synthetic PCM, reports gaps, and decodes local recording',async()=>{const dir=await fs.mkdtemp(path.join(os.tmpdir(),'kd-av-recovery-'));try{const jpg=execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c=green:s=1280x720','-frames:v','1','-threads','1','-f','mjpeg','pipe:1']);const file=path.join(dir,'tone.mkv');const s=await createNativeOutput({encoder:'ffmpeg',mode:'record',preset:'720p30',capture:async()=>jpg,owner:1,file});let sample=0;const feed=()=>{const pcm=Buffer.alloc(960*4);for(let i=0;i<960;i++){const v=Math.round(.2*32767*Math.sin(2*Math.PI*440*sample++/48000));pcm.writeInt16LE(v,i*4);pcm.writeInt16LE(v,i*4+2)}assert.equal(s.addAudio(pcm),true)};let timer=setInterval(feed,20);try{await delay(2400);const status=s.status();assert.ok(status.audioReceived>48000);assert.ok(status.audioPeak>.19);assert.ok(status.frames>20);clearInterval(timer);const prior=s.status().audioMissing;await delay(500);assert.ok(s.status().audioMissing>prior);await s.stop();console.log('Native PCM status:',s.status());}finally{clearInterval(timer);if(!s.closing)await s.stop().catch(()=>{})}const decoded=execFileSync('ffmpeg',['-v','error','-xerror','-i',file,'-map','0:a:0','-f','s16le','pipe:1'],{maxBuffer:4*1024*1024});let peak=0,energy=0;for(let i=0;i<decoded.length;i+=2){const v=decoded.readInt16LE(i);peak=Math.max(peak,Math.abs(v));energy+=v*v}const rms=20*Math.log10(Math.sqrt(energy/(decoded.length/2))/32768);assert.ok(peak>2000);assert.ok(rms>-35);const peakDb=await verifyAudibleRecording('ffmpeg',file);console.log('Decoded',decoded.length/4,'stereo frames; RMS',rms.toFixed(2),'dBFS; peak',peakDb,'dBFS');const silence=path.join(dir,'silence.mkv');execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=s=160x90:r=10','-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-t','1','-c:v','libx264','-threads','1','-c:a','aac',silence]);await assert.rejects(verifyAudibleRecording('ffmpeg',silence),/no audible test signal/);}finally{await fs.rm(dir,{recursive:true,force:true})}});

test('stopping a recording after a suspended host cannot manufacture a long silent tail',{timeout:18000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'kd-stop-gap-'));let output,timer;
 try{
  const jpg=execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c=green:s=320x240','-frames:v','1','-threads','1','-f','mjpeg','pipe:1']);
  const file=path.join(dir,'bounded.mkv');
  output=await createNativeOutput({encoder:'ffmpeg',mode:'record',preset:'720p30',owner:1,file,capture:async()=>jpg});
  let n=0;timer=setInterval(()=>{const pcm=Buffer.alloc(960*4);for(let i=0;i<960;i++,n++){const v=Math.round(3200*Math.sin(2*Math.PI*440*n/48000));pcm.writeInt16LE(v,i*4);pcm.writeInt16LE(v,i*4+2)}output.addAudio(pcm,n-960)},20);
  await delay(1400);clearInterval(timer);
  const before=output.status();
  assert.ok(before.frames>20);
  // Simulate host suspension: no compositor, PCM or timer work can occur.
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,2200);
  const result=await output.stop(),after=output.status();
  assert.ok(result.tailOmittedMs>=1500,JSON.stringify(result));
  assert.ok(after.audioFrames-before.audioFrames<24000,'Do not synthesize the suspended time as recorded media');
  assert.ok(await verifyAudibleRecording('ffmpeg',file)>-35);
  execFileSync('ffmpeg',['-v','error','-xerror','-i',file,'-map','0:a:0','-map','0:v:0','-f','null','-']);
  console.log(JSON.stringify({tailOmittedMs:result.tailOmittedMs,flushFrames:after.audioFrames-before.audioFrames,encodedFrames:after.encodedFrames}));
 }finally{clearInterval(timer);if(output&&!output.closing)await output.stop().catch(()=>{});await fs.rm(dir,{recursive:true,force:true})}
});
