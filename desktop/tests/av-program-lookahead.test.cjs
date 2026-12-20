const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {createNativeOutput}=require('../native-output.cjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const ff=args=>execFileSync('ffmpeg',['-v','error','-threads','1',...args],{maxBuffer:8*1024*1024});
test('mixed Program audio survives bounded delivery stalls while viewer frames keep their relationship',{timeout:16000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'kd-av-lookahead-'));
 let s,timer;
 try{
  const readColor=color=>ff(['-f','lavfi','-i','color=c='+color+':s=514x422','-frames:v','1','-threads','1','-f','mjpeg','pipe:1']);
  const blue=readColor('blue'),red=readColor('red');
  const output=path.join(dir,'fixture.mkv'),start=performance.now();
  let produced=0,delivered=0;const waiting=[];
  s=await createNativeOutput({encoder:'ffmpeg',mode:'record',preset:'720p30',file:output,owner:1,capture:async()=>performance.now()-start<1850?blue:red});
  timer=setInterval(()=>{
   const e=performance.now()-start;
   while((produced+2048)/48<=e){
    const buf=Buffer.alloc(2048*4);
    for(let i=0;i<2048;i++,produced++){
     const t=produced/48000,x=.12*Math.sin(2*Math.PI*401*t)+.08*Math.sin(2*Math.PI*(t<1.85?719:857)*t);
     buf.writeInt16LE(Math.round(x*32767),4*i);buf.writeInt16LE(Math.round(x*32767),4*i+2);
    }waiting.push(buf);
   }
   // AudioWorklet data is still produced, but the renderer/IPC delivery
   // arrives later in a burst, independently of both the capture and mux clocks.
   if((e>900&&e<1060)||(e>2050&&e<2210))return;
   while(waiting.length){s.addAudio(waiting.shift());delivered+=2048}
  },5);
  await wait(3050);const status=s.status();
  assert.ok(delivered>130000);
  await s.stop();clearInterval(timer);
  const bytes=ff(['-i',output,'-map','0:a:0','-ac','1','-ar','48000','-f','s16le','pipe:1']);
  let quiet=0;
  for(let k=24000;k+960<bytes.length/2-12000;k+=960){
   let max=0;for(let j=k;j<k+960;j++)max=Math.max(max,Math.abs(bytes.readInt16LE(j*2)));
   if(max<100)quiet++;
  }
  assert.equal(quiet,0,'decoded near-silent 20 ms windows: '+quiet+'; padded samples: '+status.audioMissing);
  const stream=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-select_streams','v:0','-of','json',output],{encoding:'utf8'})).streams[0];
  assert.deepEqual([stream.width,stream.height],[1280,720]);
  const pix=ff(['-i',output,'-vf','fps=25,scale=1:1','-pix_fmt','rgb24','-threads','1','-f','rawvideo','pipe:1']);
  const redAt=Array.from({length:pix.length/3},(_,i)=>i).find(i=>pix[i*3]>150&&pix[i*3+2]<80)*40;
  let toneAt=NaN;
  for(let k=48000;k+1920<bytes.length/2;k+=960){
   const energy=f=>{let a=0,b=0;for(let i=0;i<1920;i++){const s=bytes.readInt16LE((k+i)*2);a+=s*Math.sin(f*2*Math.PI*i/48000);b+=s*Math.cos(f*2*Math.PI*i/48000)}return Math.hypot(a,b)};
   if(energy(857)>energy(719)*2){toneAt=k/48;break}
  }
  assert.ok(Number.isFinite(redAt)&&Number.isFinite(toneAt)&&Math.abs(toneAt-redAt)<135,JSON.stringify({redAt,toneAt}));
  console.log(JSON.stringify({quiet,redAt,toneAt,padded:status.audioMissing,dropped:status.audioDropped,captured:status.frames}));
 }finally{clearInterval(timer);if(s&&!s.closing)await s.stop().catch(()=>{});await fs.rm(dir,{recursive:true,force:true})}
});
