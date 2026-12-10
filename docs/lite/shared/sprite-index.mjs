// Browser-safe catalog routines mirrored from sprite-library.js; parity checked in CI.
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

export {buildIndex,searchIndex,indexFolder};
