import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,mkdir,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {defaults} from '../public/model.mjs';

test('Program admission is durable before visibility and serializes competing writers', {timeout:15000},async t=>{
 const home=await mkdtemp(join(tmpdir(),'kd-program-authority-')),url='http://127.0.0.1:4398';
 const child=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,PORT:'4398',KAPPADEX_DATA_DIR:home},stdio:['ignore','ignore','inherit','ipc']});
 t.after(async()=>{if(child.exitCode===null){const done=new Promise(ok=>child.once('exit',ok));child.send('shutdown');await done}await rm(home,{recursive:true,force:true})});
 const get=path=>fetch(url+'/api/'+path).then(r=>r.json());
 const send=(route,method,body)=>fetch(url+'/api/'+route,{method,headers:{Origin:url,'Content-Type':'application/json'},body:JSON.stringify(body)});
 for(let i=0;i<100;i++){try{await get('state');break}catch{await new Promise(ok=>setTimeout(ok,50))}}
 const state=defaults();state.scene='gameplay';
 assert.equal((await send('state','PUT',{state,revision:0})).status,200);
 const {instance,revision}=await get('state'),writer=randomUUID(),other=randomUUID();
 const request=(route,event,owner=writer)=>send(route,'POST',{instance,revision,writer:owner,event});
 const event={id:randomUUID(),kind:'evolved',name:'Synthetic evolution',at:Date.now()};
 const legacyFile=join(home,'program-event-receipts.json');await mkdir(legacyFile);
 assert.equal((await request('live-event',event)).status,503);
 assert.equal((await get('state?broadcast=1')).liveCatches.length,0,'failed receipt must not be visible');
 await rm(legacyFile,{recursive:true});
 assert.equal((await request('live-event',event)).status,200);
 assert.equal((await get('state?broadcast=1')).liveCatches.length,1);
 assert.deepEqual(JSON.parse(await readFile(legacyFile,'utf8')),[event.id]);
 const journalFile=join(home,'program-delivery-v1.json');
 const modern={id:randomUUID(),kind:'caught',name:'Synthetic catch',at:Date.now(),deliveryVersion:1};
 await mkdir(journalFile);
 assert.equal((await request('live-catch',modern)).status,503);
 assert.equal((await get('state?broadcast=1')).delivery.length,0);
 await rm(journalFile,{recursive:true});
 assert.equal((await request('live-catch',modern)).status,200);
 assert.equal((await get('state?broadcast=1')).delivery.length,1);
 assert.equal((await request('live-catch',{...modern,id:randomUUID()},other)).status,409);
 // Explicitly release the same writer, then race two new durable admissions.
 assert.equal((await send('live-party','PUT',{instance,revision,writer,party:null})).status,200);
 const contenders=[randomUUID(),randomUUID()];
 const responses=await Promise.all(contenders.map(owner=>request('live-catch',{...modern,id:randomUUID()},owner)));
 assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);
 assert.equal((await get('state?broadcast=1')).delivery.length,2);
 // Ack must not claim a successful render receipt when persistence fails.
 const saved=JSON.parse(await readFile(journalFile,'utf8'));await rm(journalFile);await mkdir(journalFile);
 const ack=()=>send('program-rendered','POST',{id:modern.id,surface:'program'});
 assert.equal((await ack()).status,503);
 assert.deepEqual((await get('state?broadcast=1')).delivery.find(r=>r.event.id===modern.id).rendered,[]);
 await rm(journalFile,{recursive:true});
 assert.equal((await ack()).status,200);
 assert.deepEqual((await get('state?broadcast=1')).delivery.find(r=>r.event.id===modern.id).rendered,['program']);
 assert.equal(JSON.parse(await readFile(journalFile,'utf8')).length,saved.length);
});
