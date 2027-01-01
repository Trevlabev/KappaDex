import {mountConduit} from './conduit-panel.mjs';
import {acceptedConduitParty,conduitPartyForProgram} from './conduit.mjs';
import {AWE_GAME,aweArtwork} from './conduit-presentation.mjs';
import {mountLivingWorkspace} from './living-workspace.mjs';
import {mountLivingInterface} from './living-interface.mjs';
import {presentationKind,DELIVERY_VERSION,DELIVERY_MS,CATCH_ART_LIMIT} from './gameplay-delivery.mjs';
import {stableGameplayEventId} from './gameplay-event-id.mjs';
import {createGameplayEventOutbox} from './gameplay-event-outbox.mjs';
import {askLocalInput} from './input-dialog.mjs';
import {configureLocalSprites,exactLocalSprite,resetPrivateSprites,setPrivateBasePreviews,privateSpritePreview,privateSpriteElement,privateSpeciesLabel,artworkSubject,privateArtworkKey,normalizeStaticSprite,prepareCatalogSprite,animateNativeIcon,localPartySprite,catalogFramesForAssignment} from './private-sprite-preview.mjs';
import {projectFingerprint as fingerprint,reconcilePCBaseFingerprint} from './model.mjs';
import {createLinkDraftTransaction,emptyAdventureReset} from './link-draft-transaction.mjs';
import {mountLinkTools} from './link-tools.mjs';
import {activeAdventureSession,activeSessionReference,startAdventureSession,endAdventureSession,adventureSessionRecap,adventureSessionHighlights,exportAdventureRecap,archivePokemonRecord,recordHallOfFame,recordAdventureMilestone,canConfirmLinkAcquisition,confirmLinkAcquisition} from './model.mjs';
import {lastLinkObservation,linkMember,projectLinkWidget,observedVisualTypes,matchedVisualTypes} from './link-evidence.mjs';
import {mountRejuvPanel,reviewedTransferEffect} from './rejuv-panel.mjs';
import {persistRejuvDraft,observedEvolutionDelivery,assumedCatchDeliveries} from './rejuv-intelligence.mjs';
import {defaults,cleanState,preset,clampRect,emptySlot,scenes,parts,themes,statuses,updatePartyField,adjustLevel,createPartyHistory,editRect,moveLayer,archiveSummary,livingDex,pokemonBiography,layoutOverlaps,exportDesign,importDesign,editStartingCountdown,startingRemainingMs} from './model.mjs';
import {occupiedPokemon,transferPokemon,acquirePokemon,stageCapture,placePendingCapture,discardPendingCapture,progressPokemon,PC_CAPACITY,cleanCatchBatch,cleanCatchEvent,CATCH_BATCH_LIMIT,restorePendingCatches,JOURNAL_LIMIT,captureDestinations,validateCaptureDestination,PC_BOX_SIZE,pcBoxCounts,pcBoxCells,transferTrainerPokemon,renamePCBox,movePCPokemon,movePCPokemonBatch,pokemonManagement,setPokemonManagement,selectPCPokemon,adventureTimeline,historicalPartyEvidence,encounterStatistics} from './model.mjs';
import {renderStage,fit,captureIcon} from './render.mjs';
import {mountIdleMedia} from './idle-media.mjs';
import {warmHoldingPresets} from './holding-presets.mjs';
import {positionCatch,createPopupQueue,publishedCatchEvents,shouldCelebrate,celebrate,showCatch,catchPlacement,syncStartingMedia,refreshStartingMedia,syncStartingCountdown,setStartingAudio,readMotionClip,readProductionMotionClip} from './effects.mjs';
import {popupKinds,popupKind,popupSpecs,holdingScenes} from './model.mjs';
import platform from './platform.mjs';
import {installTraceListeners,installTracePlatform,traceBridge,traceNote,traceContext,withinTrace} from './debug-trace.mjs';
installTraceListeners();installTracePlatform(platform);
import {FRONTEND_BUILD,mountDebugExportButton,updateDebugState} from './diagnostics.mjs';
window.addEventListener('error',()=>updateDebugState('renderer',{result:'error'}));
window.addEventListener('unhandledrejection',()=>updateDebugState('renderer',{result:'error'}));
import {creatorExperience,filterCollection} from './model.mjs';
document.documentElement.dataset.frontendBuild=FRONTEND_BUILD;
import {mountDesk} from './desk.mjs';
import {workspacePreferences} from './workspace-preferences.mjs';
import {mountMedia} from './media.mjs';
import {mountCapture} from './capture.mjs';
import {resolveBulkArtwork,fillArtworkDraft} from './bulk-artwork.mjs';
import {privateBaseVariant} from './private-sprite-preview.mjs';
import {buildIndex,searchIndex,indexFolder} from './sprite-index.mjs';
import {mergeIndexes,publicIndex,publicUrls,fetchPublicSprite,coverage as defaultCoverage} from './default-sprites.mjs';
import {exactQuery,safeVariants,balls,ballName,hpTone,cleanVitals} from './model.mjs';
let pendingCatchEvents=[];let draftSavePending=false,lastDraftSave=0,linkWriteUncertain=false;
function queueCatch(name,kind='caught',pokemon=null,eventId=null,observed=null){
 const species=String(name||'').trim().slice(0,48);
 if(!species){toast('Choose a Pokémon first');return false}
 if(!popupKinds.includes(kind)||!draft.decor.catchAlerts||!draft.decor.popups[kind].enabled){toast('This popup is disabled. Enable it in Settings → Animations & Popups.');return false}
 if(holdingScenes.includes(draft.scene)){toast('Choose a live scene before queuing a popup.');return false}
 if(eventId&&pendingCatchEvents.some(e=>e.id===eventId))return true;
 if(pendingCatchEvents.length>=CATCH_BATCH_LIMIT){toast('Popup queue full. Publish pending effects first.');return false}
 let event=cleanCatchEvent({id:eventId||crypto.randomUUID(),name:species,at:Date.now(),kind,...(pokemon?{shiny:pokemon.shiny,ball:ballName(pokemon),image:pokemon.image,artFrames:pokemon.artFrames}:{}),...(kind==='evolved'&&observed?.observedEvolution===true?{observedEvolution:true,previousName:observed.previousName,previousImage:observed.previousImage,previousArtFrames:observed.previousArtFrames}:{})});
 const size=next=>new TextEncoder().encode(JSON.stringify({...draft,catchEvent:next,catchBatch:[...pendingCatchEvents,next]})).length;
 if(size(event)>4000000&&event.observedEvolution)return false;
 if(size(event)>4000000&&event.image){const {image,artFrames,...compact}=event;event=compact}
 if(size(event)>4000000){toast('Popup queue cannot fit in project storage; capture remains saved.');return false}
 pendingCatchEvents=[...pendingCatchEvents,event];draft.catchBatch=clone(pendingCatchEvents);draft.catchEvent=event;changed();
 toast(popupSpecs[kind][0]+': '+species+' · '+pendingCatchEvents.length+' queued for next publish');return true
}
platform.configure();
let capture;const media=mountMedia({desktop:platform.desktop,onChange:()=>capture?.syncAudio()});capture=mountCapture({studioBridge:traceBridge(window.kdStudio,'native-studio'),desktop:platform.desktop,getCamera:media.getPreviewStream,getSelectedMic:media.getSelectedMicId,reviewMicrophone:media.openSettings,stopCamera:media.stop,outputUrl:()=>platform.outputUrl()});
const $=id=>document.getElementById(id),clone=s=>JSON.parse(JSON.stringify(s)),stage=$('stage'),wrap=$('preview');
// Native disclosure keeps input setup out of the persistent command row.
const inputMenu=$('kd-input-menu');
// Compact header disclosure changes presentation only. Keep original source,
// receiver and publication handlers and their individual status elements.
const headerMore=$('kd-header-more'),headerSecondary=$('kd-header-secondary'),compactHeader=matchMedia('(max-width:1000px)');
function setHeaderMore(open,{restoreFocus=false}={}){
 const compact=compactHeader.matches,expanded=!compact||Boolean(open);
 if(!expanded&&headerSecondary.contains(document.activeElement))restoreFocus=true;
 const moreFocused=document.activeElement===headerMore;
 headerMore.hidden=!compact;headerSecondary.hidden=!expanded;
 headerMore.setAttribute('aria-expanded',String(compact&&expanded));
 if(compact&&restoreFocus)headerMore.focus();
 else if(!compact&&moreFocused)$('kd-input-menu-toggle').focus();
}
headerMore.addEventListener('click',()=>{const opening=headerSecondary.hidden;setHeaderMore(opening);if(opening)headerSecondary.querySelector('a')?.focus()});
compactHeader.addEventListener('change',()=>setHeaderMore(false));
setHeaderMore(false);
document.addEventListener('pointerdown',e=>{if(compactHeader.matches&&!headerSecondary.hidden&&!headerSecondary.contains(e.target)&&!headerMore.contains(e.target)&&!document.querySelector('dialog[open]'))setHeaderMore(false)});
document.querySelector('header').addEventListener('keydown',e=>{if(e.key==='Escape'&&compactHeader.matches&&!headerSecondary.hidden&&!inputMenu.open){e.preventDefault();setHeaderMore(false,{restoreFocus:true})}});

document.addEventListener('pointerdown',e=>{if(inputMenu.open&&!inputMenu.contains(e.target)&&!document.querySelector('dialog[open]'))inputMenu.open=false});
$('game-capture').addEventListener('click',()=>{if(inputMenu.open){inputMenu.open=false;$('kd-input-menu-toggle').focus({preventScroll:true})}});
inputMenu.addEventListener('keydown',e=>{if(e.key==='Escape'&&inputMenu.open){e.preventDefault();e.stopPropagation();inputMenu.open=false;$('kd-input-menu-toggle').focus()}});
const focusPlay=$('kd-focus-play');
function setFocusPlay(on){document.body.dataset.focusPlay=on?'true':'false';focusPlay.setAttribute('aria-pressed',String(on));focusPlay.textContent=on?'Exit focus':'Focus play';}
focusPlay.onclick=()=>setFocusPlay(focusPlay.getAttribute('aria-pressed')!=='true');
const labels={starting:'Starting soon',intermission:'Be right back',ending:'Stream ended',balanced:'KappaDex default',gameplay:'Gameplay focus',reaction:'Reaction focus',chatting:'Just chatting',game:'Gameplay',camera:'Facecam',chat:'Chat',party:'Party',header:'Header',footer:'Ticker'};
const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let desk=null,pendingLive=null,libraryGeneration=-1,previewMode='draft',operatorMonitor='composition',previewKey='',activeSlot=0;const positionLocks=new Set();const spriteCache=new Map();let browserIndex=null,browserFiles=new Map(),browserGeneration=0;const spriteUrls=new Map();
let draft=platform.initial(),live=platform.initial(),rev=-1,base=-1,dirty=false,online=false,busy=false,serverInstance='',baseFingerprint='',liveFingerprint='',storageFailed=false,selected='camera',scale=1,drag=null,saveTimer,toastTimer,results=[],searchToken=0,assignmentToken=0,searchTimer,editGroup=null;
let audiencePreview=null,chatRehearsal=false;
const rehearseChat=document.createElement('button');rehearseChat.id='kd-chat-rehearsal';rehearseChat.type='button';rehearseChat.textContent='Rehearse chat';rehearseChat.setAttribute('aria-pressed','false');rehearseChat.title='Private synthetic chat in the draft only. Never sent to Program.';rehearseChat.hidden=true;$('preview-mode').append(rehearseChat);
const rehearsalCase=document.createElement('select');rehearsalCase.id='kd-chat-rehearsal-case';rehearsalCase.setAttribute('aria-label','Private chat rehearsal fixture');for(const [id,label] of [['standard','Typical messages'],['burst','Rapid burst'],['long','Long messages'],['moderated','Moderation removal'],['empty','Empty chat']])rehearsalCase.add(new Option(label,id));rehearsalCase.hidden=true;rehearsalCase.onchange=()=>audiencePreview?.setRehearsalCase(rehearsalCase.value);$('preview-mode').append(rehearsalCase);
const canPreviewChat=()=>wrap.dataset.operatorMonitor!=='game';
function clearChatRehearsal(){rehearsalCase.hidden=true;if(chatRehearsal){chatRehearsal=false;rehearseChat.setAttribute('aria-pressed','false');rehearseChat.textContent='Rehearse chat';audiencePreview?.setRehearsal(false);}}
const customizeChat=document.createElement('button');customizeChat.id='kd-chat-customize';customizeChat.type='button';customizeChat.textContent='Chat style';customizeChat.hidden=true;customizeChat.onclick=()=>desk?.openChatDisplay();$('preview-mode').append(customizeChat);
rehearseChat.onclick=()=>{if(!audiencePreview||!canPreviewChat()||previewMode!=='draft'||!stage.querySelector('[data-part="chat"]'))return;chatRehearsal=!chatRehearsal;rehearseChat.setAttribute('aria-pressed',String(chatRehearsal));rehearseChat.textContent=chatRehearsal?'Stop rehearsal':'Rehearse chat';rehearsalCase.hidden=!chatRehearsal;audiencePreview.setRehearsal(chatRehearsal);if(chatRehearsal)audiencePreview.setRehearsalCase(rehearsalCase.value)};
if(platform.twitch)void import('./twitch-panel.mjs').then(m=>{audiencePreview=m.mountAudiencePreview(stage,()=>online,canPreviewChat,platform.request);preview()});

const previewPopups=createPopupQueue(wrap);let previousPublished=null;
const history=createPartyHistory(12),layoutHistory=createPartyHistory(20);let adventureHistoryDirty=false;
function layoutButtons(){$("layout-undo").disabled=!layoutHistory.canUndo;$("layout-redo").disabled=!layoutHistory.canRedo}
function rememberLayout(){layoutHistory.push({layouts:draft.layouts,layers:draft.layers,theme:draft.theme,decor:draft.decor});layoutButtons()}
function layoutTravel(dir){const next=layoutHistory[dir]({layouts:draft.layouts,layers:draft.layers,theme:draft.theme,decor:draft.decor});if(!next)return;draft.layouts=next.layouts;draft.layers=next.layers;draft.theme=next.theme;draft.decor=next.decor;layoutButtons();controls();identity();desk?.sync();changed()}
$("layout-undo").onclick=()=>layoutTravel("undo");$("layout-redo").onclick=()=>layoutTravel("redo");
const layerLocked=()=>positionLocks.has(draft.scene+':'+selected);
$('lock-position').onchange=e=>{const key=draft.scene+':'+selected;if(e.target.checked)positionLocks.add(key);else positionLocks.delete(key);controls();preview()};
function fitPreview(){let v=fit(wrap,stage);if(document.body.dataset.workspace==='design'&&v>0){v*=Number($('canvas-zoom').value)||1;stage.style.transform='scale('+v+')';stage.style.left=(wrap.clientWidth-1920*v)/2+'px';stage.style.top=(wrap.clientHeight-1080*v)/2+'px'}$('canvas-scale').textContent=Math.round(v*100)+'%';return v}
function applyWorkspaceDisplay(prefs){$('canvas-zoom').value=prefs.zoom;$('show-guides').checked=prefs.guides;$('snap-grid').checked=prefs.snap;$('lock-ratio').checked=prefs.ratio;wrap.classList.toggle('show-guides',prefs.guides);scale=fitPreview()}
$('canvas-zoom').onchange=e=>{workspacePreferences.set({zoom:e.target.value});scale=fitPreview()};$('show-guides').onchange=e=>{workspacePreferences.set({guides:e.target.checked});wrap.classList.toggle('show-guides',e.target.checked)};
$('snap-grid').addEventListener('change',e=>workspacePreferences.set({snap:e.target.checked}));$('lock-ratio').addEventListener('change',e=>workspacePreferences.set({ratio:e.target.checked}));
const geometry=(rect,patch)=>editRect(rect,patch,{snap:$("snap-grid").checked?8:0,lock:$("lock-ratio").checked});
function historyButtons(){for(const id of ['undo-party','kd-pc-undo'])if($(id))$(id).disabled=!history.canUndo;for(const id of ['redo-party','kd-pc-redo'])if($(id))$(id).disabled=!history.canRedo}
function partySnapshot(){return {party:draft.party,pc:draft.pc,pcBoxes:draft.pcBoxes,pokemonManagement:draft.pokemonManagement,pendingCaptures:draft.pendingCaptures,adventureEvents:draft.adventureEvents,linkEvidence:draft.linkEvidence,archivedPokemon:draft.archivedPokemon,catchEvent:draft.catchEvent,catchBatch:draft.catchBatch,pendingCatchEvents}}
function snapshotParty(group=null){if(group&&editGroup===group)return;history.push(partySnapshot());editGroup=group;historyButtons()}
function resetUndo(){history.clear();adventureHistoryDirty=false;editGroup=null;historyButtons()}
function travelHistory(direction){const next=history[direction](partySnapshot());if(!next)return;const transaction=JSON.stringify(next.adventureEvents)!==JSON.stringify(draft.adventureEvents);draft.party=next.party;draft.pc=next.pc;draft.pcBoxes=next.pcBoxes;if(next.pokemonManagement===undefined)delete draft.pokemonManagement;else draft.pokemonManagement=next.pokemonManagement;draft.pendingCaptures=next.pendingCaptures||[];draft.adventureEvents=next.adventureEvents;if(next.linkEvidence===undefined)delete draft.linkEvidence;else draft.linkEvidence=next.linkEvidence;if(next.archivedPokemon===undefined)delete draft.archivedPokemon;else draft.archivedPokemon=next.archivedPokemon;if(transaction){draft.catchEvent=next.catchEvent;draft.catchBatch=next.catchBatch;pendingCatchEvents=next.pendingCatchEvents;adventureHistoryDirty=true}editGroup=null;assignmentToken++;party();historyButtons();changed();persist();toast(direction==='undo'?'Party edit undone':'Party edit restored')}
$('undo-party').onclick=()=>travelHistory('undo');$('redo-party').onclick=()=>travelHistory('redo');
$('party').addEventListener('focusout',()=>editGroup=null);
function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4200)}
function persist(){if(linkWriteUncertain){traceNote('draft.blocked',{result:'blocked'});storageFailed=true;status();return false}try{platform.saveDraft({draft,baseRevision:base,dirty,baseFingerprint,pendingCatchIds:pendingCatchEvents.map(e=>e.id)});storageFailed=false;draftSavePending=false;lastDraftSave=Date.now()}catch{storageFailed=true}status();return !storageFailed}
function conflictNow(){return dirty&&(base!==rev||!baseFingerprint||baseFingerprint!==liveFingerprint)}
function status(){if(online)document.documentElement.dataset.publishedRevision=String(rev);else delete document.documentElement.dataset.publishedRevision;const conflict=conflictNow();document.body.dataset.draft=conflict?'conflict':dirty?'dirty':'clean';$('connection').textContent=platform.connection(online);$('kd-save-readiness').textContent=storageFailed?'Local save failed · back up':draftSavePending?'Saving draft…':lastDraftSave?'Draft saved locally':'Local save not verified';$('kd-active-adventure').textContent=draft.title||'Your adventure';updateEffectReceipts();$('live-scene-status').textContent=labels[live.scene]===labels[draft.scene]?'Published graphics: '+labels[live.scene]:'Draft: '+labels[draft.scene]+' · Published graphics: '+labels[live.scene];$('draft-status').textContent=(conflict?'Published revision changed · resolve conflict':dirty?'Draft differs from published graphics':online?'Published graphics · revision '+rev:'Offline · published graphics unverified')+(storageFailed?' · BACKUP REQUIRED':'');$('publish').disabled=!online||busy||platform.recoveryBlocked?.()===true;$('starting-countdown-send').disabled=!online||busy||platform.recoveryBlocked?.()===true;$('publish').textContent=busy?'Publishing…':conflict?'Resolve & publish':dirty?'Publish graphics':'Republish graphics';$('publish').title=platform.recoveryBlocked?.()?'Recover the original saved draft before publishing':!online?'Connect to your local storage/server first':conflict?'Review the conflict and confirm publishing your current draft':dirty?'Publish the graphics revision locally. This does not start recording or a stream.':'Refresh published graphics without replaying old effects. This does not start a stream.';$('save-draft-status').textContent=storageFailed?'Backup required · draft could not be saved':dirty?'Draft edits stay local; Save draft writes them immediately.':'Draft and published graphics match. Program connection is separate.';$('save-draft').disabled=busy;$('publish-settings').disabled=$('publish').disabled;$('publish-settings').textContent=$('publish').textContent;if($('kd-publish-now')){$('kd-publish-now').disabled=$('publish').disabled;$('kd-publish-now').textContent=busy?'Publishing…':conflict?'Resolve & publish':dirty?'Publish graphics':'Republish graphics';$('kd-live-state').textContent=platform.recoveryBlocked?.()?'Live actions paused: recover saved draft':$('kd-live-mode').checked?(conflict?'Live actions paused: resolve conflict':dirty?'Trusted game updates use published graphics; draft edits stay private.':online?'Auto: live game party, acquisitions, party actions, PC transfers and counters. Layout and form edits stay draft.':'Quick actions paused: offline'):'Manual mode · changes stay draft unless you choose Record & publish or Publish graphics'}}
function publishedSnapshot(){return {instance:serverInstance,revision:rev,shiny:live.shiny,enabled:live.decor.celebrate,catchEnabled:live.decor.catchAlerts,catchEvent:live.catchEvent,catchBatch:live.catchBatch,holding:holdingScenes.includes(live.scene)}}
function previewMotionContext(){const state=previewMode==='live'?live:draft;return {instance:serverInstance,scene:live.scene+'|'+state.scene,enabled:live.decor.catchAlerts,holding:holdingScenes.includes(live.scene)||holdingScenes.includes(state.scene),theme:live.theme,layout:state.layouts[state.scene],settings:live.decor.popups}}
function resetPublishedPreview(){livingInterface?.cancel();previousPublished=null;if(previewPopups.active)previewPopups.cancel()}
function mirrorPublished(){
 const current=publishedSnapshot(),prior=previousPublished;previousPublished=current;
 const named=publishedCatchEvents(prior,current),confetti=!named.length&&!current.holding&&shouldCelebrate(prior,current);
 if(!named.length&&!confetti)return;
 if(named.length)livingInterface?.receive(named);
 if(previewMode!=='live'){previewMode='live';preview()}
 if(named.length){conduitPreviewQueue.cancel();previewPopups.update(previewMotionContext());for(const event of named)previewPopups.push(event)}
 else if(celebrate(wrap,live.theme)){const canvas=wrap.querySelector(':scope > .kd-celebration');if(canvas)canvas.dataset.published='true'}
}
function localPopupPreview(event){operatorMonitor='composition';preview();if(previewPopups.active){toast('A published animation is playing. Stop the local preview or let it finish.');return true}previewMode='draft';preview();return showCatch(wrap,event,draft.theme,draft.layouts[draft.scene],draft.decor.popups)}
function stopLocalPopup(){previewPopups.cancel();wrap.querySelector(':scope > .kd-catch')?.remove()}
function syncOperatorMonitor(){
 const isGame=document.body.dataset.workspace==='live'&&operatorMonitor==='game';
 wrap.dataset.operatorMonitor=isGame?'game':'composition';
 $('kd-game-monitor').hidden=!isGame;
 stage.inert=isGame;stage.setAttribute('aria-hidden',String(isGame));
 wrap.setAttribute('aria-label',isGame?'Private gameplay monitor':'Broadcast layout preview');
 $('kd-monitor-composition').setAttribute('aria-pressed',String(!isGame));
 $('kd-monitor-game').setAttribute('aria-pressed',String(isGame));
 for(const b of $('preview-mode').querySelectorAll('button'))b.disabled=isGame;
 document.querySelector('.ratio-hint').textContent=isGame?'Source aspect':'16:9';
 capture.syncGameMonitor();
}
$('kd-monitor-composition').onclick=()=>{operatorMonitor='composition';preview()};
$('kd-monitor-game').onclick=()=>{operatorMonitor='game';preview()};
$('kd-monitor-share').onclick=()=>$('game-capture').click();
$('kd-monitor-hdmi').onclick=()=>$('hdmi-open').click();
let idlePreview;
const liveOutputCapable=platform.desktop||platform.liveOutput===true;
const liveWriter=crypto.randomUUID(),programNext=new Map();
let runtimeParty=null,runtimeSerial=0,programParty=null,programArt=null,programSending=false;
let conduitFrame=null,conduitDebug={native:!!platform.nativeConduit,active:false,detected:false,paired:false,result:'idle',programEligible:false,programAccepted:false};
function noteConduit(patch){
 conduitDebug={...conduitDebug,...patch};updateDebugState('conduit',conduitDebug);
 const caption=$('kd-conduit-program-status');if(!caption)return;
 const needsPublish=conduitDebug.paired&&draft.conduitLink?.saveId!==live.conduitLink?.saveId,needsLive=conduitDebug.paired&&!needsPublish&&!$('kd-live-mode')?.checked;
 $('kd-conduit-publish').hidden=!needsPublish;$('kd-conduit-publish').disabled=busy||!online||linkWriteUncertain||platform.recoveryBlocked?.();
 $('kd-conduit-enable-live').hidden=!needsLive;$('kd-conduit-enable-live').disabled=!online||busy||linkWriteUncertain||platform.recoveryBlocked?.();
 caption.textContent=!conduitDebug.paired?'Program party: no fresh native connection.':!draft.conduitLink||draft.conduitLink.saveId!==live.conduitLink?.saveId?'Private party only. Publish this paired Adventure once to authorize its graphics.':!$('kd-live-mode')?.checked?'Private party only. Enable Auto-publish eligible actions to follow the live party.':conduitDebug.programAccepted?'Program follows the committed party.':conduitDebug.programEligible?'Synchronizing published Program party…':'Program party paused. Review connection, scene and revision.';
}
function currentConduitParty(){return !conflictNow()&&online&&!linkWriteUncertain&&!storageFailed&&!holdingScenes.includes(live.scene)&&!platform.recoveryBlocked?.()?conduitPartyForProgram(draft,live,conduitFrame):null}
const notes={
 'transport-unavailable':'Live Program unavailable in this browser. Play remains private.',
 'writer-busy':'Another KappaDex window is controlling live Program. Close or disconnect it to take over.',
 'revision-changed':'Program changed. Waiting for the current published layout.',
 'holding':'Program catch alerts wait for a published gameplay scene.',
 'effects-disabled':'Program catch alerts are disabled in the published layout.',
 'no-safe-placement':'Program has no free space for this alert. Move the alert or free space in the published layout.',
 'catch-buffer-full':'Program alert buffer full. The Adventure is unaffected.',
 'event-buffer-full':'Program gameplay-event buffer full. The Adventure is unaffected; retry remains local.',
 'backpressure':'Program event queue is full. Gameplay remains private until capacity is available.',
 'not-paired':'Publish the paired Adventure before sending live gameplay to Program.',
 'conflict':'Resolve the published graphics conflict before sending live gameplay.',
 'unresolved-capture':'Known party changes still sync. Catch alert held because this individual could not be verified.',
 'offline':'Program is offline or recovering. Play stays private.',
 'admitted':'Program is holding an alert until a receiver renders it.',
 'invalid-or-expired-event':'A Program alert expired or was unsupported; Adventure history was preserved.',

};
const outputStatus=document.createElement('small');
outputStatus.id='kd-link-output-status';outputStatus.setAttribute('role','status');
outputStatus.hidden=true;$('kd-link-play-state').after(outputStatus);
function noteOutput(reason,result='blocked',status){
 if(reason&&notes[reason]){
  if(outputStatus.textContent!==notes[reason])outputStatus.textContent=notes[reason];
  outputStatus.hidden=false;
 }else if(result==='accepted'){outputStatus.hidden=true;outputStatus.textContent=''}
 traceNote('output.live-catch',{reason,result,status});
}
function pairedForProgram(){
 const accepted=new Set([...(draft.linkEvidence?.members||[])].filter(p=>!p.unresolvedIdentity).map(p=>p.id));
 return [live.party,live.pc].some(group=>group.some(p=>p.instanceId&&accepted.has(p.instanceId)));
}
function outputBlock(frame,partyOnly=false){
 if(!liveOutputCapable)return 'transport-unavailable';
 if(!online||rev<1||linkWriteUncertain||platform.recoveryBlocked?.())return 'offline';
 if(conflictNow())return 'conflict';
 if(!frame||frame.freshUntil<=Date.now())return 'stale-frame';
 if(frame.limited&&!(partyOnly&&frame.safeParty))return 'unresolved-capture';
 if(!pairedForProgram())return 'not-paired';
 if(holdingScenes.includes(live.scene))return 'holding';
 return '';
}
let programSent=0,programSignature='',programScope='';
function sendRuntimeParty(party,mode='live'){
 if(!liveOutputCapable||!online||rev<1)return;
 programNext.set(mode,{party,mode,revision:rev,instance:serverInstance,writer:liveWriter,source:mode==='live'&&party&&(draft.conduitLink||live.conduitLink)?'conduit':'legacy'});
 if(programSending)return;
 programSending=true;
 void (async()=>{
  try{while(programNext.size){
   const [mode,body]=programNext.entries().next().value;programNext.delete(mode);
   if(body.instance!==serverInstance||body.revision!==rev||mode==='live'&&body.party&&(!$('kd-live-mode')?.checked||(body.source==='conduit'?JSON.stringify(body.party)!==JSON.stringify(currentConduitParty()):!!draft.conduitLink||!!live.conduitLink||outputBlock(runtimeParty,true))))continue;
   const {source,...packet}=body;
   try{
    const r=await platform.request('/api/live-party',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(packet),signal:AbortSignal.timeout(2500)});
    if(mode==='live'&&body.party){const d=await r.json();if(source==='conduit')noteConduit({programAccepted:r.ok&&d.accepted===true&&d.active===true&&!!$('kd-live-mode')?.checked&&JSON.stringify(body.party)===JSON.stringify(currentConduitParty())});if(!r.ok)noteOutput(d.reason,'blocked',r.status);else if(outputStatus.textContent===notes['writer-busy'])noteOutput(null,'accepted');}
   }catch{if(source==='conduit')noteConduit({programAccepted:false});if(body.party)noteOutput('offline','error')}
  }}finally{programSending=false}
 })();
}
function activePlayParty(){if(draft.conduitLink)return null;return runtimeParty&&runtimeParty.freshUntil>Date.now()?runtimeParty.party:null}
function playArtworkMember(p,i){
 const observation=runtimeParty&&!runtimeParty.limited?runtimeParty.slots.find(s=>s.slot===i):null;
 return artworkSubject(p,{observation,evidence:p?.instanceId?linkMember(draft,p.instanceId):null,presentation:'party'});
}
// Single-session receipts: a later save still imports the Pokémon and its
// history, but must not announce an already sent live capture again.
const liveCatchReceipts=new Set(),liveCatchPending=new Map();
const queuedLinkCaptures=new Map();
function pumpLinkCaptures(frame){
 if(!$('kd-live-mode')?.checked)return;
 for(const [id,c] of queuedLinkCaptures)if(Date.now()-c.at>DELIVERY_MS)queuedLinkCaptures.delete(id);
 if(!frame||outputBlock(frame))return;
 sendLiveCatches({...frame,captures:[...queuedLinkCaptures.values()]});
}
const gameplayOutbox=createGameplayEventOutbox({max:64,retries:2,scope:()=>serverInstance+':'+rev,send:async(event,scope)=>{if(!$('kd-live-mode')?.checked||scope!==serverInstance+':'+rev||outputBlock(runtimeParty))return false;const [instance,revision]=scope.split(':');const response=await platform.request('/api/live-event',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({instance,revision:Number(revision),writer:liveWriter,event}),signal:AbortSignal.timeout(2500)});const result=await response.json();if(scope!==serverInstance+':'+rev)return false;if(response.ok&&result.accepted){liveCatchReceipts.add(event.id);return true}noteOutput(result.reason==='catch-buffer-full'?'event-buffer-full':result.reason,'blocked',response.status);return [400,422].includes(response.status)},onDrop:(_item,reason)=>noteOutput(reason==='scope'?'revision-changed':'offline','blocked')});
// Resolve the acquisition itself, not an arbitrary party slot or its nickname.
// As with Program party, only use exact local art. Missing art must not lose a catch.
async function catchThumbnail(subject){
 if(!subject?.name)return {};
 let timer;
 try{
  if(subject.image&&subject.image.length<=CATCH_ART_LIMIT)return {image:subject.image,artFrames:subject.artFrames};
  const image=await Promise.race([
   localPartySprite({...subject,image:''}),
   new Promise(resolve=>{timer=setTimeout(()=>resolve(''),1500)})
  ]);
  return image&&image.length<=CATCH_ART_LIMIT?{image,artFrames:1}:{};
 }catch{return {}}finally{clearTimeout(timer)}
}
// Replay and the popup composer use the same exact local artwork as live
// acquisitions. Resolve against the selected individual before queueing; do
// not attach its artwork to a later edit or a newly loaded Adventure.
async function queueMemberPopup(name,kind,member,eventId,metadata=member){
 if(!member||member.image)return queueCatch(name,kind,metadata,eventId);
 const before=draft,preimage=JSON.stringify(draft),revision=rev,instance=serverInstance;
 const subject=artworkSubject(member,{evidence:linkMember(draft,member.instanceId),presentation:'party'});
 const art=await catchThumbnail(subject);
 if(draft!==before||revision!==rev||instance!==serverInstance||JSON.stringify(draft)!==preimage){
  toast('Adventure changed during sprite lookup. Try the announcement again.');return false;
 }
 return queueCatch(name,kind,{...metadata,...art},eventId);
}
function sendLiveCatches(frame){
 const routed=new Set();
 if(!frame?.captures?.length||!$('kd-live-mode')?.checked)return routed;
 const reason=outputBlock(frame)||(!live.decor.catchAlerts||!live.decor.popups.caught.enabled?'effects-disabled':!catchPlacement(live.layouts[live.scene],live.decor.popups.caught)?'no-safe-placement':'');
 if(reason){noteOutput(reason);return routed}
 const scope={instance:serverInstance,revision:rev,writer:liveWriter};
 for(const c of frame.captures??[]){
  if(!c.memberId)continue;
  if(liveCatchReceipts.has(c.memberId)||liveCatchPending.has(c.memberId)){routed.add(c.memberId);continue;}
  const event=cleanCatchEvent({id:c.memberId,kind:'caught',name:c.name,shiny:c.shiny,ball:ballName(c),at:c.at,assumedCaught:c.confirmed!==true,deliveryVersion:DELIVERY_VERSION});
  if(!event)continue;
  const pending=Promise.resolve().then(async()=>{try{
   const subject=artworkSubject({name:c.name,shiny:c.shiny},{observation:{...c,species:c.name},presentation:'party'});
   const popup={...event,...await catchThumbnail(subject)};
   if(!$('kd-live-mode')?.checked||scope.instance!==serverInstance||scope.revision!==rev||outputBlock(runtimeParty))return;
   const response=await platform.request('/api/live-catch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...scope,event:popup}),signal:AbortSignal.timeout(2500)});
   const result=await response.json();
   if(response.ok&&result.accepted){
    queuedLinkCaptures.delete(c.memberId);liveCatchReceipts.add(c.memberId);if(liveCatchReceipts.size>1024)liveCatchReceipts.delete(liveCatchReceipts.values().next().value);
    mirrorLiveCapture(popup,scope);
    noteOutput(result.delivery==='rendered'?null:'admitted',result.delivery||'admitted');
   }else {if([400,422].includes(response.status)||result.reason==='adventure-changed')queuedLinkCaptures.delete(c.memberId);noteOutput(result.reason,'blocked',response.status);}
  }catch{noteOutput('offline','error')}finally{liveCatchPending.delete(c.memberId)}});
  liveCatchPending.set(c.memberId,pending);routed.add(c.memberId);
 }
 return routed;
}
async function sendLiveGameplayEvents(frame){
 const routed=new Set();if(!frame?.events?.length||!$('kd-live-mode')?.checked)return routed;
 const reason=outputBlock(frame);if(reason){noteOutput(reason);return routed}
 const scope={instance:serverInstance,revision:rev,writer:liveWriter};
 for(const source of frame.events){
  const kind=presentationKind(source);if(!kind)continue;
  const rawId=String(source.eventId||source.id||'');if(!rawId||liveCatchReceipts.has('producer:'+rawId))continue;const id=await stableGameplayEventId(rawId),event=cleanCatchEvent({...source,id,kind,deliveryVersion:DELIVERY_VERSION,name:source.name||source.species,at:Number.isSafeInteger(source.at)?source.at:Number.isSafeInteger(source.time)?source.time:Date.now(),image:'',artFrames:1});
  if(!event||event.kind==='caught'||liveCatchReceipts.has(event.id))continue;
  if(gameplayOutbox.enqueue(event,'producer:'+rawId)){routed.add(event.id)}else noteOutput('backpressure','blocked');
 }
 return routed;
}
function mirrorLiveCapture(popup,scope){
 if(document.body.dataset.workspace!=='live'||!online||scope.instance!==serverInstance||scope.revision!==rev)return;
 if(previewMode!=='live'){previewMode='live';preview()}
 previewPopups.update(previewMotionContext());
 traceNote('output.live-catch',{result:previewPopups.push({...popup,fromLive:true})?'queued':'blocked'});
}
function applyRuntimeParty(frame,capture=true){if(draft.conduitLink)return;
 if(frame?.events&&!frame.party&&!frame.slots){sendLiveGameplayEvents(frame);return new Set()}
 const hadRuntime=!!runtimeParty;
 runtimeParty=frame;
 if((frame||hadRuntime)&&document.body.dataset.workspace==='live'){desk?.quick();preview()}
 syncProgramParty();
 if(capture){
  if($('kd-live-mode')?.checked)for(const c of frame?.captures??[])if(c.memberId&&!liveCatchReceipts.has(c.memberId)&&queuedLinkCaptures.size<64)queuedLinkCaptures.set(c.memberId,c);
  pumpLinkCaptures(frame);sendLiveGameplayEvents(frame);
  return new Set([...(frame?.captures??[]).filter(c=>queuedLinkCaptures.has(c.memberId)||liveCatchReceipts.has(c.memberId)).map(c=>c.memberId)]);
 }
}
let programRetryAt=0;
function syncProgramParty(){
 if(!liveOutputCapable)return;
 const now=Date.now(),frame=runtimeParty,scope=serverInstance+':'+rev;
 const eligible=online&&rev>0&&!linkWriteUncertain&&!platform.recoveryBlocked?.()&&!holdingScenes.includes(live.scene);
 if(!eligible){
  if(draft.conduitLink||live.conduitLink)noteConduit({programEligible:false,programAccepted:false});
  if(programSignature||programParty||programArt){
   runtimeSerial++;
   if(programParty)sendRuntimeParty(null);
   if(programArt)sendRuntimeParty(null,'published-art');
   programParty=null;programArt=null;programSignature='';programScope='';preview();
  }
  return;
 }
 const usingConduit=!!(draft.conduitLink||live.conduitLink);
 const nativeParty=usingConduit?currentConduitParty():null;
 const useLive=!!$('kd-live-mode')?.checked&&(usingConduit?!!nativeParty:!outputBlock(frame,true));
 if(usingConduit){noteConduit({programEligible:useLive,...(!useLive?{programAccepted:false}:{})});}

 // A published party can use exact local art without granting permission
 // to send an unsaved roster. Use its published identity/evidence only.
 const byId=new Map(live.party.filter(p=>p.instanceId).map(p=>[p.instanceId,p]));
 const party=useLive?(usingConduit?nativeParty:frame.party.map(p=>{
  const old=byId.get(p.instanceId),same=old&&old.name===p.name&&old.formLabel===p.formLabel&&old.shiny===p.shiny;
  return {...p,image:same?old.image:'',artFrames:same?old.artFrames:1,artSource:''};
 })):live.party;
 const artwork=party.map((p,i)=>{
  if(p.awe||p.image||!p.instanceId||!occupiedPokemon(p))return null;
  const observed=useLive&&!usingConduit&&!frame.limited?frame.slots.find(s=>s.slot===i):null;
  const art=artworkSubject(p,{observation:observed,evidence:linkMember(live,p.instanceId),presentation:'party'});
  return art?.name&&art.name!=='Egg'&&!art.artIdentityUnresolved?art:null;
 });
 const signature=JSON.stringify([!!useLive,party,artwork]);
 const updated=signature!==programSignature||scope!==programScope;
 if(updated){
  programSignature=signature;programScope=scope;programRetryAt=0;
  const next=useLive?party:null;
  const changedScope=!!programArt&&programArt.scope!==scope;
  if(changedScope)programArt=null;
  if(programParty||next){programParty=next;sendRuntimeParty(next);programSent=now;preview()}
 }
 if(now-programSent>=2000){
  if(programParty)sendRuntimeParty(programParty);
  if(programArt)sendRuntimeParty(programArt.rows,'published-art');
  programSent=now;
 }
 if(!artwork.some(Boolean)||(!updated&&now<programRetryAt))return;
 programRetryAt=now+50000;
 const ticket=++runtimeSerial;
 void Promise.all(party.map(async(p,i)=>{
  const image=artwork[i]?await localPartySprite(artwork[i]):'';
  return image?{...p,image,artFrames:1,artSource:''}:p;
 })).then(enriched=>{
  if(ticket!==runtimeSerial||scope!==serverInstance+':'+rev||signature!==programSignature||!online||linkWriteUncertain||platform.recoveryBlocked?.()||holdingScenes.includes(live.scene))return;
  if(useLive&&((usingConduit?JSON.stringify(nativeParty)!==JSON.stringify(currentConduitParty()):outputBlock(runtimeParty,true))||!$('kd-live-mode')?.checked))return;
  const found=enriched.filter((p,i)=>p.image&&!party[i].image).length;
  traceNote('output.party-art',{result:found?'ready':'unknown',received:found});
  if(useLive&&JSON.stringify(programParty)!==JSON.stringify(enriched)){
   programParty=enriched;sendRuntimeParty(enriched);programSent=Date.now();preview();
  }else if(!useLive&&found){
   programArt={scope,rows:enriched};sendRuntimeParty(enriched,'published-art');programSent=Date.now();preview();
  }else if(!useLive&&programArt){
   programArt=null;sendRuntimeParty(null,'published-art');preview();
  }
 }).catch(()=>traceNote('output.party-art',{result:'error'}));
}

function preview(){
 syncOperatorMonitor();
 const mode=previewMode==='live'?'live':'draft',roster=document.body.dataset.workspace==='live'?(mode==='live'?(programParty??programArt?.rows):activePlayParty()):null,state=roster?{...(mode==='live'?live:draft),party:roster}:mode==='live'?live:draft,interactive=mode==='draft'&&document.body.dataset.workspace==='design';
 const artwork=mode==='draft'?state.party.map((p,i)=>roster?playArtworkMember(p,i):linkArtworkMember(p)):[];
 const key=JSON.stringify([artwork.map(privateArtworkKey),mode,state.scene,state.layouts[state.scene],state.layers[state.scene],state.theme,state.decor,state.party,state.creator,state.title,state.game,state.episode,state.note,state.poll,state.encounters,state.shiny,state.milestones,state.spoiler,projectLinkWidget(state),interactive,interactive?selected:'']);
 if(key!==previewKey){renderStage(stage,state,true,selected,state.scene,interactive);
 if(mode==='draft')for(const slot of stage.querySelectorAll('[data-party-slot]')){
  const i=Number(slot.dataset.partySlot),box=slot.querySelector('.projected-placeholder,.empty-mark'),p=state.party[i];
  if(box&&p&&!p.image){const img=privateSpriteElement(artwork[i]);if(img){box.replaceChildren(img);if(box.classList.contains('empty-mark')){box.classList.replace('empty-mark','art-box');box.removeAttribute('aria-hidden')}else box.classList.remove('projected-placeholder');box.dataset.sprite='true';box.removeAttribute('aria-label')}}
 }
 media.attachPreview();capture.attachPreview();previewKey=key}if(!idlePreview)idlePreview=mountIdleMedia(stage,{preview:true});idlePreview.sync();syncStartingMedia(stage,true);syncStartingCountdown(stage,state.startingCountdown);syncCountdownControls();syncStartingControls();
 const previewHasChat=!!stage.querySelector('[data-part="chat"]'),canRehearse=!!audiencePreview&&mode==='draft'&&canPreviewChat()&&previewHasChat;
 rehearseChat.hidden=customizeChat.hidden=!canRehearse;if(!canRehearse)clearChatRehearsal();audiencePreview?.apply();
 scale=fitPreview();positionCatch(wrap,state.layouts[state.scene]);if(previewPopups.active)previewPopups.update(previewMotionContext());document.querySelector('.stage-indicator').textContent=wrap.dataset.operatorMonitor==='game'?'PRIVATE GAME INPUT':mode==='live'?'PUBLISHED REVISION '+rev:roster?'LIVE GAME PARTY · PRIVATE PREVIEW':'EDITING PREVIEW';document.querySelectorAll('[data-preview]').forEach(b=>{b.classList.toggle('active',b.dataset.preview===mode);b.setAttribute('aria-pressed',String(b.dataset.preview===mode))})
}
$('preview-mode').onclick=e=>{const mode=e.target.dataset.preview;if(mode==='draft'||mode==='live'){previewMode=mode;preview()}};
function designOnly(next){const valid=importDesign(next.format==='kappadex-design'?next:exportDesign(next));rememberLayout();draft.layouts=valid.layouts;draft.layers=valid.layers;draft.theme=valid.theme;draft.decor=valid.decor;controls();identity();desk.sync();changed();persist()}
function downloadJson(value,name){const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('template-export').onclick=()=>downloadJson(exportDesign(draft),'kappadex-design.json');
$('template-import').onclick=()=>$('template-file').click();
$('template-file').onchange=async e=>{const file=e.target.files[0];try{if(!file)return;if(file.size>1000000)throw Error('Design template exceeds 1 MB');const next=importDesign(JSON.parse(await file.text()));if(confirm('Apply this design to your current draft? Adventure data stays unchanged.'))designOnly(next)}catch(err){toast(err.message)}finally{e.target.value=''}};

function changed(){traceNote('draft.changed',{dirty:true,online});draftSavePending=true;for(const p of draft.party){if(occupiedPokemon(p)&&!p.instanceId)p.instanceId=crypto.randomUUID();if(!occupiedPokemon(p))p.instanceId=''}desk?.quick();archive();renderPC();dirty=JSON.stringify(draft)!==JSON.stringify(live);if(!dirty){base=rev;baseFingerprint=liveFingerprint}status();preview();clearTimeout(saveTimer);saveTimer=setTimeout((ctx=>()=>withinTrace(ctx,persist))(traceContext()),150)}
function renderSceneChoices(){const root=$('scenes'),focus=document.activeElement?.dataset.scene;root.replaceChildren();for(const key of scenes){const button=document.createElement('button');button.type='button';button.dataset.scene=key;button.className=key===draft.scene?'active':'';button.setAttribute('aria-pressed',String(key===draft.scene));const map=document.createElement('span');map.className='kd-scene-map';map.setAttribute('aria-hidden','true');for(const part of draft.layers[key]){const r=draft.layouts[key][part];if(!r.visible)continue;const box=document.createElement('span');box.dataset.region=part;for(const [k,v] of [['left',r.x/1920],['top',r.y/1080],['width',r.w/1920],['height',r.h/1080]])box.style[k]=100*v+'%';map.append(box)}const label=document.createElement('span');label.textContent=labels[key];button.append(map,label);root.append(button)}if(focus)root.querySelector('[data-scene="'+focus+'"]')?.focus({preventScroll:true})}
function controls(){const r=draft.layouts[draft.scene][selected];const overlaps=layoutOverlaps(draft.layouts[draft.scene]);$("layout-warning").hidden=!overlaps.length;$("layout-warning").textContent=overlaps.length?"Overlapping regions: "+overlaps.map(pair=>pair.map(k=>labels[k]).join(" / ")).join(" · ")+". Check capture visibility.":"";$('live-scenes').innerHTML=scenes.map(k=>'<button type="button" data-live-scene="'+k+'" aria-pressed="'+String(draft.scene===k)+'" class="'+(draft.scene===k?'active':'')+'">'+labels[k]+'</button>').join('');$('scene-safety').hidden=!['starting','intermission','ending'].includes(draft.scene);$('scene-safety').textContent='Holding screens hide game and camera. Authorized local gameplay audio resumes when you return to gameplay. OBS audio is controlled separately.';renderSceneChoices();$('parts').innerHTML=draft.layers[draft.scene].slice().reverse().map(k=>'<label><input type="checkbox" data-visible="'+k+'" '+(draft.layouts[draft.scene][k].visible?'checked':'')+'><button data-part-select="'+k+'" class="'+(selected===k?'active':'')+'">'+labels[k]+'</button></label>').join('');$('coords').innerHTML=['x','y','w','h'].map(k=>'<label>'+k.toUpperCase()+'<input type="number" data-coordinate="'+k+'" value="'+r[k]+'"></label>').join('');$('url').value=platform.outputUrl(draft.scene);$('lock-position').checked=layerLocked();for(const el of document.querySelectorAll('#coords input,#align-tools button'))el.disabled=layerLocked();for(const el of $('parts').querySelectorAll('[data-part-select]')){el.setAttribute('aria-pressed',String(el.dataset.partSelect===selected));if(positionLocks.has(draft.scene+':'+el.dataset.partSelect))el.textContent+=' · Locked'}}
function syncConduitVocabulary(){
 const awe=draft.game===AWE_GAME;
 document.body.dataset.gameProfile=awe?'awentities':'pokemon';
 const sub=(selector,text)=>{const el=document.querySelector(selector);if(el)el.textContent=text};
 const heading=document.querySelector('#live-party-panel .heading h3');if(heading){const node=[...heading.childNodes].find(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim());if(node)node.textContent=awe?' Active entities':' Your Pokémon party'}
 sub('#kd-fast-pc',awe?'Containment':'PC');
 sub('#kd-collection-overview .heading h3',awe?'Discovered entities':'Discovered Pokémon');
 const search=document.querySelector('#kd-collection-search');if(search)search.placeholder=awe?'Entity or affinity':'Name, form or shiny';
 const quick=document.getElementById('quick-start');
 if(quick&&!document.getElementById('kd-awe-capture-auto')){
  const auto=document.createElement('div');auto.id='kd-awe-capture-auto';auto.className='kd-conduit-panel';auto.hidden=true;
  const label=document.createElement('h4');label.textContent='Binding & resonance';const msg=document.createElement('p');msg.textContent='Bind, evolve or exchange specimens in AWEntities. Your party, containment and original artwork synchronize automatically. No manual import is needed.';
  const button=document.createElement('button');button.type='button';button.textContent='Manage AWEntities connection';button.onclick=openLinkSetup;auto.append(label,msg,button);quick.prepend(auto);
 }
 const auto=document.getElementById('kd-awe-capture-auto');if(auto)auto.hidden=!awe;
 sub('#quick-start .quick-start-heading strong',awe?'Committed acquisitions':'Record a capture');

}
function identity(){syncConduitVocabulary();for(const k of ['creator','title','game','episode','note'])$(k).value=draft[k];$('spoiler').checked=draft.spoiler;for(const [id,key] of [['kd-link-widget-enable','enabled'],['kd-link-widget-badges','badges'],['kd-link-widget-dex','dex'],['kd-link-widget-location','location']])$(id).checked=draft.linkWidget?.[key]===true;$('themes').innerHTML=Object.keys(themes).map(k=>'<button data-theme="'+k+'">'+(k==="emerald-signal"?"Emerald Signal · Default":k)+'</button>').join('');$('colors').innerHTML=['accent','background','surface','foreground'].map(k=>'<label>'+k+'<input type="color" data-color="'+k+'" value="'+draft.theme[k]+'"></label>').join('')}
let archiveFingerprint='',discoveryLimit=100,discoveryView=null;
function renderDiscoveries(){const root=$('discovery-grid'),q=$('kd-collection-search').value,view=discoveryView||livingDex(draft),matches=filterCollection(view.entries,q,$('kd-collection-filter').value);root.replaceChildren();
 const info=document.createElement('p');info.className='empty-state';info.textContent=matches.length+' matching recorded labels · '+view.entries.length+' total · completion unknown (no verified species catalog). Encounter and acquisition records are separate.'+(view.duplicateEventIds?' Repeated event IDs: '+view.duplicateEventIds+'; conflicting IDs excluded: '+view.conflictingEventIds+'.':'');root.append(info);
 for(const r of matches.slice(0,discoveryLimit)){const item=document.createElement('article');item.className='discovery-card';item.dataset.adventureTone=r.shinyRecorded?'shiny':r.pending?'pending':r.party||r.pc?'owned':r.archived?'archived':'recorded';const art=document.createElement('div');art.className='discovery-art';const im=privateSpriteElement(r.image?{image:r.image}:linkArtworkMember(r.artSample));if(im){if(r.image&&r.artFrames===2){const clip=document.createElement('span');clip.className='discovery-strip-window';im.className='strip';clip.append(im);art.append(clip)}else art.append(im)}else{const mark=document.createElement('span');const egg=r.key==='egg';mark.textContent=egg?'◕':'◉';mark.setAttribute('role','img');mark.setAttribute('aria-label',egg?'Egg, species hidden':'Sprite unavailable');mark.title=egg?'Egg · species hidden':'No verified sprite available';art.append(mark)}const title=document.createElement('strong');title.textContent=r.name;const sub=document.createElement('small');sub.textContent=[r.party?'Party '+r.party:'',r.pc?'PC '+r.pc:'',r.pending?'Pending '+r.pending:'',r.archived?'Archived '+r.archived:'',r.encounters+' encounter records',r.encounterCaught+' marked caught',r.acquisitions+' acquisition events',r.evolutionsInto?'Evolved into '+r.evolutionsInto:'',r.evolutionsFrom?'Evolved from '+r.evolutionsFrom:'',r.shinyRecorded?'Shiny recorded':'',...r.forms.map(f=>f.label+' · '+f.current+' current'+(f.shiny?' · '+f.shiny+' shiny':'')),r.unknownFormEvidence?'Some form evidence unknown':''].filter(Boolean).join(' · ');const chips=document.createElement('div');chips.className='kd-collection-chips';for(const [text,tone] of [[r.party?'Party '+r.party:'','party'],[r.pc?'PC '+r.pc:'','pc'],[r.pending?'Pending '+r.pending:'','pending'],[r.shinyRecorded?'Shiny evidence':'','shiny'],[r.archived?'Archived '+r.archived:'','archived']]){if(text){const chip=document.createElement('span');chip.textContent=text;chip.dataset.tone=tone;chips.append(chip)}}const disclosure=document.createElement('details');const heading=document.createElement('summary');heading.textContent=r.encounters+' encounter records · details';disclosure.append(heading,sub);item.append(art,title,chips,disclosure);root.append(item)}
 if(matches.length>discoveryLimit){const more=document.createElement('button');more.type='button';more.textContent='Show 100 more ('+(matches.length-discoveryLimit)+' remaining)';more.onclick=()=>{discoveryLimit+=100;renderDiscoveries();root.querySelector('button')?.focus()};root.append(more)}
 if(!matches.length){const empty=document.createElement('p');empty.className='empty-state';empty.textContent='No matching recorded Pokémon.';root.append(empty)}}
function renderEncounterStatistics(){const metrics=$('archive-metrics');let panel=$('kd-encounter-statistics');if(!panel){panel=document.createElement('details');panel.id='kd-encounter-statistics';metrics.after(panel)}const stats=encounterStatistics(draft);panel.replaceChildren();const heading=document.createElement('summary');heading.textContent='Encounter statistics · '+stats.records+' records';panel.append(heading);const total=document.createElement('p');total.textContent=Object.entries(stats.outcomes).map(([k,v])=>k+' '+v).join(' · ')+(stats.unknown?' · Unknown '+stats.unknown:'')+' · '+stats.acquisitions+' separate acquisition events. No inferred individual links.';panel.append(total);for(const [label,rows] of [['By recorded area',stats.areas],['By recorded species',stats.species]]){const h=document.createElement('h4');h.textContent=label;panel.append(h);const list=document.createElement('ul');for(const r of rows){const item=document.createElement('li');item.textContent=(r.label||'Unknown')+' · '+r.total+' records · '+Object.entries(r.outcomes).filter(([,v])=>v).map(([k,v])=>k+' '+v).join(' · ')+(r.unknown?' · Unknown '+r.unknown:'');list.append(item)}panel.append(list)}}
function renderLinkContext(){
 $('kd-rejuv-link')?.dispatchEvent(new Event('kd-link-refresh'));
 const current=lastLinkObservation(draft),summary=$('kd-link-summary'),play=$('kd-link-play-summary');if(!summary||!play)return;
 const loc=current?(current.location||(current.mapId===null?'Location unknown':'Map '+current.mapId)):'Unknown';
 play.textContent=current?'Last accepted save '+(current.saveCount??'unknown')+' · '+loc+' · '+new Date(current.at).toLocaleString()+' (not live telemetry)':'Game Link not yet applied · manual play available';
 if(draft.conduitLink){play.textContent='Native CONDUIT · '+draft.party.filter(p=>p.instanceId).length+' active · '+draft.pc.length+' contained';summary.textContent='AWEntities · last committed location: '+(draft.conduitLink.location||'Unknown');return}
 summary.replaceChildren();if(!current){summary.textContent='Connect a local game save to enrich the adventure. Manual records remain independent.';return;}
 const title=document.createElement('strong');title.textContent='Last accepted game observation';const line=document.createElement('p');line.textContent=play.textContent;summary.append(title,line);
 const facts=[['Save Dex seen',current.seen],['Save Dex owned',current.owned],['Save shiny species',current.shiny],['Badges observed',current.badges],['Active quests',current.questsActive],['Completed quests',current.questsCompleted]];
 const metrics=document.createElement('div');metrics.className='kd-link-facts';for(const [name,value] of facts){const cell=document.createElement('div'),n=document.createElement('strong'),label=document.createElement('small');n.textContent=value??'Unknown';label.textContent=name;cell.append(n,label);metrics.append(cell)}summary.append(metrics);
 const places=new Map();for(const row of draft.linkEvidence.history){const label=row.location||(row.mapId===null?'Location unknown':'Map '+row.mapId);places.set(label,(places.get(label)||0)+1)}
 const list=document.createElement('p');list.textContent='Observed locations: '+[...places].map(([name,count])=>name+' ('+count+' saves)').join(' · ');summary.append(list);const caveat=document.createElement('small');caveat.textContent='These are save-derived observations, separate from recorded captures and encounters. No completion denominator or gameplay event time is inferred.';summary.append(caveat);
}
function openLinkSetup(){desk.tab('adventure');const conduit=$('kd-conduit');if(draft.conduitLink||draft.game===AWE_GAME||conduit?.dataset.connected==='true'||conduit?.dataset.detected==='true'){conduit?.scrollIntoView({block:'start'});$('kd-conduit-connect')?.focus({preventScroll:true});return}const panel=$('kd-rejuv-link');if(panel)panel.open=true;const host=$('kd-link-host');if(host){host.scrollIntoView({block:'start'});$('kd-conduit-connect')?.focus({preventScroll:true})}}
function renderLegacy(){const root=$('kd-link-legacy');if(!root)return;root.replaceChildren();for(const h of draft.hallOfFame||[]){const section=document.createElement('section'),title=document.createElement('strong'),detail=document.createElement('p');title.textContent=h.title+' · '+new Date(h.at).toLocaleString();detail.textContent=h.game+' · '+h.party.filter(occupiedPokemon).map(p=>(p.nickname||p.name)+(p.level?' Lv. '+p.level:'')).join(' · ');section.append(title,detail);root.append(section)}if(!draft.hallOfFame?.length){const p=document.createElement('p');p.textContent='No completion team recorded. A game ending is never inferred from save statistics.';root.append(p)}const archived=document.createElement('p');archived.textContent=(draft.archivedPokemon?.length||0)+' archived individuals retained in the Pokémon inspector.';root.append(archived);}
function renderCreatorExperience(){const view=creatorExperience(draft),facts=$('kd-journey-facts'),recent=$('kd-journey-recent'),suggestions=$('kd-recent-captures');facts.replaceChildren();for(const [number,name] of [[view.badges,'Recorded badges'],[view.milestones,'Milestones'],[view.sessions,'Play sessions']]){const card=document.createElement('div'),value=document.createElement('strong'),label=document.createElement('small');value.textContent=number;label.textContent=name;card.append(value,label);facts.append(card)}if(view.activeSession){const current=document.createElement('p');current.textContent='Active session: '+view.activeSession;facts.append(current)}recent.replaceChildren();if(!view.memories.length){const p=document.createElement('p');p.className='empty-state';p.textContent='Your recorded acquisitions, evolutions and milestones will appear here.';recent.append(p)}for(const row of view.memories){const article=document.createElement('article'),title=document.createElement('strong'),meta=document.createElement('small');title.textContent=row.title;meta.textContent=[row.at&&Number.isFinite(Date.parse(row.at))?new Date(row.at).toLocaleDateString():'Date unknown',row.detail].filter(Boolean).join(' · ');article.dataset.category=row.category;article.append(title,meta);recent.append(article)}if(!suggestions)return;suggestions.replaceChildren();for(const row of view.recent){const b=document.createElement('button');b.type='button';b.textContent=row.name+(row.ball?' · '+row.ball:'');b.dataset.recentCapture='true';b.title='Fill capture fields only — no acquisition recorded';b.onclick=()=>{const input=$('quick-species'),ball=$('kd-capture-ball');if(input.disabled||ball.disabled)return;input.value=row.name;input.dispatchEvent(new Event('input',{bubbles:true}));if(row.ball&&[...ball.options].some(o=>o.value===row.ball))ball.value=row.ball;input.focus()};suggestions.append(b)}$('kd-recent-capture-panel').hidden=!view.recent.length;}
function archive(){renderLinkContext();renderLegacy();const root=$('archive-metrics'),fingerprint=JSON.stringify([draft.journal,draft.title,draft.game,draft.episode,draft.party,draft.pc,draft.pendingCaptures,draft.encounterLog,draft.adventureEvents,draft.linkEvidence,draft.archivedPokemon,draft.hallOfFame,draft.adventureSessions,draft.adventureMilestones]);if(fingerprint===archiveFingerprint){filterArchive();return}archiveFingerprint=fingerprint;renderSessions();renderMilestones();renderCreatorExperience();discoveryView=livingDex(draft);const summary=archiveSummary(draft,discoveryView);$('archive-title').textContent=draft.title||'Your adventure';$('archive-subtitle').textContent=(draft.game||'Adventure')+' · Episode '+draft.episode+' · Private';renderDiscoveries();root.replaceChildren();for(const [key,value] of Object.entries(summary)){const cell=document.createElement('div'),n=document.createElement('strong'),label=document.createElement('small');n.textContent=value;label.textContent=({discovered:'Discovered species',caught:'Caught encounters',missed:'Missed encounters',deaths:'Recorded deaths',notes:'Journal notes',captures:'Recorded captures',stored:'In PC',owned:'Owned individuals'})[key]||key;cell.dataset.metric=key;cell.append(n,label);root.append(cell)}renderEncounterStatistics();filterArchive()}
function filterArchive(){const q=$('archive-search').value.trim().toLowerCase();for(const row of document.querySelectorAll(' #journal .journal-item,#encounter-log .log-row'))row.hidden=!!q&&!row.textContent.toLowerCase().includes(q)}
$('archive-search').oninput=()=>{$('kd-collection-search').value=$('archive-search').value;discoveryLimit=100;renderDiscoveries();filterArchive()};
for(const id of ['kd-collection-search','kd-collection-filter'])$(id).addEventListener(id==='kd-collection-search'?'input':'change',()=>{discoveryLimit=100;renderDiscoveries()});
$('kd-journey-timeline').onclick=()=>{const el=$('kd-timeline-category');el?.scrollIntoView({block:'center'});el?.focus({preventScroll:true})};
$('challenge-rules').oninput=e=>{draft.challengeRules=e.target.value;changed()};
mountLinkTools({root:$('kd-link-tools'),getParty:()=>draft.party});
$('archive-export').onclick=()=>{try{downloadJson(exportAdventureRecap(draft),'kappadex-private-recap.json')}catch(e){toast(e.message)}};
$('align-tools').onclick=e=>{const k=e.target.dataset.align;if(!k||layerLocked())return;const r=draft.layouts[draft.scene][selected],patches={left:{x:0},center:{x:(1920-r.w)/2},right:{x:1920-r.w},top:{y:0},middle:{y:(1080-r.h)/2},bottom:{y:1080-r.h}};rememberLayout();draft.layouts[draft.scene][selected]=editRect(r,patches[k]);controls();changed()};
for(const [id,delta] of [['layer-back',-1],['layer-front',1]])$(id).onclick=()=>{rememberLayout();draft.layers[draft.scene]=moveLayer(draft.layers[draft.scene],selected,delta);controls();changed()};
wrap.addEventListener('keydown',e=>{if(e.target!==wrap||layerLocked()||previewMode==='live'||document.body.dataset.workspace!=='design'||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const r=draft.layouts[draft.scene][selected],n=e.shiftKey?10:1;rememberLayout();draft.layouts[draft.scene][selected]=editRect(r,{x:r.x+(e.key==='ArrowLeft'?-n:e.key==='ArrowRight'?n:0),y:r.y+(e.key==='ArrowUp'?-n:e.key==='ArrowDown'?n:0)});controls();changed()});
function counters(){$('counters').innerHTML=['encounters','shiny','milestones'].map(k=>'<div class="counter"><small>'+k+'</small><div><button data-count="'+k+'" data-delta="-1" aria-label="Decrease '+k+'">−</button><output>'+draft[k]+'</output><button data-count="'+k+'" data-delta="1" aria-label="Increase '+k+'">+</button></div></div>').join('')}
function journal(){$('journal').innerHTML=draft.journal.map((j,i)=>'<div class="journal-item"><div>'+safe(j.text)+'<br><small>'+safe(j.at)+'</small></div><button data-remove="'+i+'">Delete</button></div>').join('')||'<p>No discoveries yet.</p>'}
function vitalFields(p){const hp=p.hp??'';return '<div class="party-vitals"><div class="vital-heading"><strong>Health</strong><span data-hp-readout>'+ (hp===''?'Not set':hp+'%')+'</span></div><div class="hp-controls"><input type="range" min="0" max="100" value="'+(hp===''?100:hp)+'" data-field="hp" aria-label="HP percentage slider"><input type="number" min="0" max="100" value="'+hp+'" data-field="hp" aria-label="HP percentage" placeholder="—"></div><div class="hp-presets">'+[['100','Full'],['50','½'],['25','¼'],['0','0 HP'],['unknown','Unknown']].map(([k,v])=>'<button type="button" data-action="hp-'+k+'">'+v+'</button>').join('')+'</div><label>Capture ball<select data-field="ball">'+balls.map(b=>'<option '+(b===p.ball?'selected':'')+'>'+safe(b)+'</option>').join('')+'</select></label><label data-custom-ball '+(p.ball==='Custom'?'':'hidden')+'>Custom ball name<input data-field="ballLabel" maxlength="32" value="'+safe(p.ballLabel||'')+'" placeholder="e.g. Aevian Ball"></label><button type="button" class="catch-action" data-action="caught" '+(!p.name?'disabled':'')+'>Replay capture announcement</button><small>HP is manually tracked as a percentage. Catch announcements do not change encounter counts or journal entries.</small></div>'}
function syncVitals(row,p,source){for(const el of row.querySelectorAll('[data-field=hp]'))if(el!==source)el.value=p.hp??(el.type==='range'?100:'');row.querySelector('[data-hp-readout]').textContent=p.hp===null?'Not set':p.hp+'%';row.querySelector('[data-field=status]').value=p.status;row.querySelector('[data-field=ball]').value=p.ball;row.querySelector('[data-custom-ball]').hidden=p.ball!=='Custom';row.querySelector('[data-action=caught]').disabled=!p.name}
function party(open=[]){if(open.length)activeSlot=open[0];$('edit-slot').value=String(activeSlot);$('party').innerHTML=draft.party.map((p,i)=>'<details class="party-card" data-slot="'+i+'" '+(i===activeSlot?'open':'hidden')+'><summary>'+'<span data-summary="'+i+'">'+(i+1)+' · '+safe(privateSpeciesLabel(p))+'</span></summary><div class="fields">'+['name','nickname','level'].map(k=>'<label>'+k+'<input data-field="'+k+'" value="'+safe(p[k])+'" maxlength="'+({name:48,nickname:40,level:12}[k])+'"></label>').join('')+'<label>Status<select data-field="status">'+statuses.map(s=>'<option '+(s===p.status?'selected':'')+'>'+s+'</option>').join('')+'</select></label></div>'+vitalFields(p)+'<p>'+safe(p.artSource||'No artwork selected')+'</p><label><input type="checkbox" data-shiny '+(p.shiny?'checked':'')+'> Shiny Pokémon (manual label)</label><label>Form label<input data-form-label maxlength="60" value="'+safe(p.formLabel)+'"></label><label>Import local image / two-frame strip<input type="file" data-image accept="image/png,image/jpeg,image/webp,image/gif"></label><label><input type="checkbox" data-frames '+(p.artFrames===2?'checked':'')+'> Two equal horizontal animation frames</label><div class="actions"><button data-action="pick">Search Pokémon</button><button data-action="level-up" aria-label="Increase level">Lv +</button><button data-action="level-down" aria-label="Decrease level">Lv −</button><button data-action="faint">'+(p.status==='Fainted'?'Revive':'Faint')+'</button><button data-action="up" '+(i===0?'disabled':'')+'>↑</button><button data-action="down" '+(i===5?'disabled':'')+'>↓</button><button data-action="remove">Remove art</button><button data-action="clear">Clear</button></div></details>').join('');[...$('party').querySelectorAll('details > summary')].forEach((node,i)=>{const img=privateSpriteElement(linkArtworkMember(draft.party[i]));if(img)node.prepend(img)});desk?.quick()}
$('edit-slot').onchange=e=>{activeSlot=Number(e.target.value);$('slot').value=e.target.value;assignmentToken++;party([activeSlot])};
function all(preserveHistory=false){if(!preserveHistory){positionLocks.clear();resetUndo();layoutHistory.clear();layoutButtons()}assignmentToken++;controls();identity();counters();journal();party();preview();status();desk?.sync();renderPC();$("challenge-rules").value=draft.challengeRules;archive()}
function apply(data,force=false){live=cleanState(data.state);pendingCatchEvents=restorePendingCatches(draft,pendingCatchEvents.map(e=>e.id),live);serverInstance=data.instance||'';liveFingerprint=fingerprint(live);rev=data.revision;if(dirty)baseFingerprint=reconcilePCBaseFingerprint(live,{base,revision:rev,baseFingerprint});online=true;if(force||!dirty){pendingCatchEvents=[];draft=clone(live);base=rev;baseFingerprint=liveFingerprint;dirty=false;all();persist()}else{if(JSON.stringify(draft)===JSON.stringify(live)){base=rev;baseFingerprint=liveFingerprint;dirty=false}status();preview();persist()}mirrorPublished();syncProgramParty()}
async function fetchState(){const r=await platform.request('/api/state',{cache:'no-store',signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error('Local server unavailable');return r.json()}
async function init(){
 try{const saved=platform.loadDraft(fingerprint);if(saved?.dirty){draft=cleanState(saved.draft);pendingCatchEvents=restorePendingCatches(draft,saved.pendingCatchIds);base=Number.isSafeInteger(saved.baseRevision)?saved.baseRevision:-1;baseFingerprint=typeof saved.baseFingerprint==='string'?saved.baseFingerprint:'';dirty=true}}catch(e){storageFailed=true;toast(e.message)}
 try{const data=await fetchState();apply(data);all()}catch(e){all();toast('Offline: saved draft retained. '+e.message)}
 $('kd-rejuv-link')?.dispatchEvent(new Event('kd-link-draft-loaded'));
 void warmHoldingPresets(['starting-soon','be-right-back'].filter(k=>k==='starting-soon'?draft.decor.startingMedia||live.decor.startingMedia:draft.decor.intermissionMedia||live.decor.intermissionMedia));
 const events=platform.events();events.onopen=()=>{traceNote('output.state',{result:'connected'});resetPublishedPreview();online=false;audiencePreview?.clear();status()};events.onerror=()=>{traceNote('output.error',{result:'disconnected'});resetPublishedPreview();online=false;audiencePreview?.clear();status()};events.onmessage=e=>{try{const d=JSON.parse(e.data);if(busy){pendingLive=d}else if(!online||d.instance!==serverInstance||d.revision!==rev)apply(d)}catch(err){toast(err.message)}};await search('')
}
$('save-draft').onclick=()=>{clearTimeout(saveTimer);if(persist())toast('Draft saved locally. Published output unchanged.');else toast('Could not save draft. Export a backup before closing.');};
$('publish-settings').onclick=()=>$('publish').click();
$('open-saves').onclick=()=>desk.tab('project');
async function publishGraphics(automatic=null){if(linkWriteUncertain||platform.recoveryBlocked?.()){traceNote('draft.blocked',{result:'blocked',recovery:true});return toast('Recover the original saved draft before publishing.');}if(busy||!online||automatic&&!automatic.allowed())return false;busy=true;status();try{
 // Resolve against a fresh revision, never an unreviewed stale snapshot.
 // No live replacement or event replay without explicit operator action.
 const fresh=await fetchState();
 if(automatic&&(!automatic.allowed()||fresh.revision!==automatic.revision||(fresh.instance||'')!==automatic.instance||fingerprint(cleanState(fresh.state))!==automatic.fingerprint))return false;
 if(fresh.revision!==rev||(fresh.instance||'')!==serverInstance||fingerprint(cleanState(fresh.state))!==liveFingerprint)apply(fresh);
 if(!previousPublished)previousPublished=publishedSnapshot();
 if(conflictNow()){
  if(automatic)return false;
  if(!confirm('The published output changed after this draft was saved. Publish your CURRENT draft and replace the older published output? Your current party and edits will be preserved. Cancel to keep both versions unchanged.'))return;
  // Save a copy of the current draft before explicitly rebasing. Preserve revision CAS.
  if(!persist())throw Error('Draft backup required before resolving conflict. Export your project first.');
  base=rev;baseFingerprint=liveFingerprint;
 }
 const submitted=clone(draft),normalized=cleanState(submitted),pendingAtPublish=[...pendingCatchEvents],authorized=normalized.decor.catchAlerts&&!holdingScenes.includes(normalized.scene)?cleanCatchBatch(pendingAtPublish).filter(e=>normalized.decor.popups[popupKind(e)].enabled).map(e=>({...e,at:Date.now()})):[];normalized.catchBatch=normalized.decor.catchAlerts?(authorized.length?authorized:live.catchBatch):[];normalized.catchEvent=normalized.decor.catchAlerts?(authorized.at(-1)||live.catchEvent):null;const r=await platform.request('/api/state',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({state:normalized,revision:base})});const d=await r.json();if(!r.ok)throw Error(d.error);live=cleanState(d.state);if(adventureHistoryDirty)resetUndo();const sentIds=new Set(pendingAtPublish.map(e=>e.id));pendingCatchEvents=pendingCatchEvents.filter(e=>!sentIds.has(e.id));serverInstance=d.instance||'';liveFingerprint=fingerprint(live);rev=base=d.revision;baseFingerprint=liveFingerprint;if(JSON.stringify(draft)===JSON.stringify(submitted)){draft=clone(live);all(true)}dirty=JSON.stringify(draft)!==JSON.stringify(live);preview();mirrorPublished();syncProgramParty();persist();desk?.profiles();toast(platform.publishedLabel);return automatic?(automatic.ids||[automatic.id]).every(id=>authorized.some(e=>e.id===id)&&[live.catchEvent,...live.catchBatch].some(e=>e?.id===id)):true}catch(e){toast(e.message);try{apply(await fetchState())}catch{online=false}}finally{busy=false;if(pendingLive&&(pendingLive.instance!==serverInstance||pendingLive.revision>rev||!online))apply(pendingLive);pendingLive=null;status();preview()}}
$('publish').onclick=()=>publishGraphics();
function syncStartingControls(){
 const panel=$('starting-media-quick');panel.hidden=!['starting','intermission'].includes(draft.scene);const brb=draft.scene==='intermission';$('starting-media-legend').textContent=(brb?'Be Right Back':'Starting Soon')+' animation & music';$('starting-media-file-label').textContent=brb?'Install the Glyph scene WebM':'Install the Hark scene WebM';
 const state=stage.dataset.scene===draft.scene?stage.dataset.startingState||'off':'off',audio=stage.dataset.scene===draft.scene?stage.dataset.startingAudio||'off':'off';
 $('starting-media-feedback').textContent=({off:'Select the draft holding scene to preview its media.',disabled:'Scene media disabled. Enable the built-in preset below.',missing:'Built-in media unavailable. Reload or install a local override.',loading:'Loading scene media · attempt '+(stage.dataset.startingAttempt||'1')+'…',retrying:stage.dataset.startingError||'Retrying scene media…',error:'Scene media could not play. '+(stage.dataset.startingError||'Retry the built-in preset.'),playing:audio==='on'?'Animation playing · preview music on':audio==='blocked'?'Browser blocked sound · click Listen to music':'Animation playing · preview music muted'})[state]||state;
 if(state==='playing')$('starting-media-feedback').textContent+=' · '+(stage.dataset.startingSource==='local'?'Local override':'Verified bundled preset')+(stage.dataset.startingError?' · '+stage.dataset.startingError:'');
 const listen=$('starting-media-listen');listen.disabled=state!=='playing';listen.textContent=audio==='on'?'Mute preview music':'Listen to music';
}
stage.addEventListener('kd-starting-media-status',syncStartingControls);
$('starting-media-listen').onclick=()=>void setStartingAudio(stage,stage.dataset.startingAudio!=='on');
$('starting-media-retry').onclick=()=>refreshStartingMedia(stage,true);
function syncCountdownControls(){
 const c=draft.startingCountdown;const panel=$('starting-countdown-controls');panel.hidden=draft.scene!=='starting';const input=$('starting-countdown-duration');
 if(document.activeElement!==input)input.value=String(c.durationSeconds/60);
 $('starting-countdown-draft').textContent=c.visible?(c.deadline?'Running or elapsed · publish to synchronize':'Paused · publish to synchronize'):'Hidden · start or reset to show';
 $('starting-countdown-send').disabled=!online||busy||platform.recoveryBlocked?.()===true;
}
function countdownAction(action){
 try{draft.startingCountdown=editStartingCountdown(draft.startingCountdown,action,undefined,Date.now());previewMode='draft';changed();persist()}catch(e){toast(e.message)}
}
$('starting-countdown-duration').onchange=e=>{try{const seconds=Math.round(Number(e.target.value)*60);if(!e.target.value||!Number.isFinite(seconds))throw Error('Enter a countdown duration.');draft.startingCountdown=editStartingCountdown(draft.startingCountdown,'duration',seconds);previewMode='draft';changed();persist()}catch(e){toast(e.message);e.target.value=String(draft.startingCountdown.durationSeconds/60)}};
for(const action of ['start','pause','reset','hide'])$('starting-countdown-'+action).onclick=()=>countdownAction(action);
$('starting-countdown-send').onclick=()=>{if(draft.scene!=='starting'||!online||busy||platform.recoveryBlocked?.())return;countdownAction('start');$('publish').click()};
function selectScene(k){if(!scenes.includes(k)||draft.scene===k)return;draft.scene=k;previewMode='draft';selected=['starting','intermission','ending'].includes(k)?'header':'camera';controls();changed();toast(labels[k]+' selected in draft. Publish when ready.')}
$('scenes').onclick=e=>selectScene(e.target.closest('[data-scene]')?.dataset.scene);$('live-scenes').onclick=e=>selectScene(e.target.closest('[data-live-scene]')?.dataset.liveScene);
$('parts').onclick=e=>{const k=e.target.closest('[data-part-select]')?.dataset.partSelect;if(k){selected=k;controls();preview()}};
$('parts').onchange=e=>{const k=e.target.dataset.visible;if(k){rememberLayout();draft.layouts[draft.scene][k].visible=e.target.checked;controls();changed()}};
$('coords').onchange=e=>{const k=e.target.dataset.coordinate;if(k&&!layerLocked()){const r=draft.layouts[draft.scene][selected];rememberLayout();draft.layouts[draft.scene][selected]=editRect(r,{[k]:Number(e.target.value)},{lock:$('lock-ratio').checked});controls();changed()}};
$('reset-layout').onclick=()=>{if(confirm('Reset this scene?')){rememberLayout();draft.layouts[draft.scene]=preset(draft.scene,draft.theme.style);draft.layers[draft.scene]=Object.keys(draft.layouts[draft.scene]);controls();changed()}};
wrap.addEventListener('pointerdown',e=>{if(previewMode==='live'||document.body.dataset.workspace!=='design')return;const b=e.target.closest('[data-part]'),handle=e.target.closest('[data-drag]');if(!b)return;selected=b.dataset.part;controls();if(layerLocked()){preview();return}if(!handle){preview();return}e.preventDefault();rememberLayout();drag={id:e.pointerId,part:selected,scene:draft.scene,type:handle.dataset.drag,x:e.clientX,y:e.clientY,origin:{...draft.layouts[draft.scene][selected]},scale};wrap.setPointerCapture(e.pointerId)});
// Snap to visible neighbours in canvas coordinates. Alt temporarily frees both axes.
function studioDragRect(a,dx,dy,free){
 const moving=drag.type==='move';
 const patch=moving?{x:a.x+dx,y:a.y+dy}:{w:Math.min(1920-a.x,a.w+dx),h:Math.min(1080-a.y,a.h+dy)};
 const lock=$('lock-ratio').checked;
 if(free)return editRect(a,patch,{lock});
 const rect=geometry(a,patch);
 if(!$('snap-grid').checked||!moving)return rect;
 const peers=Object.entries(draft.layouts[drag.scene]).filter(([key,r])=>key!==drag.part&&r.visible).map(([,r])=>r);
 for(const [axis,size,max] of [['x','w',1920],['y','h',1080]]){
  const anchors=[0,max/2,max];
  for(const peer of peers)anchors.push(peer[axis],peer[axis]+peer[size]/2,peer[axis]+peer[size]);
  let best=Math.min(12,5/drag.scale);
  for(const offset of [0,a[size]/2,a[size]])for(const anchor of anchors){
   const v=Math.round(anchor-offset),gap=Math.abs(v-patch[axis]);
   if(v>=0&&v+a[size]<=max&&gap<best){rect[axis]=v;best=gap}
  }
 }
 return rect;
}
$('snap-grid').parentElement.title='Snap moves to grid, canvas and visible layers. Hold Alt while dragging for free placement.';
const readout=document.createElement('output');
readout.className='kd-geometry';readout.hidden=true;wrap.append(readout);
wrap.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const a=drag.origin,dx=(e.clientX-drag.x)/drag.scale,dy=(e.clientY-drag.y)/drag.scale;draft.layouts[drag.scene][drag.part]=studioDragRect(a,dx,dy,e.altKey);
 const r=draft.layouts[drag.scene][drag.part];
 readout.textContent=drag.part+'   X '+r.x+'   Y '+r.y+'   ·   '+r.w+' × '+r.h;
 readout.hidden=false;preview()});
for(const type of ['pointerup','pointercancel','lostpointercapture'])wrap.addEventListener(type,e=>{if(drag&&e.pointerId===drag.id){drag=null;readout.hidden=true;controls();changed()}});
new ResizeObserver(()=>{scale=fitPreview();const state=previewMode==='live'?live:draft;positionCatch(wrap,state.layouts[state.scene])}).observe(wrap);
for(const k of ['creator','title','game','episode','note'])$(k).oninput=e=>{draft[k]=k==='episode'?Math.min(999999,Math.max(0,Math.round(Number(e.target.value)||0))):e.target.value;changed()};
$('spoiler').onchange=e=>{draft.spoiler=e.target.checked;$('reveal-variants').checked=false;clearSearch();changed()};
$('themes').onclick=e=>{const k=e.target.dataset.theme;if(k){draft.theme={...themes[k],style:k};identity();changed()}};
$('colors').oninput=e=>{const k=e.target.dataset.color;if(k){draft.theme[k]=e.target.value;changed()}};
$('counters').onclick=e=>{const k=e.target.dataset.count;if(['encounters','shiny','milestones'].includes(k)){const cleanBefore=!dirty,v=Math.max(0,Math.min(999999,draft[k]+Number(e.target.dataset.delta)));if(v===draft[k])return;draft[k]=v;counters();changed();publishQuick(cleanBefore)}};
$('journal-form').onsubmit=e=>{e.preventDefault();const t=$('journal-text').value.trim();if(!t)return;if(draft.journal.length>=JOURNAL_LIMIT)return toast('Journal full; export first.');draft.journal.unshift({text:t,at:new Date().toISOString(),...activeSessionReference(draft)});$('journal-text').value='';journal();changed()};
$('journal').onclick=e=>{if(e.target.hasAttribute('data-remove')&&confirm('Delete note?')){draft.journal.splice(Number(e.target.dataset.remove),1);journal();changed()}};
$('party').oninput=e=>{if(e.target.hasAttribute('data-form-label')){snapshotParty(e.target);draft.party[Number(e.target.closest('[data-slot]').dataset.slot)].formLabel=e.target.value;assignmentToken++;changed();return}const k=e.target.dataset.field;if(!k)return;const i=Number(e.target.closest('[data-slot]').dataset.slot);const before=draft.party[i],next=updatePartyField(before,k,e.target.value);if(pokemonManagement(draft,before.instanceId).protected&&!occupiedPokemon(next)){e.target.value=before[k];toast('This individual is protected from removal.');return}snapshotParty(e.target);draft.party[i]=next;assignmentToken++;if(before.image&&!draft.party[i].image){const row=e.target.closest('[data-slot]');row.querySelector('summary img')?.remove();row.querySelector('p').textContent='No artwork selected';row.querySelector('[data-form-label]').value='';row.querySelector('[data-frames]').checked=false}syncVitals(e.target.closest('[data-slot]'),draft.party[i],e.target);$('party').querySelector('[data-summary="'+i+'"]').textContent=(i+1)+' · '+(draft.party[i].nickname||draft.party[i].name||'Empty');changed()};
async function toImage(blob){if(blob.size>12000000||!['image/png','image/jpeg','image/webp','image/gif'].includes(blob.type))throw Error('Choose PNG, JPEG, WebP or GIF under 12 MB');let animated=blob.type==='image/gif';if(blob.type==='image/png'){const bytes=await blob.arrayBuffer(),view=new DataView(bytes);if(bytes.byteLength>=8&&view.getUint32(0)===0x89504e47&&view.getUint32(4)===0x0d0a1a0a){for(let p=8;p+12<=bytes.byteLength;){const n=view.getUint32(p),type=view.getUint32(p+4);if(n>bytes.byteLength-p-12)break;if(type===0x6163544c&&n===8){const count=view.getUint32(p+8);if(count>128)throw Error('Animated PNG exceeds 128 frames');animated=count>1;break}if(type===0x49444154)break;p+=12+n}}}const im=await createImageBitmap(blob);try{if(animated){if(blob.size>330000||Math.max(im.width,im.height)>512)throw Error('Animated sprite must be at most 330 KB and 512 px');return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Cannot read animated sprite'));reader.readAsDataURL(blob)})}const f=Math.min(1,256/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*f));c.height=Math.max(1,Math.round(im.height*f));const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(im,0,0,c.width,c.height);const url=c.toDataURL('image/png');if(url.length>450000)throw Error('Image too large after conversion');return url}finally{im.close()}}
async function toCatalogImage(blob,variant){
 const spec=catalogFramesForAssignment(variant);
 const ready=spec.prepare&&blob?.type==='image/png'?await prepareCatalogSprite(blob,variant.artFrames,false):blob;
 if(!ready)throw Error('Sprite frames or dimensions could not be verified');
 return toImage(ready);
}
$('party').onchange=async e=>{if(e.target.hasAttribute('data-shiny')){snapshotParty();draft.party[Number(e.target.closest('[data-slot]').dataset.slot)].shiny=e.target.checked;changed();return}if(e.target.hasAttribute('data-frames')){snapshotParty();draft.party[Number(e.target.closest('[data-slot]').dataset.slot)].artFrames=e.target.checked?2:1;changed();return}if(!e.target.hasAttribute('data-image'))return;const i=Number(e.target.closest('[data-slot]').dataset.slot),p=draft.party[i],f=e.target.files[0],token=++assignmentToken;if(!f)return;try{const image=await toImage(f);if(draft.party[i]!==p||token!==assignmentToken)throw Error('Slot changed during import');snapshotParty();p.image=image;p.artSource='Local file';p.artFrames=1;party([i]);changed()}catch(err){toast(err.message)}};
$('party').onclick=e=>{const a=e.target.dataset.action;if(!a)return;const i=Number(e.target.closest('[data-slot]').dataset.slot),p=draft.party[i];let j=i;if(a==='pick'){openPicker(i,p.name);return}if(a==='caught'||a==='level-up'||a==='level-down'||a==='faint'){runProgress(i,a==='level-up'?'up':a==='level-down'?'down':a);return}if(a==='clear'&&pokemonManagement(draft,p.instanceId).protected)return toast('This individual is protected. Remove protection in the Pokémon inspector before clearing.');if(a==='clear'&&!confirm('Clear this slot?'))return;snapshotParty();assignmentToken++;if(a==='clear')draft.party[i]=emptySlot();if(a==='level-up'||a==='level-down')p.level=adjustLevel(p.level,a==='level-up'?1:-1);if(a==='faint')draft.party[i]=updatePartyField(p,'status',p.status==='Fainted'?'Healthy':'Fainted');if(a.startsWith('hp-'))draft.party[i]=updatePartyField(p,'hp',a==='hp-unknown'?null:Number(a.slice(3)));if(a==='remove'){if(pokemonManagement(draft,p.instanceId).protected&&!p.name&&!p.nickname)return toast('This individual is protected from removal.');p.image='';p.artSource='';p.artFrames=1}if(a==='up')j=Math.max(0,i-1);if(a==='down')j=Math.min(5,i+1);if(j!==i)[draft.party[i],draft.party[j]]=[draft.party[j],draft.party[i]];party([j]);changed()};
function linkArtworkMember(p){return artworkSubject(p,{evidence:p?.instanceId?linkMember(draft,p.instanceId):null})}
function openPicker(i,name=''){desk?.tab('artwork',true,'detail');$('picker-palette').value=draft.party[i].shiny?'Shiny':'Normal';$('picker-browse').checked=false;activeSlot=i;desk?.quick();$('slot').value=String(i);$('query').value=name;$('reveal-variants').checked=false;$('query').focus();search(name);}
function options(el,items,placeholder){el.replaceChildren();if(!items.length){const o=new Option(placeholder,'');el.add(o);el.disabled=true;return}for(const [v,n] of items)el.add(new Option(n,v));el.disabled=false}
function eligibleVariants(s){const palette=$('filter-palette').value||$('picker-palette').value,pose=$('filter-pose').value;return (s?.variants||[]).filter(v=>(!palette||v.palette===palette)&&(!pose||v.pose===pose))}
function showVariant(){assignmentToken++;const s=results.find(x=>x.id===$('species').value),v=s?.variants.find(x=>x.path===$('variant').value);$('assign').disabled=!v;$('art').hidden=!v;if(v){$('art').alt=s.name+' · '+v.label;previewCatalogImage($('art'),v.path)}else {$('art').removeAttribute('src');delete $('art').dataset.catalogPath;}desk?.gallery(eligibleVariants(s),v?.path||'');$('form-label').value=desk?.alias(v?.path)||''}
function showSpecies(){const s=results.find(x=>x.id===$('species').value);options($('variant'),eligibleVariants(s).map(v=>[v.path,v.label]),'No matching variant');showVariant()}
function clearSpriteUrls(){for(const url of spriteUrls.values())URL.revokeObjectURL(url);spriteUrls.clear()}
function previewCatalogImage(image,path){
 image.dataset.catalogPath=path;image.removeAttribute('src');
 if(!path.startsWith('public:')){image.src=artUrl(path);return;}
 void fetchPublicSprite(path).then(blob=>{
  if(image.dataset.catalogPath!==path||!image.isConnected)return;
  if(!spriteUrls.has(path))spriteUrls.set(path,URL.createObjectURL(blob));
  image.src=spriteUrls.get(path);
 }).catch(()=>{});
}
function artUrl(path){if(path.startsWith('public:'))return publicUrls(path)[0]||'';if(platform.desktop)return '/api/art?path='+encodeURIComponent(path);if(!browserFiles.has(path))return '';if(!spriteUrls.has(path))spriteUrls.set(path,URL.createObjectURL(browserFiles.get(path)));return spriteUrls.get(path)}
async function localLinkedArtwork(p,signal){
 if(!p.formLabel)p={...p,formLabel:'Base'};
 // A manually assigned sprite is resolved before this function. For linked
 // forms, prefer the exact local game file before a catalog alternative.
 const linked=/^Source form (0|[1-9]\d*)$/.exec(p.formLabel);
 const form=linked||(['Base','Normal'].includes(p.formLabel)&&privateBaseVariant(p)?['Base','0']:null);
 if(platform.nativeLive?.sprite&&form&&p.presentation==='party'&&!signal?.aborted)try{
  const r=await platform.nativeLive.sprite({species:p.name,form:Number(form[1]),shiny:p.shiny===true,female:p.female===true,presentation:'party'});
  if(r?.status==='sprite'&&r.frames===2&&!signal?.aborted&&r.bytes instanceof Uint8Array&&r.bytes.length<=1048576){
   const {x,y,width,height}=r.crop;
   if(x===(p.shiny?128:0)&&y===Number(form[1])*64&&width===128&&height===64){
    const icon=await animateNativeIcon(new Blob([r.bytes],{type:'image/png'}),r.crop,matchMedia('(prefers-reduced-motion: reduce)').matches);
    if(icon&&!signal?.aborted)return icon;
   }
  }
 }catch{/* Unverified icon layouts fall back to the exact front battler. */}
 if(platform.nativeLive?.sprite&&form&&!signal?.aborted)try{
  const r=await platform.nativeLive.sprite({species:p.name,form:Number(form[1]),shiny:p.shiny===true,...(p.female===true?{female:true}:{})});
  if(r?.status==='sprite'&&!signal?.aborted&&r.bytes instanceof Uint8Array&&r.bytes.length<=1048576){
   const {x,y,width,height}=r.crop;
   if([x,y,width,height].every(Number.isSafeInteger)&&x>=0&&y===0&&width>0&&height>0&&width<=2048&&height<=2048){
    const blob=new Blob([r.bytes],{type:'image/png'});
    const art=r.animated===true&&!matchMedia('(prefers-reduced-motion: reduce)').matches?blob:await normalizeStaticSprite(blob,{x,y,width,height});
    if(art&&!signal?.aborted)return art;
   }
  }
 }catch{/* A missing or undecodable native file can fall back to the exact catalog form. */}
 if(signal?.aborted)return null;
 try{
  const fromFolder=browserIndex?exactQuery(browserIndex,p.name,true,searchIndex):[];
  const folderVariant=exactLocalSprite(fromFolder,p);
  if(folderVariant){const file=browserFiles.get(folderVariant.path);if(file&&file.size<=1048576)return await prepareCatalogSprite(file,folderVariant.artFrames,matchMedia('(prefers-reduced-motion: reduce)').matches)}
  const rows=platform.desktop?(await libraryQuery(p.name,true,true,p.shiny?'Shiny':'Normal',signal)).results:[];
  const v=exactLocalSprite(rows,p);
  if(v){
   const blob=platform.desktop?await platform.request(artUrl(v.path),{signal,cache:'no-store'}).then(r=>r.ok?r.blob():null):browserFiles.get(v.path);
   if(blob&&blob.size<=1048576)return await prepareCatalogSprite(blob,v.artFrames,matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
 }catch{}
 return null;
}
matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',refreshLinkedArtwork);
function refreshLinkedArtwork(){
 resetPrivateSprites();programSignature='';programArt=null;sendRuntimeParty(null,'published-art');syncProgramParty();previewKey='';pcFingerprint='';party();renderPC();renderDiscoveries();preview();
}
async function libraryQuery(q,blind,reveal,palette,signal){if(platform.desktop){const r=await platform.request('/api/library?q='+encodeURIComponent(q)+'&blind='+(blind?'1':'0')+'&reveal='+(reveal?'1':'0')+'&palette='+encodeURIComponent(palette),{signal});if(!r.ok)throw Error('Library unavailable');return r.json()}const index=mergeIndexes(browserIndex);return {ready:true,generation:browserGeneration,speciesCount:index.species.length,variantCount:index.variantCount,source:browserIndex?'Local override + default online sprites':'Default online sprites via PokéAPI',error:'',results:safeVariants(exactQuery(index,q,blind,searchIndex),blind,reveal,palette)}}
function clearSearch(){clearSpriteUrls();clearTimeout(searchTimer);$('filter-palette').value='';$('filter-pose').value='';searchToken++;assignmentToken++;results=[];options($('species'),[],'Search a discovered species');showSpecies()}
async function search(q,{exact=false}={}){clearSearch();const token=searchToken;try{const d=await libraryQuery(q,exact||draft.spoiler&&!$('picker-browse').checked,$('reveal-variants').checked,$('picker-palette').value);if(token!==searchToken)return false;if(libraryGeneration!==d.generation){spriteCache.clear();libraryGeneration=d.generation}results=d.results||[];$('library-status').textContent=d.ready?d.speciesCount+' species · '+d.variantCount+' sprites · '+d.source+(q&&!results.length?' · No match (exact species name in spoiler-safe mode).':''):d.error;options($('species'),results.map(s=>[s.id,s.name]),'No results');showSpecies();return true}catch(e){if(token===searchToken)$('library-status').textContent=e.message;return false}}
$('filter-palette').onchange=$('filter-pose').onchange=showSpecies;
function libraryCoverage(){const rows=(browserIndex?.species||[]).map(s=>({id:s.id,name:s.name,normal:s.variants.some(v=>v.preferred),shiny:s.variants.some(v=>v.preferredShiny),variants:s.variants.length}));return {species:rows.length,normal:rows.filter(s=>s.normal).length,shiny:rows.filter(s=>s.shiny).length,variants:browserIndex?.variantCount||0,missingNormal:rows.filter(s=>!s.normal).map(s=>s.name),missingShiny:rows.filter(s=>!s.shiny).map(s=>s.name),rows}}
function coverageStatus(){const v=libraryCoverage();$('browser-library-coverage').textContent=v.species+' indexed species · '+v.normal+' base normal · '+v.shiny+' base shiny · '+v.variants+' variants';$('browser-audit-library').disabled=!browserIndex;$('quick-connect-library').hidden=false}
$('browser-audit-library').onclick=()=>{if(!browserIndex)return;const url=URL.createObjectURL(new Blob([JSON.stringify(libraryCoverage(),null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='kappadex-local-sprite-coverage.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
const bulkSpriteButtons=[$('browser-fill-missing'),$('quick-fill-missing')];
let bulkSpriteBusy=false;
async function assignMissingSprites(){
 if(bulkSpriteBusy)return;
 if(platform.recoveryBlocked?.()||linkWriteUncertain)return toast('Recover the saved Adventure before assigning sprites.');
 const original=draft, generation=browserGeneration;
 const evidence=(state,id)=>id?linkMember(state,id):null;
 const valid=()=>draft===original&&browserGeneration===generation&&!linkWriteUncertain;
 bulkSpriteBusy=true;
 for(const button of bulkSpriteButtons)button.disabled=true;
 const progress=$('bulk-sprite-progress');
 try{
  progress.hidden=false;progress.textContent='Looking for exact species matches…';
  const plan=await resolveBulkArtwork(original,{evidence,valid,resolve:async subject=>{
   let blob=await localLinkedArtwork(subject,AbortSignal.timeout(4500)),source='Matched local artwork';
   if(!blob){
    const variant=privateBaseVariant(subject);
    if(!variant)return null;
    blob=await fetchPublicSprite(variant.path);
    if(blob?.type==='image/png')blob=await prepareCatalogSprite(blob,variant.artFrames,false);
    if(!blob)return null;source='PokéAPI · '+variant.label;
   }
   return {image:await toImage(blob),artSource:source,artFrames:1};
  },onProgress:(done,total)=>{progress.textContent='Checking sprites: '+done+' / '+total;}});
  if(!valid())throw Error('Adventure or sprite library changed. No sprites were assigned.');
  const result=fillArtworkDraft(draft,plan,evidence);
  if(result.count){
   // Write the complete proposed draft first. A quota/conflict error leaves
   // the existing draft, undo history, and published revision untouched.
   try{platform.saveDraft({draft:result.draft,baseRevision:base,dirty:true,baseFingerprint,pendingCatchIds:pendingCatchEvents.map(e=>e.id)});}
   catch{throw Error('Could not save the sprite batch. No sprites were assigned. Check browser storage or export a backup and free space.');}
   snapshotParty();draft=result.draft;assignmentToken++;party();changed();
  }
  progress.textContent=plan.eligible?'Assigned '+result.count+' of '+plan.eligible+' missing sprites. '+(plan.eligible>result.count?'Unmatched entries were left alone. ':'')+'Existing artwork was kept. Publish graphics when ready.':'No eligible unassigned Pokémon in this party or PC.';
  toast(progress.textContent);
 }catch(error){progress.textContent=error.message;toast(error.message)}
 finally{bulkSpriteBusy=false;for(const button of bulkSpriteButtons)button.disabled=false;}
}
for(const button of bulkSpriteButtons){button.hidden=false;button.onclick=assignMissingSprites;}
$('browser-library').hidden=false;$('library-reload').hidden=!platform.desktop;if(!platform.desktop){$('browser-library-coverage').textContent=defaultCoverage.species+' default species · '+defaultCoverage.baseNormal+' normal · '+defaultCoverage.baseShiny+' shiny (online). Optional local overrides.';}
$('browser-library-folder').onchange=async e=>{const generation=++browserGeneration;try{const next=indexFolder(e.target.files);const indexed=buildIndex(JSON.parse(await next.catalog.text()),next.files);if(generation!==browserGeneration)return;clearSearch();browserIndex=indexed;browserFiles=next.files;spriteCache.clear();refreshLinkedArtwork();$('quick-library-status').textContent=indexed.species.length+' species ready';$('quick-library').dataset.state='ready';coverageStatus();await search($('query').value.trim());toast('Local sprite folder connected. No files uploaded.')}catch(err){toast(err.message)}finally{e.target.value=''}};
$('library-reload').onclick=async()=>{if($('library-reload').disabled)return;$('library-reload').disabled=true;clearSearch();spriteCache.clear();$('library-status').textContent='Reindexing local artwork…';try{const r=await platform.request('/api/library/reload',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});if(!r.ok)throw Error((await r.json()).error||'Library reload failed');refreshLinkedArtwork();await search($('query').value.trim())}catch(e){$('library-status').textContent=e.message}finally{$('library-reload').disabled=false}};
$('search-form').onsubmit=e=>{e.preventDefault();search($('query').value.trim())};$('query').oninput=()=>{$('reveal-variants').checked=false;clearSearch();const q=$('query').value.trim();suggestSpecies(q,$('picker-browse').checked,$('picker-species-options'));if(q.length>=2)searchTimer=setTimeout(()=>search(q),260)};$('picker-browse').onchange=()=>{suggestSpecies($('query').value,$('picker-browse').checked,$('picker-species-options'));void search($('query').value.trim())};$('picker-palette').onchange=()=>search($('query').value.trim());$('reveal-variants').onchange=()=>search($('query').value.trim());$('slot').onchange=()=>{assignmentToken++;showVariant()};$('species').onchange=showSpecies;$('variant').onchange=showVariant;$('art').onerror=()=>{$('assign').disabled=true;toast('Sprite could not be decoded')};
async function assignSelected(guard=()=>true){const s=results.find(x=>x.id===$('species').value),v=s?.variants.find(x=>x.path===$('variant').value),i=Number($('slot').value),p=draft.party[i],token=++assignmentToken,formLabel=$('form-label').value.trim().slice(0,60);if(!v||!p||!guard())return false;$('assign').disabled=true;try{const generation=libraryGeneration;let image=spriteCache.get(v.path);if(!image){let blob;if(v.path.startsWith('public:'))blob=await fetchPublicSprite(v.path);else if(platform.desktop){const r=await platform.request(artUrl(v.path));if(!r.ok)throw Error('Artwork unavailable');blob=await r.blob()}else{blob=browserFiles.get(v.path);if(!blob)throw Error('Reconnect the sprite folder')}image=await toCatalogImage(blob,v);if(generation===libraryGeneration){spriteCache.set(v.path,image);if(spriteCache.size>24)spriteCache.delete(spriteCache.keys().next().value)}}if(draft.party[i]!==p||token!==assignmentToken||!guard())throw Error('Selection changed during import');if(p.name&&p.name.toLowerCase()!==s.name.toLowerCase()&&!confirm('Replace species and artwork in slot '+(i+1)+'?'))return false;snapshotParty();if(p.name.toLowerCase()!==s.name.toLowerCase()){p.nickname='';p.level='';Object.assign(p,cleanVitals())}p.name=s.name.slice(0,48);p.image=image;p.artFrames=catalogFramesForAssignment(v).persistedFrames;p.shiny=v.palette==='Shiny';p.formLabel=formLabel;desk?.saveAlias(v.path,p.formLabel);p.artSource=((v.sourceClass==='pokeapi-public'?'PokéAPI · ':v.sourceClass==='fan-game-unverified'?'Fan-game · ':'Local pack · ')+v.label).slice(0,160);party([i]);changed();desk?.tab('party');toast('Assigned to draft; publish when ready');return true}catch(e){toast(e.message);return false}finally{if(token===assignmentToken)$('assign').disabled=false}}
$('assign').onclick=()=>assignSelected();

// Capture is a real adventure transaction. Sprite lookup never modifies a party slot.
// Sprite lookup is best effort, never an acquisition prerequisite.
async function quickArtwork(q,palette){
 const controller=new AbortController(),signal=controller.signal;let timer;
 const publicMatch=exactQuery(publicIndex,q,true,searchIndex)[0],preferred=v=>palette==='Shiny'?v.preferredShiny===true:v.preferred===true;
 let matched=publicMatch?{name:publicMatch.name.slice(0,48),image:'',artFrames:1,artSource:''}:null;
 const timeout=new Promise(resolve=>{timer=setTimeout(()=>{controller.abort();resolve(matched)},4500)});
 const lookup=(async()=>{
  let local=null;
  try{
   if(platform.desktop){const d=await libraryQuery(q,true,true,palette,AbortSignal.any([signal,AbortSignal.timeout(1000)]));if(d.results?.length===1)local=d.results[0]}
   else if(browserIndex){const hits=exactQuery(browserIndex,q,true,searchIndex);if(hits.length===1)local=hits[0]}
  }catch{}
  if(local)matched={name:local.name.slice(0,48),image:'',artFrames:1,artSource:''};
  if(!matched)return null;
  // Local preferred art first, then the pinned public variant of the exact requested palette.
  const candidates=[...(local?.variants||[]).filter(preferred),...(publicMatch?.variants||[]).filter(preferred)].filter((v,i,a)=>a.findIndex(w=>w.path===v.path)===i);
  for(const v of candidates){
   if(signal.aborted)break;
   try{
    let blob;if(v.path.startsWith('public:'))blob=await fetchPublicSprite(v.path,(url,options)=>{if(signal.aborted)throw Error('Artwork lookup ended');return fetch(url,{...options,signal:AbortSignal.any([signal,options.signal])})});
    else if(platform.desktop){const r=await platform.request(artUrl(v.path),{signal:AbortSignal.any([signal,AbortSignal.timeout(1300)])});if(!r.ok)throw Error('Artwork unavailable');blob=await r.blob()}
    else{blob=browserFiles.get(v.path);if(!blob)throw Error('Reconnect the sprite folder.')}
    if(signal.aborted)break;const image=await toCatalogImage(blob,v);if(signal.aborted)break;
    return {...matched,image,artFrames:catalogFramesForAssignment(v).persistedFrames,artSource:((v.sourceClass==='pokeapi-public'?'PokéAPI · ':v.sourceClass==='fan-game-unverified'?'Fan-game · ':'Local pack · ')+v.label).slice(0,160)};
   }catch{}
  }return matched;
 })().catch(()=>matched);
 try{return await Promise.race([lookup,timeout])}finally{clearTimeout(timer);controller.abort()}
}
let quickMatchCache=null,quickLookupSequence=0,quickLookupTimer;
function lookupQuickSpecies(q,palette){const key=q.trim().toLowerCase()+'|'+palette+'|'+browserGeneration+'|'+libraryGeneration;if(quickMatchCache?.key===key&&Date.now()-quickMatchCache.at<15000)return quickMatchCache.promise;const promise=quickArtwork(q,palette);quickMatchCache={key,at:Date.now(),promise};return promise}
function refreshQuickLookup(){
 const token=++quickLookupSequence;clearTimeout(quickLookupTimer);const q=$('quick-species').value.trim(),palette=$('quick-palette').value,out=$('quick-lookup');if(!out)return;
 out.replaceChildren();out.hidden=q.length<2;if(out.hidden)return;
 const label=document.createElement('span');label.textContent='Looking up '+q+'…';out.append(label);out.dataset.state='checking';
 quickLookupTimer=setTimeout(async()=>{const result=await lookupQuickSpecies(q,palette);if(token!==quickLookupSequence||$('quick-species').value.trim()!==q||$('quick-palette').value!==palette)return;
  out.replaceChildren();out.dataset.state=result?'matched':'unmatched';const copy=document.createElement('div'),title=document.createElement('strong'),detail=document.createElement('small');
  title.textContent=result?'Matched: '+result.name:'No exact species match';detail.textContent=result?palette+(result.image?' · '+result.artSource:' · Artwork unavailable; identity matched'):'Type the full species name, enable suggestions, or use name-only entry.';
  if(result?.image){const img=document.createElement('img');img.src=result.image;img.alt='';img.className='quick-lookup-sprite';out.append(img)}
  copy.append(title,detail);out.append(copy);
 },200);
}
async function quickAdd(name,{manual=false,palette='Normal',publishNow=false}={}){
 const q=String(name).trim().slice(0,48);if(!q)return 'Enter a Pokémon name.';
 const before=JSON.stringify(draft),cleanBefore=!dirty,method=$('kd-acquisition-method').value,ball=$('kd-capture-ball').value;
 const autoRequested=$('kd-live-mode').checked;
 let p={...emptySlot(),name:q,shiny:palette==='Shiny',ball};
 const art=manual?null:await lookupQuickSpecies(q,palette);
 if(!manual&&!art)return 'No matching Pokémon named '+q+'. Check the name or choose name only.';
 if(art)p={...p,...art};
 const notice=art?.image?'':manual?' Name-only capture; artwork can be assigned later.':' '+palette+' artwork unavailable; recorded by name. Assign the correct sprite later.';
 if(JSON.stringify(draft)!==before)return 'Adventure changed during lookup. Nothing was recorded; try again.';
 const free=draft.party.findIndex(member=>!occupiedPokemon(member));
 const staged=stageCapture(draft,p,method),pending=staged.pendingCaptures.at(-1);
 snapshotParty();adventureHistoryDirty=true;draft=staged;changed();
 if(!persist())return 'Capture pending in memory; export backup before closing.'+notice;
 // A stored acquisition and its optional effect are independent outcomes.
 const effectExpected=draft.decor.catchAlerts&&draft.decor.popups[method].enabled&&!holdingScenes.includes(draft.scene);
 const full=pendingCatchEvents.length>=CATCH_BATCH_LIMIT;
 const queued=effectExpected&&queueCatch(p.nickname||p.name,method,pending.pokemon,pending.acquisitionId);
 if(effectExpected&&!queued){const e=draft.adventureEvents.find(e=>e.id===pending.acquisitionId);if(e){e.effectSkip=full?'queue-full':'storage-limit';changed()}}
 const effectNotice=()=>pendingCatchEvents.some(e=>e.id===pending.acquisitionId)?' Effect queued for publication.':[live.catchEvent,...(live.catchBatch||[])].some(e=>e?.id===pending.acquisitionId)?' Effect included in published graphics.':effectExpected&&!queued?' Effect not queued; use Retry effect after capacity is available.':queued?' Effect no longer queued; check the current publication.':' Effect disabled or suppressed by holding scene.';
 if(effectExpected&&!persist())return 'Capture pending in memory; local save failed. Export backup.'+notice+effectNotice();
 const auto=cleanBefore&&!conflictNow()&&autoRequested;
 if((publishNow||auto)&&online&&!busy)await $('publish').onclick();
 const stagePublished=live.pendingCaptures.some(x=>x.pokemon.instanceId===pending.pokemon.instanceId);
 const publicationNotice=(publishNow||auto)&&!stagePublished?' Not published; use Publish graphics when connected and resolve any conflict.':'';
 $('quick-add-feedback').textContent='Capture recorded. Choose a destination.'+notice+effectNotice()+publicationNotice;
 const safeFree=free>=0&&captureDestinations(draft).some(x=>x.destination===free&&x.available&&!x.occupied);
 try{
  const placement=publishNow&&safeFree&&stagePublished&&!dirty?{destination:free}:await chooseCaptureDestination(p,publishNow&&stagePublished);
  if(placement===null)return 'Capture pending — resume placement from Capture or Pokémon PC.'+notice+effectNotice()+publicationNotice;
  const message=await finishPending(pending.pokemon.instanceId,placement.destination,stagePublished&&!dirty,false,!stagePublished,placement.box);
  return message+notice+effectNotice()+publicationNotice+(stagePublished&&dirty?' Placement saved locally; publish graphics to synchronize.':'');
 }catch(e){return 'Capture pending — placement could not finish: '+(e.message||'Unknown error')+'. Resume the existing capture; do not add it again.'+notice+effectNotice()+publicationNotice}
}

async function finishPending(id,destination,publishNow=false,cleanBefore=!dirty,alreadySnapshot=false,box){
 const pending=draft.pendingCaptures.find(x=>x.pokemon.instanceId===id);if(!pending)return 'Pending capture no longer exists.';
 const p=pending.pokemon,kind=pending.method;
 const next=placePendingCapture(draft,id,destination,{box});if(!alreadySnapshot)snapshotParty();adventureHistoryDirty=true;draft=next;assignmentToken++;party(destination==='pc'?[]:[destination]);changed();
 // Modern pending captures already have an acquisition event; do not replay it.
 const legacyEvent=!pending.acquisitionId&&next.adventureEvents.findLast(e=>e.pokemonId===id&&e.kind===kind);
 const queued=!!legacyEvent&&online&&queueCatch(p.nickname||p.name,kind,p,legacyEvent.id);
 const saved=persist();
 if(publishNow&&saved&&online&&!busy&&!conflictNow())await $('publish').onclick();
 else if(saved&&cleanBefore)publishQuick(cleanBefore);
 return 'Added '+p.name+(destination==='pc'?' to the PC · '+next.pcBoxes.names[next.pcBoxes.placements[id]]+'.':' to party slot '+(destination+1)+'.')+(queued?' Capture popup queued.':pending.acquisitionId?' Acquisition recorded; placement does not replay it.':' Capture saved.')+(saved?'':' Backup required: local save failed.');
}


async function copy(t){try{await navigator.clipboard.writeText(t);toast('Copied')}catch{await askLocalInput('Copy this text',{value:t,readonly:true})}}
$('copy-url').onclick=()=>copy($('url').value);$('copy-positions').onclick=()=>{const l=draft.layouts[draft.scene];copy(['game','camera','chat'].filter(k=>l[k].visible).map(k=>labels[k]+': X '+l[k].x+', Y '+l[k].y+', '+l[k].w+' × '+l[k].h).join('\n')+'\n'+$('url').value)};
$('export').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(cleanState(draft),null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='kappadex-project.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
$('import').onclick=()=>$('import-file').click();$('import-file').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>4200000)throw Error('Backup too large');const next=cleanState(JSON.parse(await f.text()));if(dirty&&!confirm('Replace unpublished draft?'))return;pendingCatchEvents=[];draft=next;base=rev;baseFingerprint=liveFingerprint;all();clearSearch();changed();persist()}catch(err){toast(err.message)}finally{e.target.value=''}};
$('reload').onclick=async()=>{if(dirty&&!confirm('Discard unpublished draft?'))return;try{apply(await fetchState(),true);clearSearch()}catch(e){toast(e.message)}};
document.addEventListener('keydown',e=>{if(e.defaultPrevented||e.repeat||e.ctrlKey||e.metaKey||!e.altKey||!e.shiftKey||e.isComposing||document.querySelector('dialog[open]')||document.body.dataset.workspace!=='live'||document.body.dataset.settings==='open'||!(e.target instanceof Element)||e.target.closest('input,textarea,select,button,a,summary,[contenteditable],[role=button]'))return;if(e.key.toLowerCase()==='c'||e.key.toLowerCase()==='p'){e.preventDefault();desk?.focusLiveTool(e.key.toLowerCase()==='c'?'capture':'pc')}});
document.addEventListener('keydown',e=>{if(e.ctrlKey&&e.key==='Enter'){e.preventDefault();if(!$('publish').disabled)$('publish').click();return}if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.repeat||e.target.closest('input,textarea,select,button,a,[contenteditable=true]')||document.body.dataset.workspace!=='live'||!(/^[1-6]$/.test(e.key)))return;e.preventDefault();desk?.tab('party',true,'detail');party([Number(e.key)-1]);$('party').querySelector('[data-slot="'+(Number(e.key)-1)+'"] summary')?.focus()});
let suggestSequence=0;async function suggestSpecies(q,browse,target){const token=++suggestSequence,q0=q.trim().toLowerCase();target.replaceChildren();if(q0.length<2)return;const known=[...new Set([...draft.party.map(p=>p.name),...(draft.pc||[]).map(p=>p.name),...draft.encounterLog.map(p=>p.species)].filter(Boolean))].filter(n=>n.toLowerCase().includes(q0));let names=known;const exact=exactQuery(publicIndex,q,true,searchIndex).map(s=>s.name);names=[...new Set([...known,...exact])];if(browse||!draft.spoiler){names=[...new Set([...names,...exactQuery(publicIndex,q,false,searchIndex).map(s=>s.name)])];try{const d=await libraryQuery(q,false,false,'Normal',AbortSignal.timeout(1200));names=[...new Set([...known,...d.results.map(s=>s.name),...names])]}catch{}}if(token!==suggestSequence)return;for(const name of names.slice(0,40))target.append(new Option(name,name))}
$('assign-name-only').onclick=()=>{const i=Number($('slot').value),q=$('query').value.trim().slice(0,48),p=draft.party[i];if(!q||!p)return;if(p.name&&p.name.toLowerCase()!==q.toLowerCase()&&!confirm('Replace species in slot '+(i+1)+'?'))return;snapshotParty();assignmentToken++;const next=updatePartyField(p,'name',q),shiny=$('picker-palette').value==='Shiny';if(p.shiny!==shiny){next.image='';next.artSource='';next.artFrames=1;next.formLabel=''}draft.party[i]={...next,shiny};party([i]);changed();desk.tab('party');toast('Assigned name only; publish when ready')};
let quickSuggestTimer;$('quick-species').addEventListener('input',()=>{refreshQuickLookup();suggestSequence++;clearTimeout(quickSuggestTimer);$('quick-species-options').replaceChildren();quickSuggestTimer=setTimeout(()=>suggestSpecies($('quick-species').value,$('quick-browse').checked,$('quick-species-options')),200)});$('quick-palette').addEventListener('change',refreshQuickLookup);$('quick-browse').onchange=()=>suggestSpecies($('quick-species').value,$('quick-browse').checked,$('quick-species-options'));window.addEventListener('pagehide',clearSpriteUrls);

let pcFingerprint='',timelineLimit=50;
function publishQuick(cleanBefore){if($('kd-live-mode').checked&&cleanBefore&&online&&!busy&&!conflictNow()&&persist())$('publish').click();}
function updateEffectReceipts(){
 const capacity=$('kd-effect-capacity');if(!capacity)return;
 const count=pendingCatchEvents.length;capacity.textContent='Effects: '+count+' / '+CATCH_BATCH_LIMIT+' queued'+(count>=CATCH_BATCH_LIMIT?' · full; captures still save, skipped effects can be retried.':' · publish graphics to send queued effects.');
 capacity.dataset.full=String(count>=CATCH_BATCH_LIMIT);
 const missed=draft.adventureEvents.filter(e=>e.effectSkip),details=$('kd-effect-recovery'),list=$('kd-effect-retry-list');
 details.hidden=!missed.length;details.querySelector('summary').textContent='Skipped acquisition effects ('+missed.length+')';
 const signature=JSON.stringify([count,missed.map(e=>[e.id,e.name,e.effectSkip]),draft.scene,draft.decor.catchAlerts,missed.map(e=>draft.decor.popups[e.kind]?.enabled)]);
 if(list.dataset.signature===signature)return;list.dataset.signature=signature;list.replaceChildren();
 for(const e of missed.slice().reverse()){const row=document.createElement('div');row.className='kd-effect-receipt';const label=document.createElement('span');label.textContent=e.name+' · '+(e.effectSkip==='queue-full'?'Queue full':'Storage limit');const b=document.createElement('button');b.type='button';b.dataset.retryEffect=e.id;b.textContent='Retry effect';b.setAttribute('aria-label','Retry acquisition effect for '+e.name);b.disabled=count>=CATCH_BATCH_LIMIT||holdingScenes.includes(draft.scene)||!draft.decor.catchAlerts||!draft.decor.popups[e.kind]?.enabled;row.append(label,b);list.append(row)}
}
async function retryAcquisitionEffect(id){
 const e=draft.adventureEvents.find(e=>e.id===id&&e.effectSkip);if(!e)return;
 if([live.catchEvent,...(live.catchBatch||[])].some(x=>x?.id===id)){toast('This effect is already in the published batch; no replay requested.');return}
 const member=[...draft.party,...draft.pc,...draft.pendingCaptures.map(r=>r.pokemon)]
  .find(p=>p.instanceId===e.pokemonId&&p.name===e.name&&p.shiny===e.shiny);
 const metadata={image:member?.image,artFrames:member?.artFrames,shiny:e.shiny,ball:e.ball?(balls.includes(e.ball)?e.ball:'Custom'):'Not set',ballLabel:e.ball};
 if(!await queueMemberPopup(e.name,e.kind,member,e.id,metadata))return;
 const record=draft.adventureEvents.find(x=>x.id===id);if(record)delete record.effectSkip;
 changed();const saved=persist();toast(saved?'Effect queued from recorded acquisition. No new Pokémon added. Publish graphics to play.':'Effect queued in memory; backup required.');
}
// One PC instance; move the real DOM node, preserving storage filters and listeners.
let trainerRenderToken=0,cancelTrainerMove=()=>{};
function syncPCHost(){
 const section=$('kd-pc');if(!section)return;cancelTrainerMove();
 const inPlay=document.body.dataset.workspace==='live'&&document.body.dataset.liveTool==='pc';
 const host=inPlay?$('kd-live-pc-host'):$('archive-board');
 if(section.parentElement!==host){if(inPlay)host.append(section);else $('archive-metrics').after(section)}
}
function initPC(){
 const section=document.createElement('section');section.id='kd-pc';section.className='kd-pc';
 section.innerHTML='<div class="heading"><h3>Pokémon PC</h3><small id="kd-pc-count"></small></div><p>Private storage · choose a party slot, then deposit, withdraw or exchange Pokémon.</p><label>Party destination<select id="kd-pc-slot"></select></label><div class="actions"><button id="kd-pc-deposit" type="button">Deposit selected party member</button><button id="kd-pc-undo" type="button" disabled>Undo</button><button id="kd-pc-redo" type="button" disabled>Redo</button></div><div class="kd-pc-controls"><label>Storage box<select id="kd-pc-box" aria-label="Storage box"></select></label><button id="kd-pc-rename" type="button">Rename box</button><label>Search stored Pokémon<input id="kd-pc-search" maxlength="80" placeholder="Name, nickname, form or ball"></label><label>Filter<select id="kd-pc-filter"><option value="all">All Pokémon</option><option value="shiny">Shiny</option><option value="healthy">Healthy</option><option value="fainted">Fainted</option><option value="status">Status condition</option><option value="favorite">Favorites</option><option value="protected">Protected</option></select></label><label>Sort<select id="kd-pc-sort"><option value="storage">Storage order</option><option value="name">Name A–Z</option><option value="level">Highest level</option><option value="shiny">Shiny first</option></select></label></div><p id="kd-pc-results" aria-live="polite"></p><div class="kd-pc-controls"><label>Move selected to box<select id="kd-pc-bulk-box" aria-label="Bulk move destination"></select></label><button id="kd-pc-bulk-move" type="button" disabled>Move selected (0)</button><small id="kd-pc-bulk-status" role="status">Select stored Pokémon using their checkboxes.</small></div><div id="kd-pc-grid" class="kd-pc-grid"></div><h3>Pending placement</h3><div id="kd-pending-grid"></div><h3>Individual Pokémon</h3><label>Inspect a recorded Pokémon<select id="kd-pc-inspect"></select></label><div id="kd-pc-details" class="kd-pc-details" aria-live="polite"></div><h3>Adventure timeline</h3><div class="kd-pc-controls"><label>Event category<select id="kd-timeline-category"><option value="all">All events</option><option value="acquisition">Acquisitions</option><option value="storage">Party and PC</option><option value="progression">Progression</option><option value="observation">Save observations</option><option value="encounter">Encounters</option><option value="journal">Journal</option></select></label><label>Search timeline<input id="kd-timeline-search" maxlength="80" placeholder="Event, Pokémon or location"></label></div><p id="kd-timeline-count" aria-live="polite"></p><div id="kd-pc-history"></div><button id="kd-timeline-more" type="button" hidden>Show more events</button>';
 $('archive-metrics').after(section);
 const trainer=document.createElement('section');trainer.id='kd-trainer-box';trainer.hidden=true;trainer.setAttribute('aria-label','Visual storage box');
 const trainerTitle=document.createElement('h4');trainerTitle.id='kd-trainer-box-title';
 const trainerHint=document.createElement('div');trainerHint.className='kd-trainer-hint';trainerHint.textContent='Saved KappaDex positions. Drag a Pokémon or pick it up with the controls below. Party transfers follow your auto-publish setting.';
 const trainerParty=document.createElement('div');trainerParty.id='kd-trainer-party';trainerParty.setAttribute('role','group');trainerParty.setAttribute('aria-label','Party destination');
 const trainerCells=document.createElement('div');trainerCells.id='kd-trainer-cells';trainerCells.setAttribute('role','group');trainerCells.setAttribute('aria-label','30 storage cells');
 const trainerMoves=document.createElement('div');trainerMoves.id='kd-trainer-moves';
 trainerMoves.innerHTML='<button type="button" id="kd-trainer-pick-pc">Pick up selected</button><button type="button" id="kd-trainer-pick-party">Pick up party member</button><button type="button" id="kd-trainer-cancel" hidden>Cancel move</button><small id="kd-trainer-move-status" role="status"></small>';
 trainerHint.append(' Use arrows to navigate, Enter to select and Escape to cancel a move.');
 installTrainerPlates(trainer,trainerHint);
 trainerCells.addEventListener('keydown',e=>{
  const button=e.target.closest('[data-trainer-position]');
  if(!button||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  const i=Number(button.dataset.trainerPosition);
  const next={ArrowLeft:i%6?i-1:i,ArrowRight:i%6===5?i:i+1,ArrowUp:i-6,ArrowDown:i+6,Home:0,End:PC_BOX_SIZE-1}[e.key];
  if(!Number.isInteger(next))return;
  e.preventDefault();trainerCells.children[next]?.focus();
 });
 trainer.append(trainerTitle,trainerHint,trainerMoves,trainerParty,trainerCells);$('kd-pc-grid').before(trainer);
 const viewMode=document.createElement('button');viewMode.type='button';viewMode.id='kd-trainer-view';viewMode.textContent='Open visual box';$('kd-pc-results').before(viewMode);
 viewMode.onclick=()=>{const grid=$('kd-pc-grid');if(grid.querySelector('[data-pc-select]:checked')){toast('Complete or clear the bulk selection before changing views.');return}if($('kd-pc-search').value.trim()||$('kd-pc-filter').value!=='all'||$('kd-pc-sort').value!=='storage'){toast('Clear search, filters and sorting to view storage order.');return}if(selectedPCBox()===null){$('kd-pc-box').value='0';section.dataset.trainerList='false';pcFingerprint='';renderPC();return}section.dataset.trainerList=String(!trainer.hidden);renderTrainerPC(draft,selectedPCBox(),selectPCPokemon(draft,{box:selectedPCBox(),query:'',filter:'all',sort:'storage'}));};
 const form=$('quick-add-form'),opts=document.createElement('div');$('quick-add').textContent='Record acquisition';$('quick-species').placeholder='Exact Pokémon name…';opts.className='kd-capture-options';
 opts.innerHTML='<label>Capture ball<select id="kd-capture-ball"></select></label><label>Acquisition<select id="kd-acquisition-method"><option value="caught">Wild capture</option><option value="starter">Starter</option><option value="gift">Gift</option><option value="trade">Trade</option><option value="hatched">Egg hatch</option></select></label><button type="button" id="kd-resume-pending" hidden>Resume pending capture</button><small>Acquisitions follow the auto-publish policy in Play. Publishing never starts a stream.</small><button type="button" id="kd-pc-open">Open Pokémon PC</button>';
 form.after(opts);const effects=document.createElement('section');effects.id='kd-effect-receipts';effects.innerHTML='<p id="kd-effect-capacity" role="status"></p><details id="kd-effect-recovery" hidden><summary>Skipped acquisition effects</summary><div id="kd-effect-retry-list"></div></details>';opts.after(effects);effects.onclick=e=>{const b=e.target.closest('[data-retry-effect]');if(b)retryAcquisitionEffect(b.dataset.retryEffect)};const pendingStatus=document.createElement('p');pendingStatus.id='kd-pending-status';pendingStatus.hidden=true;pendingStatus.setAttribute('role','status');opts.after(pendingStatus);effects.after($('quick-add-feedback'));const lookup=document.createElement('div');lookup.id='quick-lookup';lookup.className='quick-lookup';lookup.hidden=true;lookup.setAttribute('role','status');lookup.setAttribute('aria-live','polite');form.after(lookup);$('quick-add-feedback').textContent='Record acquisition saves the Pokémon before placement. Record & publish sends graphics locally. Missing artwork is allowed.';for(const b of balls)$('kd-capture-ball').add(new Option(b,b));
 $('kd-capture-ball').value='Poké Ball';const recent=document.createElement('details');recent.id='kd-recent-capture-panel';recent.hidden=true;recent.className='kd-experience-group';recent.innerHTML='<summary>Recent recorded acquisitions</summary><p>Fill the name and recorded ball only. Review before recording.</p><div id="kd-recent-captures" class="actions"></div>';opts.after(recent);
 $('kd-pc-open').onclick=()=>desk.focusLiveTool('pc');
 $('kd-pc-return').onclick=()=>desk.focusLiveTool('capture');
 $('kd-pc-archive').onclick=()=>{desk.tab('adventure');section.scrollIntoView({block:'start'});$('kd-pc-slot').focus()};$('kd-fast-pc').onclick=()=>$('kd-pc-open').click();$('kd-fast-encounter').onclick=()=>$('quick-encounter').click();$('kd-fast-poll').onclick=()=>$('quick-poll').click();$('kd-fast-hdmi').onclick=()=>$('hdmi-open').click();$('kd-publish-now').onclick=()=>$('publish').click();$('kd-live-mode').onchange=()=>{status();if(!$('kd-live-mode').checked)noteOutput(null,'accepted');else if(!liveOutputCapable)noteOutput('transport-unavailable');applyRuntimeParty(runtimeParty,false)};$('kd-new-adventure').onclick=()=>$('new-adventure').click();$('kd-adventure-saves').onclick=()=>desk.tab('project');
 $('kd-resume-pending').onclick=()=>{const p=draft.pendingCaptures[0];if(p)void resumePending(p.pokemon.instanceId)};$('kd-pending-grid').onclick=e=>{const b=e.target.closest('[data-pending-id]');if(!b)return;if(b.dataset.discard==='true'){if(confirm('Remove this unplaced Pokémon? Its recorded acquisition remains in history if already confirmed.')){snapshotParty();draft=discardPendingCapture(draft,b.dataset.pendingId);changed();persist()}}else void resumePending(b.dataset.pendingId)};
 const refreshPC=()=>{pcFingerprint='';renderPC()};
 for(const id of ['kd-pc-box','kd-pc-filter','kd-pc-sort'])$(id).onchange=refreshPC;
 $('kd-pc-search').oninput=refreshPC;const boxNav=document.createElement('div');boxNav.className='kd-pc-box-nav';boxNav.innerHTML='<button id="kd-box-prev" type="button" aria-label="Previous storage box">← Box</button><button id="kd-box-all" type="button">All boxes</button><button id="kd-box-next" type="button" aria-label="Next storage box">Box →</button>';$('kd-pc-box').closest('label').after(boxNav);for(const [id,delta] of [['kd-box-prev',-1],['kd-box-next',1],['kd-box-all',0]])$(id).onclick=()=>{const sel=$('kd-pc-box'),box=selectedPCBox(),next=delta===0?'all':String(box===null?(delta===1?0:draft.pcBoxes.names.length-1):Math.max(0,Math.min(draft.pcBoxes.names.length-1,box+delta)));sel.value=next;refreshPC()};
 $('kd-pc-grid').onchange=e=>{if(e.target.matches('[data-pc-select]'))refreshBulkPC()};$('kd-pc-bulk-box').onchange=refreshBulkPC;
 $('kd-pc-bulk-move').onclick=()=>{const ids=selectedBulkPC(),box=Number($('kd-pc-bulk-box').value);if(!ids.length)return;try{const next=movePCPokemonBatch(draft,ids,box);if(JSON.stringify(next)===JSON.stringify(draft)){toast('Selected Pokémon are already in that box.');return}commitPrivateAdventure(next);toast('Box moves saved privately. Nothing published.')}catch(e){toast(e.message)}};
 $('kd-pc-rename').onclick=async()=>{const box=selectedPCBox();if(box===null)return;const previous=draft;const name=await askLocalInput('Rename storage box',{value:draft.pcBoxes.names[box],maxLength:32});if(previous!==draft||box!==selectedPCBox())return toast('Storage view changed; no box was renamed.');if(name!==null)runBoxEdit(()=>renamePCBox(draft,box,name),'Box renamed.')};
 const refreshTimeline=()=>{timelineLimit=50;refreshPC()};$('kd-timeline-category').onchange=refreshTimeline;$('kd-timeline-search').oninput=refreshTimeline;$('kd-timeline-more').onclick=()=>{timelineLimit+=50;refreshPC()};
 $('kd-pc-slot').onchange=()=>{pcFingerprint='';renderPC()};
 $('kd-pc-deposit').onclick=()=>runPC();$('kd-pc-undo').onclick=()=>travelHistory('undo');$('kd-pc-redo').onclick=()=>travelHistory('redo');$('kd-pc-inspect').onchange=()=>{timelineLimit=50;pcFingerprint='';renderPC()};
 $('kd-pc-grid').onclick=e=>{const inspect=e.target.closest('[data-pc-inspect]');if(inspect){$('kd-pc-inspect').value=inspect.dataset.pcInspect;pcFingerprint='';renderPC();$('kd-pc-inspect').focus();return}const move=e.target.closest('[data-pc-move]');if(move){const target=Number(move.closest('article').querySelector('select').value);runBoxEdit(()=>movePCPokemon(draft,move.dataset.pcMove,target),'Pokémon moved to box.');return}const button=e.target.closest('[data-pc-id]');if(button)runPC(button.dataset.pcId)};
}
async function resumePending(id){const p=draft.pendingCaptures.find(x=>x.pokemon.instanceId===id);if(!p)return;const auto=$('kd-live-mode').checked&&!dirty&&!conflictNow()&&online&&!busy;const placement=await chooseCaptureDestination(p.pokemon,auto);if(placement!==null)try{const receipt=await finishPending(id,placement.destination,auto&&!dirty,false,false,placement.box);$('quick-add-feedback').textContent=receipt;toast(receipt)}catch(e){$('quick-add-feedback').textContent=draft.pendingCaptures.some(x=>x.pokemon.instanceId===id)?'Capture pending — '+e.message+'; resume the existing capture.':'Placement completed; review the current party or PC. '+e.message;toast(e.message)}}
function selectedBulkPC(){return [...$('kd-pc-grid').querySelectorAll('[data-pc-select]:checked')].map(el=>el.dataset.pcSelect)}
function refreshBulkPC(){const ids=selectedBulkPC(),box=Number($('kd-pc-bulk-box').value),count=ids.filter(id=>draft.pcBoxes.placements[id]!==box).length,free=PC_BOX_SIZE-pcBoxCounts(draft)[box];$('kd-pc-bulk-move').disabled=!count||count>free;$('kd-pc-bulk-move').textContent='Move selected ('+count+')';$('kd-pc-bulk-status').textContent=!ids.length?'Select stored Pokémon using their checkboxes.':count>free?'Destination has only '+free+' free slots; no move permitted.':count+' of '+ids.length+' selected will move · '+free+' destination slots free.';}
function selectedPCBox(){const v=$('kd-pc-box').value;return v===''||v==='all'?null:Number(v)}
function runBoxEdit(fn,message){try{const next=fn();if(JSON.stringify(next)===JSON.stringify(draft))return;snapshotParty();adventureHistoryDirty=true;draft=next;changed();toast(persist()?message:'Box changed in memory; export a backup.')}catch(e){toast(e.message)}}
function applyPartyPCTransaction(next,cleanBefore,announce=true){
 if(JSON.stringify(next)===JSON.stringify(draft))return;
 snapshotParty();adventureHistoryDirty=true;draft=next;assignmentToken++;party();changed();const event=next.adventureEvents.at(-1),member=event&&[...next.party,...next.pc].find(p=>p.instanceId===event.pokemonId);if(announce&&event&&member&&popupKinds.includes(event.kind))queueCatch(member.nickname||member.name,event.kind,member,event.id);const saved=persist();toast(saved?'PC transaction saved to draft; publish when ready.':'PC changed in memory; export backup before closing.');if(saved){publishQuick(cleanBefore);if(event&&['deposited','withdrawn'].includes(event.kind))void showPrivatePCMotion(event.kind);}
}
// One muted, local tray effect after a successful transfer; cannot cause a save or publication.
let pcMotionGeneration=0,cleanPCMotion=()=>{};
async function showPrivatePCMotion(kind){
 const token=++pcMotionGeneration;cleanPCMotion();
 const box=$('kd-trainer-box'),reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce), (forced-colors: active)');
 const eligible=()=>token===pcMotionGeneration&&box?.isConnected&&box.getClientRects().length>0&& !reduced?.matches;
 if(!eligible())return;
 const blob=await readProductionMotionClip(kind);
 if(!blob||!eligible())return;
 const video=document.createElement('video'),url=URL.createObjectURL(blob);let timer;
 const clean=()=>{clearTimeout(timer);reduced?.removeEventListener('change',clean);video.pause();video.removeAttribute('src');video.load();video.remove();URL.revokeObjectURL(url);if(cleanPCMotion===clean)cleanPCMotion=()=>{}};
 cleanPCMotion=clean;reduced?.addEventListener('change',clean,{once:true});video.className='kd-pc-living-transfer';video.dataset.kind=kind;video.setAttribute('aria-hidden','true');video.muted=true;video.playsInline=true;
 video.onended=video.onerror=clean;box.append(video);video.src=url;timer=setTimeout(clean,2700);await video.play().catch(clean);
}
function runPC(pcId){
 try{const cleanBefore=!dirty;const next=transferPokemon(draft,{slot:Number($('kd-pc-slot').value),pcId,box:pcId===undefined?selectedPCBox()??undefined:undefined});applyPartyPCTransaction(next,cleanBefore)}catch(e){toast(e.message)}
}
// Operator-only feedback; state and publication complete before visual effects.
const trainerSurfaceMotion=new WeakMap();
function animateTrainerSurface(element,kind){
 if(!element?.isConnected||!element.getClientRects().length||typeof element.animate!=='function'||globalThis.matchMedia?.('(prefers-reduced-motion: reduce), (forced-colors: active)').matches)return;
 try{trainerSurfaceMotion.get(element)?.cancel();const travel={
   open:[{transform:'translateY(10px)',opacity:.55},{transform:'translateY(0)',opacity:1}],
   previous:[{transform:'translateX(-12px)',opacity:.6},{transform:'none',opacity:1}],
   next:[{transform:'translateX(12px)',opacity:.6},{transform:'none',opacity:1}],
   exchange:[{transform:'translateY(5px)',opacity:.6},{transform:'none',opacity:1}],
   release:[{boxShadow:'inset 0 0 0 14px #82f5d5aa'},{boxShadow:'inset 0 0 0 0 transparent'}],
   scan:[{clipPath:'inset(0 0 65% 0)'},{clipPath:'inset(0)'}]
  };
  const frames=travel[kind]|| (kind==='selection'?[{opacity:.76},{opacity:1}]:[{boxShadow:'inset 0 0 0 2px #31745f, inset 0 0 22px #8fe2c5'},{boxShadow:'inset 0 0 0 1px #31745f, inset 0 0 3px #8fe2c5'},{boxShadow:getComputedStyle(element).boxShadow}]);const animation=element.animate(frames,{duration:kind==='transfer'?320:175,easing:'ease-out'});trainerSurfaceMotion.set(element,animation);const cleanup=()=>{if(trainerSurfaceMotion.get(element)===animation)trainerSurfaceMotion.delete(element)};animation.onfinish=cleanup;animation.oncancel=cleanup;}catch{/* presentation must never affect a transaction */}
}
function runTrainerTransfer(source,target){
 try{const cleanBefore=!dirty,before=draft,next=transferTrainerPokemon(draft,{source,target});if(source.kind==='pc'&&target.kind==='pc')runBoxEdit(()=>next,'Cell positions saved privately. Nothing published.');else applyPartyPCTransaction(next,cleanBefore,source.kind!==target.kind);
  if(before!==draft&&draft===next&&source.id){const matches=target.kind==='pc'?pcBoxCells(draft,target.box)[target.cell]===source.id:draft.party[target.slot]?.instanceId===source.id;
   if(matches){const element=target.kind==='pc'?document.querySelector('#kd-trainer-cells [data-trainer-position="'+target.cell+'"]'):document.querySelector('#kd-trainer-party [data-trainer-party="'+target.slot+'"]');const origin=source.kind==='party'?document.querySelector('[data-trainer-party="'+source.slot+'"]'):document.querySelector('[data-trainer-position="'+source.cell+'"]');
    if(source.kind==='party'||selectedPCBox()===source.box)animateTrainerSurface(origin,target.id?'exchange':'release');
    if(target.kind!=='pc'||selectedPCBox()===target.box){
     animateTrainerSurface(element,'transfer');
     if(element&&document.activeElement===document.body)element.focus({preventScroll:true});
    }}
  }
 }catch(e){toast(e.message)}
}
function renderTrainerPC(state,box,visible){
 const $=id=>document.getElementById(id),root=$('kd-pc'),trainer=$('kd-trainer-box'),grid=$('kd-pc-grid'),toggle=$('kd-trainer-view');if(!trainer||!grid||!toggle)return;
 const compatible=box!==null&&!$('kd-pc-search').value.trim()&&$('kd-pc-filter').value==='all'&&$('kd-pc-sort').value==='storage';
 const compact=compatible&&root.dataset.trainerList!=='true'&&!grid.querySelector('[data-pc-select]:checked');
 const token=++trainerRenderToken;cancelTrainerMove=()=>{};trainer.hidden=!compact;trainer.dataset.moving='false';trainer.onkeydown=null;grid.dataset.trainerCompact=String(compact);toggle.textContent=box===null?'Open visual box':!compatible?'Visual box requires storage order':compact?'List view / bulk moves':'Visual box';toggle.disabled=box!==null&&!compatible;toggle.setAttribute('aria-pressed',String(compact));
 const cards=[...grid.querySelectorAll('article.kd-pc-card')];for(const card of cards){card.hidden=false;delete card.dataset.trainerSelected;for(const check of card.querySelectorAll('[data-pc-select]'))check.closest('label').hidden=false}
 if(!compact){delete trainer.dataset.openBox;return}
 const previousBox=trainer.dataset.openBox;
 trainer.dataset.openBox=String(box);
 $('kd-trainer-box-title').textContent=state.pcBoxes.names[box]+' · '+visible.length+' / '+PC_BOX_SIZE;
 const cells=$('kd-trainer-cells'),party=$('kd-trainer-party'),pickPC=$('kd-trainer-pick-pc'),pickParty=$('kd-trainer-pick-party'),cancel=$('kd-trainer-cancel'),moveStatus=$('kd-trainer-move-status');
 const prior=document.activeElement?.dataset?.trainerCell,priorCell=document.activeElement?.dataset?.trainerPosition,priorParty=document.activeElement?.dataset?.trainerParty;
 const ids=new Map(cards.map(card=>[card.querySelector('[data-pc-id]')?.dataset.pcId,card])),byId=new Map(visible.map(p=>[p.instanceId,p])),positions=pcBoxCells(state,box);
 let selected=byId.has(root.dataset.trainerSelected)?root.dataset.trainerSelected:visible[0]?.instanceId||'',picked=null,dragged=null;
 function partyEndpoint(i){const p=state.party[i];return {kind:'party',slot:i,id:occupiedPokemon(p)?p.instanceId:''}}
 function pcEndpoint(i){return {kind:'pc',box,cell:i,id:positions[i]||''}}
 function updateMove(){if(token!==trainerRenderToken)return;const active=picked||dragged;trainer.dataset.moving=String(!!active);trainer.dataset.pickup=String(!!picked);trainer.dataset.moveKind=active?.kind||'';pickPC.disabled=!!active||!selected;pickParty.disabled=!!active||!partyEndpoint(Number($('kd-pc-slot').value)).id;cancel.hidden=!active;const member=active&&(active.kind==='party'?state.party[active.slot]:byId.get(active.id));
  moveStatus.textContent=dragged?'Choose a destination. Occupied destinations exchange Pokémon. Escape cancels.':member?'Moving '+privateSpeciesLabel(member)+' · Choose a party slot or cell. Occupied slots swap. Escape cancels.':'';
  for(const b of trainer.querySelectorAll('[data-lifted]'))b.removeAttribute('data-lifted');
  if(active)(active.kind==='party'?party.children[active.slot]:cells.children[active.cell])?.setAttribute('data-lifted','true');}
 function clearMove(){picked=null;dragged=null;updateMove();}cancelTrainerMove=clearMove;
 function complete(source,target){if(token!==trainerRenderToken)return;clearMove();if(source.kind==='pc')root.dataset.trainerSelected=source.id;runTrainerTransfer(source,target);}
 function attachTarget(button,target){
  const previewDestination=()=>{
   const source=picked;
   if(!source||token!==trainerRenderToken)return;
   const label=e=>privateSpeciesLabel(e.kind==='party'?state.party[e.slot]:byId.get(e.id));
   const place=e=>e.kind==='party'?'Party '+(e.slot+1):'Cell '+(e.cell+1);
   moveStatus.textContent=source.id===target.id?'Holding '+label(source)+' · Choose another position':label(source)+' · '+place(source)+(target.id?' ⇄ '+label(target)+' · ':' → ')+place(target);
  };
  button.onfocus=button.onpointerenter=previewDestination;
  if(target.id){button.draggable=true;button.ondragstart=e=>{if(token!==trainerRenderToken||picked||!e.dataTransfer){e.preventDefault();return}dragged=target;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','KappaDex private move');updateMove();};button.ondragend=clearMove;}
  button.ondragover=e=>{if(!dragged)return;e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='move';};
  button.ondrop=e=>{if(!dragged)return;e.preventDefault();complete(dragged,target);};
 }
 function choose(id,interactive=false){const changedSelection=selected!==id;selected=id;root.dataset.trainerSelected=id;for(const card of cards){const current=card.querySelector('[data-pc-id]')?.dataset.pcId;card.hidden=current!==id;card.dataset.trainerSelected=String(current===id);for(const check of card.querySelectorAll('[data-pc-select]'))check.closest('label').hidden=true;if(interactive&&changedSelection&&current===id)animateTrainerSurface(card.querySelector('.kd-pc-art')||card,'scan')}for(const button of cells.querySelectorAll('button[data-trainer-cell]'))button.setAttribute('aria-pressed',String(button.dataset.trainerCell===id));updateMove();}
 pickPC.onclick=()=>{const index=positions.indexOf(selected);if(index>=0){picked=pcEndpoint(index);updateMove();cells.querySelector('[data-trainer-position="'+index+'"]')?.focus()}};
 pickParty.onclick=()=>{const source=partyEndpoint(Number($('kd-pc-slot').value));if(source.id){picked=source;updateMove();cells.querySelector('button')?.focus()}};
 cancel.onclick=()=>{clearMove();(selected?pickPC:pickParty).focus()};trainer.onkeydown=e=>{if(e.key==='Escape'&&(picked||dragged)){e.preventDefault();e.stopPropagation();cancel.click()}};
 cells.replaceChildren();party.replaceChildren();
 for(const [i,p] of state.party.entries()){
  const b=document.createElement('button'),target=partyEndpoint(i);b.type='button';b.dataset.trainerParty=String(i);b.setAttribute('aria-pressed',String($('kd-pc-slot').value===String(i)));b.textContent=(i+1)+' · '+privateSpeciesLabel(p);
  if(p.instanceId){
   const img=privateSpriteElement(linkArtworkMember(p));
   if(img){
    const art=document.createElement('span');art.className='kd-pc-art'+(p.artFrames===2?' strip':'');
    art.setAttribute('aria-hidden','true');art.append(img);b.prepend(art);
   }
   b.title=[privateSpeciesLabel(p),p.level?'Lv. '+p.level:'',p.shiny?'Shiny':'',p.status].filter(Boolean).join(' · ');
  }
  b.onclick=()=>{if(picked){complete(picked,target);return}const sel=$('kd-pc-slot');sel.value=String(i);sel.dispatchEvent(new Event('change',{bubbles:true}));};attachTarget(b,target);party.append(b);
 }
 for(let i=0;i<PC_BOX_SIZE;i++){
  const target=pcEndpoint(i),p=byId.get(target.id),cell=document.createElement('button');cell.type='button';cell.className='kd-trainer-cell';cell.dataset.trainerPosition=String(i);
  if(p){cell.dataset.trainerCell=p.instanceId;const label=privateSpeciesLabel(p)+(p.shiny?' · Shiny':'');cell.setAttribute('aria-label','Cell '+(i+1)+' · '+label);cell.title=label;
   const img=privateSpriteElement(linkArtworkMember(p));if(img){const sprite=document.createElement('div');sprite.className='kd-pc-art'+(p.artFrames===2?' strip':'');sprite.append(img);cell.append(sprite)}else{const fallback=document.createElement('span');fallback.className='kd-trainer-fallback';fallback.textContent='◉';fallback.setAttribute('aria-hidden','true');cell.append(fallback)}
   const name=document.createElement('span');name.className='kd-trainer-name';name.textContent=label;cell.append(name);
  }else{cell.classList.add('kd-trainer-empty');cell.setAttribute('aria-label','Empty cell '+(i+1));cell.textContent='·'}
  cell.onclick=()=>{if(picked)complete(picked,target);else if(p){choose(p.instanceId,true);animateTrainerSurface(cell,'selection')}else toast('Pick up a Pokémon before choosing an empty cell.')};attachTarget(cell,target);cells.append(cell);
 }
 choose(selected);
 if(previousBox!==String(box))animateTrainerSurface(cells,previousBox===undefined?'open':Number(previousBox)<box?'next':'previous');
 if(prior){const same=[...cells.querySelectorAll('button')].find(b=>b.dataset.trainerCell===prior);(same||cells.querySelector('[data-trainer-position="'+priorCell+'"]'))?.focus({preventScroll:true});}
 else if(priorCell!==undefined)cells.querySelector('[data-trainer-position="'+priorCell+'"]')?.focus({preventScroll:true});
 if(priorParty!==undefined) [...party.querySelectorAll('button')].find(b=>b.dataset.trainerParty===priorParty)?.focus({preventScroll:true});
}
function renderPC(){
 if(!$('kd-pc'))return;const slot=$('kd-pc-slot'),old=slot.value||'0',q=$('kd-pc-search').value.trim().toLowerCase(),pc=draft.pc||[],events=draft.adventureEvents||[];
 const inspect=$('kd-pc-inspect'),selectedId=inspect.value,box=selectedPCBox(),filter=$('kd-pc-filter').value,sort=$('kd-pc-sort').value,category=$('kd-timeline-category').value,timelineQuery=$('kd-timeline-search').value;const fingerprint=JSON.stringify([draft.party,pc,draft.pcBoxes,draft.pokemonManagement,events,draft.pendingCaptures,draft.encounterLog,draft.journal,draft.linkEvidence,draft.archivedPokemon,draft.hallOfFame,q,old,selectedId,box,filter,sort,category,timelineQuery,timelineLimit]);if(pcFingerprint===fingerprint)return;pcFingerprint=fingerprint;
 slot.replaceChildren(...draft.party.map((p,i)=>new Option((i+1)+' · '+privateSpeciesLabel(p),String(i))));slot.value=old;
 const occupied=occupiedPokemon(draft.party[Number(slot.value)]);
 const counts=pcBoxCounts(draft),boxSelect=$('kd-pc-box');boxSelect.replaceChildren(new Option('All boxes · '+pc.length+' / '+PC_CAPACITY,'all'),...draft.pcBoxes.names.map((name,i)=>new Option(name+' · '+counts[i]+' / '+PC_BOX_SIZE,String(i))));boxSelect.value=box===null?'all':String(box);$('kd-pc-rename').disabled=box===null;$('kd-box-prev').disabled=box===0;$('kd-box-next').disabled=box===draft.pcBoxes.names.length-1;$('kd-box-all').disabled=box===null;
 $('kd-pc-deposit').disabled=!occupied||pc.length>=PC_CAPACITY||box!==null&&counts[box]>=PC_BOX_SIZE;
 $('kd-pc-count').textContent=pc.length+' / '+PC_CAPACITY+' stored';
 const pendingGrid=$('kd-pending-grid');pendingGrid.replaceChildren();const count=draft.pendingCaptures.length;$('kd-resume-pending').hidden=!count;$('kd-resume-pending').textContent='Resume placement ('+count+')';$('kd-pending-status').hidden=!count;$('kd-pending-status').textContent=count?count+' recorded acquisition'+(count===1?' awaits':'s await')+' placement. Resume the existing capture; do not record it again.':'';if(!count&&$('quick-add-feedback').textContent.startsWith('Capture pending'))$('quick-add-feedback').textContent='No pending placement. Check the party or PC for recorded Pokémon.';for(const item of draft.pendingCaptures){const row=document.createElement('div');row.className='kd-history-row';const text=document.createElement('strong');text.textContent=item.pokemon.name+' · '+item.method;row.append(text);for(const [label,discard] of [['Place',false],['Discard',true]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.pendingId=item.pokemon.instanceId;b.dataset.discard=String(discard);row.append(b)}pendingGrid.append(row)}if(!draft.pendingCaptures.length)pendingGrid.textContent='No pending captures.';
 const grid=$('kd-pc-grid'),bulk=$('kd-pc-bulk-box'),destination=bulk.value;bulk.replaceChildren(...draft.pcBoxes.names.map((name,i)=>new Option(name+' · '+counts[i]+'/'+PC_BOX_SIZE,String(i))));bulk.value=destination||String(box??0);grid.replaceChildren();
 const visible=selectPCPokemon(draft,{box,query:q,filter,sort});$('kd-pc-results').textContent=visible.length+' shown · '+(box===null?'All boxes':draft.pcBoxes.names[box]);
 for(const p of visible){const card=document.createElement('article');card.className='kd-pc-card';const visual=matchedVisualTypes(draft,p);if(visual.length){card.dataset.amObservedType=visual[0];card.title='Last accepted observed types: '+visual.join(' / ')}
  if(privateSpritePreview(linkArtworkMember(p))){const art=document.createElement('div');art.className='kd-pc-art'+(p.artFrames===2?' strip':'');const img=privateSpriteElement(linkArtworkMember(p));if(img)art.append(img);card.append(art)}
  const title=document.createElement('strong');title.textContent=privateSpeciesLabel(p)+(p.shiny?' ✦':'');
  if(p.nickname&&p.name&&p.nickname!==p.name){
   const species=document.createElement('small');species.textContent=' ('+p.name+')';
   title.replaceChildren(document.createTextNode(p.nickname),species,document.createTextNode(p.shiny?' ✦':''));
  }const meta=document.createElement('small');meta.textContent=[p.formLabel||'',p.level?'Lv. '+p.level:'',ballName(p),p.status,p.hp==null?'':'HP '+p.hp+'%'].filter(Boolean).join(' · ');const ball=document.createElement('span');ball.className='kd-pc-ball';ball.innerHTML=captureIcon(p);
  const b=document.createElement('button');b.type='button';b.dataset.pcId=p.instanceId;b.textContent=occupied?'Swap with slot '+(Number(slot.value)+1):'Withdraw to slot '+(Number(slot.value)+1);const view=document.createElement('button');view.type='button';view.dataset.pcInspect=p.instanceId;view.textContent='Inspect history';const location=draft.pcBoxes.placements[p.instanceId],locationLabel=document.createElement('small');locationLabel.textContent=draft.pcBoxes.names[location];const move=document.createElement('select');move.setAttribute('aria-label','Move '+(p.nickname||p.name)+' to box');const populateBoxes=()=>{
   if(move.options.length>1)return;
   move.replaceChildren(...draft.pcBoxes.names.map((name,i)=>{const o=new Option(name+' · '+counts[i]+'/'+PC_BOX_SIZE,String(i));o.disabled=i!==location&&counts[i]>=PC_BOX_SIZE;return o}));move.value=String(location);
  };
  if(visible.length>90){
   move.add(new Option(draft.pcBoxes.names[location],String(location)));
   for(const type of ['pointerdown','focus','keydown'])move.addEventListener(type,populateBoxes,{once:true});
  }else populateBoxes();const moveButton=document.createElement('button');moveButton.type='button';moveButton.dataset.pcMove=p.instanceId;moveButton.textContent='Move to box';const flags=pokemonManagement(draft,p.instanceId),flagLabel=document.createElement('small');flagLabel.textContent=[flags.favorite?'Favorite':'',flags.protected?'Protected':''].filter(Boolean).join(' · ');flagLabel.hidden=!flagLabel.textContent;
  const selectLabel=document.createElement('label'),checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.dataset.pcSelect=p.instanceId;checkbox.setAttribute('aria-label','Select '+(p.nickname||p.name)+' for bulk move · '+p.instanceId.slice(-6));selectLabel.append(checkbox,document.createTextNode(' Select for move'));
  card.append(title,ball,meta,locationLabel,flagLabel,selectLabel,move,moveButton,view,b);grid.append(card);
 }
 if(!grid.children.length){const p=document.createElement('p');p.textContent=pc.length?'No matching stored Pokémon.':'Your PC is empty.';grid.append(p)}refreshBulkPC();renderTrainerPC(draft,box,visible);
 const individuals=new Map();for(const e of events){individuals.set(e.pokemonId,{name:e.name,location:'Historical'});if(e.otherId)individuals.set(e.otherId,{name:e.otherName,location:'Historical'})}
 for(const [i,p] of draft.party.entries())if(occupiedPokemon(p))individuals.set(p.instanceId,{...p,location:'Party · slot '+(i+1)});
 for(const p of pc)individuals.set(p.instanceId,{...p,location:'PC · '+draft.pcBoxes.names[draft.pcBoxes.placements[p.instanceId]]});
 for(const item of draft.pendingCaptures)individuals.set(item.pokemon.instanceId,{...item.pokemon,location:'Pending placement'});for(const item of draft.archivedPokemon||[])individuals.set(item.pokemon.instanceId,{...item.pokemon,location:'Archived · '+item.reason,archiveReason:item.reason});
 inspect.replaceChildren(new Option('All Pokémon / all events',''),...[...individuals.entries()].map(([id,p])=>new Option(privateSpeciesLabel(p)+' · '+p.location+' · '+id.slice(-6),id)));if(individuals.has(selectedId))inspect.value=selectedId;
 const details=$('kd-pc-details');details.replaceChildren();const selected=individuals.get(inspect.value);
 if(selected){const label=document.createElement('strong');label.textContent=(selected.nickname||selected.name)+(selected.shiny?' ✦':'');const summary=document.createElement('p');summary.textContent=[selected.location,selected.nickname?selected.name:'',selected.level?'Lv. '+selected.level:'',selected.status,selected.hp==null?'':'HP '+selected.hp+'%',ballName(selected),selected.formLabel].filter(Boolean).join(' · ');details.append(label,summary);const observed=linkMember(draft,inspect.value);if(observed){const box=document.createElement('section');box.className='kd-link-inspector';const visual=observedVisualTypes(observed);if(visual.length)box.dataset.amObservedType=visual[0];const title=document.createElement('h4');title.textContent='Last accepted game observation (private)';box.append(title);const obs=lastLinkObservation(draft);const row=document.createElement('p');row.textContent='Save '+(obs?.saveCount??'unknown')+' · '+(obs?new Date(obs.at).toLocaleString():'Unknown date');box.append(row);if(!observed.egg){const values=[['Observed identity',[observed.name,observed.form,observed.level===null?'':'Lv. '+observed.level].filter(Boolean).join(' · ')],['Types',observed.types.join(' / ')],['HP',observed.hp!==null&&observed.totalHp!==null?observed.hp+'/'+observed.totalHp:'Unknown'],['Ability',observed.ability],['Item',observed.item],['Nature',observed.nature],['Status',observed.status],['IV (source order)',observed.iv?.map(v=>v??'Unknown').join(' / ')],['EV (source order)',observed.ev?.map(v=>v??'Unknown').join(' / ')],['Moves',observed.moves.map(m=>m.name+' ('+(m.pp??'?')+'/'+(m.maxpp??'?')+')').join(' · ')]];for(const [key,value] of values){const p=document.createElement('p');p.textContent=key+': '+(value||'Unknown');box.append(p)}}else{const p=document.createElement('p');p.textContent='Egg details concealed.';box.append(p)}details.append(box)}const bio=pokemonBiography(draft,inspect.value);if(bio){const evidence=document.createElement('p');const acquisition=bio.acquisition;evidence.textContent=acquisition?['First recorded acquisition: '+acquisition.method,acquisition.at||'date unknown',acquisition.name||'species unknown',acquisition.level?'Lv. '+acquisition.level:'level unknown',acquisition.ball||'ball unknown'].join(' · '):'No acquisition event recorded for this individual.';const gaps=document.createElement('small');gaps.textContent='Historical forms, nicknames, held items and individual encounter links are not recorded. Current details do not establish past values.'+(bio.conflictingEventIds?' Conflicting event IDs omitted from biography totals.':'');const card=document.createElement('section');card.className='kd-biography-card';const h=document.createElement('h4');h.textContent='Recorded biography';card.append(h,evidence);const facts=document.createElement('dl');for(const [k,v] of [['Direct events',bio.counts.primary],['Related events',bio.counts.related],['Evolutions',bio.evolutions.length],['Placement events',bio.counts.storageEvents],['Faint events',bio.counts.faintEvents]]){const cell=document.createElement('div'),term=document.createElement('dt'),value=document.createElement('dd');term.textContent=k;value.textContent=v;cell.append(term,value);facts.append(cell)}card.append(facts);if(bio.evolutions.length){const title=document.createElement('h5');title.textContent='Recorded evolution history';const list=document.createElement('ol');for(const row of bio.evolutions){const li=document.createElement('li');li.textContent=(row.from||'Unknown')+' → '+(row.to||'Unknown')+' · '+(row.at||'date unknown');list.append(li)}card.append(title,list)}card.append(gaps);details.append(card)}
 if(privateSpritePreview(linkArtworkMember(selected))){const art=document.createElement('div');art.className='kd-pc-art'+(selected.artFrames===2?' strip':'');const visual=matchedVisualTypes(draft,selected);if(visual.length){art.dataset.amObservedType=visual[0];art.title='Last accepted observed types: '+visual.join(' / ')}const img=privateSpriteElement(linkArtworkMember(selected));if(img)art.append(img);details.prepend(art)}
 if(selected.location.startsWith('Party')||selected.location.startsWith('PC')){const flags=pokemonManagement(draft,inspect.value),id=inspect.value;for(const [key,on,off] of [['favorite','Remove favorite','Mark favorite'],['protected','Remove archive protection','Protect from archiving']]){const button=document.createElement('button');button.type='button';button.dataset.pcManagement=key;button.textContent=flags[key]?on:off;button.setAttribute('aria-pressed',String(flags[key]));button.onclick=()=>{try{commitPrivateAdventure(setPokemonManagement(draft,id,{[key]:!flags[key]}));toast('Individual management preference saved privately.')}catch(e){toast(e.message)}};details.append(button)}const archiveButton=document.createElement('button');archiveButton.disabled=flags.protected;archiveButton.type='button';archiveButton.textContent=flags.protected?'Archive blocked by protection':'Archive individual record';archiveButton.onclick=async()=>{const initial=draft;const reason=await askLocalInput('Archive reason',{value:'not-observed',options:['not-observed','retired','confirmed-memorial'].map(value=>({value})),help:'Does not write to the game or automatically mark a death.'});if(reason===null)return;if(!confirm('Archive this individual from the active roster while preserving its full snapshot and history? Link pairing must be reviewed before the next sync.'))return;try{if(draft!==initial||inspect.value!==id)throw Error('The selected Pokémon changed. Nothing was archived.');commitPrivateAdventure(archivePokemonRecord(draft,id,reason));toast('Record archived locally. Nothing published.')}catch(e){toast(e.message)}};details.append(archiveButton)}
 if(selected.location.startsWith('Party')){const b=document.createElement('button');b.type='button';b.textContent='Edit party Pokémon';b.onclick=()=>{const i=draft.party.findIndex(p=>p.instanceId===inspect.value);if(i>=0){desk.tab('party');party([i])}};details.append(b)}
 }else{details.textContent='Select an individual Pokémon to inspect its current details and filter its recorded history.'}
 const history=$('kd-pc-history');history.replaceChildren();const matching=adventureTimeline(draft,{query:timelineQuery,category,pokemonId:inspect.value});$('kd-timeline-count').textContent=Math.min(timelineLimit,matching.length)+' of '+matching.length+' events';$('kd-timeline-more').hidden=matching.length<=timelineLimit;
 if(!matching.length){const p=document.createElement('p');p.textContent='No recorded events for this selection.';history.append(p)}
 let previousDay='';for(const entry of matching.slice(0,timelineLimit)){const day=/^\d{4}-\d{2}-\d{2}/.test(entry.at)?entry.at.slice(0,10):'Undated';if(day!==previousDay){const heading=document.createElement('h4');heading.className='kd-timeline-day';heading.textContent=day;history.append(heading);previousDay=day}const row=document.createElement('div');row.className='kd-history-row';const content=document.createElement('div');content.className='kd-timeline-copy';const categoryLabel=document.createElement('small');categoryLabel.textContent=entry.category.toUpperCase();const label=document.createElement('strong');label.textContent=entry.title;const detail=document.createElement('small');detail.textContent=entry.detail;const date=document.createElement('small');date.textContent=entry.at;content.append(categoryLabel,label,detail,date);row.append(content);const e=entry.event;if(e){const checkpoint=document.createElement('button');checkpoint.type='button';checkpoint.textContent='Party evidence';checkpoint.setAttribute('aria-expanded','false');const evidence=document.createElement('p');evidence.hidden=true;checkpoint.onclick=()=>{evidence.hidden=!evidence.hidden;checkpoint.setAttribute('aria-expanded',String(!evidence.hidden));if(!evidence.hidden){const result=historicalPartyEvidence(draft,e.id);evidence.textContent=result?'Recorded order '+result.recordedOrder+' · Incomplete historical membership; slots unknown. '+(result.capacityConflict?'Conflicting capacity evidence; not a valid lineup. ':'')+(result.ambiguousTransitions||result.conflictingEventIds?'Some transitions ambiguous or conflicting. ':'')+(result.members.map(p=>(p.name||'Unknown')+(p.level?' Lv. '+p.level:'')).join(' · ')||'No membership evidence.'):'Checkpoint unavailable.'}};row.append(checkpoint,evidence)}if(e&&canConfirmLinkAcquisition(draft,e.id)){const method=document.createElement('select');method.setAttribute('aria-label','Confirm acquisition method for '+e.name);for(const [value,label] of [['caught','Wild capture'],['gift','Gift'],['trade','Trade'],['starter','Starter'],['hatched','Hatched']])method.add(new Option(label,value));const confirmButton=document.createElement('button');confirmButton.type='button';confirmButton.textContent='Confirm acquisition';confirmButton.onclick=()=>{if(!confirm('Confirm the selected acquisition method for this existing individual? The confirmation time is recorded, not an inferred capture time. No new Pokémon or automatic effect will be created.'))return;try{commitPrivateAdventure(confirmLinkAcquisition(draft,e.id,method.value));toast('Acquisition confirmed; no duplicate or public effect.')}catch(err){toast(err.message)}};row.append(method,confirmButton)}if(e&&popupKinds.includes(e.kind)){const replay=document.createElement('button');replay.type='button';replay.textContent=e.kind==='caught'?'Queue capture replay':'Queue '+e.kind+' replay';replay.onclick=()=>{const p=[...draft.party,...(draft.pc||[]),...draft.pendingCaptures.map(x=>x.pokemon)].find(p=>p.instanceId===e.pokemonId);queueCatch(e.name,e.kind,p||{shiny:e.shiny,ball:e.ball})};row.append(replay)}history.append(row)}
}
// Reuse the canonical projected ball icon and local sprite, never fetch an unknown variant.
function captureIdentityCard(p,caption){
 const card=document.createElement('div');card.className='kd-placement-identity';
 const art=document.createElement('div');art.className='kd-pc-art'+(p?.artFrames===2?' strip':'');
 if(privateSpritePreview(linkArtworkMember(p))){const im=privateSpriteElement(linkArtworkMember(p));if(im)art.append(im)}else{const icon=captureIcon(p||{ball:'Poké Ball'});if(icon)art.innerHTML=icon;else art.textContent='◉'}
 const identity=document.createElement('div'),tag=document.createElement('small'),name=document.createElement('strong'),meta=document.createElement('small');
 tag.textContent=caption;name.textContent=p?.nickname||p?.name||'Empty slot';meta.textContent=[p?.nickname?p.name:'',p?.shiny?'Shiny':'',p?.level?'Lv. '+p.level:'',p?ballName(p):'',p?.status||''].filter(Boolean).join(' · ');
 identity.append(tag,name,meta);card.append(art,identity);return card;
}
function chooseCaptureDestination(p,publishNow=false){
 return new Promise(resolve=>{
  const dialog=document.createElement('dialog');dialog.className='kd-capture-dialog';
  const title=document.createElement('h3');title.textContent='Place '+p.name+(p.shiny?' ✦':'');
  const desc=document.createElement('p');desc.textContent='Acquisition recorded. Choose a destination; occupied slots send the previous Pokémon to the PC. Placement does not replay the capture effect.'+(p.image?'':' Sprite unavailable; your Pokémon is still recorded. Assign artwork later.');
  const select=document.createElement('select');select.setAttribute('aria-label','Capture destination');
  const planned=captureDestinations(draft),counts=pcBoxCounts(draft);const boxLabel=document.createElement('label');boxLabel.textContent='Storage destination';const boxSelect=document.createElement('select');boxSelect.setAttribute('aria-label','Capture storage box');for(const [i,name] of draft.pcBoxes.names.entries()){const o=new Option(name+' · '+counts[i]+'/'+PC_BOX_SIZE,String(i));o.disabled=counts[i]>=PC_BOX_SIZE;boxSelect.add(o)}const selectedBox=selectedPCBox(),firstOpen=counts.findIndex(n=>n<PC_BOX_SIZE);boxSelect.value=String(selectedBox!==null&&counts[selectedBox]<PC_BOX_SIZE?selectedBox:firstOpen);boxLabel.append(boxSelect);
  for(const choice of planned){const member=choice.destination==='pc'?null:draft.party[choice.destination],label=member?'Slot '+(choice.destination+1)+' · '+(choice.occupied?'Replace '+(member.nickname||member.name||'Unnamed'):'Empty'):'Send directly to PC';const option=new Option(label,String(choice.destination));option.disabled=!choice.available;select.add(option)}
  const preferred=planned.find(x=>x.available&&x.destination!=='pc'&&!x.occupied)||planned.find(x=>x.available&&x.destination==='pc')||planned.find(x=>x.available);
  if(preferred)select.value=String(preferred.destination);else{select.selectedIndex=-1;desc.textContent='PC and party are full. Capture remains pending; free a destination before placing it.';}
  const yes=document.createElement('button');yes.type='button';yes.className='primary';yes.textContent=publishNow?'Confirm & publish':'Confirm capture';yes.disabled=!preferred;const no=document.createElement('button');no.type='button';no.textContent='Place later';
  const actions=document.createElement('div');actions.className='actions';actions.append(yes,no);title.id='kd-capture-dialog-title';dialog.setAttribute('aria-labelledby',title.id);const summary=document.createElement('div');summary.className='kd-placement-summary';summary.setAttribute('aria-live','polite');
  const incoming=captureIdentityCard(p,'ACQUIRED');const updateDestination=()=>{summary.replaceChildren(incoming);const choice=planned.find(x=>String(x.destination)===select.value);boxLabel.hidden=!choice||choice.destination!=='pc'&&!choice.occupied;if(!choice)return;const caption=document.createElement('small');caption.className='kd-placement-arrow';const boxName=draft.pcBoxes.names[Number(boxSelect.value)]||'Available PC box';caption.textContent=choice.destination==='pc'?'Send to '+boxName:'Party slot '+(choice.destination+1)+(choice.occupied?' · outgoing to '+boxName:'');summary.append(caption);if(choice.destination!=='pc'&&choice.occupied)summary.append(captureIdentityCard(draft.party[choice.destination],'MOVE TO PC'))};
  select.addEventListener('change',updateDestination);boxSelect.addEventListener('change',updateDestination);updateDestination();dialog.append(title,desc,select,boxLabel,summary,actions);document.body.append(dialog);
  let done=false;function finish(value){if(done)return;done=true;dialog.close();dialog.remove();resolve(value)}
  yes.onclick=()=>{try{const choice=planned.find(x=>String(x.destination)===select.value);const destination=validateCaptureDestination(draft,choice);const needsBox=destination==='pc'||choice.occupied;const box=needsBox&&boxSelect.value!==''?Number(boxSelect.value):undefined;if(needsBox&&(box===undefined||pcBoxCounts(draft)[box]>=PC_BOX_SIZE))throw Error('Storage box changed or is full. Choose again from pending placement.');finish({destination,box})}catch(e){toast(e.message);finish(null)}};no.onclick=()=>finish(null);dialog.addEventListener('cancel',e=>{e.preventDefault();finish(null)});dialog.showModal();
 });
}
async function runProgress(i,action){const p=draft.party[i],cleanBefore=!dirty;if(action==='caught'){if(await queueMemberPopup(p.name,'caught',p))publishQuick(cleanBefore);return}let value;if(action==='evolved'||action==='hatched'){value=await askLocalInput(action==='evolved'?'New evolved species':'Hatched Pokémon species',{value:p.name,maxLength:48});if(!value?.trim())return}if(action==='status'){value=await askLocalInput('Pokémon status',{value:p.status,options:statuses.map(value=>({value}))});if(!statuses.includes(value))return}try{if(draft.party[i]!==p)return toast('Party changed; review the action again.');const next=progressPokemon(draft,i,action,value);if(JSON.stringify(next)===JSON.stringify(draft))return;snapshotParty();assignmentToken++;adventureHistoryDirty=true;draft=next;party([i]);changed();const event=next.adventureEvents.at(-1),member=draft.party[i];if(event&&popupKinds.includes(event.kind)&&event.kind!=='damaged')queueCatch(member.nickname||member.name,event.kind,member,event.id);persist();publishQuick(cleanBefore)}catch(e){toast(e.message)}}
// One revision-guarded transaction path for private Link and archive changes.
// No published endpoint calls, automatic effects or cross-window lock claims.
const canCommitLinkDraft=()=>online&&!busy&&!storageFailed&&!draftSavePending&&!conflictNow()&&!platform.recoveryBlocked?.();
const canCommitPrivateAdventure=()=>canCommitLinkDraft()&&pendingCatchEvents.length===0;
const draftTransactionOptions={store:platform,encodeDraft:platform.encodeDraft,
 readContext:()=>({draft,live,base,revision:rev,baseFingerprint,liveFingerprint,pendingCatchIds:pendingCatchEvents.map(e=>e.id)}),
 canWrite:canCommitPrivateAdventure,plan:(_state,{next,rosterHistory})=>({next,rosterHistory}),persist:persistRejuvDraft,
 install:(saved,proposal)=>{if(proposal.rosterHistory)snapshotParty();adventureHistoryDirty=true;assignmentToken++;draft=saved.draft;base=saved.baseRevision;baseFingerprint=saved.baseFingerprint;if(!$('party').contains(document.activeElement))party();else $('party').addEventListener('focusout',()=>setTimeout(()=>{if(!$('party').contains(document.activeElement))party()},0),{once:true});changed();clearTimeout(saveTimer);draftSavePending=false;lastDraftSave=Date.now();status()}};
const privateAdventureTransaction=createLinkDraftTransaction(draftTransactionOptions);
const linkAdventureTransaction=createLinkDraftTransaction({...draftTransactionOptions,canWrite:canCommitLinkDraft,retainPendingEffects:true});
// Only the explicit, backup-confirmed New Adventure command may clear old draft effects.
// Link writes may preserve an exact existing queue; ordinary edits/reset stay strict.
const resetAdventureTransaction=createLinkDraftTransaction({...draftTransactionOptions,allowDraftChange:emptyAdventureReset});
async function backupGameConnection(state){
 const stamp=new Date().toISOString().replace(/[:.]/g,'-').slice(0,19);
 const response=await platform.request('/api/profiles',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({kind:'adventure',state,name:('Before game link: '+state.title.slice(0,18)+' · '+stamp).slice(0,60)})});
 const {id}=await response.json();
 if(!response.ok||typeof id!=='string'||!id)throw Error('Could not back up the current adventure. Free a slot in Saved Projects before retrying.');
}
function commitPrivateAdventure(next,{rosterHistory=true,expectedContext,resetAfterBackup=false,linkWrite=false}={}){
 const transaction=resetAfterBackup?resetAdventureTransaction:linkWrite?linkAdventureTransaction:privateAdventureTransaction;
 if(!(linkWrite&&!resetAfterBackup?canCommitLinkDraft():canCommitPrivateAdventure()))throw Error('Draft not ready; save or resolve pending publication first.');
 let ticket;try{ticket=expectedContext??transaction.getContext()}catch{throw Error('Private draft changed or is not saved. Resolve the draft before reviewing Link again.');}
 const outcome=transaction.commitDraft({next,rosterHistory},{expectedContext:ticket});
 if(outcome==='committed')return 'committed';
 if(outcome==='commit-unknown'){linkWriteUncertain=true;clearTimeout(saveTimer);storageFailed=true;status();throw Error('Private save outcome uncertain. Inspect recovery data and reopen the editor before retrying.');}
 throw Error('Private draft was not updated. Save or resolve the conflict, then review again.');
}
// Deliberately separate from the Link transaction. No auto-publish, new
// history entry, or replay of an already delivered receipt.
const stagedLinkReceipts=new Set();
function queueReviewedLinkTransfer(event){
 if(!canCommitPrivateAdventure()||stagedLinkReceipts.has(event?.id))return false;
 privateAdventureTransaction.getContext(); // reject changed or unsaved storage preimage
 const effect=reviewedTransferEffect(draft,event);if(!effect||[live.catchEvent,...(live.catchBatch||[])].some(e=>e?.id===effect.id))return false;
 if(!queueCatch(effect.member.nickname||effect.member.name,effect.kind,effect.member,effect.id))return false;
 stagedLinkReceipts.add(effect.id);if(stagedLinkReceipts.size>128)stagedLinkReceipts.delete(stagedLinkReceipts.values().next().value);
 if(!persist())throw Error('Effect queued in memory; local save unavailable. Inspect the queue before continuing.');return true;
}
// Saved catches can use the existing explicit Live graphics consent, but
// cannot publish an unrelated dirty draft, start an output, or replay.
function beginAutoCatch(){
 if(!$('kd-live-mode').checked||!canCommitPrivateAdventure()||dirty||JSON.stringify(draft)!==JSON.stringify(live)||holdingScenes.includes(live.scene)||!live.decor.catchAlerts||!live.decor.popups.caught.enabled||!catchPlacement(live.layouts[live.scene],live.decor.popups.caught))return null;
 return {revision:rev,instance:serverInstance,fingerprint:liveFingerprint};
}
async function publishAutoCatch(permit,accepted,ids,consent){
 const current=()=>permit&&consent()&&$('kd-live-mode').checked&&online&&!storageFailed&&!linkWriteUncertain&&!platform.recoveryBlocked?.()&&rev===permit.revision&&serverInstance===permit.instance&&liveFingerprint===permit.fingerprint&&!conflictNow();
 if(!current()||!canCommitPrivateAdventure()||JSON.stringify(draft)!==JSON.stringify(accepted))return false;
 const queue=assumedCatchDeliveries(draft,ids,{authorized:current(),alreadyDelivered:[...stagedLinkReceipts,...[live.catchEvent,...live.catchBatch].filter(Boolean).map(e=>e.id)]});
 if(!queue.length)return false;
 await Promise.all(queue.map(({member})=>liveCatchPending.get(member.instanceId)));
 if(!current()||JSON.stringify(draft)!==JSON.stringify(accepted))return false;
 const unsent=queue.filter(({member})=>!liveCatchReceipts.has(member.instanceId));
 if(!unsent.length)return false;
 privateAdventureTransaction.getContext();
 // Admissions reuse the existing published scene; never write a new design
 // revision merely to deliver a saved acquisition.
 let admitted=0;
 for(const {id,member:p} of unsent){
  if(!current()||JSON.stringify(draft)!==JSON.stringify(accepted))break;
  const art=await catchThumbnail(artworkSubject(p,{evidence:linkMember(accepted,p.instanceId),presentation:'party'}));
  if(!current()||JSON.stringify(draft)!==JSON.stringify(accepted))break;
  const event=cleanCatchEvent({id,kind:'caught',name:p.name,shiny:p.shiny,ball:ballName(p),at:Date.now(),assumedCaught:true,deliveryVersion:DELIVERY_VERSION,...art});
  if(!event)continue;
  try{
   const response=await platform.request('/api/live-catch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({instance:permit.instance,revision:permit.revision,writer:liveWriter,event}),signal:AbortSignal.timeout(2500)});
   const result=await response.json();
   if(response.ok&&result.accepted){admitted++;stagedLinkReceipts.add(id);if(stagedLinkReceipts.size>128)stagedLinkReceipts.delete(stagedLinkReceipts.values().next().value);noteOutput('admitted','admitted')}
   else noteOutput(result.reason,'blocked',response.status);
  }catch{noteOutput('offline','blocked')}
 }
 return admitted===unsent.length;
}
// Only a clean published baseline can authorize a subsequent observed transition.
// Capture the revision before reading/decoding; never auto-resolve conflicts.
function beginAutoEvolution(){
 if(!canCommitPrivateAdventure()||dirty||JSON.stringify(draft)!==JSON.stringify(live)||holdingScenes.includes(live.scene)||!live.decor.catchAlerts||!live.decor.popups.evolved.enabled||!catchPlacement(live.layouts[live.scene],live.decor.popups.evolved))return null;
 return {revision:rev,instance:serverInstance,fingerprint:liveFingerprint};
}
async function publishAutoEvolution(permit,accepted,presentation,consent){
 const current=()=>consent()&&online&&!storageFailed&&!linkWriteUncertain&&!platform.recoveryBlocked?.()&&rev===permit.revision&&serverInstance===permit.instance&&liveFingerprint===permit.fingerprint&&!conflictNow();
 if(!permit||!current()||!canCommitPrivateAdventure()||JSON.stringify(draft)!==JSON.stringify(accepted)||stagedLinkReceipts.has(presentation.id))return false;
 const member=observedEvolutionDelivery(draft,presentation,{authorized:current(),alreadyDelivered:[live.catchEvent,...live.catchBatch].filter(Boolean).map(e=>e.id)});
 if(!member)return false;
 privateAdventureTransaction.getContext();
 if(!queueCatch(presentation.name,'evolved',member,presentation.id,presentation))return false;
 stagedLinkReceipts.add(presentation.id);if(stagedLinkReceipts.size>128)stagedLinkReceipts.delete(stagedLinkReceipts.values().next().value);
 clearTimeout(saveTimer);if(!persist())return false;
 const exact=JSON.stringify(draft),allowed=()=>current()&&JSON.stringify(draft)===exact&&pendingCatchEvents.length===1&&pendingCatchEvents[0].id===presentation.id;
 return await publishGraphics({...permit,id:presentation.id,allowed})===true;
}
initPC();
function renderSessions(){
 const active=activeAdventureSession(draft),rows=draft.adventureSessions||[];
 $('kd-session-start').disabled=!!active;$('kd-session-end').disabled=!active;$('kd-session-name').disabled=!!active;
 $('kd-session-status').textContent=active?'Active: '+active.label+' · started '+new Date(active.startedAt).toLocaleString():'No active play session.';
 const list=$('kd-session-list');list.replaceChildren();
 for(const row of rows.slice(-20).reverse()){
  const recap=adventureSessionRecap(draft,row.id),chronicle=adventureSessionHighlights(draft,row.id),entry=document.createElement('section'),title=document.createElement('strong'),detail=document.createElement('p'),button=document.createElement('button');
  title.textContent=row.label;detail.textContent=new Date(row.startedAt).toLocaleString()+' · '+(row.endedAt===null?'Active':Math.floor(recap.elapsedMs/60000)+' min elapsed')+' · '+recap.events.length+' recorded Pokémon events · '+chronicle.confirmedCaptures+' recorded captures · '+chronicle.inferredCaptures+' inferred catches · '+recap.encounters.length+' encounter records · '+recap.notes.length+' notes';
  const summary=document.createElement('p');summary.textContent=chronicle.shinyCaptures+' shiny captures · '+chronicle.evolutions+' evolutions · '+chronicle.hatches+' hatches · '+chronicle.transfers+' transfers · '+recap.milestones.length+' milestones · '+recap.completions.length+' completion snapshots · '+recap.archivedRecords.length+' archived records';entry.append(summary);
  button.type='button';button.textContent='Export session recap';button.onclick=()=>{try{downloadJson({...adventureSessionRecap(draft,row.id),chronicle:adventureSessionHighlights(draft,row.id)},'kappadex-private-session-'+row.id+'.json')}catch(e){toast(e.message)}};entry.prepend(title,detail);if(chronicle.highlights.length){const items=document.createElement('ul'); for(const e of chronicle.highlights.slice(-5)){const li=document.createElement('li');li.textContent=e.name+' · '+e.kind.replaceAll('-',' ')+(e.evidence==='inferred'?' (inferred from save)':e.evidence==='confirmed-observation'?' (creator confirmed observation)':'');items.append(li)}entry.append(items)}entry.append(button);list.append(entry);
 }
 $('kd-session-count').textContent=rows.length>20?'Showing latest 20 of '+rows.length+' · all included in private recap.':rows.length+' recorded sessions';
}
$('kd-session-start').onclick=()=>{try{commitPrivateAdventure(startAdventureSession(draft,$('kd-session-name').value),{rosterHistory:false});$('kd-session-name').value='';toast('Session started privately.')}catch(e){toast(e.message)}};
$('kd-session-end').onclick=()=>{try{commitPrivateAdventure(endAdventureSession(draft),{rosterHistory:false});toast('Session ended; private recap available.')}catch(e){toast(e.message)}};
function renderMilestones(){const root=$('kd-milestone-list');root.replaceChildren();const rows=draft.adventureMilestones||[];const count=document.createElement('p');count.textContent=rows.length+' recorded milestones'+(rows.length>20?' · showing latest 20; full private export includes all':'');root.append(count);for(const row of rows.slice(-20).reverse()){const card=document.createElement('article'),label=document.createElement('strong'),detail=document.createElement('p');label.textContent=row.label;detail.textContent=row.kind+' · '+new Date(row.at).toLocaleString()+' · '+(row.party.filter(occupiedPokemon).map(p=>p.name).join(', ')||'No team recorded');card.append(label,detail);root.append(card)}}
$('kd-record-milestone').onclick=()=>{try{commitPrivateAdventure(recordAdventureMilestone(draft,$('kd-milestone-label').value,$('kd-milestone-kind').value),{rosterHistory:false});$('kd-milestone-label').value='';toast('Private milestone saved.')}catch(e){toast(e.message)}};
$('kd-record-completion').onclick=async()=>{const name=await askLocalInput('Name the confirmed game completion or major milestone');if(name===null)return;if(!confirm('Save an immutable private snapshot of the current party as a confirmed completion? No broadcast will occur.'))return;try{commitPrivateAdventure(recordHallOfFame(draft,name),{rosterHistory:false});toast('Completion team saved privately.')}catch(e){toast(e.message)}};
$('kd-export-completions').onclick=()=>downloadJson(draft.hallOfFame||[],'kappadex-private-hall-of-fame.json');
$('kd-link-play-open').onclick=openLinkSetup;const playInfo=$('kd-play-info');
playInfo.append($('kd-link-play-summary'));
mountDebugExportButton(playInfo,'kd-play-debug-export');
playInfo.addEventListener('toggle',()=>{
 playInfo.querySelector('summary').textContent=playInfo.open?'Close details':$('kd-play-debug-export-trace').getAttribute('aria-pressed')==='true'?'Tracing · Details':'Details';
});
$('kd-link-archive-open').onclick=openLinkSetup;
$('kd-link-copy-footer').onclick=()=>{const config={enabled:$('kd-link-widget-enable').checked,badges:$('kd-link-widget-badges').checked,dex:$('kd-link-widget-dex').checked,location:$('kd-link-widget-location').checked};if(config.enabled&&!config.badges&&!config.dex&&!config.location){toast('Select at least one game field.');return;}if(!confirm('Apply these game-aware footer settings to the local draft? Only selected fields will be included when graphics are published; spoiler mode hides location.'))return;draft.linkWidget=config;changed();persist();toast('Game-aware footer configured. Preview and publish separately.')};
const livingInterface=mountLivingInterface(document.querySelector('.archive-hero'),{box:$('kd-trainer-box')});
mountLivingWorkspace();
window.addEventListener('kd-game-artwork-ready',refreshLinkedArtwork);
configureLocalSprites(localLinkedArtwork);try{setPrivateBasePreviews(localStorage.getItem('kd-private-base-preview-v1')==='yes')}catch{}
desk=mountDesk({applyWorkspaceDisplay,get:()=>draft,artMember:p=>({...linkArtworkMember(p),presentation:'party'}),playParty:activePlayParty,playArtwork:playArtworkMember,getActiveSlot:()=>activeSlot,quickAdd,artUrl,previewCatalogImage,queueCatch,queueMemberPopup,previewPopup:localPopupPreview,stopPopup:stopLocalPopup,refreshStartingMedia:()=>{previewMode='draft';preview();refreshStartingMedia(stage,true)},publishNow:()=>$('publish').click(),pendingPopup:()=>pendingCatchEvents.length?{...pendingCatchEvents.at(-1),count:pendingCatchEvents.length}:null,cancelPopup:()=>{pendingCatchEvents=[];draft.catchEvent=clone(live.catchEvent);draft.catchBatch=clone(live.catchBatch);changed();persist()},commitNewAdventure:next=>{commitPrivateAdventure(next,{rosterHistory:false,resetAfterBackup:true});queuedLinkCaptures.clear();$('kd-rejuv-link')?.dispatchEvent(new Event('kd-link-adventure-changed'));all();clearSearch()},newAdventure:title=>{const next=defaults();next.creator=draft.creator;next.game=draft.game;next.title=title;next.scene=draft.scene;const design=exportDesign(draft);Object.assign(next,{layouts:design.layouts,layers:design.layers,theme:design.theme,decor:design.decor});return next},incrementShiny:()=>{const cleanBefore=!dirty;if(draft.shiny>=999999)return;draft.shiny++;counters();changed();publishQuick(cleanBefore);toast('Shiny counter updated; check publication status')},applyDesign:designOnly,applyDefaultDesign:()=>designOnly(defaults()),workspaceChanged:()=>{desk?.quick();syncPCHost();if(document.body.dataset.workspace!=='live'){operatorMonitor='composition';setFocusPlay(false)}if(document.body.dataset.workspace==='design')previewMode='draft';preview();filterArchive()},mutate:fn=>{fn(draft);changed()},mutateDesign:fn=>{rememberLayout();fn(draft);changed()},replace:next=>{queuedLinkCaptures.clear();pendingCatchEvents=[];draft=cleanState(next);base=rev;baseFingerprint=liveFingerprint;all();clearSearch();changed();persist();$('kd-rejuv-link')?.dispatchEvent(new Event('kd-link-adventure-changed'));$('kd-rejuv-link')?.dispatchEvent(new Event('kd-link-draft-loaded'));},editSlot:i=>{desk.tab('party',true,'detail');party([i]);$('slot').value=String(i);$('party').querySelector('[data-slot="'+i+'"] summary')?.focus({preventScroll:true});},findSlot:i=>openPicker(i,draft.party[i].name),quickAction:runProgress,notify:toast,chooseVariant:path=>{$('variant').value=path;showVariant()}});mountRejuvPanel({onRuntimeParty:applyRuntimeParty,nativeLink:platform.nativeLink,nativeLive:platform.nativeLive,backupAdventure:backupGameConnection,readPrivateMotion:kind=>['deposited','withdrawn'].includes(kind)?readProductionMotionClip(kind):readMotionClip(kind),queueReviewedTransfer:queueReviewedLinkTransfer,previewEvolution:localPopupPreview,beginAutoEvolution,publishAutoEvolution,beginAutoCatch,publishAutoCatch,root:document.getElementById('kd-link-host'),onCapture:()=>{desk.tab('party',true,'capture');$('game-capture').click()},onNewAdventure:()=>$('new-adventure').click(),onBasePreviews:enabled=>{setPrivateBasePreviews(enabled);refreshLinkedArtwork();},onStatus:(t,connection)=>{$('kd-link-connection-state').textContent=t;if(connection){$('kd-link-play-state').textContent=connection;$('kd-link-play-open').textContent=connection.startsWith('Not connected')?'Connect game':'Game connection'}},getDraft:()=>draft,canWrite:canCommitLinkDraft,getReviewContext:()=>linkAdventureTransaction.getContext(),onBootstrap:(next,opts)=>commitPrivateAdventure(next,{...opts,linkWrite:true})});const conduitPreviewQueue=createPopupQueue(wrap);
const conduitUI=mountConduit({root:$('kd-link-host'),native:platform.nativeConduit,getDraft:()=>draft,canWrite:canCommitLinkDraft,
 onStatus:(text,connected,diagnostic)=>{noteConduit(diagnostic);if(diagnostic.active||diagnostic.detected||connected||draft.conduitLink){$('kd-link-connection-state').textContent=text;$('kd-link-play-state').textContent=connected?'AWEntities · Connected':diagnostic.active?'AWEntities · Waiting':diagnostic.detected?'AWEntities · Ready to connect':'AWEntities · Disconnected';$('kd-link-play-open').textContent='Game connection'}},
 onFrame:frame=>{conduitFrame=frame?acceptedConduitParty(draft,frame):null;syncProgramParty();},
 onPublish:()=>{if(conduitDebug.paired&&draft.conduitLink?.saveId!==live.conduitLink?.saveId)$('publish').click()},
 onEnableLive:()=>{if(conduitDebug.paired&&draft.conduitLink?.saveId===live.conduitLink?.saveId&&!$('kd-live-mode').checked)$('kd-live-mode').click();noteConduit({})},
 onSnapshot:async(result,before,isActive)=>{
  if(draft!==before||!isActive())throw Error('Adventure changed; retry after it is saved.');
  const permit=$('kd-live-mode').checked&&canCommitPrivateAdventure()&&!dirty&&JSON.stringify(draft)===JSON.stringify(live)&&!holdingScenes.includes(live.scene)?{revision:rev,instance:serverInstance,fingerprint:liveFingerprint}:null;
  commitPrivateAdventure(result.next,{rosterHistory:false,linkWrite:true});
  all(true);
  if(!result.effects.length||!isActive())return;
  const eligible=result.effects.filter(e=>draft.decor.catchAlerts&&draft.decor.popups[e.kind]?.enabled&&catchPlacement(draft.layouts[draft.scene],draft.decor.popups[e.kind])).slice(0,CATCH_BATCH_LIMIT);
  const exact=JSON.stringify(draft),authorized=()=>isActive()&&$('kd-live-mode').checked&&online&&!linkWriteUncertain&&!storageFailed&&!conflictNow()&&rev===permit?.revision&&serverInstance===permit?.instance&&liveFingerprint===permit?.fingerprint;
  if(permit&&eligible.length&&authorized()&&JSON.stringify(draft)===exact){
   const queue=eligible.map(cleanCatchEvent).filter(Boolean);
   if(queue.length){pendingCatchEvents=queue;draft.catchBatch=clone(queue);draft.catchEvent=queue.at(-1);changed();clearTimeout(saveTimer);const savedExact=JSON.stringify(draft);
    if(persist()){const allowed=()=>authorized()&&JSON.stringify(draft)===savedExact&&JSON.stringify(pendingCatchEvents.map(e=>e.id))===JSON.stringify(queue.map(e=>e.id));
     if(await publishGraphics({...permit,ids:queue.map(e=>e.id),allowed}))return;}
    // The ordinary draft retains an explicit pending publication for review; never retry automatically.
    return;
   }
  }
  if(!holdingScenes.includes(draft.scene)&&eligible.length&&!previewPopups.active){conduitPreviewQueue.update({instance:'conduit-private',scene:draft.scene,enabled:true,holding:false,theme:draft.theme,layout:draft.layouts[draft.scene],settings:draft.decor.popups});for(const e of eligible)conduitPreviewQueue.push(e);}
 }
});
window.addEventListener('pagehide',()=>{conduitUI.dispose();conduitPreviewQueue.cancel()});
window.addEventListener('pagehide',persist);if(platform.desktop)(await import('./obs-panel.mjs')).mountObsPanel(()=>({scene:draft.scene,layout:clone(draft.layouts[draft.scene]),published:JSON.stringify(draft.layouts[draft.scene])===JSON.stringify(live.layouts[draft.scene]),overlayUrl:platform.outputUrl(draft.scene)}),{releaseMedia:()=>{media.stop();capture.stop()}});init();
if(liveOutputCapable){const programPartyTimer=setInterval(syncProgramParty,1100);window.addEventListener('pagehide',()=>clearInterval(programPartyTimer),{once:true})}

// Development checkout only: reload after supervisor restarts, preserving a recoverable draft.
if(platform.desktop){let devInstance='';const checkDev=async()=>{try{const r=await platform.request('/api/dev-version');if(r.status===404)return false;if(!r.ok)return true;const d=await r.json();if(devInstance&&devInstance!==d.instance){if(!busy&&persist()){location.reload();return false}}else devInstance=d.instance;return true}catch{return true}};void (async()=>{if(!await checkDev())return;const timer=setInterval(async()=>{if(!await checkDev())clearInterval(timer)},2500);window.addEventListener('pagehide',()=>clearInterval(timer),{once:true})})()}

// Private operator artwork. Only the reviewed WebP pair can reach CSS.
// Keep these assets outside the project, export and broadcast renderers.
function installTrainerPlates(box,host){
 const key='kd-private-trainer-plates-v1';
 const hashes=['4d75ac9527c6ba40219687400e7fbc11ec24040ca99ca288a1947da5dcfb20ae','2ed5a185458595b90770eaf2400d7cb9d4506d77bc2c1135065976f572637e8f'];
 const details=document.createElement('details');
 details.innerHTML='<summary>Box appearance</summary><label>Private Dock and Meridian · select both original WebP files<input type="file" multiple accept="image/webp"></label><button type="button">Restore standard box</button><small role="status"></small>';
 host.append(details);
 const input=details.querySelector('input'),status=details.querySelector('small');
 let revision=0;
 async function apply(files,save){
  const token=++revision;
  try{
   if(files.length!==2)throw Error();
   const pair=[];
   for(const file of files){
    if(!file.size||file.size>65536)throw Error();
    const bytes=new Uint8Array(await file.arrayBuffer());
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
    const i=hashes.indexOf(hash);
    if(i<0||pair[i])throw Error();
    pair[i]=btoa(Array.from(bytes,x=>String.fromCharCode(x)).join(''));
   }
   if(token!==revision||box.dataset.livingPack==='true')return;
   ['dock','meridian'].forEach((name,i)=>box.style.setProperty('--kd-'+name,'url("data:image/webp;base64,'+pair[i]+'")'));
   box.classList.add('kd-hardware');
   status.textContent='Dock and Meridian active · private to this device';
   if(save)try{localStorage.setItem(key,JSON.stringify(pair))}catch{status.textContent='Active for this session only. Storage unavailable.'}
  }catch{if(token===revision)status.textContent='Select the original Dock.webp and Meridian.webp together. Appearance unchanged.'}
 }
 input.onchange=()=>{const files=Array.from(input.files);input.value='';if(files.length)void apply(files,true)};
 details.querySelector('button').onclick=()=>{
  revision++;if(box.dataset.livingPack==='true'){status.textContent='Restore Living hardware appearance in Adventure first.';return;}box.classList.remove('kd-hardware');
  for(const k of ['--kd-dock','--kd-meridian'])box.style.removeProperty(k);
  try{localStorage.removeItem(key);status.textContent='Standard box restored.'}catch{status.textContent='Standard box for this session only.'}
 };
 try{
  const raw=localStorage.getItem(key);
  if(raw&&raw.length<180000){
   const pair=JSON.parse(raw);
   if(Array.isArray(pair)&&pair.length===2)void apply(pair.map(s=>new Blob([Uint8Array.from(atob(s),c=>c.charCodeAt(0))])),false);
  }
 }catch{status.textContent='Private artwork unavailable. Using standard box.'}
}
