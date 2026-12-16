import {test} from 'node:test';
import assert from 'node:assert/strict';
import {importAssetPack,cleanComponents,componentMarkup,MAX_COMPONENTS,bundledAssets,libraryAssets,mergePersonalAssets} from '../public/components.mjs';
import {defaults,cleanState,exportDesign,importDesign,onAir} from '../public/model.mjs';
const asset={id:'test-graphic',name:'Synthetic graphic',paths:['M2 2 L22 22 Z'],license:'Synthetic test fixture',source:'Internal test'};
const pack={format:'kappadex-vector-pack',version:1,assets:[asset]};
test('vector pack rejects duplicate IDs and non-path markup',()=>{
 assert.deepEqual(importAssetPack(pack),[asset]);
 assert.throws(()=>importAssetPack({...pack,assets:[asset,asset]}));
 for(const path of ['M0 0" onload="alert(1)','M0 0<script>','M0 0&foo;'])assert.throws(()=>importAssetPack({...pack,assets:[{...asset,paths:[path]}]}));
 assert.throws(()=>importAssetPack({...pack,assets:[{...asset,license:''}]}));
});
test('placed assets persist in old schema, design templates and broadcast state',()=>{
 const old=defaults();delete old.decor.components;assert.deepEqual(cleanState(old).decor.components,[]);
 const s=defaults();s.decor.components=[{asset,x:100,y:50,size:48,color:'#aabbcc',opacity:80}];
 assert.deepEqual(importDesign(exportDesign(s)).decor.components,s.decor.components);
 assert.deepEqual(onAir(cleanState(s)).decor.components,s.decor.components);
 const html=componentMarkup(s.decor.components,'#000000');assert.match(html,/x="100" y="50"/);assert.match(html,/stroke="#aabbcc"/);assert.ok(!html.includes(asset.source));
});
test('clamps component dimensions and drops untrusted assets',()=>{
 const c=cleanComponents(Array(20).fill({asset,x:99999,y:-40,size:1000,color:'red',opacity:200}));
 assert.equal(c.length,MAX_COMPONENTS);assert.equal(c[0].size,320);assert.equal(c[0].x,1600);assert.equal(c[0].y,0);assert.equal(c[0].color,'accent');assert.equal(c[0].opacity,100);
 assert.deepEqual(cleanComponents([{asset:{...asset,paths:['M0 0"']}}]),[]);
});

test('bundled graphics are licensed, unique, usable and separate from personal quota',()=>{
 const builtin=bundledAssets();assert.equal(builtin.length,41);assert.equal(new Set(builtin.map(a=>a.id)).size,41);assert.equal(builtin.filter(a=>a.id.startsWith("tabler-")).length,30);assert.equal(builtin.filter(a=>a.id.startsWith("kenney-")).length,11);
 for(const a of builtin){if(a.id.startsWith("tabler-")){assert.match(a.license,/Paweł Kuna/);assert.match(a.source,/39628b9e7bed71aa7a75afb565faeadc6ce9c272/)}else{assert.match(a.license,/CC0-1.0/);assert.match(a.source,/kenney.nl\/assets\/ui-pack/);assert.match(a.source,/ZIP SHA256 [a-f0-9]{64}/)}assert.ok(componentMarkup([{asset:a}],'#ffffff').includes('<path'))}
 assert.deepEqual(libraryAssets([]),builtin);assert.deepEqual(mergePersonalAssets([],builtin),[]);
 assert.equal(libraryAssets([asset]).length,42);assert.deepEqual(mergePersonalAssets([],[asset]),[asset]);
 const collision={...builtin[0],name:'Personal variation'};
 assert.equal(libraryAssets([collision]).find(a=>a.id===collision.id).name,collision.name);
 assert.throws(()=>mergePersonalAssets([],[collision]),/Conflicting asset ID/);
 const full=Array.from({length:64},(_,i)=>({...asset,id:'personal-'+i}));
 assert.equal(libraryAssets(mergePersonalAssets([],full)).length,105);
 assert.throws(()=>mergePersonalAssets(full,[asset]),/Personal library limit/);
 assert.deepEqual(libraryAssets([]),builtin);
});
