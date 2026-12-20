// Private, bounded projection of explicitly accepted Rejuvenation save observations.
// No raw game identity, trainer ID, filesystem path, live telemetry or public event.
export const LINK_EVIDENCE_LIMIT=500;
const MAX_MEMBERS=1506;
const idOK=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(v);
const txt=(v,max)=>{if(v==null)return '';if(typeof v!=='string'||v.length>max)throw Error('Invalid or oversized Link evidence text; previous project retained.');return v};
const num=(v,max=Number.MAX_SAFE_INTEGER)=>{if(v==null)return null;if(!Number.isSafeInteger(v)||v<0||v>max)throw Error('Invalid Link evidence number.');return v};
const at=v=>{if(typeof v!=='string'||v.length!==24||!Number.isFinite(Date.parse(v))||new Date(v).toISOString()!==v)throw Error('Invalid Link observation date.');return v};
function rows(v,max,fn){if(!Array.isArray(v)||v.length>max)throw Error('Link evidence capacity or shape invalid; export a backup before repair.');return v.map(fn)}
function ivs(v,max){return v==null?null:rows(v,6,x=>num(x,max));}
function cleanRow(v){
 if(!v||!idOK(v.id)||typeof v.egg!=='boolean')throw Error('Invalid Link member identity.');
 const base={id:v.id,egg:v.egg,...(v.unresolvedIdentity===true?{unresolvedIdentity:true}:{})};if(v.egg)return base; // Never retain hidden species, stats, or egg contents.
 return {...base,name:txt(v.name,48),form:txt(v.form,60),...(typeof v.sourceSpecies==='string'&&/^[a-z0-9_-]{1,48}$/i.test(v.sourceSpecies)&&Number.isInteger(v.sourceForm)&&v.sourceForm>=0&&v.sourceForm<=255?{sourceSpecies:v.sourceSpecies,sourceForm:v.sourceForm,...(typeof v.sourceFemale==='boolean'?{sourceFemale:v.sourceFemale}:{})}:{}),level:num(v.level,10000),hp:num(v.hp,10000000),totalHp:num(v.totalHp,10000000),ability:txt(v.ability,96),item:txt(v.item,96),nature:txt(v.nature,96),status:txt(v.status,64),types:rows(v.types,2,x=>txt(x,48)),iv:ivs(v.iv,31),ev:ivs(v.ev,255),moves:rows(v.moves,4,m=>({name:txt(m?.name,96),pp:num(m?.pp,10000),maxpp:num(m?.maxpp,10000)}))};
}
function cleanSummary(v){
 if(!v)throw Error('Invalid Link observation.');return {at:at(v.at),version:txt(v.version,24),saveCount:num(v.saveCount),mapId:num(v.mapId),location:txt(v.location,128),badges:num(v.badges,9999),party:num(v.party,6),pc:num(v.pc,1500),seen:num(v.seen,100000),owned:num(v.owned,100000),shiny:num(v.shiny,100000),questsActive:num(v.questsActive,100000),questsCompleted:num(v.questsCompleted,100000),changes:num(v.changes,MAX_MEMBERS)};
}
export function cleanLinkEvidence(v){
 if(v===undefined)return undefined;
 if(!v||v.version!==1)throw Error('Unsupported private Link evidence format.');
 const history=rows(v.history,LINK_EVIDENCE_LIMIT,cleanSummary),members=rows(v.members,MAX_MEMBERS,cleanRow);
 if(!history.length||new Set(members.map(x=>x.id)).size!==members.length)throw Error('Invalid Link evidence identities or missing history.');
 return {version:1,history,members};
}
export function lastLinkObservation(state){return state.linkEvidence?.history?.at(-1)??null;}
export function linkMember(state,id){return state.linkEvidence?.members?.find(p=>p.id===id)??null;}
export function linkTimeline(state){
 return (state.linkEvidence?.history||[]).map((o,i,all)=>{const previous=all[i-1];return {source:'link',category:'observation',at:o.at,title:'Save '+(o.saveCount??'unknown')+' · accepted observation',detail:[o.location||(o.mapId===null?'Location unknown':'Map '+o.mapId),`${o.party??'?'} party / ${o.pc??'?'} stored`,o.badges===null?'Badges unknown':`${o.badges} badges observed`,previous&&o.location&&previous.location&&o.location!==previous.location?'Location differs from previous accepted observation':'',o.changes?`${o.changes} individual observations`:'', 'Observation time, not gameplay event time'].filter(Boolean).join(' · ')};});
}

// Only the explicitly selected, small public projection is emitted; never the evidence itself.
export function cleanLinkWidget(v){if(v===undefined)return undefined;if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Invalid Link widget settings.');return {enabled:v.enabled===true,badges:v.badges===true,dex:v.dex===true,location:v.location===true};}
export function projectLinkWidget(state){const config=state.linkWidget,o=lastLinkObservation(state);if(!config?.enabled||!o)return '';const fields=[];if(config.badges&&o.badges!==null)fields.push(o.badges+' badges observed');if(config.dex&&o.owned!==null)fields.push(o.owned+' species owned in save');if(config.location&&state.spoiler===false&&(o.location||o.mapId!==null))fields.push('Last observed: '+(o.location||'Map '+o.mapId));const result=fields.join(' · ');return result.length<=180?result:'';}

// Private visual accents only. No guessed type for missing, unknown, custom or egg data.
const visualTypes=new Set('normal fighting flying poison ground rock bug ghost steel fire water grass electric psychic ice dragon dark fairy'.split(' '));
export function observedVisualTypes(member){
 if(!member||member.unresolvedIdentity===true||member.egg!==false||!Array.isArray(member.types)||member.types.length<1||member.types.length>2)return [];
 const values=member.types.map(t=>typeof t==='string'?t.trim().toLowerCase():'');
 return values.every(t=>visualTypes.has(t))?[...new Set(values)]:[];
}
export function matchedVisualTypes(state,pokemon){
 if(!pokemon?.instanceId||!pokemon.name||!pokemon.formLabel)return [];
 const member=linkMember(state,pokemon.instanceId);
 if(!member||member.name!==pokemon.name||!member.form||member.form!==pokemon.formLabel)return [];
 return observedVisualTypes(member);
}
