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
