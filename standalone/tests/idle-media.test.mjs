import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {defaults,cleanState,cleanIdleMedia,idleClipKey,isIdleClipKey,exportDesign,importDesign,onAir} from '../public/model.mjs';
import {renderStage} from '../public/render.mjs';
import {usableLiveVideo,mountIdleMedia} from '../public/idle-media.mjs';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const good='a'.repeat(64);
test('schema-1 idle defaults and design choices migrate without touching adventure state',()=>{
 const legacy=defaults();delete legacy.decor.idleMedia;legacy.journal=[{text:'Private',at:''}];const migrated=cleanState(legacy);
 assert.deepEqual(migrated.decor.idleMedia,{camera:'default',game:'default'});assert.equal(migrated.journal[0].text,'Private');
 assert.deepEqual(cleanIdleMedia({camera:'https://other.invalid',game:'off'}),{camera:'default',game:'off'});
 migrated.decor.idleMedia={camera:good,game:'off'};assert.deepEqual(importDesign(exportDesign(migrated)).decor.idleMedia,migrated.decor.idleMedia);
 assert.deepEqual(onAir(migrated).decor.idleMedia,migrated.decor.idleMedia);assert.equal('journal' in onAir(migrated),false);
 assert.equal(idleClipKey('camera',good),'idle-camera-'+good);assert.ok(isIdleClipKey(idleClipKey('game',good)));assert.equal(idleClipKey('../camera',good),'');assert.equal(isIdleClipKey('idle-camera-../../data'),false);
});
test('renderStage includes safe idle selections only in eligible regions and preserves holding scenes',()=>{
 const s=defaults();s.decor.idleMedia={camera:good,game:'off'};const stage={dataset:{},style:{},innerHTML:''};renderStage(stage,s,false);
 assert.match(stage.innerHTML,new RegExp('data-part="camera" data-idle-choice="'+good+'"'));assert.match(stage.innerHTML,/data-part="game" data-idle-choice="off"/);assert.doesNotMatch(stage.innerHTML,/kd-idle-video/);
 renderStage(stage,s,false,'','starting');assert.doesNotMatch(stage.innerHTML,/data-idle-choice/);
});
test('usable live video requires a usable, enabled track and decoded frame',()=>{
 const t={readyState:'live',enabled:true,muted:false};const v={srcObject:{getVideoTracks:()=>[t]},readyState:2,error:null,paused:false};assert.equal(usableLiveVideo(v),true);
 for(const [k,value] of [['enabled',false],['muted',true],['readyState','ended']]){const before=t[k];t[k]=value;assert.equal(usableLiveVideo(v),false);t[k]=before}
 v.readyState=1;assert.equal(usableLiveVideo(v),false);v.readyState=2;v.paused=true;assert.equal(usableLiveVideo(v),false);assert.equal(usableLiveVideo(null),false);
});
test('idle controller simulation: independent live priority, looping, failure, scene removal and reduced motion',async()=>{
 const oldWindow=globalThis.window,oldMatch=globalThis.matchMedia,oldFetch=globalThis.fetch;globalThis.fetch=async url=>new Response(new Blob(['synthetic fixture'],{type:String(url).endsWith('.webm')?'video/webm':'video/mp4'}));const settle=async()=>{for(let i=0;i<100&&(!camera.video||!game.video);i++)await new Promise(r=>setTimeout(r,5));assert.ok(camera.video&&game.video,JSON.stringify([camera.dataset,game.dataset]))};let reduced=false;globalThis.window=new EventTarget();globalThis.matchMedia=()=>({get matches(){return reduced}});
 const region=k=>{const r={isConnected:true,dataset:{idleChoice:'default'},live:null,video:null,ownerDocument:{createElement(){return {dataset:{},paused:true,hidden:true,setAttribute(){},removeAttribute(){},play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},load(){},remove(){if(r.video===this)r.video=null}}}},append(v){r.video=v},querySelector(){return r.live}};return r};
 const camera=region('camera'),game=region('game');const present={camera,game};const stage={querySelector:s=>present[s.match(/part=(\w+)/)[1]]||null};let idle;
 try{idle=mountIdleMedia(stage);assert.equal(camera.dataset.idleState,'loading');assert.equal(game.dataset.idleState,'loading');await settle();camera.video.onloadeddata();game.video.onloadeddata();assert.equal(camera.dataset.idleState,'ready');assert.equal(game.dataset.idleState,'ready');assert.ok(camera.video.loop&&camera.video.muted&&camera.video.volume===0);const firstGame=game.video;idle.sync();assert.equal(game.video,firstGame);
 const track={readyState:'live',enabled:true,muted:false};camera.live={srcObject:{getVideoTracks:()=>[track]},readyState:2,error:null,paused:false};idle.sync();assert.equal(camera.dataset.idleState,'live');assert.equal(camera.video,null);assert.equal(game.video,firstGame);
 track.enabled=false;idle.sync();assert.equal(camera.dataset.idleState,'loading');await settle();camera.video.onloadeddata();assert.equal(camera.dataset.idleState,'ready');track.enabled=true;idle.sync();assert.equal(camera.video,null);
 track.readyState='ended';idle.sync();await settle();camera.video.onerror();assert.equal(camera.dataset.idleState,'error');assert.equal(camera.video,null);idle.sync();assert.equal(camera.dataset.idleState,'error');
 reduced=true;idle.sync();assert.equal(game.video.paused,true);reduced=false;idle.sync();assert.equal(game.video.paused,false);
 delete present.game;game.isConnected=false;idle.sync();assert.equal(game.video,null);camera.dataset.idleChoice='off';idle.sync();assert.equal(camera.dataset.idleState,'off');
 }finally{idle?.dispose();globalThis.fetch=oldFetch;if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;if(oldMatch===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=oldMatch}
});
test('actual HTTP idle asset serving, local immutable overrides, checksum and same-origin rejection',{timeout:15000},async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'kd-idle-'));const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;await new Promise(r=>server.close(r));const url='http://127.0.0.1:'+port;let child;
 try{child=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,PORT:String(port),KAPPADEX_DATA_DIR:dir},stdio:['ignore','ignore','ignore','ipc']});let up=false;for(let i=0;i<100;i++){try{if((await fetch(url+'/api/state')).ok){up=true;break}}catch{}await new Promise(r=>setTimeout(r,30))}assert.ok(up);
 for(const [name,mime] of [['idle-hark-kat.webm','video/webm'],['idle-hark-orbital.mp4','video/mp4'],['idle-hark-orbital.webm','video/webm']]){const expected=await readFile(new URL('../public/'+name,import.meta.url)),r=await fetch(url+'/'+name);assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),mime);assert.equal(hash(Buffer.from(await r.arrayBuffer())),hash(expected))}
 const bytes=Buffer.alloc(32);bytes.write('ftyp',4);const webm=Buffer.alloc(32);webm.set([26,69,223,163]);const a=idleClipKey('camera',hash(bytes)),b=idleClipKey('camera',hash(webm));const route=k=>url+'/api/motion?kind='+k;const put=(k,body,mime='video/mp4',origin=url)=>fetch(route(k),{method:'PUT',headers:{Origin:origin,'Content-Type':mime},body});
 assert.equal((await put(a,bytes,'video/mp4','https://other.invalid')).status,403);assert.equal((await put(a,webm,'video/webm')).status,422);assert.equal((await put(a,bytes)).status,200);assert.equal((await put(b,webm,'video/webm')).status,200);const r=await fetch(route(a));assert.equal(r.headers.get('content-type'),'video/mp4');assert.deepEqual(Buffer.from(await r.arrayBuffer()),bytes);assert.deepEqual(Buffer.from(await (await fetch(route(b))).arrayBuffer()),webm);assert.equal((await fetch(route(a),{method:'DELETE',headers:{Origin:url}})).status,400);assert.equal((await fetch(route('idle-camera-../../bad'))).status,400);assert.equal((await (await fetch(url+'/api/state')).json()).state.decor.idleMedia.camera,'default');
 }finally{if(child?.exitCode===null){const done=new Promise(r=>child.once('exit',r));child.send('shutdown');await done}await rm(dir,{recursive:true,force:true})}
});

test('native idle watchdog resumes stalled playback but preserves reduced motion',async()=>{
 const oldWindow=globalThis.window,oldMatch=globalThis.matchMedia,oldFetch=globalThis.fetch;
 let now=0,reduced=false,plays=0,pauses=0;
 globalThis.window=new EventTarget();globalThis.matchMedia=()=>({get matches(){return reduced}});globalThis.fetch=async()=>new Response(new Blob(['synthetic'],{type:'video/webm'}));
 const r={isConnected:true,dataset:{idleChoice:'default'},video:null,querySelector(){return null},append(v){this.video=v},ownerDocument:{createElement(){return {dataset:{},paused:true,readyState:2,currentTime:1,duration:12,hidden:true,setAttribute(){},removeAttribute(){},play(){plays++;this.paused=false;return Promise.resolve()},pause(){pauses++;this.paused=true},load(){},remove(){r.video=null}}}}};
 const stage={querySelector:s=>s.includes('camera')?r:null};let idle;
 try{idle=mountIdleMedia(stage,{nativeProgram:true,clock:()=>now});await new Promise(r=>setTimeout(r,0));r.video.onloadeddata();await Promise.resolve();const count=plays;now=1600;idle.sync();assert.ok(plays>count);assert.ok(pauses>0);assert.match(r.dataset.idleError,/stalled/);await new Promise(r=>setImmediate(r));r.video.currentTime=1.4;now=1800;idle.sync();assert.equal(r.dataset.idleError,undefined);reduced=true;now=5000;idle.sync();assert.equal(r.video.paused,true);const prior=plays;now=9000;idle.sync();assert.equal(plays,prior);reduced=false;idle.sync();assert.equal(r.video.paused,false)}finally{idle?.dispose();globalThis.fetch=oldFetch;if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;if(oldMatch===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=oldMatch}
});
