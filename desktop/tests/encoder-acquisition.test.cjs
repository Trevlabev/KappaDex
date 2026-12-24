const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const source=require('node:fs').readFileSync(path.join(__dirname,'../encoder.cjs'),'utf8');
const {PIN,releaseUrl,managedPath}=require('../encoder.cjs');
function fixture({available=()=>false,fetch=async()=>{throw Error('unexpected network')}}={}){
 const calls=[];const module={exports:{}};
 const execFile=(exe,args,opts,cb)=>{
  calls.push(exe);
  if(!available(exe))return cb(Error('not installed'));
  cb(null,{stdout:args.includes('-version')?'ffmpeg version test':args.includes('-encoders')?'libx264 aac':'rtmp rtmps'});
 };
 vm.runInNewContext(source,{module,require:id=>id==='node:child_process'?{execFile}:require(id),process:{platform:'win32',arch:'x64',env:{}},fetch,AbortSignal});
 return { ...module.exports,calls };
}
test('download pin names a numbered immutable-style release and exact managed archive root',()=>{
 assert.match(PIN.tag,/^\d+\.\d+\.\d+$/);assert.equal(PIN.version,PIN.tag);
 assert.match(PIN.sha256,/^[a-f0-9]{64}$/);assert.ok(PIN.bytes>0);
 assert.equal(new URL(releaseUrl()).protocol,'https:');
 assert.equal(managedPath('/temp'),path.join('/temp','encoders',PIN.version,PIN.archive.slice(0,-4),'bin','ffmpeg.exe'));
});
test('previous working managed encoder survives rotation without asking or network',async()=>{
 const previous=path.join('/temp','encoders','n8.1.4-18-g22b33bc196','ffmpeg-n8.1.4-18-g22b33bc196-win64-gpl-8.1','bin','ffmpeg.exe');
 const f=fixture({available:exe=>exe===previous});
 assert.equal(await f.getEncoder('/temp',async()=>{throw Error('unexpected consent')}),previous);
});
test('consent stays required; retired release response is actionable and leaves no staged files',async()=>{
 const home=await fs.mkdtemp(path.join(os.tmpdir(),'kd-pin-'));try{
 let fetched=0;const f=fixture({fetch:async url=>{assert.equal(url,releaseUrl());fetched++;return {ok:false,status:404}}});
 assert.equal(await f.getEncoder(home,async()=>false),null);assert.equal(fetched,0);
 await assert.rejects(f.getEncoder(home,async()=>true),/HTTP 404.*no files installed/);assert.equal(fetched,1);
 assert.deepEqual(await fs.readdir(path.join(home,'encoders')),[]);
 }finally{await fs.rm(home,{recursive:true,force:true})}
});
