import test from 'node:test';import assert from 'node:assert/strict';import {deflateRawSync} from 'node:zlib';import {createHash} from 'node:crypto';import {inspectMotionPackage,extractMotionClip,crc32,sha256} from '../public/motion-package.mjs';
const clip=Buffer.concat([Buffer.from('1a45dfa3','hex'),Buffer.alloc(128,7)]);
function zip(name='export/caught.webm',method=8,corrupt=false){const n=Buffer.from(name),data=method===8?deflateRawSync(clip):clip,crc=crc32(clip)^(corrupt?1:0),local=Buffer.alloc(30),central=Buffer.alloc(46),end=Buffer.alloc(22);local.writeUInt32LE(0x04034b50);local.writeUInt16LE(20,4);local.writeUInt16LE(method,8);local.writeUInt32LE(crc>>>0,14);local.writeUInt32LE(data.length,18);local.writeUInt32LE(clip.length,22);local.writeUInt16LE(n.length,26);central.writeUInt32LE(0x02014b50);central.writeUInt16LE(20,4);central.writeUInt16LE(20,6);central.writeUInt16LE(method,10);central.writeUInt32LE(crc>>>0,16);central.writeUInt32LE(data.length,20);central.writeUInt32LE(clip.length,24);central.writeUInt16LE(n.length,28);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(1,8);end.writeUInt16LE(1,10);end.writeUInt32LE(central.length+n.length,12);end.writeUInt32LE(local.length+n.length+data.length,16);return new Blob([local,n,data,central,n,end])}
test('stored and deflated production clips retain exact bytes and hash',async()=>{for(const method of [0,8]){const file=zip('art/caught.webm',method),[entry]=await inspectMotionPackage(file),blob=await extractMotionClip(file,entry);assert.deepEqual(Buffer.from(await blob.arrayBuffer()),clip);assert.equal(await sha256(blob),createHash('sha256').update(clip).digest('hex'))}});
test('unsafe paths, unsupported archives and corrupted CRC are rejected',async()=>{await assert.rejects(inspectMotionPackage(zip('../caught.webm')),/Unsafe/);await assert.rejects(inspectMotionPackage(new Blob(['not ZIP'])),/ZIP/);const file=zip('caught.webm',8,true);await assert.rejects(extractMotionClip(file,(await inspectMotionPackage(file))[0]),/integrity/)});

const {namedMotionEntries,installNamedMotionPack}=await import('../public/motion-package.mjs');
test('named packs accept only exact unique event filenames; alternate variants remain manual',()=>{
 const kinds=['caught','shiny','evolved'];const e=name=>({name});
 assert.deepEqual(namedMotionEntries([e('evolved.webm'),e('shiny.webm')],kinds).map(x=>x.kind),['evolved','shiny']);
 for(const names of [['art/caught.webm'],['caught.webm','caught.webm'],['unknown.webm'],['caught-variant.webm'],['Caught.webm']])assert.deepEqual(namedMotionEntries(names.map(e),kinds),[]);
});
test('named pack validates source, skips installed clips and verifies saved bytes',async()=>{
 const file=zip('caught.webm'),entries=await inspectMotionPackage(file),store=new Map(),receipts=[];
 const deps={status:async k=>store.has(k),save:async(k,b)=>{store.set(k,b);return {width:32,height:32,duration:4.8}},read:async k=>store.get(k),onReceipt:(k,r)=>receipts.push([k,r])};
 const first=await installNamedMotionPack(file,entries,['caught'],deps);assert.deepEqual(first,{installed:['caught'],skipped:[],failed:[]});assert.equal(receipts[0][1].sha,await sha256(store.get('caught')));assert.equal(receipts[0][1].archive,await sha256(file));
 assert.deepEqual(await installNamedMotionPack(file,entries,['caught'],deps),{installed:[],skipped:['caught'],failed:[]});assert.equal(receipts.length,1);
 const bad=zip('caught.webm',8,true);store.clear();await assert.rejects(installNamedMotionPack(bad,await inspectMotionPackage(bad),['caught'],deps),/integrity/);assert.equal(store.size,0);
});
test('named pack reports failed write or mismatched readback without claiming verified install',async()=>{
 const file=zip('shiny.webm'),entries=await inspectMotionPackage(file);let receipts=0;
 const deps={status:async()=>false,save:async()=>({}),read:async()=>null,onReceipt:()=>receipts++};
 const result=await installNamedMotionPack(file,entries,['shiny'],deps);assert.equal(result.failed[0].kind,'shiny');assert.match(result.failed[0].error,/checksum/);assert.deepEqual(result.installed,[]);assert.equal(receipts,0);
});

test('named pack rejects aggregate decoded size before reading or writing media',async()=>{
 const kinds=['caught','shiny','evolved','hatched','badge'];const entries=kinds.map(kind=>({name:kind+'.webm',size:16*1024*1024}));let touched=false;
 const file={arrayBuffer:async()=>{touched=true;throw Error('unexpected read')}};const deps={status:async()=>{touched=true},save:async()=>{touched=true},read:async()=>{touched=true}};
 await assert.rejects(installNamedMotionPack(file,entries,kinds,deps),/decoded media budget/);assert.equal(touched,false);
});
