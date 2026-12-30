import {aweArtwork} from './conduit-presentation.mjs';
import {crc32} from './motion-package.mjs';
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
 return {...member,name:evidence.sourceSpecies,formLabel,...(typeof evidence.sourceFemale==='boolean'?{female:evidence.sourceFemale}:{})};
}
// One subject contract for individual cards and presentation surfaces.
// Live observation is accepted only from the adapter's already-matched slot.
export function artworkSubject(member,{evidence,observation,presentation}={}){
 if(!member)return null;
 if(member.awe)return {...member,...(presentation?{presentation}:{})};
 const role=presentation?{presentation}:{};
 if(member.image)return {...member,...role};
 if(evidence?.unresolvedIdentity===true&&evidence.id===member.instanceId)return {...member,formLabel:'',artIdentityUnresolved:true,...role};
 if(member.name==='Egg'||evidence?.egg===true)return {...member,name:'Egg',formLabel:'',...role};
 if(observation&&!observation.egg&&typeof observation.species==='string'&&/^[A-Za-z0-9_-]{1,48}$/.test(observation.species)&&
    Number.isSafeInteger(observation.form)&&observation.form>=0&&observation.form<=255){
  return {...member, name:observation.species,formLabel:'Source form '+observation.form,shiny:observation.shiny===true,female:observation.female===true,...role};
 }
 return {...privateArtworkIdentity(member,evidence),...role};
}
// Only artwork-relevant identity fields participate in the private preview cache.
export function privateArtworkKey(p){return p&&!p.image?JSON.stringify([p.name,p.formLabel,p.shiny===true,p.female===true,p.presentation||'']):'';}
export function privateBaseVariant(p){
 if(!p||p.awe||p.image||!p.name||p.artIdentityUnresolved||p.name==='Egg'||!['','Source form 0','Base','Normal'].includes(p.formLabel||''))return null;
 const s=index.get(key(p.name));return s?.variants.find(v=>p.shiny?v.preferredShiny:v.preferred)??null;
}
const candidate=p=>!!(!p?.awe&&p?.name&&p.name!=='Egg'&&!p.image&&!p.artIdentityUnresolved&&(enabled||local));
export const privateSpritePreview=p=>aweArtwork(p)||(candidate(p)?fallback:'');
export function exactLocalSprite(results,p){
 const exact=results?.filter(row=>[row.name,row.id].some(x=>key(x)===key(p.name)));
 if(exact?.length!==1)return null;
 const source=/^Source form (0|[1-9]\d*)$/.exec(p.formLabel);
 const form=source?Number(source[1]):['Base','Normal'].includes(p.formLabel)?0:null;
 if(form===null)return null;
 const [row]=exact;
 const matches=row.variants.filter(v=>v.kind==='battle-sprite'&&v.pose==='Front'&&v.palette===(p.shiny?'Shiny':'Normal')&&v.formIndex===form&&[1,2].includes(v.artFrames)&&!v.path.startsWith('public:'));
 const female=matches.filter(v=>v.label.includes('Female')),standard=matches.filter(v=>!v.label.includes('Female'));
 const eligible=p.female===true&&female.length?female:standard;
 return eligible.length===1?eligible[0]:null;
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
 const path=privateArtworkKey(p);
 const remote=privateBaseVariant(p)?.path;
 const prior=cached.get(path);
 if(prior&&prior.until>Date.now())return Promise.resolve(prior.data);
 if(tasks.has(path))return tasks.get(path).promise;
 if(queue.length>=96){note('fallback','fallback','waiting');return Promise.resolve('')}
 let resolve;const promise=new Promise(r=>{resolve=r});
 const t={p:{name:p.name,formLabel:p.formLabel,shiny:p.shiny,female:p.female===true,presentation:p.presentation},remote,path,promise,resolve,generation,controller:new AbortController(),attempt:0};tasks.set(path,t);queue.push(t);drain();return promise;
}
export function privateSpriteElement(p){
 const image=aweArtwork(p)||'';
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
   img.alt=cached.get(privateArtworkKey(p))?.local?'Private local artwork':'Base species preview, not exact game artwork';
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


export function visibleSpriteBounds(bytes,width,height){
 let left=width,top=height,right=-1,bottom=-1;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(bytes[(y*width+x)*4+3]){
  left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom);
 }
 return right<0?null:{x:left,y:top,width:right-left+1,height:bottom-top+1};
}
export const spriteDisplaySide=(w,h,b)=>Math.min(Math.max(w,h),Math.ceil(Math.max(Math.max(w,h)*.65,Math.max(b.width,b.height)*1.12)));

export function spriteLayout(width,height,bounds){
 return {side:spriteDisplaySide(width,height,bounds),width:bounds.width,height:bounds.height};
}
export function catalogFramesForAssignment(variant){
 return {prepare:variant?.artFrames===2||variant?.kind==='battle-sprite',persistedFrames:1};
}
export async function normalizeStaticSprite(blob,crop=null){
 const bitmap=crop?await createImageBitmap(blob,crop.x,crop.y,crop.width,crop.height):await createImageBitmap(blob);
 try{
  const {width:w,height:h}=bitmap;
  if(!w||!h||w>2048||h>2048)return null;
  const source=document.createElement('canvas');source.width=w;source.height=h;
  const ctx=source.getContext('2d',{willReadFrequently:true});ctx.drawImage(bitmap,0,0);
  const b=visibleSpriteBounds(ctx.getImageData(0,0,w,h).data,w,h);
  if(!b)return null;
  const {side}=spriteLayout(w,h,b),out=document.createElement('canvas');
  out.width=out.height=Math.min(side,256);
  const scale=out.width/side,ox=Math.round((side-b.width)*scale/2),oy=Math.round((side-b.height-Math.floor((side-b.height)*.08))*scale);
  const c=out.getContext('2d');c.imageSmoothingEnabled=false;
  c.drawImage(source,b.x,b.y,b.width,b.height,ox,oy,Math.max(1,Math.round(b.width*scale)),Math.max(1,Math.round(b.height*scale)));
  return await new Promise(resolve=>out.toBlob(resolve,'image/png'));
 }finally{bitmap.close()}
}
// Reuse the bounded local artwork resolver for overlaid party members only.
export async function localPartySprite(p){
 if(p.image||!candidate(p)||!local)return '';
 const current=generation,path=privateArtworkKey(p);
 const data=await preview(p),entry=cached.get(path);
 return generation===current&&entry?.local&&data?.length<=450000?data:'';
}


const concatBytes=(...parts)=>{
 const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let offset=0;
 for(const p of parts){out.set(p,offset);offset+=p.length}
 return out;
};
function pngChunk(type,data){
 const out=new Uint8Array(data.length+12),view=new DataView(out.buffer);
 view.setUint32(0,data.length);out.set(new TextEncoder().encode(type),4);out.set(data,8);
 view.setUint32(out.length-4,crc32(out.subarray(4,out.length-4)));return out;
}
function pngFrame(bytes){
 if(bytes.length>262144||bytes.length<45||[137,80,78,71,13,10,26,10].some((v,i)=>bytes[i]!==v))throw Error('Invalid sprite PNG');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const data=[];let header;
 for(let i=8;i+12<=bytes.length;){
  const len=view.getUint32(i),end=i+12+len;if(end>bytes.length)throw Error('Invalid sprite PNG chunk');
  const kind=String.fromCharCode(...bytes.subarray(i+4,i+8));
  if(kind==='IHDR'&&i===8&&len===13)header=bytes.subarray(i+8,i+21);
  if(kind==='IDAT')data.push(bytes.subarray(i+8,i+8+len));
  if(kind==='IEND')break;
  i=end;
 }
 if(!header||!data.length||header[8]!==8||![2,6].includes(header[9]))throw Error('Unsupported sprite PNG frame');
 return {header,data:concatBytes(...data)};
}
export function combineSpriteFrames(first,second){
 const a=pngFrame(first),b=pngFrame(second);
 if(a.header.some((v,i)=>b.header[i]!==v))throw Error('Sprite frame mismatch');
 const size=new DataView(a.header.buffer,a.header.byteOffset,a.header.byteLength),w=size.getUint32(0),h=size.getUint32(4);
 if(w<1||h<1||w>256||h>256)throw Error('Sprite size out of range');
 const info=new Uint8Array(8);new DataView(info.buffer).setUint32(0,2);
 function control(seq){
  const out=new Uint8Array(26),view=new DataView(out.buffer);
  view.setUint32(0,seq);view.setUint32(4,w);view.setUint32(8,h);view.setUint16(20,350);view.setUint16(22,1000);return out;
 }
 const seq=Uint8Array.of(0,0,0,2);
 return concatBytes(first.subarray(0,8),pngChunk('IHDR',a.header),pngChunk('acTL',info),
  pngChunk('fcTL',control(0)),pngChunk('IDAT',a.data),pngChunk('fcTL',control(1)),pngChunk('fdAT',concatBytes(seq,b.data)),pngChunk('IEND',new Uint8Array()));
}
// Never infer frame slicing from dimensions alone: callers must have verified
// exact native geometry or explicit two-horizontal-frame catalog metadata.
export async function animateNativeIcon(blob,crop,reduceMotion=false){
 return crop.width===128&&crop.height===64?prepareTwoFrames(blob,crop,reduceMotion):null;
}
function pngAnimation(bytes){
 if(bytes.length<45||[137,80,78,71,13,10,26,10].some((v,i)=>bytes[i]!==v))return false;
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 for(let i=8;i+12<=bytes.length;){
  const len=view.getUint32(i),end=i+12+len;if(end>bytes.length)return false;
  const kind=String.fromCharCode(...bytes.subarray(i+4,i+8));
  if(kind==='acTL'&&len===8)return view.getUint32(i+8)>1&&view.getUint32(i+8)<=120;
  if(kind==='IDAT'||kind==='IEND')break;
  i=end;
 }
 return false;
}
export async function prepareCatalogSprite(blob,frames,reduceMotion=false){
 if(!blob||blob.type!=='image/png'||blob.size>1048576)return null;
 const source=await createImageBitmap(blob);
 const width=source.width,height=source.height;source.close();
 if(!width||!height||width>2048||height>2048)return null;
 if(frames===2){
  if(width%2!==0)return null;
  return prepareTwoFrames(blob,{x:0,y:0,width,height},reduceMotion);
 }
 if(!reduceMotion&&pngAnimation(new Uint8Array(await blob.arrayBuffer())))return blob;
 return normalizeStaticSprite(blob);
}
async function prepareTwoFrames(blob,crop,reduceMotion){
 const {x,y,width,height}=crop,w0=width/2,h0=height;
 if(!Number.isSafeInteger(w0)||w0<1||h0<1||width>2048||height>2048)return null;
 if(reduceMotion)return normalizeStaticSprite(blob,{x,y,width:w0,height:h0});
 const sheet=await createImageBitmap(blob,x,y,width,height);
 try{
  const images=[],bounds=[];
  for(let i=0;i<2;i++){
   const c=document.createElement('canvas');c.width=w0;c.height=h0;
   const ctx=c.getContext('2d',{willReadFrequently:true});
   ctx.drawImage(sheet,i*w0,0,w0,h0,0,0,w0,h0);
   const b=visibleSpriteBounds(ctx.getImageData(0,0,w0,h0).data,w0,h0);
   if(!b)return null;
   images.push(c);bounds.push(b);
  }
  const left=Math.min(...bounds.map(b=>b.x)),top=Math.min(...bounds.map(b=>b.y));
  const w=Math.max(...bounds.map(b=>b.x+b.width))-left,h=Math.max(...bounds.map(b=>b.y+b.height))-top;
  const {side}=spriteLayout(w0,h0,{width:w,height:h}),size=Math.min(side,256),scale=size/side;
  const frames=[];
  for(const image of images){
   const c=document.createElement('canvas');c.width=c.height=size;
   const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;
   ctx.drawImage(image,left,top,w,h,Math.floor((side-w)*scale/2),Math.floor((side-h)*scale),Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)));
   const file=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
   if(!file)return null;
   frames.push(new Uint8Array(await file.arrayBuffer()));
  }
  return new Blob([combineSpriteFrames(...frames)],{type:'image/png'});
 }finally{sheet.close()}
}
