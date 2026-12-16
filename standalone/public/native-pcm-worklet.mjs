// Local-only Studio audio render thread. Outputs silence to speakers; native PCM travels separately.
class KappaDexPCM extends AudioWorkletProcessor {
 constructor(){super();this.pcm=new Int16Array(4096);this.i=0;this.peak=0;this.generation=0;this.port.onmessage=e=>{if(e.data==='clear'||Number.isSafeInteger(e.data?.clear)){this.i=0;this.peak=0;if(Number.isSafeInteger(e.data?.clear))this.generation=e.data.clear}}}
 process(inputs,outputs){const ch=inputs[0]||[],l=ch[0],r=ch[1]||l,n=outputs[0]?.[0]?.length||128;for(let i=0;i<n;i++){const a=Number.isFinite(l?.[i])?l[i]:0,b=Number.isFinite(r?.[i])?r[i]:0;this.peak=Math.max(this.peak,Math.abs(a),Math.abs(b));this.pcm[this.i++]=Math.round(Math.max(-1,Math.min(1,a))*32767);this.pcm[this.i++]=Math.round(Math.max(-1,Math.min(1,b))*32767);if(this.i===this.pcm.length){const buffer=this.pcm.buffer;this.port.postMessage({buffer,peak:this.peak,generation:this.generation},[buffer]);this.pcm=new Int16Array(4096);this.i=0;this.peak=0}}return true}
}
registerProcessor('kappadex-pcm',KappaDexPCM);
