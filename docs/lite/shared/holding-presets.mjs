// First-party studio holding-scene presets. Binary chunks are an exact transport
// representation of the original WebM; concatenate in order and verify before use.
export const holdingPresets=Object.freeze({
 'starting-soon':Object.freeze({prefix:'holding-starting',parts:12,bytes:3300327,sha256:'f9f8f0d846fe528375842fe038015651671af38eea722ab0c262c34ac2a75865',duration:66.766,title:'Hark — Circuit Pulse / Signal Rush (full theme)'}),
 'be-right-back':Object.freeze({prefix:'holding-brb',parts:19,bytes:7002454,sha256:'1076623394aa2511abe6752947279bf8d2f7837615c3889906cc3acf57318e18',duration:159.624,title:'Glyph — Circuit Bloom / Double Bass Mix (full theme)',width:1280,height:720})
});
const cache=new Map();
const MAX_PARALLEL_PARTS=4,PART_TIMEOUT_MS=10000;
export function readBundledHoldingClip(kind){
 const spec=holdingPresets[kind];if(!spec)return Promise.resolve(null);
 if(!cache.has(kind)){
  const job=(async()=>{
   const parts=new Array(spec.parts),controller=new AbortController();let cursor=0;
   async function worker(){
    while(cursor<spec.parts){
     const i=cursor++,url=new URL(spec.prefix+'-'+String(i).padStart(2,'0')+'.bin',import.meta.url);
     url.searchParams.set('v',spec.sha256.slice(0,16));
     const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(PART_TIMEOUT_MS)]);
     const r=await fetch(url,{cache:'no-store',signal});
     if(!r.ok)throw Error('Media part '+(i+1)+'/'+spec.parts+' returned HTTP '+r.status+'.');
     if((r.headers.get('Content-Type')||'').includes('text/html'))throw Error('Media part '+(i+1)+' returned a webpage instead of video bytes.');
     parts[i]=await r.arrayBuffer();
    }
   }
   try{await Promise.all(Array.from({length:MAX_PARALLEL_PARTS},worker))}catch(error){controller.abort();throw error}
   const blob=new Blob(parts,{type:'video/webm'});
   if(blob.size!==spec.bytes)throw Error('Media byte count mismatch ('+blob.size+' / '+spec.bytes+'). Reload to update the deployed build.');
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
   if(hash!==spec.sha256)throw Error('Media integrity mismatch. Reload to obtain matching build assets.');
   return blob;
  })();
  cache.set(kind,job);job.catch(()=>{if(cache.get(kind)===job)cache.delete(kind)});
 }return cache.get(kind)
}
// Warm only the two enabled built-ins; no audio playback, no persistent writes.
let warming=null;
export function warmHoldingPresets(kinds=['starting-soon','be-right-back']){
 if(warming)return warming;
 const selected=Object.keys(holdingPresets).filter(k=>kinds.includes(k));
 warming=(async()=>{for(const kind of selected){try{await readBundledHoldingClip(kind)}catch{/* active scene owns its retry and diagnostics */}}})();
 return warming;
}
