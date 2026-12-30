import {cleanAwe,cleanAweEffect,cleanConduitLink,conduitId} from './conduit-presentation.mjs';
import {cleanLinkEvidence,linkTimeline,cleanLinkWidget,projectLinkWidget} from './link-evidence.mjs';
import {cleanComponents} from './components.mjs';
export const W=1920,H=1080,scenes=["balanced","gameplay","reaction","chatting","starting","intermission","ending"],parts=["game","camera","chat","party","header","footer"],statuses=["Healthy","Fainted","Poisoned","Burned","Paralyzed","Asleep","Frozen","Unknown"],themes={"emerald-signal":{"accent":"#79BD89","background":"#18241F","surface":"#22312A","foreground":"#D8D2C3"},"rejuvenation":{"accent":"#77e6c3","background":"#0c1821","surface":"#182c38","foreground":"#eff8f7"},"midnight":{"accent":"#b894ff","background":"#14111d","surface":"#231e30","foreground":"#f4effb"},"tide":{"accent":"#72e3d3","background":"#101c22","surface":"#19323a","foreground":"#e8faff"},"ember":{"accent":"#ffa86c","background":"#201419","surface":"#36232b","foreground":"#fff1e8"},"moss":{"accent":"#9ee49b","background":"#111b16","surface":"#20382a","foreground":"#eff9ef"},"terminal":{"accent":"#49e6e6","background":"#091419","surface":"#12282f","foreground":"#e5fbff"},"cartridge":{"accent":"#92aa59","background":"#1c2417","surface":"#303d24","foreground":"#e4ecc9"},"expedition":{"accent":"#c1a36c","background":"#22201c","surface":"#37312a","foreground":"#f6ead7"},"distortion":{"accent":"#ee81df","background":"#1b1028","surface":"#32203f","foreground":"#f9e6fc"},"league":{"accent":"#9db7ff","background":"#111826","surface":"#233047","foreground":"#f4f7ff"},"sakura":{"accent":"#f7afce","background":"#30232e","surface":"#4d3847","foreground":"#fff0f6"}, "professors-lab":{"accent":"#246a4b","background":"#e2dece","surface":"#c0d0bf","foreground":"#29443a"},"field-journal":{"accent":"#806238","background":"#c7b798","surface":"#e5d9bd","foreground":"#524831"},"championship":{"accent":"#d4ad58","background":"#171b24","surface":"#353c4a","foreground":"#edf0f1"}};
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
export const popupSpecs=Object.freeze({"caught":["Capture",4800,"#81f0b6",10],"encountered":["Encounter",2600,"#a0daff",5],"shiny":["Shiny",3500,"#ffe47b",16],"fainted":["Fainted",2500,"#ffa1a7",5],"evolved":["Evolution",4000,"#cbb3ff",12],"level-up":["Level up",2300,"#c5f785",7],"hatched":["Hatching",3500,"#93e8ed",10],"recovered":["Recovery",2300,"#88f0d5",7],"escaped":["Escape",2300,"#ffc493",4],"party-entry":["Party entry",2300,"#9deac9",8],"deposited":["PC deposit",2300,"#a3baff",7],"withdrawn":["PC withdrawal",2300,"#91f4dc",7],"swapped":["Party swap",2800,"#cbb3ff",8],"damaged":["Damage",2000,"#ffb1a0",3],"status":["Status",2000,"#dfc4ff",4],"badge":["Badge earned",3500,"#ffe18b",16],"gift":["Gift",3000,"#ffd3b1",9],"trade":["Trade",3200,"#ade0fa",9],"starter":["Starter",3200,"#a1efb2",10],"memorial":["Memorial",4000,"#d1c8da",0]});
export const popupKinds=Object.freeze(Object.keys(popupSpecs));
export const popupAnchors=['auto','top-right','top-left','bottom-right','bottom-left','center-top'];
export function cleanPopupSettings(v){return Object.fromEntries(popupKinds.map(k=>{const q=v?.[k]||{},p=popupSpecs[k];return[k,{enabled:q.enabled!==false,duration:int(q.duration,p[1],2000,6000),size:int(q.size,100,75,125),particles:int(q.particles,p[3],0,20),anchor:popupAnchors.includes(q.anchor)?q.anchor:'auto',color:/^#[0-9a-f]{6}$/i.test(q.color||'')?q.color:p[2]}]}))}
// Apply a named profile deliberately; retain explicit event enablement, color and anchor.
export function applyMotionPreset(value,name){
 if(!['standard','cinematic','competitive'].includes(name))throw Error('Unknown motion preset.');
 const settings=cleanPopupSettings(value);for(const [kind,cfg] of Object.entries(settings)){const spec=popupSpecs[kind];cfg.duration=kind==='caught'?4800:name==='cinematic'?Math.min(6000,Math.round(spec[1]*1.25)):name==='competitive'?2000:spec[1];cfg.size=name==='cinematic'?115:name==='competitive'?75:100;cfg.particles=name==='cinematic'?Math.min(20,Math.round(spec[3]*1.3)):name==='competitive'?0:spec[3];}
 return settings;
}
export function popupKind(e){return popupKinds.includes(e?.kind)?e.kind:'caught'}
export function popupText(kind,name){const n=String(name||'').trim().slice(0,48);switch(kind){case 'encountered':return 'Encountered '+n+'!';case 'shiny':return 'Shiny '+n+'!';case 'fainted':return n+' Fainted!';case 'evolved':return n+' Evolved!';case 'level-up':return n+' Leveled Up!';case 'hatched':return n+' Hatched!';case 'recovered':return n+' Recovered!';case 'escaped':return n+' Escaped!';case 'party-entry':return n+' Joined the Party!';case 'deposited':return n+' Sent to PC';case 'withdrawn':return n+' Returned from PC';case 'swapped':return n+' Joined the Party';case 'damaged':return n+' Took Damage';case 'status':return n+' Status Changed';case 'badge':return n+' Earned!';case 'gift':return n+' Received!';case 'trade':return n+' Traded!';case 'starter':return n+' Chosen!';case 'memorial':return 'Remembering '+n;default:return 'Caught '+n+'!'}}
export function cleanCatchEvent(v){return v&&typeof v.id==="string"&&/^[0-9a-f-]{36}$/i.test(v.id)&&typeof v.name==="string"&&v.name.trim()&&Number.isSafeInteger(v.at)&&v.at>=0?{id:v.id,name:v.name.trim().slice(0,48),at:v.at,...(v.aweEffect!==undefined?{aweEffect:cleanAweEffect(v.aweEffect)}:{}),...(popupKinds.includes(v.kind)?{kind:v.kind}:{}),...(v.shiny===true?{shiny:true}:{}),...(v.deliveryVersion===1?{deliveryVersion:1}:{}),...(v.kind==='caught'&&v.assumedCaught===true?{assumedCaught:true}:{}),...(typeof v.ball==="string"&&v.ball?{ball:str(v.ball,"",32)}:{}),...(typeof v.image==="string"&&v.image.length<=120000&&/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(v.image)?{image:v.image,artFrames:v.artFrames===2?2:1}:{}),...(v.kind==='evolved'&&v.observedEvolution===true&&typeof v.previousName==='string'&&v.previousName.trim()?{observedEvolution:true,previousName:str(v.previousName,'',48),...(typeof v.previousImage==='string'&&v.previousImage.length<=120000&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v.previousImage)?{previousImage:v.previousImage,previousArtFrames:v.previousArtFrames===2?2:1}:{})}:{})}:null}
export const CATCH_BATCH_LIMIT=6;
export function cleanCatchBatch(v){
 if(!Array.isArray(v))return [];
 const ids=new Set(),events=[];for(const item of v.slice(0,CATCH_BATCH_LIMIT)){const event=cleanCatchEvent(item);if(event&&!ids.has(event.id)){ids.add(event.id);events.push(event)}}
 return events;
}
// Only explicitly persisted operator queue IDs may restore unpublished effects.
export function restorePendingCatches(draft,ids,published){
 if(!Array.isArray(ids))return [];
 const allowed=new Set(ids.filter(id=>typeof id==='string').slice(0,CATCH_BATCH_LIMIT));
 const sent=new Set([...cleanCatchBatch(published?.catchBatch),cleanCatchEvent(published?.catchEvent)].filter(Boolean).map(e=>e.id));
 return cleanCatchBatch(draft?.catchBatch).filter(e=>allowed.has(e.id)&&!sent.has(e.id));
}
export function emptySlot(){return{instanceId:"",name:"",nickname:"",level:"",...cleanVitals(),image:"",artSource:"",artFrames:1,formLabel:"",shiny:false}}
export function cleanPartyDisplay(v={}){
 v=v||{};
 return {style:["projected","floating","ribbon","minimal","classic"].includes(v.style)?v.style:"projected",formation:v.formation==="line"?"line":"arc",scale:int(v.scale,100,60,150),glow:int(v.glow,35,0,100),projection:v.projection!==false,balls:v.balls!==false,status:v.status!==false,health:v.health!==false,percent:v.percent===true,level:v.level===true,species:v.species===true,empty:v.empty===true,shiny:v.shiny!==false};
}
// Schema-1 additive, bounded chat appearance; no audience authorization or
// private message data travels with a design or saved adventure.
export const CHAT_DISPLAY_DEFAULTS=Object.freeze({style:'panel',fontSize:24,maxMessages:8,opacity:100,spacing:8,radius:0,border:'none',font:'system',nameStyle:'accent',flow:'vertical',animation:'none',lifetime:0,emoteScale:100,showEmotes:false,showBadges:false,showTime:false,showIntermission:false});
export function cleanChatDisplay(value={}){const v=value&&typeof value==='object'?value:{},pick=(key,choices)=>choices.includes(v[key])?v[key]:CHAT_DISPLAY_DEFAULTS[key];return {style:pick('style',['panel','cards','minimal','adventure','ticker']),fontSize:int(v.fontSize,24,18,44),maxMessages:int(v.maxMessages,8,2,8),opacity:int(v.opacity,100,0,100),spacing:int(v.spacing,8,0,22),radius:int(v.radius,0,0,28),border:pick('border',['none','outline','accent']),font:pick('font',['system','pixel','mono']),nameStyle:pick('nameStyle',['accent','plain','viewer']),flow:pick('flow',['vertical','horizontal']),animation:pick('animation',['none','fade','slide']),lifetime:int(v.lifetime,0,0,180),emoteScale:int(v.emoteScale,100,75,175),showEmotes:v.showEmotes===true,showBadges:v.showBadges===true,showTime:v.showTime===true,showIntermission:v.showIntermission===true}}
// Preserve the exact legacy three-key schema-1 design when newer controls are
// at defaults. An absent default appearance retains the original fingerprint.
export function applyChatDisplay(state,value){const c=cleanChatDisplay(value),keys=Object.keys(c),changed=keys.filter(k=>c[k]!==CHAT_DISPLAY_DEFAULTS[k]);if(!changed.length)delete state.decor.chatDisplay;else state.decor.chatDisplay={style:c.style,fontSize:c.fontSize,maxMessages:c.maxMessages,...Object.fromEntries(changed.filter(k=>!['style','fontSize','maxMessages'].includes(k)).map(k=>[k,c[k]]))};return state}
export function chatDisplayPreset(name){const presets={default:{},transparent:{style:'minimal',opacity:0,spacing:4,maxMessages:4,animation:'fade'},adventure:{style:'adventure',font:'pixel',border:'accent',radius:8,spacing:12,fontSize:28,maxMessages:5,animation:'slide'},compact:{style:'cards',fontSize:20,spacing:4,maxMessages:8,opacity:82,animation:'fade'},lowerThird:{style:'ticker',flow:'horizontal',fontSize:30,maxMessages:3,opacity:65,lifetime:30,animation:'slide'},audience:{style:'cards',fontSize:30,spacing:14,border:'outline',radius:12,maxMessages:6,animation:'fade'}};return cleanChatDisplay(presets[name]||{})}
export function cleanIdleMedia(value){const choice=v=>v==='off'||typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)?v:'default';return {camera:choice(value?.camera),game:choice(value?.game)}}
export const idleClipKey=(region,hash)=>['camera','game'].includes(region)&&/^[a-f0-9]{64}$/.test(hash)?'idle-'+region+'-'+hash:'';
export const isIdleClipKey=key=>typeof key==='string'&&/^idle-(camera|game)-[a-f0-9]{64}$/.test(key);
export function defaults(style="emerald-signal"){const chosen=Object.hasOwn(themes,style)?style:"rejuvenation";return{schema:1,scene:"balanced",layouts:Object.fromEntries(scenes.map(s=>[s,preset(s,chosen)])),layers:Object.fromEntries(scenes.map(s=>[s,Object.keys(preset(s,chosen))])),theme:{...themes[chosen],style:chosen},creator:"Your channel",title:"A new adventure",game:"Pokémon Rejuvenation",episode:1,encounters:0,shiny:0,milestones:0,spoiler:true,note:"No spoilers. No guides. Just discovery.",party:Array.from({length:6},emptySlot),pc:[],pcBoxes:defaultPCBoxes(),pendingCaptures:[],adventureEvents:[],journal:[],encounterLog:[],challenge:false,challengeRules:"",challengeLimit:1,challengeMissed:true,poll:emptyPoll(),catchEvent:null,catchBatch:[],startingCountdown:cleanStartingCountdown(),decor:{idleMedia:cleanIdleMedia(),holdingMediaVersion:1,startingMedia:true,startingMediaRevision:'',intermissionMedia:true,intermissionMediaRevision:'',partyDisplay:cleanPartyDisplay(chosen==="emerald-signal"?{level:true,scale:115,glow:25}:{}),pattern:"grid",motion:chosen==="emerald-signal",celebrate:false,catchAlerts:true,popups:cleanPopupSettings(),components:[],art:"",opacity:25}}}
function str(v,f="",n=80){return typeof v==="string"?v.slice(0,n):f}
function int(v,f,min,max){return typeof v==="number"&&Number.isFinite(v)?Math.max(min,Math.min(max,Math.round(v))):f}
export function clampRect(v,f){const a=v&&typeof v==="object"?v:f;const w=int(a.w,f.w,80,W),h=int(a.h,f.h,42,H);return{x:int(a.x,f.x,0,W-w),y:int(a.y,f.y,0,H-h),w,h,visible:typeof a.visible==="boolean"?a.visible:f.visible}}
export const JOURNAL_LIMIT=100,ENCOUNTER_LIMIT=300;
export class ArchiveCapacityError extends Error { constructor(collection,limit){super(collection+" exceeds "+limit+" entries. Export the original backup before repairing; no records were discarded.");this.name="ArchiveCapacityError"} }
export function cleanState(v){if(!v||v.schema!==1)throw Error("Invalid schema");if(Array.isArray(v.journal)&&v.journal.length>JOURNAL_LIMIT)throw new ArchiveCapacityError("Journal",JOURNAL_LIMIT);if(Array.isArray(v.encounterLog)&&v.encounterLog.length>ENCOUNTER_LIMIT)throw new ArchiveCapacityError("Encounter log",ENCOUNTER_LIMIT);const s=defaults(Object.hasOwn(themes,v.theme?.style)?v.theme.style:"rejuvenation");s.scene=scenes.includes(v.scene)?v.scene:s.scene;for(const sc of scenes)for(const p of parts)s.layouts[sc][p]=clampRect(v.layouts?.[sc]?.[p],s.layouts[sc][p]);for(const k of ["accent","background","surface","foreground"])if(/^#[0-9a-f]{6}$/i.test(v.theme?.[k]||""))s.theme[k]=v.theme[k];for(const sc of scenes)s.layers[sc]=cleanLayerOrder(v.layers?.[sc],s.layers[sc]);s.theme.style=Object.hasOwn(themes,v.theme?.style)?v.theme.style:s.theme.style;for(const k of ["creator","title","game","note"])s[k]=str(v[k],s[k],k==="note"?180:80);for(const k of ["episode","encounters","shiny","milestones"])s[k]=int(v[k],s[k],0,999999);s.spoiler=typeof v.spoiler==="boolean"?v.spoiler:true;s.party=Array.from({length:6},(_,i)=>cleanPokemon(v.party?.[i]||{}));s.pc=Array.isArray(v.pc)?v.pc.map(p=>cleanPokemon(p||{})).filter(occupiedPokemon):[];if(s.pc.length>PC_CAPACITY)throw Error("PC capacity exceeded");normalizePokemonIds(s);s.pcBoxes=cleanPCBoxes(v.pcBoxes,s.pc);const ownedIds=new Set([...s.party,...s.pc].filter(occupiedPokemon).map(p=>p.instanceId));s.pendingCaptures=cleanPendingCaptures(v.pendingCaptures,ownedIds);s.adventureEvents=cleanAdventureEvents(v.adventureEvents);s.journal=Array.isArray(v.journal)?v.journal.filter(x=>x&&typeof x.text==="string").map(x=>({text:str(x.text,"",240),at:str(x.at,"",40),...sessionReference(x)})):[];s.encounterLog=Array.isArray(v.encounterLog)?v.encounterLog.filter(x=>x&&typeof x.area==="string"&&typeof x.species==="string").map(x=>({area:str(x.area,"",80),species:str(x.species,"",80),outcome:["Caught","Missed","Fainted","Seen","Death"].includes(x.outcome)?x.outcome:"Seen",at:str(x.at,"",40),...sessionReference(x)})):[];s.challenge=v.challenge===true;s.challengeRules=str(v.challengeRules,"",1500);s.challengeLimit=int(v.challengeLimit,1,1,6);s.challengeMissed=typeof v.challengeMissed==="boolean"?v.challengeMissed:true;s.poll=cleanPoll(v.poll);s.catchEvent=cleanCatchEvent(v.catchEvent);s.catchBatch=cleanCatchBatch(v.catchBatch);s.startingCountdown=cleanStartingCountdown(v.startingCountdown);const d=v.decor||s.decor;s.decor={idleMedia:cleanIdleMedia(d.idleMedia),holdingMediaVersion:1,startingMedia:d.holdingMediaVersion===1?d.startingMedia!==false:true,startingMediaRevision:typeof d.startingMediaRevision==='string'&&/^[a-f0-9]{64}$/.test(d.startingMediaRevision)?d.startingMediaRevision:'',intermissionMedia:d.holdingMediaVersion===1?d.intermissionMedia!==false:true,intermissionMediaRevision:typeof d.intermissionMediaRevision==='string'&&/^[a-f0-9]{64}$/.test(d.intermissionMediaRevision)?d.intermissionMediaRevision:'',partyDisplay:cleanPartyDisplay(d.partyDisplay),pattern:["grid","diagonal","rings","solid"].includes(d.pattern)?d.pattern:"grid",motion:d.motion===true,celebrate:d.celebrate===true,catchAlerts:d.catchAlerts!==false,popups:cleanPopupSettings(d.popups),components:cleanComponents(d.components),art:typeof d.art==="string"&&d.art.length<=350000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(d.art)?d.art:"",opacity:int(d.opacity,25,0,100)};applyChatDisplay(s,d.chatDisplay);if(v.linkEvidence!==undefined)s.linkEvidence=cleanLinkEvidence(v.linkEvidence);if(v.conduitLink!==undefined)s.conduitLink=cleanConduitLink(v.conduitLink);if(v.linkWidget!==undefined)s.linkWidget=cleanLinkWidget(v.linkWidget);if(v.archivedPokemon!==undefined)s.archivedPokemon=cleanArchivedPokemon(v.archivedPokemon,ownedIds,new Set(s.pendingCaptures.map(x=>x.pokemon.instanceId)));if(v.hallOfFame!==undefined)s.hallOfFame=cleanHallOfFame(v.hallOfFame);if(v.adventureSessions!==undefined)s.adventureSessions=cleanAdventureSessions(v.adventureSessions);if(v.pokemonManagement!==undefined){const flags=cleanPokemonManagement(v.pokemonManagement);if(Object.keys(flags).length)s.pokemonManagement=flags;}if(v.adventureMilestones!==undefined)s.adventureMilestones=cleanAdventureMilestones(v.adventureMilestones);validateSessionReferences(s);return s}
export function onAir(s){const {journal,encounterLog,challengeRules,challengeLimit,challengeMissed,pc,pcBoxes,pendingCaptures,adventureEvents,linkEvidence,conduitLink,linkWidget,linkWidgetText,archivedPokemon,hallOfFame,adventureSessions,pokemonManagement,adventureMilestones,...rest}=s;const widgetText=projectLinkWidget(s);return widgetText?{...rest,linkWidgetText:widgetText}:rest}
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
export function recordEncounter(log,entry,challenge=false){const area=str(entry.area,"",80).trim(),species=str(entry.species,"",80).trim();if(!area||!species)throw Error("Enter area and species");if(log.length>=ENCOUNTER_LIMIT)throw Error("Encounter log full; export your adventure before removing entries.");if(!["Caught","Missed","Fainted","Seen","Death"].includes(entry.outcome))throw Error("Invalid outcome");const rule=typeof challenge==="object"&&challenge!==null?challenge:{enabled:challenge,limit:1,countMissed:true};const counted=x=>x==="Caught"||(rule.countMissed!==false&&x==="Missed");if(rule.enabled&&counted(entry.outcome)&&log.filter(x=>x.area.trim().toLowerCase()===area.toLowerCase()&&counted(x.outcome)).length>=int(rule.limit,1,1,6))throw Error("Encounter already recorded for this area (allowance reached)");return [...log,{area,species,outcome:entry.outcome,at:str(entry.at,"",40),...sessionReference(entry)}]}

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
export function archiveSummary(s,dex=livingDex(s)){
 const log=s.encounterLog||[];
 return {discovered:dex.entries.length,caught:log.filter(x=>x.outcome==='Caught').length,missed:log.filter(x=>x.outcome==='Missed').length,deaths:log.filter(x=>x.outcome==='Death').length,notes:s.journal.length,captures:recordedEvents(s).events.filter(e=>e.kind==='caught').length,stored:(s.pc||[]).length,owned:s.party.filter(occupiedPokemon).length+(s.pc||[]).length+(s.pendingCaptures||[]).length};
}

// Private derived archive views. Input is the existing normalized schema-1 draft.
// Names are recorded labels, not external species IDs. Blank forms remain unknown.
const archiveKey=v=>typeof v==='string'?v.trim().toLowerCase():'';
const acquisitionKind=e=>['caught','starter','gift','trade'].includes(e.kind)||e.kind==='hatched'&&!e.previousName&&!e.previousLevel;
function recordedEvents(s){const seen=new Map(),conflicts=new Set();let duplicateIds=0;for(const e of s.adventureEvents||[]){if(!e?.id||!e.pokemonId)continue;if(seen.has(e.id)){duplicateIds++;if(JSON.stringify(seen.get(e.id))!==JSON.stringify(e))conflicts.add(e.id);continue}seen.set(e.id,e)}return {events:[...seen.values()].filter(e=>!conflicts.has(e.id)),duplicateIds,conflictingIds:conflicts.size}}
function archivePlacements(s){return [...s.party.flatMap((p,i)=>occupiedPokemon(p)?[{pokemon:p,kind:'party',slot:i}]:[]),...(s.pc||[]).map(p=>({pokemon:p,kind:'pc',box:s.pcBoxes?.names[s.pcBoxes?.placements[p.instanceId]]||''})),...(s.pendingCaptures||[]).map(p=>({pokemon:p.pokemon,kind:'pending',method:p.method,at:p.at})),...(s.archivedPokemon||[]).map(p=>({pokemon:p.pokemon,kind:'archived',at:p.at}))]}
export function livingDex(s){
 const rows=new Map(),{events,duplicateIds,conflictingIds}=recordedEvents(s);
 function row(name){const key=archiveKey(name);if(!key)return null;if(!rows.has(key))rows.set(key,{key,name:name.trim(),encounters:0,encounterCaught:0,acquisitions:0,evolutionsInto:0,evolutionsFrom:0,shinyRecorded:false,party:0,pc:0,pending:0,forms:new Map(),unknownFormEvidence:false,image:'',artFrames:1,artSample:null});return rows.get(key)}
 for(const e of s.encounterLog||[]){const r=row(e.species);if(!r)continue;r.encounters++;if(e.outcome==='Caught')r.encounterCaught++;r.unknownFormEvidence=true}
 for(const e of events){const r=row(e.name);if(r){r.unknownFormEvidence=true;r.shinyRecorded ||= e.shiny===true;if(acquisitionKind(e))r.acquisitions++;if(e.kind==='evolved')r.evolutionsInto++}if(['evolved','hatched'].includes(e.kind)&&e.previousName){const previous=row(e.previousName);if(previous){if(e.kind==='evolved')previous.evolutionsFrom++;previous.unknownFormEvidence=true}}if(e.otherId&&e.otherName){const other=row(e.otherName);if(other)other.unknownFormEvidence=true}}
 for(const {pokemon:p,kind} of archivePlacements(s)){const r=row(p.name);if(!r)continue;r[kind]=(r[kind]||0)+1;r.shinyRecorded ||= p.shiny===true;const form=archiveKey(p.formLabel);if(form){if(!r.forms.has(form))r.forms.set(form,{label:p.formLabel.trim(),current:0,shiny:0});const f=r.forms.get(form);if(kind!=='archived'){f.current++;if(p.shiny)f.shiny++}}else r.unknownFormEvidence=true;if(p.image&&!r.image){r.image=p.image;r.artFrames=p.artFrames}
  // A species card may illustrate one actual member. Group-level shiny
  // history and incomplete encounter rows are not artwork identity evidence.
  if(!r.artSample&&p.instanceId&&p.formLabel&&p.name!=='Egg')
   r.artSample={instanceId:p.instanceId,name:p.name,nickname:p.nickname,formLabel:p.formLabel,shiny:p.shiny===true};}
 return {entries:[...rows.values()].map(r=>({...r,forms:[...r.forms.values()]})).sort((a,b)=>a.key.localeCompare(b.key)),duplicateEventIds:duplicateIds,conflictingEventIds:conflictingIds,completion:null};
}
export function pokemonBiography(s,instanceId){
 if(typeof instanceId!=='string'||!instanceId)return null;
 const placement=archivePlacements(s).find(p=>p.pokemon.instanceId===instanceId),{events,duplicateIds,conflictingIds}=recordedEvents(s);
 const primary=events.filter(e=>e.pokemonId===instanceId),related=events.filter(e=>e.pokemonId!==instanceId&&e.otherId===instanceId);
 if(!placement&&!primary.length&&!related.length)return null;
 const p=placement?.pokemon,last=primary.at(-1),acquisitions=primary.filter(acquisitionKind),evolutions=primary.filter(e=>e.kind==='evolved').map(e=>({id:e.id,at:e.at,from:e.previousName||null,to:e.name||null}));
 // Do not borrow the primary participant's level/status/ball for a related swap.
 const acquisition=acquisitions[0];
 return {instanceId,current:p?{name:p.name||null,nickname:p.nickname||null,formLabel:p.formLabel||null,level:p.level||null,shiny:p.shiny,status:p.status,hp:p.hp,ball:ballName(p)||null,placement:placement.kind,slot:placement.slot??null,box:placement.box||null}:null,
  acquisition:acquisition?{method:acquisition.kind,at:acquisition.at||null,name:acquisition.name||null,level:acquisition.level||null,ball:acquisition.ball||null}:placement?.kind==='pending'?{method:placement.method,at:placement.at||null,name:null,level:null,ball:null}:null,
  acquisitionEventCount:acquisitions.length,evolutions,lastRecorded:last?{name:last.name||null,level:last.level||null,status:last.status||null,at:last.at||null}:null,
  counts:{primary:primary.length,related:related.length,faintEvents:primary.filter(e=>e.kind==='fainted').length,storageEvents:primary.filter(e=>['party-entry','deposited','withdrawn','swapped','box-move'].includes(e.kind)).length+related.filter(e=>e.kind==='swapped').length},duplicateEventIds:duplicateIds,conflictingEventIds:conflictingIds,
  historicalFormsRecorded:false,historicalNicknamesRecorded:false,heldItemsRecorded:false,individualEncounterLinksRecorded:false};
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

export function cleanPokemon(p={}){return{instanceId:typeof p.instanceId==="string"&&/^[a-zA-Z0-9_-]{1,80}$/.test(p.instanceId)?p.instanceId:"",name:str(p.name,"",48),nickname:str(p.nickname,"",40),level:str(p.level,"",12),...cleanVitals(p),image:typeof p.image==="string"&&p.image.length<=450000&&/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(p.image)?p.image:"",artSource:str(p.artSource,"",160),artFrames:p.artFrames===2?2:1,formLabel:str(p.formLabel,"",60),shiny:p.shiny===true,...(p.awe!==undefined?{awe:cleanAwe(p.awe)}:{})}}

export const PC_CAPACITY=1500,PC_BOX_COUNT=50,PC_BOX_SIZE=30;
function defaultPCBoxes(){return {names:Array.from({length:PC_BOX_COUNT},(_,i)=>'Box '+(i+1)),placements:{},cells:{}}}
function cleanPCBoxes(value,pc){
 const result=defaultPCBoxes(),counts=Array(PC_BOX_COUNT).fill(0),pairs=[];
 if(Array.isArray(value?.names))result.names=result.names.map((name,i)=>str(value.names[i],name,32).trim()||name);
 const prior=value?.placements||{};
 for(const p of pc){const i=Object.hasOwn(prior,p.instanceId)?prior[p.instanceId]:-1;if(Number.isInteger(i)&&i>=0&&i<PC_BOX_COUNT){if(counts[i]>=PC_BOX_SIZE)throw Error('PC box exceeds capacity; export before repairing.');counts[i]++;pairs.push([p.instanceId,i])}}
 const known=new Set(pairs.map(([id])=>id));
 // Old schema-1 rosters without box metadata retain the historical 20-by-25 placement.
 const legacyLayout=value==null&&pc.length<=500;
 for(const p of pc){if(known.has(p.instanceId))continue;const i=counts.findIndex((n,i)=>legacyLayout?i<20&&n<25:n<PC_BOX_SIZE);if(i<0)throw Error('PC boxes are full.');counts[i]++;pairs.push([p.instanceId,i])}
 // Preserve canonical roster order so save/reload fingerprints are stable.
 const placement=new Map(pairs);result.placements=Object.fromEntries(pc.map(p=>[p.instanceId,placement.get(p.instanceId)]));
 // Older schema-1 saves retain membership and receive deterministic first-free cells.
 // Explicit coordinates are reserved first; corrupt active positions fail closed.
 const priorCells=value?.cells;
 if(priorCells!==undefined&&(!priorCells||typeof priorCells!=='object'||Array.isArray(priorCells)||Object.keys(priorCells).length>PC_CAPACITY))throw Error('Invalid PC cell map; export the original project before repairing.');
 const used=Array.from({length:PC_BOX_COUNT},()=>new Set()),cells=new Map();
 for(const p of pc){const id=p.instanceId,box=placement.get(id);if(!Object.hasOwn(priorCells||{},id))continue;const cell=priorCells[id];if(!known.has(id)||!validCell(cell)||used[box].has(cell))throw Error('Invalid or duplicate PC cell; export the original project before repairing.');used[box].add(cell);cells.set(id,cell);}
 for(const p of pc){const id=p.instanceId,box=placement.get(id);if(cells.has(id))continue;const cell=Array.from({length:PC_BOX_SIZE},(_,i)=>i).find(i=>!used[box].has(i));if(cell===undefined)throw Error('PC box is full.');used[box].add(cell);cells.set(id,cell);}
 result.cells=Object.fromEntries(pc.map(p=>[p.instanceId,cells.get(p.instanceId)]));return result;
}
// A pre-cell fingerprint may be rebased only when the published revision and every
// old field still match, and the current cells equal the deterministic migration.
export function legacyPCLayoutState(s){if(!s?.pcBoxes||!s.pcBoxes.cells)return null;const {cells,...pcBoxes}=s.pcBoxes;if(JSON.stringify(cleanPCBoxes(pcBoxes,s.pc).cells)!==JSON.stringify(cells))return null;return {...s,pcBoxes};}
export function projectFingerprint(s){const str=JSON.stringify(s);let a=2166136261,b=5381;for(let i=0;i<str.length;i++){const n=str.charCodeAt(i);a=Math.imul(a^n,16777619);b=Math.imul(b,33)^n}return str.length+':'+(a>>>0).toString(16)+':'+(b>>>0).toString(16)}
export function reconcilePCBaseFingerprint(s,{base,revision,baseFingerprint}={}){if(base!==revision||!baseFingerprint)return baseFingerprint;const current=projectFingerprint(s);if(baseFingerprint===current)return current;const legacy=legacyPCLayoutState(s);return legacy&&projectFingerprint(legacy)===baseFingerprint?current:baseFingerprint;}
export function pcBoxCounts(s){const counts=Array(PC_BOX_COUNT).fill(0);for(const p of s.pc){const i=s.pcBoxes.placements[p.instanceId];if(Number.isInteger(i)&&i>=0&&i<PC_BOX_COUNT)counts[i]++}return counts}
function validBox(i){return Number.isInteger(i)&&i>=0&&i<PC_BOX_COUNT}
function validCell(i){return Number.isInteger(i)&&i>=0&&i<PC_BOX_SIZE}
export function pcBoxCells(s,box){if(!validBox(box))throw Error('Choose a valid PC box.');const cells=Array(PC_BOX_SIZE).fill(null);for(const p of s.pc){const id=p.instanceId;if(s.pcBoxes.placements[id]===box){const cell=s.pcBoxes.cells[id];if(!validCell(cell)||cells[cell]!==null)throw Error('Invalid or duplicate PC cell.');cells[cell]=id;}}return cells;}
function setPCPlacement(s,id,box,cell){s.pcBoxes.placements=Object.fromEntries([...Object.entries(s.pcBoxes.placements),[id,box]]);s.pcBoxes.cells=Object.fromEntries([...Object.entries(s.pcBoxes.cells),[id,cell]]);}
function clearPCPlacement(s,id){delete s.pcBoxes.placements[id];delete s.pcBoxes.cells[id];}
function putInBox(s,id,box,cell){if(!validBox(box))throw Error('Choose a valid PC box.');if(cell!==undefined&&!validCell(cell))throw Error('Choose a valid PC cell.');if(s.pcBoxes.placements[id]===box&&Object.hasOwn(s.pcBoxes.placements,id)&&cell===undefined)return;const used=new Set(Object.entries(s.pcBoxes.placements).filter(([other,b])=>other!==id&&b===box).map(([other])=>s.pcBoxes.cells[other]));if(used.size>=PC_BOX_SIZE)throw Error('This PC box is full. Choose another box.');const dest=cell??Array.from({length:PC_BOX_SIZE},(_,i)=>i).find(i=>!used.has(i));if(used.has(dest))throw Error('PC cell is occupied. Choose another cell.');setPCPlacement(s,id,box,dest);}
// Endpoints carry the observed identity; a stale or external gesture cannot target another individual.
export function transferTrainerPokemon(s,{source,target}={}){
 const next=cleanState(s);function endpoint(e){if(!e||typeof e.id!=='string')throw Error('Invalid storage move.');let id;if(e.kind==='party'){if(!Number.isInteger(e.slot)||e.slot<0||e.slot>=6)throw Error('Choose a valid party slot.');id=occupiedPokemon(next.party[e.slot])?next.party[e.slot].instanceId:'';}else if(e.kind==='pc'){if(!validBox(e.box)||!validCell(e.cell))throw Error('Choose a valid PC cell.');id=pcBoxCells(next,e.box)[e.cell]||'';}else throw Error('Invalid storage endpoint.');if(id!==e.id)throw Error('Storage changed. Select the Pokémon and destination again.');return id;}
 const id=endpoint(source),other=endpoint(target);if(!id)throw Error('Source slot is empty.');if(id===other)return next;
 if(source.kind==='party'&&target.kind==='party'){
  const party=next.party.slice();
  [party[source.slot],party[target.slot]]=[party[target.slot],party[source.slot]];
  return commitAdventure(next,party,next.pc,[]);
 }
 if(source.kind==='party')return transferPokemon(next,other?{slot:source.slot,pcId:other}:{slot:source.slot,box:target.box,cell:target.cell});
 if(target.kind==='party')return transferPokemon(next,{slot:target.slot,pcId:id});
 const events=[];if(source.box!==target.box){for(const [member,from,to] of [[id,source.box,target.box],[other,target.box,source.box]])if(member){const p=next.pc.find(p=>p.instanceId===member);events.push({...adventureEvent(p,'box-move'),fromBox:next.pcBoxes.names[from],toBox:next.pcBoxes.names[to]});}}
 setPCPlacement(next,id,target.box,target.cell);if(other)setPCPlacement(next,other,source.box,source.cell);return commitAdventure(next,next.party,next.pc,events);
}
export function renamePCBox(s,box,name){const next=cleanState(s);if(!validBox(box))throw Error('Choose a valid PC box.');const label=String(name||'').trim();if(!label||label.length>32)throw Error('Enter a box name of 1–32 characters.');next.pcBoxes.names[box]=label;return commitAdventure(next,next.party,next.pc,[])}
export function movePCPokemon(s,id,box){const next=cleanState(s),p=next.pc.find(x=>x.instanceId===id);if(!p)throw Error('Stored Pokémon no longer exists.');const from=next.pcBoxes.placements[id];if(from===box)return next;putInBox(next,id,box);return commitAdventure(next,next.party,next.pc,[{...adventureEvent(p,'box-move'),fromBox:next.pcBoxes.names[from],toBox:next.pcBoxes.names[box]}])}
// Private flags keyed by stable instance identity, never by species, slot or box.
// Retain flags for archived/temporarily absent IDs rather than silently losing them.
export const POKEMON_MANAGEMENT_LIMIT=2500;
function cleanPokemonManagement(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length>POKEMON_MANAGEMENT_LIMIT)throw Error('Invalid Pokémon management records or capacity exceeded; export a backup.');
 const result=[];for(const [id,row] of Object.entries(value)){
  if(!/^[a-zA-Z0-9_-]{1,80}$/.test(id)||['__proto__','constructor','prototype'].includes(id)||!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).some(k=>!['favorite','protected'].includes(k))||Object.values(row).some(v=>typeof v!=='boolean'))throw Error('Invalid Pokémon management record; original records retained.');
  if(row.favorite||row.protected)result.push([id,{favorite:row.favorite===true,protected:row.protected===true}]);
 }return Object.fromEntries(result.sort(([a],[b])=>a<b?-1:a>b?1:0));
}
export function pokemonManagement(s,id){const row=Object.hasOwn(s.pokemonManagement||{},id)?s.pokemonManagement[id]:null;return {favorite:row?.favorite===true,protected:row?.protected===true};}
export function setPokemonManagement(s,id,patch){
 const next=cleanState(s);if(![...next.party,...next.pc].some(p=>occupiedPokemon(p)&&p.instanceId===id))throw Error('Pokémon is not in the active roster.');
 if(!patch||typeof patch!=='object'||Array.isArray(patch)||!Object.keys(patch).length||Object.keys(patch).some(k=>!['favorite','protected'].includes(k))||Object.values(patch).some(v=>typeof v!=='boolean'))throw Error('Invalid management flag; use a boolean.');
 next.pokemonManagement={...(next.pokemonManagement||{}),[id]:{...pokemonManagement(next,id),...patch}};
 return commitAdventure(next,next.party,next.pc,[]);
}
export function movePCPokemonBatch(s,ids,box){
 const next=cleanState(s);if(!validBox(box))throw Error('Choose a valid PC box.');
 if(!Array.isArray(ids)||!ids.length||ids.length>PC_CAPACITY||ids.some(id=>typeof id!=='string'))throw Error('Select valid stored Pokémon.');
 if(new Set(ids).size!==ids.length)throw Error('Duplicate Pokémon selection.');
 const roster=new Map(next.pc.map(p=>[p.instanceId,p]));if(ids.some(id=>!roster.has(id)))throw Error('A selected stored Pokémon no longer exists.');
 const moves=ids.filter(id=>next.pcBoxes.placements[id]!==box);if(pcBoxCounts(next)[box]+moves.length>PC_BOX_SIZE)throw Error('Destination PC box capacity exceeded. No Pokémon moved.');
 const events=moves.map(id=>{const from=next.pcBoxes.placements[id];return {...adventureEvent(roster.get(id),'box-move'),fromBox:next.pcBoxes.names[from],toBox:next.pcBoxes.names[box]};});
 for(const id of moves)putInBox(next,id,box);
 return moves.length?commitAdventure(next,next.party,next.pc,events):next;
}
export function selectPCPokemon(s,{box=null,query='',filter='all',sort='storage'}={}){
 const q=String(query).trim().toLowerCase(),rows=s.pc.filter(p=>(box===null||s.pcBoxes.placements[p.instanceId]===box)&&(!q||[p.name,p.nickname,p.formLabel,ballName(p),p.status].join(' ').toLowerCase().includes(q))&&(filter==='all'||filter==='favorite'&&pokemonManagement(s,p.instanceId).favorite||filter==='protected'&&pokemonManagement(s,p.instanceId).protected||filter==='shiny'&&p.shiny||filter==='fainted'&&p.status==='Fainted'||filter==='healthy'&&p.status==='Healthy'||filter==='status'&&!['Healthy','Fainted'].includes(p.status)));
 const byName=(a,b)=>(a.nickname||a.name).localeCompare(b.nickname||b.name,undefined,{sensitivity:'base'});const level=p=>/^\d+$/.test(p.level)?Number(p.level):-1;
 if(sort==='name')rows.sort(byName);else if(sort==='level')rows.sort((a,b)=>level(b)-level(a)||byName(a,b));else if(sort==='shiny')rows.sort((a,b)=>Number(b.shiny)-Number(a.shiny)||byName(a,b));return rows;
}
// Private, read-only evidence derived from recorded order, not wall-clock order.
// Legacy/manual edits may not have events; a complete historical lineup is unknown.
export function historicalPartyEvidence(s,eventId){
 const {events,duplicateIds,conflictingIds}=recordedEvents(s),end=events.findIndex(e=>e.id===eventId);if(end<0)return null;
 const members=new Map();let ambiguous=0;
 const snapshot=e=>({instanceId:e.pokemonId,name:e.name||null,level:e.level||null,status:e.status||null,hp:e.hp??null,slot:null,evidenceEventId:e.id});
 for(let i=0;i<=end;i++){const e=events[i];
  if(e.kind==='link-observed'||e.kind==='archived-record'){members.clear();ambiguous++;}
  else if(e.kind==='deposited'||e.kind==='box-move')members.delete(e.pokemonId);
  else if(e.kind==='swapped'){if(!e.otherId||e.otherId===e.pokemonId){ambiguous++;members.clear();continue}members.delete(e.otherId);members.set(e.pokemonId,snapshot(e))}
  else if(['party-entry','withdrawn'].includes(e.kind)||['level-up','leveled-down','evolved','fainted','recovered','damaged','status'].includes(e.kind)||e.kind==='hatched'&&!acquisitionKind(e))members.set(e.pokemonId,snapshot(e));
  else if(acquisitionKind(e))members.delete(e.pokemonId);
 }
 return {eventId,recordedOrder:end+1,at:events[end].at||null,members:[...members.values()],complete:false,slotsRecorded:false,capacityConflict:members.size>6,ambiguousTransitions:ambiguous,duplicateEventIds:duplicateIds,conflictingEventIds:conflictingIds};
}
export function encounterStatistics(s){
 const outcomes=['Caught','Missed','Fainted','Seen','Death'],counts=()=>Object.fromEntries(outcomes.map(k=>[k,0])),total=counts(),areas=new Map(),species=new Map();let unknown=0;
 function add(map,label,outcome){const key=archiveKey(label);if(!map.has(key))map.set(key,{label:key?label.trim():null,total:0,outcomes:counts(),unknown:0});const r=map.get(key);r.total++;if(outcomes.includes(outcome))r.outcomes[outcome]++;else r.unknown++}
 for(const e of s.encounterLog||[]){if(outcomes.includes(e.outcome))total[e.outcome]++;else unknown++;add(areas,e.area,e.outcome);add(species,e.species,e.outcome)}
 const sort=map=>[...map.values()].sort((a,b)=>b.total-a.total||(a.label||'').localeCompare(b.label||''));
 return {records:(s.encounterLog||[]).length,outcomes:total,unknown,areas:sort(areas),species:sort(species),acquisitions:recordedEvents(s).events.filter(acquisitionKind).length,individualEncounterLinksRecorded:false};
}

export function adventureTimeline(s,{query='',category='all',pokemonId=''}={}){
 const acquisitions=['caught','starter','gift','trade','hatched'],transfers=['party-entry','deposited','withdrawn','swapped','box-move'];
 const entries=[...recordedEvents(s).events].reverse().map(e=>({source:'pokemon',category:(e.kind==='link-observed'||e.kind==='caught'&&e.assumedCaught===true)?'observation':e.kind==='archived-record'?'storage':acquisitions.includes(e.kind)?'acquisition':transfers.includes(e.kind)?'storage':'progression',at:e.at,title:e.name+' · '+(e.kind==='caught'&&e.assumedCaught===true?'Caught (assumed from save)':e.kind==='link-observed'?(e.runtimeAcquisition==='direct'?'Live catch observed · placement follows game save':e.runtimeAcquisition==='inferred'?'New Pokémon observed live · capture inferred':e.assumedCaught?'Caught (assumed from save)':'Observed in save (not a gameplay event)'):e.kind==='archived-record'?'Archived record (not a gameplay loss)':e.kind)+(e.otherName?' · '+e.otherName:''),detail:[e.shiny?'Shiny':'',e.ball,e.level?'Lv. '+e.level:'',e.fromBox&&e.toBox?e.fromBox+' → '+e.toBox:'',e.previousName&&e.previousName!==e.name?'Previously '+e.previousName:'',e.kind==='link-observed'?[e.previousPlacement!==e.observedPlacement?e.previousPlacement:'',e.observedPlacement].filter(Boolean).join(' → '):'',e.archiveReason,e.evolutionCandidate?'Catalog-consistent evolution candidate; save observation only':'',e.confirmedFrom?'Creator-confirmed from an observation; confirmation time':''].filter(Boolean).join(' · '),event:e}));
 for(const e of s.encounterLog||[])entries.push({source:'encounter',category:'encounter',at:e.at,title:e.species+' · '+e.outcome,detail:e.area});
 entries.push(...linkTimeline(s));
 for(const h of s.adventureMilestones||[])entries.push({source:'milestone',category:'progression',at:h.at,title:h.label,detail:h.kind+' · Creator-confirmed · '+h.party.filter(occupiedPokemon).length+' team members'});
 for(const h of s.hallOfFame||[])entries.push({source:'hall',category:'progression',at:h.at,title:'Completion recorded · '+h.title,detail:h.game+' · '+h.party.filter(occupiedPokemon).length+' team members · Creator-confirmed'});
 for(const e of s.journal||[])entries.push({source:'journal',category:'journal',at:e.at,title:e.text,detail:'Journal note'});
 const q=String(query).trim().toLowerCase();return entries.filter(e=>(category==='all'||e.category===category)&&(!pokemonId||e.event&&(e.event.pokemonId===pokemonId||e.event.otherId===pokemonId))&&(!q||(e.title+' '+e.detail).toLowerCase().includes(q))).sort((a,b)=>(Date.parse(b.at)||0)-(Date.parse(a.at)||0));
}
export const PENDING_CAPTURE_LIMIT=12;
function cleanPendingCaptures(value,ownedIds){
 if(value===undefined)return [];
 if(!Array.isArray(value)||value.length>PENDING_CAPTURE_LIMIT)throw Error('Invalid pending captures or capacity exceeded; back up before repairing.');
 return value.map(row=>{
  const p=cleanPokemon(row?.pokemon||{});
  if(!p.name.trim()||!p.instanceId||ownedIds.has(p.instanceId))throw Error('Invalid or duplicate pending Pokémon; back up before repairing.');
  if(!['caught','starter','gift','trade','hatched'].includes(row.method))throw Error('Invalid pending acquisition method.');
  ownedIds.add(p.instanceId);
  const acquisitionId=row.acquisitionId;
  if(acquisitionId!==undefined&&!(typeof acquisitionId==='string'&&/^[0-9a-f-]{36}$/i.test(acquisitionId)))throw Error('Invalid pending acquisition event ID.');
  return {pokemon:p,method:row.method,at:str(row.at,'',40),...(acquisitionId?{acquisitionId}:{})};
 });
}
// A destination plan is private and can be revalidated after a modal is open.
export function captureDestinations(s){
 const full=s.pc.length>=PC_CAPACITY;
 return [...s.party.map((p,i)=>({destination:i,instanceId:p.instanceId||'',occupied:occupiedPokemon(p),available:!full||!occupiedPokemon(p)})),{destination:'pc',instanceId:'',occupied:false,available:!full}];
}
export function validateCaptureDestination(s,choice){
 const current=captureDestinations(s).find(x=>x.destination===choice?.destination);
 if(!current?.available||current.instanceId!==choice.instanceId||current.occupied!==choice.occupied)throw Error('Capture destination changed or is full. Choose again from pending placement.');
 return current.destination;
}
export const occupiedPokemon=p=>!!(p&&(p.name||p.nickname||p.image));
function normalizePokemonIds(s){
 const seen=new Set();for(const [group,list] of [['party',s.party],['pc',s.pc]])for(const [i,p] of list.entries()){
  if(!occupiedPokemon(p)){p.instanceId="";continue}
  let id=p.instanceId;if(!id||seen.has(id)){id='legacy-'+group+'-'+i;while(seen.has(id))id+='x'}
  p.instanceId=id;seen.add(id);
 }
}
const eventKinds=[...popupKinds,'leveled-down','box-move','link-observed','archived-record'];
// Never silently truncate valid adventure history during normalization or publication.
export const ADVENTURE_EVENT_LIMIT=10000;
function cleanEvolutionCandidate(v){
 if(!v||v.basis!=='catalog-consistent'||!['14.0.20','14.0.24','14.0.27'].includes(v.version)||![v.fromSpecies,v.toSpecies].every(x=>typeof x==='string'&&x.length>0&&x.length<=96)||v.fromSpecies===v.toSpecies||![v.fromForm,v.toForm].every(x=>Number.isSafeInteger(x)&&x>=0&&x<=255)||!Number.isSafeInteger(v.fromSave)||v.fromSave<0||!Number.isSafeInteger(v.toSave)||v.toSave!==v.fromSave+1)return {};
 return {evolutionCandidate:{basis:v.basis,version:v.version,fromSpecies:v.fromSpecies,toSpecies:v.toSpecies,fromForm:v.fromForm,toForm:v.toForm,fromSave:v.fromSave,toSave:v.toSave}};
}
function cleanAdventureEvents(v){
 if(!Array.isArray(v))return [];
 if(v.length>ADVENTURE_EVENT_LIMIT)throw Error('Adventure history limit reached. Export your project before starting a new adventure.');
 return v.filter(e=>e&&eventKinds.includes(e.kind)&&typeof e.id==='string'&&typeof e.pokemonId==='string').map(e=>({id:str(e.id,'',80),kind:e.kind,pokemonId:str(e.pokemonId,'',80),name:str(e.name,'',48),shiny:e.shiny===true,ball:str(e.ball,'',32),at:str(e.at,'',40),otherId:str(e.otherId,'',80),otherName:str(e.otherName,'',48),level:str(e.level,'',12),hp:e.hp===null?null:typeof e.hp==='number'?int(e.hp,0,0,100):null,status:str(e.status,'',32),previousName:str(e.previousName,'',48),previousLevel:str(e.previousLevel,'',12),...(conduitId(e.conduitEventId)?{conduitEventId:e.conduitEventId}:{}),...sessionReference(e),...(['caught','starter','gift','trade','hatched'].includes(e.kind)&&['queue-full','storage-limit'].includes(e.effectSkip)?{effectSkip:e.effectSkip}:{}),...(e.kind==='archived-record'?{archiveReason:str(e.archiveReason,'',80)}:{}),...(['caught','starter','gift','trade','hatched'].includes(e.kind)&&typeof e.confirmedFrom==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(e.confirmedFrom)?{confirmedFrom:e.confirmedFrom}:{}),...(e.kind==='box-move'?{fromBox:str(e.fromBox,'',32),toBox:str(e.toBox,'',32)}:{}),...(e.kind==='link-observed'?{observedPlacement:str(e.observedPlacement,'',32),...(['direct','inferred'].includes(e.runtimeAcquisition)&&e.id===e.pokemonId?{runtimeAcquisition:e.runtimeAcquisition,programEligible:e.programEligible===true}:{}),previousPlacement:str(e.previousPlacement,'',32),...(e.assumedCaught===true&&!e.previousName&&!e.previousPlacement&&e.name!=='Egg'?{assumedCaught:true}:{}),...cleanEvolutionCandidate(e.evolutionCandidate)}:{})}));
}
function adventureEvent(p,kind,other){return {id:globalThis.crypto.randomUUID(),kind,pokemonId:p.instanceId,name:p.name||p.nickname,shiny:p.shiny,ball:ballName(p),at:new Date().toISOString(),otherId:other?.instanceId||'',otherName:other?.name||other?.nickname||'',level:p.level,hp:p.hp,status:p.status}}
function commitAdventure(s,party,pc,events){
 const next=cleanState({...s,party,pc,adventureEvents:[...(s.adventureEvents||[]),...associateAdventureEvents(s,events)]});
 if(new TextEncoder().encode(JSON.stringify(next)).length>4000000)throw Error('Project storage limit reached. Export a backup or reduce custom artwork before continuing.');
 return next;
}
// Pure transaction boundary: inputs are not mutated; both roster and PC commit together.
export function transferPokemon(s,{slot,pcId,box,cell}={}){
 const next=cleanState(s),party=next.party,pc=next.pc;
 if(cell!==undefined&&(pcId!==undefined||!validBox(box)||!validCell(cell)))throw Error('Choose a valid empty PC cell.');
 if(!Number.isInteger(slot)||slot<0||slot>=6)throw Error('Choose a valid party slot.');
 const outgoing=party[slot],i=pcId===undefined?-1:pc.findIndex(p=>p.instanceId===pcId);
 if(pcId!==undefined&&i<0)throw Error('Stored Pokémon no longer exists.');
 if(i<0){if(!occupiedPokemon(outgoing))throw Error('Party slot is empty.');if(pc.length>=PC_CAPACITY)throw Error('PC is full.');if(box!==undefined)putInBox(next,outgoing.instanceId,box,cell);pc.push(outgoing);party[slot]=emptySlot();return commitAdventure(next,party,pc,[adventureEvent(outgoing,'deposited')]);}
 const incoming=pc[i];party[slot]=incoming;
 if(occupiedPokemon(outgoing)){const incomingBox=next.pcBoxes.placements[incoming.instanceId],incomingCell=next.pcBoxes.cells[incoming.instanceId];clearPCPlacement(next,incoming.instanceId);pc[i]=outgoing;setPCPlacement(next,outgoing.instanceId,incomingBox,incomingCell);return commitAdventure(next,party,pc,[adventureEvent(incoming,'swapped',outgoing)]);}
 pc.splice(i,1);clearPCPlacement(next,incoming.instanceId);return commitAdventure(next,party,pc,[adventureEvent(incoming,'withdrawn')]);
}
export function stageCapture(s,pokemon,method='caught'){
 const next=cleanState(s);if(next.pendingCaptures.length>=PENDING_CAPTURE_LIMIT)throw Error('Pending placement queue is full.');
 const p=cleanPokemon({...pokemon,instanceId:globalThis.crypto.randomUUID()});if(!p.name.trim())throw Error('Enter a Pokémon name.');
 if(!['caught','starter','gift','trade','hatched'].includes(method))throw Error('Unknown acquisition method.');
 const event=adventureEvent(p,method);
 next.pendingCaptures.push({pokemon:p,method,at:event.at,acquisitionId:event.id});return commitAdventure(next,next.party,next.pc,[event]);
}
export function discardPendingCapture(s,id){const next=cleanState(s);if(!next.pendingCaptures.some(x=>x.pokemon.instanceId===id))throw Error('Pending capture not found');next.pendingCaptures=next.pendingCaptures.filter(x=>x.pokemon.instanceId!==id);return next}
export function placePendingCapture(s,id,destination,{box}={}){
 const next=cleanState(s),pending=next.pendingCaptures.find(x=>x.pokemon.instanceId===id);
 if(!pending)throw Error('Pending capture no longer exists.');
 // Older pending entries were not recorded until placement.
 const p=pending.pokemon,events=pending.acquisitionId?[]:[adventureEvent(p,pending.method)];
 if(destination==='pc'){if(next.pc.length>=PC_CAPACITY)throw Error('PC is full.');if(box!==undefined)putInBox(next,p.instanceId,box);next.pc.push(p);events.push(adventureEvent(p,'deposited'))}
 else{if(!Number.isInteger(destination)||destination<0||destination>=6)throw Error('Choose a destination.');const old=next.party[destination];if(occupiedPokemon(old)){if(next.pc.length>=PC_CAPACITY)throw Error('PC is full.');if(box!==undefined)putInBox(next,old.instanceId,box);next.pc.push(old);events.push(adventureEvent(p,'swapped',old))}else events.push(adventureEvent(p,'party-entry'));next.party[destination]=p}
 next.pendingCaptures=next.pendingCaptures.filter(x=>x.pokemon.instanceId!==id);return commitAdventure(next,next.party,next.pc,events)
}
export function acquirePokemon(s,pokemon,destination){const next=stageCapture(s,pokemon);return placePendingCapture(next,next.pendingCaptures.at(-1).pokemon.instanceId,destination)}
// Deliberate gameplay transactions only. Manual edits and historical imports remain silent.
export function progressPokemon(s,slot,action,value){
 const next=cleanState(s);if(!Number.isInteger(slot)||slot<0||slot>=6||!occupiedPokemon(next.party[slot]))throw Error('Select an occupied party slot.');
 const old=next.party[slot];let p={...old},kind;
 if(action==='up'||action==='down'){p.level=adjustLevel(p.level,action==='up'?1:-1);kind=action==='up'?'level-up':'leveled-down'}
 else if(action==='faint'){p=updatePartyField(p,'status',old.status==='Fainted'?'Healthy':'Fainted');kind=p.status==='Fainted'?'fainted':'recovered'}
 else if(action==='heal'){p=updatePartyField(updatePartyField(p,'status','Healthy'),'hp',100);kind='recovered'}
 else if(action==='hp-down'||action==='hp-up'){p=updatePartyField(p,'hp',Math.max(0,Math.min(100,(old.hp??100)+(action==='hp-up'?10:-10))));kind=p.status==='Fainted'&&old.status!=='Fainted'?'fainted':p.hp>old.hp?'recovered':'damaged'}
 else if(action==='status'){p=updatePartyField(p,'status',value);kind=p.status==='Fainted'?'fainted':p.status==='Healthy'?'recovered':'status'}
 else if(action==='evolved'||action==='hatched'){const name=String(value||'').trim().slice(0,48);if(!name)throw Error('Enter the new species name.');p={...p,name,image:'',artSource:'',artFrames:1,formLabel:''};kind=action}
 else throw Error('Unknown gameplay action.');
 if(JSON.stringify(old)===JSON.stringify(p))return next;next.party[slot]=p;const event={...adventureEvent(p,kind),previousName:old.name,previousLevel:old.level};return commitAdventure(next,next.party,next.pc,[event])
}

// A published absolute deadline is the clock authority; ticks never mutate project state.
export const STARTING_COUNTDOWN_MAX=7200;
export function cleanStartingCountdown(value={}){
 const v=value&&typeof value==='object'?value:{};
 const durationSeconds=Number.isInteger(v.durationSeconds)&&v.durationSeconds>=1&&v.durationSeconds<=STARTING_COUNTDOWN_MAX?v.durationSeconds:300;
 const remainingMs=Number.isSafeInteger(v.remainingMs)?Math.max(0,Math.min(durationSeconds*1000,v.remainingMs)):durationSeconds*1000;
 const deadline=Number.isSafeInteger(v.deadline)&&v.deadline>0&&v.deadline<=8640000000000000?v.deadline:0;
 return {visible:v.visible===true,durationSeconds,remainingMs,deadline:v.visible===true?deadline:0};
}
export function startingRemainingMs(value,now=Date.now()){
 const c=cleanStartingCountdown(value);
 return c.deadline?Math.max(0,Math.min(c.durationSeconds*1000,c.deadline-now)):c.remainingMs;
}
export function startingClockText(value,now=Date.now()){
 const total=Math.ceil(startingRemainingMs(value,now)/1000),hours=Math.floor(total/3600),minutes=Math.floor(total%3600/60),seconds=total%60,pad=n=>String(n).padStart(2,'0');
 return (hours?pad(hours)+':':'')+pad(minutes)+':'+pad(seconds);
}
export function editStartingCountdown(value,action,durationSeconds,now=Date.now()){
 const c=cleanStartingCountdown(value),remaining=startingRemainingMs(c,now);
 if(action==='duration'){
  if(!Number.isInteger(durationSeconds)||durationSeconds<1||durationSeconds>STARTING_COUNTDOWN_MAX)throw Error('Choose a duration between 1 second and 120 minutes.');
  return {...c,durationSeconds,remainingMs:durationSeconds*1000,deadline:0};
 }
 if(action==='start'){
  if(c.visible&&c.deadline&&remaining>0)return c;
  const ms=remaining||c.durationSeconds*1000;
  return {...c,visible:true,remainingMs:ms,deadline:now+ms};
 }
 if(action==='pause')return {...c,visible:true,remainingMs:remaining,deadline:0};
 if(action==='reset')return {...c,visible:true,remainingMs:c.durationSeconds*1000,deadline:0};
 if(action==='hide')return {...c,visible:false,remainingMs:c.durationSeconds*1000,deadline:0};
 throw Error('Unknown countdown action.');
}

// Private immutable archived records. This is not an inferred in-game release or death.
export const ARCHIVED_POKEMON_LIMIT=500;
function cleanArchivedPokemon(value,owned,pending){
 if(!Array.isArray(value)||value.length>ARCHIVED_POKEMON_LIMIT)throw Error('Archived Pokémon capacity exceeded; export a backup before repair.');const ids=new Set([...owned,...pending]);
 return value.map(row=>{const pokemon=cleanPokemon(row?.pokemon||{});if(!pokemon.instanceId||!occupiedPokemon(pokemon)||ids.has(pokemon.instanceId)||!['not-observed','retired','confirmed-memorial'].includes(row?.reason)||typeof row.at!=='string'||!Number.isFinite(Date.parse(row.at))||new Date(row.at).toISOString()!==row.at)throw Error('Invalid or duplicate archived Pokémon; original records retained.');ids.add(pokemon.instanceId);return {pokemon,reason:row.reason,at:row.at};});
}
export function archivePokemonRecord(state,id,reason,{at=new Date().toISOString()}={}){
 const s=cleanState(state);if(pokemonManagement(s,id).protected)throw Error('This Pokémon is protected from archiving. Remove protection explicitly first.');if(s.pendingCaptures.length)throw Error('Resolve pending captures first.');if(!['not-observed','retired','confirmed-memorial'].includes(reason))throw Error('Choose an explicit archive reason.');const slot=s.party.findIndex(p=>p.instanceId===id),index=s.pc.findIndex(p=>p.instanceId===id),p=slot>=0?s.party[slot]:s.pc[index];if(!p||!occupiedPokemon(p))throw Error('Pokémon is not in the active roster.');
 if((s.archivedPokemon||[]).length>=ARCHIVED_POKEMON_LIMIT)throw Error('Archived Pokémon capacity reached. No records removed.');
 s.archivedPokemon=[...(s.archivedPokemon||[]),{pokemon:p,reason,at}];if(slot>=0)s.party[slot]=emptySlot();else{s.pc.splice(index,1);clearPCPlacement(s,id);}
 const event={...adventureEvent(p,'archived-record'),at,archiveReason:reason};return commitAdventure(s,s.party,s.pc,[event]);
}
export function canConfirmLinkAcquisition(state,eventId){const e=recordedEvents(state).events.find(e=>e.id===eventId&&e.kind==='link-observed');if(!e||e.name==='Egg'||e.previousName||e.previousPlacement||recordedEvents(state).events.some(x=>x.pokemonId===e.pokemonId&&acquisitionKind(x)))return false;return [...state.party,...state.pc].some(p=>p.instanceId===e.pokemonId&&occupiedPokemon(p)&&p.name!=='Egg');}
export function confirmLinkAcquisition(state,eventId,method,{at=new Date().toISOString()}={}){
 const s=cleanState(state);if(!['caught','starter','gift','trade','hatched'].includes(method)||!canConfirmLinkAcquisition(s,eventId))throw Error('Observation is not eligible or already has a recorded acquisition.');const e=recordedEvents(s).events.find(x=>x.id===eventId),p=[...s.party,...s.pc].find(x=>x.instanceId===e.pokemonId);if(!Number.isFinite(Date.parse(at))||new Date(at).toISOString()!==at)throw Error('Invalid confirmation time.');
 // Use original observed labels and level, not current evolved identity or a fabricated capture time.
 const event={...adventureEvent(p,method),name:e.name,shiny:e.shiny,ball:e.ball,level:e.level,hp:e.hp,status:e.status,at,confirmedFrom:e.id};return commitAdventure(s,s.party,s.pc,[event]);
}

// Explicit creator completion only; never inferred from badge count or quest data.
export const HALL_OF_FAME_LIMIT=50;
function cleanHallOfFame(rows){if(!Array.isArray(rows)||rows.length>HALL_OF_FAME_LIMIT)throw Error('Hall of Fame capacity exceeded; export a backup.');const ids=new Set();return rows.map(row=>{if(!row||typeof row.id!=='string'||! /^[a-zA-Z0-9_-]{1,80}$/.test(row.id)||ids.has(row.id)||typeof row.title!=='string'||!row.title.trim()||row.title.length>80||typeof row.game!=='string'||row.game.length>80||typeof row.at!=='string'||!Number.isFinite(Date.parse(row.at))||new Date(row.at).toISOString()!==row.at||!Array.isArray(row.party)||row.party.length!==6)throw Error('Invalid Hall of Fame snapshot.');ids.add(row.id);const party=row.party.map(cleanPokemon),members=party.filter(occupiedPokemon);if(!members.length||members.some(p=>!p.instanceId)||new Set(members.map(p=>p.instanceId)).size!==members.length)throw Error('Invalid completion roster.');return {id:row.id,title:row.title,game:row.game,at:row.at,party,...sessionReference(row)};});}
export function recordHallOfFame(state,title,{at=new Date().toISOString()}={}){const s=cleanState(state);if(typeof title!=='string'||!title.trim()||title.trim().length>80)throw Error('Enter a completion label of 1–80 characters.');if(s.pendingCaptures.length)throw Error('Resolve pending captures before recording the team.');if(!s.party.some(occupiedPokemon))throw Error('A completion team is required.');if((s.hallOfFame||[]).length>=HALL_OF_FAME_LIMIT)throw Error('Hall of Fame full; export a backup.');s.hallOfFame=[...(s.hallOfFame||[]),{id:crypto.randomUUID(),title:title.trim(),game:s.game,at,party:structuredClone(s.party),...activeSessionReference(s)}];const next=cleanState(s);if(new TextEncoder().encode(JSON.stringify(next)).length>4000000)throw Error('Project storage limit exceeded; completion not recorded.');return next;}

// Explicit, private play-session boundaries. Elapsed wall time is not measured gameplay time.
// Associations are recorded at the transaction boundary, never inferred from historical timestamps.
export const ADVENTURE_SESSION_LIMIT=250;
const validSessionId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(id);
const validSessionTime=at=>typeof at==='string'&&Number.isFinite(Date.parse(at))&&new Date(at).toISOString()===at;
function sessionReference(row){if(row.sessionId===undefined)return {};if(!validSessionId(row.sessionId))throw Error('Invalid adventure session reference.');return {sessionId:row.sessionId};}
function cleanAdventureSessions(rows){
 if(!Array.isArray(rows)||rows.length>ADVENTURE_SESSION_LIMIT)throw Error('Adventure session capacity or format invalid; export a backup.');
 const ids=new Set();let previousEnd=null;
 return rows.map((row,i)=>{
  if(!row||!validSessionId(row.id)||ids.has(row.id)||typeof row.label!=='string'||!row.label.trim()||row.label.length>80||!validSessionTime(row.startedAt)||!(row.endedAt===null||validSessionTime(row.endedAt))||row.endedAt===null&&i!==rows.length-1||row.endedAt!==null&&Date.parse(row.endedAt)<Date.parse(row.startedAt)||previousEnd!==null&&Date.parse(row.startedAt)<Date.parse(previousEnd))throw Error('Invalid, overlapping or duplicate adventure session; previous project retained.');
  ids.add(row.id);previousEnd=row.endedAt;return {id:row.id,label:row.label,startedAt:row.startedAt,endedAt:row.endedAt};
 });
}
function validateSessionReferences(s){
 const ids=new Set((s.adventureSessions||[]).map(r=>r.id));
 for(const rows of [s.adventureEvents,s.journal,s.encounterLog,s.hallOfFame||[],s.adventureMilestones||[]])for(const row of rows)if(row.sessionId!==undefined&&!ids.has(row.sessionId))throw Error('Unknown adventure session reference; previous project retained.');
}
export function activeAdventureSession(s){const row=s.adventureSessions?.at(-1);return row?.endedAt===null?row:null;}
export function activeSessionReference(s){const row=activeAdventureSession(s);return row?{sessionId:row.id}:{};}
export function associateAdventureEvents(s,events){const ref=activeSessionReference(s);return events.map(event=>({...event,...ref}));}
function commitSessions(s,rows){const next=cleanState({...s,adventureSessions:rows});if(new TextEncoder().encode(JSON.stringify(next)).length>4000000)throw Error('Project storage limit exceeded; session not changed.');return next;}
export function startAdventureSession(state,label,{at=new Date().toISOString()}={}){
 const s=cleanState(state),rows=s.adventureSessions||[];
 if(activeAdventureSession(s))throw Error('A session is already active. End it before starting another.');
 if(typeof label!=='string'||!label.trim()||label.trim().length>80)throw Error('Enter a session label of 1–80 characters.');
 if(!validSessionTime(at))throw Error('Invalid session start time.');
 if(rows.length>=ADVENTURE_SESSION_LIMIT)throw Error('Adventure session capacity reached; export a backup.');
 if(rows.length&&Date.parse(at)<Date.parse(rows.at(-1).endedAt))throw Error('Session cannot start before the previous session ended. Check the local clock.');
 return commitSessions(s,[...rows,{id:crypto.randomUUID(),label:label.trim(),startedAt:at,endedAt:null}]);
}
export function endAdventureSession(state,{at=new Date().toISOString()}={}){
 const s=cleanState(state),active=activeAdventureSession(s);if(!active)throw Error('No active adventure session.');
 if(!validSessionTime(at)||Date.parse(at)<Date.parse(active.startedAt))throw Error('Session cannot end before it started. Check the local clock.');
 return commitSessions(s,[...s.adventureSessions.slice(0,-1),{...active,endedAt:at}]);
}
// Explicit creator-confirmed milestones are not inferred badges, completions or captures.
export const ADVENTURE_MILESTONE_LIMIT=500;
export const milestoneKinds=Object.freeze(['badge','quest','boss','personal']);
function cleanAdventureMilestones(rows){
 if(!Array.isArray(rows)||rows.length>ADVENTURE_MILESTONE_LIMIT)throw Error('Milestone capacity or format invalid; export a backup.');
 const ids=new Set();return rows.map(row=>{if(!row||!validSessionId(row.id)||ids.has(row.id)||typeof row.label!=='string'||!row.label.trim()||row.label.length>80||!milestoneKinds.includes(row.kind)||!validSessionTime(row.at)||typeof row.game!=='string'||row.game.length>80||!Array.isArray(row.party)||row.party.length!==6)throw Error('Invalid milestone snapshot.');ids.add(row.id);const party=row.party.map(cleanPokemon),members=party.filter(occupiedPokemon);if(members.some(p=>!p.instanceId)||new Set(members.map(p=>p.instanceId)).size!==members.length)throw Error('Invalid milestone roster.');return {id:row.id,label:row.label,kind:row.kind,at:row.at,game:row.game,party,...sessionReference(row)};});
}
export function recordAdventureMilestone(state,label,kind,{at=new Date().toISOString()}={}){
 const s=cleanState(state);if(typeof label!=='string'||!label.trim()||label.trim().length>80||!milestoneKinds.includes(kind)||!validSessionTime(at))throw Error('Enter a valid milestone label, category and time.');
 const rows=s.adventureMilestones||[];if(rows.length>=ADVENTURE_MILESTONE_LIMIT)throw Error('Milestone capacity reached. No records removed.');
 const next=cleanState({...s,adventureMilestones:[...rows,{id:crypto.randomUUID(),label:label.trim(),kind,at,game:s.game,party:structuredClone(s.party),...activeSessionReference(s)}]});if(new TextEncoder().encode(JSON.stringify(next)).length>4000000)throw Error('Project storage limit exceeded; milestone not recorded.');return next;
}
export function adventureSessionRecap(s,id){
 const row=(s.adventureSessions||[]).find(r=>r.id===id);if(!row)throw Error('Adventure session not found.');
 const events=recordedEvents(s).events.filter(e=>e.sessionId===id),captures=events.filter(e=>e.kind==='caught');
 return structuredClone({...row,elapsedMs:row.endedAt===null?null:Date.parse(row.endedAt)-Date.parse(row.startedAt),captures:captures.length,shinyCaptures:captures.filter(e=>e.shiny).length,events,notes:s.journal.filter(e=>e.sessionId===id),encounters:s.encounterLog.filter(e=>e.sessionId===id),completions:(s.hallOfFame||[]).filter(e=>e.sessionId===id),milestones:(s.adventureMilestones||[]).filter(e=>e.sessionId===id),archivedRecords:(s.archivedPokemon||[]).filter(row=>events.some(e=>e.kind==='archived-record'&&e.pokemonId===row.pokemon.instanceId&&e.at===row.at))});
}
// Chronicle is derived from the existing session ledger, never from published graphics.
export function adventureSessionHighlights(state,id){
 const recap=adventureSessionRecap(state,id), counts=Object.create(null), highlights=[];
 // Confirmation resolves an earlier observation without deleting the immutable receipt.
 const confirmedObservations=new Set(recordedEvents(state).events.filter(e=>acquisitionKind(e)&&e.confirmedFrom).map(e=>e.confirmedFrom));
 for(const event of recap.events){
  counts[event.kind]=(counts[event.kind]||0)+1;
  const inference=event.assumedCaught===true&&(event.kind==='caught'||event.kind==='link-observed');
  if(inference&&confirmedObservations.has(event.id))continue;
  if(inference)counts.inferred=(counts.inferred||0)+1;
  if(['caught','evolved','hatched','starter','gift','trade'].includes(event.kind)||inference)
   highlights.push({id:event.id,kind:inference?'caught':event.kind,name:event.name,previousName:event.previousName||'',shiny:event.shiny===true,at:event.at,evidence:inference?'inferred':event.confirmedFrom?'confirmed-observation':'recorded'});
 }
 for(const milestone of recap.milestones)highlights.push({id:milestone.id,kind:milestone.kind,name:milestone.label,at:milestone.at,evidence:'recorded'});
 for(const completion of recap.completions)highlights.push({id:completion.id,kind:'completion',name:completion.title,at:completion.at,evidence:'recorded'});
 highlights.sort((a,b)=>(Date.parse(a.at)||0)-(Date.parse(b.at)||0)||a.id.localeCompare(b.id));
 const inferredCaptures=counts.inferred||0;
 const confirmedCaptures=recap.events.filter(e=>e.kind==='caught'&&e.assumedCaught!==true).length;
 return {sessionId:id,label:recap.label,elapsedMs:recap.elapsedMs,confirmedCaptures,inferredCaptures,
  shinyCaptures:recap.events.filter(e=>e.kind==='caught'&&e.assumedCaught!==true&&e.shiny).length,
  evolutions:counts.evolved||0,hatches:counts.hatched||0,encounters:recap.encounters.length,
  observations:counts['link-observed']||0,transfers:['party-entry','deposited','withdrawn','swapped','box-move'].reduce((n,k)=>n+(counts[k]||0),0),
  milestones:recap.milestones.length,completions:recap.completions.length,highlights};
}
export function exportAdventureRecap(state,{at=new Date().toISOString()}={}){
 const s=cleanState(state);if(!validSessionTime(at))throw Error('Invalid recap export time.');
 return {schema:1,title:s.title,game:s.game,episode:s.episode,exportedAt:at,summary:archiveSummary(s),encounterStatistics:encounterStatistics(s),rules:s.challengeRules,encounters:s.encounterLog,notes:s.journal,party:s.party,pc:s.pc,pcBoxes:s.pcBoxes,pokemonManagement:s.pokemonManagement||{},pendingCaptures:s.pendingCaptures,adventureEvents:s.adventureEvents,archivedPokemon:s.archivedPokemon||[],hallOfFame:s.hallOfFame||[],milestoneRecords:s.adventureMilestones||[],...(s.linkEvidence?{linkEvidence:s.linkEvidence}:{}),sessions:(s.adventureSessions||[]).map(r=>({...adventureSessionRecap(s,r.id),chronicle:adventureSessionHighlights(s,r.id)}))};
}

// Creator-experience projections: derived only from private recorded evidence.
export function creatorExperience(s){
 const recent=[],seen=new Set(),timeline=adventureTimeline(s);
 for(const row of timeline.filter(e=>e.category==='acquisition')){const e=row.event;if(!e||!acquisitionKind(e)||!e.name)continue;const key=e.name.trim().toLowerCase();if(seen.has(key))continue;seen.add(key);recent.push({name:e.name,ball:balls.includes(e.ball)&&e.ball!=='Not set'&&e.ball!=='Custom'?e.ball:null});if(recent.length===5)break;}
 const memories=timeline.filter(e=>e.source==='milestone'||e.source==='hall'||e.category==='acquisition'||e.event?.kind==='evolved').slice(0,5).map(({title,detail,at,category})=>({title,detail,at,category}));
 const milestones=s.adventureMilestones||[],sessions=s.adventureSessions||[];
 return {recent,memories,badges:milestones.filter(m=>m.kind==='badge').length,milestones:milestones.length,sessions:sessions.length,activeSession:activeAdventureSession(s)?.label||null};
}
export function filterCollection(entries,query='',filter='all'){
 const q=String(query).trim().toLowerCase();
 return entries.filter(r=>(!q||[r.name,...r.forms.map(f=>f.label),r.shinyRecorded?'shiny':''].join(' ').toLowerCase().includes(q))&&(filter==='all'||filter==='owned'&&(r.party+r.pc+r.pending)>0||filter==='shiny'&&r.shinyRecorded||filter==='archived'&&r.archived>0||filter==='encounter'&&r.encounters>0&&!r.acquisitions&&!r.party&&!r.pc&&!r.pending&&!r.archived&&!r.evolutionsInto&&!r.evolutionsFrom));
}
