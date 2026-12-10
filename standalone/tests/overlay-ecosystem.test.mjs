import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaults,cleanState,exportDesign,importDesign,themes} from '../public/model.mjs';
import {renderStage} from '../public/render.mjs';
const keys=['terminal','cartridge','expedition','distortion','league','sakura'];
test('six native themes survive schema-1 design import/export',()=>{
 for(const k of keys){const d=defaults();d.theme={...themes[k],style:k};d.decor.pattern='starfield';d.creator='private';assert.equal(cleanState(d).theme.style,k);assert.deepEqual(importDesign(exportDesign(d)).theme,d.theme);assert.equal(importDesign(exportDesign(d)).decor.pattern,'starfield');assert.ok(!('creator' in exportDesign(d))); }
 const d=defaults();d.theme.style='unknown';d.decor.pattern='unknown';assert.equal(cleanState(d).theme.style,'midnight');assert.equal(cleanState(d).decor.pattern,'grid');
});
test('starfield uses stable bounded SVG geometry, capture mask, no broadcast handles',()=>{
 const d=defaults();d.theme={...themes.terminal,style:'terminal'};d.decor.pattern='starfield';const a={style:{},dataset:{}},b={style:{},dataset:{}};
 renderStage(a,cleanState(d),false);renderStage(b,cleanState(d),false);
 assert.equal(a.dataset.theme,'terminal');assert.equal(a.innerHTML,b.innerHTML);
 const pattern=a.innerHTML.match(/<g data-pattern="starfield"[^>]*>(.*?)<\/g>/s);
 assert.ok(pattern);const stars=[...pattern[1].matchAll(/<circle cx="(\d+)" cy="(\d+)" r="([\d.]+)" opacity="([\d.]+)"\/>/g)];
 assert.equal(stars.length,120);for(const [,x,y,r,o] of stars){assert.ok(+x>=0&&+x<1920&&+y>=0&&+y<1080&&+r>=1&&+r<=3&&+o>=.08&&+o<=.34)}
 assert.ok(a.innerHTML.includes('mask="url(#cut)"'));assert.ok(a.innerHTML.includes('fill="black"'));assert.ok(!a.innerHTML.includes('data-drag'));
});

import {decorComponents,decorComponentValue,setDecorComponent} from '../public/model.mjs';
test('decorative overrides preserve legacy defaults and canonical ordering',()=>{
 const s=defaults(),legacy=JSON.stringify(s.decor);
 assert.equal(decorComponentValue(s.decor,'frame'),'auto');
 assert.equal(decorComponentValue(s.decor,'corners'),'none');
 assert.equal(decorComponentValue(s.decor,'panel'),'auto');
 assert.equal(setDecorComponent(s.decor,'frame','double'),true);
 assert.equal(setDecorComponent(s.decor,'frame','auto'),true);
 assert.equal(JSON.stringify(s.decor),legacy);
 const a=defaults(),b=defaults();
 for(const [k,v] of [['frame','double'],['corners','gear'],['panel','bevel']])setDecorComponent(a.decor,k,v);
 for(const [k,v] of [['panel','bevel'],['corners','gear'],['frame','double']])setDecorComponent(b.decor,k,v);
 assert.equal(JSON.stringify(a.decor),JSON.stringify(b.decor));
 assert.equal(setDecorComponent(a.decor,'__proto__','bad'),false);
 assert.equal(setDecorComponent(a.decor,'frame','<script>'),false);
 const bad=cleanState({...s,decor:{...s.decor,frame:'<script>',corners:'constructor',panel:'__proto__'}});
 assert.equal(JSON.stringify(bad.decor),legacy);
});
test('all 1000 decorative combinations round trip and render bounded broadcast markup',()=>{
 const patterns=['grid','diagonal','rings','solid','starfield','hex','dots','waves'];
 let count=0;
 for(const frame of decorComponents.frame)for(const corners of decorComponents.corners)for(const panel of decorComponents.panel)for(const pattern of patterns){
  const s=defaults();setDecorComponent(s.decor,'panel',panel);setDecorComponent(s.decor,'corners',corners);setDecorComponent(s.decor,'frame',frame);s.decor.pattern=pattern;
  const c=cleanState(s),t=importDesign(exportDesign(s));assert.deepEqual(c,s);assert.deepEqual(c.decor,t.decor);
  const a={style:{},dataset:{}};renderStage(a,c,false);
  assert.equal(a.dataset.frame,frame);assert.equal(a.dataset.corners,corners);assert.equal(a.dataset.panel,panel);
  assert.ok(a.innerHTML.includes('mask="url(#cut)"'));assert.ok(!a.innerHTML.includes('data-drag'));
  assert.equal((a.innerHTML.match(/class="kd-capture-ornaments"/g)||[]).length,corners==='none'?0:3);
  assert.ok(!/NaN|Infinity/.test(a.innerHTML));count++;
 }
 assert.equal(count,1000);
});
test('ornaments scale inside minimum capture geometry and honor visible scene windows',()=>{
 const s=defaults();s.layouts.balanced.camera={x:0,y:0,w:80,h:42,visible:true};setDecorComponent(s.decor,'corners','gear');
 const a={style:{},dataset:{}};renderStage(a,cleanState(s));
 assert.ok(a.innerHTML.includes('viewBox="0 0 80 42"'));
 const inside=a.innerHTML.match(/viewBox="0 0 80 42"[^>]*>(.*?)<\/svg><\/div>/s);
 assert.ok(inside);
 for(const [,x,y,w,h] of inside[1].matchAll(/<svg x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)"/g)){assert.ok(+x>=0&&+y>=0&&+x+ +w<=80&&+y+ +h<=42)}
 renderStage(a,cleanState(s),false,'','chatting');assert.equal((a.innerHTML.match(/class="kd-capture-ornaments"/g)||[]).length,2);
});

import {setPanelArt,validPanelArt} from '../public/model.mjs';
test('panel skin is bounded, local-only, canonical and survives design templates',()=>{
 const d=defaults(),old=JSON.stringify(d.decor),art='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAM0lEQVR4nO3OQQEAMAjEsGMeZ2ia8Ddk8EkNNPVu/yx2NucAAAAAAAAAAAAAAAAAAABJMgChAspxR4k7AAAAAElFTkSuQmCC';
 assert.equal(validPanelArt(art),true);
 assert.equal(setPanelArt(d.decor,art),true);setDecorComponent(d.decor,'frame','double');
 assert.deepEqual(cleanState(d),d);assert.equal(importDesign(exportDesign(d)).decor.panelArt,art);
 const el={style:{},dataset:{}};renderStage(el,cleanState(d));
 assert.equal(el.dataset.panelArt,'true');assert.ok(el.style.cssText.includes('--kd-panel-art:url("'+art+'")'));
 for(const value of ['data:image/svg+xml;base64,AAAA','https://example.com/image.png','data:image/png;base64,'+'A'.repeat(180000),'data:image/png;base64,A" onload="x']){
  assert.equal(setPanelArt(d.decor,value),false);assert.ok(!('panelArt' in cleanState({...d,decor:{...d.decor,panelArt:value}}).decor));
 }
 setDecorComponent(d.decor,'frame','auto');assert.equal(setPanelArt(d.decor,''),true);
 assert.equal(JSON.stringify(d.decor),old);renderStage(el,cleanState(d));
 assert.equal(el.dataset.panelArt,'false');assert.ok(!el.style.cssText.includes('kd-panel-art'));
});
