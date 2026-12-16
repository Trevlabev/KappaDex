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
["trophy","Trophy",["M8 21l8 0","M12 17l0 4","M7 4l10 0","M17 4v8a5 5 0 0 1 -10 0v-8","M3 9a2 2 0 1 0 4 0a2 2 0 1 0 -4 0","M17 9a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"]],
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
// Kenney UI Pack 2.0 and UI Pack: Sci-fi 2.0 (CC0-1.0).
// Selected source path geometry normalized to this existing 24-unit stroke contract.
// No imported markup, textures, external references or executable SVG.
const KENNEY_ROWS=[["kenney-arrow-basic-e-small","Kenney · Direction right","M5.33 18.42V5.62L18.13 12L5.33 18.42","ui","Vector/Blue/arrow_basic_e_small.svg"],["kenney-arrow-basic-n-small","Kenney · Direction up","M5.62 18.67 12 5.92 18.38 18.67H5.62","ui","Vector/Blue/arrow_basic_n_small.svg"],["kenney-arrow-basic-s-small","Kenney · Direction down","M12 18.17 5.62 5.33H18.42L12 18.17","ui","Vector/Blue/arrow_basic_s_small.svg"],["kenney-arrow-basic-w-small","Kenney · Direction left","M18.67 18.42 5.92 12 18.67 5.58V18.42","ui","Vector/Blue/arrow_basic_w_small.svg"],["kenney-icon-checkmark","Kenney · Confirmation","M4.45 13.5Q3.95 12.85 4.05 12.05Q4.1 11.2 4.75 10.7Q5.4 10.2 6.25 10.3Q7.05 10.35 7.55 11L9.85 13.85L16.45 5.75Q17 5.1 17.8 5Q18.6 4.9 19.25 5.45Q19.9 6 20 6.8Q20.1 7.6 19.55 8.25L11.4 18.25L10.45 18.95H9.3L8.3 18.25L4.45 13.5","ui","Vector/Blue/icon_checkmark.svg"],["kenney-icon-cross","Kenney · Unavailable","M8.06 19.17Q7.39 19.78 6.44 19.78Q5.5 19.78 4.89 19.17Q4.22 18.5 4.22 17.56Q4.22 16.61 4.89 16L8.83 12L4.89 8.06Q4.22 7.39 4.22 6.44Q4.22 5.5 4.89 4.89Q5.5 4.22 6.44 4.22Q7.39 4.22 8.06 4.89L12 8.83L16 4.89Q16.61 4.22 17.56 4.22Q18.5 4.22 19.17 4.89Q19.78 5.5 19.78 6.44Q19.78 7.39 19.17 8.06L15.17 12L19.17 16Q19.78 16.61 19.78 17.56Q19.78 18.5 19.17 19.17Q18.5 19.78 17.56 19.78Q16.61 19.78 16 19.17L12 15.17L8.06 19.17","ui","Vector/Blue/icon_cross.svg"],["kenney-star-outline-depth","Kenney · Milestone star","M2.17 10.64 2.27 10.48Q2.56 10.12 3.03 10.02L8.12 8.81L10.8 4.52Q11.06 4.11 11.53 3.95Q12 3.8 12.48 3.95Q12.94 4.11 13.19 4.53L15.84 8.81L20.95 10.02Q21.41 10.12 21.72 10.48L21.84 10.66L21.69 10.84L18.25 14.83L18.66 19.98Q18.69 20.25 18.59 20.48L18.41 20.83Q18.11 21.19 17.64 21.33L16.73 21.27L12 19.33L7.27 21.27L6.33 21.33Q5.84 21.19 5.56 20.83L5.39 20.5Q5.3 20.25 5.33 19.98L5.72 14.83L2.31 10.84L2.17 10.64","ui","Vector/Blue/star_outline_depth.svg"],["kenney-crosshair-color-a","Kenney · Sci-fi scan reticle A","M15.3 8.7V8.67Q14.4 7.83 13.33 7.53L12.97 8.3Q12.57 8.67 12 8.67Q11.43 8.67 11.07 8.3Q10.73 7.97 10.7 7.53Q9.6 7.83 8.7 8.67L8.67 8.7Q7.83 9.6 7.53 10.7Q7.97 10.73 8.3 11.07Q8.67 11.43 8.67 12Q8.67 12.57 8.3 12.97Q7.97 13.27 7.53 13.33Q7.83 14.4 8.67 15.3H8.7Q9.57 16.17 10.7 16.5Q10.73 16.03 11.07 15.73Q11.43 15.33 12 15.33Q12.57 15.33 12.97 15.73Q13.27 16.03 13.33 16.5Q14.4 16.17 15.3 15.3Q16.17 14.4 16.5 13.33Q16.03 13.27 15.73 12.97Q15.33 12.57 15.33 12Q15.33 11.43 15.73 11.07Q16.03 10.73 16.5 10.7Q16.17 9.57 15.3 8.7M17.17 6.8H17.2Q18.83 8.5 19.23 10.67H19.33Q19.9 10.67 20.3 11.07Q20.67 11.43 20.67 12Q20.67 12.57 20.3 12.97Q19.9 13.33 19.33 13.33H19.23Q18.83 15.5 17.2 17.2Q15.5 18.83 13.33 19.23V19.33Q13.33 19.9 12.97 20.3Q12.57 20.67 12 20.67Q11.43 20.67 11.07 20.3Q10.67 19.9 10.67 19.33V19.23Q8.5 18.83 6.8 17.2V17.17Q5.17 15.5 4.8 13.33H4.67Q4.1 13.33 3.73 12.97Q3.33 12.57 3.33 12Q3.33 11.43 3.73 11.07Q4.1 10.67 4.67 10.67H4.8Q5.13 8.5 6.77 6.83L6.83 6.77Q8.5 5.13 10.67 4.8V4.67Q10.67 4.1 11.07 3.73Q11.43 3.33 12 3.33Q12.57 3.33 12.97 3.73Q13.33 4.1 13.33 4.67V4.8Q15.5 5.17 17.17 6.8","space","Vector/Blue/crosshair_color_a.svg"],["kenney-crosshair-color-b","Kenney · Sci-fi scan reticle B","M16.04 7.96V7.93Q14.61 6.54 12.71 6.32V7L12.5 7.5L12 7.71Q11.71 7.71 11.5 7.5Q11.29 7.29 11.29 7V6.32Q9.39 6.54 7.96 7.93L7.93 7.96Q6.54 9.39 6.32 11.29H7Q7.29 11.29 7.5 11.5L7.71 12L7.5 12.5L7 12.71H6.32Q6.54 14.61 7.93 16.04H7.96Q9.39 17.46 11.29 17.68V17Q11.29 16.71 11.5 16.5Q11.71 16.29 12 16.29Q12.29 16.29 12.5 16.5L12.71 17V17.68Q14.61 17.46 16.04 16.04Q17.46 14.61 17.68 12.71H17L16.5 12.5Q16.29 12.29 16.29 12Q16.29 11.71 16.5 11.5Q16.71 11.29 17 11.29H17.68Q17.46 9.39 16.04 7.96M17.04 6.93H17.07Q18.89 8.79 19.11 11.29H19.86Q20.14 11.29 20.36 11.5L20.57 12L20.36 12.5L19.86 12.71H19.11Q18.89 15.18 17.04 17.04Q15.18 18.89 12.71 19.11V19.86L12.5 20.36L12 20.57Q11.71 20.57 11.5 20.36Q11.29 20.14 11.29 19.86V19.11Q8.79 18.89 6.93 17.07V17.04Q5.11 15.18 4.89 12.71H4.14Q3.86 12.71 3.64 12.5Q3.43 12.29 3.43 12Q3.43 11.71 3.64 11.5Q3.86 11.29 4.14 11.29H4.89Q5.11 8.79 6.93 6.93Q8.79 5.11 11.29 4.89V4.14Q11.29 3.86 11.5 3.64Q11.71 3.43 12 3.43Q12.29 3.43 12.5 3.64L12.71 4.14V4.89Q15.18 5.11 17.04 6.93","space","Vector/Blue/crosshair_color_b.svg"],["kenney-crosshair-color-c","Kenney · Sci-fi scan reticle C","M13.33 7.33Q13.33 7.9 12.97 8.3Q12.57 8.67 12 8.67Q11.43 8.67 11.07 8.3Q10.67 7.9 10.67 7.33V4.67Q10.67 4.1 11.07 3.73Q11.43 3.33 12 3.33Q12.57 3.33 12.97 3.73Q13.33 4.1 13.33 4.67V7.33M19.33 10.67Q19.9 10.67 20.3 11.07Q20.67 11.43 20.67 12Q20.67 12.57 20.3 12.97Q19.9 13.33 19.33 13.33H16.67Q16.1 13.33 15.73 12.97Q15.33 12.57 15.33 12Q15.33 11.43 15.73 11.07Q16.1 10.67 16.67 10.67H19.33M7.33 10.67Q7.9 10.67 8.3 11.07Q8.67 11.43 8.67 12Q8.67 12.57 8.3 12.97Q7.9 13.33 7.33 13.33H4.67Q4.1 13.33 3.73 12.97Q3.33 12.57 3.33 12Q3.33 11.43 3.73 11.07Q4.1 10.67 4.67 10.67H7.33M13.33 19.33Q13.33 19.9 12.97 20.3Q12.57 20.67 12 20.67Q11.43 20.67 11.07 20.3Q10.67 19.9 10.67 19.33V16.67Q10.67 16.1 11.07 15.73Q11.43 15.33 12 15.33Q12.57 15.33 12.97 15.73Q13.33 16.1 13.33 16.67V19.33","space","Vector/Blue/crosshair_color_c.svg"],["kenney-crosshair-color-d","Kenney · Sci-fi scan reticle D","M19.86 11.29Q20.14 11.29 20.36 11.5L20.57 12L20.36 12.5L19.86 12.71H17L16.5 12.5Q16.29 12.29 16.29 12Q16.29 11.71 16.5 11.5Q16.71 11.29 17 11.29H19.86M12.71 7 12.5 7.5 12 7.71Q11.71 7.71 11.5 7.5Q11.29 7.29 11.29 7V4.14Q11.29 3.86 11.5 3.64Q11.71 3.43 12 3.43Q12.29 3.43 12.5 3.64L12.71 4.14V7M7 11.29Q7.29 11.29 7.5 11.5L7.71 12L7.5 12.5L7 12.71H4.14Q3.86 12.71 3.64 12.5Q3.43 12.29 3.43 12Q3.43 11.71 3.64 11.5Q3.86 11.29 4.14 11.29H7M12.71 19.86 12.5 20.36 12 20.57Q11.71 20.57 11.5 20.36Q11.29 20.14 11.29 19.86V17Q11.29 16.71 11.5 16.5Q11.71 16.29 12 16.29Q12.29 16.29 12.5 16.5L12.71 17V19.86","space","Vector/Blue/crosshair_color_d.svg"]];
const KENNEY_LICENSE="CC0-1.0 — Kenney (www.kenney.nl). https://creativecommons.org/publicdomain/zero/1.0/";
const KENNEY_SOURCES={"ui":{"url":"https://kenney.nl/assets/ui-pack","sha":"a8a14a234911eb648c062622915c93e79e94e97cb7f9f375a70f6617f1174318"},"space":{"url":"https://kenney.nl/assets/ui-pack-space-expansion","sha":"4ae5a4949b71ba6c08bfb4d4708b3880915782f7deae7bc5872e1d56f0a668af"}};
export function bundledAssets(){
 const tabler=TABLER_ROWS.map(([id,name,paths])=>({id:'tabler-'+id,name,paths,license:TABLER_LICENSE,source:'https://github.com/tabler/tabler-icons/blob/'+TABLER_REV+'/icons/outline/'+id+'.svg'}));
 const kenney=KENNEY_ROWS.map(([id,name,path,pack,entry])=>({id,name,paths:[path],license:KENNEY_LICENSE,source:KENNEY_SOURCES[pack].url+' | '+entry+' | ZIP SHA256 '+KENNEY_SOURCES[pack].sha}));
 return importAssetPack({format:'kappadex-vector-pack',version:1,assets:[...tabler,...kenney]});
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
