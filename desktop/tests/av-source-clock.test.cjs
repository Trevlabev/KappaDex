const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {spawn,execFileSync}=require('node:child_process'),{createServer}=require('node:net');
const {createProgramEncoderWorker}=require('../program-encoder-worker.cjs');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
test('actual local RTMP preserves available mic PCM with a sustained seven-percent source clock shortfall',{timeout:35000},async()=>{
 const {createNativePcmClock}=await import('../../standalone/public/local-output.mjs');
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'kd-source-clock-'));let listener,output,timer;
 try{
  const port=await new Promise((resolve,reject)=>{const l=createServer();l.once('error',reject);l.listen(0,'127.0.0.1',()=>{const p=l.address().port;l.close(()=>resolve(p))})});
  const endpoint='rtmp://127.0.0.1:'+port+'/live/clock-fixture',file=path.join(dir,'clock.flv');
  const jpg=execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c=green:s=514x422','-frames:v','1','-threads','1','-f','mjpeg','pipe:1']);
  listener=spawn('ffmpeg',['-nostdin','-v','error','-listen','1','-i',endpoint,'-map','0:v:0','-map','0:a:0','-c','copy','-f','flv',file],{stdio:['ignore','ignore','pipe']});
  let err='';listener.stderr.on('data',b=>err=(err+b).slice(-1000));const done=new Promise(r=>listener.once('close',r));await delay(350);
  output=await createProgramEncoderWorker({encoder:'ffmpeg',mode:'twitch',preset:'720p30',owner:1,target:endpoint,capture:async()=>jpg});
  assert.ok(Number.isFinite(output.clockEpochMs));const clock=createNativePcmClock({epochMs:output.clockEpochMs});
  let produced=0,rate=.93;const n=2048,base=output.clockEpochMs;
  timer=setInterval(()=>{
   const elapsed=performance.timeOrigin+performance.now()-base;
   while((produced+n)/(48*rate)<=elapsed){const offset=produced,b=new Int16Array(n*2);
    for(let i=0;i<n;i++,produced++){const t=produced/48000;b[i*2]=Math.round(4200*Math.sin(t*2*Math.PI*439));b[i*2+1]=Math.round(3800*Math.sin(t*2*Math.PI*701));}
    const placed=clock.map(b.buffer,offset,base+produced/(48*rate));if(placed)void output.addAudio(placed.buffer,placed.offset);
   }
  },12);
  await delay(18500);clearInterval(timer);const before=output.status();await output.stop();output=null;
  assert.equal(await Promise.race([done,delay(5000).then(()=>null)]),0,err);
  assert.equal(before.failed,false);assert.ok(before.audioReceived>800000);
  assert.ok(before.audioLateFrames<4000,JSON.stringify(before));assert.ok(before.audioMissing<before.audioFrames*.13,JSON.stringify(before));
  const pcm=execFileSync('ffmpeg',['-v','error','-i',file,'-map','0:a:0','-ac','2','-ar','48000','-f','s16le','pipe:1'],{maxBuffer:8*1024*1024});
  let silent=0,windows=0,maxQuiet=0,run=0;for(let i=96000*4;i+960*4<pcm.length-96000*4;i+=960*4){let sum=0;for(let k=i;k<i+960*4;k+=2){const s=pcm.readInt16LE(k);sum+=s*s}windows++;if(Math.sqrt(sum/1920)<100){silent++;maxQuiet=Math.max(maxQuiet,++run)}else run=0;}
  assert.ok(windows>500);assert.ok(silent/windows<.1);assert.ok(maxQuiet<=5);
  console.log(JSON.stringify({clock:clock.stats(),late:before.audioLateFrames,missing:before.audioMissing,total:before.audioFrames,decodedQuiet20ms:silent,windows,maxQuietMs:maxQuiet*20}));
 }finally{clearInterval(timer);await output?.stop().catch(()=>{});listener?.kill();await fs.rm(dir,{recursive:true,force:true})}
});
