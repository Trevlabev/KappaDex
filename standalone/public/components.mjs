// Data-only vector components. Never render imported SVG markup, URLs or attributes.
export const MAX_ASSETS=64,MAX_COMPONENTS=12;
const pathPattern=/^[Mm][MmZzLlHhVvCcSsQqTtAa0-9eE+.,\s-]*$/;
const hex=/^#[0-9a-f]{6}$/i;
const text=(x,n)=>typeof x==='string'?x.slice(0,n):'';
const num=(x,f,min,max)=>typeof x==='number'&&Number.isFinite(x)?Math.max(min,Math.min(max,Math.round(x))):f;
export function cleanAsset(a){
 if(!a||typeof a.id!=='string'||!/^[a-z0-9][a-z0-9_-]{0,79}$/.test(a.id)||!Array.isArray(a.paths)||a.paths.length<1||a.paths.length>24)return null;
 if(a.paths.some(p=>typeof p!=='string'||p.length>1200||!pathPattern.test(p)))return null;
 const name=text(a.name,80).trim(),license=text(a.license,4096).trim(),source=text(a.source,300).trim();
 if(!name||!license||!source)return null;
 return {id:a.id,name,paths:[...a.paths],license,source};
}
export function importAssetPack(p){
 if(!p||p.format!=='kappadex-vector-pack'||p.version!==1||!Array.isArray(p.assets)||p.assets.length<1||p.assets.length>MAX_ASSETS)throw Error('Invalid or oversized vector pack');
 const assets=p.assets.map(cleanAsset);
 if(assets.some(a=>!a)||new Set(assets.map(a=>a.id)).size!==assets.length)throw Error('Invalid vector asset or duplicate ID');
 return assets;
}
export function cleanComponents(value){
 return (Array.isArray(value)?value.slice(0,MAX_COMPONENTS):[]).flatMap(c=>{
  const asset=cleanAsset(c?.asset);if(!asset)return [];
  const size=num(c.size,48,16,320);
  return [{asset,x:num(c.x,48,0,1920-size),y:num(c.y,48,0,1080-size),size,color:hex.test(c.color||'')?c.color.toLowerCase():'accent',opacity:num(c.opacity,100,0,100)}];
 });
}
export function componentMarkup(value,accent){
 const fallback=hex.test(accent||'')?accent:'#ffffff';
 return cleanComponents(value).map((c,i)=>`<svg data-component="${i}" x="${c.x}" y="${c.y}" width="${c.size}" height="${c.size}" viewBox="0 0 24 24" opacity="${c.opacity/100}" fill="none" stroke="${c.color==='accent'?fallback:c.color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${c.asset.paths.map(d=>'<path d="'+d+'"/>').join('')}</svg>`).join('');
}
