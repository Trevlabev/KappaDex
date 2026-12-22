import {startTrace,stopTrace,traceEnabled,subscribeTrace,traceSnapshot,traceNote} from './debug-trace.mjs';
// Read-only local diagnostics. Update the explicit frontend marker on each
// diagnostic-affecting release; this is not a Git commit or provider deployment ID.
export const FRONTEND_BUILD='kd-catch-replay-20261221.6';
export const APP_VERSION='1.0.0-beta.4';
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

// Private, bounded, session-local diagnostic evidence. Never serialize raw messages,
// DOM text, saves, state objects, paths, tokens, device labels or arbitrary keys.
const DEBUG_FIELDS=Object.freeze({
 link:{watching:'bool',paired:'bool',automatic:'bool',review:'bool',busy:'bool',native:'bool',observedSave:'count',acceptedSave:'count',party:'count',stored:'count',identityCollisions:'count',unresolvedHeld:'count',version:'version',result:'result'},
 media:{catchReceived:'count',catchQueued:'count',catchDropped:'count',catchRendered:'count',gameVideo:'bool',gameAudio:'bool',mic:'bool',micMuted:'bool',gameMuted:'bool',loopback:'bool',program:'bool',recording:'bool',width:'count',height:'count',fps:'count',playbackFrames:'count',playbackDrops:'count',encoderFrames:'count',sourceFrames:'count',encoderDrops:'count',pacingMisses:'count',audioReceived:'count',audioOutputFrames:'count',audioMissing:'count',audioUnderflowTicks:'count',maxWorkletQueueMs:'count',maxEncoderWriteMs:'count',audioLateFrames:'count',audioOverlapFrames:'count',audioFutureRejected:'count',audioRouteDiscarded:'count',audioBufferedFrames:'count',maxAudioBatchGapMs:'count',maxCaptureGapMs:'count',programLookaheadMs:'count',audioDropped:'count',audioAgeMs:'count',audioPeakPercent:'count',streamEncoding:'bool',lastOutputWasTwitch:'bool',rendererAudioDrops:'count',mixMicPeakPercent:'count',mixGamePeakPercent:'count',mixOutPeakPercent:'count',mixLimitedFrames:'count',recordingBytes:'count',recordingSeconds:'count',result:'result'},
 artwork:{lookups:'count',local:'count',remote:'count',decoded:'count',rendered:'count',decodeFailed:'count',fallback:'count',loaded:'count',failed:'count',retried:'count',unresolved:'count'},
 twitch:{account:'bool',chatReady:'bool',subscriptions:'count',messagesVisible:'count',gaps:'count',retries:'count',notifications:'count',rejected:'count',evicted:'count',keepaliveTimeouts:'count',keepalivesSeen:'count',watchdogDeferrals:'count',retryStreak:'count',result:'result',failure:'twitch-failure'},
 renderer:{result:'result'}
});
const DEBUG_RESULTS=new Set(['idle','ready','updated','review','cancelled','disconnected','permission','unsupported','version','parse','timeout','source','storage','encoder','error','unknown']);
export function debugResult(message){const t=typeof message==='string'?message.toLowerCase().slice(0,512):'';if(/cancel|abort/.test(t))return 'cancelled';if(/permission|denied|notallowed/.test(t))return 'permission';if(/unverified save version|unsupported version/.test(t))return 'version';if(/marshal|parser|pars(e|ing)|oversized/.test(t))return 'parse';if(/timed? out|timeout/.test(t))return 'timeout';if(/unsupported|unavailable in this browser/.test(t))return 'unsupported';if(/lock|write|persist|storage|quota/.test(t))return 'storage';if(/encoder|ffmpeg/.test(t))return 'encoder';if(/error|fail|could not|invalid|unavailable/.test(t))return 'error';if(/review|conflict|missing|duplicate source identity/.test(t))return 'review';if(/stopped|disconnect|not connected|no input|no game|not running/.test(t))return 'disconnected';if(/saved|updated|acknowledged/.test(t))return 'updated';if(/selected|ready|watching|connected|playing/.test(t))return 'ready';return 'unknown'}
const SAFE_TWITCH_FAILURES=new Set(['moderation','authorization-rejected','authorization-lost','authorization-required','rate-limited','subscription-rejected','subscription-request-failed','socket-error','socket-closed','socket-open-failed','socket-interface-failed','websocket-unavailable','local-chat-status-unavailable']);
export function sanitizeDebugState(area,input){const schema=DEBUG_FIELDS[area];if(!Object.hasOwn(DEBUG_FIELDS,area)||!input||typeof input!=='object')return null;const out={};for(const [key,type] of Object.entries(schema)){const v=input[key];if(type==='bool'&&typeof v==='boolean')out[key]=v;else if(type==='count'&&typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=Number.MAX_SAFE_INTEGER)out[key]=Math.round(v*100)/100;else if(type==='version'&&typeof v==='string'&&/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(v))out[key]=v;else if(type==='result'&&DEBUG_RESULTS.has(v)||type==='twitch-failure'&&SAFE_TWITCH_FAILURES.has(v))out[key]=v;}return out}
const debugStart=Date.now(),debugState={},debugTimeline=[];let debugSequence=0;
export function updateDebugState(area,input){const next=sanitizeDebugState(area,input);if(!next)return;const prev=debugState[area];debugState[area]=next;
 // Log changes in the meaningful state only, not continuous counters or telemetry.
 const signature=x=>JSON.stringify(Object.fromEntries(Object.entries(x||{}).filter(([k])=>DEBUG_FIELDS[area][k]!=='count'||['observedSave','acceptedSave','party','stored','subscriptions'].includes(k))));
 if(signature(prev)===signature(next))return;traceNote(area==='media'?'media.state':area==='link'?'link.state':area==='twitch'?'twitch.chat':'renderer.state',next);debugTimeline.push({sequence:++debugSequence,elapsedMs:Math.max(0,Date.now()-debugStart),area,state:next});if(debugTimeline.length>100)debugTimeline.shift();}
export function debugReport(){const n=globalThis.navigator,w=globalThis.window;return {format:'kappadex-private-diagnostics',version:2,application:APP_VERSION,frontend:FRONTEND_BUILD,createdUtc:new Date().toISOString(),sessionMs:Math.max(0,Date.now()-debugStart),edition:w?.kdStudio?'Windows Studio':w?.kdNativeLink?'Desktop':'Browser',viewport:{width:finite(w?.innerWidth),height:finite(w?.innerHeight)},hardware:{logicalProcessors:finite(n?.hardwareConcurrency),deviceMemoryGiB:finite(n?.deviceMemory)},current:JSON.parse(JSON.stringify(debugState)),recent:JSON.parse(JSON.stringify(debugTimeline)),extendedTrace:(()=>{const t=traceSnapshot();return{enabled:t.enabled,retained:t.events.length,dropped:t.dropped,limit:t.limit,file:t.events.length?'trace.ndjson':null};})(),limitations:['No raw save data, game or trainer names, Pokémon identities, device names, file paths, secrets, screenshots or media.','Session-local history only; restart resets history. Extended trace is opt-in, bounded, and does not log arbitrary code, raw data or character keys.','Video playback counters are not physical A/V sync or encoder drop measurements.']}}
// Small standards-compliant, uncompressed ZIP (fixed ASCII names, CRC32, no ZIP64).
// Export contains only the explicitly constructed report and explanatory text.
function crc32(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
export function debugArchive(){const enc=new TextEncoder(),parts=[],central=[];let offset=0,centralSize=0;const entries=[['diagnostics.json',JSON.stringify(debugReport(),null,2)],['README.txt','KappaDex private debug report. Review diagnostics.json before sharing. No automatic upload. No project backup or recording. Export immediately after a problem, before restarting. When included, trace.ndjson contains one event per line. n = sequence; ms = elapsed milliseconds; action = originating UI event when known; span = matching begin event. Counters and sanitised states describe boundaries, not every browser, native, or game instruction.']];const trace=traceSnapshot();if(trace.events.length)entries.push(['trace.ndjson',trace.events.map(x=>JSON.stringify(x)).join('\n')+'\n']);for(const [name,content] of entries){const n=enc.encode(name),b=enc.encode(content),crc=crc32(b);if(b.length>2*1024*1024)throw Error('Diagnostic budget exceeded');const l=new Uint8Array(30+n.length),v=new DataView(l.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(12,33,true);v.setUint32(14,crc,true);v.setUint32(18,b.length,true);v.setUint32(22,b.length,true);v.setUint16(26,n.length,true);l.set(n,30);const c=new Uint8Array(46+n.length),d=new DataView(c.buffer);d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(14,33,true);d.setUint32(16,crc,true);d.setUint32(20,b.length,true);d.setUint32(24,b.length,true);d.setUint16(28,n.length,true);d.setUint32(42,offset,true);c.set(n,46);parts.push(l,b);central.push(c);offset+=l.length+b.length;centralSize+=c.length;}const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,entries.length,true);e.setUint16(10,entries.length,true);e.setUint32(12,centralSize,true);e.setUint32(16,offset,true);return new Blob([...parts,...central,end],{type:'application/zip'})}
export function mountDebugExportButton(parent,id){
 const b=document.createElement('button');b.type='button';b.id=id;b.textContent='Export debug ZIP';b.title='Download private diagnostics. No raw saves, secrets or media.';
 const trace=document.createElement('button');trace.type='button';trace.id=id+'-trace';trace.title='Capture control interactions and internal results locally until stopped. Restarting or starting a new trace clears the previous trace.';
 const status=document.createElement('small');status.setAttribute('role','status');
 const sync=()=>{trace.textContent=traceEnabled()?'Stop detailed trace':traceSnapshot().events.length?'Start new detailed trace':'Start detailed trace';trace.setAttribute('aria-pressed',String(traceEnabled()))};
 subscribeTrace(sync);sync();
 trace.onclick=()=>{const running=traceEnabled();if(running)stopTrace();else startTrace();status.textContent=running?'Trace stopped. Export the ZIP to review it.':'Detailed trace is recording locally. Reproduce the issue, then export the ZIP.'};
 b.onclick=()=>{try{traceNote('export.zip',{result:'started'});const url=URL.createObjectURL(debugArchive()),a=document.createElement('a');a.download='KappaDex-Debug-'+new Date().toISOString().replace(/[:.]/g,'-')+'.zip';a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);status.textContent='Debug ZIP download requested. Review before sharing.'}catch{traceNote('export.zip',{result:'failed'});status.textContent='Debug export failed. Try again before closing the app.'}};
 parent.append(trace,b,status);return b;
}
