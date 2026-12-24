import test from 'node:test';import assert from 'node:assert/strict';import {cleanChatDisplay,defaults,cleanState,exportDesign,importDesign,projectFingerprint,applyChatDisplay} from '../public/model.mjs';import {chatContrast} from '../public/render.mjs';
test('chat presentation is additive schema-1 design state only, bounded and backward-compatible',()=>{
 const old=defaults();delete old.decor.chatDisplay;const restored=cleanState(old);assert.deepEqual(cleanChatDisplay(restored.decor.chatDisplay),{style:'panel',fontSize:24,maxMessages:8});assert.equal(projectFingerprint(restored),projectFingerprint(cleanState(defaults())));assert.equal(Object.hasOwn(restored.decor,'chatDisplay'),false);
 const next=cleanState({...restored,decor:{...restored.decor,chatDisplay:{style:'cards',fontSize:999,maxMessages:-2,chatEnabled:true,privateText:'secret'}}});
 assert.deepEqual(next.decor.chatDisplay,{style:'cards',fontSize:36,maxMessages:2});assert.deepEqual(importDesign(exportDesign(next)).decor.chatDisplay,next.decor.chatDisplay);assert.equal(cleanChatDisplay({style:'javascript:bad'}).style,'panel');applyChatDisplay(next,{});assert.equal(projectFingerprint(next),projectFingerprint(restored));
});
test('per-scene chat theme chooses readable colors independently of creator UI palette',()=>{
 assert.deepEqual(chatContrast('#22312a','#d8d2c3','#79bd89'),{text:'#d8d2c3',accent:'#79bd89'});
 assert.deepEqual(chatContrast('#111111','#151515','#212121'),{text:'#ffffff',accent:'#ffffff'});
 assert.deepEqual(chatContrast('#fefefe','#ffffff','#eeeeee'),{text:'#000000',accent:'#000000'});
});
