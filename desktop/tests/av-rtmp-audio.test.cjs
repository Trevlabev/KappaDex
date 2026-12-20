const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {spawn,execFileSync}=require('node:child_process'),{createServer}=require('node:net');
const {createNativeOutput,verifyAudibleRecording}=require('../native-output.cjs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
test('actual Program Twitch-mode encoder delivers audible PCM to a loopback RTMP receiver, without startup padding after input becomes ready',{timeout:20000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'kd-local-rtmp-'));
 let listener,output,timer,receiverError='';
 try{
  const port=await new Promise((resolve,reject)=>{const s=createServer();s.once('error',reject);s.listen(0,'127.0.0.1',()=>{const {port}=s.address();s.close(()=>resolve(port))})});
  const endpoint='rtmp://127.0.0.1:'+port+'/app/fixture';
  const file=path.join(dir,'received.flv'),jpg=execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c=green:s=1280x720','-frames:v','1','-threads','1','-f','mjpeg','pipe:1']);
  listener=spawn('ffmpeg',['-nostdin','-v','error','-listen','1','-i',endpoint,'-map','0:v:0','-map','0:a:0','-c','copy','-f','flv',file],{stdio:['ignore','ignore','pipe']});
  listener.stderr.on('data',c=>receiverError=(receiverError+c).slice(-4096));
  const exited=new Promise(r=>listener.once('close',r));
  await sleep(400);
  output=await createNativeOutput({encoder:'ffmpeg',mode:'twitch',preset:'720p30',capture:async()=>jpg,owner:1,target:endpoint});
  let n=0;
  const feed=()=>{const pcm=Buffer.alloc(960*4);for(let i=0;i<960;i++,n++){const v=Math.round(4096*Math.sin(2*Math.PI*440*n/48000));pcm.writeInt16LE(v,i*4);pcm.writeInt16LE(v,i*4+2)}output.addAudio(pcm)};
  await sleep(65);timer=setInterval(feed,20);feed();await sleep(570);
  const first=output.status();
  await sleep(2200);await output.stop();
  const code=await Promise.race([exited,sleep(6000).then(()=>null)]);
  assert.equal(code,0,receiverError);const peak=await verifyAudibleRecording('ffmpeg',file);assert.ok(peak>=-30,`Received peak ${peak} dBFS`);
  console.log(JSON.stringify({first,receivedPeakDb:peak,bytes:(await fs.stat(file)).size}));
  assert.ok(first.audioMissing<960,`startup padded ${first.audioMissing} PCM frames`);
 }finally{clearInterval(timer);if(output&&!output.closing)await output.stop().catch(()=>{});listener?.kill();await fs.rm(dir,{recursive:true,force:true})}
});

test('speech-like mic and Windows playback survive repeated delayed Program snapshots at the local RTMP receiver',{timeout:22000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'kd-rtmp-video-stalls-'));
 let listener,output,feedTimer,receiverError='';
 try{
  const port=await new Promise((resolve,reject)=>{const s=createServer();s.once('error',reject);s.listen(0,'127.0.0.1',()=>{const {port}=s.address();s.close(()=>resolve(port))})});
  const endpoint='rtmp://127.0.0.1:'+port+'/app/fixture',file=path.join(dir,'received.flv');
  const jpg=execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c=blue:s=1280x720','-frames:v','1','-threads','1','-f','mjpeg','pipe:1']);
  listener=spawn('ffmpeg',['-nostdin','-v','error','-listen','1','-i',endpoint,'-map','0:v:0','-map','0:a:0','-c','copy','-f','flv',file],{stdio:['ignore','ignore','pipe']});
  listener.stderr.on('data',c=>receiverError=(receiverError+c).slice(-4096));const exited=new Promise(r=>listener.once('close',r));
  await sleep(400);
  let grabs=0,stalls=0;
  output=await createNativeOutput({encoder:'ffmpeg',mode:'twitch',preset:'720p30',owner:1,target:endpoint,capture:async()=>{
   if(++grabs%7===0){stalls++;await sleep(360)}else await sleep(9);
   return jpg;
  }});
  const start=performance.now();let frame=0;
  feedTimer=setInterval(()=>{
   const n=Math.min(4800,Math.max(0,Math.round((performance.now()-start)*48)-frame));if(!n)return;
   const pcm=Buffer.alloc(n*4);for(let i=0;i<n;i++,frame++){
    const t=frame/48000;
    const windows=0.13*Math.sin(2*Math.PI*401*t),mic=(0.08+0.04*Math.sin(2*Math.PI*3*t))*Math.sin(2*Math.PI*719*t);
    for(const off of [0,2])pcm.writeInt16LE(Math.round(32767*(windows+mic)),i*4+off);
   }output.addAudio(pcm);
  },10);
  await sleep(4600);await output.stop();clearInterval(feedTimer);
  assert.equal(await Promise.race([exited,sleep(5000).then(()=>null)]),0,receiverError);
  const d=execFileSync('ffmpeg',['-v','error','-i',file,'-map','0:a:0','-ac','1','-ar','48000','-f','s16le','pipe:1']);
  let quiet=0,runs=0,maxRun=0,micFound=0,gameFound=0,windows=0;
  for(let start=24000;start+960<d.length/2-4800;start+=960){
   let peak=0,micR=0,micI=0,gameR=0,gameI=0;
   for(let i=0;i<960;i++){
    const x=d.readInt16LE((i+start)*2)/32768;
    peak=Math.max(peak,Math.abs(x));
    micR+=x*Math.cos(2*Math.PI*719*i/48000);micI+=x*Math.sin(2*Math.PI*719*i/48000);
    gameR+=x*Math.cos(2*Math.PI*401*i/48000);gameI+=x*Math.sin(2*Math.PI*401*i/48000);
   }
   if(peak<.002){quiet++;runs++;maxRun=Math.max(maxRun,runs);}else runs=0;
   if(Math.hypot(micR,micI)/480>.02)micFound++;
   if(Math.hypot(gameR,gameI)/480>.05)gameFound++;
   windows++;
  }
  const s=output.status();
  console.log(JSON.stringify({stalls,quiet20msWindows:quiet,longestQuietMs:maxRun*20,micFound,gameFound,windows,padded:s.audioMissing,overflow:s.audioDropped,captureMisses:s.captureMissed}));
  assert.ok(stalls>=4&&s.captureMissed>15&&windows>100,'The fixture must actually delay video repeatedly');
  assert.equal(maxRun,0,'Twitch-mode output must not contain a near-silent 20 ms window while both audio inputs are continuous');
  assert.ok(micFound/windows>.98&&gameFound/windows>.98,'Both signals must survive nearly every analysis window');
  assert.ok(s.audioMissing<=960&&s.audioDropped<=960,'Sustained PCM loss is not allowed');
 }finally{clearInterval(feedTimer);if(output&&!output.closing)await output.stop().catch(()=>{});listener?.kill();await fs.rm(dir,{recursive:true,force:true})}
});
