import {parseObservation,compareObservation,OBSERVATION_LIMIT} from './game-observation.mjs';
import {referenceTypes} from './species-reference.mjs';
export function mountLinkTools({root,getParty}){
 const find=id=>root.querySelector('#'+id),file=find('kd-ironmon-file'),status=find('kd-ironmon-status'),results=find('kd-ironmon-results'),refresh=find('kd-ironmon-compare');let current=null,token=0;
 find('kd-ironmon-bridge').href=new URL('./kappalink-ironmon.lua',import.meta.url).href;find('kd-ironmon-guide').href=new URL('./kappalink-ironmon.txt',import.meta.url).href;
 const render=()=>{results.replaceChildren();refresh.disabled=!current;if(!current)return;
  const title=document.createElement('p');title.textContent=current.source+' · '+current.game+' · '+current.version;results.append(title);
  for(const r of compareObservation(current,getParty())){const article=document.createElement('article'),heading=document.createElement('strong'),detail=document.createElement('p');heading.textContent='Slot '+r.slot+' — '+(r.observed?.egg?'Egg':r.observed?.name||'Empty');detail.textContent=(r.current?'Current: '+r.current.name+(r.current.level?' Lv '+r.current.level:''):'Current: empty')+' · '+r.status;
   if(r.observed&&!r.observed.egg){const p=r.observed;detail.textContent+=' · Observed Lv '+p.level+(p.shiny?' · Shiny':'');if(p.nationalDex!==null){const types=referenceTypes(p.nationalDex);if(types)detail.textContent+=' · National Dex #'+p.nationalDex+' · modern base-species reference: '+types.join(' / ')}}article.append(heading,detail);results.append(article)}
  status.textContent='Private comparison only. No saved party, capture history, or broadcast was changed.';
 };
 file.addEventListener('change',async()=>{const selected=file.files?.[0],mine=++token;current=null;results.replaceChildren();refresh.disabled=true;try{if(!selected)return;if(selected.size>OBSERVATION_LIMIT)throw Error('Observation exceeds 32 KiB');const raw=await selected.text();if(mine!==token)return;current=parseObservation(raw);render()}catch(e){if(mine===token){current=null;status.textContent='Not imported: '+e.message}}finally{if(mine===token)file.value=''}});
 const dex=find('kd-ironmon-dex'),dexResult=find('kd-ironmon-dex-result');dex.addEventListener('input',()=>{const types=dex.value!==''?referenceTypes(Number(dex.value)):null;dexResult.textContent=types?'Modern base-species reference: '+types.join(' / '):dex.value?'Enter a National Dex number from 1 to 1025.':''});
 refresh.addEventListener('click',render);find('kd-ironmon-clear').addEventListener('click',()=>{token++;current=null;file.value='';results.replaceChildren();refresh.disabled=true;status.textContent='No observation loaded.'});
}
