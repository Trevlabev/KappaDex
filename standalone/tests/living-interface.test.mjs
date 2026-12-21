import test from 'node:test';import assert from 'node:assert/strict';import {assets,verifyLivingFile} from '../public/living-interface.mjs';
const spec=assets['Field02.webp'];const fixture=new File([new Uint8Array(spec.bytes)],'Field02.webp');
test('exact source registry and typed blob',async()=>{const blob=await verifyLivingFile(fixture,async()=>Buffer.from(spec.sha256,'hex'));assert.equal(blob.type,'image/webp');assert.equal(blob.size,spec.bytes);assert.ok(Object.isFrozen(spec));});
test('reject altered bytes, unknown names and wrong size',async()=>{await assert.rejects(verifyLivingFile(fixture),/checksum/);await assert.rejects(verifyLivingFile(new File(['x'],'Field02.webp')),/incomplete/);await assert.rejects(verifyLivingFile(new File(['x'],'__proto__')),/Unknown/);});
import {validatePack,restoreLivingPack} from '../public/living-interface.mjs';
const mockVerify=async f=>new Blob([await f.arrayBuffer()]);const fake=n=>new File(['synthetic'],n);
test('pack validation is all-or-nothing and requires paired storage plates',async()=>{await assert.rejects(validatePack([fake('Field02.webp'),fake('Dock.webp')],mockVerify),/Incomplete/);await assert.rejects(validatePack([fake('Field02.webp'),fake('Field02.webp')],mockVerify),/Duplicate/);await assert.rejects(validatePack([fake('Relay.webp')],mockVerify),/required/);const pack=await validatePack(['Field02.webp','Dock.webp','Meridian.webp','Relay.webp'].map(fake),mockVerify);assert.equal(pack.size,4);assert.equal((await restoreLivingPack([...pack],mockVerify)).size,4);await assert.rejects(restoreLivingPack(null),/Invalid/);});
import {createLivingEventQueue,livingEventMedia} from '../public/living-interface.mjs';
test('private receipt queue deduplicates, bounds backlog and cancels pending work',async()=>{let release;const played=[];const q=createLivingEventQueue({limit:2,present:e=>{played.push(e.id);return new Promise(r=>release=r)}});q.push([{id:'a'},{id:'a'},{id:'b'},{id:'c'},{id:'d'}]);assert.deepEqual(played,['a']);q.cancel();release();await new Promise(r=>setImmediate(r));q.push([{id:'a'},{id:'b'}]);assert.deepEqual(played,['a']);});
test('hidden receipts are not replayed; media failure does not block next receipt',async()=>{let visible=false;const played=[];const q=createLivingEventQueue({eligible:()=>visible,present:e=>{played.push(e.id);throw Error('media')}});q.push([{id:'a'}]);visible=true;q.push([{id:'a'},{id:'b'},{id:'c'}]);await new Promise(r=>setImmediate(r));assert.deepEqual(played,['b','c']);assert.equal(livingEventMedia({kind:'caught',shiny:true}),'Relay');assert.equal(livingEventMedia({kind:'evolved'}),'living-reveal');});
test('bundle follows deployed Lite path, pins exact inventory before asset requests, and works from Studio root', async()=>{
 const {loadBundledLivingPack}=await import('../public/living-interface.mjs');
 const calls=[],files=Object.fromEntries(Object.entries(assets));
 const request=async u=>{calls.push(u.href);return u.pathname.endsWith('/manifest.json')?Response.json({files}):new Response(new Uint8Array(files[u.pathname.split('/').at(-1)].bytes));};
 const verify=async f=>new Blob([await f.arrayBuffer()],{type:f.type});
 for(const [moduleURL,expected] of [['https://example.test/preview/lite/shared/living-interface.mjs','https://example.test/preview/lite/living-assets/'],['http://127.0.0.1:4180/living-interface.mjs','http://127.0.0.1:4180/living-assets/']]){
  calls.length=0;const pack=await loadBundledLivingPack({moduleURL,request,verify});
  assert.equal(calls[0],expected+'manifest.json');assert.equal(calls.length,Object.keys(assets).length+1);assert.equal(pack.size,Object.keys(assets).length);assert.ok(calls.every(u=>u.startsWith(expected)));
 }
 let count=0;
 await assert.rejects(loadBundledLivingPack({moduleURL:'https://example.test/lite/shared/living-interface.mjs',request:async()=>{count++;return Response.json({files:{...files,'../private':{}}})},verify}),/inventory/);
 assert.equal(count,1,'reject bad names before fetching any media');
});
test('bundled Program fallback loads only a pinned clip for a supported event',async()=>{
 const {loadBundledLivingClip}=await import('../public/living-interface.mjs');
 const files=Object.fromEntries(Object.entries(assets));const calls=[];
 const request=async u=>{calls.push(u.pathname);return u.pathname.endsWith('/manifest.json')?Response.json({files}):new Response(new Uint8Array(files[u.pathname.split('/').at(-1)].bytes))};
 const options={moduleURL:'http://localhost/lite/shared/living-interface.mjs',request,verify:async f=>new Blob([f],{type:f.type})};
 assert.equal(await loadBundledLivingClip('trade',options),null);assert.deepEqual(calls,[]);
 const clip=await loadBundledLivingClip('caught',options);
 assert.equal(clip.type,'video/webm');assert.equal(clip.size,assets['Relay.webm'].bytes);
 assert.deepEqual(calls,['/lite/living-assets/manifest.json','/lite/living-assets/Relay.webm']);
 for(const kind of ['deposited','withdrawn']){calls.length=0;const clip=await loadBundledLivingClip(kind,options);assert.equal(clip.type,'video/webm');assert.deepEqual(calls,['/lite/living-assets/manifest.json','/lite/living-assets/pc-'+kind+'.webm']);}
});
test('verified partial pack overlays defaults without mutating either map',async()=>{
 const {mergeLivingPacks}=await import('../public/living-interface.mjs');
 const base=new Map([['Field02.webp','base'],['Relay.webm','capture'],['Dock.webp','pc']]),custom=new Map([['Field02.webp','override']]);
 assert.deepEqual([...mergeLivingPacks(base,custom)],[['Field02.webp','override'],['Relay.webm','capture'],['Dock.webp','pc']]);
 assert.equal(base.get('Field02.webp'),'base');assert.equal(custom.size,1);
});
