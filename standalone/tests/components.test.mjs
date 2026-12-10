import {test} from 'node:test';
import assert from 'node:assert/strict';
import {importAssetPack,cleanComponents,componentMarkup,MAX_COMPONENTS} from '../public/components.mjs';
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
