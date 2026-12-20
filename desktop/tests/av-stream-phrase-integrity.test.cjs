const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {spawn,execFileSync}=require('node:child_process'),{createServer}=require('node:net');
const {createProgramEncoderWorker}=require('../program-encoder-worker.cjs');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const phrase=[527,691,859,1031,1151,1327,1451,1583,1699,1811];
const shift=process.env.KD_PHRASE_SOAK==='1'?56:0,msShift=shift*1000;
const phraseHz=t=>phrase[Math.max(0,Math.min(phrase.length-1,Math.floor((t-shift)/.25)))];
test('RTMP preserves phrase order, level and A/V timing across a measured-scale 530 ms PCM delay',{timeout:26000+msShift},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'kd-phrase-'));let listener,output,timer;
 try{
  const port=await new Promise((resolve,reject)=>{const l=createServer();l.once('error',reject);l.listen(0,'127.0.0.1',()=>{const n=l.address().port;l.close(()=>resolve(n))})});
  const endpoint='rtmp://127.0.0.1:'+port+'/live/fixture',record=path.join(dir,'stream.flv');
  const jpg=color=>execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c='+color+':s=514x422','-frames:v','1','-threads','1','-f','mjpeg','pipe:1']);
  const blue=jpg('blue'),red=jpg('red');
  listener=spawn('ffmpeg',['-nostdin','-v','error','-listen','1','-i',endpoint,'-map','0:v:0','-map','0:a:0','-c','copy','-f','flv',record],{stdio:['ignore','ignore','pipe']});
  let error='';listener.stderr.on('data',x=>error=(error+x).slice(-1500));const exited=new Promise(r=>listener.once('close',r));
  await delay(450);
  let zero=performance.now(),produced=0,stalls=0,maxBatch=0,lastSent=0;const pending=[];
  output=await createProgramEncoderWorker({encoder:'ffmpeg',mode:'twitch',preset:'720p30',owner:1,target:endpoint,capture:async()=>{
   const t=performance.now()-zero-msShift;
   if(t>1530&&t<1580){stalls++;await delay(500)}
   return t<2250?blue:red;
  }});
  zero=performance.now();
  timer=setInterval(()=>{
   const ms=performance.now()-zero;
   const phase=ms-msShift;
   while((produced+2048)/48<=ms){
    const offset=produced,buf=Buffer.alloc(2048*4);
    for(let i=0;i<2048;i++,produced++){
     const t=produced/48000,within=t%.25,env=.68+.32*Math.sin(Math.PI*within/.25);
     const game=.075*Math.sin(t*2*Math.PI*311),voice=env*(.14*Math.sin(t*2*Math.PI*phraseHz(t))+.046*Math.sin(t*2*Math.PI*phraseHz(t)*2));
     const left=Math.round(32767*(game+voice)),right=Math.round(32767*(voice-game));
     buf.writeInt16LE(left,i*4);buf.writeInt16LE(right,i*4+2);
    }pending.push({offset,buf});
   }
   if(phase>1030&&phase<1560||phase>1980&&phase<2490)return;
   while(pending.length){
    const {buf,offset}=pending.shift();
    if(lastSent)maxBatch=Math.max(maxBatch,ms-lastSent);
    lastSent=ms;output.addAudio(buf,offset);
   }
  },5);
  await delay(3220+msShift);
  const status=output.status();await output.stop();clearInterval(timer);
  assert.equal(await Promise.race([exited,delay(6000).then(()=>null)]),0,error);
  assert.ok(maxBatch>=500&&stalls>0,'fixture did not reproduce real delivery delay');
  const ff=(args)=>execFileSync('ffmpeg',['-v','error','-i',record,...args],{maxBuffer:32*1024*1024});
  const audio=ff(['-map','0:a:0','-ac','2','-ar','48000','-f','f32le','pipe:1']);
  const pixels=ff(['-vf','fps=25,scale=1:1','-pix_fmt','rgb24','-threads','1','-f','rawvideo','pipe:1']);
  const redAt=Array.from({length:pixels.length/3},(_,i)=>i).find(i=>pixels[i*3]>150&&pixels[i*3+2]<80)*40;
  const evalFreq=(f,offset,difference=false)=>{
   let sine=0,cosine=0,peak=0;
   for(let i=0;i<1920;i++){
    const l=audio.readFloatLE((offset+i)*8),r=audio.readFloatLE((offset+i)*8+4),x=(l+(difference?-r:r))/2;
    peak=Math.max(peak,Math.abs(x)); const a=(i*f*2*Math.PI)/48000; sine+=x*Math.sin(a);cosine+=x*Math.cos(a);
   }
   return {amp:Math.hypot(sine,cosine)/960,peak};
  };
  const clips=[];for(let i=1;i<=9;i++){
   const start=Math.round((shift+i*.25+.09)*48000),f=phrase[i],good=evalFreq(f,start),game=evalFreq(311,start,true),wrong=Math.max(...phrase.filter(x=>x!==f).map(hz=>evalFreq(hz,start).amp));
   if(good.amp<.075||good.amp<wrong*3||game.amp<.05||good.peak>.35)clips.push({sound:i,good:good.amp,wrong,game:game.amp,peak:good.peak});
  }
  const reliable=[];for(let k=msShift*48;k+1920<audio.length/8-4800;k+=960)if(evalFreq(phrase[9],k).amp>.08)reliable.push(k/48);
  assert.deepEqual(clips,[],'voice identity/level or isolated stereo bed failed; not just an audio-presence check');
  assert.ok(Number.isFinite(redAt)&&Math.abs(reliable[0]-redAt)<180,JSON.stringify({redAt,phraseAt:reliable[0]}));
  console.log(JSON.stringify({shift,maxBatchMs:Math.round(maxBatch),redAt,phraseAt:reliable[0],audioMissing:status.audioMissing,sourceFrames:status.frames,peakLimit:.35}));
 }finally{clearInterval(timer);if(output&&!output.closing)await output.stop().catch(()=>{});listener?.kill();await fs.rm(dir,{recursive:true,force:true})}
});
