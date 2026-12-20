import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaults,cleanState,preset,clampRect,onAir,exactQuery,scenes,parts} from '../public/model.mjs';
test('schema 1 migration and default round trip',()=>{const d=defaults();assert.deepEqual(cleanState(d),d);delete d.party[0].artSource;assert.equal(cleanState(d).party[0].artSource,'')});
test('bounds',()=>{for(const s of scenes)for(const p of parts){const r=preset(s)[p];assert.ok(r.x>=0&&r.y>=0&&r.x+r.w<=1920&&r.y+r.h<=1080)}assert.equal(clampRect({x:9999,w:500},preset('balanced').game).x,1420)});
test('unsafe image and invalid state rejected',()=>{const d=defaults();d.party[0].image='javascript:alert(1)';assert.equal(cleanState(d).party[0].image,'');assert.throws(()=>cleanState({schema:2}))});
test('journal not in broadcast payload',()=>{const d=defaults();d.journal=[{text:'private',at:''}];assert.ok(!('journal' in onAir(d)))});
test('spoiler safe exact query',()=>{const i={species:[{id:'umbreon',name:'Umbreon'},{id:'eevee',name:'Eevee'}]};assert.equal(exactQuery(i,'umb',true,()=>[]).length,0);assert.equal(exactQuery(i,'UMBREON',true,()=>[]).length,1);assert.equal(exactQuery(i,'',true,()=>[]).length,0)});

import {safeVariants,updatePartyField,adjustLevel} from '../public/model.mjs';
test('blind search returns only preferred normal base art unless explicitly revealed',()=>{const r=[{id:'a',variants:[{preferred:true},{preferred:false}]}];assert.equal(safeVariants(r,true)[0].variants.length,1);assert.equal(safeVariants(r,true,true)[0].variants.length,2);assert.equal(safeVariants([{variants:[{preferred:false}]}],true).length,0);assert.equal(r[0].variants.length,2)});
test('species edits clear stale artwork and level controls clamp',()=>{const p={name:'Umbreon',image:'image',artSource:'pack',nickname:'Moon'};assert.equal(updatePartyField(p,'name','Espeon').image,'');assert.equal(updatePartyField(p,'name','umbreon').image,'image');assert.equal(updatePartyField(p,'nickname','Star').image,'image');assert.equal(adjustLevel('100',1),'100');assert.equal(adjustLevel('',1),'1');assert.equal(adjustLevel('1',-1),'1')});

test('curated starter default is non-overlapping and preserves saved design',()=>{const d=defaults();assert.equal(d.theme.style,'emerald-signal');assert.equal(d.game,'Pokémon Rejuvenation');assert.equal(d.creator,'Your channel');assert.deepEqual(d.layouts.balanced.game,{x:24,y:80,w:1280,h:720,visible:true});assert.equal(d.layouts.balanced.camera.w/d.layouts.balanced.camera.h,16/9);const prior=defaults();prior.theme={accent:'#b894ff',background:'#14111d',surface:'#231e30',foreground:'#f4effb',style:'midnight'};prior.layouts.balanced.game={x:32,y:120,w:1184,h:666,visible:true};assert.deepEqual(cleanState(prior),prior)});

test('holding scenes migrate old schema-1 layouts without altering existing geometry',()=>{const original=defaults();delete original.layouts.starting;delete original.layouts.intermission;delete original.layouts.ending;delete original.layers.starting;delete original.layers.intermission;delete original.layers.ending;original.layouts.balanced.camera.x=1100;const migrated=cleanState(original);assert.equal(migrated.layouts.balanced.camera.x,1100);for(const name of ['starting','intermission','ending'])for(const key of ['game','camera','chat','party'])assert.equal(migrated.layouts[name][key].visible,false);});

test('explicit shiny selection does not reveal alternate forms in blind mode',()=>{const r=[{id:'a',variants:[{preferred:true},{preferredShiny:true},{palette:'Shiny'}]}];assert.equal(safeVariants(r,true,false,'Shiny')[0].variants[0].preferredShiny,true);assert.equal(safeVariants(r,true,false,'Normal')[0].variants[0].preferred,true);const d=defaults();d.party[0].shiny=true;d.party[0].image='data:image/gif;base64,R0lGODlh';assert.equal(cleanState(d).party[0].shiny,true);assert.equal(cleanState(d).party[0].image,d.party[0].image);assert.equal(updatePartyField(d.party[0],'name','Eevee').shiny,false)});
test('browser and legacy catalog index implementations agree',async()=>{const {readFile}=await import('node:fs/promises');const source=await readFile(new URL('../../sprite-library.js',import.meta.url),'utf8');const derived=await readFile(new URL('../public/sprite-index.mjs',import.meta.url),'utf8');assert.ok(derived.includes(source.slice(source.indexOf('function buildIndex('),source.indexOf('function mount(){'))))});

test('pinned online sprite catalog has base coverage and palette-specific preferred variants',async()=>{const {publicIndex,coverage,publicUrls,mergeIndexes}=await import('../public/default-sprites.mjs');assert.equal(publicIndex.species.length,1025);assert.equal(coverage.records,1351);assert.equal(coverage.baseNormal,1025);assert.equal(coverage.baseShiny,1025);const eevee=publicIndex.species.find(s=>s.id==='eevee');assert.ok(eevee.variants.some(v=>v.preferred));assert.ok(eevee.variants.some(v=>v.preferredShiny));assert.match(publicUrls(eevee.variants.find(v=>v.preferredShiny).path)[0],/shiny\/133\.(gif|png)$/);assert.equal(publicUrls('public:unknown:Normal').length,0);assert.equal(mergeIndexes(null),publicIndex);});

test('party vitals migrate, clamp, reset on species change and preserve custom ball labels',async()=>{const {emptySlot,ballName,hpTone}=await import('../public/model.mjs');const d=defaults();delete d.party[0].hp;delete d.party[0].ball;delete d.party[0].ballLabel;d.party[0].status='Fainted';const p=cleanState(d).party[0];assert.equal(p.hp,0);assert.equal(p.ball,'Not set');let n=updatePartyField(p,'hp','125');assert.equal(n.hp,100);assert.equal(n.status,'Healthy');n=updatePartyField(n,'status','Poisoned');assert.equal(n.hp,100);n=updatePartyField(n,'hp','-10');assert.equal(n.hp,0);assert.equal(n.status,'Fainted');n=updatePartyField(n,'status','Healthy');assert.equal(n.hp,1);n=updatePartyField(n,'ball','Custom');n=updatePartyField(n,'ballLabel','Aevian Ball');assert.equal(ballName(n),'Aevian Ball');assert.equal(hpTone(25),'low');assert.equal(hpTone(50),'medium');assert.equal(updatePartyField(n,'name','Eevee').hp,null);assert.equal(updatePartyField(n,'name','Eevee').ball,emptySlot().ball);assert.equal(cleanState(defaults()).decor.catchAlerts,true)});
test('catch popup is explicit, consecutive, recent and not replayed on initial snapshot or holding scene',async()=>{const {cleanCatchEvent}=await import('../public/model.mjs');const {shouldShowCatch}=await import('../public/effects.mjs');const now=1000000,e={id:'11111111-1111-4111-8111-111111111111',name:'Synthetic',at:now};assert.deepEqual(cleanCatchEvent(e),e);assert.equal(cleanCatchEvent({...e,id:'bad'}),null);const p={instance:'a',revision:2,catchEvent:null},n={instance:'a',revision:3,catchEnabled:true,holding:false,catchEvent:e};assert.equal(shouldShowCatch(p,n,now),true);assert.equal(shouldShowCatch(null,n,now),false);assert.equal(shouldShowCatch({...p,catchEvent:e},n,now),false);assert.equal(shouldShowCatch(p,{...n,holding:true},now),false);assert.equal(shouldShowCatch(p,{...n,catchEnabled:false},now),false);assert.equal(shouldShowCatch(p,{...n,revision:5},now),false);assert.equal(shouldShowCatch(p,n,now+120001),false)});

test('projected party migrates, exports and renders nickname, status and unknown HP',async()=>{
 const {cleanPartyDisplay,exportDesign,importDesign}=await import('../public/model.mjs');
 const {partyMarkup}=await import('../public/render.mjs');
 const d=defaults('rejuvenation');delete d.decor.partyDisplay;const m=cleanState(d);
 assert.deepEqual(m.decor.partyDisplay,cleanPartyDisplay());assert.equal(cleanPartyDisplay({scale:999,glow:-10}).scale,150);assert.equal(cleanPartyDisplay({glow:-10}).glow,0);
 assert.equal(importDesign(exportDesign(m)).decor.partyDisplay.style,'projected');
 m.party[1]={...m.party[1],name:'Synthetic',nickname:'Orbit',hp:50,status:'Poisoned',ball:'Custom',ballLabel:'Test Ball'};
 m.party[3]={...m.party[3],name:'Unknown HP'};
 const html=partyMarkup(m,m.layouts.balanced.party);
 assert.match(html,/data-count="2"/);assert.match(html,/data-party-slot="1"/);assert.doesNotMatch(html,/data-party-slot="0"/);
 assert.match(html,/>Orbit<\/strong>/);assert.doesNotMatch(html,/>Synthetic<\/strong>/);
 assert.match(html,/aria-label="Test Ball"/);assert.match(html,/aria-label="Poisoned">PSN/);assert.match(html,/aria-valuenow="50"/);
 assert.match(html,/data-unknown="true"/);assert.doesNotMatch(html,/>HP 50%<\/span>/);
 m.decor.partyDisplay.percent=true;assert.match(partyMarkup(m,m.layouts.balanced.party),/>HP 50%<\/span>/);
 m.decor.partyDisplay.style='classic';assert.match(partyMarkup(m,m.layouts.balanced.party),/class="mon /);
 m.decor.partyDisplay=cleanPartyDisplay({empty:true});assert.match(partyMarkup(m,m.layouts.balanced.party),/data-count="6"/);
});

test('Emerald Signal default roundtrips and uses actual projected sprite renderer',async()=>{
 const {partyMarkup,renderStage}=await import('../public/render.mjs');
 const {themes,exportDesign,importDesign,layoutOverlaps}=await import('../public/model.mjs');
 const s=defaults();const original=JSON.stringify(s.layouts);
 assert.equal(s.theme.style,'emerald-signal');
 s.theme={...themes['emerald-signal'],style:'emerald-signal'};
 s.party[0]={...s.party[0],name:'Sample partner',level:'12',hp:84};
 s.decor.partyDisplay.level=true;
 const d=importDesign(exportDesign(s));assert.equal(d.theme.style,'emerald-signal');assert.deepEqual(d.theme,s.theme);assert.equal(JSON.stringify(s.layouts),original);
 const stage={dataset:{},style:{},innerHTML:''};renderStage(stage,s,false);
 assert.equal(stage.dataset.theme,'emerald-signal');assert.match(stage.innerHTML,/signal-stats/);assert.match(stage.innerHTML,/projected-hud/);assert.match(stage.innerHTML,/data-count="1"/);assert.match(stage.innerHTML,/aria-valuenow="84"/);assert.doesNotMatch(stage.innerHTML,/class="placeholder"/);renderStage(stage,s,false,'',s.scene,false,true);assert.equal((stage.innerHTML.match(/signal-empty/g)||[]).length,3);renderStage(stage,s,false);assert.doesNotMatch(stage.innerHTML,/signal-empty/);
 const party=partyMarkup(s,s.layouts.balanced.party);assert.match(party,/--party-cell:400px/);assert.match(party,/--sprite-rise:51px/);for(const sc of scenes)assert.deepEqual(layoutOverlaps(s.layouts[sc]),[],sc);const old=defaults('rejuvenation');assert.deepEqual(cleanState(old),old);const saved=defaults('rejuvenation');delete saved.theme.style;assert.equal(cleanState(saved).theme.style,'rejuvenation');s.layouts.balanced.header.visible=false;renderStage(stage,s,false);assert.match(stage.innerHTML,/signal-signature/);s.layouts.balanced.header.visible=true;
 s.theme={...themes.rejuvenation,style:'rejuvenation'};renderStage(stage,s,false);assert.equal(stage.dataset.theme,'standard');assert.doesNotMatch(stage.innerHTML,/signal-stats/);
});

test('classic party exposes stable artwork attachment slots and escapes artwork attributes',async()=>{
 const {partyMarkup}=await import('../public/render.mjs');
 const s=defaults();s.decor.partyDisplay.style='classic';s.party[0].instanceId='fixture';s.party[0].name='Fixture';
 let html=partyMarkup(s,s.layouts.balanced.party);
 assert.match(html,/data-party-slot="0" data-pokemon-id="fixture"/);
 assert.equal((html.match(/data-party-slot=/g)||[]).length,6);
 assert.match(html,/class="empty-mark"/);
 s.party[0].image='test"quote';html=partyMarkup(s,s.layouts.balanced.party);
 assert.match(html,/src="test&quot;quote"/);
});

test('classic party respects bounded existing artwork scale without changing roster',async()=>{
 const {partyMarkup}=await import('../public/render.mjs');
 const s=defaults();s.decor.partyDisplay.style='classic';const before=JSON.stringify(s.party);
 for(const [scale,width] of [[50,24],[100,40],[150,60],[999,60]]){
  s.decor.partyDisplay.scale=scale;const html=partyMarkup(s,s.layouts.balanced.party);
  assert.ok(html.includes(`--classic-art-width:${width}%`));
  assert.equal((html.match(/data-party-slot=/g)||[]).length,6);
 }
 assert.equal(JSON.stringify(s.party),before);
});
