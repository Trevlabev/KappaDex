import {test} from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,readFile,rm,stat,writeFile,readdir} from 'node:fs/promises';import {tmpdir} from 'node:os';import path from 'node:path';
import {spawn} from 'node:child_process';import {createHash} from 'node:crypto';import {createVault} from '../vault.mjs';import {defaults,stageCapture,placePendingCapture,transferPokemon,progressPokemon} from '../public/model.mjs';import {acquireDataLock,atomicJson,backupData} from '../storage.mjs';
test('exclusive data lock protects backup and releases cleanly',async()=>{const dir=await mkdtemp(path.join(tmpdir(),'kd-storage-')),home=path.join(dir,'data'),dest=path.join(dir,'backup');try{const release=await acquireDataLock(home);try{await assert.rejects(acquireDataLock(home),/locked/);await assert.rejects(backupData(home,dest),/locked/);await atomicJson(path.join(home,'live.json'),{state:{schema:1},revision:1})}finally{release()}const files=await backupData(home,dest);assert.equal(files.length,1);assert.equal(files[0].name,'live.json');assert.equal(JSON.parse(await readFile(path.join(dest,'live.json'),'utf8')).revision,1);assert.equal(JSON.parse(await readFile(path.join(dest,'manifest.json'),'utf8')).files[0].sha256,files[0].sha256);await assert.rejects(backupData(home,dest));assert.equal(JSON.parse(await readFile(path.join(dest,'live.json'),'utf8')).revision,1);const again=await acquireDataLock(home);again();await assert.rejects(stat(path.join(home,'.kappadex-writer.lock')),e=>e.code==='ENOENT')}finally{await rm(dir,{recursive:true,force:true})}});

test('a confirmed dead process lock is archived without touching project data',async()=>{const home=await mkdtemp(path.join(tmpdir(),'kd-stale-'));try{const p=spawn(process.execPath,['-e','process.exit(0)'],{stdio:'ignore'});await new Promise((resolve,reject)=>{p.once('exit',resolve);p.once('error',reject)});const file=path.join(home,'.kappadex-writer.lock');await writeFile(file,JSON.stringify({pid:p.pid,token:'old-lock',startedAt:new Date(Date.now()-60000).toISOString()}));await atomicJson(path.join(home,'live.json'),{revision:42});const unlock=await acquireDataLock(home);try{assert.equal(JSON.parse(await readFile(path.join(home,'live.json'),'utf8')).revision,42);assert.ok((await readdir(home)).some(n=>n.startsWith('.kappadex-writer.lock.stale-')));await assert.rejects(acquireDataLock(home),/locked/)}finally{unlock()}await writeFile(file,'malformed lock');await assert.rejects(acquireDataLock(home),/locked/);assert.equal(await readFile(file,'utf8'),'malformed lock')}finally{await rm(home,{recursive:true,force:true})}});

test('extended offline publication history, bounded checkpoints and backup restore preserve complete state',{timeout:30000},async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'kd-extended-')),home=path.join(dir,'data'),dest=path.join(dir,'backup');
 try{
  let state=defaults();state.journal=[{text:'Private recovery fixture',at:''}];
  for(let i=0;i<7;i++){state=stageCapture(state,{name:'Fixture '+i,level:'5'},'caught');state=placePendingCapture(state,state.pendingCaptures[0].pokemon.instanceId,i<6?i:'pc')}
  const ids=[...state.party,...state.pc].map(p=>p.instanceId).sort(),release=await acquireDataLock(home);
  try{
   let vault=await createVault(home);await vault.save('Initial adventure',state,'named');
   for(let rev=1;rev<=32;rev++){
    if(rev>1)await vault.save('Revision '+(rev-1),state,'auto');
    state=transferPokemon(state,{slot:0,pcId:state.pc[0].instanceId});state=progressPokemon(state,0,rev%4<2?'up':'down');
    await atomicJson(path.join(home,'live.json'),{state,revision:rev});
    if(rev%8===0){await vault.flush();vault=await createVault(home);assert.equal(JSON.parse(await readFile(path.join(home,'live.json'),'utf8')).revision,rev)}
   }
   assert.equal(vault.list().filter(x=>x.kind==='auto').length,5);assert.equal(vault.list().filter(x=>x.kind==='named').length,1);
   assert.deepEqual([...state.party,...state.pc].map(p=>p.instanceId).sort(),ids);
  }finally{release()}
  const files=await backupData(home,dest);assert.equal(files.length,2);
  for(const file of files){const bytes=await readFile(path.join(dest,file.name));assert.equal(bytes.length,file.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),file.sha256);assert.deepEqual(bytes,await readFile(path.join(home,file.name)))}
  const restored=JSON.parse(await readFile(path.join(dest,'live.json'),'utf8'));assert.equal(restored.revision,32);assert.deepEqual(restored.state,state);
  const restoredVault=await createVault(dest);assert.equal(restoredVault.list().length,6);assert.equal(restoredVault.get(restoredVault.list().find(x=>x.kind==='named').id).state.journal[0].text,'Private recovery fixture');
  assert.ok(!(await readdir(home)).some(n=>n.endsWith('.tmp')));
 }finally{await rm(dir,{recursive:true,force:true})}
});
