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

// Bundled Tabler broadcast graphics. Upstream MIT license and exact revision retained.
// Only path geometry is adapted; no executable SVG markup or external fetches.
const TABLER_REV='39628b9e7bed71aa7a75afb565faeadc6ce9c272';
const TABLER_LICENSE="MIT License\n\nCopyright (c) 2020-2026 Paweł Kuna\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the \"Software\"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.";
const TABLER_ROWS=[
["camera","Camera",["M5 7h1a2 2 0 0 0 2 -2a1 1 0 0 1 1 -1h6a1 1 0 0 1 1 1a2 2 0 0 0 2 2h1a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-9a2 2 0 0 1 2 -2","M9 13a3 3 0 1 0 6 0a3 3 0 0 0 -6 0"]],
["camera-off","Camera Off",["M8.297 4.289a.997 .997 0 0 1 .703 -.289h6a1 1 0 0 1 1 1a2 2 0 0 0 2 2h1a2 2 0 0 1 2 2v8m-1.187 2.828c-.249 .11 -.524 .172 -.813 .172h-14a2 2 0 0 1 -2 -2v-9a2 2 0 0 1 2 -2h1c.298 0 .58 -.065 .834 -.181","M10.422 10.448a3 3 0 1 0 4.15 4.098","M3 3l18 18"]],
["video","Video",["M15 10l4.553 -2.276a1 1 0 0 1 1.447 .894v6.764a1 1 0 0 1 -1.447 .894l-4.553 -2.276v-4","M3 8a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -8"]],
["microphone","Microphone",["M9 5a3 3 0 0 1 3 -3a3 3 0 0 1 3 3v5a3 3 0 0 1 -3 3a3 3 0 0 1 -3 -3l0 -5","M5 10a7 7 0 0 0 14 0","M8 21l8 0","M12 17l0 4"]],
["microphone-off","Microphone Off",["M3 3l18 18","M9 5a3 3 0 0 1 6 0v5a3 3 0 0 1 -.13 .874m-2 2a3 3 0 0 1 -3.87 -2.872v-1","M5 10a7 7 0 0 0 10.846 5.85m2 -2a6.967 6.967 0 0 0 1.152 -3.85","M8 21l8 0","M12 17l0 4"]],
["volume","Volume",["M15 8a5 5 0 0 1 0 8","M17.7 5a9 9 0 0 1 0 14","M6 15h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l3.5 -4.5a.8 .8 0 0 1 1.5 .5v14a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5"]],
["volume-off","Volume Off",["M15 8a5 5 0 0 1 1.912 4.934m-1.377 2.602a5 5 0 0 1 -.535 .464","M17.7 5a9 9 0 0 1 2.362 11.086m-1.676 2.299a9 9 0 0 1 -.686 .615","M9.069 5.054l.431 -.554a.8 .8 0 0 1 1.5 .5v2m0 4v8a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l1.294 -1.664","M3 3l18 18"]],
["headphones","Headphones",["M4 15a2 2 0 0 1 2 -2h1a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-1a2 2 0 0 1 -2 -2l0 -3","M15 15a2 2 0 0 1 2 -2h1a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-1a2 2 0 0 1 -2 -2l0 -3","M4 15v-3a8 8 0 0 1 16 0v3"]],
["music","Music",["M3 17a3 3 0 1 0 6 0a3 3 0 0 0 -6 0","M13 17a3 3 0 1 0 6 0a3 3 0 0 0 -6 0","M9 17v-13h10v13","M9 8h10"]],
["adjustments","Adjustments",["M4 10a2 2 0 1 0 4 0a2 2 0 0 0 -4 0","M6 4v4","M6 12v8","M10 16a2 2 0 1 0 4 0a2 2 0 0 0 -4 0","M12 4v10","M12 18v2","M16 7a2 2 0 1 0 4 0a2 2 0 0 0 -4 0","M18 4v1","M18 9v11"]],
["player-play","Player Play",["M7 4v16l13 -8l-13 -8"]],
["player-pause","Player Pause",["M6 6a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v12a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -12","M14 6a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v12a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -12"]],
["player-stop","Player Stop",["M5 7a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2l0 -10"]],
["broadcast","Broadcast",["M18.364 19.364a9 9 0 1 0 -12.728 0","M15.536 16.536a5 5 0 1 0 -7.072 0","M11 13a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"]],
["message-circle","Message Circle",["M3 20l1.3 -3.9c-2.324 -3.437 -1.426 -7.872 2.1 -10.374c3.526 -2.501 8.59 -2.296 11.845 .48c3.255 2.777 3.695 7.266 1.029 10.501c-2.666 3.235 -7.615 4.215 -11.574 2.293l-4.7 1"]],
["messages","Messages",["M21 14l-3 -3h-7a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1h9a1 1 0 0 1 1 1v10","M14 15v2a1 1 0 0 1 -1 1h-7l-3 3v-10a1 1 0 0 1 1 -1h2"]],
["users","Users",["M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0","M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2","M16 3.13a4 4 0 0 1 0 7.75","M21 21v-2a4 4 0 0 0 -3 -3.85"]],
["bell","Bell",["M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6","M9 17v1a3 3 0 0 0 6 0v-1"]],
["star","Star",["M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873l-6.158 -3.245"]],
["sparkles","Sparkles",["M16 18a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2m0 -12a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2m-7 12a6 6 0 0 1 6 -6a6 6 0 0 1 -6 -6a6 6 0 0 1 -6 6a6 6 0 0 1 6 6"]],
["trophy","Trophy",["M8 21l8 0","M12 17l0 4","M7 4l10 0","M17 4v8a5 5 0 0 1 -10 0v-8","M3 9a2 2 0 1 0 4 0a2 2 0 0 0 -4 0","M17 9a2 2 0 1 0 4 0a2 2 0 0 0 -4 0"]],
["flag","Flag",["M5 5a5 5 0 0 1 7 0a5 5 0 0 0 7 0v9a5 5 0 0 1 -7 0a5 5 0 0 0 -7 0v-9","M5 21v-7"]],
["clock","Clock",["M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0","M12 7v5l3 3"]],
["bolt","Bolt",["M13 3l0 7l6 0l-8 11l0 -7l-6 0l8 -11"]],
["heart","Heart",["M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 1 1 7.5 -6.566a5 5 0 1 1 7.5 6.572"]],
["shield","Shield",["M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3"]],
["layout-dashboard","Layout Dashboard",["M5 4h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1","M5 16h4a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-2a1 1 0 0 1 1 -1","M15 12h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1","M15 4h4a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-2a1 1 0 0 1 1 -1"]],
["layers-intersect","Layers Intersect",["M8 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -8","M4 10a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -8"]],
["crop","Crop",["M8 5v10a1 1 0 0 0 1 1h10","M5 8h10a1 1 0 0 1 1 1v10"]],
["chart-bar","Chart Bar",["M3 13a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -6","M15 9a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -10","M9 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -14","M4 20h14"]]
];
export function bundledAssets(){
 return importAssetPack({format:'kappadex-vector-pack',version:1,assets:TABLER_ROWS.map(([id,name,paths])=>({id:'tabler-'+id,name,paths,license:TABLER_LICENSE,source:'https://github.com/tabler/tabler-icons/blob/'+TABLER_REV+'/icons/outline/'+id+'.svg'}))});
}
// Personal entries already stored before this feature retain precedence on collision.
// Built-ins are not stored or counted against the personal pack quota.
export function libraryAssets(personal=[]){
 const merged=new Map(bundledAssets().map(a=>[a.id,a]));
 for(const a of personal){const clean=cleanAsset(a);if(clean)merged.set(clean.id,clean)}
 return [...merged.values()];
}
export function mergePersonalAssets(personal,incoming){
 const next=new Map(personal.map(a=>[a.id,a])),builtins=new Map(bundledAssets().map(a=>[a.id,a]));
 for(const a of incoming){
  const old=next.get(a.id)||builtins.get(a.id);
  if(old&&JSON.stringify(old)!==JSON.stringify(a))throw Error('Conflicting asset ID: '+a.id);
  if(!next.has(a.id)&&builtins.has(a.id))continue;
  next.set(a.id,a);
 }
 if(next.size>MAX_ASSETS)throw Error('Personal library limit is '+MAX_ASSETS+' graphics');
 return [...next.values()];
}
