const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {createProgramEncoderWorker}=require('../program-encoder-worker.cjs');
const {createOutputSessionAuthority}=require('../output-session.cjs');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,timeout=10000){for(const end=Date.now()+timeout;Date.now()<end;){if(fn())return;await delay(40)}throw Error('Timed out waiting for native state')}
test('native worker lifecycle is host-owned: healthy output, capture failure and replacement without stale control',{timeout:30000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'kd-owned-output-'));
 let timer;const authority=createOutputSessionAuthority();let worker;
 try{
  const jpg=execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c=green:s=514x422','-frames:v','1','-threads','1','-f','mjpeg','pipe:1']);
  const good=authority.reserve(1,'record'),file=path.join(dir,'good.mkv');
  worker=await createProgramEncoderWorker({encoder:'ffmpeg',mode:'record',preset:'720p30',owner:1,file,capture:async()=>jpg,onFailure:()=>{void authority.reportWorkerFailure(good).catch(()=>{})}});
  assert.equal(await authority.attach(good,worker),true);
  let offset=0;timer=setInterval(()=>{const samples=new Int16Array(960*2);for(let i=0;i<960;i++)samples[i*2]=samples[i*2+1]=Math.round(3000*Math.sin((offset+i)*2*Math.PI*440/48000));void authority.workerFor(1,good.id)?.addAudio(samples.buffer,offset);offset+=960},20);
  await until(()=>authority.status(1,good.id)?.frames>=30);
  assert.equal(authority.status(1,good.id).sessionPhase,'running');
  await authority.finish(1,good.id);clearInterval(timer);
  assert.equal(authority.busy(),false);assert.equal(authority.status(1,good.id).sessionPhase,'stopped');
  execFileSync('ffmpeg',['-v','error','-i',file,'-map','0:a:0','-map','0:v:0','-f','null','-']);
  const bad=authority.reserve(1,'record');let captures=0;
  worker=await createProgramEncoderWorker({encoder:'ffmpeg',mode:'record',preset:'720p30',owner:1,file:path.join(dir,'bad.mkv'),capture:async()=>{if(++captures>8)throw Error('Fixture compositor lost');return jpg},onFailure:()=>{void authority.reportWorkerFailure(bad).catch(()=>{})}});
  assert.equal(await authority.attach(bad,worker),true);
  assert.equal(authority.workerFor(1,good.id),null);await authority.finish(1,good.id);
  // No renderer status polling or renderer stop is needed to release the failed native process.
  await until(()=>!authority.busy(),12000);
  assert.equal(authority.status(1,bad.id).sessionPhase,'failed');
  assert.equal(authority.status(1,bad.id).failed,true);
  await assert.rejects(authority.finish(1,bad.id));
  const replacement=authority.reserve(1,'record');assert.notEqual(replacement.id,bad.id);assert.equal(authority.workerFor(1,bad.id),null);authority.releaseReservation(replacement);
  console.log('PASS actual native recording decoded, independently finalized failed capture, and fenced old owner lease.');
 }finally{clearInterval(timer);await authority.cancelOwner(1).catch(()=>{});await fs.rm(dir,{recursive:true,force:true})}
});
