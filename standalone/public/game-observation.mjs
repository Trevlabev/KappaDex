// Private, read-only KappaLink boundary. No network, game memory access, state mutation or effects.
// The explicit source label and version are evidence, not proof of game compatibility.
export const OBSERVATION_SCHEMA='kappadex.observation.v1';
export const OBSERVATION_LIMIT=32768;
const text=(v,n,k)=>{if(typeof v!=='string'||!v.trim()||v.length>n||/[\x00-\x1f\x7f]/.test(v))throw Error('Invalid '+k);return v.trim()};
const integer=(v,min,max,k)=>{if(!Number.isInteger(v)||v<min||v>max)throw Error('Invalid '+k);return v};
const own=(o,k)=>Object.hasOwn(o,k);
function record(value,keys,k){if(!value||typeof value!=='object'||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype||Object.keys(value).some(x=>!keys.includes(x)))throw Error('Invalid '+k);return value}
export function normalizeObservation(value){
 const v=record(value,['schema','source','game','version','party'],'observation');if(v.schema!==OBSERVATION_SCHEMA)throw Error('Unsupported observation schema');
 const source=text(v.source,64,'source'),game=text(v.game,100,'game'),version=text(v.version,100,'version');
 if(!Array.isArray(v.party)||v.party.length!==6)throw Error('Observation must contain exactly six slots, including explicit nulls');
 const ids=new Set();const party=v.party.map((raw,i)=>{
  if(raw===null)return null;
  const p=record(raw,['slot','name','level','shiny','egg','nationalDex','externalId'],'party member');
  if(integer(p.slot,1,6,'slot')!==i+1)throw Error('Observation slots are out of order');
  const name=text(p.name,80,'species label');
  if(typeof p.shiny!=='boolean'||typeof p.egg!=='boolean')throw Error('Invalid observed shiny/egg evidence');
  const externalId=own(p,'externalId')?text(p.externalId,100,'external identity'):null;
  if(externalId!==null){if(ids.has(externalId))throw Error('Duplicate external identity; snapshot not trusted');ids.add(externalId)}
  const nationalDex=own(p,'nationalDex')?integer(p.nationalDex,1,1025,'National Dex reference'):null;
  if(p.egg&&nationalDex!==null)throw Error('Egg observations must not expose species metadata');
  return Object.freeze({slot:i+1,name,level:p.egg?null:integer(p.level,1,100,'level'),shiny:p.shiny,egg:p.egg,nationalDex,externalId});
 });
 return Object.freeze({schema:OBSERVATION_SCHEMA,source,game,version,party:Object.freeze(party)});
}
export function parseObservation(raw){if(typeof raw!=='string'||new TextEncoder().encode(raw).length>OBSERVATION_LIMIT)throw Error('Observation exceeds 32 KiB');return normalizeObservation(JSON.parse(raw))}
// Only compare displayed slot evidence. Never equate a species/slot with a durable instance ID.
export function compareObservation(observation,currentParty){
 if(!Array.isArray(currentParty)||currentParty.length!==6)throw Error('Expected six current party slots');
 return observation.party.map((p,i)=>{const c=currentParty[i],name=String(c?.name||'').trim(),occupied=!!(name||c?.nickname||c?.image);let status;
  if(!p)status=occupied?'Observed empty — review placement':'Empty';
  else if(p.egg)status='Egg observed — review manually';
  else if(!occupied)status='New slot evidence — review acquisition or transfer';
  else if(name.toLocaleLowerCase()!==p.name.toLocaleLowerCase())status='Species differs — identity unresolved';
  else if(String(c.level)!==String(p.level)||Boolean(c.shiny)!==p.shiny)status='Level or shiny evidence differs — review';
  else status='Visible fields agree — identity not established';
  return {slot:i+1,observed:p,current:occupied?{name:name||String(c?.nickname||'Unnamed'),level:String(c?.level||''),shiny:!!c?.shiny}:null,status};
 });
}
