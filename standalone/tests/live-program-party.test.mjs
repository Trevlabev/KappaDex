import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {defaults,emptySlot} from '../public/model.mjs';

test('live party reaches Program only, without publishing edits or writing a revision', {timeout:10000},async t=>{
 const home=await mkdtemp(join(tmpdir(),'kd-live-program-')),url='http://127.0.0.1:4289';
 const child=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,PORT:'4289',KAPPADEX_DATA_DIR:home},stdio:['ignore','ignore','inherit','ipc']});
 t.after(async()=>{if(child.exitCode===null){const done=new Promise(ok=>child.once('exit',ok));child.send('shutdown');await done}await rm(home,{recursive:true,force:true})});
 const headers={Origin:url,'Content-Type':'application/json'};
 const put=(path,body)=>fetch(url+path,{method:'PUT',headers,body:JSON.stringify(body)});
 const get=path=>fetch(url+path).then(r=>r.json());
 for(let i=0;i<60;i++){try{await get('/api/state');break}catch{await new Promise(ok=>setTimeout(ok,50))}}
 const published=defaults();published.title='Published title';
 published.party[0]={...emptySlot(),instanceId:'one',name:'One'};
 published.party[1]={...emptySlot(),instanceId:'two',name:'Two'};
 const ready=await (await put('/api/state',{revision:0,state:published})).json();
 const party=[{...published.party[1],artSource:'private-path'},published.party[0],...published.party.slice(2)];
 const body={revision:ready.revision,instance:ready.instance,party};
 assert.equal((await put('/api/live-party',{...body,revision:0})).status,409);
 assert.equal((await put('/api/live-party',{...body,title:'Draft title'})).status,400);
 assert.equal((await put('/api/live-party',{...body,party:[party[0],party[0],...party.slice(2)]})).status,400);
 assert.equal((await put('/api/live-party',body)).status,200);
 const display=await get('/api/state?broadcast=1'),editor=await get('/api/state');
 assert.deepEqual(display.state.party.slice(0,2).map(p=>p.instanceId),['two','one']);
 assert.equal(display.state.party[0].artSource,'');
 assert.equal(editor.state.party[0].instanceId,'one');
 assert.equal(display.state.title,'Published title');
 assert.equal(display.revision,ready.revision);
 assert.equal((await put('/api/live-party',{...body,party:null})).status,200);
 assert.equal((await get('/api/state?broadcast=1')).state.party[0].instanceId,'one');
});
