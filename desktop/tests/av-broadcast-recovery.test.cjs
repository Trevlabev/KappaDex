const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {spawn,execFileSync}=require('node:child_process'),{createServer}=require('node:net');
const {createNativeOutput,verifyAudibleRecording}=require('../native-output.cjs'),{createProgramEncoderWorker}=require('../program-encoder-worker.cjs');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const frame=()=>execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c=teal:s=514x422','-frames:v','1','-threads','1','-f','mjpeg','pipe:1']);
function feed(output){let start=performance.now(),produced=0;return setInterval(()=>{const n=Math.min(4096,Math.max(0,Math.floor((performance.now()-start)*48)-produced));if(!n)return;const offset=produced,pcm=Buffer.alloc(n*4);for(let i=0;i<n;i++,produced++){const v=Math.round(3750*Math.sin(2*Math.PI*421*produced/48000));pcm.writeInt16LE(v,i*4);pcm.writeInt16LE(v,i*4+2)}void output.addAudio(pcm,offset)},15)}
const waitFor=async(fn,timeout=7000)=>{const stop=Date.now()+timeout;while(Date.now()<stop){if(fn())return;await delay(60)}throw Error('Timed out waiting for controlled output state')};
test('real local recording survives two transient frame failures and preserves first-party PCM',{timeout:18000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'kd-recover-'));let s,timer;
 try{const jpeg=frame(),file=path.join(dir,'recover.mkv');let count=0,concurrent=0,peak=0;
 s=await createNativeOutput({encoder:'ffmpeg',mode:'record',preset:'720p30',owner:1,file,capture:async()=>{concurrent++;peak=Math.max(peak,concurrent);try{count++;await delay(5);if(count===20||count===21)throw Error('fixture capture unavailable');return jpeg;}finally{concurrent--}}});timer=feed(s);
 await delay(2600);const status=s.status();assert.equal(status.captureRetries,2);assert.equal(status.failed,false);assert.equal(peak,1);await s.stop();clearInterval(timer);assert.ok(await verifyAudibleRecording('ffmpeg',file)>-30);assert.ok((await fs.stat(file)).size>1000);console.log(JSON.stringify({captureRetries:status.captureRetries,pcmMissing:status.audioMissing,peakConcurrent:peak,frames:status.frames}));
 }finally{clearInterval(timer);if(s&&!s.closing)await s.stop().catch(()=>{});await fs.rm(dir,{recursive:true,force:true})}
});
test('actual loopback RTMP termination keeps fixed causal failure through worker finalization, without reconnect or target disclosure',{timeout:22000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'kd-drop-'));let receiver,output,timer;
 try{
 const port=await new Promise((resolve,reject)=>{const s=createServer();s.once('error',reject);s.listen(0,'127.0.0.1',()=>{const n=s.address().port;s.close(()=>resolve(n))})});
 const target='rtmp://127.0.0.1:'+port+'/live/SYNTHETIC_SECRET_NOT_LOGGED';receiver=spawn('ffmpeg',['-nostdin','-v','error','-listen','1','-i',target,'-c','copy','-f','flv',path.join(dir,'received.flv')],{stdio:['ignore','ignore','ignore']});await delay(400);
 const jpeg=frame();let captures=0;output=await createProgramEncoderWorker({encoder:'ffmpeg',mode:'twitch',owner:1,preset:'720p30',target,capture:async()=>{captures++;return jpeg}});timer=feed(output);
 await waitFor(()=>output.status().encodedFrames>0,9000);receiver.kill('SIGKILL');await waitFor(()=>output.status().failed,10000);const causal=output.status();assert.ok(causal.failureCode);assert.match(causal.failureCode,/^(transport|encoder-input|encoder-exit)$/);const n=captures;await delay(300);assert.ok(captures<=n+1);
 const first=causal.error;await assert.rejects(output.stop(),e=>e.message===first&&!e.message.includes('SYNTHETIC_SECRET'));assert.equal(output.status().failureCode,causal.failureCode);assert.ok(!JSON.stringify(output.status()).includes(target));console.log(JSON.stringify({failure:causal.failureCode,exitCode:causal.exitCode,framesBeforeFailure:causal.frames,finalError:first}));
 }finally{clearInterval(timer);if(output&&!output.closing)await output.stop().catch(()=>{});receiver?.kill();await fs.rm(dir,{recursive:true,force:true})}
});
test('actual RTMP sample timeline handles 160/230/531/750/1000ms timed delivery gaps without replaying older audio',{timeout:30000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'kd-jitter-'));let receiver,output,timer;
 try{
 const port=await new Promise((resolve,reject)=>{const s=createServer();s.once('error',reject);s.listen(0,'127.0.0.1',()=>{const n=s.address().port;s.close(()=>resolve(n))})}),target='rtmp://127.0.0.1:'+port+'/live/timeline-fixture',file=path.join(dir,'received.flv');
 receiver=spawn('ffmpeg',['-nostdin','-v','error','-listen','1','-i',target,'-map','0:v:0','-map','0:a:0','-c','copy','-f','flv',file],{stdio:['ignore','ignore','ignore']});const done=new Promise(r=>receiver.once('close',r));await delay(400);
 const jpeg=frame(),freq=[491,647,811,973,1129,1301],gaps=[160,230,531,750,1000].map((ms,i)=>[i*2000+350,i*2000+350+ms]);let clock=performance.now(),produced=0,maxDelay=0,lastSend=0,queued=[],held=[0,0,0,0,0];
 output=await createProgramEncoderWorker({encoder:'ffmpeg',mode:'twitch',owner:1,preset:'720p30',target,capture:async()=>jpeg});clock=performance.now();
 timer=setInterval(()=>{const elapsed=performance.now()-clock;while((produced+2048)/48<=elapsed){const start=produced,pcm=Buffer.alloc(8192);for(let i=0;i<2048;i++,produced++){const t=produced/48000,signal=Math.round(4500*Math.sin(2*Math.PI*freq[Math.min(freq.length-1,Math.floor(t/2))]*t));pcm.writeInt16LE(signal,i*4);pcm.writeInt16LE(signal,i*4+2)}queued.push({start,pcm})}const gap=gaps.findIndex(([a,b])=>elapsed>=a&&elapsed<b);if(gap>=0){held[gap]=Math.max(held[gap],elapsed-gaps[gap][0]);return}while(queued.length){const next=queued.shift();if(lastSend)maxDelay=Math.max(maxDelay,elapsed-lastSend);lastSend=elapsed;void output.addAudio(next.pcm,next.start)}},5);
 await delay(11200);const s=output.status();await output.stop();clearInterval(timer);assert.equal(await Promise.race([done,delay(5000).then(()=>null)]),0);assert.equal(s.failed,false);assert.ok(held.every((v,i)=>v>=gaps[i][1]-gaps[i][0]-50));assert.ok(maxDelay>=900);assert.ok(s.audioLateFrames>0);assert.ok(s.audioDropped===0&&s.audioFutureRejected===0);assert.ok(s.audioMissing>0); // >650ms genuinely exceeds live lookahead.
 const pcm=execFileSync('ffmpeg',['-v','error','-i',file,'-map','0:a:0','-ac','1','-ar','48000','-f','f32le','pipe:1'],{maxBuffer:8*1024*1024});
 function amp(hz,t){const offset=Math.round(t*48000);let a=0,b=0;for(let j=0;j<4800;j++){const x=pcm.readFloatLE((offset+j)*4),w=2*Math.PI*hz*j/48000;a+=x*Math.cos(w);b+=x*Math.sin(w)}return Math.hypot(a,b)/2400}
 const stable=freq.slice(0,5).map((hz,i)=>{const t=2*i+1.7;return {t,hz,good:amp(hz,t),wrong:Math.max(...freq.filter(f=>f!==hz).map(f=>amp(f,t)))}});assert.ok(stable.every(v=>v.good>.07&&v.good>v.wrong*3),JSON.stringify(stable));
 console.log(JSON.stringify({holds:held.map(Math.round),maxDelay:Math.round(maxDelay),missing:s.audioMissing,late:s.audioLateFrames,stable}));
 }finally{clearInterval(timer);if(output&&!output.closing)await output.stop().catch(()=>{});receiver?.kill();await fs.rm(dir,{recursive:true,force:true})}
});
