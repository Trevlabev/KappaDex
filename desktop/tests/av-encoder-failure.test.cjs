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
