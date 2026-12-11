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

test('popup settings are bounded, preserved by design templates and migrate old projects',async()=>{const {cleanPopupSettings,popupKinds,popupText,cleanCatchEvent}=await import('../public/model.mjs');const d=defaults();delete d.decor.popups;assert.equal(cleanState(d).decor.popups.caught.duration,4800);assert.equal(cleanPopupSettings({caught:{duration:4000}}).caught.duration,4000);const settings=cleanPopupSettings({shiny:{duration:99000,size:-1,particles:100,anchor:'invalid',color:'red',enabled:false}});assert.equal(Object.keys(settings).length,9);assert.deepEqual(settings.shiny,{enabled:false,duration:6000,size:75,particles:20,anchor:'auto',color:'#ffe47b'});d.decor.popups=settings;assert.deepEqual(importDesign(exportDesign(d)).decor.popups,settings);assert.equal(popupText('fainted','Eevee'),'Eevee Fainted!');assert.equal(cleanCatchEvent({id:'11111111-1111-4111-8111-111111111111',name:'Eevee',at:100,kind:'shiny'}).kind,'shiny');for(const k of popupKinds)assert.ok(popupText(k,'Eevee').includes('Eevee'));});
test('preferred placement and size respect protected regions',()=>{const l=defaults().layouts.balanced,a=catchPlacement(l,{anchor:'top-left',size:75}),b=catchPlacement(l,{anchor:'bottom-right',size:125});assert.equal(a.w,420);assert.equal(a.x,l.game.x+28);assert.equal(b.w,700);assert.equal(b.y+b.h,l.game.y+l.game.h-28);});
