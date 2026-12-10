import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaults,cleanState,exportDesign,importDesign,onAir,themes} from '../public/model.mjs';
import {shouldCelebrate,shouldShowCatch,catchPlacement} from '../public/effects.mjs';
test('new theme presets and opt-in effects survive schema 1 and template roundtrip',()=>{
 const old=defaults();delete old.decor.celebrate;assert.equal(cleanState(old).decor.celebrate,false);
 for(const style of ['terminal','cartridge','expedition','distortion','league','sakura']){
  const s=defaults();s.theme={...themes[style],style};s.decor.celebrate=true;
  const d=importDesign(exportDesign(s));assert.equal(d.theme.style,style);assert.equal(d.decor.celebrate,true);assert.equal(onAir(cleanState(s)).decor.celebrate,true);
 }
 assert.equal(cleanState({...old,decor:{celebrate:'yes'}}).decor.celebrate,false);
});
test('celebration fires only on consecutive published increases while already enabled',()=>{
 const a={instance:'server',revision:4,shiny:1,enabled:true},b={...a,revision:5,shiny:2};
 assert.equal(shouldCelebrate(a,b),true);
 for(const p of [null,{...a,enabled:false},{...a,instance:'old'},{...a,revision:2}])assert.equal(shouldCelebrate(p,b),false);
 for(const n of [{...b,enabled:false},{...b,shiny:1},{...b,shiny:0},{...b,revision:4}])assert.equal(shouldCelebrate(a,n),false);
});

test('named catch accepts explicit first Lite migration publication, not snapshots, stale events or gaps',()=>{
 const now=Date.now(),a={instance:'lite-v1',revision:0,catchEvent:null},b={instance:'new',revision:1,catchEnabled:true,holding:false,catchEvent:{id:'one',name:'Eevee',at:now}};
 assert.equal(shouldShowCatch(a,b,now),true);assert.equal(shouldShowCatch(null,b,now),false);assert.equal(shouldShowCatch({...a,instance:'old'},b,now),false);
 assert.equal(shouldShowCatch(a,{...b,revision:2},now),false);assert.equal(shouldShowCatch(a,{...b,holding:true},now),false);
 assert.equal(shouldShowCatch(a,{...b,catchEvent:{...b.catchEvent,at:now-120001}},now),false);
 assert.equal(shouldShowCatch({...b,revision:1},{...b,revision:2},now),false);
});
test('catch placement protects camera, chat, party and remains within stage',()=>{
 const intersects=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
 const s=defaults();for(const scene of ['balanced','gameplay','reaction','chatting']){
 const l=s.layouts[scene],p=catchPlacement(l);assert.ok(p,scene);assert.ok(p.x>=0&&p.y>=0&&p.x+p.w<=1920&&p.y+p.h<=1080);for(const k of ['camera','chat','party'])if(l[k].visible)assert.equal(intersects(p,l[k]),false,scene+' '+k);
 }
 assert.equal(catchPlacement({camera:{x:0,y:0,w:1920,h:1080,visible:true}}),null);
});
