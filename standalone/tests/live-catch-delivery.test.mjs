import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {defaults} from '../public/model.mjs';

test('authorized catch travels with the volatile Program snapshot, never with the Adventure', {timeout:15000}, async()=>{
 const dir=await mkdtemp(join(tmpdir(),'kd-test-catch-')),base='http://127.0.0.1:4297';
 const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,KAPPADEX_DATA_DIR:dir,PORT:'4297'},stdio:['ignore','ignore','inherit','ipc']});
 const state=mode=>fetch(base+'/api/state'+(mode?'?broadcast=1':'')).then(r=>r.json());
 const write=(route,method,body)=>fetch(base+'/api/'+route,{method,headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify(body)});
 try{
  let initial;
  for(let i=0;i<60&&!initial;i++){initial=await state(false).catch(()=>null);if(!initial)await new Promise(r=>setTimeout(r,50))}
  assert.ok(initial);
  const project=defaults();project.scene='gameplay';
  assert.equal((await write('state','PUT',{state:project,revision:0})).status,200);
  const before=await state(false);
  const capture={id:randomUUID(),name:'Synthetic catch',kind:'caught',assumedCaught:true,at:Date.now(),image:'data:image/png;base64,secret',hidden:'private'};
  const post=()=>write('live-catch','POST',{instance:before.instance,revision:before.revision,event:capture});
  assert.deepEqual(await (await post()).json(),{accepted:true},'A catch need not wait for another window to display in Play');
  assert.deepEqual(await (await post()).json(),{accepted:true});
  const output=await state(true);
  assert.equal(output.liveCatches.length,1);
  assert.deepEqual(output.liveCatches[0],{id:capture.id,name:capture.name,kind:'caught',assumedCaught:true,at:capture.at});
  assert.deepEqual(await state(false),before);
  assert.equal((await write('state','PUT',{state:{...project,scene:'intermission'},revision:before.revision})).status,200);
  assert.equal((await state(true)).liveCatches?.length||0,0,'No carryover to another scene or revision');
  const next=await state(false);
  assert.deepEqual(await (await write('live-catch','POST',{instance:next.instance,revision:next.revision,event:{...capture,id:randomUUID()}})).json(),{accepted:false,reason:'holding'},'Holding scenes do not take new catches');
 }finally{
  if(server.exitCode===null){const exit=new Promise(r=>server.once('exit',r));server.send('shutdown');await exit}
  await rm(dir,{recursive:true,force:true});
 }
});
