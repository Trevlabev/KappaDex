// Shared schema additions and local-only first-party artwork resolver.
// Only the installed AWEntities package can be referenced: never a URL supplied by telemetry.
const root='assets/awentities/';
export const AWE_GAME='AWEntities: IRREGULAR';
export const aweEntityId=id=>typeof id==='string'&&/^AWE-\d{3}$/.test(id);
export const conduitId=id=>typeof id==='string'&&/^[a-zA-Z0-9_.:-]{1,128}$/.test(id);
export const aweAssetPath=v=>typeof v==='string'&&v.startsWith(root)&&v.length<=180&&/^(?:assets\/awentities\/)(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.(?:webp|png|webm|svg)$/.test(v)&&!v.split('/').includes('..');
export function aweAssetUrl(v){return aweAssetPath(v)?new URL('./'+v,import.meta.url).href:'';}
export function cleanAwe(v){
 if(v===undefined)return undefined;
 if(!v||!aweEntityId(v.entityId)||!aweAssetPath(v.sprite)||!Array.isArray(v.affinities)||v.affinities.length>2)throw Error('Invalid AWEntities presentation asset');
 const seen=new Set(),affinities=v.affinities.map(a=>{
  if(!a||typeof a.name!=='string'||!/^[A-Za-z][A-Za-z -]{0,30}$/.test(a.name)||!aweAssetPath(a.icon)||seen.has(a.name))throw Error('Invalid AWEntities affinity asset');
  seen.add(a.name);return {name:a.name,icon:a.icon};
 });
 return {entityId:v.entityId,sprite:v.sprite,affinities,...(v.fallback===true?{fallback:true}:{})};
}
export function aweArtwork(p){return p?.image||aweAssetUrl(p?.awe?.sprite);}
export function aweAffinityIcons(p){return p?.awe?.affinities||[];}
export function cleanConduitLink(v){
 if(v===undefined)return undefined;
 if(!v||!conduitId(v.saveId)||!conduitId(v.sessionId)||!Number.isSafeInteger(v.sequence)||v.sequence<0||typeof v.signature!=='string'||v.signature.length>400000||typeof v.location!=='string'||v.location.length>100)throw Error('Invalid CONDUIT link metadata');
 const receivedEvents=v.receivedEvents??[];if(!Array.isArray(receivedEvents)||receivedEvents.length>128||receivedEvents.some(id=>!conduitId(id))||new Set(receivedEvents).size!==receivedEvents.length)throw Error('Invalid CONDUIT event receipts');
 return {saveId:v.saveId,sessionId:v.sessionId,sequence:v.sequence,signature:v.signature,location:v.location,receivedEvents};
}
export const aweEventKinds=Object.freeze(['binding','starter','evolution','party_exchange','containment','battle_victory','boss_reveal','artifact_ritual','realm_transition']);
export function cleanAweEffect(v){
 if(v===undefined)return undefined;
 if(!v||!aweEventKinds.includes(v.kind))throw Error('Invalid CONDUIT motion');
 const result={kind:v.kind};
 if(v.member!==undefined)result.member=cleanAwe(v.member);
 if(v.previous!==undefined)result.previous=cleanAwe(v.previous);
 return result;
}
export function aweEffectLabel(event){const name=String(event.name||'').slice(0,48);switch(event.aweEffect?.kind){
 case 'binding':return 'Resonance established · '+name;
 case 'starter':return 'Partner attuned · '+name;
 case 'evolution':return (event.previousName?event.previousName+' → ':'Manifestation · ')+name;
 case 'containment':return 'Contained · '+name;
 case 'party_exchange':return event.kind==='withdrawn'?'Returned to party · '+name:'Party updated · '+name;
 case 'battle_victory':return 'Incident resolved';case 'artifact_ritual':return 'Ritual complete';case 'realm_transition':return 'Threshold crossed';case 'boss_reveal':return 'Hostile manifestation';default:return '';
}}
