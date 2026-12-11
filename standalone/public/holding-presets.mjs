// First-party studio holding-scene presets. Binary chunks are an exact transport
// representation of the original WebM; concatenate in order and verify before use.
export const holdingPresets=Object.freeze({
 'starting-soon':Object.freeze({prefix:'holding-starting',parts:12,bytes:3300327,sha256:'f9f8f0d846fe528375842fe038015651671af38eea722ab0c262c34ac2a75865',duration:66.766,title:'Hark — Circuit Pulse / Signal Rush (full theme)'}),
 'be-right-back':Object.freeze({prefix:'holding-brb',parts:19,bytes:7002454,sha256:'1076623394aa2511abe6752947279bf8d2f7837615c3889906cc3acf57318e18',duration:159.624,title:'Glyph — Circuit Bloom / Double Bass Mix (full theme)',width:1280,height:720})
});
const cache=new Map();
export function readBundledHoldingClip(kind){
 const spec=holdingPresets[kind];if(!spec)return Promise.resolve(null);
 if(!cache.has(kind)){
  const job=(async()=>{const parts=await Promise.all(Array.from({length:spec.parts},async(_,i)=>{const url=new URL(spec.prefix+'-'+String(i).padStart(2,'0')+'.bin',import.meta.url);const r=await fetch(url);if(!r.ok)throw Error('Bundled holding media unavailable');return r.arrayBuffer()}));const blob=new Blob(parts,{type:'video/webm'});if(blob.size!==spec.bytes)throw Error('Bundled media length mismatch');const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');if(hash!==spec.sha256)throw Error('Bundled media checksum mismatch');return blob})();cache.set(kind,job);job.catch(()=>{if(cache.get(kind)===job)cache.delete(kind)})
 }return cache.get(kind)
}
