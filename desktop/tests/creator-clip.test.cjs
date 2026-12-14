const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const {exportRecordingClip}=require('../native-output.cjs');
const sha=b=>createHash('sha256').update(b).digest('hex');
const encoder=process.env.KD_FFMPEG||'ffmpeg';
test('creator clip validates finite bounded start and length before touching files',async()=>{
 assert.equal(typeof exportRecordingClip,'function');for(const [start,length] of [[-1,1000],[0,0],[0,120001],[NaN,500],[0,Infinity]])await assert.rejects(exportRecordingClip(encoder,'missing.mkv','missing.mp4',start,length),/clip interval/i);
});
test('real local FFmpeg clip extraction preserves source and existing destination; rejects range past EOF',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'kd-clip-'));try{const src=path.join(dir,'source.mkv'),dest=path.join(dir,'clip.mp4');execFileSync(encoder,['-v','error','-f','lavfi','-i','testsrc2=size=320x180:rate=30','-f','lavfi','-i','sine=frequency=440:sample_rate=48000','-t','3','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','-y',src]);const original=sha(await fs.readFile(src));const r=await exportRecordingClip(encoder,src,dest,500,1400);assert.ok(r.bytes>1000);assert.ok(r.elapsedMs>=1300&&r.elapsedMs<=1500);assert.equal(sha(await fs.readFile(src)),original);const before=sha(await fs.readFile(dest));await assert.rejects(exportRecordingClip(encoder,src,dest,0,1000));assert.equal(sha(await fs.readFile(dest)),before);await assert.rejects(exportRecordingClip(encoder,src,path.join(dir,'bad.mp4'),10000,1000));assert.equal(sha(await fs.readFile(src)),original);assert.deepEqual((await fs.readdir(dir)).sort(),['clip.mp4','source.mkv']);}finally{await fs.rm(dir,{recursive:true,force:true})}
});
