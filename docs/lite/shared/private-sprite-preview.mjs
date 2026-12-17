import {traceNote} from './debug-trace.mjs';
// Private previews only. Stored and published artwork are never changed.
import {publicIndex,publicUrls,fetchPublicSprite} from './default-sprites.mjs';
import {updateDebugState} from './diagnostics.mjs';
const key=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/♀/g,'f').replace(/♂/g,'m').toLowerCase().replace(/[^a-z0-9]/g,'');
const index=new Map(publicIndex.species.flatMap(s=>[[key(s.id),s],[key(s.name),s]]));
const fallback='data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"%3E%3Ccircle cx="16" cy="16" r="11" fill="none" stroke="%23758091" stroke-width="2"/%3E%3Cpath d="M5 16h22" stroke="%23758091" stroke-width="2"/%3E%3Ccircle cx="16" cy="16" r="3" fill="%23758091"/%3E%3C/svg%3E';
let local=null,enabled=false,generation=0,running=0;const cached=new Map(),tasks=new Map(),queue=[];
const counts={loaded:0,failed:0,retried:0,unresolved:0,lookups:0,local:0,remote:0,decoded:0,rendered:0,decodeFailed:0,fallback:0};
export function setPrivateBasePreviews(on){const next=on===true;if(next===enabled)return;enabled=next;resetPrivateSprites()}
export function configureLocalSprites(resolve){local=resolve;resetPrivateSprites()}
export function resetPrivateSprites(){generation++;cached.clear();for(const task of tasks.values())task.controller.abort();queue.splice(0).forEach(t=>t.resolve(''));tasks.clear();}
export function privateSpeciesLabel(p){const name=p?.name||'';return name&&p.nickname&&p.nickname.toLowerCase()!==name.toLowerCase()?p.nickname+' ('+name+')':name||p?.nickname||'Empty';}
// Source species/form come only from the matching private save observation.
// A nickname is presentation, not a lookup key.
export function privateArtworkIdentity(member,evidence){
 if(!member||member.image||!evidence||evidence.egg||evidence.unresolvedIdentity||member.instanceId!==evidence.id||!/^([a-z0-9_-]{1,48})$/i.test(evidence.sourceSpecies||'')||!Number.isInteger(evidence.sourceForm)||evidence.sourceForm<0||evidence.sourceForm>255)return member;
 // Legacy display rows can have the nickname in both fields. Recover only
 // from the accepted evidence for this same individual, never from nickname text.
 if(member.name!==evidence.name&&(!member.nickname||member.name!==member.nickname))return member;
 const formLabel='Source form '+evidence.sourceForm;
 if(member.formLabel!==evidence.form&&member.formLabel!==formLabel)return member;
 return {...member,name:evidence.sourceSpecies,formLabel};
}
export function privateBaseVariant(p){
 if(!p||p.image||!p.name||p.name==='Egg'||!['Source form 0','Base','Normal'].includes(p.formLabel))return null;
 const s=index.get(key(p.name));return s?.variants.find(v=>p.shiny?v.preferredShiny:v.preferred)??null;
}
const candidate=p=>!!(p?.name&&p.name!=='Egg'&&!p.image&&(local||enabled)&&p.formLabel);
export const privateSpritePreview=p=>p?.image||(candidate(p)?fallback:'');
export function exactLocalSprite(results,p){
 const exact=results?.filter(row=>[row.name,row.id].some(x=>key(x)===key(p.name)));
 if(exact?.length!==1)return null;
 const source=/^Source form (0|[1-9]\d*)$/.exec(p.formLabel);
 const form=source?Number(source[1]):['Base','Normal'].includes(p.formLabel)?0:null;
 if(form===null)return null;
 const [row]=exact;
 const matches=row.variants.filter(v=>v.kind==='battle-sprite'&&v.pose==='Front'&&v.palette===(p.shiny?'Shiny':'Normal')&&v.formIndex===form&&!v.label.includes('Female')&&v.artFrames===1&&!v.path.startsWith('public:'));
 return matches.length===1?matches[0]:null;
}
function note(code,field,result='ok'){
 counts[field]++;report();
 if(counts[field]<=8||counts[field]%50===0)traceNote('art.'+code,{result,received:counts[field]});
}
async function decoded(blob){
 if(!blob||blob.size>1048576||!['image/png','image/gif','image/webp'].includes(blob.type))throw Error('Unsupported artwork');
 const data=await dataURL(blob),image=new Image();image.src=data;
 try{await image.decode();if(!image.naturalWidth||!image.naturalHeight)throw Error()}catch{note('decode','decodeFailed','failed');throw Error('Decode failed')}
 note('decode','decoded');return data;
}
function report(){updateDebugState('artwork',counts)}
function dataURL(blob){return new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>typeof reader.result==='string'?ok(reader.result):no(Error('Unreadable preview'));reader.onerror=()=>no(Error('Unreadable preview'));reader.readAsDataURL(blob)})}
function drain(){
 while(running<4&&queue.length){
  const t=queue.shift();if(t.controller.signal.aborted){t.resolve('');continue}running++;
  const request=(url,options)=>{if(t.controller.signal.aborted)throw Error('Cancelled');t.attempt++;return fetch(url,{...options,signal:AbortSignal.any([t.controller.signal,options.signal])})};
  void (async()=>{
   let data='',fromLocal=false;
   note('lookup','lookups','started');
   if(local)try{
    const blob=await local(t.p,AbortSignal.any([t.controller.signal,AbortSignal.timeout(4500)]));
    if(blob){data=await decoded(blob);fromLocal=true;note('local','local')}
   }catch{traceNote('art.local',{result:'failed'})}
   if(!data&&enabled&&t.remote&&generation===t.generation)try{
    const blob=await fetchPublicSprite(t.remote,request);data=await decoded(blob);note('remote','remote');
   }catch{traceNote('art.remote',{result:'failed'})}
   if(generation===t.generation){
    counts.retried+=Math.max(0,t.attempt-1);
    if(!data){note('fallback','fallback','failed');if(!t.remote)note('unsupported','unresolved','blocked')}
    if(data){if(cached.size>=96)cached.delete(cached.keys().next().value);cached.set(t.path,{data,local:fromLocal,until:Infinity});counts.loaded++}
    else {if(cached.size>=96)cached.delete(cached.keys().next().value);cached.set(t.path,{data:'',until:Date.now()+45000});counts.failed++}
    report();
   }
   t.resolve(generation===t.generation?data:'');
  })().finally(()=>{running--;if(tasks.get(t.path)===t)tasks.delete(t.path);drain()});
 }
}
function preview(p){
 const path=JSON.stringify([p.name,p.formLabel,p.shiny,p.female===true]);
 const remote=privateBaseVariant(p)?.path;
 const prior=cached.get(path);
 if(prior&&prior.until>Date.now())return Promise.resolve(prior.data);
 if(tasks.has(path))return tasks.get(path).promise;
 if(queue.length>=96){note('fallback','fallback','waiting');return Promise.resolve('')}
 let resolve;const promise=new Promise(r=>{resolve=r});
 const t={p:{name:p.name,formLabel:p.formLabel,shiny:p.shiny,female:p.female===true},remote,path,promise,resolve,generation,controller:new AbortController(),attempt:0};tasks.set(path,t);queue.push(t);drain();return promise;
}
export function privateSpriteElement(p){
 const image=p?.image||'';
 if(!image&&!candidate(p))return null;
 const img=document.createElement('img');
 img.alt=image?'':'Looking for private artwork';img.referrerPolicy='no-referrer';img.loading='lazy';img.decoding='async';img.draggable=false;
 img.addEventListener('error',()=>{if(img.src!==fallback){note('decode','decodeFailed','failed');img.alt='Artwork unavailable';img.src=fallback}});
 img.addEventListener('load',()=>{if(img.src!==fallback&&img.isConnected){img.dataset.artReady='true';note('render','rendered')}});
 img.src=image||fallback;
 if(image)return img;
 const load=async(attempt=0)=>{
  if(!img.isConnected)return;
  const current=generation;
  const data=await preview(p);
  if(!img.isConnected)return;
  // A library refresh aborts old resolver work. The intersection observer has
  // already fired, so explicitly retry this still-mounted tile, at most twice.
  if(generation!==current){if(attempt<2)await load(attempt+1);return;}
  if(data){
   img.alt=cached.get(JSON.stringify([p.name,p.formLabel,p.shiny,p.female===true]))?.local?'Private local artwork':'Base species preview, not exact game artwork';
   img.src=data;
  }else{
   img.alt=img.title=privateBaseVariant(p)?'No matching local sprite. Check the public preview option or reload artwork.':'No verified artwork for this species and form.';
  }
 };
 if(typeof IntersectionObserver==='function'){
  let requested=false;
  const start=()=>{if(requested||!img.isConnected)return;requested=true;observer.disconnect();void load()};
  const observer=new IntersectionObserver(([entry])=>{if(entry?.isIntersecting)start()},{rootMargin:'100px'});
  observer.observe(img);
  // A newly appended tile can be visibly laid out without an observer
  // notification (window swaps and detached-to-mounted transitions).
  const visible=()=>{
   if(requested||!img.isConnected||!img.getBoundingClientRect)return;
   const r=img.getBoundingClientRect(),root=document.documentElement;
   if(root&&r.width>0&&r.height>0&&r.left<root.clientWidth&&r.right>0&&r.top<root.clientHeight&&r.bottom>0)start();
  };
  queueMicrotask(visible);
  if(typeof requestAnimationFrame==='function')requestAnimationFrame(visible);
 }else queueMicrotask(()=>void load());
 return img;
}
