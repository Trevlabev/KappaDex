// Private previews only. Stored and published artwork are never changed.
import {publicIndex,publicUrls,fetchPublicSprite} from './default-sprites.mjs';
import {updateDebugState} from './diagnostics.mjs';
const key=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/♀/g,'f').replace(/♂/g,'m').toLowerCase().replace(/[^a-z0-9]/g,'');
const index=new Map(publicIndex.species.flatMap(s=>[[key(s.id),s],[key(s.name),s]]));
const fallback='data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"%3E%3Ccircle cx="16" cy="16" r="11" fill="none" stroke="%23758091" stroke-width="2"/%3E%3Cpath d="M5 16h22" stroke="%23758091" stroke-width="2"/%3E%3Ccircle cx="16" cy="16" r="3" fill="%23758091"/%3E%3C/svg%3E';
let enabled=false,generation=0,running=0;const cached=new Map(),tasks=new Map(),queue=[];
const counts={loaded:0,failed:0,retried:0,unresolved:0};
export function setPrivateBasePreviews(on){const next=on===true;if(next===enabled)return;enabled=next;generation++;if(!enabled){cached.clear();for(const task of tasks.values())task.controller.abort();queue.splice(0).forEach(t=>t.resolve(''));tasks.clear();}}
export function privateSpeciesLabel(p){const name=p?.name||'';return name&&p.nickname&&p.nickname.toLowerCase()!==name.toLowerCase()?p.nickname+' ('+name+')':name||p?.nickname||'Empty';}
export function privateBaseVariant(p){
 if(!p||p.image||!p.name||p.name==='Egg'||p.formLabel!=='Source form 0')return null;
 const s=index.get(key(p.name));return s?.variants.find(v=>p.shiny?v.preferredShiny:v.preferred)??null;
}
export const privateSpritePreview=p=>p?.image||(enabled&&privateBaseVariant(p)?fallback:'');
function report(){updateDebugState('artwork',counts)}
function dataURL(blob){return new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>typeof reader.result==='string'?ok(reader.result):no(Error('Unreadable preview'));reader.onerror=()=>no(Error('Unreadable preview'));reader.readAsDataURL(blob)})}
function drain(){
 while(running<4&&queue.length){
  const t=queue.shift();if(t.controller.signal.aborted){t.resolve('');continue}running++;
  const request=(url,options)=>{if(t.controller.signal.aborted)throw Error('Cancelled');t.attempt++;return fetch(url,{...options,signal:AbortSignal.any([t.controller.signal,options.signal])})};
  void (async()=>{
   let data='';
   try{const blob=await fetchPublicSprite(t.path,request);if(blob&&blob.size<=1024*1024&&enabled&&generation===t.generation)data=await dataURL(blob)}catch{}
   if(enabled&&generation===t.generation){
    counts.retried+=Math.min(publicUrls(t.path).length,Math.max(0,t.attempt-1));
    if(data){if(cached.size>=96)cached.delete(cached.keys().next().value);cached.set(t.path,{data,until:Infinity});counts.loaded++}
    else {if(cached.size>=96)cached.delete(cached.keys().next().value);cached.set(t.path,{data:'',until:Date.now()+45000});counts.failed++}
    report();
   }
   t.resolve(enabled&&generation===t.generation?data:'');
  })().finally(()=>{running--;if(tasks.get(t.path)===t)tasks.delete(t.path);drain()});
 }
}
function preview(path){
 const prior=cached.get(path);
 if(prior&&prior.until>Date.now())return Promise.resolve(prior.data);
 if(tasks.has(path))return tasks.get(path).promise;
 if(queue.length>=48)return Promise.resolve('');
 let resolve;const promise=new Promise(r=>{resolve=r});
 const t={path,promise,resolve,generation,controller:new AbortController(),attempt:0};tasks.set(path,t);queue.push(t);drain();return promise;
}
export function privateSpriteElement(p){
 const image=p?.image||'',v=enabled&&!image?privateBaseVariant(p):null;if(!image&&!v)return null;
 const img=document.createElement('img');img.alt=image?'':'Base species preview pending';img.referrerPolicy='no-referrer';img.loading='lazy';img.decoding='async';img.draggable=false;img.src=image||fallback;
 img.addEventListener('error',()=>{if(img.src!==fallback){img.alt='Artwork unavailable';img.src=fallback}},{once:true});
 if(v){
  const current=generation;
  // Defer until connected/near view. A removed box does not schedule new downloads.
  const load=()=>{if(!img.isConnected||!enabled||current!==generation)return;void preview(v.path).then(data=>{if(!img.isConnected||!enabled||current!==generation)return;img.alt=data?'Base species preview, not exact game artwork':'Base species preview unavailable';if(data)img.src=data;});};
  if(typeof IntersectionObserver==='function'){const observer=new IntersectionObserver(([entry])=>{if(entry.isIntersecting||!img.isConnected){observer.disconnect();if(entry.isIntersecting)load()}},{rootMargin:'80px'});observer.observe(img)}
  else queueMicrotask(load);
 }
 return img;
}
