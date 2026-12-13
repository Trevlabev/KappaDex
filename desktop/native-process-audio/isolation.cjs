// Qualification only: two synthetic playback processes, no real application audio.
const {spawn}=require('node:child_process');
const assert=require('node:assert/strict');
const path=require('node:path');
const {probeProcessAudio}=require('./probe.cjs');
function assertIsolation(result, wanted, unwanted){
 const a=result.tones?.[wanted],b=result.tones?.[unwanted];
 assert.ok(result.frames>=48000,'At least one second of PCM required');
 assert.ok(Number.isFinite(a)&&Number.isFinite(b)&&a>=0.01,'Expected selected tone absent');
 assert.ok(b<=a/20,'Unselected process tone leaked into capture');
 return {wanted,unwanted,selectedAmplitude:a,excludedAmplitude:b,rejectionDb:20*Math.log10(a/Math.max(b,1e-12))};
}
function launchTone(fixture,frequency){
 const child=spawn(fixture,[String(frequency)],{shell:false,windowsHide:true,stdio:['ignore','pipe','pipe']});
 const ready=new Promise((resolve,reject)=>{let log='',diagnostic='',settled=false;const finish=e=>{if(settled)return;settled=true;clearTimeout(timer);e?reject(e):resolve()};const timer=setTimeout(()=>finish(Error('Synthetic audio fixture did not start')),5000);child.stdout.on('data',d=>{log=(log+d).slice(-1000);if(/\bREADY\b/.test(log))finish()});child.stderr.on('data',d=>diagnostic=(diagnostic+d).slice(-1000));child.once('error',finish);child.once('close',code=>finish(Error('Synthetic audio fixture exited '+code+' '+diagnostic)));});
 return {child,ready};
}
async function qualify(helper,fixture){
 if(process.platform!=='win32')throw Error('Windows native audio required');
 const targets=[];try{
  targets.push(launchTone(fixture,440),launchTone(fixture,997));await Promise.all(targets.map(t=>t.ready));
  const results=[];for(let i=0;i<2;i++){const r=await probeProcessAudio({helper,pid:targets[i].child.pid,durationMs:2500,consent:true,frequencies:[440,997]});results.push({...assertIsolation(r,i===0?440:997,i===0?997:440),frames:r.frames,rms:r.rms});}
  console.log(JSON.stringify({syntheticProcessIsolation:true,results},null,2));return results;
 }finally{for(const {child} of targets)try{child.kill()}catch{}}
}
if(require.main===module){if(process.argv.length!==4){console.error('Usage: node isolation.cjs HELPER FIXTURE');process.exitCode=2}else qualify(path.resolve(process.argv[2]),path.resolve(process.argv[3])).catch(e=>{console.error(e.message);process.exitCode=1})}
module.exports={assertIsolation};
