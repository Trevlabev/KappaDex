// Isolated process PCM ingress for native encoder qualification. No playback or I/O.
// 48 kHz signed 16-bit little-endian stereo; owner must separately authorize capture.
class ProcessPcm {
 constructor({consent=false,gain=1,capacityFrames=12000}={}){
  if(consent!==true)throw Error('Explicit process audio consent required');
  if(!Number.isInteger(capacityFrames)||capacityFrames<1||capacityFrames>12000)throw Error('Invalid PCM capacity');
  this.capacity=capacityFrames*4;this.pending=Buffer.alloc(0);this.tail=Buffer.alloc(0);this.received=0;this.dropped=0;this.missing=0;this.clipped=0;this.closed=false;this.setGain(gain);
 }
 setGain(gain){if(typeof gain!=='number'||!Number.isFinite(gain)||gain<0||gain>1)throw Error('Invalid process audio gain');this.gain=gain}
 push(chunk){if(this.closed)return false;if(!Buffer.isBuffer(chunk)||!chunk.length||chunk.length>192000)return false;
  const data=Buffer.concat([this.tail,chunk]),end=data.length-data.length%4;this.tail=Buffer.from(data.subarray(end));this.received+=end/4;
  const q=Buffer.concat([this.pending,data.subarray(0,end)]),skip=Math.max(0,q.length-this.capacity);this.dropped+=skip/4;this.pending=Buffer.from(q.subarray(skip));return true;
 }
 mix(base){if(!Buffer.isBuffer(base)||base.length%4||base.length>48000*4*3)throw Error('Invalid mixer frame');if(this.closed)return base;
  const count=Math.min(base.length,this.pending.length);this.missing+=(base.length-count)/4;const gain=this.gain;
  for(let i=0;i<count;i+=2){const v=base.readInt16LE(i)+Math.round(this.pending.readInt16LE(i)*gain);if(v>32767||v< -32768)this.clipped++;base.writeInt16LE(Math.max(-32768,Math.min(32767,v)),i)}
  this.pending=Buffer.from(this.pending.subarray(count));return base;
 }
 close(){this.closed=true;this.pending=Buffer.alloc(0);this.tail=Buffer.alloc(0)}
 status(){return {receivedFrames:this.received,queuedFrames:this.pending.length/4,droppedFrames:this.dropped,missingFrames:this.missing,clippedSamples:this.clipped,partialBytes:this.tail.length,closed:this.closed,gain:this.gain}}
}
module.exports={ProcessPcm};
