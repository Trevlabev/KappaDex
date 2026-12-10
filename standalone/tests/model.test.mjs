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

test('curated starter default is non-overlapping and preserves saved design',()=>{const d=defaults();assert.equal(d.theme.style,'rejuvenation');assert.equal(d.game,'Pokémon Rejuvenation');assert.equal(d.creator,'Your channel');assert.deepEqual(d.layouts.balanced.game,{x:24,y:96,w:1280,h:720,visible:true});assert.equal(d.layouts.balanced.camera.w/d.layouts.balanced.camera.h,16/9);const prior=defaults();prior.theme={accent:'#b894ff',background:'#14111d',surface:'#231e30',foreground:'#f4effb',style:'midnight'};prior.layouts.balanced.game={x:32,y:120,w:1184,h:666,visible:true};assert.deepEqual(cleanState(prior),prior)});
