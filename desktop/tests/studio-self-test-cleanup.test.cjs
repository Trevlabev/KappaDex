const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const main=fs.readFileSync(path.join(__dirname,'../main.cjs'),'utf8');
const start=main.indexOf('   result.trace=testTrace;'),end=main.indexOf('\n  }',start);assert.ok(start>=0&&end>start);
const finish=main.slice(start,end);
async function run({destroyed=false,failClose=false}={}){
 const events=[],result={nativeLinkVerified:true},out={isDestroyed:()=>destroyed,close(){events.push('close');if(destroyed||failClose)throw Error('Object has been destroyed')}};
 const context={out,result,testTrace:['verified'],trace:()=>{},bytes:{length:1234},console:{log:()=>{}},process:{env:{KAPPADEX_STUDIO_TEST_MARKER:'marker'}},fsp:{async writeFile(_p,data){events.push('marker');assert.equal(JSON.parse(data).nativeLinkVerified,true)}},app:{quit(){events.push('quit')}}};
 await vm.runInNewContext('(async()=>{'+finish+'})()',context);return events;
}
test('already destroyed Program window is not closed again after editor reload',async()=>assert.deepEqual(await run({destroyed:true}),['marker','quit']));
test('live Program window closes before successful marker',async()=>assert.deepEqual(await run(),['close','marker','quit']));
test('unexpected close failure still rejects qualification',async()=>assert.rejects(run({failClose:true}),/Object has been destroyed/));
