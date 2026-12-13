// Research harness. No renderer route and no persistent media.
const {spawn}=require('node:child_process');
const path=require('node:path');
function probeProcessAudio({helper,pid,durationMs=2000,consent=false,frequencies=[],spawnImpl=spawn}={}){
 if(consent!==true)throw Error('Explicit capture consent required');
 if(typeof helper!=='string'||!path.isAbsolute(helper)||!/^kd-process-audio\.exe$/i.test(path.basename(helper)))throw Error('Expected explicitly built helper');
 if(!Number.isInteger(pid)||pid<1||pid>0xffffffff||pid===process.pid||!Number.isInteger(durationMs)||durationMs<250||durationMs>30000)throw Error('Invalid process or duration');
 if(!Array.isArray(frequencies)||frequencies.length>4||frequencies.some(f=>!Number.isInteger(f)||f<20||f>20000)||new Set(frequencies).size!==frequencies.length)throw Error('Invalid analysis frequencies');
 if(spawnImpl===spawn&&process.platform!=='win32')throw Error('Windows capture required');
 return new Promise((resolve,reject)=>{
  const child=spawnImpl(helper,['--pid',String(pid),'--duration-ms',String(durationMs)],{shell:false,windowsHide:true,stdio:['ignore','pipe','pipe']});
  let settled=false,tail=Buffer.alloc(0),bytes=0,peak=0,energy=0,diagnostic='';const maxBytes=(durationMs+2000)*192;let frames=0;const bins=frequencies.map(f=>({f,omega:2*Math.PI*f/48000,re:0,im:0}));
  function fail(message){if(settled)return;settled=true;clearTimeout(timer);try{child.kill()}catch{}reject(Error(message))}
  const timer=setTimeout(()=>fail('Process audio probe timed out'),durationMs+8000);
  child.once('error',()=>fail('Process audio helper could not start'));
  child.stderr.on('data',b=>{diagnostic=(diagnostic+b.toString()).slice(-1024)});
  child.stdout.on('data',b=>{if(settled)return;bytes+=b.length;if(bytes>maxBytes){fail('Process audio exceeds bounded PCM size');return}const data=Buffer.concat([tail,b]);const end=data.length-data.length%4;for(let i=0;i<end;i+=2){const v=data.readInt16LE(i);peak=Math.max(peak,Math.abs(v));energy+=v*v}for(let i=0;i<end;i+=4){const v=(data.readInt16LE(i)+data.readInt16LE(i+2))/65536;for(const b of bins){b.re+=v*Math.cos(b.omega*frames);b.im+=v*Math.sin(b.omega*frames)}frames++}tail=data.subarray(end)});
  child.once('close',code=>{if(settled)return;if(code!==0||tail.length||bytes===0){fail('Process audio probe did not complete with valid PCM');return}settled=true;clearTimeout(timer);resolve({frames:bytes/4,peak:peak/32768,rms:Math.sqrt(energy/(bytes/2))/32768,diagnostic,tones:Object.fromEntries(bins.map(b=>[b.f,2*Math.hypot(b.re,b.im)/frames]))})});
 });
}
module.exports={probeProcessAudio};
