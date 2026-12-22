// Versioned, minimal producer → presentation contract. Raw actions are
// never interpreted by the renderer's legacy "missing kind means caught" rule.
import {cleanCatchEvent,popupKinds,activeSessionReference,cleanState} from './model.mjs';
export const DELIVERY_VERSION=1, DELIVERY_MS=120000;
export const CATCH_ART_LIMIT=32*1024, CATCH_ART_BUDGET=320*1024;
export function withoutCatchArtwork(event){
 const {image,artFrames,...metadata}=event;return metadata;
}
export const deliverySurface=v=>v==='program'||v==='overlay';
export const deliveryId=v=>typeof v==='string'&&/^[0-9a-f-]{36}$/.test(v);
export function linkedIndividualId(identity){
 // Identity is already opaque and scoped by the Adventure's matching key.
 // Reserve a UUID-shaped stable local key, never a raw game or trainer ID.
 if(typeof identity!=='string'||!/^[a-f0-9]{64}$/.test(identity))return null;
 return identity.slice(0,8)+'-'+identity.slice(8,12)+'-8'+identity.slice(13,16)+'-a'+identity.slice(17,20)+'-'+identity.slice(20,32);
}
export function presentationKind(source){
 switch(source?.kind){
 case 'encounter':return source.shiny?'shiny':'encountered';
 case 'storage-move':
  if(!Array.isArray(source.from)||!Array.isArray(source.to)||!source.instanceId)return null;
  return source.from[0]===-1&&source.to[0]>=0?'deposited':source.from[0]>=0&&source.to[0]===-1?'withdrawn':null;
 case 'evolved':case 'hatched':return source.instanceId?source.kind:null;
 default:return null; // throw, breakout, capture-success, release, and battle boundaries are private.
 }
}
export function programEvent(raw){
 if(!raw||!popupKinds.includes(raw.kind))return null;
 const keepArt=raw.kind==='caught'&&typeof raw.image==='string'&&raw.image.length<=CATCH_ART_LIMIT;
 const e=cleanCatchEvent({...raw,image:keepArt?raw.image:'',previousImage:''});
 return e&&raw.deliveryVersion===DELIVERY_VERSION?{...e,deliveryVersion:DELIVERY_VERSION}:null;
}
export function recordRuntimeAcquisitions(state,rows,{delivery=false,now=Date.now()}={}){
 const owned=new Set([...state.party,...state.pc].map(p=>p.instanceId));
 const events=[...(state.adventureEvents||[])], known=new Map(events.map((e,i)=>[e.id,{e,i}]));
 let changed=false;
 const eligible=[];
 for(const c of rows){
  if(!deliveryId(c?.memberId)||!c.name||!Number.isSafeInteger(c.at)||Math.abs(now-c.at)>DELIVERY_MS||owned.has(c.memberId))continue;
  const prior=known.get(c.memberId);
  if(prior){
   if(prior.e.pokemonId!==c.memberId||!prior.e.runtimeAcquisition)continue;
   if(prior.e.runtimeAcquisition==='inferred'&&c.confirmed===true){
    const stronger={...prior.e,runtimeAcquisition:'direct',assumedCaught:false};events[prior.i]=stronger;known.set(c.memberId,{e:stronger,i:prior.i});changed=true;
   }
   // A record imported while off-air must never become a later on-air trigger.
   if(prior.e.programEligible===true)eligible.push(c);
   continue;
  }
  const e={id:c.memberId,pokemonId:c.memberId,name:c.name,kind:'link-observed',at:new Date(c.at).toISOString(),shiny:c.shiny===true,ball:c.ball,
   runtimeAcquisition:c.confirmed===true?'direct':'inferred',assumedCaught:c.confirmed!==true,programEligible:delivery===true,...activeSessionReference(state)};
  known.set(c.memberId,{e,i:events.length});events.push(e);changed=true;
  if(delivery)eligible.push(c);
 }
 return {next:changed?cleanState({...state,adventureEvents:events}):state,eligible};
}
