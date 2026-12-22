import {APP_VERSION} from './diagnostics.mjs';
import {withoutCatchArtwork} from './gameplay-delivery.mjs';
// Browser-local projects. Optional Twitch uses the browser adapter; no local server or persisted credentials.
import {cleanState,defaults,cleanPokemon,cleanCatchEvent} from './model.mjs';
import {createProgramLiveState,createDeliveryJournal,createLivePacketCursor,samePublication,PARTY_TTL,CATCH_TTL} from './program-live-state.mjs';
export const LEGACY_DRAFT='kappadex-lite:v1:draft',LEGACY_LIVE='kappadex-lite:v1:published';
export const DRAFT='kappadex-lite:v2:draft',LIVE='kappadex-lite:v2:state',PROFILES='kappadex-lite:v2:profiles';
const LIMIT=4_200_000, DELIVERY='kappadex-lite:v2:program-delivery';
export const initial=()=>cleanState(defaults());
const reply=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json'}});
const encode=value=>{const s=JSON.stringify(value);if(s.length>LIMIT)throw Error('Project exceeds local size limit');return s};
const decodeState=raw=>{if(raw.length>LIMIT)throw Error('Project exceeds local size limit');return cleanState(JSON.parse(raw))};
const uid=()=>globalThis.crypto.randomUUID();
const openLiveBus=()=>{try{return typeof window!=='undefined'&&typeof BroadcastChannel!=='undefined'?new BroadcastChannel('kappadex-lite-program-v2'):null}catch{return null}};
const browserWriterLock=typeof globalThis.navigator?.locks?.request==='function'?(work)=>globalThis.navigator.locks.request('kappadex-lite-program-writer-v2',{ifAvailable:true},work):null;
export function createLitePlatform({storage=()=>globalThis.localStorage,listen=(fn)=>{globalThis.addEventListener('storage',fn);return()=>globalThis.removeEventListener('storage',fn)},lock=(fn)=>globalThis.navigator?.locks?globalThis.navigator.locks.request('kappadex-lite-v2',fn):fn(),channel=openLiveBus,writerLock=browserWriterLock,now=Date.now,epoch=()=>performance.timeOrigin+performance.now()}={}){
 let draftObserved,blocked=false;
 const bus=channel(), program=createProgramLiveState(now), accept=createLivePacketCursor(),listeners=new Set();
 let writer=null,lease=null,claim=null,heldTask=null,leaseTimer=null,serial=0,writerEpoch=0,lastScope=null;
 const journal=createDeliveryJournal(now);
 function loadDelivery(){journal.restore(JSON.parse(storage().getItem(DELIVERY)||'[]'));return journal}
 function changeDelivery(task){
  return lock(()=>{
   const j=loadDelivery(),r=task(j);
   if(r.changed){
    const rows=j.snapshot();
    try{storage().setItem(DELIVERY,encode(rows))}catch(e){
     if(e?.name!=='QuotaExceededError'||!rows.some(row=>row.event.image))throw e;
     storage().setItem(DELIVERY,encode(rows.map(row=>({...row,event:withoutCatchArtwork(row.event)}))));
    }
   }
   return r;
  });
 }
 const notify=()=>{for(const fn of listeners)fn()};
 async function releaseLiveOutput(){
  if(claim)await claim;
  if(!lease)return;
  clearTimeout(leaseTimer);
  const finish=lease;lease=null;finish();
  await heldTask;
 }
 function renew(){
  clearTimeout(leaseTimer);
  if(typeof window!=='undefined')leaseTimer=setTimeout(()=>{void releaseLiveOutput()},PARTY_TTL+1000);
 }
 async function acquire(){
  if(lease){renew();return true}
  if(!writerLock)return false;
  if(claim)return claim;
  if(heldTask)await heldTask;
  if(lease)return true;
  if(claim)return claim;
  const pending=new Promise(resolve=>{
   heldTask=Promise.resolve().then(()=>writerLock(lock=>{
    if(!lock){resolve(false);return}
    writer=uid();writerEpoch=epoch();serial=0;
    return new Promise(release=>{lease=release;renew();resolve(true)});
   })).catch(()=>resolve(false));
  });
  claim=pending;
  try{return await pending}finally{if(claim===pending)claim=null}
 }
 function receive(message){
  const current=readLive(),t=now();
  if(!message||!samePublication(message,current)||!Number.isFinite(message.sent)||
     t-message.sent>(message.kind==='catch'?CATCH_TTL:PARTY_TTL)||message.sent-t>1000)return;
  if(message.mode!=='published-art'&&!accept(message))return;
  if(program.write(current,message,message.kind).changed)notify();
 }
 if(bus)bus.onmessage=({data})=>{try{receive(data)}catch{}};
 if(bus&&typeof window!=='undefined')window.addEventListener('pagehide',()=>{
  // Background tabs don't hold an on-air writer forever. A closed/suspended
  // sender expires; keepalive only applies to an active authorized session.
  if(lease&&lastScope)try{bus.postMessage({...lastScope,kind:'party',party:null,writer,epoch:writerEpoch,serial:++serial,sent:now()})}catch{}
  void releaseLiveOutput();bus.close();
 },{once:true});
 function readLive(broadcast=false){
  const store=storage(),raw=store.getItem(LIVE);let entry;
  if(raw!==null){const v=JSON.parse(raw);if(v.version!==2||!Number.isSafeInteger(v.revision)||v.revision<1||typeof v.instance!=='string'||!v.instance)throw Error('Invalid stored publication');entry={state:cleanState(v.state),revision:v.revision,instance:v.instance}}
  else{const old=store.getItem(LEGACY_LIVE);entry={state:old===null?initial():decodeState(old),revision:0,instance:'lite-v1'}}
  return broadcast?{...program.project(entry),delivery:loadDelivery().live(entry)}:entry;
 }
 function loadDraft(fingerprint){
  try{
   const store=storage();draftObserved=store.getItem(DRAFT);
   if(draftObserved!==null){const saved=JSON.parse(draftObserved);if(saved.version!==2||typeof saved.dirty!=='boolean'||!Number.isSafeInteger(saved.baseRevision)||typeof saved.baseFingerprint!=='string')throw Error('Invalid saved draft');return {...saved,draft:cleanState(saved.draft)}}
   const old=store.getItem(LEGACY_DRAFT);if(old===null)return null;
   const draft=decodeState(old);let live;
   try{live=readLive()}catch{blocked=true;return{draft,dirty:true,baseRevision:-1,baseFingerprint:''}}
   return {draft,dirty:JSON.stringify(draft)!==JSON.stringify(live.state),baseRevision:live.revision,baseFingerprint:fingerprint(live.state)};
  }catch(e){blocked=true;throw Error('Saved project needs recovery. Original storage is retained; export recovery data before resetting anything.')}
 }
 function encodeDraft(value){return encode({version:2,...value,draft:cleanState(value.draft)})}
 function saveDraft(value){
  if(blocked)throw Error('Recovery required');
  const store=storage();if(store.getItem(DRAFT)!==draftObserved)throw Error('Another tab changed the draft; export your work before reloading.');
  const raw=encodeDraft(value);store.setItem(DRAFT,raw);draftObserved=raw;
 }
 function readProfiles(){
  const raw=storage().getItem(PROFILES);if(raw===null)return [];
  const rows=JSON.parse(raw);if(!Array.isArray(rows)||rows.length>32)throw Error('Invalid profiles; export recovery data');
  return rows.map(x=>{if(!x||typeof x.id!=='string'||typeof x.name!=='string'||typeof x.at!=='string'||!['named','adventure'].includes(x.kind))throw Error('Invalid saved profile');return {...x,state:cleanState(x.state)}});
 }
 function profileWrite(rows){storage().setItem(PROFILES,encode(rows))}
 async function request(url,options={}){
  const u=new URL(url,'https://local.invalid'),method=options.method||'GET';
  if(u.origin==='https://local.invalid'&&u.pathname.startsWith('/api/twitch/')&&!u.search){const {browserTwitchRequest}=await import('./twitch-browser-api.mjs');return browserTwitchRequest(u.pathname,options)}
  try{
   if(u.pathname==='/api/program-rendered'&&method==='POST'){
    const body=JSON.parse(options.body);
    const r=await changeDelivery(j=>j.acknowledge(readLive(),body?.id,body?.surface));
    return reply({accepted:r.accepted,reason:r.reason},r.status);
   }
   if((u.pathname==='/api/live-party'&&method==='PUT')||(['/api/live-catch','/api/live-event'].includes(u.pathname)&&method==='POST')){
    if(!bus||!writerLock)return reply({accepted:false,reason:'transport-unavailable'},503);
    if(blocked)return reply({accepted:false,reason:'recovery-required'},409);
    const body=JSON.parse(options.body),current=readLive(),kind=u.pathname.endsWith('party')?'party':u.pathname.endsWith('event')?'event':'catch';
    if(!samePublication(body,current)||current.revision<1)return reply({accepted:false,reason:'revision-changed'},409);
    const artOnly=kind==='party'&&body.mode==='published-art',clearing=kind==='party'&&body.party===null;
    if(clearing&&!artOnly&&!lease)return reply({accepted:true,active:false});
    if(!artOnly&&!await acquire())return reply({accepted:false,reason:'writer-busy'},409);
    // Acquiring a Web Lock is asynchronous: re-read publication before emitting.
    if(kind!=='party'&&body.event?.deliveryVersion===1){
     if((kind==='catch')!==(body.event.kind==='caught'))return reply({accepted:false,reason:'invalid-or-expired-event'},422);
     const r=await changeDelivery(j=>{const pub=readLive();return samePublication(body,pub)?j.admit(pub,body.event):{accepted:false,status:409,reason:'revision-changed'}});
     if(r.changed)notify();
     return reply({accepted:r.accepted,reason:r.reason,delivery:r.delivery},r.status);
    }
    const pub=readLive(),result=program.write(pub,body,kind);
    if(!result.accepted)return reply({accepted:false,reason:result.reason},result.status);
    lastScope={instance:pub.instance,revision:pub.revision};
    if(result.changed||kind==='party'){
     const fields=kind==='party'?{party:body.party===null?null:body.party.map(p=>cleanPokemon({...p,artSource:''})),mode:artOnly?'published-art':'live'}:
      {event:cleanCatchEvent({...body.event,image:'',artFrames:1})};
     const packet={...lastScope,...fields,kind,writer,epoch:writerEpoch,serial:++serial,sent:now()};
     if(!artOnly)accept(packet);
     bus.postMessage(packet);
     if(result.changed)notify();
    }
    if(clearing&&!artOnly)await releaseLiveOutput();
    return reply({accepted:true,active:result.active});
   }
   if(u.pathname==='/api/state'&&method==='GET')return reply(readLive(u.searchParams.get('broadcast')==='1'));
   if(u.pathname==='/api/state'&&method==='PUT'){
    return await lock(()=>{
     if(blocked)throw Error('Recovery required; publication not changed');
     const current=readLive(),body=JSON.parse(options.body);
     if(body.revision!==current.revision)return reply({error:'Published state changed. Export draft and reload first.'},409);
     // Preserve the entire private project in the editor store; only onAir is emitted to output.
     const next={version:2,revision:current.revision+1,instance:current.instance==='lite-v1'?uid():current.instance,state:cleanState(body.state)};
     storage().setItem(LIVE,encode(next));return reply({revision:next.revision,instance:next.instance,state:next.state});
    });
   }
   if(u.pathname==='/api/health'&&method==='GET'){readLive();return reply({application:'KappaDex Lite',version:APP_VERSION,runtime:'Browser',libraryReady:false,libraryLoading:false,speciesCount:0,variantCount:0})}
   if(u.pathname==='/api/profiles'){
    if(method==='GET'){const rows=readProfiles(),id=u.searchParams.get('id');return id?rows.some(x=>x.id===id)?reply(rows.find(x=>x.id===id)):reply({error:'Snapshot not found'},404):reply({entries:rows.map(({state,...meta})=>meta)})}
    return await lock(()=>{
     if(blocked)throw Error('Recovery required');
     const rows=readProfiles(),b=JSON.parse(options.body);
     if(method==='POST'){const name=typeof b.name==='string'?b.name.trim().slice(0,60):'';if(!name)throw Error('Profile name required');const kind=b.kind??'named';if(!['named','adventure'].includes(kind))throw Error('Invalid backup type');
      const rest=kind==='named'?rows.filter(x=>x.kind!=='named'||x.name.toLowerCase()!==name.toLowerCase()):rows;
      if(rest.filter(x=>x.kind===kind).length>=(kind==='named'?12:20))throw Error(kind==='adventure'?'Adventure backup limit reached. Export and remove an old saved adventure first.':'Named profile limit reached');
      const p={id:uid(),name,at:new Date().toISOString(),kind,state:cleanState(b.state)};profileWrite([p,...rest]);return reply({id:p.id},201)}
     if(method==='PATCH'){const p=rows.find(x=>x.id===b.id);if(!p)throw Error('Named profile not found');if(b.action==='delete'){profileWrite(rows.filter(x=>x.id!==b.id));return reply({ok:true})}if(b.action==='rename'){const name=typeof b.name==='string'?b.name.trim().slice(0,60):'';if(!name||rows.some(x=>x.id!==p.id&&x.name.toLowerCase()===name.toLowerCase()))throw Error('Name missing or already exists');profileWrite(rows.map(x=>x.id===p.id?{...x,name}:x));return reply({ok:true})}}
     return reply({error:'Unsupported local profile action'},400);
    });
   }
   return reply({error:'This capability requires KappaDex Live for Windows'},404);
  }catch(e){return reply({error:e?.name==='QuotaExceededError'?'Browser storage full. Export a backup; prior state is unchanged.':e.message||'Browser storage unavailable'},503)}
 }
 function events(broadcast=false){
  const e={};let previous=null;
  const emit=()=>{try{const pub=readLive();previous=program.projectionKey(pub);e.onmessage?.({data:JSON.stringify(broadcast?{...program.project(pub),delivery:loadDelivery().live(pub)}:pub)})}catch{e.onerror?.()}};
  if(broadcast)listeners.add(emit);
  const timer=broadcast&&typeof window!=='undefined'?setInterval(()=>{try{if(program.projectionKey(readLive())!==previous)emit()}catch{e.onerror?.()}},250):null;
  const unlisten=listen(event=>{if(event.key===LIVE||event.key===LEGACY_LIVE||event.key===DELIVERY||event.key===null)emit()});
  e.close=()=>{listeners.delete(emit);unlisten?.();if(timer!==null)clearInterval(timer)};
  queueMicrotask(()=>{e.onopen?.();emit()});return e;
 }
 function recovery(){
  const records={};for(const key of [LEGACY_DRAFT,LEGACY_LIVE,DRAFT,LIVE,PROFILES,'kappadex-vector-library-v1']){try{records[key]=storage().getItem(key)}catch{}}
  return {format:'kappadex-lite-recovery',version:1,records};
 }
 function configure(){
  const $=id=>document.getElementById(id),set=(selector,value)=>{const el=document.querySelector(selector);if(el)el.textContent=value};
  document.body.dataset.edition='lite';document.title='KappaDex Lite · Control Room';
  set('.app-brand h1 span','Lite');set('.app-brand small','GREENKAPPA LABS / BROWSER');set('#publish','Publish locally');
  for(const name of ['obs']){const b=document.querySelector('[data-tab="'+name+'"]');b.hidden=true;b.disabled=true}
  const setup=document.querySelector('[data-desk=setup]');set('[data-desk=setup]>h3','Prepare your browser workspace');set('[data-desk=setup]>p','Projects and output stay in this browser profile. Export a backup before clearing site data.');
  set('#setup-steps article:nth-child(1) strong','01 · Browser storage');
  set('#setup-steps article:nth-child(2) strong','02 · Your artwork');set('#setup-steps article:nth-child(2) p:not([id])','Default online sprites are available without setup. Optional game-specific artwork folders can be loaded in Settings → Sprites.');
  set('#setup-artwork','Open Pokémon selector');$('setup-obs').closest('article').hidden=true;set('#setup-twitch','Twitch setup');set('#twitch-help','Connect private Twitch chat in this browser. Keep this editor tab open.');set('#twitch-activate','Open Twitch authorization');const note=document.createElement('section');note.id='twitch-browser-note';const intro=document.createElement('p');intro.textContent='Chat sign-in does not send video or audio. Open Program from Play and use Stream Program to Twitch if an authorized relay is configured. Otherwise, share Clean output through Twitch’s browser broadcaster and explicitly include tab audio.';const guide=document.createElement('a');guide.href='https://help.twitch.tv/s/article/stream-from-browser?language=en_US';guide.target='_blank';guide.rel='noopener noreferrer';guide.textContent='Twitch browser streaming guide';note.append(intro,guide);$('twitch-panel').insertBefore(note,$('twitch-device-step'));
  set('#setup-steps article:nth-child(5) p','Export the current project before clearing storage or changing browsers. No required account or cross-device sync.');
  set('[data-desk=project]>p','No required accounts · browser-local storage. Optional Twitch stays in memory.');
  const recoveryDetails=document.querySelector('[data-desk=project] details');if(recoveryDetails){const paragraphs=recoveryDetails.querySelectorAll('p');if(paragraphs[1])paragraphs[1].textContent='The local graphic catalog and saved profiles use this origin. Export important projects and recovery data separately.'}
  set('#copy-positions','Copy layout positions');set('#spoiler + span','Spoiler-free label');
  const info=document.createElement('p');info.textContent='Same-browser output. Optional Twitch connects directly in this browser. Native OBS scene management and native encoding remain Windows capabilities. ';const link=document.createElement('a');link.href='../download/';link.textContent='Get KappaDex Live';info.append(link);setup.append(info);
  const b=document.createElement('button');b.type='button';b.textContent='Export raw recovery data';b.onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(recovery(),null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='kappadex-lite-recovery.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};setup.append(b);
 }
 return {desktop:false,twitch:true,liveOutput:!!bus&&!!writerLock,releaseLiveOutput,application:'KappaDex Lite',initial,configure,request,events,loadDraft,saveDraft,encodeDraft,rawDraft:()=>storage().getItem(DRAFT),recovery,recoveryBlocked:()=>blocked,
 outputUrl:scene=>{const u=new URL('../overlay.html',import.meta.url);if(scene)u.searchParams.set('scene',scene);return u.href},
 connection:online=>online?'Browser storage ready':'Storage unavailable',publishLabel:'Publish locally',publishedLabel:'Published to browser output',profileLimit:'12 named profiles max · browser quota applies'};
}
export default createLitePlatform();
