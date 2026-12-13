import test from 'node:test';import assert from 'node:assert/strict';
import {playbackQuality,trackHealth,describeVideo} from '../public/diagnostics.mjs';
test('video-element quality is explicitly bounded, cumulative and not an encoder measurement',()=>{
 const v={getVideoPlaybackQuality:()=>({totalVideoFrames:1200,droppedVideoFrames:3}),videoWidth:1920,videoHeight:1080,readyState:4,paused:false};
 const t={readyState:'live',muted:false,enabled:true,getSettings:()=>({width:1280,height:720,frameRate:60})};
 const q=trackHealth(t,v,true);assert.deepEqual(q.playback,{total:1200,dropped:3,dropPct:.25});
 assert.match(describeVideo(q),/1920×1080 · 60 fps configured · browser playback 1200 total \/ 3 dropped \(0.25%\)/);
 assert.equal(trackHealth(t,v,false).playback,undefined);
 assert.equal(playbackQuality({getVideoPlaybackQuality:()=>({totalVideoFrames:0,droppedVideoFrames:0})}).dropPct,null);
 for(const q of [null,{totalVideoFrames:2,droppedVideoFrames:3},{totalVideoFrames:NaN,droppedVideoFrames:0},{totalVideoFrames:1,droppedVideoFrames:-1}])assert.equal(playbackQuality({getVideoPlaybackQuality:()=>q}),null);
 assert.equal(playbackQuality({getVideoPlaybackQuality(){throw Error('unsupported')}}),null);
 assert.equal(playbackQuality({}),null);
 assert.match(describeVideo(trackHealth(t,{},true)),/counters unavailable/);
});
