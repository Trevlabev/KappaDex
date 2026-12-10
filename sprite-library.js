/* KappaDex local sprite library; no network or bundled artwork. */
(()=>{
function buildIndex(catalog,files) {
  if(!catalog || catalog.schema!==1 || !Array.isArray(catalog.species) || !Array.isArray(catalog.sprites) || catalog.species.length>5000 || catalog.sprites.length>50000) throw Error("Unsupported KappaDex catalog.");
  const sourceClass=typeof catalog.source==="string"&&/rejuvenation/i.test(catalog.source)?"fan-game-unverified":"user-library-unverified";
  const byId=new Map();
  for(const row of catalog.species){
    if(!row || typeof row.id!=="string" || !/^[a-z0-9_-]{1,80}$/.test(row.id) || byId.has(row.id)) continue;
    byId.set(row.id,{id:row.id,name:typeof row.display_name==="string" ? row.display_name.slice(0,100):row.id,variants:[]});
  }
  const seen=new Set();
  for(const row of catalog.sprites){
    if(!row || !["battle-sprite","egg-sprite"].includes(row.kind) || !byId.has(row.species) || typeof row.path!=="string" || seen.has(row.path)) continue;
    const match=/^library\/(battle|egg)\/([a-z0-9_-]+)\/([a-z0-9_-]+)\/([a-z0-9_-]+)\.png$/.exec(row.path);
    if(!match || match[2]!==row.species || match[1] !== (row.kind==="battle-sprite"?"battle":"egg") || !files.has(row.path)) continue;
    const file=files.get(row.path);if(!file || !Number.isFinite(file.size) || file.size<=0 || file.size>1048576)continue;
    seen.add(row.path);
    const form=Number.isSafeInteger(row.form_index)&&row.form_index>=0?row.form_index:"?";
    const palette=row.palette==="shiny"?"Shiny":row.palette==="normal"?"Normal":"Unknown palette";
    const pose=row.kind==="egg-sprite"?"Egg":row.pose==="front"?"Front":row.pose==="back"?"Back":"Unknown pose";
    const variant={path:row.path,label:`Form ${form}${row.female_variant===true?" · Female":""} · ${pose} · ${palette}`,kind:row.kind,formIndex:form,palette,pose,sourceClass,artFrames:row.frame_count===2&&row.frame_layout==="horizontal"?2:1,preferredShiny:row.kind==="battle-sprite"&&form===0&&row.female_variant!==true&&row.pose==="front"&&row.palette==="shiny",preferred:row.kind==="battle-sprite"&&form===0&&row.female_variant!==true&&row.pose==="front"&&row.palette==="normal"};
    byId.get(row.species).variants.push(variant);
  }
  const species=[...byId.values()].filter(s=>s.variants.length).sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
  for(const s of species)s.variants.sort((a,b)=>Number(b.preferred)-Number(a.preferred)||a.label.localeCompare(b.label,undefined,{numeric:true})||a.path.localeCompare(b.path));
  if(!species.length)throw Error("No supported sprites found. Choose the extracted folder containing catalog.json and library/.");
  return {species,variantCount:seen.size,sourceClass};
}

function searchIndex(index,query,limit=60){
  const clean=x=>String(x).toLowerCase().replace(/[^a-z0-9]/g,"");
  const q=clean(query);if(q.length<2)return [];
  return index.species.filter(s=>clean(s.name).includes(q)||clean(s.id).includes(q)).sort((a,b)=>Number(clean(b.id)===q)-Number(clean(a.id)===q)||Number(clean(b.name).startsWith(q))-Number(clean(a.name).startsWith(q))||a.name.localeCompare(b.name)).slice(0,limit);
}

function indexFolder(list){
  const all=Array.from(list);
  const catalogs=all.filter(f=>/(^|\/)catalog\.json$/.test(f.webkitRelativePath||""));
  if(catalogs.length!==1)throw Error("Select exactly one extracted sprite library folder containing catalog.json.");
  const catalog=catalogs[0];if(catalog.size>16000000)throw Error("Catalog exceeds 16 MB.");
  const prefix=catalog.webkitRelativePath.slice(0,-"catalog.json".length),files=new Map();
  for(const f of all){const p=f.webkitRelativePath||"";if(p.startsWith(prefix+"library/"))files.set(p.slice(prefix.length),f);}
  return {catalog,files};
}

function mount(){
  const by=id=>document.getElementById(id);
  const form=by("kd-controls"),stage=by("kd-stage"),folder=by("kd-sprite-folder"),status=by("kd-sprite-status"),query=by("kd-sprite-search"),species=by("kd-sprite-species"),variant=by("kd-sprite-variant"),slot=by("kd-sprite-slot"),assign=by("kd-sprite-assign"),clear=by("kd-sprite-clear"),art=by("kd-sprite-art");
  if(!form||!stage||!folder||!status||!query||!species||!variant||!slot||!assign||!clear||!art)return;
  const inputs=[...form.querySelectorAll("[data-party-input]")],names=[...stage.querySelectorAll("[data-party-name]")];
  const cards=names.map(n=>n.parentElement);
  const slots=cards.map(card=>{const img=document.createElement("img");img.className="kd-party-sprite";img.alt="";img.hidden=true;card.insertBefore(img,card.querySelector("strong"));return {img,url:"",name:""};});
  let index=null,files=new Map(),results=[],previewUrl="",generation=0;
  function announce(s){status.textContent=s;}
  function optionList(el,rows,empty){el.replaceChildren();if(!rows.length){const o=document.createElement("option");o.value="";o.textContent=empty;el.append(o);}else for(const [value,label] of rows){const o=document.createElement("option");o.value=value;o.textContent=label;el.append(o);}el.disabled=!rows.length;}
  function dropPreview(){if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl="";art.removeAttribute("src");art.hidden=true;assign.disabled=true;}
  function dropSlot(i){const s=slots[i];if(!s)return;if(s.url)URL.revokeObjectURL(s.url);s.url="";s.name="";s.img.removeAttribute("src");s.img.hidden=true;s.img.alt="";cards[i].classList.remove("has-sprite");}
  function showVariant(){dropPreview();const s=results.find(x=>x.id===species.value),v=s?.variants.find(x=>x.path===variant.value),f=v&&files.get(v.path);if(!f)return;previewUrl=URL.createObjectURL(f);art.src=previewUrl;art.alt=s.name+" · "+v.label;art.hidden=false;assign.disabled=false;}
  function showSpecies(){const s=results.find(x=>x.id===species.value);optionList(variant,s?s.variants.map(x=>[x.path,x.label]):[],"Choose a species");showVariant();}
  function updateSearch(){results=index?searchIndex(index,query.value):[];optionList(species,results.map(s=>[s.id,s.name]),"Type at least two letters");showSpecies();}
  folder.addEventListener("change",async()=>{const gen=++generation;try{const picked=indexFolder(folder.files);const data=JSON.parse(await picked.catalog.text());const next=buildIndex(data,picked.files);if(gen!==generation)return;index=next;files=picked.files;query.disabled=false;query.value="";updateSearch();announce(`Rejuvenation library loaded locally: ${next.species.length.toLocaleString()} species, ${next.variantCount.toLocaleString()} battle/egg sprites. Search a Pokémon you already know.`);}catch(e){if(gen===generation)announce("Import failed: "+e.message);}finally{if(gen===generation)folder.value="";}});
  query.addEventListener("input",updateSearch);species.addEventListener("change",showSpecies);variant.addEventListener("change",showVariant);
  art.addEventListener("error",()=>{assign.disabled=true;announce("This sprite could not be decoded.");});
  assign.addEventListener("click",()=>{const i=Number(slot.value),s=results.find(x=>x.id===species.value),v=s?.variants.find(x=>x.path===variant.value),f=v&&files.get(v.path);if(!slots[i]||!f)return;dropSlot(i);const item=slots[i];item.url=URL.createObjectURL(f);inputs[i].value=s.name.slice(0,24);item.name=inputs[i].value;item.img.src=item.url;item.img.alt=s.name+" · "+v.label;item.img.hidden=false;cards[i].classList.add("has-sprite");inputs[i].dispatchEvent(new Event("input",{bubbles:true}));announce(`Assigned ${s.name} to slot ${i+1}. Preview only.`);});
  clear.addEventListener("click",()=>{dropSlot(Number(slot.value));announce("Sprite removed. Party name retained.");});
  inputs.forEach((input,i)=>input.addEventListener("input",()=>{if(slots[i].url&&slots[i].name!==input.value)dropSlot(i);}));
  form.addEventListener("reset",()=>{slots.forEach((_,i)=>dropSlot(i));setTimeout(()=>{query.value="";updateSearch();},0);});
  window.addEventListener("pagehide",e=>{if(!e.persisted){dropPreview();slots.forEach((_,i)=>dropSlot(i));}});
}
if(typeof module!=="undefined"&&module.exports){module.exports={buildIndex,searchIndex,indexFolder};}else{mount();}
})();
