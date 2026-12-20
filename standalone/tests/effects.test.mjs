import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaults,cleanState,exportDesign,importDesign,onAir,themes} from '../public/model.mjs';
import {shouldCelebrate,shouldShowCatch,catchPlacement,createPopupQueue} from '../public/effects.mjs';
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
 const now=Date.now(),a={instance:'lite-v1',revision:0,catchEvent:null},b={instance:'new',revision:1,catchEnabled:true,holding:false,catchEvent:{id:'11111111-1111-4111-8111-111111111111',name:'Eevee',at:now}};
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

test('popup settings are bounded, preserved by design templates and migrate old projects',async()=>{const {cleanPopupSettings,popupKinds,popupText,cleanCatchEvent}=await import('../public/model.mjs');const d=defaults();delete d.decor.popups;assert.equal(cleanState(d).decor.popups.caught.duration,4800);const settings=cleanPopupSettings({shiny:{duration:99000,size:-1,particles:100,anchor:'invalid',color:'red',enabled:false}});assert.equal(Object.keys(settings).length,popupKinds.length);assert.deepEqual(settings.shiny,{enabled:false,duration:6000,size:75,particles:20,anchor:'auto',color:'#ffe47b'});d.decor.popups=settings;assert.deepEqual(importDesign(exportDesign(d)).decor.popups,settings);assert.equal(popupText('fainted','Eevee'),'Eevee Fainted!');assert.equal(cleanCatchEvent({id:'11111111-1111-4111-8111-111111111111',name:'Eevee',at:100,kind:'shiny'}).kind,'shiny');for(const k of popupKinds)assert.ok(popupText(k,'Eevee').includes('Eevee'));});
test('preferred placement and size respect protected regions',()=>{const l=defaults().layouts.balanced,a=catchPlacement(l,{anchor:'top-left',size:75}),b=catchPlacement(l,{anchor:'bottom-right',size:125});assert.equal(a.w,420);assert.equal(a.x,l.game.x+28);assert.equal(b.w,700);assert.equal(b.y+b.h,l.game.y+l.game.h-28);});

/* Controlled clock: deterministic playback contract without browser timing jitter. */
function queueHarness(){
 let time=1000000,seq=0,visible=null;const timers=new Map(),played=[],removed=[];
 const schedule=(fn,delay)=>{const id=++seq;timers.set(id,{fn,at:time+delay});return id};
 const unschedule=id=>timers.delete(id);
 const advance=ms=>{const until=time+ms;while(true){const next=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];if(!next||next[1].at>until)break;time=next[1].at;timers.delete(next[0]);next[1].fn()}time=until};
 const remove=()=>{if(visible){removed.push({id:visible,at:time});visible=null}};
 const render=(_container,event)=>{assert.equal(visible,null,'No simultaneous popups');if(event.name==='No safe space')return false;visible=event.id;played.push({id:event.id,at:time});return true};
 const q=createPopupQueue(null,{now:()=>time,schedule,unschedule,render,reposition:()=>true,remove});
 const context={instance:'test',scene:'balanced',enabled:true,holding:false,settings:defaults().decor.popups,layout:defaults().layouts.balanced};
 const event=(i,kind='caught',at=time)=>({id:String(i),name:'Fixture '+i,kind,at});
 q.update(context);return{q,context,event,advance,played,removed,timers,get time(){return time},get visible(){return visible}};
}
test('receiver FIFO plays six distinct events with exact duration and gap, rejects duplicate and overflow',()=>{
 const h=queueHarness(),{q,event,advance,played,removed}=h,start=h.time;
 for(let i=1;i<=6;i++)assert.equal(q.push(event(i)),true);
 assert.equal(q.push(event(1)),false);assert.equal(q.push(event(6)),false);assert.equal(q.push(event(7)),false);
 assert.deepEqual(played,[{id:'1',at:start}]);advance(4879);assert.equal(played.length,1);advance(1);assert.equal(played[1].at,start+4880);
 advance(4*4880);assert.deepEqual(played.map(x=>x.id),['1','2','3','4','5','6']);assert.equal(q.active,true);advance(4880);
 assert.equal(q.active,false);assert.equal(h.visible,null);assert.equal(removed.length,6);assert.equal(h.timers.size,0);
 assert.equal(q.push(event(1)),true,'Explicit later retry is permitted');q.cancel();
});
test('receiver queue cancels on scene, instance, holding and disable; late callbacks cannot remove new event',()=>{
 for(const update of [{scene:'gameplay'},{instance:'other'},{holding:true},{enabled:false}]){
  const h=queueHarness();h.q.push(h.event(1));h.q.push(h.event(2));const old=[...h.timers.values()][0].fn;h.q.update({...h.context,...update});assert.equal(h.q.active,false);assert.equal(h.visible,null);assert.equal(h.timers.size,0);
  h.q.update(h.context);h.q.push(h.event(3));old();assert.equal(h.visible,'3');h.advance(4880);assert.deepEqual(h.played.map(x=>x.id),['1','3']);assert.equal(h.q.active,false);
 }
});
test('receiver queue uses per-kind duration, skips stale/future/disabled and unrenderable events',()=>{
 const h=queueHarness();assert.equal(h.q.push(h.event(1,'caught',h.time-120001)),false);assert.equal(h.q.push(h.event(2,'caught',h.time+5001)),false);
 h.q.update({...h.context,settings:{...h.context.settings,shiny:{enabled:false}}});assert.equal(h.q.push(h.event(3,'shiny')),false);
 assert.equal(h.q.push({...h.event(4),name:'No safe space'}),false);assert.equal(h.q.active,false);
 h.q.push(h.event(5,'level-up'));h.q.push(h.event(6,'caught',h.time-119999));h.q.push(h.event(7,'caught'));
 h.advance(2380);assert.deepEqual(h.played.map(x=>x.id),['5','7']);h.advance(4880);assert.equal(h.q.active,false);
});

test('a Program queue never reports an immediately unpaintable alert as accepted',()=>{
 const q=createPopupQueue(null,{now:()=>1000,render:()=>false,remove:()=>{}});
 q.update({scene:'gameplay',instance:'one',enabled:true,holding:false,settings:{},layout:{}});
 assert.equal(q.push({id:'not-visible',name:'Cannot place',at:1000,kind:'caught'}),false);
 assert.equal(q.active,false);
});
