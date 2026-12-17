const test=require('node:test'),assert=require('node:assert/strict');
const {chooseDisplayAudio}=require('../display-audio.cjs');
test('a Windows game window can use separately consented system playback, without widening its video',async()=>{
 for(const id of ['window:18:0','screen:1:0']){
  const source={id};
  for(const [response,expected] of [[0,{allowed:true}],[1,{allowed:true,audio:'loopback'}],[2,{allowed:false}],[99,{allowed:false}]]){
   assert.deepEqual(await chooseDisplayAudio({platform:'win32',audioRequested:true,source,ask:async prompt=>{
    assert.equal(prompt.defaultId,0);assert.equal(prompt.cancelId,2);assert.match(prompt.detail,/all computer sounds/);return {response};
   }}),expected);
  }
 }
});
test('no audio request or non-Windows platform cannot grant loopback',async()=>{
 const ask=async()=>{throw Error('No audio action should be offered');},source={id:'window:18:0'};
 assert.deepEqual(await chooseDisplayAudio({platform:'win32',audioRequested:false,source,ask}),{allowed:true});
 assert.deepEqual(await chooseDisplayAudio({platform:'linux',audioRequested:true,source,ask}),{allowed:true});
});
