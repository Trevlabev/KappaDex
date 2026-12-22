// Read-only game observation. The host may present the trusted party without changing draft or effects.
import {reserveLiveIds,partitionObservation,bootstrapObservedRoster,bindObservedRoster,rejuvRosterFingerprint,planWatchedRoster} from './rejuv-intelligence.mjs';
import {linkedIndividualId} from './gameplay-delivery.mjs';
import {defaults,cleanState} from './model.mjs';
export const liveAdapter=Object.freeze({protocol:'KDL1',adapter:'rejuv14',version:'14.0.27',
 capabilities:'roster,map,badges',transport:'local snapshot',maxBytes:2097152,ttl:6000});
const rows=o=>[...o.party,...o.storage];
const assert=(ok,message)=>{if(!ok)throw Error(message)};
export function unpackLive(bytes,now=Date.now()){
 const i=bytes.indexOf(10);
 assert(i>0&&i<=128,'Invalid frame');
 const [protocol,adapter,caps,session,seq,time,size,...rest]=new TextDecoder().decode(bytes.subarray(0,i)).split(' ');
 assert(protocol===liveAdapter.protocol&&adapter===liveAdapter.adapter&&caps===liveAdapter.capabilities,'Incompatible adapter');
 assert(!rest.length&&/^\d{13}-\d{1,24}$/.test(session)&&[seq,time,size].every(s=>/^[1-9]\d*$/.test(s)&&Number.isSafeInteger(+s)),'Invalid header');
 assert(+size===bytes.length-i-1&&+size<=liveAdapter.maxBytes,'Incomplete frame');
 assert(Math.abs(now-time)<=liveAdapter.ttl,'Expired heartbeat');
 return {session,seq:+seq,time:+time,payload:bytes.subarray(i+1)};
}
function index(o){
 const map=new Map();
 for(const p of rows(o)){
  assert(p.identity&&!map.has(p.identity),'Ambiguous individual');
  map.set(p.identity,p);
 }
 return map;
}
function difference(a,b){
 const before=index(a),after=index(b),events=[];
 const add=(kind,p)=>events.push({kind,name:p?.species,source:'runtime snapshots',confidence:'difference'});
 for(const [id,p] of after){
  const q=before.get(id);
  if(!q){add('newly observed',p);continue}
  if(q.box!==p.box)add(q.box===null?'party to PC':p.box===null?'PC to party':'box changed',p);
  else if(q.slot!==p.slot)add(p.box===null?'party reordered':'PC slot changed',p);
  if(q.egg!==p.egg)add('egg state changed',p);
  if(!q.egg&&!p.egg){
   for(const field of ['species','form','nickname','level','shiny','status','totalHp','ball'])
    if(q[field]!==p[field])add(field+' changed',p);
   if(q.hp!==p.hp)add(q.hp>0&&p.hp===0?'HP reached zero':q.hp===0&&p.hp>0?'HP recovered':'HP changed',p);
  }
 }
 for(const [id,p] of before)if(!after.has(id))add('no longer observed',p);
 for(const field of ['mapId','badges'])if(a[field]!==b[field])add(field+' changed');
 return events;
}
export function liveSession(receipts=new Map()){
 let release=null,last=null,ids=new Map(),cursor=0;const seenLive=new Set();
 // Bind only a unique runtime object and an uncontested Adventure link.
 // A callback remains private even when its individual cannot be resolved.
 function consume(frame,o,links){
  const byRuntime=new Map();
  for(const p of rows(o))if(p.runtimeId)
   byRuntime.set(p.runtimeId,byRuntime.has(p.runtimeId)?null:links.get(p.identity)??null);
  const actions=[];
  cursor=Math.max(cursor,receipts.get(frame.session)??0);
  for(const a of o.runtimeActions??[]){
   if(a.id<=cursor||a.time>frame.time+250)continue;
   cursor=a.id;
   if(frame.time-a.time>30000)continue;
   actions.push({...a,eventId:frame.session+':'+a.id,instanceId:byRuntime.get(a.individual)??null,
    provenance:'direct',confirmation:'observed',schema:1,gameVersion:o.version});
  }
  receipts.set(frame.session,cursor);
  if(receipts.size>8)receipts.delete(receipts.keys().next().value);
  return actions;
 }
 return {
  reset(){release?.();release=null;last=null;ids.clear();seenLive.clear();cursor=0},
  accept(frame,o,{saved,binding,draft,catalog,now=Date.now()}){
   assert(Math.abs(now-frame.time)<=liveAdapter.ttl,'Expired heartbeat');
   assert(saved&&binding&&binding.source===o.trainerIdentity&&saved.trainerIdentity===binding.source,'Pair this trainer first');
   assert(o.version===liveAdapter.version&&saved.version===o.version,'Unsupported version');
   const savedPartially=saved.saveCount===binding.partialSave&&saved.saveCount>binding.saveCount;
   assert((saved.saveCount===binding.saveCount||savedPartially)&&Number.isSafeInteger(o.saveCount)&&o.saveCount>=saved.saveCount,'Review saved baseline');
   assert(binding.expected===rejuvRosterFingerprint(draft),'Review edited roster');
   const pairedHeld=binding.held??new Map();
   const compatible=held=>held.size===pairedHeld.size&&[...held].every(([k,v])=>pairedHeld.has(k)&&pairedHeld.get(k)===v);
   const before=partitionObservation(saved),after=partitionObservation(o);
   if(last){
    assert(last.session===frame.session,'Game reloaded');
    assert(frame.seq>last.seq&&frame.time>=last.time,'Duplicate or delayed frame');
    assert(o.saveCount>=last.saveCount,'Save counter reversed');
   }
   if(savedPartially||!compatible(after.held)){
    // A partial saved baseline or live collision drift may still have safe
    // movements. Use the same frozen-slot planner without persistence, new
    // admissions, effect receipts, or an accepted-save counter change.
    const plan=planWatchedRoster(draft,{...o,saveCount:Math.max(o.saveCount,binding.saveCount+1)},catalog,binding);
    const roster=cleanState({...plan.next,adventureEvents:draft.adventureEvents});
    const missed=last?frame.seq-last.seq-1:0;
    release?.();release=null;
    last={session:frame.session,seq:frame.seq,time:frame.time,saveCount:o.saveCount,o:null};ids.clear();
    return {roster,actions:consume(frame,o,ids),held:Math.max(pairedHeld.size,plan.frozen??0),changes:[],missed,baselineChanges:[],aligned:false,limited:true,safeParty:true};
   }
   assert(compatible(before.held),'Resolve identity collisions');
   const projected=after.observation,persisted=before.observation;
   const observed=index(projected),baseline=index(persisted);
   assert(observed.size>0,'Empty live collection');
   assert(baseline.size===binding.links.size&&[...baseline.keys()].every(id=>binding.links.has(id)),'Review paired roster');
   const model=bootstrapObservedRoster(defaults(),o,catalog);
   const placement=bindObservedRoster(model,o),nextIds=new Map();
   const previousMembers=new Map([...draft.party,...draft.pc].map(p=>[p.instanceId,p]));
   const remap=new Map(),protectedIds=new Set();
   for(const [id,temp] of placement.links){
    const stable=binding.links.get(id)??ids.get(id)??(!pairedHeld.has(id)?linkedIndividualId(id):null)??temp;
    if(pairedHeld.has(id))protectedIds.add(stable);
    remap.set(temp,stable);nextIds.set(id,stable);
   }
   const convert=p=>{
    const instanceId=remap.get(p.instanceId);
    if(!instanceId)return p;
    const old=previousMembers.get(instanceId);
    if(protectedIds.has(instanceId)){assert(old,"Review paired roster");return old}
    const art=old&&old.name===p.name&&old.formLabel===p.formLabel&&old.shiny===p.shiny?
     {image:old.image,artSource:old.artSource,artFrames:old.artFrames}:{};
    return {...p,...art,instanceId};
   };
   const rekey=obj=>Object.fromEntries(Object.entries(obj).map(([id,x])=>[remap.get(id),x]));
   const roster=cleanState({...model,party:model.party.map(convert),pc:model.pc.map(convert),
    pcBoxes:{...model.pcBoxes,placements:rekey(model.pcBoxes.placements),cells:rekey(model.pcBoxes.cells)}});
   assert(new Set(nextIds.values()).size===observed.size&&roster.pc.length===o.storage.length,'Placement mismatch');
   const missed=last?frame.seq-last.seq-1:0;
   const trusted=v=>({...v,party:v.party.filter(p=>!pairedHeld.has(p.identity)),storage:v.storage.filter(p=>!pairedHeld.has(p.identity))});
   const current=trusted(projected);
   const changes=last?.o&&!missed&&frame.time-last.time<=liveAdapter.ttl?difference(last.o,current):[];
   const baselineChanges=difference(trusted(persisted),current);
   // A continuous, trusted first appearance in party OR PC is provisional.
   // Never announce initial pairing, held identities, eggs, or recovered gaps.
   const capture=(p,at,confirmed=false)=>({memberId:nextIds.get(p.identity),name:p.species,
    form:p.form,female:p.female===true,shiny:p.shiny===true,ball:p.ball,at,confirmed});
   const captures=seenLive.size<20000&&last?.o&&!missed&&frame.time-last.time<=liveAdapter.ttl?
    rows(current).filter(p=>!p.egg&&!baseline.has(p.identity)&&!seenLive.has(p.identity))
     .slice(0,6).map(p=>capture(p,frame.time)):[];
   const actions=consume(frame,o,nextIds);
   // KappaLink's committed-catch receipt is stronger evidence than an
   // uninterrupted snapshot difference. Resolve it to the same unique
   // provisional Adventure individual, even if one heartbeat was skipped.
   if(last?.o){
    const byId=new Map(rows(current).map(p=>[nextIds.get(p.identity),p]));
    for(const a of actions){
     if(a.kind!=='caught'||a.time<last.time-250||frame.time-a.time>liveAdapter.ttl||!a.instanceId)continue;
     const p=byId.get(a.instanceId);
     if(!p||p.egg||p.runtimeId!==a.individual||p.species!==a.species||baseline.has(p.identity))continue;
     const value=capture(p,a.time,true);
     const existing=captures.findIndex(c=>c.memberId===a.instanceId);
     if(existing>=0)captures[existing]=value;
     else if(captures.length<6)captures.push(value);
    }
   }
   for(const p of rows(current))if(seenLive.size<20000)seenLive.add(p.identity);
   last={session:frame.session,seq:frame.seq,time:frame.time,saveCount:o.saveCount,o:current};ids=nextIds;
   release?.();release=reserveLiveIds(binding,ids,o.saveCount);
   return {roster,captures,actions,held:pairedHeld.size,changes,missed,baselineChanges,aligned:!baselineChanges.length&&saved.saveCount===o.saveCount};
  }
 };
}

export function decodeLive(payload,key,signal){
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./rejuv-worker.mjs',import.meta.url),{type:'module'});
  const stop=()=>{clearTimeout(timeout);worker.terminate();signal.removeEventListener('abort',cancel)};
  const cancel=()=>{stop();reject(Error('Read interrupted'))};
  const timeout=setTimeout(cancel,5000);
  signal.addEventListener('abort',cancel,{once:true});
  worker.onerror=cancel;
  worker.onmessage=({data})=>{stop();if(data.ok)resolve(data.value);else reject(Error('Adapter data rejected'))};
  const bytes=new Uint8Array(payload).buffer;
  worker.postMessage({kind:'runtime',bytes,key},[bytes]);
 });
}
export function mountLive(parent,context,trace,native=null,onRuntimeParty=()=>{},primary=null){
 const make=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node};
 const panel=make('details',''),connect=make('button','Connect live folder'),stop=make('button','Disconnect live');
 const setup=make('button','Connect KappaLink'),reconnect=make('button','Reconnect installed KappaLink');
 setup.type=reconnect.type='button';setup.hidden=reconnect.hidden=!native;
 setup.setAttribute('id','kd-link-live-install');reconnect.setAttribute('id','kd-link-live-reconnect');
 const status=make('p','Not connected'),view=make('div',''),log=make('ol','');
 status.setAttribute('role','status');status.id='kd-link-live-status';
 connect.type=stop.type='button';stop.disabled=true;
 connect.setAttribute('id','kd-link-live-connect');stop.setAttribute('id','kd-link-live-disconnect');
 panel.setAttribute('id','kd-link-runtime');
 const controls=make('div','');controls.className='kd-link-actions actions';controls.append(reconnect,stop);
 const manual=make('details','');manual.append(make('summary','Manual live connection'),make('p','If KappaLink is already installed, select its snapshot folder.'),connect);
 if(!native)manual.open=true;
 const heading=make('summary','Live preview without saving');heading.id='kd-link-live-setup';
 panel.append(heading,
  make('p','Play follows the paired game’s live party. Enable Auto-publish eligible actions to send trusted changes to Program. Save in-game to commit Adventure history.'),controls,manual,view,log);
 if(primary){const action=native?setup:connect;action.className='primary';primary.append(action,status);if(!native){manual.hidden=true;connect.textContent='Connect KappaLink';}}else controls.prepend(setup),panel.append(status);
 const motion=make('div',''),stage=make('div','');
 motion.setAttribute('data-private-motion','');stage.setAttribute('data-private-motion-stage','');
 motion.setAttribute('style','position:relative;overflow:hidden;pointer-events:none');
 stage.setAttribute('style','width:100%;aspect-ratio:16/9');
 motion.hidden=true;motion.append(stage);panel.append(motion);
 const play=document.getElementById?.('live-party-panel');
 const indicator=make('small','');indicator.id='kd-runtime-receipt';indicator.hidden=true;
 play?.querySelector('.kd-link-play-context')?.append(indicator);
 const notice=make('aside','');notice.className='kd-runtime-notice';notice.hidden=true;
 const caption=make('strong','KappaLink · Private preview'),dismiss=make('button','Dismiss');
 dismiss.type='button';dismiss.onclick=()=>cancelMotion();
 notice.append(caption,dismiss);play?.append(notice);
 let queue=null,epoch=0;
 function hideMotion(){motion.hidden=true;notice.hidden=true}
 function routeMotion(){
  const inPlay=play?.isConnected&&document.body.dataset.workspace==='live';
  if(inPlay){notice.append(motion);notice.hidden=false}else{panel.append(motion);notice.hidden=true}
 }
 function cancelMotion(){epoch++;queue?.cancel();hideMotion()}
 panel.addEventListener('toggle',()=>{if(!panel.open)cancelMotion()});
 async function present(actions,o){
  const token=epoch;
  if(!panel.open||!actions.length)return;
  const {createPopupQueue,showCatch}=await import('./effects.mjs');
  if(token!==epoch||!panel.open||!motion.isConnected)return;
  const draft=context().draft;
  queue??=createPopupQueue(motion,{render(...args){
   routeMotion();motion.hidden=false;
   try{if(showCatch(...args))return true}catch{}
   hideMotion();return false;
  },remove(){motion.querySelector('.kd-catch')?.remove();hideMotion()}});
  queue.update({enabled:draft.decor.catchAlerts,scene:draft.scene,instance:'private-link',
   holding:['starting','intermission','ending'].includes(draft.scene),theme:draft.theme,
   layout:draft.layouts[draft.scene],settings:draft.decor.popups});
  for(const a of actions){
   if(a.kind==='encounter'){
    queue.push({id:a.eventId,kind:a.shiny?'shiny':'encountered',name:a.species,shiny:a.shiny===true,at:a.time});
    continue;
   }
   if(!a.instanceId)continue;
   const p=rows(o).find(p=>p.runtimeId===a.individual);
   if(!p||p.egg||p.species!==a.species)continue;
   const kind=a.kind==='storage-move'&&a.from?
    (a.from[0]===-1&&a.to[0]>=0?'deposited':a.from[0]>=0&&a.to[0]===-1?'withdrawn':null):a.kind;
   if(['caught','hatched','evolved','deposited','withdrawn'].includes(kind))
    queue.push({id:a.eventId,kind,name:p.species,shiny:p.shiny,ball:p.ball,at:a.time});
  }
 }
 parent.append(panel);
 const receipts=new Map();
 let active=null,attempted=false,authorizedFolder=null;
 const setState=(state,message)=>{
  if(status.dataset.state!==state)status.dataset.state=state;
  if(status.textContent!==message)status.textContent=message;
 };
 if(native){
  const forget=make('button','Forget game folder');forget.type='button';
  forget.onclick=async()=>{if(await native.forget?.().then(x=>x?.status==='forgotten').catch(()=>false)){pref(false);attempted=true;clear('Not connected — game folder forgotten.');}else setState('attention','Attention required: the remembered folder could not be removed. Retry when setup is idle.');};
  controls.append(forget);
 }
 const pref=on=>{try{localStorage.setItem('kd-live-native-reconnect-v1',on?'yes':'no')}catch{}};
 function clear(message){
  authorizedFolder=null;onRuntimeParty(null);
  if(active)trace('runtime.connection',{result:'disconnected',reason:message.startsWith('Review')?'baseline':message.startsWith('Pair')?'pairing':message.startsWith('Unsafe')?'source-unsafe':message.startsWith('Disconnected')?'operator':'other'});active?.abort();active=null;stop.disabled=true;connect.disabled=setup.disabled=reconnect.disabled=false;
  cancelMotion();view.replaceChildren();log.replaceChildren();indicator.hidden=true;setState(message.startsWith('Attention required')?'attention':'idle',message);
 }
 function show(result,o,actions=[],routed=null){
  const {changes,missed,aligned}=result;
  const summary=make('p','Live game slots · Map '+(o.mapId??'unknown')+' · Badges '+(o.badges??'unknown')+' · PC '+o.storage.length);
  const list=make('ol','');
  const slots=new Map(o.party.map(p=>[p.slot,p]));
  const name=p=>p.egg?'Egg':(p.nickname||p.species);
  for(let i=0;i<6;i++){
   const p=slots.get(i),hp=p&&p.hp!=null&&p.totalHp>0?Math.round(p.hp*100/p.totalHp):null;
   list.append(make('li',p?[name(p),p.shiny?'★':'',p.level?'Lv '+p.level:'',hp===null?'':'HP '+hp+'%'].filter(Boolean).join(' '):'Empty'));
  }
  const pc=make('details',''),open=view.querySelector('details')?.open;
  pc.open=!!open;pc.append(make('summary','View PC positions'));
  const populate=()=>{
   if(!pc.open||pc.childElementCount>1)return;
   const lines=o.storage.map(p=>(p.box+1)+' / '+(p.slot+1)+' · '+name(p));
   const text=make('p',lines.join('\n'));text.style.whiteSpace='pre-line';pc.append(text);
  };
  pc.ontoggle=populate;populate();
  view.replaceChildren(summary,list,pc);
  if(panel.open){
   void import('./private-sprite-preview.mjs').then(({privateSpriteElement})=>{
    if(!list.isConnected)return;
    for(const [i,p] of slots){
     if(p.egg||!Number.isInteger(p.form)||typeof p.shiny!=='boolean')continue;
     const img=privateSpriteElement({name:p.species,formLabel:'Source form '+p.form,shiny:p.shiny,female:p.female});
     if(img){img.width=48;img.height=48;img.style.objectFit='contain';list.children[i]?.prepend(img)}
    }
   }).catch(()=>{});
   void present(actions.filter(a=>a.kind!=='caught'||!routed?.has?.(a.instanceId)),o).catch(cancelMotion);
  }
  if(missed)log.replaceChildren(make('li','Skipped '+missed+' snapshots. Baseline refreshed.'));
  for(const event of changes.slice(-12))log.prepend(make('li',[event.name,event.kind].filter(Boolean).join(' · ')));
  const label={evolved:'Evolved into',hatched:'Hatched',caught:'Caught',snagged:'Snagged','battle-stored':'Stored after battle',obtained:'Obtained','storage-move':'Moved'};
  const place=([box,slot])=>box<0?'Party '+(slot+1):'Box '+(box+1)+' / '+(slot+1);
  const sceneLabels={'battle-start':'Battle started','battle-end':'Battle ended',encounter:'Encountered','encounter-end':'Encounter ended',throw:'Ball thrown at',breakout:'Broke free','capture-success':'Successful throw',released:'Released'};
  for(const action of actions){
   if(!action.to){
    const result=['Undecided','Win','Loss','Battle exited','Capture','Draw'][action.result];
    log.prepend(make('li',[sceneLabels[action.kind],action.shiny?'★':'',action.species,result].filter(Boolean).join(' ')+' · Game event'));
    continue;
   }
   log.prepend(make('li',label[action.kind]+' '+action.species+' · '+(action.from&&action.from.some((v,i)=>v!==action.to[i])?place(action.from)+' → ':'')+place(action.to)+' · Game event'));

  }
  while(log.childElementCount>12)log.lastChild.remove();
  const message='Receiving · '+(result.held?result.held+' protected records excluded · ':'')+(result.limited?'Safe private preview · disputed slots unchanged':aligned?'Tracked fields match save':'Provisional · '+result.baselineChanges.length+' differences from save')+' · Last 12 differences';
  setState('connected','Connected — receiving live updates. '+message);
  setup.disabled=connect.disabled=false;
  const receipt=result.limited||result.held?'Live · records held':aligned?'Live · matches save':'Live · unsaved changes';
  if(indicator.textContent!==receipt)indicator.textContent=receipt;
  indicator.hidden=false;
  if(changes.length||missed)trace('link.state',{changedCount:changes.length,dropped:missed,party:o.party.length,stored:o.storage.length});
 }
 const paired=()=>context().binding&&context().saved?.version==='14.0.27';
 const begin=message=>{
  clear(message);const controller=active=new AbortController();
  connect.disabled=setup.disabled=reconnect.disabled=true;stop.disabled=false;return controller;
 };
 stop.onclick=()=>{pref(false);attempted=true;clear('Not connected — live updates paused.');};
 async function startNative(mode,quiet=false){
  if(!native){if(!quiet)clear('Attention required: automatic installation requires Windows Studio.');return;}
  const controller=begin(mode==='install'?'Installing — select the Rejuvenation installation folder.':'Checking your saved KappaLink setup…');
  setState(mode==='install'?'installing':'checking',status.textContent);
  const unlisten=native.onSetupPhase?.(phase=>{
   if(controller.signal.aborted)return;
   if(phase==='repairing')setState(phase,'Repairing the KappaLink installation…');
   if(phase==='updating')setState(phase,'Updating the verified KappaLink adapter…');
   if(phase==='installing')setState(phase,'Installing KappaLink…');
  });
  try{
   const r=mode==='install'?await native.install('14.0.27'):await native.resume();
   if(controller.signal.aborted)return;
   if(!['installed','ready'].includes(r?.status)){
    if(quiet&&r?.status==='unconfigured')return clear('Not connected');
    if(r?.status==='cancelled'){
     if(mode==='install'&&localStorage.getItem('kd-live-native-reconnect-v1')==='yes')return startNative('resume',true);
     return clear('Not connected — no folder selected.');
    }
    const detail=r?.stage==='different-root'?'Forget the old game folder in live connection details first.':r?.stage==='existing-adapter-not-verified'?'The existing adapter was left unchanged. Move it aside only if you want to replace it, then reconnect.':r?.stage==='unowned-telemetry'?'An existing KappaLink folder could not be associated with a verified adapter. Keep a backup of it before reconnecting.':null;
    const messages={unsupported:'Select the Rejuvenation root containing Rejuvenation.exe, Data and patch, not Mods. If it is protected, use a writable game installation.',conflict:'Check the saved game folder, its adapter and permissions, then select Connect KappaLink.',version:'KappaLink requires Rejuvenation 14.0.27.',busy:'Stop the active Program recording or stream before changing KappaLink setup.',unconfigured:'Select Connect KappaLink to choose the game folder.'};
    return clear('Attention required: '+(detail||messages[r?.status]||'KappaLink setup could not be completed. Check folder permissions and retry.'));
   }
   pref(true);window.dispatchEvent(new Event('kd-game-artwork-ready'));
   setState('waiting',paired()?'KappaLink is installed. Restart Rejuvenation to begin receiving live updates.':'KappaLink is installed. Connect Game Save to pair it, then restart Rejuvenation.');
   setup.disabled=false;
   receive(controller,async()=>{
    const q=await native.read();if(q?.status==='frame'&&q.bytes instanceof Uint8Array)return q.bytes;
    if(q?.status==='blocked')throw Error('Unsafe snapshot');
    throw Object.assign(Error('Waiting for the game'),{name:'NotFoundError'});
   },true);
  }catch{if(!controller.signal.aborted)clear('Attention required: could not open KappaLink setup. No game save was changed.')}
  finally{unlisten?.()}
 }
 setup.onclick=()=>{attempted=true;void startNative('install')};
 reconnect.onclick=()=>{attempted=true;void startNative('resume')};
 connect.onclick=async()=>{

  if(typeof showDirectoryPicker!=='function')return clear('Live folder access unavailable here. Use a browser with a directory picker or continue with saves.');
  const controller=begin('Choose the KappaLink telemetry folder…');let dir;
  try{dir=await showDirectoryPicker({mode:'read'})}catch{if(!controller.signal.aborted)clear('Folder selection cancelled.');return}
  if(controller.signal.aborted)return;
  if(dir.name!=='KappaLink')return clear('Choose the KappaLink folder only.');
  authorizedFolder=dir;connect.disabled=false;
  setState('waiting','KappaLink folder selected — waiting for a paired save and fresh game updates.');
  receive(controller,async()=>{
   const file=await (await dir.getFileHandle('live.kdl')).getFile();
   if(file.size>liveAdapter.maxBytes+129)throw Error('Oversized snapshot');
   return new Uint8Array(await file.arrayBuffer());
  },false);
 };
 function receive(controller,read,nativeSource){
  const {signal}=controller;
  const session=liveSession(receipts);
  let last=null,expiry,hasReceived=false;
  signal.addEventListener('abort',()=>{clearTimeout(expiry);session.reset()},{once:true});
  const unavailable=()=>{
   onRuntimeParty(null);
   if(status.dataset.state==='connected')trace('runtime.connection',{result:'waiting'});
   cancelMotion();view.replaceChildren();log.replaceChildren();
   indicator.textContent='Live feed stale · retrying';indicator.hidden=!hasReceived;
   setState(hasReceived?'reconnecting':'waiting',!paired()?'KappaLink is ready. Connect Game Save to pair it.':
    hasReceived?'Reconnecting — waiting for fresh updates from Rejuvenation.':
    nativeSource?'KappaLink is installed. Restart Rejuvenation to begin receiving live updates.':'Waiting for fresh updates from Rejuvenation.');
  };
  async function poll(){
   try{
    if(!paired()){if(hasReceived||status.dataset.state!=='waiting')unavailable();return;}
    const bytes=await read();
    if(signal.aborted)return;
    const frame=unpackLive(bytes);
    if(last&&last.session===frame.session&&frame.seq===last.seq){
     const c=context();
     // A save acknowledgement can arrive before the next game heartbeat.
     // Keep the last validated projection until its original expiry; do
     // not flash the old published party or renew stale telemetry.
     if(!c.binding||c.binding.source!==last.source||c.saved?.trainerIdentity!==last.source)unavailable();
     return;
    }
    const source=context();
    const o=await decodeLive(frame.payload,source.key,signal);
    if(signal.aborted)return;
    const current=context();
    if(source.binding!==current.binding||source.saved!==current.saved)return;
    const result=session.accept(frame,o,current);
    if(!hasReceived){trace('runtime.connection',{result:'connected'});hasReceived=true;}
    last={session:frame.session,seq:frame.seq,source:current.binding.source};
    clearTimeout(expiry);
    expiry=setTimeout(unavailable,Math.max(0,frame.time+liveAdapter.ttl-Date.now()));
    const routed=onRuntimeParty({party:result.roster.party,slots:o.party,limited:result.limited===true,safeParty:result.safeParty===true,freshUntil:frame.time+liveAdapter.ttl,captures:result.captures??[],events:result.actions??[]});
    // Keep private encounter and transfer previews, but never substitute an
    // operator-only caught notice for an opted-in Program capture.
    const actions=result.actions;
   trace('runtime.heartbeat',{result:'ok',received:frame.seq,dropped:result.missed,stored:o.storage.length,party:o.party.length});show(result,o,actions,routed);
   }catch(e){
    if(signal.aborted)return;
    if(e.name==='NotFoundError'||e.name==='NotReadableError'||e.message==='Expired heartbeat')unavailable();
    else if(e.message==='Game reloaded'){clearTimeout(expiry);session.reset();last=null;unavailable();}
    else if(nativeSource&&['Review saved baseline','Review edited roster','Review paired roster'].includes(e.message)){unavailable();status.textContent=e.message+' · waiting for paired save; live connection will retry.';}
    else clear('Attention required: '+(['Unsafe snapshot','Game reloaded','Review saved baseline','Review edited roster','Resolve identity collisions','Unsupported version','Pair this trainer first','Ambiguous individual','Save counter reversed','Incompatible adapter'].includes(e.message)?e.message:'Live read stopped')+'. Verify the paired save and reconnect.');
   }finally{
    if(!signal.aborted)setTimeout(()=>{if(!signal.aborted)poll()},400);
   }
  }
  poll();
 };
 const stopLive=()=>{if(active)return;clear('Not connected');};
 stopLive.restore=()=>{if(attempted||active||!native)return;attempted=true;try{if(localStorage.getItem('kd-live-native-reconnect-v1')!=='no')void startNative('resume',true)}catch{}};
 stopLive.resumeIfPaired=()=>{if(paired())stopLive.restore();};
 stopLive.lineage=async digest=>{
  if(!/^[0-9a-f]{64}$/.test(digest))return null;
  const dir=authorizedFolder;
  if(!dir)return native?.lineage?.(digest)??null;
  const file=await (await dir.getFileHandle(digest+'.kdi')).getFile();
  if(file.size>131072)return null;
  const text=await file.text();
  return authorizedFolder===dir?text:null;
 };
 stopLive.setAvailable=on=>{panel.hidden=!on&&!native;if(!on&&!native)panel.open=false;};
 return stopLive;
}
