import {importAssetPack,cleanComponents,MAX_COMPONENTS,bundledAssets,libraryAssets,mergePersonalAssets} from './components.mjs';
const KEY='kappadex-vector-library-v1';
export function mountComponents(api){
 const $=id=>document.getElementById(id),root=$('component-catalog'),list=$('component-list'),file=$('component-file'),search=$('component-search'),status=$('component-status');
 let assets=[],favorite=new Set(),only=false;
 try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved){assets=Array.isArray(saved.pack?.assets)&&saved.pack.assets.length===0?[]:importAssetPack(saved.pack);favorite=new Set((Array.isArray(saved.favorite)?saved.favorite:[]).filter(x=>libraryAssets(assets).some(a=>a.id===x)))}}catch{}
 function report(note=''){const n=libraryAssets(assets).length;status.textContent=n+' available · '+bundledAssets().length+' built-in · '+assets.length+' personal'+(note?' · '+note:'')}
 function save(){try{localStorage.setItem(KEY,JSON.stringify({pack:{format:'kappadex-vector-pack',version:1,assets},favorite:[...favorite]}));return true}catch{return false}}
 function el(tag,txt){const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;return e}
 function btn(txt,fn){const b=el('button',txt);b.type='button';b.onclick=fn;return b}
 function change(fn){api.mutateDesign(s=>{const c=cleanComponents(s.decor.components);fn(c);s.decor.components=cleanComponents(c)});sync()}
 function icon(a){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');for(const [k,v] of Object.entries({viewBox:'0 0 24 24',width:'24',height:'24',fill:'none',stroke:'currentColor','stroke-width':'2','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(k,v);for(const d of a.paths){const p=document.createElementNS(ns,'path');p.setAttribute('d',d);svg.append(p)}return svg}
 function catalog(){
  const q=search.value.trim().toLowerCase(),visible=libraryAssets(assets).filter(a=>(!only||favorite.has(a.id))&&(a.name+' '+a.id).toLowerCase().includes(q));
  root.replaceChildren();
  for(const a of visible){const card=el('div');card.className='component-card';const add=btn(a.name,()=>{if(cleanComponents(api.get().decor.components).length>=MAX_COMPONENTS){api.notify('Composition is limited to '+MAX_COMPONENTS+' components');return}change(c=>c.push({asset:a,x:4,y:120+c.length*40,size:24,color:'accent',opacity:100}));});add.prepend(icon(a));add.title='Add '+a.name+' to draft';const fav=btn(favorite.has(a.id)?'★':'☆',()=>{if(favorite.has(a.id))favorite.delete(a.id);else favorite.add(a.id);if(!save())api.notify('Library could not be saved locally');catalog()});fav.setAttribute('aria-label','Favorite '+a.name);fav.setAttribute('aria-pressed',String(favorite.has(a.id)));card.append(add,fav);root.append(card)}
  if(!visible.length)root.append(el('p','No matching graphics.'));
 }
 function sync(){
  const focused=document.activeElement?.dataset?.componentField;
  list.replaceChildren();
  cleanComponents(api.get().decor.components).forEach((c,i)=>{
   const card=el('fieldset');card.className='component-placed';card.append(el('legend',c.asset.name));
   const row=el('div');row.className='fields';
   for(const [key,label,max] of [['x','X',1920-c.size],['y','Y',1080-c.size],['size','Size',320],['opacity','Opacity %',100]]){
    const lab=el('label',label),input=el('input');input.type='number';input.min=key==='size'?'16':'0';input.max=String(max);input.value=String(c[key]);input.dataset.componentField=i+':'+key;input.onchange=()=>change(items=>{items[i][key]=Number(input.value)});lab.append(input);row.append(lab)}
   card.append(row);
   const color=el('input');color.type='color';color.value=c.color==='accent'?api.get().theme.accent:c.color;const lab=el('label','Custom stroke');lab.append(color);color.onchange=()=>change(items=>items[i].color=color.value);card.append(lab);
   const actions=el('div');actions.className='actions';actions.append(btn('Use theme accent',()=>change(items=>items[i].color='accent')),btn('Duplicate',()=>{if(cleanComponents(api.get().decor.components).length<MAX_COMPONENTS)change(items=>items.splice(i+1,0,{...items[i],x:items[i].x+16,y:items[i].y+16}));else api.notify('Component limit reached')}),btn('Remove',()=>change(items=>items.splice(i,1))));card.append(actions);list.append(card)
  });
  if(!list.children.length)list.append(el('p','No placed graphics.'));
  if(focused)list.querySelector('[data-component-field="'+focused+'"]')?.focus({preventScroll:true});
 }
 search.oninput=catalog;$('component-favorites').onchange=e=>{only=e.target.checked;catalog()};
 file.onchange=async()=>{try{const f=file.files[0];if(!f)return;if(f.size>512000)throw Error('Pack exceeds 512 KB');const incoming=importAssetPack(JSON.parse(await f.text()));assets=mergePersonalAssets(assets,incoming);report(save()?'personal library saved':'session only; local storage unavailable');catalog()}catch(e){status.textContent=e.message}finally{file.value=''}};
 $('component-clear-library').onclick=()=>{if(!confirm('Clear imported graphics? Built-in graphics and placed project graphics remain intact.'))return;assets=[];const ids=new Set(bundledAssets().map(a=>a.id));favorite=new Set([...favorite].filter(id=>ids.has(id)));report(save()?'personal graphics cleared':'session only; local storage unavailable');catalog()};
 report();catalog();sync();return {sync};
}
