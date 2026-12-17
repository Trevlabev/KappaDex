// Adapted from Rejuv Board rmarshal.py, board.py and gamedata.py.
// Copyright (c) 2026 JB Brawley. MIT; see rejuv-link-MIT.txt and docs/third-party/rejuv-board/LICENSE.
// Private read-only candidate; no network, filesystem, storage or publication calls.
const decoder = new TextDecoder('utf-8', {fatal:true});
export const supportedRejuvVersion=v=>v==='14.0.20'||v==='14.0.24'||v==='14.0.27';
const LIMIT = Object.freeze({bytes:32*1024*1024, depth:128, nodes:500000, collection:100000, string:4*1024*1024});
export function decodeRejuvMarshal(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length > LIMIT.bytes) throw Error('Invalid or oversized Marshal input');
  let i=0, nodes=0, wideWords=0, symbols=[], objects=[];
  const fail=(m)=>{throw Error(`Marshal ${m} at ${i}`)};
  const byte=()=>{if(i>=bytes.length)fail('truncated');return bytes[i++]};
  const take=n=>{if(!Number.isSafeInteger(n)||n<0||n>LIMIT.string||n>bytes.length-i)fail('invalid byte length');const v=bytes.subarray(i,i+n);i+=n;return v};
  const text=b=>{try{return decoder.decode(b)}catch{return b.slice()}};
  const long=()=>{let c=byte();if(c>=128)c-=256;if(c===0)return 0;if(c>=5)return c-5;if(c<=-5)return c+5;let n=0;for(let j=0;j<Math.abs(c);j++)n+=byte()*2**(8*j);return c<0?n-2**(8*-c):n};
  const count=()=>{const n=long();if(!Number.isSafeInteger(n)||n<0||n>LIMIT.collection)fail('collection limit');return n};
  const ref=(a)=>{const n=long();if(!Number.isSafeInteger(n)||n<0||n>=a.length)fail('invalid reference');return a[n]};
  const obj=v=>{objects.push(v);return v};
  const str=()=>text(take(long()));
  const sym=()=>{const t=byte();if(t===59)return ref(symbols);if(t!==58)fail('expected symbol');const v=str();if(typeof v!=='string')fail('invalid symbol encoding');symbols.push(v);return v};
  const instance=cls=>({rubyClass:cls,iv:new Map()});
  const read=(depth=0)=>{
    if(++nodes>LIMIT.nodes||depth>LIMIT.depth)fail('complexity limit');
    const next=()=>read(depth+1);const t=String.fromCharCode(byte());
    switch(t){
      case '0':return null;case 'T':return true;case 'F':return false;case 'i':return long();
      case ':':case ';':i--;return sym();case '@':return ref(objects);
      case 'I':{const v=next();for(let n=count();n--;){sym();next()}return v}
      case '"':return obj(str());
      case 'f':{const s=str(),v=s==='nan'?NaN:s==='inf'?Infinity:s==='-inf'?-Infinity:Number(s);return obj(v)}
      case '[':{const a=obj([]);for(let n=count();n--;)a.push(next());return a}
      case '{':case '}':{const h=obj(new Map());for(let n=count();n--;){const k=next(),v=next();h.set(k,v)}if(t==='}')next();return h}
      case 'o':case 'S':{const o=obj(instance(sym()));for(let n=count();n--;){const k=sym();o.iv.set(k,next())}return o}
      case 'u':{const cls=sym();return obj({rubyClass:cls,raw:take(long()).slice()})}
      case 'U':{const o=obj(instance(sym()));o.iv.set('_data',next());return o}
      case 'l':{
        const sign=byte();if(sign!==43&&sign!==45)fail('invalid bignum sign');
        const n=long();
        // Marshal counts 16-bit limbs. Cap individual and cumulative wide values.
        if(n<0||n>1248||(n>32&&(wideWords+=n)>32768))fail('bignum limit');
        const bytes=take(n*2);
        let v=0n;
        if(n>32){
          let hex='';
          for(let j=bytes.length-1;j>=0;j--)hex+=bytes[j].toString(16).padStart(2,'0');
          v=BigInt('0x'+hex);
        }else for(let j=bytes.length-1;j>=0;j--)v=(v<<8n)|BigInt(bytes[j]);
        return obj(sign===45?-v:v);
      }
      case '/':{const pattern=str();return obj({pattern,flags:byte()})}
      case 'e':case 'C':sym();return next();
      case 'c':case 'm':return obj(str());
      default:fail('unsupported tag '+JSON.stringify(t));
    }
  };
  const out=[];while(i<bytes.length){if(byte()!==4||byte()!==8)fail('invalid header');symbols=[];objects=[];out.push(read());if(out.length>32)fail('document limit')}
  if(!out.length)fail('empty');return out;
}
const fields=v=>v?.iv instanceof Map?v.iv:v instanceof Map?v:new Map();
const get=(v,k)=>fields(v).get(k);
const array=v=>Array.isArray(v)?v:[];
// Keep the original 32-word bound on numeric fields and identity text.
const ceiling=1n<<512n;
function bounded(v){
 if(typeof v==='bigint'&&(v>=ceiling||v<=-ceiling))throw Error('Oversized numeric field');
 return v;
}
const scalar=v=>typeof v==='string'?v.slice(0,256):typeof v==='boolean'?v:typeof v==='number'&&Number.isFinite(v)?v:typeof v==='bigint'?bounded(v).toString():null;
const integer=v=>Number.isSafeInteger(v)?v:null;
const numericArray=v=>Array.isArray(v)?v.slice(0,6).map(integer):null;
// Rejuvenation stores hidden personal IDs as decimal strings. Its normal
// accessor converts these back to integers. Never coerce arbitrary labels.
function personal(v){
 return typeof v==='string'&&/^(0|[1-9][0-9]{0,9})$/.test(v)&&Number(v)<=0xffffffff?Number(v):v;
}
function shiny(p){const flag=get(p,'@shinyflag');if(typeof flag==='boolean')return flag;const a=personal(get(p,'@personalID')),b=get(p,'@trainerID');if(![a,b].every(v=>typeof v==='bigint'||Number.isSafeInteger(v)))return null;const x=BigInt.asUintN(32,BigInt(bounded(a))^BigInt(bounded(b)));return Number((x&65535n)^(x>>16n))<656;}
function pokemon(p,slot,box=null,identify=null,runtime=false){
  if(!(p?.iv instanceof Map))throw Error('Unsupported Pokémon record');
  const g=k=>get(p,'@'+k);const egg=integer(g('eggsteps'));const placement={slot,box};const identity=identify?.(personal(g('personalID')),g('trainerID'))??null;if(identify)placement.identity=identity;const instance=runtime?integer(g('kdRuntime')):null;if(instance>0)placement.runtimeId=instance;
  if(runtime&&typeof g('kdLineage')==='string')placement.lineage=g('kdLineage');
  if(runtime&&typeof g('kdFemale')==='boolean')placement.female=g('kdFemale');
  if(egg>0)return {...placement,egg:true,eggSteps:egg,species:'EGG'};
  const species=scalar(g('species'));if(typeof species!=='string'||!species)throw Error('Missing species');
  return {...placement,egg:false,species,form:scalar(g('form')),nickname:scalar(g('name')),level:integer(g('level')),shiny:shiny(p),ball:scalar(g('ballused')),nature:scalar(g('nature')),ability:scalar(g('ability')),item:scalar(g('item')),status:scalar(g('status')),hp:integer(g('hp')),totalHp:integer(g('totalhp')),iv:numericArray(g('iv')),ev:numericArray(g('ev')),stats:['totalhp','attack','defense','spatk','spdef','speed'].map(k=>integer(g(k))),moves:array(g('moves')).slice(0,4).map(m=>({id:scalar(get(m,'@move')),pp:integer(get(m,'@pp'))})),obtainMap:scalar(g('obtainMap')),obtainLevel:integer(g('obtainLevel'))};
}
function extractSnapshot(bytes,identify=null,runtime=false){
  const d=decodeRejuvMarshal(bytes)[0];if(!(d instanceof Map))throw Error('Unsupported save root');
  const trainer=d.get('Trainer'),storage=d.get('PokemonStorage');
  const version=scalar(get(d.get('system'),'@game_version'));
  if(!supportedRejuvVersion(version))throw Error('Unverified save version; supported: 14.0.20, 14.0.24 and 14.0.27');
  const party=get(trainer,'@party'),boxes=get(storage,'@boxes');
  if(!Array.isArray(party)||party.length>6||!Array.isArray(boxes)||boxes.length>100)throw Error('Unsupported party/storage shape');
  const stored=[];boxes.forEach((b,bi)=>{const mons=get(b,'@pokemon');if(!Array.isArray(mons)||mons.length>100)throw Error('Unsupported box shape');mons.forEach((p,si)=>{if(p!==null)stored.push(pokemon(p,si,bi,identify,runtime))})});
  const dexData=get(get(trainer,'@pokedex'),'@dexList'),badgeData=get(trainer,'@badges');const dex=[];for(const [species,e] of fields(dexData)){const forms=[];for(const [name,v] of fields(get(e,'@forms'))){const seen=get(v,'seen')===true,owned=integer(get(v,'owned'))??0;if(seen||owned>0)forms.push({name:scalar(name),seen,owned:Math.max(0,owned),shiny:get(v,'shiny')===true})}if(forms.length)dex.push({species:scalar(species),forms});}
  const result={schema:'kappadex.rejuv-observation.v1',version,confidence:['14.0.24','14.0.27'].includes(version)?'sample-validated':'unverified-fixture-only',saveCount:integer(get(d.get('system'),'@save_count')),mapId:integer(d.get('map_id')),badges:Array.isArray(badgeData)&&badgeData.every(x=>typeof x==='boolean')?badgeData.filter(x=>x===true).length:null,dexAvailable:dexData instanceof Map||dexData?.iv instanceof Map,party:party.flatMap((p,i)=>p===null?[]:[pokemon(p,i,null,identify,runtime)]),storage:stored,dex};
  if(identify)result.trainerIdentity=identify(get(trainer,'@id'),get(trainer,'@secretID')??0);
  return result;
}
export function extractRejuvSnapshot(bytes){return extractSnapshot(bytes)}
// Per-session HMAC identifiers; raw IDs never leave the decoder, and tokens are never persisted.
async function lineageRows(bytes,text,rows){
 const empty=new Map();
 if(typeof text!=='string'||text.length>131072||!text.endsWith('\n'))return empty;
 const sha=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');
 const body=text.slice(65);
 if(text[64]!=='\n'||await sha(new TextEncoder().encode(body))!==text.slice(0,64))return empty;
 const [header,...lines]=body.trimEnd().split('\n');
 if(header!=='KDI1 '+await sha(bytes))return empty;
 const slots=new Map(rows.map(p=>[(p.box===null?0:p.box+1)+'.'+p.slot,p]));
 const labels=new Map();
 for(const line of lines){
  const [slot,id,...extra]=line.split(':'),p=slots.get(slot);
  if(!p||extra.length||labels.has(p)||!id||!/^[a-f0-9]{32}$/.test(id))return empty;
  labels.set(p,id);
 }
 return labels;
}
export async function observeRejuvSave(bytes,key,{runtime=false,lineage=null}={}){
  if(!(key instanceof Uint8Array)||key.length!==32)throw Error('Invalid session key');
  const identities=[];const identify=(a,b)=>{if(![a,b].every(v=>typeof v==='bigint'||Number.isSafeInteger(v)))return null;const i=identities.length;identities.push(`${bounded(a)}:${bounded(b)}`);return i};
  const observation=extractSnapshot(bytes,identify,runtime);
  const hmac=await crypto.subtle.importKey('raw',key,{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const tokens=new Map();
  async function token(i,domain){if(i===null)return null;const v=domain+':'+identities[i];if(!tokens.has(v))tokens.set(v,Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',hmac,new TextEncoder().encode(v))),x=>x.toString(16).padStart(2,'0')).join(''));return tokens.get(v)}
  const rows=[...observation.party,...observation.storage];
  const labels=observation.version!=='14.0.27'?new Map():runtime?
   new Map(rows.filter(p=>p.lineage).map(p=>[p,p.lineage])):await lineageRows(bytes,lineage,rows);
  const values=[...labels.values()];
  if(values.some(v=>!/^[0-9a-f]{32}$/.test(v))||new Set(values).size!==values.length)labels.clear();
  const groups=new Map();
  for(const p of rows){
   delete p.lineage;
   if(p.identity===null)continue;
   const id=identities[p.identity];
   if(!groups.has(id))groups.set(id,[]);
   groups.get(id).push(p);
  }
  for(const group of groups.values()){
   const complete=group.every(p=>labels.has(p));
   for(const p of group){
    if(complete)identities[p.identity]+=':kdi1:'+labels.get(p);
    p.identity=await token(p.identity,'pokemon');
   }
  }
  observation.trainerIdentity=await token(observation.trainerIdentity,'trainer');
  // Decode again is unnecessary for identity but keeps the original extraction contract separate.
  const root=decodeRejuvMarshal(bytes)[0],trainer=root.get('Trainer'),global=root.get('PokemonGlobal');
  if(runtime){
   const rows=root.get('KappaLinkActions');
   const allowed=new Set(['caught','snagged','battle-stored','obtained','storage-move','evolved','hatched']);
   const slot=a=>Array.isArray(a)&&a.length===2&&a.every(Number.isSafeInteger)&&a[0]>=-1&&a[0]<50&&a[1]>=0&&a[1]<(a[0]===-1?6:30);
   if(Array.isArray(rows)&&rows.length<=32){
    const scene=new Set(['battle-start','battle-end','encounter','encounter-end','throw','capture-success','breakout','released']);
    const events=[];let last=0;
    for(const row of rows){
     if(!Array.isArray(row)||![7,10].includes(row.length))continue;
     const [id,rawTime,kind,species,individual,from,to]=row;
     const time=typeof rawTime==='bigint'&&rawTime>=0n&&rawTime<=BigInt(Number.MAX_SAFE_INTEGER)?Number(rawTime):rawTime;
     if(!Number.isSafeInteger(id)||id<=last||!Number.isSafeInteger(time)||time<0)continue;
     if(row.length===10){
      const [form,shiny,result]=row.slice(7);
      if(!scene.has(kind)||from!==null||to!==null)continue;
      const end=kind==='battle-end'||kind==='encounter-end';
      if(end?(!Number.isInteger(result)||result<0||result>5):result!==null)continue;
      if(end||kind==='battle-start'){
       if([species,individual,form,shiny].some(x=>x!==null))continue;
      }else if(typeof species!=='string'||!/^[A-Za-z0-9_]{1,48}$/.test(species)||!Number.isSafeInteger(individual)||individual<1||
        (shiny!==null&&typeof shiny!=='boolean')||(form!==null&&(!Number.isInteger(form)||form<0||form>255)))continue;
      last=id;events.push({id,time,kind,species,individual,from,to,form,shiny,result});continue;
     }
     if(!allowed.has(kind)||typeof species!=='string'||!/^([A-Za-z0-9_]{1,48})$/.test(species)||!Number.isSafeInteger(individual)||individual<1||(from!==null&&!slot(from))||!slot(to))continue;
     last=id;events.push({id,time,kind,species,individual,from,to});
    }
    observation.runtimeActions=events;
   }
  }
  const quests=get(global,'@quests');
  const questRows=k=>array(get(quests,k)).map(q=>({id:scalar(get(q,'@id')),stage:integer(get(q,'@stage')),location:scalar(get(q,'@location'))}));
  observation.progress={questsActiveAvailable:Array.isArray(get(quests,'@active_quests')),questsCompletedAvailable:Array.isArray(get(quests,'@completed_quests')),playFrames:integer(root.get('playtime')),steps:integer(get(global,'@stepcount')),bag:Array.from(fields(get(root.get('PokemonBag'),'@contents')),([id,count])=>({id:scalar(id),count:integer(count)})).filter(x=>typeof x.id==='string'&&x.count>0),questsActive:questRows('@active_quests'),questsCompleted:questRows('@completed_quests'),achievements:Array.from(fields(get(trainer,'@achievements')),([id,row])=>({id:scalar(id),progress:integer(get(row,'progress'))})).filter(x=>x.progress!==null),boxNames:array(get(root.get('PokemonStorage'),'@boxes')).map(b=>scalar(get(b,'@name')))};
  return observation;
}
// File-level game data adapter; user selects specific local .dat files. No game asset redistribution.
export function extractRejuvCatalog(bytes,kind){
  const allowed={moves:['name','type','category','basedamage','accuracy','maxpp','desc'],abilities:['name','desc','fullDesc'],items:['name','desc','price'],types:['name','weak','resist','immune'],natures:['name','incStat','decStat'],maps:['name'],regions:['name']};
  if(!Object.hasOwn(allowed,kind))throw Error('Unsupported catalog kind');const root=decodeRejuvMarshal(bytes)[0];if(!(root instanceof Map))throw Error('Unsupported catalog root');
  return Array.from(root,([id,row])=>({id:scalar(id),...Object.fromEntries(allowed[kind].map(k=>{const v=get(row,'@'+k);return [k,Array.isArray(v)?v.slice(0,100).map(scalar):scalar(v)]}))}));
}
// Keep every named form separate; no inferred mapping from form names to frame indices.
export function extractRejuvSpecies(bytes){
  const root=decodeRejuvMarshal(bytes)[0];if(!(root instanceof Map))throw Error('Unsupported species catalog');
  const out=[];for(const [species,wrapper] of root){const mapping=fields(get(wrapper,'@forms'));const forms=get(wrapper,'@pokemonData');if(!(forms instanceof Map)||forms.size>256||mapping.size>256)throw Error('Unsupported or oversized species form map');for(const [form,record] of forms){if(out.length>=20000)throw Error('Species record limit');const g=k=>get(record,'@'+k);out.push({species:scalar(species),form:scalar(form),formIndex:(()=>{const a=Array.from(mapping).filter(([i,n])=>Number.isSafeInteger(i)&&i>=0&&n===form);return a.length===1?a[0][0]:null})(),name:scalar(g('name')),dex:integer(g('dexnum')),types:[scalar(g('Type1')),scalar(g('Type2'))],base:numericArray(g('BaseStats')),evYield:numericArray(g('EVs')),abilities:array(g('Abilities')).map(scalar),hiddenAbility:scalar(g('HiddenAbility')),evolutions:array(g('evolutions')).map(e=>({to:scalar(get(e,'species')),method:scalar(get(e,'method')),parameter:scalar(get(e,'parameter'))})),moves:array(g('Moveset')).filter(Array.isArray).map(m=>({level:integer(m[0]),id:scalar(m[1])})),kind:scalar(g('kind')),growth:scalar(g('GrowthRate')),previous:scalar(get(g('preevo'),'species')),compatibleMoves:array(g('compatiblemoves')).map(scalar),eggMoves:array(g('EggMoves')).map(scalar),relearnerMoves:array(g('RelearnerMoves')).map(scalar),eggGroups:array(g('EggGroups')).map(scalar),catchRate:integer(g('CatchRate')),dexEntry:scalar(g('dexentry')),regional:Array.from(fields(get(g('flags'),'regionalDex')),([id,n])=>({id:scalar(id),number:integer(n)}))});}}return out;
}
// Geometry only, based on upstream server.py. Explicit verified sheet layout required.
export function rejuvSpriteRect({kind,width,height,shiny=false,formIndex,verifiedLayout=false}){
  if(verifiedLayout!==true||![width,height].every(v=>Number.isSafeInteger(v)&&v>0&&v<=16384)||typeof shiny!=='boolean')throw Error('Unverified sprite layout');
  if(kind==='badge'&&width===432&&height>=96&&height%48===0&&Number.isSafeInteger(formIndex)&&formIndex>=0&&formIndex<18)return {x:(formIndex%9)*48,y:Math.floor(formIndex/9)*48,width:48,height:48};
  if(kind==='icon-pair'&&width===256&&height%64===0&&Number.isSafeInteger(formIndex)&&formIndex>=0&&formIndex<height/64)return {x:shiny?128:0,y:formIndex*64,width:128,height:64};
  if(kind==='battler'&&width===384&&height===384)return {x:shiny?192:0,y:0,width:192,height:192};
  if(kind==='icon'&&width===256&&height%64===0&&Number.isSafeInteger(formIndex)&&formIndex>=0&&formIndex<height/64)return {x:shiny?128:0,y:formIndex*64,width:64,height:64};
  throw Error('Unsupported sprite geometry or form');
}
// Preserve map IDs and exact source form tags, not a guessed regional form name.
export function extractRejuvEncounters(bytes){
  const root=decodeRejuvMarshal(bytes)[0];if(!Array.isArray(root))throw Error('Unsupported map data');const out=[];
  for(const map of root){if(!map?.iv)continue;const mapId=integer(get(map,'@mapid'));for(const method of array(get(map,'@EncounterTypes'))){if(typeof method!=='string')throw Error('Invalid encounter method');const table=get(map,'@'+method);if(!(table instanceof Map))continue;let total=0;const rows=[];for(const [key,slots] of table){if(!Array.isArray(slots))throw Error('Invalid encounter table');const species=scalar(Array.isArray(key)?key[0]:key),formTag=Array.isArray(key)?scalar(key[1]):null;if(typeof species!=='string')throw Error('Invalid encounter key');let weight=0,min=Infinity,max=-Infinity;for(const slot of slots){if(!Array.isArray(slot)||slot.length<3||!slot.slice(0,3).every(Number.isFinite)||slot[0]<0||slot[1]<0||slot[2]<slot[1])throw Error('Invalid encounter slot');weight+=slot[0];min=Math.min(min,slot[1]);max=Math.max(max,slot[2]);}if(weight>0){rows.push({species,formTag,weight,min,max});total+=weight;}}
    for(const row of rows){if(out.length>=100000||!Number.isFinite(total))throw Error('Encounter budget');out.push({mapId,method,...row,totalWeight:total,percent:100*row.weight/total});}}
  }return out;
}
// Conditions are inert data labels, never executed or passed to eval.
export function extractRejuvFields(bytes){const root=decodeRejuvMarshal(bytes)[0];if(!(root instanceof Map))throw Error('Unsupported field data');const rules=v=>Array.from(fields(v),([id,r])=>({id:scalar(id),multiplier:scalar(get(r,'mult')),condition:scalar(get(r,'condition'))}));return Array.from(root,([id,row])=>({id:scalar(id),name:scalar(get(row,'@name')),moves:rules(get(row,'@fieldmovedata')),types:rules(get(row,'@fieldtypedata')),mimicry:scalar(get(row,'@mimicry')),naturePower:scalar(get(row,'@naturePower')),statusBuffs:array(get(row,'@statusBuffs')).map(scalar),statusNerfs:array(get(row,'@statusNerfs')).map(scalar)}));}

// Browser file-handle observation: two bounded immutable file snapshots must
// match in metadata AND content. Never assume equal mtime/size means equal data.
export async function readStableRejuvSave(handle,{settle=()=>new Promise(r=>setTimeout(r,350)),active=()=>true}={}){
 const sample=async()=>{
  if(!active())return null;
  const file=await handle.getFile();
  if(!active())return null;
  if(!Number.isSafeInteger(file.size)||file.size<1||file.size>LIMIT.bytes)throw Error('Invalid or oversized local save');
  const bytes=await file.arrayBuffer();
  if(!active())return null;
  if(bytes.byteLength!==file.size)throw Error('Incomplete save read');
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
  return active()?{bytes,digest,size:file.size,modified:file.lastModified}:null;
 };
 const first=await sample();if(!first)return null;
 first.bytes=null;await settle();if(!active())return null;
 const second=await sample();if(!second||first.size!==second.size||first.modified!==second.modified||first.digest!==second.digest)return null;
 return {bytes:second.bytes,digest:second.digest};
}
