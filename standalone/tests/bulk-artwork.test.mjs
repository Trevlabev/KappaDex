import test from 'node:test';
import assert from 'node:assert/strict';
import {bulkArtworkSubject,resolveBulkArtwork,fillArtworkDraft} from '../public/bulk-artwork.mjs';
import {privateBaseVariant} from '../public/private-sprite-preview.mjs';
import {programPresentation} from '../public/program-live-state.mjs';
const image='data:image/png;base64,YQ==';
const a={instanceId:'a',name:'Pikachu',nickname:'Sparky',image:'',formLabel:'',shiny:true};
const b={...a,instanceId:'b',nickname:'Zap'};
test('species, not nickname, supplies base preview and bulk matcher; no guess on unresolved forms or eggs',()=>{
 assert.equal(privateBaseVariant(a)?.palette,'Shiny');
 assert.equal(bulkArtworkSubject(a).name,'Pikachu');
 assert.equal(bulkArtworkSubject({...a,name:'Egg'}),null);
 assert.equal(bulkArtworkSubject(a,{id:'a',unresolvedIdentity:true}),null);
 assert.equal(privateBaseVariant({...a,formLabel:'Source form 2'}),null);
 assert.equal(privateBaseVariant({...a,formLabel:'Unverified costume'}),null);
});
test('one transaction covers party and PC, shares lookups, preserves manual art, and skips changed identities',async()=>{
 let calls=0;
 const draft={party:[a,{}, {...a,instanceId:'manual',image}],pc:[b,{...a,instanceId:'c',name:'Eevee'}]};
 const found=await resolveBulkArtwork(draft,{resolve:async s=>{calls++;return s.name==='Pikachu'?{image,artSource:'Fixture',artFrames:1}:null}});
 assert.equal(calls,2);
 const changed={...draft,pc:[{...b,shiny:false},draft.pc[1]]};
 const result=fillArtworkDraft(changed,found);
 assert.equal(result.count,1);
 assert.equal(result.draft.party[0].image,image);
 assert.equal(result.draft.pc[0].image,'');
 assert.equal(result.draft.party[2],draft.party[2]);
 assert.equal(a.image,'');
 assert.equal(fillArtworkDraft(draft,found).count,2);
 assert.equal(fillArtworkDraft(result.draft,found).count,0);
});
test('attached Program selects the same presentation on both editions; existing standalone Lite defaults are retained',()=>{
 for(const desktop of [true,false])assert.deepEqual(programPresentation(new URLSearchParams(),{desktop,hasLocalMedia:true}),{fillEmpty:true,view:'monitor'});
 assert.deepEqual(programPresentation(new URLSearchParams('view=clean&transparent=1'),{desktop:false,hasLocalMedia:true}),{fillEmpty:false,view:'clean'});
 assert.deepEqual(programPresentation(new URLSearchParams(),{desktop:true,hasLocalMedia:false}),{fillEmpty:false,view:'clean'});
 assert.deepEqual(programPresentation(new URLSearchParams(),{desktop:false,hasLocalMedia:false}),{fillEmpty:true,view:'monitor'});
});
test('bulk assignment requests native animated party art for both roster locations',async()=>{
 const seen=[];await resolveBulkArtwork({party:[a],pc:[b]},{resolve:async subject=>{seen.push(subject);return {image,artFrames:1}}});
 assert.equal(seen.length,1);assert.equal(seen[0].presentation,'party');
});
