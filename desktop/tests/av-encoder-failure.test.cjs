const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs/promises'), os=require('node:os'),path=require('node:path');
const {createNativeOutput}=require('../native-output.cjs');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
test('recording failure retains actual bounded encoder diagnostic instead of exit code alone',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'kd-failure-'));try{
 const file=path.join(dir,'test.mkv');
 let state;
 try{state=await createNativeOutput({encoder:process.execPath,mode:'record',preset:'720p30',capture:async()=>{await delay(200);return Buffer.concat([Buffer.from([255,216]),Buffer.alloc(40)])},owner:1,file})}
 catch(error){assert.match(error.message,/bad option|unknown option/i);}
 if(state){await delay(300);await assert.rejects(state.stop(),/bad option|unknown option/i);assert.equal(state.failed,true);assert.match(state.status().error,/bad option|unknown option/i);}
 assert.ok((await fs.stat(file+'.partial.mkv')).isFile());await assert.rejects(fs.stat(file),{code:'ENOENT'});
 }finally{await fs.rm(dir,{recursive:true,force:true})}
});

test('stream stderr classification emits only fixed categories, never secrets',()=>{
 const {streamFailureCategory}=require('../native-output.cjs');
 const secret='rtmps://fixture.invalid/app/live_PRIVATE';
 assert.equal(streamFailureCategory(secret+': Connection reset by peer'),'transport');
 assert.equal(streamFailureCategory(secret+' NetStream.Publish.BadName'),'ingest-auth');
 assert.equal(streamFailureCategory(secret+' Error while opening encoder'),'encoder');
 assert.equal(streamFailureCategory(secret),null);
});

test('encoder which accepts input but makes no output progress fails at the native deadline',{skip:process.platform==='win32',timeout:10000},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'kd-no-progress-'));let state;
 try{
  const script=path.join(dir,'fake-encoder');
  await fs.writeFile(script,'#!'+process.execPath+'\nprocess.stdin.resume();process.stdin.on(\'end\',()=>process.exit(0));setInterval(()=>{},1000);\n',{mode:0o700});
  state=await createNativeOutput({encoder:script,mode:'twitch',preset:'720p30',owner:1,target:'rtmp://127.0.0.1:1/fixture',progressTimeoutMs:1200,capture:async()=>Buffer.concat([Buffer.from([255,216]),Buffer.alloc(40)])});
  await delay(1900);
  assert.ok(state.status().frames>0,'fake encoder must actually accept input');
  assert.equal(state.status().encodedFrames,0);
  assert.equal(state.status().failed,true,'native host must detect absent encoded progress');
  assert.equal(state.status().failureCode,'encoder-no-progress');
  await assert.rejects(state.stop(),/encoder-no-progress/);
 }finally{if(state&&!state.closing)await state.stop().catch(()=>{});await fs.rm(dir,{recursive:true,force:true})}
});

test('host stop deadline includes MKV verification and full MP4 remux plus verification budgets',()=>{
 const {nativeStopTimeoutMs}=require('../native-output.cjs');
 assert.equal(nativeStopTimeoutMs('twitch','mp4'),26000);
 assert.ok(nativeStopTimeoutMs('record','mkv')>=15000+6000+25000);
 assert.ok(nativeStopTimeoutMs('record','mp4')>=15000+6000+25000+120000+25000);
});
