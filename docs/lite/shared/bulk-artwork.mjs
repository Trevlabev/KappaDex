import {artworkSubject,privateArtworkKey} from './private-sprite-preview.mjs';
import {cleanPokemon} from './model.mjs';

export function bulkArtworkSubject(p,evidence){
 if(!p?.instanceId||!p.name||p.image||p.name==='Egg'||evidence?.egg||evidence?.unresolvedIdentity)return null;
 const subject=artworkSubject(p,{evidence,presentation:'party'});
 if(!subject?.name||subject.name==='Egg'||!subject.formLabel&&evidence)return null;
 return {...subject,formLabel:subject.formLabel||'Base'};
}
function fingerprints(p,evidence){
 const s=bulkArtworkSubject(p,evidence);
 return s?[s,privateArtworkKey(s)]:[];
}
export async function resolveBulkArtwork(draft,{evidence=()=>null,resolve,valid=()=>true,onProgress=()=>{}}){
 const groups=new Map(),rows=[];
 for(const p of [...draft.party,...draft.pc]){
  const [subject,key]=fingerprints(p,evidence(draft,p?.instanceId));
  if(!key)continue;
  if(!groups.has(key))groups.set(key,subject);
  rows.push([p.instanceId,key]);
 }
 const pending=[...groups],byKey=new Map();
 let cursor=0,done=0;
 await Promise.all(Array.from({length:Math.min(4,pending.length)},async()=>{
  while(valid()&&cursor<pending.length){
   const [key,subject]=pending[cursor++];
   try{const art=await resolve(subject);if(art?.image){
    const {image,artSource,artFrames}=cleanPokemon(art);
    if(image)byKey.set(key,{image,artSource,artFrames});
   }}catch{/* Missing artwork leaves the original record unchanged. */}
   onProgress(++done,pending.length);
  }
 }));
 return {eligible:rows.length,rows:new Map(rows.flatMap(([id,key])=>byKey.has(key)?[[id,{key,art:byKey.get(key)}]]:[]))};
}
export function fillArtworkDraft(draft,planned,evidence=()=>null){
 let count=0;
 const apply=p=>{
  const found=planned.rows.get(p?.instanceId);
  if(!found||fingerprints(p,evidence(draft,p.instanceId))[1]!==found.key)return p;
  count++;
  return {...p,...found.art};
 };
 const party=draft.party.map(apply),pc=draft.pc.map(apply);
 return {count,draft:count?{...draft,party,pc}:draft};
}
