// Read-only private projection. There is deliberately no draft writer or effect sink.
import {partitionObservation,bootstrapObservedRoster,bindObservedRoster,rejuvRosterFingerprint,planWatchedRoster} from './rejuv-intelligence.mjs';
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
export function liveSession(){
 let last=null,ids=new Map();
 return {
  reset(){last=null;ids.clear()},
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
    assert(o.saveCount>=last.o.saveCount,'Save counter reversed');
   }
   if(savedPartially||!compatible(after.held)){
    // A partial saved baseline or live collision drift may still have safe
    // movements. Use the same frozen-slot planner without persistence, new
    // admissions, effect receipts, or an accepted-save counter change.
    const plan=planWatchedRoster(draft,{...o,saveCount:Math.max(o.saveCount,binding.saveCount+1)},catalog,binding);
    const roster=cleanState({...plan.next,adventureEvents:draft.adventureEvents});
    const missed=last?frame.seq-last.seq-1:0;
    last={session:frame.session,seq:frame.seq,time:frame.time,o:null};ids.clear();
    return {roster,held:Math.max(pairedHeld.size,plan.frozen??0),changes:[],missed,baselineChanges:[],aligned:false,limited:true};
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
    const stable=binding.links.get(id)??ids.get(id)??temp;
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
   last={session:frame.session,seq:frame.seq,time:frame.time,o:current};ids=nextIds;
   return {roster,held:pairedHeld.size,changes,missed,baselineChanges,aligned:!baselineChanges.length&&saved.saveCount===o.saveCount};
  }
 };
}

function decode(payload,key,signal){
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./rejuv-worker.mjs',import.meta.url),{type:'module'});
  const stop=()=>{clearTimeout(timeout);worker.terminate();signal.removeEventListener('abort',cancel)};
  const cancel=()=>{stop();reject(Error('Read interrupted'))};
  const timeout=setTimeout(cancel,5000);
  signal.addEventListener('abort',cancel,{once:true});
  worker.onerror=cancel;
  worker.onmessage=({data})=>{stop();if(data.ok)resolve(data.value);else reject(Error('Adapter data rejected'))};
  const bytes=payload.slice().buffer;
  worker.postMessage({kind:'save',bytes,key},[bytes]);
 });
}
export function mountLive(parent,context,trace,native=null){
 const make=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node};
 const panel=make('details',''),connect=make('button','Connect live folder'),stop=make('button','Disconnect live');
 const setup=make('button','Install KappaLink and connect'),reconnect=make('button','Reconnect installed KappaLink');
 setup.type=reconnect.type='button';setup.hidden=reconnect.hidden=!native;
 setup.setAttribute('id','kd-link-live-install');reconnect.setAttribute('id','kd-link-live-reconnect');
 const status=make('p','Save-only mode'),view=make('div',''),log=make('ol','');
 status.setAttribute('role','status');
 connect.type=stop.type='button';stop.disabled=true;
 connect.setAttribute('id','kd-link-live-connect');stop.setAttribute('id','kd-link-live-disconnect');
 panel.setAttribute('id','kd-link-runtime');
 const controls=make('div','');controls.className='kd-link-actions actions';controls.append(setup,reconnect,stop);
 const manual=make('details','');manual.append(make('summary','Manual live connection'),make('p','If KappaLink is already installed, select its snapshot folder.'),connect);
 if(!native)manual.open=true;
 const heading=make('summary','Live preview without saving');heading.id='kd-link-live-setup';
 panel.append(heading,
  make('p','Private preview for Rejuvenation 14.0.27. Pair a save first. Save in-game to update Adventure or overlay.'),controls,status,manual,view,log);
 parent.append(panel);
 let active=null,attempted=false;
 const pref=on=>{try{localStorage.setItem('kd-live-native-reconnect-v1',on?'yes':'no')}catch{}};
 function clear(message){
  if(active)trace('runtime.connection',{result:'disconnected'});active?.abort();active=null;stop.disabled=true;connect.disabled=setup.disabled=reconnect.disabled=false;
  view.replaceChildren();log.replaceChildren();status.textContent=message;
 }
 function show(result,o,actions=[]){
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
  if(missed)log.replaceChildren(make('li','Skipped '+missed+' snapshots. Baseline refreshed.'));
  for(const event of changes.slice(-12))log.prepend(make('li',[event.name,event.kind].filter(Boolean).join(' · ')));
  const label={caught:'Caught',snagged:'Snagged','battle-stored':'Stored after battle',obtained:'Obtained','storage-move':'Moved'};
  const place=([box,slot])=>box<0?'Party '+(slot+1):'Box '+(box+1)+' / '+(slot+1);
  for(const action of actions)log.prepend(make('li',label[action.kind]+' '+action.species+' · '+(action.from?place(action.from)+' → ':'')+place(action.to)+' · Game event'));

  while(log.childElementCount>12)log.lastChild.remove();
  const message='Receiving · '+(result.held?result.held+' protected records excluded · ':'')+(result.limited?'Safe private preview · disputed slots unchanged':aligned?'Tracked fields match save':'Provisional · '+result.baselineChanges.length+' differences from save')+' · Last 12 differences';
  if(status.textContent!==message)status.textContent=message;
  if(changes.length||missed)trace('link.state',{changedCount:changes.length,dropped:missed,party:o.party.length,stored:o.storage.length});
 }
 const paired=()=>context().binding&&context().saved?.version==='14.0.27';
 const begin=message=>{
  clear(message);const controller=active=new AbortController();
  connect.disabled=setup.disabled=reconnect.disabled=true;stop.disabled=false;return controller;
 };
 stop.onclick=()=>{pref(false);attempted=true;clear('Disconnected · save-only mode');};
 async function startNative(mode,quiet=false){
  if(!native||!paired()){if(!quiet)clear('First pair a Rejuvenation 14.0.27 save.');return;}
  const controller=begin(mode==='install'?'Choose a private copy of the game folder…':'Checking the installed adapter…');
  try{
   const r=mode==='install'?await native.install('14.0.27'):await native.resume();
   if(controller.signal.aborted)return;
   if(!['installed','ready'].includes(r?.status)){
    if(quiet&&r?.status==='unconfigured')return clear('Save-only mode');
    const messages={unsupported:'This game folder or Studio build does not support automatic setup.',conflict:'An existing adapter or folder was left unchanged. Use Connect live folder for a manual installation.',cancelled:'Installation canceled. No changes were requested.',version:'Pair a supported Rejuvenation 14.0.27 save.',busy:'Finish the active Program operation before installing.',unconfigured:'No saved setup. Choose Install KappaLink and connect.'};
    return clear(messages[r?.status]||'Could not open KappaLink setup.');
   }
   pref(true);window.dispatchEvent(new Event('kd-game-artwork-ready'));status.textContent='KappaLink ready. Start or restart Rejuvenation, load the paired adventure, and enter a map.';
   receive(controller,async()=>{
    const q=await native.read();if(q?.status==='frame'&&q.bytes instanceof Uint8Array)return q.bytes;
    if(q?.status==='blocked')throw Error('Unsafe snapshot. Reconnect the game.');
    throw Object.assign(Error('Waiting for the game'),{name:'NotFoundError'});
   },true);
  }catch{if(!controller.signal.aborted)clear('Could not open KappaLink setup. No game save was changed.')}
 }
 setup.onclick=()=>{attempted=true;void startNative('install')};
 reconnect.onclick=()=>{attempted=true;void startNative('resume')};
 connect.onclick=async()=>{
  if(!context().binding)return clear('First import or restore a paired save.');
  if(typeof showDirectoryPicker!=='function')return clear('Live folder access unavailable here. Use a browser with a directory picker or continue with saves.');
  const controller=begin('Choose the adapter folder…');let dir;
  try{dir=await showDirectoryPicker({mode:'read'})}catch{if(!controller.signal.aborted)clear('Folder selection cancelled.');return}
  if(controller.signal.aborted)return;
  if(dir.name!=='KappaLink')return clear('Choose the KappaLink folder only.');
  receive(controller,async()=>{
   const file=await (await dir.getFileHandle('live.kdl')).getFile();
   if(file.size>liveAdapter.maxBytes+129)throw Error('Oversized snapshot');
   return new Uint8Array(await file.arrayBuffer());
  },false);
 };
 function receive(controller,read,nativeSource){
  const {signal}=controller;
  trace('runtime.connection',{result:'connected'});const session=liveSession();
  let last=null,expiry,actionSession=null,actionCursor=0;
  signal.addEventListener('abort',()=>{clearTimeout(expiry);session.reset()},{once:true});
  const unavailable=()=>{if(!status.textContent.startsWith('No fresh'))trace('runtime.connection',{result:'waiting'});
   view.replaceChildren();log.replaceChildren();
   status.textContent='No fresh snapshot. Return to the map or check adapter version and folder. Retrying…';
  };
  async function poll(){
   try{
    const bytes=await read();
    if(signal.aborted)return;
    const frame=unpackLive(bytes);
    if(last&&last.session===frame.session&&frame.seq===last.seq){
     if(context().saved!==last.saved)unavailable();
     return;
    }
    const source=context();
    const o=await decode(frame.payload,source.key,signal);
    if(signal.aborted)return;
    const current=context();
    if(source.binding!==current.binding||source.saved!==current.saved)return;
    const result=session.accept(frame,o,current);
    last={session:frame.session,seq:frame.seq,saved:current.saved};
    clearTimeout(expiry);
    expiry=setTimeout(unavailable,Math.max(0,frame.time+liveAdapter.ttl-Date.now()));
    if(actionSession!==frame.session){actionSession=frame.session;actionCursor=0;}
   const actions=(o.runtimeActions||[]).filter(x=>x.id>actionCursor&&x.time<=frame.time+250&&frame.time-x.time<=30000);
   if(o.runtimeActions?.length)actionCursor=Math.max(actionCursor,o.runtimeActions.at(-1).id);
   trace('runtime.heartbeat',{result:'ok',received:frame.seq,dropped:result.missed,stored:o.storage.length,party:o.party.length});show(result,o,actions);
   }catch(e){
    if(signal.aborted)return;
    if(e.name==='NotFoundError'||e.name==='NotReadableError'||e.message==='Expired heartbeat')unavailable();
    else if(nativeSource&&e.message==='Game reloaded'){clearTimeout(expiry);session.reset();last=null;unavailable();}
    else clear((['Game reloaded','Review saved baseline','Review edited roster','Resolve identity collisions','Unsupported version','Pair this trainer first','Ambiguous individual','Save counter reversed','Incompatible adapter'].includes(e.message)?e.message:'Live read stopped')+'. Verify the paired save and reconnect.');
   }finally{
    if(!signal.aborted)setTimeout(()=>{if(!signal.aborted)poll()},750);
   }
  }
  poll();
 };
 const stopLive=()=>{attempted=false;clear('Save-only mode');};
 stopLive.resumeIfPaired=()=>{if(attempted||active||!native||!paired())return;attempted=true;try{if(localStorage.getItem('kd-live-native-reconnect-v1')==='yes')void startNative('resume',true)}catch{}};
 stopLive.setAvailable=on=>{panel.hidden=!on;if(!on)panel.open=false;};
 return stopLive;
}
