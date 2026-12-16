// Read-only local diagnostics. Update the explicit frontend marker on each
// diagnostic-affecting release; this is not a Git commit or provider deployment ID.
export const FRONTEND_BUILD='kd-production-convergence-20261215.4';
export const APP_VERSION='1.0.0-rc.2';
const finite=n=>Number.isFinite(n)&&n>=0?n:null;
// Browser video-element counters only. They do not measure encoder/network drops or source latency.
export function playbackQuality(video){
 try{
  const q=video?.getVideoPlaybackQuality?.(),total=q?.totalVideoFrames,dropped=q?.droppedVideoFrames;
  if(!Number.isSafeInteger(total)||!Number.isSafeInteger(dropped)||total<0||dropped<0||dropped>total)return null;
  return {total,dropped,dropPct:total?Math.round(dropped/total*10000)/100:null};
 }catch{return null}
}
export function trackHealth(track,video,visible){
 if(!visible)return{state:'hidden by scene/layout',width:null,height:null,fps:null};
 if(!track)return{state:'not connected',width:null,height:null,fps:null};
 const settings=track.getSettings?.()||{};
 return{state:track.readyState!=='live'?'ended':track.muted||!track.enabled?'muted':!video||video.readyState<2?'waiting for frame':video.paused?'paused':'playing',width:finite(video?.videoWidth)||finite(settings.width),height:finite(video?.videoHeight)||finite(settings.height),fps:finite(settings.frameRate),playback:playbackQuality(video)};
}
export function recordingMetrics(bytes,elapsedMs,settings={},mime=''){
 const seconds=Math.max(0,finite(elapsedMs)||0)/1000;
 return{bytes:finite(bytes)||0,seconds:Math.round(seconds*10)/10,averageKbps:seconds>0?Math.round((finite(bytes)||0)*8/seconds/1000):null,width:finite(settings.width),height:finite(settings.height),fps:finite(settings.frameRate),mime:String(mime).slice(0,80)};
}
export function describeVideo(value){
 if(!value)return'Unknown';
 const q=value.playback;
 return value.state+(value.width&&value.height?' · '+value.width+'×'+value.height:'')+(value.fps?' · '+Math.round(value.fps*10)/10+' fps configured':'')+(q?' · browser playback '+q.total+' total / '+q.dropped+' dropped'+(q.dropPct===null?'':' ('+q.dropPct+'%)'):' · browser playback counters unavailable');
}
export function describeRecording(value){
 if(!value)return'Idle';
 const m=value.metrics;if(!m)return value.state||'Unknown';
 return[value.state,value.audioRoute==='direct-program'?'direct Program mix':value.audioRoute==='tab-audio-relay'?'tab audio relay':null,value.audio?value.audio.signal+(value.audio.interrupted?' · audio interrupted':''):null,m.width&&m.height?m.width+'×'+m.height:null,m.fps?Math.round(m.fps*10)/10+' fps capture setting':null,m.seconds+' s',Math.round(m.bytes/1024)+' KiB',m.averageKbps!==null?m.averageKbps+' kbps average (A/V)':null,value.relay?.encoding?.mode==='twitch-bandwidth-test'?'Twitch encoder completed · '+value.relay.encoding.frames+' frames · confirm Inspector':value.relay?.encoder?'Twitch encoder · '+value.relay.encoder.frames+' frames · '+(value.relay.encoder.averageKbps??'—')+' kbps':value.relay?.mode==='hosted-flv'?'Hosted FLV verified · temporary output deleted':value.relay?.encoding?'FLV verified · H.264/AAC · '+Math.round(value.relay.encoding.bytes/1024)+' KiB':value.relay?.mode==='hosted-digest'?'Hosted transfer verified · '+value.relay.chunks+' chunks':value.relay?.verified?'relay verified · '+value.relay.chunks+' chunks':value.relay?'relay ACK '+value.relay.sentBytes+' bytes · pending '+value.relay.pendingBytes+' bytes':null].filter(x=>x!==null&&x!==undefined&&x!=='').join(' · ');
}
