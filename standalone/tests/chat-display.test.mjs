import test from 'node:test';import assert from 'node:assert/strict';import {cleanChatDisplay,CHAT_DISPLAY_DEFAULTS,chatDisplayPreset,defaults,cleanState,exportDesign,importDesign,projectFingerprint,applyChatDisplay} from '../public/model.mjs';import {chatContrast} from '../public/render.mjs';
test('chat presentation is additive schema-1 design state only, bounded and backward-compatible',()=>{
 const old=defaults();delete old.decor.chatDisplay;const restored=cleanState(old);assert.deepEqual(cleanChatDisplay(restored.decor.chatDisplay),CHAT_DISPLAY_DEFAULTS);assert.equal(projectFingerprint(restored),projectFingerprint(cleanState(defaults())));assert.equal(Object.hasOwn(restored.decor,'chatDisplay'),false);
 const next=cleanState({...restored,decor:{...restored.decor,chatDisplay:{style:'cards',fontSize:999,maxMessages:-2,chatEnabled:true,privateText:'secret'}}});
 assert.deepEqual(next.decor.chatDisplay,{style:'cards',fontSize:44,maxMessages:2});assert.deepEqual(importDesign(exportDesign(next)).decor.chatDisplay,next.decor.chatDisplay);assert.equal(cleanChatDisplay({style:'javascript:bad'}).style,'panel');applyChatDisplay(next,{});assert.equal(projectFingerprint(next),projectFingerprint(restored));
});
test('per-scene chat theme chooses readable colors independently of creator UI palette',()=>{
 assert.deepEqual(chatContrast('#22312a','#d8d2c3','#79bd89'),{text:'#d8d2c3',accent:'#79bd89'});
 assert.deepEqual(chatContrast('#111111','#151515','#212121'),{text:'#ffffff',accent:'#ffffff'});
 assert.deepEqual(chatContrast('#fefefe','#ffffff','#eeeeee'),{text:'#000000',accent:'#000000'});
});

test('professional chat settings and presets persist as additive bounded design fields',()=>{const state=defaults(),prev=projectFingerprint(state);const preset=chatDisplayPreset('lowerThird');assert.equal(preset.flow,'horizontal');assert.equal(preset.lifetime,30);applyChatDisplay(state,{...preset,opacity:-20,radius:999,showEmotes:true,privateMessage:'do not store'});assert.equal(state.decor.chatDisplay.opacity,0);assert.equal(state.decor.chatDisplay.radius,28);assert.equal(state.decor.chatDisplay.showEmotes,true);assert.equal(Object.hasOwn(state.decor.chatDisplay,'privateMessage'),false);assert.deepEqual(cleanState(state).decor.chatDisplay,importDesign(exportDesign(state)).decor.chatDisplay);applyChatDisplay(state,{});assert.equal(projectFingerprint(state),prev);});
