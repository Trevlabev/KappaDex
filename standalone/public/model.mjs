export const W=1920,H=1080,scenes=["balanced","gameplay","reaction","chatting"],parts=["game","camera","chat","party","header","footer"],statuses=["Healthy","Fainted","Poisoned","Burned","Paralyzed","Asleep","Frozen","Unknown"],themes={"midnight":{"accent":"#b894ff","background":"#14111d","surface":"#231e30","foreground":"#f4effb"},"tide":{"accent":"#72e3d3","background":"#101c22","surface":"#19323a","foreground":"#e8faff"},"ember":{"accent":"#ffa86c","background":"#201419","surface":"#36232b","foreground":"#fff1e8"},"moss":{"accent":"#9ee49b","background":"#111b16","surface":"#20382a","foreground":"#eff9ef"},"terminal":{"accent":"#5df0cd","background":"#0b1820","surface":"#18303a","foreground":"#e7fff7"},"cartridge":{"accent":"#c5e38c","background":"#1d2920","surface":"#354634","foreground":"#f5ffdd"},"expedition":{"accent":"#d5cf88","background":"#18251d","surface":"#304638","foreground":"#f6f2d7"},"distortion":{"accent":"#d29bff","background":"#170e27","surface":"#34224d","foreground":"#f7eaff"},"league":{"accent":"#ffd17b","background":"#101827","surface":"#273448","foreground":"#fff5e4"},"sakura":{"accent":"#ffb6cf","background":"#382538","surface":"#50364c","foreground":"#fff2f6"}};
function rect(x,y,w,h,visible=true){return{x,y,w,h,visible}}
export function preset(s){const h=rect(32,24,1856,76),f=rect(32,1010,1856,46),p=rect(32,814,1856,176);if(s==="gameplay")return{header:h,game:rect(32,120,1280,720),camera:rect(1344,120,544,306),chat:rect(1344,454,544,386),party:rect(32,858,1856,132),footer:f};if(s==="reaction")return{header:h,game:rect(32,120,960,540),camera:rect(1024,120,864,486),chat:rect(1024,630,864,170),party:p,footer:f};if(s==="chatting")return{header:h,game:rect(32,120,1280,720,false),camera:rect(32,120,1408,792),chat:rect(1472,120,416,792),party:rect(32,814,1856,176,false),footer:rect(32,940,1856,100)};return{header:h,game:rect(32,120,1184,666),camera:rect(1248,120,640,360),chat:rect(1248,506,640,280),party:p,footer:f}}
export function emptySlot(){return{name:"",nickname:"",level:"",status:"Healthy",image:"",artSource:"",artFrames:1,formLabel:""}}
export function defaults(){return{schema:1,scene:"balanced",layouts:Object.fromEntries(scenes.map(s=>[s,preset(s)])),layers:Object.fromEntries(scenes.map(s=>[s,Object.keys(preset(s))])),theme:{...themes.midnight,style:"midnight"},creator:"xHARKINT",title:"The road to Gen X",game:"Pokémon adventure",episode:1,encounters:0,shiny:0,milestones:0,spoiler:true,note:"No spoilers. No guides. Just discovery.",party:Array.from({length:6},emptySlot),journal:[],encounterLog:[],challenge:false,challengeRules:"",challengeLimit:1,challengeMissed:true,poll:emptyPoll(),decor:{pattern:"grid",motion:false,art:"",opacity:25}}}
function str(v,f="",n=80){return typeof v==="string"?v.slice(0,n):f}
function int(v,f,min,max){return typeof v==="number"&&Number.isFinite(v)?Math.max(min,Math.min(max,Math.round(v))):f}
export function clampRect(v,f){const a=v&&typeof v==="object"?v:f;const w=int(a.w,f.w,80,W),h=int(a.h,f.h,42,H);return{x:int(a.x,f.x,0,W-w),y:int(a.y,f.y,0,H-h),w,h,visible:typeof a.visible==="boolean"?a.visible:f.visible}}
export function cleanState(v){if(!v||v.schema!==1)throw Error("Invalid schema");const s=defaults();s.scene=scenes.includes(v.scene)?v.scene:s.scene;for(const sc of scenes)for(const p of parts)s.layouts[sc][p]=clampRect(v.layouts?.[sc]?.[p],s.layouts[sc][p]);for(const k of ["accent","background","surface","foreground"])if(/^#[0-9a-f]{6}$/i.test(v.theme?.[k]||""))s.theme[k]=v.theme[k];for(const sc of scenes)s.layers[sc]=cleanLayerOrder(v.layers?.[sc],s.layers[sc]);s.theme.style=Object.hasOwn(themes,v.theme?.style)?v.theme.style:"midnight";for(const k of ["creator","title","game","note"])s[k]=str(v[k],s[k],k==="note"?180:80);for(const k of ["episode","encounters","shiny","milestones"])s[k]=int(v[k],s[k],0,999999);s.spoiler=typeof v.spoiler==="boolean"?v.spoiler:true;s.party=Array.from({length:6},(_,i)=>{const p=v.party?.[i]||{};return{name:str(p.name,"",48),nickname:str(p.nickname,"",40),level:str(p.level,"",12),status:statuses.includes(p.status)?p.status:"Healthy",image:typeof p.image==="string"&&p.image.length<=450000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(p.image)?p.image:"",artSource:str(p.artSource,"",160),artFrames:p.artFrames===2?2:1,formLabel:str(p.formLabel,"",60)}});s.journal=Array.isArray(v.journal)?v.journal.slice(0,100).filter(x=>x&&typeof x.text==="string").map(x=>({text:str(x.text,"",240),at:str(x.at,"",40)})):[];s.encounterLog=Array.isArray(v.encounterLog)?v.encounterLog.slice(0,300).filter(x=>x&&typeof x.area==="string"&&typeof x.species==="string").map(x=>({area:str(x.area,"",80),species:str(x.species,"",80),outcome:["Caught","Missed","Fainted","Seen","Death"].includes(x.outcome)?x.outcome:"Seen",at:str(x.at,"",40)})):[];s.challenge=v.challenge===true;s.challengeRules=str(v.challengeRules,"",1500);s.challengeLimit=int(v.challengeLimit,1,1,6);s.challengeMissed=typeof v.challengeMissed==="boolean"?v.challengeMissed:true;s.poll=cleanPoll(v.poll);const d=v.decor||{};s.decor={pattern:["grid","diagonal","rings","solid","starfield","hex","dots","waves"].includes(d.pattern)?d.pattern:"grid",motion:d.motion===true,art:typeof d.art==="string"&&d.art.length<=350000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(d.art)?d.art:"",opacity:int(d.opacity,25,0,100)};copyDecorComponents(s.decor,d);return s}
export function onAir(s){const {journal,encounterLog,challengeRules,challengeLimit,challengeMissed,...rest}=s;return rest}
export function exactQuery(index,q,blind,search){const norm=x=>String(x).toLowerCase().replace(/[^a-z0-9]/g,"");const n=norm(q);if(n.length<2)return[];if(!blind)return search(index,q,40);const matches=index.species.filter(s=>norm(s.id)===n||norm(s.name)===n);if(matches.length<=1)return matches;const raw=String(q).trim().toLowerCase(),exact=matches.filter(s=>[s.id,s.name].some(v=>String(v).toLowerCase()===raw));return exact.length===1?exact:[]}

export function safeVariants(results,blind,reveal=false){
 return !blind||reveal?results:results.map(s=>({...s,variants:s.variants.filter(v=>v.preferred===true).slice(0,1)})).filter(s=>s.variants.length);
}
export function updatePartyField(p,key,value){
 if(!['name','nickname','level','status'].includes(key))return {...p};
 const next={...p,[key]:value};
 if(key==='name'&&String(value).trim().toLowerCase()!==String(p.name).trim().toLowerCase()){next.image='';next.artSource='';next.artFrames=1;next.formLabel=''}
 return next;
}
export function adjustLevel(value,delta){
 if(!Number.isSafeInteger(delta)||![-1,1].includes(delta))return String(value||'');
 const n=/^\d+$/.test(String(value))?Number(value):0;
 return String(Math.max(1,Math.min(100,n+delta)));
}

export function emptyPoll(){return{question:"",options:[{label:"",votes:0},{label:"",votes:0}],visible:false,closed:false}}
export function cleanPoll(input){const p=input||{},options=(Array.isArray(p.options)?p.options.slice(0,4):[]).map(x=>({label:str(x?.label,"",36),votes:int(x?.votes,0,0,999999)}));while(options.length<2)options.push({label:"",votes:0});return{question:str(p.question,"",80),options,visible:p.visible===true&&!!str(p.question).trim()&&options.filter(x=>x.label.trim()).length>=2,closed:p.closed===true}}
export function recordEncounter(log,entry,challenge=false){const area=str(entry.area,"",80).trim(),species=str(entry.species,"",80).trim();if(!area||!species)throw Error("Enter area and species");if(log.length>=300)throw Error("Journal full");if(!["Caught","Missed","Fainted","Seen","Death"].includes(entry.outcome))throw Error("Invalid outcome");const rule=typeof challenge==="object"&&challenge!==null?challenge:{enabled:challenge,limit:1,countMissed:true};const counted=x=>x==="Caught"||(rule.countMissed!==false&&x==="Missed");if(rule.enabled&&counted(entry.outcome)&&log.filter(x=>x.area.trim().toLowerCase()===area.toLowerCase()&&counted(x.outcome)).length>=int(rule.limit,1,1,6))throw Error("Encounter already recorded for this area (allowance reached)");return [...log,{area,species,outcome:entry.outcome,at:str(entry.at,"",40)}]}

export function createPartyHistory(limit=12){
 let past=[],future=[];const copy=p=>JSON.parse(JSON.stringify(p));
 return {push(p){past.push(copy(p));if(past.length>limit)past.shift();future=[]},undo(p){if(!past.length)return null;future.push(copy(p));return past.pop()},redo(p){if(!future.length)return null;past.push(copy(p));return future.pop()},clear(){past=[];future=[]},get canUndo(){return past.length>0},get canRedo(){return future.length>0}};
}

export function cleanLayerOrder(order,fallback=parts){
 const result=[];for(const k of Array.isArray(order)?order:[])if(parts.includes(k)&&!result.includes(k))result.push(k);
 for(const k of fallback)if(!result.includes(k))result.push(k);return result;
}
export function moveLayer(order,part,delta){
 const next=cleanLayerOrder(order),i=next.indexOf(part);if(i<0||![-1,1].includes(delta))return next;
 const j=Math.max(0,Math.min(next.length-1,i+delta));[next[i],next[j]]=[next[j],next[i]];return next;
}
export function editRect(rect,patch,{snap=0,lock=false}={}){
 const round=v=>snap>0?Math.round(v/snap)*snap:v;
 const next={...rect};for(const k of ['x','y','w','h'])if(Number.isFinite(patch[k]))next[k]=round(patch[k]);
 if(lock&&(Number.isFinite(patch.w)||Number.isFinite(patch.h))){
  const ratio=rect.w/rect.h,fromWidth=Number.isFinite(patch.w);
  let w=fromWidth?next.w:next.h*ratio;
  const maxW=Math.min(W-rect.x,(H-rect.y)*ratio),minW=Math.max(80,42*ratio);
  if(maxW<minW)return rect;
  w=Math.max(minW,Math.min(maxW,w));next.w=w;next.h=w/ratio;
 }
 return clampRect(next,rect);
}
export function archiveSummary(s){
 const log=s.encounterLog||[],unique=new Set([...log.map(x=>x.species),...s.party.map(x=>x.name)].map(x=>x.trim().toLowerCase()).filter(Boolean));
 return {discovered:unique.size,caught:log.filter(x=>x.outcome==='Caught').length,missed:log.filter(x=>x.outcome==='Missed').length,deaths:log.filter(x=>x.outcome==='Death').length,notes:s.journal.length};
}

export function layoutOverlaps(layout){
 const keys=parts.filter(k=>layout[k]?.visible),result=[];
 for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++){
  const a=layout[keys[i]],b=layout[keys[j]];
  if(Math.min(a.x+a.w,b.x+b.w)>Math.max(a.x,b.x)&&Math.min(a.y+a.h,b.y+b.h)>Math.max(a.y,b.y))result.push([keys[i],keys[j]]);
 }
 return result;
}

export function exportDesign(state){
 const s=cleanState(state);
 return {format:'kappadex-design',version:1,layouts:s.layouts,layers:s.layers,theme:s.theme,decor:s.decor};
}
export function importDesign(value){
 if(!value||value.format!=='kappadex-design'||value.version!==1||!value.layouts||!value.theme||!value.decor)throw Error('Invalid KappaDex design template');
 return exportDesign({schema:1,layouts:value.layouts,layers:value.layers,theme:value.theme,decor:value.decor});
}

// Decorative components are independent of the theme palette; default values are
// omitted from saved state to preserve schema-1 legacy fingerprints.
export const decorComponents=Object.freeze({frame:Object.freeze(["auto","none","hairline","double","industrial"]),corners:Object.freeze(["none","bracket","diamond","gear","bloom"]),panel:Object.freeze(["auto","flat","bevel","outline","segmented"])});
export function decorComponentValue(decor,key){
 const choices=Object.hasOwn(decorComponents,key)?decorComponents[key]:null;
 return choices?(choices.includes(decor?.[key])?decor[key]:choices[0]):undefined;
}
function copyDecorComponents(target,source){
 const entries=Object.keys(decorComponents).map(key=>[key,decorComponentValue(source,key)]);
 const art=validPanelArt(source?.panelArt)?source.panelArt:'';
 for(const [key,value] of entries)delete target[key];
 delete target.panelArt;
 for(const [key,value] of entries)if(value!==decorComponents[key][0])target[key]=value;
 if(art)target.panelArt=art;
 return target;
}
export function setDecorComponent(decor,key,value){
 if(!Object.hasOwn(decorComponents,key)||!decorComponents[key].includes(value))return false;
 copyDecorComponents(decor,{...decor,[key]:value});
 return true;
}

export function validPanelArt(value){
 return typeof value==='string'&&value.length<=180000&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(value);
}
export function setPanelArt(decor,value){
 if(value!==''&&!validPanelArt(value))return false;
 copyDecorComponents(decor,{...decor,panelArt:value});return true;
}
