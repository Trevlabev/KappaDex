import test from 'node:test';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import {mkdtemp,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import path from 'node:path';import net from 'node:net';
test('native conditional motion imports cannot replace an existing clip, including racing imports',{timeout:20000},async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'kd-motion-'));const probe=net.createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));const port=probe.address().port;await new Promise(r=>probe.close(r));const base='http://127.0.0.1:'+port;
 const child=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,PORT:String(port),KAPPADEX_DATA_DIR:dir},stdio:'ignore'});
 const clip=n=>Buffer.concat([Buffer.from('1a45dfa3','hex'),Buffer.alloc(64,n)]);const put=(kind,n,conditional=true)=>fetch(base+'/api/motion?kind='+kind,{method:'PUT',headers:{origin:base,'content-type':'video/webm',...(conditional?{'If-None-Match':'*'}:{})},body:clip(n)});const get=async kind=>Buffer.from(await (await fetch(base+'/api/motion?kind='+kind)).arrayBuffer());
 try{let ready=false;for(let i=0;i<100;i++){if(child.exitCode!==null)throw Error('Server exited');try{if((await fetch(base+'/api/state')).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,50))}assert(ready);
 assert.equal((await put('evolved',1)).status,200);assert.equal((await put('evolved',2)).status,409);assert.deepEqual(await get('evolved'),clip(1));
 const responses=await Promise.all([put('hatched',3),put('hatched',4)]);assert.deepEqual(responses.map(x=>x.status).sort(),[200,409]);assert.deepEqual(await get('hatched'),clip(responses[0].status===200?3:4));
 assert.equal((await put('evolved',5,false)).status,200);assert.deepEqual(await get('evolved'),clip(5));
 }finally{child.kill();await new Promise(r=>child.once('exit',r));await rm(dir,{recursive:true,force:true})}
});
