import {cleanComponents} from './components.mjs';
export const W=1920,H=1080,scenes=["balanced","gameplay","reaction","chatting","starting","intermission","ending"],parts=["game","camera","chat","party","header","footer"],statuses=["Healthy","Fainted","Poisoned","Burned","Paralyzed","Asleep","Frozen","Unknown"],themes={"emerald-signal":{"accent":"#79BD89","background":"#18241F","surface":"#22312A","foreground":"#D8D2C3"},"rejuvenation":{"accent":"#77e6c3","background":"#0c1821","surface":"#182c38","foreground":"#eff8f7"},"midnight":{"accent":"#b894ff","background":"#14111d","surface":"#231e30","foreground":"#f4effb"},"tide":{"accent":"#72e3d3","background":"#101c22","surface":"#19323a","foreground":"#e8faff"},"ember":{"accent":"#ffa86c","background":"#201419","surface":"#36232b","foreground":"#fff1e8"},"moss":{"accent":"#9ee49b","background":"#111b16","surface":"#20382a","foreground":"#eff9ef"},"terminal":{"accent":"#49e6e6","background":"#091419","surface":"#12282f","foreground":"#e5fbff"},"cartridge":{"accent":"#92aa59","background":"#1c2417","surface":"#303d24","foreground":"#e4ecc9"},"expedition":{"accent":"#c1a36c","background":"#22201c","surface":"#37312a","foreground":"#f6ead7"},"distortion":{"accent":"#ee81df","background":"#1b1028","surface":"#32203f","foreground":"#f9e6fc"},"league":{"accent":"#9db7ff","background":"#111826","surface":"#233047","foreground":"#f4f7ff"},"sakura":{"accent":"#f7afce","background":"#30232e","surface":"#4d3847","foreground":"#fff0f6"}};
function rect(x,y,w,h,visible=true){return{x,y,w,h,visible}}
export const holdingScenes=["starting","intermission","ending"];
function legacyPreset(s){const h=rect(32,24,1856,76),f=rect(32,1010,1856,46),p=rect(32,814,1856,176);if(holdingScenes.includes(s))return{header:h,game:rect(32,120,1280,720,false),camera:rect(1344,120,544,306,false),chat:rect(1344,454,544,386,false),party:rect(32,814,1856,176,false),footer:f};if(s==="gameplay")return{header:h,game:rect(32,120,1280,720),camera:rect(1344,120,544,306),chat:rect(1344,454,544,386),party:rect(32,858,1856,132),footer:f};if(s==="reaction")return{header:h,game:rect(32,120,960,540),camera:rect(1024,120,864,486),chat:rect(1024,630,864,170),party:p,footer:f};if(s==="chatting")return{header:h,game:rect(32,120,1280,720,false),camera:rect(32,120,1408,792),chat:rect(1472,120,416,792),party:rect(32,814,1856,176,false),footer:rect(32,940,1856,100)};return{header:rect(24,18,1872,62),game:rect(24,96,1280,720),camera:rect(1320,96,576,324),chat:rect(1320,436,576,380),party:rect(24,834,1872,166),footer:rect(24,1018,1872,44)}}
export function preset(s,style="emerald-signal"){
 if(style!=="emerald-signal")return legacyPreset(s);
 const h=rect(24,12,1872,56),f=rect(24,1022,1872,46),p=rect(24,808,1872,206);
 if(holdingScenes.includes(s)||s==="chatting")return{...legacyPreset(s),header:h,footer:f};
 if(s==="reaction")return{header:h,game:rect(24,80,960,540),camera:rect(1008,80,864,486),chat:rect(1008,582,864,210),party:p,footer:f};
 if(s==="gameplay")return{header:h,game:rect(24,80,1280,720),camera:rect(1320,80,576,324),chat:rect(1320,420,576,380),party:p,footer:f};
 return{header:h,game:rect(24,80,1280,720),camera:rect(1320,80,576,324),chat:rect(1320,420,576,380),party:p,footer:f};
}
export const balls=["Not set","Poké Ball","Great Ball","Ultra Ball","Master Ball","Premier Ball","Safari Ball","Sport Ball","Level Ball","Lure Ball","Moon Ball","Friend Ball","Love Ball","Heavy Ball","Fast Ball","Repeat Ball","Timer Ball","Nest Ball","Net Ball","Dive Ball","Luxury Ball","Heal Ball","Quick Ball","Dusk Ball","Cherish Ball","Park Ball","Dream Ball","Beast Ball","Custom"];
export function cleanVitals(p={}){
 let status=statuses.includes(p.status)?p.status:"Healthy",hp=typeof p.hp==="number"&&Number.isFinite(p.hp)?int(p.hp,0,0,100):null;
 if(status==="Fainted"||hp===0){hp=0;status="Fainted"}
 return {status,hp,ball:balls.includes(p.ball)?p.ball:"Not set",ballLabel:str(p.ballLabel,"",32)};
}
export function ballName(p){return p.ball==="Custom"?str(p.ballLabel,"",32).trim()||"Custom ball":balls.includes(p.ball)&&p.ball!=="Not set"?p.ball:""}
export function hpTone(hp){return hp===null||!Number.isFinite(hp)?"unknown":hp<=25?"low":hp<=50?"medium":"high"}
export const popupSpecs=Object.freeze({"caught":["Capture",4800,"#81f0b6",10],"encountered":["Encounter",2600,"#a0daff",5],"shiny":["Shiny",3500,"#ffe47b",16],"fainted":["Fainted",2500,"#ffa1a7",5],"evolved":["Evolution",4000,"#cbb3ff",12],"level-up":["Level up",2300,"#c5f785",7],"hatched":["Hatching",3500,"#93e8ed",10],"recovered":["Recovery",2300,"#88f0d5",7],"escaped":["Escape",2300,"#ffc493",4]});
export const popupKinds=Object.freeze(Object.keys(popupSpecs));
export const popupAnchors=['auto','top-right','top-left','bottom-right','bottom-left','center-top'];
export function cleanPopupSettings(v){return Object.fromEntries(popupKinds.map(k=>{const q=v?.[k]||{},p=popupSpecs[k];return[k,{enabled:q.enabled!==false,duration:int(q.duration,p[1],2000,6000),size:int(q.size,100,75,125),particles:int(q.particles,p[3],0,20),anchor:popupAnchors.includes(q.anchor)?q.anchor:'auto',color:/^#[0-9a-f]{6}$/i.test(q.color||'')?q.color:p[2]}]}))}
export function popupKind(e){return popupKinds.includes(e?.kind)?e.kind:'caught'}
export function popupText(kind,name){const n=String(name||'').trim().slice(0,48);switch(kind){case 'encountered':return 'Encountered '+n+'!';case 'shiny':return 'Shiny '+n+'!';case 'fainted':return n+' Fainted!';case 'evolved':return n+' Evolved!';case 'level-up':return n+' Leveled Up!';case 'hatched':return n+' Hatched!';case 'recovered':return n+' Recovered!';case 'escaped':return n+' Escaped!';default:return 'Caught '+n+'!'}}
// Explicit identity snapshot: never resolve an ambiguous species to another party member.
export function captureIdentity(p){
 if(!p||typeof p.name!=="string"||!p.name.trim())return null;
 const image=typeof p.image==="string"&&p.image.length<=96000&&/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(p.image)?p.image:"";
 return {name:str(p.name,"",48),nickname:str(p.nickname,"",40),level:str(p.level,"",12),formLabel:str(p.formLabel,"",60),shiny:p.shiny===true,ball:balls.includes(p.ball)?p.ball:"Not set",ballLabel:str(p.ballLabel,"",32),image,artFrames:p.artFrames===2?2:1};
}
export function cleanCatchEvent(v){
 if(!(v&&typeof v.id==="string"&&/^[0-9a-f-]{36}$/i.test(v.id)&&typeof v.name==="string"&&v.name.trim()&&Number.isSafeInteger(v.at)&&v.at>=0))return null;
 const identity=captureIdentity(v.identity);
 return {id:v.id,name:v.name.trim().slice(0,48),at:v.at,...(popupKinds.includes(v.kind)?{kind:v.kind}:{}),...(identity&&identity.name.trim().toLowerCase()===v.name.trim().toLowerCase()?{identity}:{})};
}
export function emptySlot(){return{name:"",nickname:"",level:"",...cleanVitals(),image:"",artSource:"",artFrames:1,formLabel:"",shiny:false}}
export function cleanPartyDisplay(v={}){
 v=v||{};
 return {style:["projected","floating","ribbon","minimal","classic"].includes(v.style)?v.style:"projected",formation:v.formation==="line"?"line":"arc",scale:int(v.scale,100,60,150),glow:int(v.glow,35,0,100),projection:v.projection!==false,balls:v.balls!==false,status:v.status!==false,health:v.health!==false,percent:v.percent===true,level:v.level===true,species:v.species===true,empty:v.empty===true,shiny:v.shiny!==false};
}
export function defaults(style="emerald-signal"){const chosen=Object.hasOwn(themes,style)?style:"rejuvenation";return{schema:1,scene:"balanced",layouts:Object.fromEntries(scenes.map(s=>[s,preset(s,chosen)])),layers:Object.fromEntries(scenes.map(s=>[s,Object.keys(preset(s,chosen))])),theme:{...themes[chosen],style:chosen},creator:"Your channel",title:"A new adventure",game:"Pokémon Rejuvenation",episode:1,encounters:0,shiny:0,milestones:0,spoiler:true,note:"No spoilers. No guides. Just discovery.",party:Array.from({length:6},emptySlot),journal:[],encounterLog:[],challenge:false,challengeRules:"",challengeLimit:1,challengeMissed:true,poll:emptyPoll(),catchEvent:null,decor:{partyDisplay:cleanPartyDisplay(chosen==="emerald-signal"?{level:true,scale:115,glow:25}:{}),pattern:"grid",motion:chosen==="emerald-signal",celebrate:false,catchAlerts:true,popups:cleanPopupSettings(),components:[],art:"",opacity:25}}}
function str(v,f="",n=80){return typeof v==="string"?v.slice(0,n):f}
function int(v,f,min,max){return typeof v==="number"&&Number.isFinite(v)?Math.max(min,Math.min(max,Math.round(v))):f}
export function clampRect(v,f){const a=v&&typeof v==="object"?v:f;const w=int(a.w,f.w,80,W),h=int(a.h,f.h,42,H);return{x:int(a.x,f.x,0,W-w),y:int(a.y,f.y,0,H-h),w,h,visible:typeof a.visible==="boolean"?a.visible:f.visible}}
function cleanPartyPokemon(p={}){return {name:str(p.name,"",48),nickname:str(p.nickname,"",40),level:str(p.level,"",12),...cleanVitals(p),image:typeof p.image==="string"&&p.image.length<=450000&&/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(p.image)?p.image:"",artSource:str(p.artSource,"",160),artFrames:p.artFrames===2?2:1,formLabel:str(p.formLabel,"",60),shiny:p.shiny===true}}
export function cleanState(v){if(!v||v.schema!==1)throw Error("Invalid schema");const s=defaults(Object.hasOwn(themes,v.theme?.style)?v.theme.style:"rejuvenation");s.scene=scenes.includes(v.scene)?v.scene:s.scene;for(const sc of scenes)for(const p of parts)s.layouts[sc][p]=clampRect(v.layouts?.[sc]?.[p],s.layouts[sc][p]);for(const k of ["accent","background","surface","foreground"])if(/^#[0-9a-f]{6}$/i.test(v.theme?.[k]||""))s.theme[k]=v.theme[k];for(const sc of scenes)s.layers[sc]=cleanLayerOrder(v.layers?.[sc],s.layers[sc]);s.theme.style=Object.hasOwn(themes,v.theme?.style)?v.theme.style:s.theme.style;for(const k of ["creator","title","game","note"])s[k]=str(v[k],s[k],k==="note"?180:80);for(const k of ["episode","encounters","shiny","milestones"])s[k]=int(v[k],s[k],0,999999);s.spoiler=typeof v.spoiler==="boolean"?v.spoiler:true;s.party=Array.from({length:6},(_,i)=>cleanPartyPokemon(v.party?.[i]||{}));s.journal=Array.isArray(v.journal)?v.journal.slice(0,100).filter(x=>x&&typeof x.text==="string").map(x=>({text:str(x.text,"",240),at:str(x.at,"",40)})):[];s.encounterLog=Array.isArray(v.encounterLog)?v.encounterLog.slice(0,300).filter(x=>x&&typeof x.area==="string"&&typeof x.species==="string").map(x=>({area:str(x.area,"",80),species:str(x.species,"",80),outcome:["Caught","Missed","Fainted","Seen","Death"].includes(x.outcome)?x.outcome:"Seen",at:str(x.at,"",40)})):[];s.challenge=v.challenge===true;s.challengeRules=str(v.challengeRules,"",1500);s.challengeLimit=int(v.challengeLimit,1,1,6);s.challengeMissed=typeof v.challengeMissed==="boolean"?v.challengeMissed:true;s.poll=cleanPoll(v.poll);s.catchEvent=cleanCatchEvent(v.catchEvent);const d=v.decor||s.decor;s.decor={partyDisplay:cleanPartyDisplay(d.partyDisplay),pattern:["grid","diagonal","rings","solid"].includes(d.pattern)?d.pattern:"grid",motion:d.motion===true,celebrate:d.celebrate===true,catchAlerts:d.catchAlerts!==false,popups:cleanPopupSettings(d.popups),components:cleanComponents(d.components),art:typeof d.art==="string"&&d.art.length<=350000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(d.art)?d.art:"",opacity:int(d.opacity,25,0,100)};if(Object.hasOwn(v,"adventureStorage")){s.adventureStorage=cleanAdventureStorage(v,s.party);if(new TextEncoder().encode(JSON.stringify(s)).byteLength>ADVENTURE_PROJECT_BYTES)throw Error("Adventure exceeds safe project size; export a backup and reduce embedded artwork");}return s}
export function onAir(s){const {journal,encounterLog,challengeRules,challengeLimit,challengeMissed,adventureStorage,...rest}=s;return {...rest,party:rest.party.map(({instanceId,...p})=>p)}}
export function exactQuery(index,q,blind,search){const norm=x=>String(x).toLowerCase().replace(/[^a-z0-9]/g,"");const n=norm(q);if(n.length<2)return[];if(!blind)return search(index,q,40);const matches=index.species.filter(s=>norm(s.id)===n||norm(s.name)===n);if(matches.length<=1)return matches;const raw=String(q).trim().toLowerCase(),exact=matches.filter(s=>[s.id,s.name].some(v=>String(v).toLowerCase()===raw));return exact.length===1?exact:[]}

export function safeVariants(results,blind,reveal=false,palette="Normal"){
 return !blind||reveal?results:results.map(s=>({...s,variants:s.variants.filter(v=>palette==="Shiny"?v.preferredShiny===true:v.preferred===true).slice(0,1)})).filter(s=>s.variants.length);
}
export function updatePartyField(p,key,value){
 if(!['name','nickname','level','status','hp','ball','ballLabel'].includes(key))return {...p};
 const next={...p,[key]:value};
 if(key==='hp'){next.hp=value===''||value===null?null:typeof value==='number'||typeof value==='string'&&value.trim()!==''?Number(value):null;if(!Number.isFinite(next.hp))next.hp=null;else next.hp=int(next.hp,0,0,100);if(next.hp===0)next.status='Fainted';else if(next.hp>0&&next.status==='Fainted')next.status='Healthy'}
 if(key==='status'){next.status=statuses.includes(value)?value:'Healthy';if(next.status==='Fainted')next.hp=0;else if(p.hp===0||p.status==='Fainted')next.hp=1}
 if(key==='ball'||key==='ballLabel'||key==='hp'||key==='status')Object.assign(next,cleanVitals(next));
 if(key==='name'&&String(value).trim().toLowerCase()!==String(p.name).trim().toLowerCase()){next.image='';next.artSource='';next.artFrames=1;next.formLabel='';next.shiny=false;Object.assign(next,cleanVitals())}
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


// Adventure 02 optional schema-1 storage. UI activation remains gated until all edit paths are integrated.
// Uses current six-slot party records; no parallel party implementation.
export const ADVENTURE_PC_LIMIT=300,ADVENTURE_PENDING_LIMIT=100,ADVENTURE_EVENT_LIMIT=5000,ADVENTURE_PROJECT_BYTES=3800000;
const adventureId=v=>typeof v==="string"&&/^[A-Za-z0-9._:-]{1,96}$/.test(v);
function requireAdventureId(v){if(!adventureId(v))throw Error("Invalid adventure identity");return v}
function cleanAdventureSnapshot(p){
 if(!p||typeof p.name!=="string"||!p.name.trim()||p.name.length>48)throw Error("Invalid historical Pokémon identity");
 return {instanceId:requireAdventureId(p.instanceId),name:p.name,nickname:str(p.nickname,"",40),level:str(p.level,"",12),formLabel:str(p.formLabel,"",60),shiny:p.shiny===true,ball:balls.includes(p.ball)?p.ball:"",ballLabel:str(p.ballLabel,"",32)};
}
function cleanAdventureStorage(v,party){
 const store=v.adventureStorage;
 if(!store||typeof store!=="object"||!Array.isArray(store.pc)||!Array.isArray(store.pending)||!Array.isArray(store.events))throw Error("Invalid adventure storage");
 if(!Array.isArray(v.party)||v.party.length!==6)throw Error("Invalid tracked party");
 if(store.pc.length>ADVENTURE_PC_LIMIT||store.pending.length>ADVENTURE_PENDING_LIMIT||store.events.length>ADVENTURE_EVENT_LIMIT)throw Error("Adventure storage limit exceeded; data not truncated");
 const seen=new Set();
 function register(raw,clean){
  if(!raw||typeof raw.name!=="string"||!raw.name.trim()||raw.name.length>48)throw Error("Invalid stored Pokémon");
  const id=requireAdventureId(raw.instanceId);if(seen.has(id))throw Error("Duplicate Pokémon instance");seen.add(id);
  return {...clean,instanceId:id};
 }
 for(let i=0;i<6;i++){
  const raw=v.party[i];if(raw?.name)party[i]=register(raw,party[i]);else if(raw?.instanceId)throw Error("Empty party slot cannot retain an instance ID");
 }
 const pc=store.pc.map(raw=>register(raw,cleanPartyPokemon(raw||{}))),pending=store.pending.map(raw=>register(raw,cleanPartyPokemon(raw||{})));
 const eventIds=new Set();
 const events=store.events.map(e=>{
  if(!e||!Number.isSafeInteger(e.at)||e.at<0)throw Error("Invalid adventure event timestamp");
  const id=requireAdventureId(e.id);if(eventIds.has(id))throw Error("Duplicate adventure event");eventIds.add(id);
  const valid=e.kind==="capture"&&e.from==="capture"&&e.to==="pending"||e.kind==="place"&&e.from==="pending"&&["pc","party"].includes(e.to)||e.kind==="withdraw"&&e.from==="pc"&&e.to==="party"||e.kind==="deposit"&&e.from==="party"&&e.to==="pc";
  if(!valid)throw Error("Invalid adventure event transition");
  const pokemonId=requireAdventureId(e.pokemonId),snapshot=cleanAdventureSnapshot(e.snapshot);
  if(snapshot.instanceId!==pokemonId)throw Error("Mismatched adventure event identity");
  const swapped=e.swapped==null?null:cleanAdventureSnapshot(e.swapped);
  if(swapped&&(e.to!=="party"||swapped.instanceId===pokemonId))throw Error("Invalid historical swap");
  return {id,at:e.at,kind:e.kind,pokemonId,correlationId:requireAdventureId(e.correlationId),from:e.from,to:e.to,snapshot,...(swapped?{swapped}:{})};
 });
 return {pc,pending,events};
}
export function migrateAdventureParty(state) {
 const next=JSON.parse(JSON.stringify(state));
 if(!Array.isArray(next.party)||next.party.length!==6)throw Error("Invalid party");
 if(Object.hasOwn(next,"adventureStorage"))throw Error("Adventure storage already exists; migration is not repair");
 const used=new Set(next.party.filter(p=>p?.name&&p.instanceId).map(p=>p.instanceId));
 for(let i=0;i<6;i++){
  const p=next.party[i];if(!p?.name||p.instanceId)continue;
  let id="legacy-party-"+(i+1);while(used.has(id))id+="-legacy";
  p.instanceId=id;used.add(id);
 }
 const ids=next.party.filter(p=>p?.name).map(p=>p.instanceId);
 if(ids.some(id=>!adventureId(id))||new Set(ids).size!==ids.length)throw Error("Invalid legacy identities");
 next.adventureStorage={pc:[],pending:[],events:[]};return next;
}
export function adventureTransfer(state,command,blankSlot,pcCapacity=300) {
 const copy=value=>JSON.parse(JSON.stringify(value));
 const fail=message=>{throw new Error(message)};
 if(!state||!Array.isArray(state.party)||state.party.length!==6||!blankSlot||blankSlot.name)fail("Invalid party or empty slot");
 if(!Number.isSafeInteger(pcCapacity)||pcCapacity<1||pcCapacity>ADVENTURE_PC_LIMIT)fail("Invalid PC capacity");
 if(!command||!adventureId(command.id)||command.correlationId!=null&&!adventureId(command.correlationId)||!Number.isSafeInteger(command.at)||command.at<0)fail("Invalid command identity");
 const next=copy(state);
 const store=next.adventureStorage;
 if(!store||!Array.isArray(store.pc)||!Array.isArray(store.pending)||!Array.isArray(store.events))fail("Invalid adventure storage");
 if(store.pending.length>ADVENTURE_PENDING_LIMIT||store.events.length>=ADVENTURE_EVENT_LIMIT)fail("Adventure storage or history limit reached; export before continuing");
 next.adventureStorage=store;
 const all=[...next.party.filter(p=>p?.name),...store.pc,...store.pending];
 const ids=new Set();
 for(const p of all){if(!p||typeof p.name!=="string"||!p.name.trim()||!adventureId(p.instanceId)||ids.has(p.instanceId))fail("Missing or duplicate Pokémon identity");ids.add(p.instanceId)}
 if(store.events.some(e=>e.id===command.id))fail("Duplicate adventure command");
 if(store.pc.length>pcCapacity)fail("PC exceeds capacity");
 const snapshot=p=>cleanAdventureSnapshot(p);
 const addPC=p=>{if(store.pc.length>=pcCapacity)fail("PC is full");store.pc.push(p)};
 const partyIndex=id=>next.party.findIndex(p=>p?.name&&p.instanceId===id);
 const freeIndex=()=>next.party.findIndex(p=>!p?.name&&!p?.nickname&&!p?.image&&!p?.instanceId);
 let p,from,to,swapped=null;
 if(command.kind==="capture"){
  p=copy(command.pokemon??{});
  if(typeof p.name!=="string"||!p.name.trim()||!adventureId(p.instanceId)||ids.has(p.instanceId))fail("Invalid or existing captured Pokémon identity");
  if(store.pending.length>=ADVENTURE_PENDING_LIMIT)fail("Resolve pending captures before adding more");
  store.pending.push(p);from="capture";to="pending";
 }else if(command.kind==="place"||command.kind==="withdraw"){
  const source=command.kind==="place"?store.pending:store.pc;
  const index=source.findIndex(x=>x.instanceId===command.pokemonId);
  if(index<0)fail("Pokémon is not at the expected source");
  p=source[index];from=command.kind==="place"?"pending":"pc";
  if(command.kind==="place"&&command.destination==="pc"){source.splice(index,1);addPC(p);to="pc"}
  else{
   if(command.kind==="place"&&command.destination!=="party")fail("Invalid placement destination");
   const slot=command.replaceId?partyIndex(command.replaceId):freeIndex();
   if(slot<0)fail("Choose an available party slot or a valid replacement");
   if(command.replaceId)swapped=next.party[slot];
   source.splice(index,1);
   if(swapped)addPC(swapped);
   next.party[slot]=p;to="party";
  }
 }else if(command.kind==="deposit"){
  const slot=partyIndex(command.pokemonId);if(slot<0)fail("Pokémon is not in the party");
  p=next.party[slot];addPC(p);next.party[slot]=copy(blankSlot);from="party";to="pc";
 }else fail("Unknown adventure command");
 store.events.push({id:command.id,at:command.at,kind:command.kind,pokemonId:p.instanceId,correlationId:command.correlationId??command.id,from,to,snapshot:snapshot(p),...(swapped?{swapped:snapshot(swapped)}:{})});
 return next;
}
