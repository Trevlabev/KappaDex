// Windows Studio render path only. Three inputs (mic, game, cues/scene);
// no connected speaker output. Only bounded PCM and scalar diagnostics leave
// the worklet, over the existing authorized editor/encoder path.
const CEILING=10**(-2/20),BATCH_FRAMES=2048;
class KappaDexPCM extends AudioWorkletProcessor {
 constructor(){
  super();this.pcm=new Int16Array(BATCH_FRAMES*2);this.i=0;this.generation=0;this.rendered=0;this.batchStart=0;
  this.peak=0;this.micPeak=0;this.gamePeak=0;this.limit=1;this.limitedFrames=0;
  this.port.onmessage=e=>{
   if(!Number.isSafeInteger(e.data?.clear))return;
   this.i=0;this.peak=this.micPeak=this.gamePeak=0;this.limit=1;this.generation=e.data.clear;
  };
 }
 process(inputs,outputs){
  const [mic=[],game=[],aux=[]]=inputs;
  const [ml,mr=ml]=mic,[gl,gr=gl]=game,[al,ar=al]=aux;
  const n=outputs[0]?.[0]?.length||128;
  // A render block is already available in full. Compute its required
  // attenuation before quantizing it, with the same gain on left and right.
  const sample=(a,i)=>Number.isFinite(a?.[i])?a[i]:0;
  let inputPeak=0;
  for(let i=0;i<n;i++){
   const a=sample(ml,i),b=sample(mr,i),c=sample(gl,i),d=sample(gr,i);
   this.micPeak=Math.max(this.micPeak,Math.abs(a),Math.abs(b));
   this.gamePeak=Math.max(this.gamePeak,Math.abs(c),Math.abs(d));
   inputPeak=Math.max(inputPeak,Math.abs(a+c+sample(al,i)),Math.abs(b+d+sample(ar,i)));
  }
  const allowed=inputPeak>CEILING?CEILING/inputPeak:1;
  this.limit=Math.min(allowed,1-(1-this.limit)*Math.exp(-n/(sampleRate*.075)));
  if(this.limit<.999)this.limitedFrames+=n;
  for(let i=0;i<n;i++){
   const l=(sample(ml,i)+sample(gl,i)+sample(al,i))*this.limit,r=(sample(mr,i)+sample(gr,i)+sample(ar,i))*this.limit;
   this.peak=Math.max(this.peak,Math.abs(l),Math.abs(r));
   if(!this.i)this.batchStart=(typeof currentFrame==='number'?currentFrame:this.rendered)+i;
   this.pcm[this.i++]=Math.round(l*32767);this.pcm[this.i++]=Math.round(r*32767);
   if(this.i===this.pcm.length){
    const buffer=this.pcm.buffer;
    this.port.postMessage({buffer,startFrame:this.batchStart,peak:this.peak,micPeak:this.micPeak,gamePeak:this.gamePeak,limitedFrames:this.limitedFrames,generation:this.generation},[buffer]);
    this.pcm=new Int16Array(BATCH_FRAMES*2);this.i=0;this.peak=this.micPeak=this.gamePeak=0;
   }
  }
  this.rendered+=n;
  return true;
 }
}
registerProcessor('kappadex-pcm',KappaDexPCM);
