import {recordRuntimeAcquisitions} from './gameplay-delivery.mjs';
import {mountLive} from './kappalink-live.mjs';
import {traceStep,traceNote} from './debug-trace.mjs';
import {updateDebugState,debugResult,mountDebugExportButton} from './diagnostics.mjs';
// Local private observation panel. No save writes, network uploads, public effects or auto-publication.
import {planWatchedRoster,pairImportedSnapshot,rejuvCollisionReview,prepareInitialRoster,reviewNewObservations,prepareObservedEvolution,attachLinkEvidence,compareObservations,filterObservedPokemon,teamCoverage,dexProgress,summarizeBattleLog,bootstrapObservedRoster,bindObservedRoster,reconcileObservedRoster,rejuvRosterFingerprint,planRejuvIcons,applyRejuvIcons,createRejuvCheckpoint,restoreRejuvCheckpoint} from './rejuv-intelligence.mjs';
import {rejuvSpriteRect,readStableRejuvSave} from './rejuv-link.mjs';
const maxFile=32*1024*1024, maxCatalog=96*1024*1024, watchIntervalMs=2200;
const checkpointKey='kappadex-rejuv-private-pairing-v1';
const savePreference='kd-link-save-resume-v1';
// A browser grant is a local FileSystemHandle, never a path or copied save.
async function browserSaveHandle(mode,value){
 const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('kappadex-game-connection',1);r.onupgradeneeded=()=>r.result.createObjectStore('grants');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
 try{return await new Promise((resolve,reject)=>{
  const t=db.transaction('grants',mode==='get'?'readonly':'readwrite'),s=t.objectStore('grants');
  const r=mode==='get'?s.get('save'):mode==='clear'?s.delete('save'):s.put(value,'save');
  t.oncomplete=()=>resolve(r.result);t.onabort=t.onerror=()=>reject(t.error);
 })}finally{db.close()}
}

const el=(tag,text,attrs={})=>{const x=document.createElement(tag);if(text!==null)x.textContent=text;for(const [k,v] of Object.entries(attrs))x.setAttribute(k,v);return x};
const names={'mons.dat':'species','moves.dat':'moves','abil.dat':'abilities','items.dat':'items','natures.dat':'natures','types.dat':'types','mapinfos.rxdata':'maps','maps.dat':'encounters','fields.dat':'fields','pokedexes.dat':'regions'};
const desc=p=>p.box===null?`Party ${p.slot+1}`:`Box ${p.box+1} · ${p.slot+1}`;
const val=v=>v==null?'Unknown':String(v);
function download(name,blob){const u=URL.createObjectURL(blob);const a=el('a',null,{download:name,href:u});a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
async function fileBytes(file,limit=maxFile){if(!file||file.size<1||file.size>limit)throw Error('Invalid or oversized local file');return await file.arrayBuffer()}
// Trusted renderer: source receipt is advanced only after the synchronous private
// transaction has persisted and installed the exact reviewed draft. Losing IPC
// after that point is not a failed write and must never cause an automatic retry.
export async function completeNativeReview({ticket,save,acknowledge,stop}){
 const halt=async()=>{try{await stop()}catch{}};
 if(typeof ticket!=='string'||!(/^[a-f0-9-]{36}$/).test(ticket))throw Error('Review a fresh native observation first.');
 try{const result=save();if(result&&typeof result.then==='function'){Promise.resolve(result).catch(()=>{});throw Error('Synchronous private save required.')}if(result!=='committed')throw Error('Private save was not confirmed. Review the draft before retrying.');}catch(e){await halt();throw e;}
 try{if((await acknowledge(ticket))?.status==='acknowledged')return {acknowledged:true};}catch{}
 await halt();return {acknowledged:false};
}
// A save comparison can establish a changed storage region, not its cause or exact time.
// Use only paired individuals and unambiguous recorded party/PC placements.
export function observedTransferPreviewKind(e){
 const party=x=>typeof x==='string'&&/^Party [1-6]$/.test(x);
 const box=x=>typeof x==='string'&&/^Box (?:[1-9]|[1-4][0-9]|50) · slot (?:[1-9]|[12][0-9]|30)$/.test(x);
 if(e?.kind!=='link-observed'||!e.previousName||!e.pokemonId)return null;
 if(party(e.previousPlacement)&&box(e.observedPlacement))return 'deposited';
 if(box(e.previousPlacement)&&party(e.observedPlacement))return 'withdrawn';
 return null;
}
// Only an exact, recent, committed observation can stage its own transfer effect.
// The normal explicit Publish action is still a distinct operator decision.
export function reviewedTransferEffect(state,event,now=Date.now()){
 if(!Array.isArray(state?.party)||!Array.isArray(state?.pc)||!Array.isArray(state?.adventureEvents))return null;
 const kind=observedTransferPreviewKind(event);
 if(!kind||!(/^[a-f0-9-]{36}$/i).test(event.id)||!Number.isFinite(now))return null;
 const at=Date.parse(event.at);if(!Number.isFinite(at)||now-at<0||now-at>120000)return null;
 const latest=state?.adventureEvents?.findLast(e=>e.pokemonId===event.pokemonId);
 if(!latest||JSON.stringify(latest)!==JSON.stringify(event))return null;
 const members=[...(state.party||[]),...(state.pc||[])].filter(p=>p.instanceId===event.pokemonId);
 if(members.length!==1)return null;
 const member=members[0];if(member.name!==event.name||member.shiny!==event.shiny)return null;
 const slot=state.party.findIndex(p=>p.instanceId===event.pokemonId);
 const box=state.pcBoxes?.placements?.[event.pokemonId],cell=state.pcBoxes?.cells?.[event.pokemonId];
 const location=slot>=0?'Party '+(slot+1):Number.isInteger(box)&&Number.isInteger(cell)?'Box '+(box+1)+' · slot '+(cell+1):'';
 if(location!==event.observedPlacement)return null;
 return {kind,id:event.id,member};
}
export function observedMotionKind(e){
 const transfer=observedTransferPreviewKind(e);
 if(transfer)return transfer;
 const level=x=>/^[1-9]\d{0,2}$/.test(x)?Number(x):0;
 if(e?.kind!=='link-observed'||!e.pokemonId||!e.previousName||e.name!==e.previousName||e.name==='Egg')return null;
 if(!/^(Party [1-6]|Box (?:[1-9]|[1-4]\d|50) · slot (?:[1-9]|[12]\d|30))$/.test(e.previousPlacement)||e.previousPlacement!==e.observedPlacement)return null;
 return level(e.previousLevel)&&level(e.level)>level(e.previousLevel)?'level-up':null;
}
export function mountRejuvPanel({root,onRuntimeParty,onGameplayEvents=events=>onRuntimeParty({events}),onBootstrap,getDraft,canWrite,getReviewContext,onStatus=()=>{},onCapture=null,onBasePreviews,onNewAdventure=null,backupAdventure=null,nativeLink=null,nativeLive=null,readPrivateMotion=null,queueReviewedTransfer=null,previewEvolution=null,beginAutoEvolution=null,publishAutoEvolution=null,beginAutoCatch=null,publishAutoCatch=null}){
 const panel=el('details',null,{id:'kd-rejuv-link',class:'kd-rejuv-link'});panel.append(el('summary','Connect your game · Pokémon Rejuvenation'));panel.open=true;
 const body=el('div',null,{class:'kd-link-body'});panel.append(body);root.append(panel);
 const guide=el('section',null,{class:'kd-link-guide','aria-label':'Game connection setup'});body.append(guide);
 const banner=el('div',null,{id:'kd-link-guide-state',class:'kd-link-guide-state',role:'status','aria-live':'polite'});guide.append(banner);
 const status=el('p','Choose a local save to begin.',{id:'kd-link-status',role:'status'});guide.append(status);
 const section=(label,id)=>{const n=el('section',null,{class:'kd-link-step',id,'aria-label':label});guide.append(n);return n};
 const gateway=el('div',null,{class:'kd-link-gateway'});
 guide.append(gateway);
 const sourceStep=section('Game save','kd-link-source-step'),liveStep=section('Set Up Live Updates','kd-link-live-step');
 gateway.append(sourceStep,liveStep);
 sourceStep.append(el('h4','Game Save'),el('p','Choose your Rejuvenation save. KappaDex imports it privately and updates your adventure whenever you save.'));
 liveStep.append(el('h4','Set Up Live Updates'),el('p',nativeLive?'Choose the Rejuvenation installation folder to sync live without saving.':'Sync without saving by selecting your existing KappaLink telemetry folder.'));
 sourceStep.append(banner,status);
 const importStep=section('Adventure pairing','kd-link-import-step');const importHint=el('p','',{id:'kd-link-import-hint'});importStep.append(importHint);
 const syncStep=section('Synchronization','kd-link-sync-step');const syncHint=el('p','',{id:'kd-link-sync-hint'});
 const advanced=el('details',null,{class:'kd-link-advanced'});advanced.append(el('summary','Connection options, artwork & diagnostics'),syncStep);body.append(advanced);
 const captureStep=advanced;
 const summary=el('div',null,{id:'kd-link-receipt'});guide.append(summary);const debugRow=el('div',null,{class:'actions kd-link-actions'});advanced.append(debugRow);mountDebugExportButton(debugRow,'kd-link-debug-export');

 const inspect=el('details',null,{class:'kd-link-advanced'});inspect.append(el('summary','Inspect save contents and history'));body.append(inspect);
 let transition,motionGeneration=0,motionUrl=null,motionVideo=null,receiptGeneration=0;
 function stopPrivateMotion(){
  motionGeneration++;
  if(motionVideo){try{motionVideo.pause();motionVideo.removeAttribute('src');motionVideo.load()}catch{}motionVideo=null;}
  if(motionUrl){URL.revokeObjectURL(motionUrl);motionUrl=null;}
 }
 function resetSummary(){
  receiptGeneration++;stopPrivateMotion();
  summary.replaceChildren();
  try{transition?.cancel()}catch{}
  transition=null;
 }
 function showSavedChanges(plan){
  resetSummary();
  if(!plan.changes)return;
  const receipt=receiptGeneration,rows=plan.next.adventureEvents.slice(-plan.changes);
  summary.append(el('strong','Private save '+plan.binding.saveCount+' · '+rows.length+' updated'));
  const roster=new Map([...plan.next.party,...plan.next.pc].map(p=>[p.instanceId,p]));
  for(const e of rows.slice(0,6)){
   const p=roster.get(e.pokemonId);
   const row=el('div',null);
   if(p?.image?.startsWith('data:image/png;base64,')){
    const icon=el('img',null,{width:32,height:32,alt:'',src:p.image});
    icon.onerror=()=>icon.remove();
    row.append(icon);
   }
   const delta=(a,b)=>a&&b&&a!==b?a+' → '+b:b;
   row.append(el('span',[e.shiny?'★':'',delta(e.previousName,e.name),e.level?'Lv. '+delta(e.previousLevel,e.level):'',delta(e.previousPlacement,e.observedPlacement)].filter(Boolean).join(' · ')));
   if(e.kind==='link-observed'&&!e.previousName)row.append(el('small',e.assumedCaught?'Caught (assumed from save)':'Newly observed individual · acquisition method and gameplay time unknown'));
   if(e.evolutionCandidate)row.append(el('small','Catalog-consistent evolution candidate · not a confirmed gameplay event'));
   summary.append(row);
  }
  if(rows.length>6)summary.append(el('small','See Adventure history for all '+rows.length+' updates.'));
  // One muted private clip per committed receipt. No public event or acquisition.
  const transfers=rows.slice(0,6).map(e=>({e,kind:observedMotionKind(e)})).filter(x=>x.kind);
  const permitted=()=>preview.checked&&auto.checked&&panel.open&&!document.hidden&&panel.getClientRects?.().length&&globalThis.matchMedia?.('(prefers-reduced-motion: no-preference)').matches;
  if(readPrivateMotion&&transfers.length){
   const mediaBox=el('div',null,{class:'kd-link-motion-preview'}),feedback=el('p','Private motion preview · observed save changes only.',{role:'status'});
   const player=el('div',null);mediaBox.append(feedback,player);
   for(const {e,kind} of transfers){
    const action=el('button',(kind==='level-up'?'Preview level increase · ':kind==='deposited'?'Preview PC deposit · ':'Preview PC withdrawal · ')+e.name,{type:'button'});
    const loadPreview=async automatic=>{
     stopPrivateMotion();player.replaceChildren();const generation=motionGeneration;
     feedback.textContent='Checking local motion clip…';
     try{
      const blob=await readPrivateMotion(kind);
      if(generation!==motionGeneration)return;
      if(!blob){feedback.textContent='No local clip installed. The observation remains available above.';return;}
      const video=el('video',null,{controls:'',playsinline:'',preload:'metadata','aria-label':'Private observation animation for '+e.name});
      video.muted=true;motionUrl=URL.createObjectURL(blob);motionVideo=video;video.src=motionUrl;
      video.onerror=()=>{if(generation===motionGeneration){stopPrivateMotion();player.replaceChildren();feedback.textContent='Local motion clip unavailable; the observation is unchanged.';}};
      player.append(video);feedback.textContent='Local clip ready. Press Play to preview privately; nothing is published.';
      if(automatic&&permitted()){
       try{
        await video.play();
        if(generation===motionGeneration)feedback.textContent=e.name+' · '+e.previousPlacement+' → '+e.observedPlacement+(kind==='level-up'?' · Lv. '+e.previousLevel+' → '+e.level:'')+' · Private preview';
       }catch{if(generation===motionGeneration)feedback.textContent='Press Play to preview privately.'}
      }
     }catch{if(generation===motionGeneration)feedback.textContent='Local motion clip unavailable; the observation is unchanged.';}
    };
    action.onclick=()=>loadPreview(false);
    mediaBox.append(action);
    if(e===transfers[0].e&&permitted())void loadPreview(true);
    if(queueReviewedTransfer&&kind!=='level-up'){
     const queue=el('button','Queue observed transfer effect · '+e.name,{type:'button'});
     queue.onclick=()=>{
      if(queue.disabled||receipt!==receiptGeneration||busy||!canWrite()||!reviewedTransferEffect(getDraft(),e)){feedback.textContent='Transfer no longer current, or draft not ready. Nothing queued.';return}
      if(!confirm('Queue a presentation of this observed transfer? Its name and available artwork may appear when you explicitly publish graphics. Save observations do not establish exact gameplay time. This does not publish anything.'))return;
      try{if(queueReviewedTransfer(e)===true){queue.disabled=true;feedback.textContent='Transfer effect queued. Use Publish graphics separately; synchronization pauses if another save arrives before the queue is resolved.'}else feedback.textContent='Transfer effect not queued. Check the draft and effect settings.'}catch{feedback.textContent='Transfer effect unavailable. Check the draft and effect queue before retrying.'}
     };mediaBox.append(queue);
    }
   }
   const stop=el('button','Stop private motion',{type:'button'});stop.onclick=()=>{stopPrivateMotion();player.replaceChildren();feedback.textContent='Private preview stopped. Nothing published.';};mediaBox.append(stop);summary.append(mediaBox);
  }
  if(globalThis.matchMedia?.('(prefers-reduced-motion: no-preference)').matches)
   transition=summary.animate?.([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:240,easing:'ease-out'});
 }
 panel.addEventListener('toggle',()=>{if(!panel.open)resetSummary()});
 window.addEventListener('pagehide',resetSummary);
 const setStatus=t=>{status.textContent=t;refreshGuide()};const key=crypto.getRandomValues(new Uint8Array(32));let onboarding=false,oneTimeConnect=false,oneTimeSelectionEpoch=null,watchRetry=false,evolutionCatalogVersion=null,nativeActive=false,nativeSelecting=false,nativeTicket=null,nativeApplied=false,polling=false,current=null,catalog={},catalogSizes={},changes=null,handle=null,timer=null,lastSignature='',history=[],logs=[],busy=false,epoch=0,watchEpoch=0,cropEpoch=0,worker=null,workerCancel=null,spoilers=false,cropReady=false,binding=null,choices=new Map();
 const pendingRuntimeJournal=new Map();
 const stopLive=mountLive(guide,()=>({saved:current,binding,draft:getDraft(),catalog,key}),traceNote,nativeLive,(frame,capture)=>{
  if(frame?.captures?.length&&binding&&!frame.limited)for(const c of frame.captures){
   if(c.memberId&&pendingRuntimeJournal.size<64)pendingRuntimeJournal.set(c.memberId,c);
  }
  if(frame&&binding&&!frame.limited&&pendingRuntimeJournal.size){
   try{
    const before=getDraft(),delivery=!!document.getElementById('kd-live-mode')?.checked;
    const result=recordRuntimeAcquisitions(before,[...pendingRuntimeJournal.values()],{delivery});
    if(result.next!==before){
     if(!canWrite()||onBootstrap(result.next,{expectedContext:getReviewContext?.()})!=='committed')throw Error('Private capture journal was not confirmed');
     // Same binding object: do not invalidate its live-ID reservation.
     binding.expected=rejuvRosterFingerprint(getDraft());void saveCheckpoint();
    }
    pendingRuntimeJournal.clear();frame={...frame,captures:result.eligible};
   }catch{
    traceNote('link.runtime-journal',{result:'blocked'});
    frame={...frame,captures:[]};
   }
  }
  return onRuntimeParty(frame,capture);
 },liveStep);
 const row=(parent=advanced)=>{const x=el('div',null,{class:'actions kd-link-actions'});parent.append(x);return x};
 const btn=(parent,text,id,fn)=>{const x=el('button',text,{type:'button',id});x.onclick=fn;parent.append(x);return x};
 const input=(parent,label,id,attrs={})=>{const l=el('label',label),x=el('input',null,{id,...attrs});l.append(x);parent.append(l);return x};
 const select=(parent,label,id,opts)=>{const l=el('label',label),x=el('select',null,{id});for(const [value,text] of opts)x.append(el('option',text,{value}));l.append(x);parent.append(l);return x};

 const action=row(sourceStep);
 async function watchBrowser(connect){
  if(busy||polling||nativeSelecting)return;
  const generation=watchEpoch,privateEpoch=epoch;
  if(typeof showOpenFilePicker!=='function'){oneTimeConnect=connect;oneTimeSelectionEpoch=generation;saveInput.click();return}
  let picked;
  busy=true;watch.disabled=true;
  try{[picked]=await showOpenFilePicker({multiple:false,types:[{description:'Game save',accept:{'application/octet-stream':['.rxdata','.dat','.bin']}}]})}
  catch(e){if(generation===watchEpoch&&privateEpoch===epoch&&e.name!=='AbortError')setStatus('Attention required: '+e.message)}
  finally{busy=false;watch.disabled=false;refreshGuide()}
  if(!picked||generation!==watchEpoch||privateEpoch!==epoch)return;
  // The browser picker is not a commit. Stop/clear/replacement invalidates
  // its result even when the underlying OS dialog cannot be cancelled.
  stopWatch();current=null;changes=null;history=[];lastSignature='';handle=picked;onboarding=connect;stop.disabled=false;
  const selectedEpoch=watchEpoch;
  setStatus(connect?'Importing adventure…':'Reading a private observation…');
  await poll();if(handle===picked&&watchEpoch===selectedEpoch&&!timer)timer=setInterval(poll,watchIntervalMs);
 }

 const watch=btn(action,'Connect Game Save','kd-link-watch',()=>watchBrowser(true));
 btn(advanced,'Inspect and watch a save','kd-link-watch-review',()=>watchBrowser(false));
 const nativeWatch=nativeLink?btn(action,'Connect Game Save','kd-link-native-watch',()=>void selectNative()):null;
 if(nativeWatch){nativeWatch.className='primary';advanced.append(watch);watch.textContent='Use browser file picker';}else watch.className='primary';
 async function checkNow(){if(busy||polling)return;if(nativeActive)return pollNative();if(handle)return poll();}
 const check=btn(advanced,'Check now','kd-link-check-now',()=>void checkNow());check.hidden=true;
 const stop=btn(advanced,'Disconnect save watcher','kd-link-stop',()=>{try{localStorage.setItem(savePreference,'no')}catch{}stopWatch();auto.checked=false;setStatus('Watching stopped. Existing observation remains private.')});stop.disabled=true;
 const singleRead=el('details',null,{class:'kd-link-optional'});singleRead.append(el('summary','Open save once'));advanced.append(singleRead);const saveInput=input(singleRead,'Select a save file','kd-link-save',{type:'file',accept:'.rxdata,.dat,.bin'});
 const clear=btn(advanced,'Clear private Link data','kd-link-clear',()=>{epoch++;stopWatch();workerCancel?.();key.set(crypto.getRandomValues(new Uint8Array(32)));resetBinding();let cleared=true;try{localStorage.removeItem(checkpointKey);forgetSaveGrant()}catch{cleared=false}current=null;catalog={};catalogSizes={};changes=null;history=[];logs=[];spoilers=false;spoiler.checked=false;cropReady=false;canvas.width=0;canvas.height=0;asset.value='';saveInput.value='';dataInput.value='';logInput.value='';downloadCrop.disabled=true;render();setStatus(cleared?'Private session data and saved pairing cleared. Accepted adventure observations remain in the project.':'Private session cleared; local saved pairing could not be removed.')});
 const info=el('div',null,{id:'kd-link-info'});importStep.append(info);
 const filters=row(inspect),q=input(filters,'Find observed Pokémon','kd-link-query',{type:'search',maxlength:'128'}),loc=select(filters,'Location','kd-link-location',[['all','All'],['party','Party'],['pc','PC']]),sort=select(filters,'Sort','kd-link-sort',[['placement','Placement'],['iv','IV total'],['level','Level'],['name','Name']]);
 const roster=el('div',null,{id:'kd-link-roster',class:'kd-link-results'});inspect.append(roster);const changesBox=el('details',null,{id:'kd-link-changes'});inspect.append(changesBox);
 const stats=el('details',null,{id:'kd-link-stats'});inspect.append(stats);
 const imports=el('details');imports.append(el('summary','Import local game intelligence (optional)'));advanced.append(imports);imports.append(el('p','Choose exact game Data files. Only observed Pokémon are shown by default. Imported catalogs are held in memory; game definitions are never bundled or uploaded. Match the save’s exact game build.'));
 const dataInput=input(imports,'Game Data files','kd-link-catalog',{type:'file',multiple:'',accept:'.dat,.rxdata'});const dataFolder=input(imports,'Or select local game Data directory','kd-link-data-folder',{type:'file',webkitdirectory:'',multiple:''});const catalogInfo=el('p','No game catalog loaded.');imports.append(catalogInfo);
 const evolutionCatalog=input(imports,'This mons.dat is from the exact currently observed game build; assess direct evolution candidates privately','kd-link-evolution-catalog',{type:'checkbox'});evolutionCatalog.disabled=true;
 evolutionCatalog.onchange=()=>{disarmEvolutionMotion();evolutionCatalogVersion=null;if(evolutionCatalog.checked&&current&&catalog.species?.length&&!busy&&confirm('Confirm the selected mons.dat is from Rejuvenation '+current.version+'? A catalog match is an evolution candidate, not proof of the gameplay action. Nothing publishes.'))evolutionCatalogVersion=current.version;else evolutionCatalog.checked=false;};
 function disarmEvolutionCatalog(){evolutionCatalogVersion=null;evolutionCatalog.checked=false;disarmEvolutionMotion();}

 const spoiler=input(imports,'Reveal reference details (may spoil unseen species, evolutions, encounters and quests)','kd-link-spoilers',{type:'checkbox'});spoiler.onchange=()=>{spoilers=spoiler.checked;render()};
 const refQuery=input(imports,'Reference search','kd-link-ref-query',{type:'search',maxlength:'128'}),refKind=select(imports,'Reference','kd-link-ref-kind',[['species','Pokédex'],['moves','Moves'],['abilities','Abilities'],['items','Items'],['types','Types'],['natures','Natures'],['encounters','Encounters'],['fields','Battlefields'],['regions','Regional dexes'],['maps','Maps']]);const references=el('div',null,{class:'kd-link-results'});imports.append(references);
 const logDetails=el('details');advanced.append(logDetails);logDetails.append(el('summary','Battle logs and observed save history'));const logInput=input(logDetails,'Local battle logs','kd-link-logs',{type:'file',accept:'.txt',multiple:''});const logResults=el('div',null,{class:'kd-link-results'});logDetails.append(logResults);
 const crop=el('details');advanced.append(crop);crop.append(el('summary','Extract local sprite or badge frame'));crop.append(el('p','Use an authorized PNG from your game installation. Confirm exact sheet layout and source form index. No fallback to another form. Cropped art stays private; export for your own authorized artwork workflow.'));
 const asset=input(crop,'PNG sheet','kd-link-asset',{type:'file',accept:'.png,image/png'}),assetKind=select(crop,'Sheet layout','kd-link-asset-kind',[['battler','384 × 384 battler'],['icon-pair','256 × 64n icon (two frames)'],['icon','256 × 64n icon (one frame)'],['badge','432 × 96+ badge sheet']]),form=input(crop,'Verified source row / badge index (zero-based)','kd-link-form',{type:'number',min:'0',max:'255',value:'0'}),shiny=input(crop,'Shiny columns','kd-link-shiny',{type:'checkbox'}),verify=input(crop,'I verified the sheet and form mapping','kd-link-verify',{type:'checkbox'});const canvas=el('canvas',null,{id:'kd-link-canvas',width:'0',height:'0','aria-label':'Private cropped sprite preview'});crop.append(canvas);
 const cropStatus=el('p','No private crop.',{role:'status'});crop.append(cropStatus);const clearCrop=()=>{cropEpoch++;cropReady=false;canvas.width=0;canvas.height=0;downloadCrop.disabled=true;cropStatus.textContent='Generate a new crop.'};
 const cropButton=btn(crop,'Preview crop','kd-link-crop',async()=>{clearCrop();const generation=epoch,cropGeneration=cropEpoch;let bitmap;try{const selected=asset.files[0],bytes=await fileBytes(selected,8*1024*1024),b=new Uint8Array(bytes),d=new DataView(bytes);if(b.length<33||[137,80,78,71,13,10,26,10].some((x,i)=>b[i]!==x)||d.getUint32(12)!==0x49484452)throw Error('PNG signature required');const width=d.getUint32(16),height=d.getUint32(20);if(width*height>16_777_216)throw Error('Image pixel budget exceeded');const r=rejuvSpriteRect({kind:assetKind.value,width,height,shiny:shiny.checked,formIndex:Number(form.value),verifiedLayout:verify.checked});bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}));if(generation!==epoch||cropGeneration!==cropEpoch)return;if(bitmap.width!==width||bitmap.height!==height)throw Error('Image dimensions changed');canvas.width=r.width;canvas.height=r.height;canvas.getContext('2d').drawImage(bitmap,r.x,r.y,r.width,r.height,0,0,r.width,r.height);cropReady=true;downloadCrop.disabled=false;cropStatus.textContent=`Private crop: ${r.width} × ${r.height}px`}catch(e){cropStatus.textContent=e.message}finally{bitmap?.close()}});
 const downloadCrop=btn(crop,'Export cropped PNG','kd-link-download-crop',()=>{if(cropReady)canvas.toBlob(b=>{if(b)download('kappadex-private-crop.png',b)},'image/png')});downloadCrop.disabled=true;for(const x of [asset,assetKind,form,shiny,verify])x.addEventListener('change',clearCrop);
 const reconcileBox=el('details',null,{id:'kd-link-pairing'});reconcileBox.append(el('summary','Review changes or match an existing adventure'));importStep.append(reconcileBox);
 reconcileBox.append(el('p','Pair each observed individual with its existing KappaDex record, or explicitly select New observation. Pairing stays in this editor session unless you explicitly remember it locally. Missing Pokémon, duplicate IDs, pending captures and conflicting manual changes block synchronization. A save is not evidence of a capture, death or exact event time.'));
 const pairRows=el('div',null,{class:'kd-link-results',id:'kd-link-pair-rows'});reconcileBox.append(pairRows);const pairOptions=el('datalist',null,{id:'kd-link-pair-options'});reconcileBox.append(pairOptions);
 const linkStatus=el('p','Not linked.',{id:'kd-link-binding-status',role:'status'});reconcileBox.append(linkStatus);
 const newReviewStatus=el('p','No new observation review available.',{id:'kd-link-new-review-status',role:'status'});importStep.append(newReviewStatus);
 const stageNew=btn(importStep,'Review newly observed Pokémon','kd-link-stage-new',()=>{try{
  if(busy||!current||!canWrite()||(nativeActive&&(nativeApplied||!nativeTicket)))throw Error('Draft or source not ready.');
  const draft=getDraft(),proposal=reviewNewObservations(draft,current,binding,choices);
  if(proposal.status!=='ready-for-review')throw Error(proposal.reason);
  const staged=new Map(proposal.rows.map(p=>[p.identity,'@new']));
  // Reuse the authoritative converter as a dry run. No state, receipt or effect is saved here.
  reconcileObservedRoster(draft,current,catalog,staged,binding);
  for(const [identity,choice] of staged)choices.set(identity,choice);
  renderPairing();setStatus(proposal.rows.length+' new observations prepared. Inspect the proposed pairings, then Review and apply linked roster. No records saved or published.');
 }catch(e){setStatus(e.message)}});stageNew.disabled=true;
 function refreshNewReview(){
  if(!current||!binding){stageNew.disabled=true;newReviewStatus.textContent='A current accepted pairing is required.';return;}
  let p;try{p=reviewNewObservations(getDraft(),current,binding,choices)}catch{stageNew.disabled=true;newReviewStatus.textContent='Draft unavailable; review pairing manually.';return;}
  stageNew.disabled=p.status!=='ready-for-review'||(nativeActive&&(nativeApplied||!nativeTicket));
  newReviewStatus.textContent=p.status==='ready-for-review'?p.rows.length+' newly observed individual(s). Acquisition method and time unknown; prepare private review only.':p.reason;
 }

 const previewPolicy=input(advanced,'Fill missing base sprites online (private previews)','kd-link-base-previews',{type:'checkbox'});
 advanced.append(el('p','Local catalog artwork loads automatically. Optional online previews request public species numbers and palettes only. Unknown forms keep a placeholder. No preview is published.'));
 try{previewPolicy.checked=localStorage.getItem('kd-private-base-preview-v1')==='yes'}catch{}
 previewPolicy.onchange=()=>{try{localStorage.setItem('kd-private-base-preview-v1',previewPolicy.checked?'yes':'no')}catch{}onBasePreviews?.(previewPolicy.checked)};
 const reconcile=btn(reconcileBox,'Review & apply changes','kd-link-reconcile',async()=>{try{if(busy||!current||!canWrite())throw Error('Draft not ready.');const expectedContext=getReviewContext?.();const plan=reconcileObservedRoster(getDraft(),current,catalog,choices,binding);if(!confirm('Apply this reviewed save observation to the draft? '+plan.changes+' individual observations will be recorded, without publishing graphics or effects. All current records must be accounted for.'))return;const source=current,watch=watchEpoch,sourceEpoch=epoch;traceNote('link.plan',{result:'reviewed',automatic:auto.checked,changedCount:plan.changes,held:plan.binding.held?.size});
  const accepted=await saveReviewed(plan.next,plan.binding,plan.changes,expectedContext,'Linked roster saved locally. Nothing published.');if(accepted&&source===current&&watch===watchEpoch&&sourceEpoch===epoch&&binding===plan.binding){try{showSavedChanges(plan)}catch{resetSummary()}}}catch(e){setStatus(e.message)}});
 const auto=input(syncStep,'Sync when I save','kd-link-auto',{type:'checkbox'});auto.disabled=true;
 function setAuto(yes){auto.checked=yes===true&&!!binding&&!!(handle||nativeActive);traceNote('link.preference',{automatic:auto.checked,result:'changed'});disarmEvolutionMotion();if(auto.checked&&readPrivateMotion)preview.disabled=false;else disarmPreview();refreshGuide();}
 auto.onchange=()=>{setAuto(auto.checked);try{localStorage.setItem('kd-link-save-resume-v1',auto.checked?'yes':'no')}catch{}if(remember.checked&&auto.checked)void saveCheckpoint();try{if(auto.checked&&current&&binding&&current.saveCount===binding.saveCount+1&&reviewNewObservations(getDraft(),current,binding,choices).status==='ready-for-review'){watchRetry=true;void(nativeActive?pollNative():poll());}}catch{/* Existing review remains untouched. */}};

 const syncOptions=el('details',null,{class:'kd-link-optional'});syncOptions.append(el('summary','Local pairing & update settings'),syncHint);advanced.append(syncOptions);
 const preview=input(syncOptions,'Preview observed level-ups and PC transfers here (muted, private)','kd-link-preview-auto',{type:'checkbox'});
 preview.disabled=true;
 const disarmPreview=()=>{preview.checked=false;preview.disabled=true;stopPrivateMotion()};
 auto.addEventListener('change',()=>{if(auto.checked&&readPrivateMotion)preview.disabled=false;else disarmPreview()});
 preview.onchange=()=>{if(!preview.checked)stopPrivateMotion()};
 globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change',e=>{if(e.matches)stopPrivateMotion()});
 document.addEventListener?.('visibilitychange',()=>{if(document.hidden)stopPrivateMotion()});

 btn(reconcileBox,'Clear session pairing (keeps adventure)','kd-link-unbind',()=>{resetBinding();render();setStatus('Pairing cleared. Adventure unchanged; use the individual inspector to archive explicitly absent records, then review pairing again.');});
 const remember=input(syncOptions,'Remember this adventure pairing on this device (optional)','kd-link-remember',{type:'checkbox'});remember.checked=false;
 panel.addEventListener('kd-link-draft-loaded',async()=>{
  stopLive.restore();
  if(binding||busy)return;
  const generation=epoch,watch=watchEpoch;busy=true;
  try{
   const raw=localStorage.getItem(checkpointKey);if(!raw)return;
   const restored=await restoreRejuvCheckpoint(getDraft(),raw);
   if(epoch!==generation||watch!==watchEpoch||binding||rejuvRosterFingerprint(getDraft())!==restored.binding.expected)return;
   key.set(restored.key);binding=restored.binding;remember.checked=true;
   rememberStatus.textContent='Remembered pairing restored on this device.';
   render();setStatus('Remembered pairing restored.');
   if(localStorage.getItem(savePreference)==='no')return;
   if(nativeLink?.resume){
    const resume=await nativeLink.resume(binding.source);
    if(epoch!==generation||watch!==watchEpoch||!binding)return;
    if(resume?.status!=='selected'){setStatus('Attention required: saved file unavailable. Choose Connect Game Save to reselect it.');return}
    nativeActive=true;
   }else{
    const grant=await browserSaveHandle('get').catch(()=>null);
    if(epoch!==generation||watch!==watchEpoch||!binding)return;
    if(!grant||await grant.queryPermission({mode:'read'})!=='granted'){setStatus('Attention required: this browser needs you to select the save again.');return}
    if(epoch!==generation||watch!==watchEpoch)return;
    handle=grant;
   }
   setAuto(true);
  }catch{/* Another adventure or edited roster must not inherit this pairing. */}
  finally{
   busy=false;
   if(generation===epoch&&watch===watchEpoch&&(nativeActive||handle)&&!timer){
    const run=nativeActive?pollNative:poll;
    void run();timer=setInterval(()=>void run(),watchIntervalMs);
   }
  }
 });
 const rememberStatus=el('p','Pairing is remembered locally when you connect a save.',{role:'status'});syncOptions.append(rememberStatus);
 async function saveCheckpoint(){
  if(!remember.checked||!binding)return false;
  const snapshot=binding,generation=epoch,watch=watchEpoch;
  try{
   const c=await createRejuvCheckpoint(getDraft(),snapshot,key);
   if(epoch!==generation||watch!==watchEpoch||binding!==snapshot||!remember.checked||rejuvRosterFingerprint(getDraft())!==snapshot.expected)return false;
   localStorage.setItem(checkpointKey,JSON.stringify(c));
   rememberStatus.textContent='Pairing saved privately on this device.';
   return true;
  }catch(e){rememberStatus.textContent='Pairing checkpoint not saved: '+e.message;return false;}
 }
 async function rememberConnectedSave(){
  remember.checked=true;
  if(!await saveCheckpoint())throw Error('Adventure saved, but local pairing could not be remembered.');
  if(nativeActive&&((await nativeLink.remember(binding.source))?.status!=='remembered'))throw Error('Adventure saved, but Studio could not remember the selected file.');
  if(handle)await browserSaveHandle('set',handle);
  if(nativeActive||handle)localStorage.setItem(savePreference,'yes');
 }
 function forgetSaveGrant(){void browserSaveHandle('clear').catch(()=>{});void nativeLink?.forget?.().catch(()=>{});}
 remember.onchange=()=>{if(remember.checked){if(!binding||!confirm('Store the private matching key and opaque identity mapping on this device? When native save sync is enabled, KappaDex will also remember your selected file and reconnect read-only. It is not part of published graphics or exported observations. Clear private data to remove it.')){remember.checked=false;return;}
  // Remember is explicit one-time consent. Preserve a deliberate earlier
  // opt-out from automatic writes; otherwise enable this verified watcher.
  try{if(nativeActive&&localStorage.getItem('kd-link-save-resume-v1')!=='no'){setAuto(true);localStorage.setItem('kd-link-save-resume-v1','yes')}}catch{}
  void (nativeActive||handle?rememberConnectedSave().catch(e=>setStatus(e.message)):saveCheckpoint())}else{try{localStorage.removeItem(checkpointKey);forgetSaveGrant();rememberStatus.textContent='Saved pairing removed; this session remains linked.'}catch{rememberStatus.textContent='Could not remove saved pairing.'}}};
 btn(syncOptions,'Restore remembered pairing','kd-link-restore-pairing',async()=>{if(busy)return;const generation=epoch;busy=true;try{const raw=localStorage.getItem(checkpointKey);if(!raw)throw Error('No saved private pairing on this device.');const result=await restoreRejuvCheckpoint(getDraft(),raw);if(epoch!==generation||rejuvRosterFingerprint(getDraft())!==result.binding.expected)throw Error('Draft changed during restore.');if(!confirm('Restore this exact roster pairing? Select the same game save lineage again. Automatic synchronization remains off.'))return;stopWatch();auto.checked=false;current=null;changes=null;history=[];lastSignature='';choices.clear();key.set(result.key);binding=result.binding;remember.checked=true;rememberStatus.textContent='Private pairing restored. Select the same save lineage.';render();setStatus('Pairing restored; no draft or published changes.');}catch(e){setStatus(e.message)}finally{busy=false}});
 btn(advanced,'Forget saved pairing','kd-link-forget-pairing',()=>{try{localStorage.removeItem(checkpointKey);forgetSaveGrant();remember.checked=false;rememberStatus.textContent='Saved pairing removed. Session unchanged.'}catch(e){setStatus('Could not remove saved pairing: '+e.message)}});
 const bulk=el('details',null,{id:'kd-link-bulk'});bulk.append(el('summary','Fill linked roster with private game icons'),el('p','Select the local Graphics/Icons/Pokemon folder and load the matching mons.dat catalog. Exact numeric dex and form mappings only; no generic fallback. This assigns private artwork to draft records, not the public application bundle. Explicit publication later may display it on your stream.'));advanced.append(bulk);
 const folder=input(bulk,'Local Pokémon icon folder','kd-link-icon-folder',{type:'file',webkitdirectory:'',multiple:''});const rights=input(bulk,'I verified this folder, game build and my permitted use of these assets','kd-link-icon-verified',{type:'checkbox'});
 const evolutionMotion=input(bulk,'Automatically preview catalog-consistent evolution observations privately in this watch session','kd-link-evolution-motion',{type:'checkbox'});
 const evolutionBroadcast=input(bulk,'Also publish new evolution observations automatically when the current draft is fully published and no other edits are pending (session only)','kd-link-evolution-broadcast',{type:'checkbox'});
 function disarmEvolutionMotion(){evolutionMotion.checked=false;evolutionBroadcast.checked=false;}
 const motionReady=()=>rights.checked&&evolutionCatalogVersion===current?.version&&!!binding&&!!(handle||nativeActive)&&auto.checked&&folder.files.length>0&&folder.files.length<=10000;
 evolutionMotion.onchange=()=>{evolutionBroadcast.checked=false;if(evolutionMotion.checked&&!motionReady())evolutionMotion.checked=false;};
 evolutionBroadcast.onchange=()=>{if(evolutionBroadcast.checked&&(!evolutionMotion.checked||!motionReady()||!publishAutoEvolution||!confirm('Authorize automatic graphics publication of a new catalog-consistent evolution observation for this watch session only? This includes the updated party and both verified icons. Only a clean published baseline is eligible. No stream or recording starts. Stop watching or uncheck to revoke.')))evolutionBroadcast.checked=false;};
 rights.onchange=()=>{if(!rights.checked)disarmEvolutionMotion()};folder.onchange=()=>{rights.checked=false;disarmEvolutionMotion()};
 async function readEvolutionIcon(r,files){let bitmap;try{const bytes=await fileBytes(files.get(r.path),8*1024*1024),b=new Uint8Array(bytes),v=new DataView(bytes);if(b.length<33||[137,80,78,71,13,10,26,10].some((x,i)=>b[i]!==x)||v.getUint32(12)!==0x49484452)throw Error('PNG required');const w=v.getUint32(16),h=v.getUint32(20);if(w*h>16_777_216)throw Error('Pixel budget');const rect=rejuvSpriteRect({kind:'icon-pair',width:w,height:h,formIndex:r.formIndex,shiny:r.shiny,verifiedLayout:true});bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}));if(bitmap.width!==w||bitmap.height!==h)throw Error('Dimension mismatch');const c=document.createElement('canvas');c.width=rect.width;c.height=rect.height;c.getContext('2d').drawImage(bitmap,rect.x,rect.y,rect.width,rect.height,0,0,rect.width,rect.height);return c.toDataURL('image/png')}finally{bitmap?.close()}}

 const bulkApply=btn(bulk,'Assign matched missing icons','kd-link-icon-apply',async()=>{if(busy)return;const generation=epoch;let expected,originalBinding=binding;busy=true;try{if(!binding||!current||!rights.checked||!canWrite())throw Error('Link this observation and confirm local asset rights first.');expected=rejuvRosterFingerprint(getDraft());if(binding.expected!==expected||binding.saveCount!==current.saveCount||binding.source!==current.trainerIdentity)throw Error('Synchronize the current observation before assigning art.');if(folder.files.length>10000)throw Error('Too many selected files.');const files=new Map([...folder.files].map(f=>[f.webkitRelativePath||f.name,f]));const plan=planRejuvIcons(current,catalog,binding.links,[...files.keys()]);const existing=new Map([...getDraft().party,...getDraft().pc].map(p=>[p.instanceId,p]));const rows=plan.rows.filter(r=>!existing.get(r.instanceId)?.image);if(rows.length>506)throw Error('Artwork assignment budget exceeded.');const assets=[];let failed=0,total=0;for(const r of rows){if(generation!==epoch||originalBinding!==binding)throw Error('Private artwork assignment cancelled.');let bitmap;try{const bytes=await fileBytes(files.get(r.path),8*1024*1024),b=new Uint8Array(bytes),v=new DataView(bytes);if(b.length<33||[137,80,78,71,13,10,26,10].some((x,i)=>b[i]!==x)||v.getUint32(12)!==0x49484452)throw Error('PNG required');const w=v.getUint32(16),h=v.getUint32(20);if(w*h>16_777_216)throw Error('Pixel budget');const rect=rejuvSpriteRect({kind:'icon-pair',width:w,height:h,formIndex:r.formIndex,shiny:r.shiny,verifiedLayout:true});bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}));if(bitmap.width!==w||bitmap.height!==h)throw Error('Dimension mismatch');const c=document.createElement('canvas');c.width=rect.width;c.height=rect.height;c.getContext('2d').drawImage(bitmap,rect.x,rect.y,rect.width,rect.height,0,0,rect.width,rect.height);const image=c.toDataURL('image/png');total+=image.length;if(total>4000000)throw Error('Artwork budget exceeded');assets.push({instanceId:r.instanceId,image});}catch(e){if(e.message==='Artwork budget exceeded')throw e;failed++;}finally{bitmap?.close();}}if(epoch!==generation||binding!==originalBinding||!canWrite())throw Error('Draft changed; no artwork applied.');if(!assets.length)throw Error('No verified missing artwork matches.');if(!confirm('Assign '+assets.length+' verified private icons to the draft? '+(failed+plan.unresolved.length)+' unresolved or failed matches will remain unchanged.'))return;const next=applyRejuvIcons(getDraft(),assets,expected);onBootstrap(next);binding={...binding,expected:rejuvRosterFingerprint(next)};void saveCheckpoint();setStatus('Saved '+assets.length+' private icons; '+(failed+plan.unresolved.length)+' unresolved or failed. Nothing published.');render();}catch(e){if(generation===epoch)setStatus(e.message)}finally{busy=false;folder.value='';disarmEvolutionMotion();}});
 function resetBinding(){pendingRuntimeJournal.clear();stopLive();disarmPreview();resetSummary();disarmEvolutionCatalog();binding=null;choices.clear();auto.checked=false;remember.checked=false;rights.checked=false;folder.value='';}
 async function saveReviewed(next,paired,count,expectedContext,message,options={}){return traceStep('link.commit',{call:()=>commitReviewed(next,paired,count,expectedContext,message,options),classify:value=>({result:value===false?'blocked':value?'ok':'ignored',changedCount:Number.isSafeInteger(count)?count:undefined})});}
 async function commitReviewed(next,paired,count,expectedContext,message,{reconnect=false}={}){
  if(!canWrite())throw Error('Draft not ready.');
  const accepted=reconnect?next:attachLinkEvidence(next,current,catalog,paired,{changes:count}),ticket=nativeTicket,generation=watchEpoch,savedEpoch=epoch;
  const save=()=>{const outcome=onBootstrap(accepted,{expectedContext});if(outcome!=='committed')throw Error('Private save was not confirmed.');binding=paired;choices.clear();void saveCheckpoint();return outcome};
  if(!nativeActive){save();render();setStatus(message);return accepted}
  if(nativeApplied||!ticket)throw Error('Wait for a fresh native save observation before applying.');
  let stoppedForReceipt=false;busy=true;try{const receipt=await completeNativeReview({ticket,save,acknowledge:token=>nativeLink.acknowledge(token),stop:()=>{if(generation===watchEpoch){stoppedForReceipt=true;stopWatch()}}});if(generation===watchEpoch&&binding===paired){nativeApplied=true;nativeTicket=null;render();setStatus(receipt.acknowledged?message+' Native source acknowledged.':message+' Watch stopped: acknowledgement unavailable. Review the saved draft before reconnecting.');if(receipt.acknowledged){void saveCheckpoint();return accepted;}}else if(stoppedForReceipt&&!receipt.acknowledged&&epoch===savedEpoch&&binding===paired){render();setStatus(message+' Watch stopped: acknowledgement unavailable. Review the saved draft before reconnecting.');}}finally{busy=false}
 }
 async function autoSyncObserved(options){return traceStep('link.review',{call:()=>planAutoSync(options),classify:v=>({result:v===false?'blocked':v?'ok':'ignored',automatic:true})});}
 async function planAutoSync({historical=false}={}){
 if(!auto.checked||!binding||!current)return;
 try{
  if(!canWrite()){watchRetry=true;setStatus('New save detected · waiting for the draft to be ready. Save the draft or resolve a storage or revision conflict.');return false;}
  watchRetry=false;
  const expectedContext=getReviewContext?.();
  if(!expectedContext)throw Error('Private draft context unavailable.');
  const before=structuredClone(getDraft()),source=current,originalBinding=binding,watch=watchEpoch,sourceEpoch=epoch,authVersion=evolutionCatalogVersion;
  const catchPermit=historical?null:beginAutoCatch?.();
  const permit=!historical&&motionReady()&&evolutionMotion.checked&&evolutionBroadcast.checked?beginAutoEvolution?.():null;
  let plan=planWatchedRoster(before,source,catalog,originalBinding,evolutionCatalogVersion,{addClearNew:!choices.size}),presentation=null;
  if(plan.partial){
   if(choices.size)throw Error('Manual review in progress. Finish staged choices first.');
   if(nativeActive&&(nativeApplied||!nativeTicket))throw Error('Native ticket unavailable. Reconnect the save.');
   // Commit only reconciled fields. A receipt for the full observation would
   // consume the very ticket the creator still needs for manual review.
   if(plan.changes&&onBootstrap(plan.next,{expectedContext})!=='committed')throw Error('Private save was not confirmed.');
   binding=plan.binding;
   void saveCheckpoint();
   disarmEvolutionMotion();resetSummary();
   traceNote(plan.drift?'link.collision':'link.new',{result:'review',automatic:true,held:plan.frozen,changedCount:plan.changes,received:plan.added});
   render();
   const update=plan.changes?plan.changes+' private update'+(plan.changes===1?'':'s'):'No safe changes';
   const held=[plan.frozen?plan.frozen+' protected':null,plan.added?plan.added+' unpaired':null].filter(Boolean).join(' · ');
   setStatus('Save '+source.saveCount+' · '+update+(held?' · '+held+' for later review':'')+'. Sync stays on.');
   return true;
  }
  const authorized=()=>watch===watchEpoch&&epoch===sourceEpoch&&current===source&&evolutionCatalogVersion===authVersion&&motionReady()&&evolutionMotion.checked;
  if(!plan.addedAutomatically&&authorized()){
   const files=new Map([...folder.files].map(f=>[f.webkitRelativePath||f.name,f]));
   const result=files.size===folder.files.length?await prepareObservedEvolution(before,plan,source,catalog,[...files.keys()],r=>readEvolutionIcon(r,files),{stillAuthorized:()=>authorized()&&binding===originalBinding,priorBinding:originalBinding}):null;
   if(watch!==watchEpoch||epoch!==sourceEpoch||binding!==originalBinding||current!==source||!auto.checked)return;
   if(result&&authorized()){plan=result.plan;presentation=result.presentation;}
  }
  traceNote('link.plan',{result:'reviewed',automatic:auto.checked,changedCount:plan.changes,held:plan.binding.held?.size});
  if(plan.addedAutomatically)traceNote('link.add-cleared',{result:'reviewed',automatic:true,received:plan.addedAutomatically});
  const accepted=await saveReviewed(plan.next,plan.binding,plan.changes,expectedContext,plan.addedAutomatically?'Added '+plan.addedAutomatically+' newly observed Pokémon to the private draft at save '+source.saveCount+' · no publication.':'Known linked roster saved locally at save '+source.saveCount+' · no publication.');
  if(watch===watchEpoch&&binding===plan.binding&&auto.checked){
   try{showSavedChanges(plan)}catch{resetSummary()}
   if(accepted&&plan.assumedCatchIds?.length&&catchPermit&&publishAutoCatch){
    const same=()=>watch===watchEpoch&&epoch===sourceEpoch&&current===source&&binding===plan.binding&&auto.checked;
    let sent=false;try{sent=await publishAutoCatch(catchPermit,accepted,plan.assumedCatchIds,same)}catch{traceNote('output.error',{result:'failed'})}
    if(same())setStatus(sent?'Added to the roster; Program alert admitted as an inferred capture.':'Added to the private roster. No new overlay alert was sent at save.');
   }
   if(accepted&&presentation&&authorized()){
    const row=el('div',null,{class:'kd-link-evolution-art'});row.append(el('strong','Observed transition (catalog-consistent)'));
    for(const [image,label] of [[presentation.previousImage,presentation.previousName],[presentation.image,presentation.name]]){const item=el('span',null),img=el('img',null,{src:image,alt:'',width:128,height:64});item.append(img,el('small',label));row.append(item)}summary.append(row);
    if(permit&&plan.changes===1&&evolutionBroadcast.checked){const sent=await publishAutoEvolution?.(permit,accepted,presentation,()=>authorized()&&binding===plan.binding&&evolutionBroadcast.checked);if(sent){if(watch===watchEpoch)setStatus('Observed evolution graphics published at save '+source.saveCount+' · session authorization active.');}else{evolutionBroadcast.checked=false;if(watch===watchEpoch)setStatus('Evolution observation saved; automatic publication paused. Inspect draft before publishing.');}}
    else {if(evolutionBroadcast.checked){evolutionBroadcast.checked=false;setStatus('Evolution observation saved; automatic publication paused because the baseline was not clean or other records changed.');}previewEvolution?.(presentation);}
   }else if(evolutionMotion.checked&&plan.changes>0&&plan.next.adventureEvents.slice(-plan.changes).some(e=>e.evolutionCandidate)){evolutionBroadcast.checked=false;setStatus('Evolution observation saved privately; exact paired art unavailable or session authorization changed. Automatic publication paused.');}
  }
 }catch(e){
  const reason=String(e.message||'');
  const code=[[/Different source/i,'source'],[/Version changed/i,'version'],[/Save counter/i,'order'],[/Pending captures/i,'pending'],[/no longer observed/i,'missing'],[/placement|capacity|box layout/i,'placement'],[/identity|pairing/i,'identity'],[/history full/i,'history'],[/storage|save|write|commit/i,'storage'],[/draft|context/i,'draft'],[/ticket/i,'ticket'],[/shiny|name|ball/i,'attributes']].find(([re])=>re.test(reason))?.[1]||'other';
  traceNote('link.block.'+code,{result:'blocked',automatic:true,held:binding?.held?.size});
  disarmPreview();auto.checked=false;disarmEvolutionMotion();setStatus('Auto-sync paused: '+(reason||'Private transaction unavailable.'));return false;
 }
}
 function renderPairing(){refreshNewReview();stopLive.resumeIfPaired();evolutionCatalog.disabled=!current||!catalog.species?.length;remember.disabled=!binding;pairRows.replaceChildren();pairOptions.replaceChildren();linkStatus.textContent=binding?'Linked in this session · save '+binding.saveCount:'Not linked · explicit pairing required';auto.disabled=!binding||(!handle&&!nativeActive);if(auto.disabled){disarmPreview();auto.checked=false;}reconcile.disabled=!current||(nativeActive&&(nativeApplied||!nativeTicket));bulkApply.disabled=!binding||!current;refreshGuide();if(!current||!reconcileBox.open)return;const s=getDraft(),old=[...s.party,...s.pc].filter(p=>p.instanceId),labels=new Map([['New observation (not a capture)','@new']]);for(const m of old){const slot=s.party.findIndex(x=>x.instanceId===m.instanceId),place=slot>=0?'Party '+(slot+1):'PC box '+(s.pcBoxes.placements[m.instanceId]+1);labels.set(place+' · '+(m.nickname||m.name)+' · '+m.instanceId,m.instanceId);}for(const row of s.archivedPokemon||[]){const m=row.pokemon;labels.set('Archived · '+(m.nickname||m.name)+' · '+m.instanceId,m.instanceId)}for(const name of labels.keys())pairOptions.append(el('option',null,{value:name}));const reverse=new Map([...labels].map(([name,id])=>[id,name]));for(const p of rejuvCollisionReview(current).rows){const label=el('label',desc(p)+' · '+(p.egg?'Egg':p.species)+(p.nickname?' · '+p.nickname:''));const linked=binding?.links.get(p.identity);if(p.identity.startsWith('@')){label.append(el('small','Unresolved identity · kept separate; not automatically matched'));}else if(linked){label.append(el('small','Linked to existing individual'));}else{const x=el('input',null,{list:'kd-link-pair-options','aria-label':'Pair '+desc(p),placeholder:'Choose existing individual or New observation',autocomplete:'off'});x.value=reverse.get(choices.get(p.identity))||'';x.oninput=()=>{const chosen=labels.get(x.value);if(chosen)choices.set(p.identity,chosen);else choices.delete(p.identity);refreshNewReview()};label.append(x);}pairRows.append(label);}}
 reconcileBox.addEventListener('toggle',()=>{if(reconcileBox.open)renderPairing()});
 const exportRow=row(advanced);const exportButton=btn(exportRow,'Export private observation','kd-link-export',()=>{if(!current)return;const clean=JSON.parse(JSON.stringify(current));delete clean.trainerIdentity;for(const p of [...clean.party,...clean.storage])delete p.identity;download('kappadex-private-rejuv-observation.json',new Blob([JSON.stringify(clean,null,2)],{type:'application/json'}))});
 async function importRoster(andWatch=false){
 if(busy){setStatus('Save watcher busy; wait for the current read, then retry import.');return}
 if(!current||!canWrite()){setStatus('Draft not ready or recovery required.');return}
 const source=current,generation=epoch,watch=watchEpoch;
 busy=true;apply.disabled=true;
 try{
  const expectedContext=getReviewContext?.();
  setStatus('Preparing '+(source.party.length+source.storage.length)+' Pokémon for private import…');
  await new Promise(resolve=>setTimeout(resolve,30));
  if(source!==current||generation!==epoch||watch!==watchEpoch||!canWrite())throw Error('Import cancelled: source or draft changed.');
  const plan=prepareInitialRoster(getDraft(),source,catalog);
  const requestedWatch=andWatch&&!!(nativeActive||handle);const warning=plan.held?' '+plan.held+' records have unresolved identities. They will remain separate at their observed slots. Known records can sync privately.':'';
  if(!confirm('Import observed party and PC into this EMPTY adventure draft? No capture history is invented. Nothing publishes automatically.'+(requestedWatch?' Keep updating known Pokémon after each game save in this watch session.':'')+warning)){setStatus('Import cancelled; no records changed.');return}
  setStatus('Saving reviewed private roster…');
  const accepted=await saveReviewed(plan.next,plan.paired,0,expectedContext,'Roster imported to local draft · '+plan.held+' unresolved records held separately. Nothing published.');if(accepted&&requestedWatch&&watch===watchEpoch)setAuto(true);
 }catch(e){setStatus('Import failed: '+e.message)}finally{busy=false;apply.disabled=!current||(nativeActive&&(nativeApplied||!nativeTicket));refreshGuide()}
 }
 const apply=btn(importStep,'Import party & PC into this adventure','kd-link-apply',()=>importRoster());
 const applyWatch=btn(importStep,'Import & keep synced after each save','kd-link-apply-watch',()=>importRoster(true));
 advanced.append(el('small','Attribution: adapted from Rejuv Board by JB Brawley (MIT). No game assets distributed.'));const notice=el('a','MIT notice',{href:new URL('./rejuv-link-MIT.txt',import.meta.url).href,target:'_blank',rel:'noopener'});advanced.append(notice);
 apply.setAttribute('class','primary');
 const reconnectSnapshot=btn(importStep,'Reconnect existing imported roster','kd-link-reconnect-snapshot',async()=>{
  if(busy||!current||binding||!canWrite())return;
  const source=current,next=getDraft(),expected=getReviewContext?.();
  try{
   const paired=pairImportedSnapshot(next,source,catalog);
   if(!confirm('Confirm this is the original game save used for this import. Reconnect known identities without replacing any records, history, artwork or slots? Unresolved records are held as-is.'))return;
   if(source!==current||rejuvRosterFingerprint(getDraft())!==paired.expected)throw Error('Source or roster changed; nothing reconnected.');
   await saveReviewed(next,paired,0,expected,'Existing roster reconnected · '+paired.held.size+' unresolved records held separately. Nothing published.',{reconnect:true});
  }catch(e){setStatus('Reconnect failed: '+e.message)}finally{refreshGuide()}
 });
 const newAdventure=onNewAdventure?btn(importStep,'Start a separate adventure','kd-link-new-adventure',onNewAdventure):null;
 if(onCapture)btn(captureStep,'Choose gameplay window','kd-link-capture-window',onCapture);
 function refreshGuide(){
  const watching=!!(nativeActive||handle),linked=!!binding,obs=!!current;
  const stale=linked&&rejuvRosterFingerprint(getDraft())!==binding.expected;
  const needsReview=obs&&linked&&(stale||current.trainerIdentity!==binding.source||current.saveCount!==binding.saveCount);
  const attention=status.textContent.startsWith('Attention required')||status.textContent.startsWith('Auto-sync paused')||stale;
  const state=attention?'Attention required':onboarding?'Importing adventure':watching&&auto.checked&&polling?'Synchronizing':watching&&linked&&auto.checked?'Connected — automatic synchronization enabled':watching||linked?'Connected — automatic synchronization off':'Not connected';
  if(banner.textContent!==state)banner.textContent=state;
  banner.setAttribute('data-state',watching&&linked&&auto.checked&&!stale?'active':attention?'review':'idle');
  importStep.hidden=!obs;syncStep.hidden=!linked;stopLive.setAvailable(linked&&obs);
  status.hidden=!obs&&status.textContent==='Choose a local save to begin.';
  stop.hidden=!watching&&!nativeSelecting;
  const mainSave=nativeWatch||watch;mainSave.textContent=watching&&linked?'Change Game Save':'Connect Game Save';
  const d=getDraft();const occupied=!!(d?.party?.some(p=>p.instanceId||p.name||p.nickname||p.image)||d?.pc?.length||d?.pendingCaptures?.length||d?.adventureEvents?.length||d?.archivedPokemon?.length||d?.linkEvidence||d?.hallOfFame?.length||d?.journal?.length||d?.encounterLog?.length||d?.adventureSessions?.length||d?.adventureMilestones?.length||d?.encounters||d?.shiny||d?.milestones||d?.catchEvent||d?.catchBatch?.length);
  importHint.hidden=linked;importHint.textContent=occupied?'Link the existing roster or start a separate adventure.':'Import your party and PC to get started.';
  apply.hidden=linked||occupied;applyWatch.hidden=apply.hidden||!watching;applyWatch.disabled=busy||apply.disabled;check.hidden=!watching;check.disabled=busy||polling;
  reconnectSnapshot.hidden=!obs||linked||!d?.linkEvidence;
  reconnectSnapshot.disabled=busy||(nativeActive&&(nativeApplied||!nativeTicket));
  if(newAdventure)newAdventure.hidden=!obs||linked||!occupied;
  stageNew.hidden=!linked||stageNew.disabled;
  newReviewStatus.hidden=!linked||(!needsReview&&stageNew.disabled);
  reconcile.hidden=!obs||(!linked&&!occupied);
  reconcileBox.hidden=!obs;
  // Existing review remains reachable even when no change is pending.
  syncHint.textContent=!linked?'Import or pair your adventure first.':!watching?'Choose Connect save again to enable automatic updates.':auto.checked?'Save normally in Rejuvenation. KappaDex checks every few seconds. Clear additions are marked caught (assumed from save). Ambiguous, missing or skipped cases require review. Overlay publication requires Live auto-publish and a clean draft.':'Turn on automatic updates to keep known Pokémon synchronized. New or missing individuals still require review.';
  updateDebugState('link',{watching,paired:linked,automatic:auto.checked,review:!!needsReview,busy,native:!!nativeLink,observedSave:current?.saveCount,acceptedSave:binding?.saveCount,party:current?.party?.length,stored:current?.storage?.length,identityCollisions:current?current.party.length+current.storage.length-new Set([...current.party,...current.storage].map(p=>p.identity)).size:undefined,unresolvedHeld:binding?.held?.size,version:current?.version,result:debugResult(status.textContent)});
  onStatus(status.textContent,state);
 }
 function stopWatch(){onboarding=false;if(auto.checked)traceNote('link.preference',{automatic:false,result:'stopped'});watchRetry=false;disarmPreview();resetSummary();disarmEvolutionCatalog();auto.checked=false;auto.disabled=true;watchEpoch++;if(timer)clearInterval(timer);timer=null;handle=null;const wasNative=nativeActive||nativeSelecting;nativeActive=false;nativeSelecting=false;nativeTicket=null;nativeApplied=false;if(wasNative)void nativeLink.stop().catch(()=>{});stop.disabled=true}
 function parse(bytes,kind,lineage=null){return new Promise((resolve,reject)=>{const w=new Worker(new URL('./rejuv-worker.mjs',import.meta.url),{type:'module'});worker=w;const finish=()=>{clearTimeout(timeout);w.terminate();if(worker===w){worker=null;workerCancel=null}};const timeout=setTimeout(()=>{finish();reject(Error('Parsing timed out; file was not imported.'))},20000);workerCancel=()=>{finish();reject(Error('Private read cancelled.'))};w.onerror=()=>{finish();reject(Error('Local parser failed to start.'))};w.onmessage=e=>{finish();e.data.ok?resolve(e.data.value):reject(Error(e.data.error))};w.postMessage({kind,bytes,key,lineage},[bytes])})}
 function acceptObservation(obs,digest,mode,{historical=false}={}){if(!historical&&Array.isArray(obs?.runtimeActions))onGameplayEvents(obs.runtimeActions.map(e=>({...e,eventId:e.eventId||e.id})));resetSummary();if(evolutionCatalogVersion!==null&&evolutionCatalogVersion!==obs.version)disarmEvolutionCatalog();changes=compareObservations(current,obs);current=obs;choices.clear();lastSignature=digest;history.push({saveCount:obs.saveCount,mapId:obs.mapId,badges:obs.badges,party:obs.party.length,pc:obs.storage.length,frames:obs.progress?.playFrames});if(history.length>100)history.shift();render();setStatus('Observed save '+val(obs.saveCount)+' · private '+mode+' · '+changes.status+' · save-based, not live telemetry');}
 async function connectObservedSave(){
  if(!canWrite()){
   if(!handle&&!nativeActive)throw Error('The current adventure is still saving. Try selecting your save again.');
   watchRetry=true;setStatus('Importing adventure — waiting for the current draft to finish saving.');
   return;
  }
  onboarding=false;watchRetry=false;
  const source=current,state=getDraft(),expected=getReviewContext?.(),watch=watchEpoch,generation=epoch;
  const backup=async()=>{
   await backupAdventure?.(state);
   if(watch!==watchEpoch||generation!==epoch||source!==current||!canWrite())throw Error('The adventure changed while making a backup. Choose the save again.');
  };
  let accepted;
  if(binding){
   if(binding.source!==source.trainerIdentity||binding.observationVersion&&binding.observationVersion!==source.version||rejuvRosterFingerprint(state)!==binding.expected||source.saveCount<binding.saveCount)throw Error('This file does not match the current adventure. Select its original save or start a separate adventure.');
   if(source.saveCount===binding.saveCount){
    accepted=await saveReviewed(state,binding,0,expected,'Previously linked adventure reconnected.',{reconnect:true});
   }else{
    // An advance first seen during onboarding is historical; do not replay
    // it as a new live catch or generate an assumed capture.
    const plan=planWatchedRoster(state,source,catalog,binding,null,{addClearNew:false});
    if(plan.partial)throw Error('The newer save differs from this adventure. Review the changes before connecting.');
    await backup();accepted=await saveReviewed(plan.next,plan.binding,plan.changes,expected,'Previously linked adventure brought up to date.');
   }
  }else if(state.linkEvidence){
   const paired=pairImportedSnapshot(state,source,catalog);
   accepted=await saveReviewed(state,paired,0,expected,'Existing adventure reconnected.',{reconnect:true});
  }else{
   const plan=prepareInitialRoster(state,source,catalog);
   await backup();accepted=await saveReviewed(plan.next,plan.paired,0,expected,'Adventure imported privately.');
  }
  if(!accepted)throw Error('Could not confirm the save connection; reopen the adventure and reconnect.');
  setAuto(true);
  try{
   await rememberConnectedSave();
   setStatus(auto.checked?'Connected — automatic synchronization enabled.':'Adventure imported. This browser needs you to select the file again after saving.');
  }catch(e){setStatus('Attention required: '+e.message+' Sync can continue while this window is open.');}
 }
 async function selectNative(){
  if(busy||nativeSelecting)return;
  const watch=watchEpoch;nativeSelecting=true;busy=true;nativeWatch.disabled=true;
  const previous=status.textContent;
  try{
   const picked=await nativeLink.select();
   if(watch!==watchEpoch)return;
   if(picked?.status==='cancelled'){setStatus(previous);return}
   if(picked?.status!=='selected'){setStatus('Attention required: could not open that file. Select a readable Rejuvenation save.');return}
   watchEpoch++;if(timer)clearInterval(timer);timer=null;handle=null;watchRetry=false;
   auto.checked=false;nativeActive=true;nativeTicket=null;nativeApplied=false;
   current=null;changes=null;history=[];lastSignature='';onboarding=true;
   stop.disabled=false;setStatus('Importing adventure…');
  }catch{if(watch===watchEpoch)setStatus('Attention required: could not open the selected save.')}
  finally{busy=false;nativeSelecting=false;nativeWatch.disabled=false;refreshGuide()}
  if(onboarding&&nativeActive){const generation=watchEpoch;await pollNative();if(nativeActive&&generation===watchEpoch&&!timer)timer=setInterval(pollNative,watchIntervalMs);}
 }
 async function pollNative(){
  if(!nativeActive||busy||polling)return;
  const generation=watchEpoch;busy=true;polling=true;
  try{
   const hex=Array.from(key,x=>x.toString(16).padStart(2,'0')).join(''),result=await nativeLink.preview(hex);
   if(generation!==watchEpoch||!nativeActive)return;
   if(result?.status==='preview'){
    nativeTicket=result.ticket;
    if(result.digest!==lastSignature){
     const firstRead=!current;
     nativeApplied=false;acceptObservation(result.observation,result.digest,'native watch',{historical:onboarding||firstRead||!auto.checked});
     if(onboarding)await connectObservedSave();
     else if(firstRead&&auto.checked&&binding?.source===current.trainerIdentity&&binding.saveCount===current.saveCount){
      if((await nativeLink.acknowledge(nativeTicket))?.status==='acknowledged'){nativeApplied=true;nativeTicket=null;}
      else throw Error('Could not confirm the remembered save. Select the file again.');
     }else await autoSyncObserved({historical:firstRead});
    }else if(watchRetry&&onboarding)await connectObservedSave();
    else if(watchRetry&&auto.checked)await autoSyncObserved();
    return;
   }
   nativeTicket=null;
   if(result?.status==='unchanged'){nativeApplied=true;if(!status.textContent.startsWith('Attention required'))setStatus('Native watch · accepted save unchanged. Nothing published.');return}
   if(['busy','unstable','unavailable'].includes(result?.status)){setStatus('Synchronizing — waiting for a stable, readable save.');return}
   if(['rejected','oversized'].includes(result?.status)){onboarding=false;disarmPreview();auto.checked=false;setStatus('Attention required: the save is unsupported, damaged, or too large. Existing adventure unchanged.');return}
   stopWatch();setStatus('Attention required: the save watcher stopped. Select your save again.');
  }catch(e){
   if(generation===watchEpoch){onboarding=false;auto.checked=false;setStatus('Attention required: '+e.message);}
  }finally{busy=false;polling=false;renderPairing()}
 }
 async function readSave(file,watching=false,snapshot=null){return traceStep('link.file',{call:()=>readObservation(file,watching,snapshot)});}
 async function readObservation(file,watching=false,snapshot=null){if(busy)return;const generation=epoch,watchGeneration=watchEpoch;busy=true;watch.disabled=true;try{const bytes=snapshot?snapshot.bytes:await fileBytes(file);const digest=snapshot?snapshot.digest:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');if(epoch!==generation||(watching&&watchGeneration!==watchEpoch))return;if(digest===lastSignature){if(watching&&watchRetry&&onboarding)await connectObservedSave();else if(watching&&watchRetry&&auto.checked)await autoSyncObserved();return;}let lineage=null;
 try{lineage=await stopLive.lineage(digest)}catch{}
 if(epoch!==generation||(watching&&watchGeneration!==watchEpoch))return;
 const obs=await parse(bytes,'save',lineage);if(epoch!==generation||(watching&&watchGeneration!==watchEpoch))return;const firstRead=!current;acceptObservation(obs,digest,watching?'watch':'import',{historical:onboarding||firstRead||!auto.checked});if(onboarding)await connectObservedSave();else if(watching&&(!firstRead||!binding||obs.saveCount!==binding.saveCount||obs.trainerIdentity!==binding.source))await autoSyncObserved({historical:firstRead})}catch(e){if(epoch===generation&&(!watching||watchGeneration===watchEpoch)){onboarding=false;if(watching){disarmPreview();auto.checked=false;}setStatus('Attention required: '+e.message)}}finally{busy=false;watch.disabled=false;refreshGuide()}}
 async function poll(){if(!handle||busy||polling)return;const h=handle,generation=watchEpoch;const active=()=>handle===h&&generation===watchEpoch;polling=true;try{const snapshot=await readStableRejuvSave(h,{active});if(!active()||!snapshot)return;await readSave(null,true,snapshot)}catch(e){if(!active())return;stopWatch();setStatus('Watch stopped: local save unavailable or unsafe. Select it again.')}finally{polling=false;refreshGuide()}}
 saveInput.addEventListener('cancel',()=>{oneTimeConnect=false;oneTimeSelectionEpoch=null});
 saveInput.onchange=async()=>{const f=saveInput.files[0];if(!f||busy)return;const connect=oneTimeConnect,selection=oneTimeSelectionEpoch;oneTimeConnect=false;oneTimeSelectionEpoch=null;if(selection!==null&&selection!==watchEpoch){saveInput.value='';return}stopWatch();auto.checked=false;onboarding=connect;await readSave(f);saveInput.value=''};
 async function loadCatalog(files){if(busy)return;disarmEvolutionCatalog();auto.checked=false;const generation=epoch;busy=true;watch.disabled=true;const outcomes=[];try{if(files.length>20)throw Error('Select at most 20 local data files.');for(const f of files){if(epoch!==generation)break;const kind=names[f.name.toLowerCase()];if(!kind){outcomes.push('Unsupported filename: '+f.name);continue}try{const sum=Object.values(catalogSizes).reduce((a,b)=>a+b,0)-(catalogSizes[kind]||0)+f.size;if(sum>maxCatalog)throw Error('Catalog input budget exceeded');const value=await parse(await fileBytes(f),kind);if(epoch!==generation)break;catalog[kind]=value;catalogSizes[kind]=f.size;outcomes.push(kind+': '+value.length+' rows')}catch(e){outcomes.push(kind+': '+e.message)}}if(epoch===generation){render();setStatus(outcomes.join(' · ')||'No catalog imported.')}}catch(e){if(epoch===generation)setStatus(e.message)}finally{busy=false;watch.disabled=false;dataInput.value='';dataFolder.value=''}}
 dataInput.onchange=()=>void loadCatalog([...dataInput.files]);dataFolder.onchange=()=>{const files=[...dataFolder.files];if(files.length>20000){setStatus('Select the game Data directory, not the entire installation.');dataFolder.value='';return;}const selected=files.filter(f=>Object.hasOwn(names,f.name.toLowerCase()));if(new Set(selected.map(f=>f.name.toLowerCase())).size!==selected.length){setStatus('Duplicate supported catalog filenames; select only the exact game Data folder.');dataFolder.value='';return;}void loadCatalog(selected)};
 logInput.onchange=async()=>{const generation=epoch;try{const next=[];if(logInput.files.length>50)throw Error('Select at most 50 battle logs.');for(const f of [...logInput.files]){if(f.size>2_000_000)throw Error('Log exceeds 2 MB');next.push({name:f.name.slice(0,128),...summarizeBattleLog(await f.text())})}if(epoch!==generation)return;logs=next;render();setStatus(logs.length+' private logs summarized; wins are not inferred from ambiguous names.')}catch(e){setStatus(e.message)}finally{logInput.value=''}};
 for(const x of [q,loc,sort,refQuery,refKind])x.addEventListener('input',render);
 function textRows(parent,title,items,format,limit=150){const section=el('section');section.append(el('h4',title+' · '+items.length));for(const x of items.slice(0,limit))section.append(el('p',format(x)));if(items.length>limit)section.append(el('small',`Showing ${limit} of ${items.length}; narrow the search or export observation.`));parent.append(section)}
 function render(){info.replaceChildren();roster.replaceChildren();changesBox.replaceChildren(el('summary','Observed changes (not gameplay events)'));stats.replaceChildren(el('summary','Private game statistics'));logResults.replaceChildren();references.replaceChildren();catalogInfo.textContent=Object.entries(catalog).map(([k,v])=>k+': '+v.length).join(' · ')||'No game catalog loaded.';exportButton.disabled=!current;apply.disabled=!current||(nativeActive&&(nativeApplied||!nativeTicket));renderPairing();
 if(current){const dex=dexProgress(current,catalog);info.append(el('p',`Rejuvenation ${current.version} · Save ${val(current.saveCount)} · Party ${current.party.length} · PC ${current.storage.length} · Badges ${current.badges} · Map ${val(current.mapId)}`),el('p',`Save Dex: ${dex.seen} encountered / ${dex.owned} owned / ${dex.shiny} shiny species`));const rows=filterObservedPokemon(current,catalog,{query:q.value,location:loc.value,sort:sort.value});roster.append(el('p',`${rows.length} matching observations`));for(const {p,summary:s} of rows.slice(0,100)){const d=el('details');d.append(el('summary',`${desc(p)} · ${s.name}${p.shiny===true?' · Shiny':''}${p.egg?'':` · Lv ${val(p.level)}`}`));d.append(el('p',p.egg?`Egg · ${val(p.eggSteps)} steps`:`Form: ${val(s.form)} · IV total: ${val(s.ivTotal)} · EV total: ${val(s.evTotal)} · HP: ${val(p.hp)}/${val(p.totalHp)}`));if(!p.egg){d.append(el('p',`Types: ${s.types.join(' / ')||'Unresolved'} · Ability: ${val(s.ability)} · Item: ${val(s.item)}`));d.append(el('p','Moves: '+s.moves.map(m=>`${m.name} (${val(m.pp)}/${val(m.maxpp)})`).join(', ')));if(spoilers)d.append(el('p','Upcoming: '+s.upcoming.map(m=>`${m.name} at ${m.level}`).join(', ')),el('p','Evolutions: '+s.evolutions.map(m=>`${m.to} (${m.method})`).join(', ')))}roster.append(d)}if(rows.length>100)roster.append(el('small','First 100 shown; use filters for remaining records.'));
 changesBox.append(el('p',`${changes?.status||'No comparison'} · ${changes?.unresolved||0} unresolved identities`));textRows(changesBox,'Changes',changes?.changes||[],c=>[c.kind,c.name,c.from!=null?'from '+c.from:'',c.to!=null?'to '+c.to:''].filter(Boolean).join(' · '));const cover=teamCoverage(current,catalog);textRows(stats,`Type defense (${cover.known}/${cover.total} resolved)`,cover.rows,r=>`${r.type}: weak ${r.weak} · resist ${r.resist} · immune ${r.immune} · unknown ${r.unknown}`);textRows(stats,'Inventory',current.progress?.bag||[],r=>`${r.id} × ${r.count}`);textRows(stats,'Achievements',current.progress?.achievements||[],r=>`${r.id}: ${r.progress}`);stats.append(el('p',`Quest records: ${current.progress?.questsActive.length||0} active · ${current.progress?.questsCompleted.length||0} completed`));if(spoilers)textRows(stats,'Active quests',current.progress?.questsActive||[],r=>`${r.id} · stage ${val(r.stage)} · ${val(r.location)}`);textRows(stats,'Recorded Dex',current.dex,r=>`${r.species}: ${r.forms.map(f=>f.name+' '+(f.owned?'owned '+f.owned:'seen')).join(', ')}`);
 }
 textRows(logResults,'Save observations (last 100)',history,r=>`Save ${val(r.saveCount)} · map ${val(r.mapId)} · ${r.badges} badges · ${r.party} party / ${r.pc} stored`);textRows(logResults,'Battle logs',logs,r=>`${spoilers?r.name:'Private log'} · ${r.rounds} round markers · ${r.outcome}`);
 const kind=refKind.value,query=refQuery.value.trim().toLowerCase();if(!spoilers){references.append(el('p','Reference search hidden until you explicitly reveal spoiler-prone data.'));return}const list=(catalog[kind]||[]).filter(r=>JSON.stringify(r).toLowerCase().includes(query));textRows(references,kind,list,r=>JSON.stringify(r),50);
 }
 panel.addEventListener('kd-link-adventure-changed',()=>{epoch++;stopWatch();workerCancel?.();resetBinding();current=null;changes=null;lastSignature='';history=[];render();setStatus('New adventure ready. Choose a save to connect.');});
 panel.addEventListener('kd-link-refresh',refreshGuide);window.addEventListener('pagehide',()=>{epoch++;stopWatch();workerCancel?.()},{once:true});watch.disabled=false;render();return panel;
}
