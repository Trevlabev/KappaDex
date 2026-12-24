// Session-private PCM. Place the worklet's signed 48 kHz stereo samples by
// source frame number, not by IPC arrival. Never play a burst after its slot.
function createPcmTimeline({limit=72000,fade=144,startFrame=0}={}){
 if(!Number.isSafeInteger(startFrame)||startFrame<0)throw Error('Invalid PCM origin');
 let cursor=startFrame,spans=[],last=[0,0],silentRun=0,fadeIn=0,seen=false,late=0,overlap=0,rejected=0,discarded=0,reordered=0;
 const MAX_SPANS=1024;
 function add(bytes,offset){
  if(!Buffer.isBuffer(bytes)||!bytes.length||bytes.length%4||!Number.isSafeInteger(offset)||offset<0||offset>Number.MAX_SAFE_INTEGER-bytes.length/4)return false;
  let start=offset,end=offset+bytes.length/4;
  late+=Math.max(0,Math.min(end,cursor)-start);
  start=Math.max(start,cursor);if(end<=start)return true;
  if(end>cursor+limit){rejected+=end-start;return false}
  // Accept earlier batches that fill an unoccupied media interval. The old
  // append-only logic counted a gap as overlap whenever a later batch arrived
  // first, manufacturing silence even with all samples available before read.
  const outOfOrder=spans.length&&start<spans.at(-1).end;
  const additions=[];let pos=start,duplicate=0;
  const addSpan=(a,b)=>{if(a<b)additions.push({start:a,end:b,bytes:bytes.subarray((a-offset)*4,(b-offset)*4)})};
  for(const span of spans){
   if(span.end<=pos)continue;if(span.start>=end)break;
   if(span.start>pos){addSpan(pos,Math.min(end,span.start));pos=span.start;}
   const stop=Math.min(end,span.end);if(stop>pos){duplicate+=stop-pos;pos=stop;}if(pos>=end)break;
  }
  addSpan(pos,end);const accepted=additions.reduce((n,s)=>n+s.end-s.start,0);
  overlap+=duplicate;
  if(spans.length+additions.length>MAX_SPANS){rejected+=accepted;return false;}
  if(accepted){if(outOfOrder)reordered+=accepted;spans.push(...additions);if(outOfOrder)spans.sort((a,b)=>a.start-b.start);}
  return true;
 }
 function read(n){
  if(!Number.isSafeInteger(n)||n<0||n>limit)throw Error('Invalid PCM span');
  const bytes=Buffer.alloc(n*4),valid=new Uint8Array(n),until=cursor+n;
  let count=0;
  for(const s of spans){
   if(s.start>=until)break;
   const start=Math.max(cursor,s.start),end=Math.min(s.end,until);if(end<=start)continue;
   const dst=start-cursor,from=(start-s.start)*4;
   s.bytes.copy(bytes,dst*4,from,from+(end-start)*4);valid.fill(1,dst,dst+end-start);count+=end-start;
  }
  if(fade>0)for(let i=0;i<n;i++){
   const pos=i*4;
   if(!valid[i]){
    if(seen&&++silentRun<fade){
     const scale=(fade-silentRun)/fade;
     bytes.writeInt16LE(Math.round(last[0]*scale),pos);bytes.writeInt16LE(Math.round(last[1]*scale),pos+2);
    }
    fadeIn=fade;
   }else{
    if(!seen){fadeIn=0;seen=true}
    silentRun=0;
    const scale=fadeIn?(fade-fadeIn--)/fade:1;
    for(let side=0;side<2;side++){
     last[side]=Math.round(bytes.readInt16LE(pos+side*2)*scale);
     bytes.writeInt16LE(last[side],pos+side*2);
    }
   }
  }
  cursor=until;while(spans.length&&spans[0].end<=cursor)spans.shift();
  if(spans[0]?.start<cursor){
   const s=spans[0];spans[0]={...s,start:cursor,bytes:s.bytes.subarray((cursor-s.start)*4)};
  }
  return {bytes,missing:n-count};
 }
 function clear(){
  discarded+=spans.reduce((n,s)=>n+s.end-s.start,0);
  spans=[];last=[0,0];silentRun=0;fadeIn=0;seen=false;
 }
 return {add,read,clear,stats:()=>({late,overlap,rejected,discarded,reordered,buffered:spans.reduce((n,s)=>n+s.end-s.start,0)})};
}
module.exports={createPcmTimeline};
