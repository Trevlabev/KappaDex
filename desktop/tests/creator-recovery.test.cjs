const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {recoverRecording}=require('../native-output.cjs');
test('recovery accepts genuine partial MKV, never autodetects a disguised playlist', {timeout:15000}, async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'kd-recovery-format-'));
 try{
  const source=path.join(dir,'actual.partial.mkv'),dest=path.join(dir,'recovered.mkv');
  execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=s=320x240:r=15','-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-t','1.5','-c:v','libx264','-threads','1','-c:a','aac',source]);
  const original=await fs.readFile(source);
  const result=await recoverRecording('ffmpeg',source,dest);assert.ok(result.bytes>1000);assert.deepEqual(await fs.readFile(source),original);
  const disguised=path.join(dir,'not-a-video.partial.mkv'),target=path.join(dir,'unexpected.mkv');
  await fs.writeFile(disguised,"ffconcat version 1.0\nfile 'actual.partial.mkv'\n"+'# synthetic padding\n'.repeat(70));
  await assert.rejects(recoverRecording('ffmpeg',disguised,target));await assert.rejects(fs.stat(target),{code:'ENOENT'});
  assert.deepEqual(await fs.readFile(source),original);
  console.log('PASS true local partial MKV recovery preserves source; disguised playlist cannot read another recording.');
 }finally{await fs.rm(dir,{recursive:true,force:true})}
});
