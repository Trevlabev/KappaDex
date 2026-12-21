import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assets,livingEventMedia,verifyLivingFile} from '../public/living-interface.mjs';
import {mountLivingStartup} from '../public/living-workspace.mjs';
const home=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../public/style.css',import.meta.url),'utf8');
test('shared shell installs a first-paint fullscreen curtain before app initialization',()=>{
 assert.match(home,/<body><div id="kd-field-startup" aria-hidden="true"><\/div>/);
 assert.match(home,/src="\/living-workspace.mjs"><\/script><script type="module" src="\/app.mjs"/);
 assert.match(css,/#kd-field-startup\{position:fixed;inset:0/);
 assert.match(css,/body:has\(>#kd-field-startup\)>:not\(#kd-field-startup\)\{visibility:hidden/);
 assert.match(css,/kd-startup-safety 0s 8s forwards/);
 assert.match(css,/prefers-reduced-motion:reduce\)\{#kd-field-startup\{display:none!important/);
});
function fixture({reduced=false,hidden=false}={}){
 const media=new EventTarget();media.matches=reduced;
 const tile=new EventTarget();tile.dataset={};tile.removed=false;tile.remove=()=>tile.removed=true;tile.append=v=>tile.video=v;
 const doc=new EventTarget();doc.hidden=hidden;doc.getElementById=id=>id==='kd-field-startup'&&!tile.removed?tile:null;
 doc.createElement=()=>({setAttribute(){},removeAttribute(){},load(){},pause(){this.paused=true},play(){return Promise.resolve()}});
 const old={document:globalThis.document,window:globalThis.window,matchMedia:globalThis.matchMedia};
 globalThis.document=doc;globalThis.window=new EventTarget();globalThis.matchMedia=()=>media;
 return {tile,doc,media,restore(){Object.assign(globalThis,old)}};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('plays once, holds curtain until ended, then revokes media and reveals app',async()=>{
 const f=fixture();try{
  let calls=0;const loader=async()=>{calls++;return new Blob(['fixture'],{type:'video/webm'})};
  mountLivingStartup({loadClip:loader});mountLivingStartup({loadClip:loader});await tick();
  assert.equal(calls,1);assert.equal(f.tile.removed,false);assert.equal(f.tile.video.muted,true);
  f.tile.video.onended();assert.equal(f.tile.removed,true);assert.equal(f.tile.video.paused,true);
 }finally{f.restore()}
});
test('reduced motion and media failure reveal the application without blocking',async()=>{
 for(const opts of [{reduced:true},{hidden:true},{}]){
  const f=fixture(opts);try{let calls=0;mountLivingStartup({loadClip:async()=>{calls++;throw Error('unavailable')}});await tick();assert.equal(f.tile.removed,true);assert.equal(calls,opts.reduced||opts.hidden?0:1)}finally{f.restore()}
 }
});
test('a skipped pending request cannot create a late startup video',async()=>{
 const f=fixture();try{let resolve;mountLivingStartup({loadClip:()=>new Promise(r=>resolve=r)});
 const e=new Event('keydown',{cancelable:true});Object.defineProperty(e,'key',{value:'Escape'});f.doc.dispatchEvent(e);
 assert.equal(f.tile.removed,true);assert.equal(e.defaultPrevented,true);resolve(new Blob(['fixture']));await tick();assert.equal(f.tile.video,undefined);
 }finally{f.restore()}
});

test('cinematic and poster have exact pinned source bytes and retain the original clip',async()=>{
 assert.equal(livingEventMedia({kind:'startup'}),'field-open-cinematic');
 for(const name of ['field-open-cinematic.webm','field-open-poster.webp','field-open.webm']){
  const data=readFileSync(new URL('../public/living-assets/'+name,import.meta.url));
  const blob=await verifyLivingFile(new File([data],name));
  assert.equal(blob.size,assets[name].bytes);
 }
});
