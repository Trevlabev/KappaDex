'use strict';
// Private, offline calibration evidence only. Never captures, records, transmits, or modifies media.
const fs=require('node:fs/promises'),path=require('node:path');
const {execFile}=require('node:child_process'),{promisify}=require('node:util');
const run=promisify(execFile);
const MAX_SECONDS=120,MAX_BYTES=64*1024*1024,MAX_FILE_BYTES=2*1024*1024*1024;
async function analyzeSync(input,{roi,ffmpeg='ffmpeg',ffprobe='ffprobe'}={}){
 const file=path.resolve(input),st=await fs.lstat(file);
 if(!st.isFile()||st.isSymbolicLink()||st.size<1||st.size>MAX_FILE_BYTES||!['.mkv','.webm','.mp4'].includes(path.extname(file).toLowerCase()))throw Error('Select a finalized local MKV, WebM or MP4 under 2 GiB.');
 if(/\.partial\.(mkv|mp4|webm)$/i.test(file))throw Error('Finalize recording before analysis.');
 const inputArgs=['-protocol_whitelist','file,pipe','-format_whitelist','matroska,webm,mov,mp4,m4a,3gp,3g2,mj2'];
 const call=async(exe,args,maxBuffer=MAX_BYTES)=>(await run(exe,args,{encoding:'buffer',timeout:90000,maxBuffer,windowsHide:true})).stdout;
 const probe=async(args)=>JSON.parse((await call(ffprobe,['-v','error',...inputArgs,...args,'-of','json',file],8*1024*1024)).toString('utf8'));
 const meta=await probe(['-show_streams','-show_format']),duration=Number(meta.format?.duration),video=meta.streams?.find(x=>x.codec_type==='video'),audio=meta.streams?.find(x=>x.codec_type==='audio');
 if(!Number.isFinite(duration)||duration<=0||duration>MAX_SECONDS||!video||!audio)throw Error('Analysis requires video, audio and a known duration of at most 120 seconds.');
 const rate=Number(audio.sample_rate),channels=Number(audio.channels),w=Number(video.width),h=Number(video.height);
 if(!Number.isSafeInteger(rate)||rate<8000||rate>96000||![1,2].includes(channels)||!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w>7680||h>4320)throw Error('Unsupported calibration media dimensions or audio format.');
 const rect=roi||{x:0,y:0,width:w,height:h};
 if(!['x','y','width','height'].every(k=>Number.isSafeInteger(rect[k]))||rect.x<0||rect.y<0||rect.width<2||rect.height<2||rect.x+rect.width>w||rect.y+rect.height>h)throw Error('Calibration region must lie entirely inside the decoded video.');
 const getFrames=async(stream,fields)=>(await probe(['-select_streams',stream,'-show_frames','-show_entries','frame='+fields])).frames||[];
 const [vf,af]=await Promise.all([getFrames('v:0','best_effort_timestamp_time'),getFrames('a:0','best_effort_timestamp_time,nb_samples')]);
 const pts=frames=>frames.map(f=>Number(f.best_effort_timestamp_time));
 const vt=pts(vf),at=pts(af),ordered=t=>t.length>0&&t.every((v,i)=>Number.isFinite(v)&&(!i||v>t[i-1]));
 if(!ordered(vt)||!ordered(at)||vt.length>MAX_SECONDS*240||at.length>MAX_SECONDS*1000)throw Error('Missing, nonmonotonic, or excessive decoded timestamps.');
 const counts=af.map(f=>Number(f.nb_samples));if(!counts.every(n=>Number.isSafeInteger(n)&&n>0&&n<=rate)||counts.reduce((a,b)=>a+b,0)>MAX_SECONDS*rate+rate)throw Error('Unsupported decoded audio frame lengths.');
 const ffbase=['-nostdin','-v','error','-xerror','-threads','1',...inputArgs,'-noautorotate','-i',file];
 const filter=`crop=${rect.width}:${rect.height}:${rect.x}:${rect.y}:exact=1,scale=1:1:flags=area,format=gray`;
 const [brightness,pcm]=await Promise.all([call(ffmpeg,[...ffbase,'-map','0:v:0','-an','-filter_threads','1','-vf',filter,'-fps_mode','passthrough','-pix_fmt','gray','-f','rawvideo','pipe:1'],MAX_SECONDS*240+1024),call(ffmpeg,[...ffbase,'-map','0:a:0','-vn','-c:a','pcm_s16le','-f','s16le','pipe:1'])]);
 if(brightness.length!==vt.length||pcm.length!==counts.reduce((a,b)=>a+b,0)*channels*2)throw Error('Decoded frame/sample counts do not match presentation timestamps; measurement refused.');
 const after=await fs.lstat(file);if(after.size!==st.size||after.mtimeMs!==st.mtimeMs||after.ino!==st.ino||after.dev!==st.dev||!after.isFile()||after.isSymbolicLink())throw Error('Input changed during analysis.');
 const videoEvents=[],audioEvents=[];let prevBright=false,prevVideo=-Infinity,pulseStart=null,pulseLast=null,invalidPulse=false;
 for(let i=0;i<brightness.length;i++){const bright=brightness[i]>=200;if(bright&&!prevBright&&vt[i]-prevVideo>=.25){videoEvents.push(vt[i]);prevVideo=vt[i]}prevBright=bright;}
 const closePulse=()=>{if(pulseStart===null)return;if(pulseLast-pulseStart>.1||audioEvents.length&&pulseStart-audioEvents.at(-1)<.25)invalidPulse=true;audioEvents.push(pulseStart);pulseStart=pulseLast=null;};
 let pos=0;for(let f=0;f<counts.length;f++)for(let j=0;j<counts[f];j++){let peak=0;for(let c=0;c<channels;c++){peak=Math.max(peak,Math.abs(pcm.readInt16LE(pos)));pos+=2;}const t=at[f]+j/rate;if(pulseLast!==null&&t-pulseLast>=.03)closePulse();if(peak>=8192){if(pulseStart===null)pulseStart=t;pulseLast=t;}}closePulse();
 const videoIntervals=vt.slice(1).map((v,i)=>v-vt[i]),maxFrameMs=videoIntervals.length?Math.max(...videoIntervals)*1000:null;
 const result={status:'inconclusive',durationSeconds:duration,roi:{...rect},videoEvents,audioEvents,pairs:[],driftMsPerMinute:null,maxVideoFrameIntervalMs:maxFrameMs,audioSampleRate:rate,thresholds:{flashMean:200,clickPeak:8192,clickQuietGapMs:30,maxClickPulseMs:100,minSeparationMs:250,maxPairOffsetMs:500},note:'Positive offset means audio follows video. Calibrated flashes/clicks only; this is not device latency or operator acceptance. Frame cadence, source timing and detection threshold bound precision.'};
 if(invalidPulse){result.reason='Unqualified click pulse duration or separation; use a quiet calibration source.';return result;}
 if(videoEvents.length!==audioEvents.length||videoEvents.length<2){result.reason='Expected equal counts of at least two calibration flashes and clicks.';return result;}
 if(videoEvents.some((t,i)=>Math.abs(audioEvents[i]-t)>.5||audioEvents.filter(a=>Math.abs(a-t)<=.5).length!==1)){result.reason='Calibration events cannot be uniquely matched within 500 ms.';return result;}
 result.pairs=videoEvents.map((t,i)=>({videoSeconds:t,audioSeconds:audioEvents[i],offsetMs:(audioEvents[i]-t)*1000}));const last=result.pairs.at(-1),first=result.pairs[0];result.driftMsPerMinute=(last.offsetMs-first.offsetMs)*60/(last.videoSeconds-first.videoSeconds);result.status='measured';return result;
}
module.exports={analyzeSync};
if(require.main===module){const args=process.argv.slice(2);const usage='Usage: node av-sync-analyzer.cjs RECORDING [x y width height]';if(![1,5].includes(args.length)){console.error(usage);process.exitCode=2;}else{const roi=args.length===5?Object.fromEntries(['x','y','width','height'].map((k,i)=>[k,Number(args[i+1])])):undefined;analyzeSync(args[0],{roi}).then(r=>{console.log(JSON.stringify(r,null,2));if(r.status!=='measured')process.exitCode=3;},e=>{console.error(e.message);process.exitCode=1;});}}
