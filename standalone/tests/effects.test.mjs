import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaults,cleanState,exportDesign,importDesign,onAir,themes} from '../public/model.mjs';
import {shouldCelebrate} from '../public/effects.mjs';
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
