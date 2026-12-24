// Extended local diagnostics. Only fixed action/operation codes and bounded
// numeric facts enter the trace. Never copy input values, selectors, URLs,
// exception messages, file names, credentials or native response payloads.
const LIMIT=5000;
const CONTROLS=new Set(`align-tools archive-board archive-export archive-metrics archive-search archive-subtitle archive-title art assign assign-name-only browser-audit-library browser-fill-missing browser-library browser-library-coverage browser-library-folder canvas-scale canvas-tools canvas-zoom challenge challenge-limit challenge-missed challenge-rules colors component-catalog component-clear-library component-favorites component-file component-list component-search component-status connection coords copy-positions copy-url counters creator cut dash-camera dash-camera-status dash-game dash-game-status dash-mic dash-mic-status dash-output dash-output-status decor-catch-alerts decor-celebrate decor-clear decor-file decor-motion decor-opacity decor-pattern decor-preview-catch decor-preview-effect default-design design-rail desk-tabs discovery-grid draft-status edit-slot encounter-announce encounter-area encounter-form encounter-log encounter-outcome encounter-species episode export filter-palette filter-pose first-run-setup form-label game game-capture game-status game-stop hdmi-audio hdmi-auto-reconnect hdmi-close hdmi-connect hdmi-connect-play hdmi-dialog hdmi-mode hdmi-obs hdmi-open hdmi-permission hdmi-refresh hdmi-status hdmi-stop hdmi-title hdmi-video idle- import import-file inspector inspector-toggle inspector-width journal journal-form journal-text kd-acquisition-method kd-active-adventure kd-adventure-context kd-adventure-saves kd-adventure-sessions kd-archive-jumps kd-box-all kd-box-next kd-box-prev kd-browser-record kd-browser-record-download kd-browser-record-status kd-browser-relay-test kd-capture-ball kd-capture-dialog-title kd-chat-dock-toggle kd-chat-messages kd-chat-start kd-chat-status kd-chat-stop kd-collection-filter kd-collection-overview kd-collection-search kd-debug-trace-toggle kd-desk-navigation kd-effect-capacity kd-effect-receipts kd-effect-recovery kd-effect-retry-list kd-encounter-statistics kd-export-completions kd-fast-capture kd-fast-encounter kd-fast-hdmi kd-fast-media kd-fast-pc kd-fast-poll kd-fast-popups kd-fast-scenes kd-focus-play kd-game-monitor kd-game-monitor-empty kd-game-monitor-status kd-game-monitor-video kd-header-more kd-header-secondary kd-headphone-monitor kd-input-menu kd-input-menu-toggle kd-input-summary kd-inspector-title kd-ironmon-bridge kd-ironmon-clear kd-ironmon-compare kd-ironmon-dex kd-ironmon-dex-result kd-ironmon-file kd-ironmon-guide kd-ironmon-results kd-ironmon-status kd-journey kd-journey-facts kd-journey-recent kd-journey-timeline kd-link-advanced kd-link-adventure-changed kd-link-apply kd-link-apply-watch kd-link-check-now kd-link-base-previews kd-link-archive-open kd-link-asset kd-link-asset-kind kd-link-auto kd-link-live-setup kd-link-live-connect kd-link-live-disconnect kd-link-binding-status kd-link-body kd-link-bulk kd-link-canvas kd-link-capture-window kd-link-catalog kd-link-changes kd-link-clear kd-link-connection-state kd-link-context kd-link-copy-footer kd-link-crop kd-link-data-folder kd-link-debug-export kd-link-download-crop kd-link-evolution-art kd-link-evolution-broadcast kd-link-evolution-catalog kd-link-evolution-motion kd-link-export kd-link-facts kd-link-forget-pairing kd-link-form kd-link-guide kd-link-guide-lead kd-link-guide-state kd-link-host kd-link-icon-apply kd-link-icon-folder kd-link-icon-verified kd-link-import-hint kd-link-info kd-link-inspector kd-link-legacy kd-link-location kd-link-logs kd-link-motion-preview kd-link-native-watch kd-link-new-adventure kd-link-new-review-status kd-link-optional kd-link-pair-options kd-link-pair-rows kd-link-pairing kd-link-play-context kd-link-play-open kd-link-play-state kd-link-play-state-stack kd-link-play-summary kd-link-preview-auto kd-link-query kd-link-receipt kd-link-reconcile kd-link-reconnect-snapshot kd-link-ref-kind kd-link-ref-query kd-link-refresh kd-link-remember kd-link-restore-pairing kd-link-results kd-link-roster kd-link-save kd-link-shiny kd-link-sort kd-link-spoilers kd-link-stage-new kd-link-stats kd-link-status kd-link-step kd-link-stop kd-link-studio kd-link-summary kd-link-sync-hint kd-link-tools kd-link-unbind kd-link-verify kd-link-watch kd-link-widget-badges kd-link-widget-dex kd-link-widget-enable kd-link-widget-location kd-live-actions kd-live-mode kd-live-pc kd-live-pc-host kd-live-state kd-live-tools kd-local-input kd-local-input-value kd-main-auto-markers kd-main-marker-add kd-main-marker-export kd-main-marker-label kd-milestone-kind kd-milestone-label kd-milestone-list kd-monitor-composition kd-monitor-game kd-monitor-hdmi kd-monitor-mode kd-monitor-share kd-new-adventure kd-new-adventure-cancel kd-new-adventure-dialog kd-new-adventure-message kd-new-adventure-name kd-new-adventure-submit kd-new-adventure-title kd-output-clean kd-output-debug-export kd-output-diagnostics kd-output-health kd-party-context kd-pattern kd-pc kd-pc-archive kd-pc-box kd-pc-bulk-box kd-pc-bulk-move kd-pc-bulk-status kd-pc-count kd-pc-deposit kd-pc-details kd-pc-filter kd-pc-grid kd-pc-history kd-pc-inspect kd-pc-open kd-pc-redo kd-pc-rename kd-pc-results kd-pc-return kd-pc-search kd-pc-slot kd-pc-sort kd-pc-undo kd-pending-grid kd-pending-status kd-preference-status kd-private-chat kd-program-readiness kd-publish-now kd-readiness-checklist kd-readiness-heading kd-readiness-progress kd-readiness-reset kd-recent-capture-panel kd-recent-captures kd-record-completion kd-record-milestone kd-rejuv-link kd-reset-workspace kd-resume-pending kd-save-readiness kd-session-count kd-session-end kd-session-list kd-session-name kd-session-start kd-session-status kd-timeline-category kd-timeline-count kd-timeline-more kd-timeline-search kd-trainer-box kd-trainer-box-title kd-trainer-cancel kd-trainer-cells kd-trainer-move-status kd-trainer-moves kd-trainer-party kd-trainer-pick-party kd-trainer-pick-pc kd-trainer-view kd-twitch-dock kd-twitch-public-controls kd-twitch-test-key kd-twitch-vote-results kd-twitch-voting kd-workspace-density kd-workspace-heading layer-back layer-front layout-redo layout-undo layout-warning legacy- library-reload library-status live-controls live-party-panel live-scene-panel live-scene-status live-scenes local-browser-record-stop local-capture-panel local-capture-stop local-game-gain local-game-level local-game-mute local-mic-gain local-mic-level local-mic-mute local-output-audio local-output-audio-label local-output-open local-output-status local-output-stop local-output-view lock-position lock-ratio main-content media-camera media-close media-dialog media-fit media-level media-lite-note media-mic media-mute media-obs-create media-obs-password media-obs-result media-obs-section media-preview-stop media-retry media-start media-status media-stop media-title media-use-preview media-video mixer-close mixer-connect mixer-dialog mixer-refresh mixer-rows mixer-status mixer-title new-adventure note obs-align obs-connect obs-create-scene obs-disconnect obs-mapping obs-new-scene obs-open-guide obs-panel obs-password obs-recovery-clear obs-recovery-export obs-recovery-file obs-recovery-import obs-recovery-label obs-restore obs-scene obs-scene-select obs-sources obs-status obs-switch open-saves output parts party party-display-balls party-display-empty party-display-formation party-display-glow party-display-glow-value party-display-health party-display-level party-display-percent party-display-projection party-display-reset party-display-scale party-display-scale-value party-display-settings party-display-shiny party-display-species party-display-status party-display-style picker-browse picker-palette picker-species-options poll-add poll-close poll-options poll-question poll-reset poll-visible popup-anchor popup-apply-preset popup-color popup-cue-audition popup-cue-status popup-cue-stop popup-duration popup-duration-value popup-enabled popup-example popup-kind popup-live-cancel popup-live-kind popup-live-name popup-live-panel popup-live-queue popup-live-send popup-live-slot popup-live-status popup-master popup-motion-entry popup-motion-entry-label popup-motion-file popup-motion-import popup-motion-import-named popup-motion-receipt popup-motion-remove popup-motion-status popup-particles popup-particles-value popup-phrase popup-preset popup-preview popup-reset popup-size popup-size-value popup-stop preview preview-mode profile-delete profile-export profile-list profile-load profile-name profile-refresh profile-rename profile-save profile-status profile-style publish publish-settings query quick-add quick-add-feedback quick-add-form quick-browse quick-catch-live quick-connect-library quick-encounter quick-fill-missing quick-library quick-library-status quick-lookup quick-manual quick-mixer quick-obs quick-obs-status quick-palette quick-party quick-party-count quick-poll quick-projects quick-shiny quick-species quick-species-options quick-start quick-stream quick-twitch quick-twitch-status redo-party reload reset-layout result reveal-variants save-draft save-draft-status scene-safety scenes search-form setup-artwork setup-diagnostics setup-done setup-library setup-obs setup-project setup-refresh setup-rehearsed setup-result setup-server setup-steps setup-twitch show-guides signal-field signal-grain slot snap-grid source-dashboard species spoiler stage starting-countdown-controls starting-countdown-draft starting-countdown-duration starting-countdown-hide starting-countdown-pause starting-countdown-reset starting-countdown-send starting-countdown-start starting-enable starting-file starting-import starting-media-enable starting-media-feedback starting-media-file starting-media-file-label starting-media-install starting-media-legend starting-media-listen starting-media-quick starting-media-retry starting-output-audio starting-pack-file starting-pack-install starting-remove starting-settings-scene starting-status stream-close stream-connect-only stream-desktop-audio stream-dialog stream-hdmi-prepare stream-open-mixer stream-password stream-prepare stream-result stream-title studio-connect-main studio-readiness studio-record-main studio-show-last studio-stop-main tabler- template-export template-file template-import themes title toast twitch-activate twitch-code twitch-code-feedback twitch-connect twitch-copy-code twitch-device-step twitch-disconnect twitch-help twitch-panel twitch-setup twitch-setup-progress twitch-setup-status twitch-status twitch-test-channel twitch-video-setup undo-party url variant variant-gallery workspace-kicker workspace-nav workspace-title`.split(' '));
const SEMANTICS={
 action:new Set('add archive capture caught clear clone details down edit evolve faint favorite hatch hp- inspect level-down level-up lock move pick place protect release remove restore set swap toggle transfer up use view'.split(' ')),
 field:new Set('name nickname level image shiny ball status hp notes species friendship form type status1 status2 region condition tera'.split(' ')),
 scene:new Set('starting intermission gameplay reaction chatting ending balanced game'.split(' ')),
 part:new Set('game camera chat party header footer'.split(' ')),
 desk:new Set('adventure archive artwork components design live obs party poll popups project settings setup sprites style twitch'.split(' ')),
 tab:new Set('adventure artwork components obs party poll popups project setup sprites style twitch'.split(' '))
};
const ROUTES=new Map();
for(const route of '/api/state /api/profiles /api/library /api/library/reload /api/art /api/design /api/project /api/draft /api/events /api/health /api/motion /api/twitch/check /api/twitch/disconnect /api/twitch/status /api/live-catch /api/live-event /api/live-party /api/twitch/chat/start /api/twitch/chat/stop /api/twitch/start /api/twitch/program /api/twitch/audience/hide'.split(' ')) ROUTES.set(route,route.slice(5).replaceAll('/','-'));
const CALLS=new Set('loadDraft saveDraft encodeDraft rawDraft select acknowledge stop start finish recover clip showLast readiness clearAudio'.split(' '));
const INTERNAL=new Set('app.ready app.visible app.hidden app.error app.rejection draft.changed draft.blocked draft.reset draft.reset-blocked output.state output.error output.live-catch output.party-art twitch.chat program.monitor program.open program.record program.stream program.audio-ready program.stop program.finish program.setup program.recover program.encoder link.preference link.add-cleared link.new link.collision link.block.source link.block.version link.block.order link.block.pending link.block.missing link.block.placement link.block.identity link.block.history link.block.storage link.block.draft link.block.ticket link.block.attributes link.block.other art.lookup art.local art.remote art.fallback art.unsupported art.decode art.render runtime.heartbeat runtime.connection link.state link.import link.commit link.review link.file link.checkpoint link.cancelled link.plan media.state renderer.state export.zip'.split(' '));
const KIND=new Set('click submit input change toggle key drag-start drag-end focus-in focus-out'.split(' '));
const NAV_KEYS=new Set(['Escape','Enter','Tab','Space','Home','End','PageUp','PageDown','ArrowLeft','ArrowRight','ArrowDown','ArrowUp']);
const BOOL=['trusted','modified','dirty','online','busy','conflict','recovery','automatic','changed','paired','watching','recording','submitting','cancelled','disabled'];
const NUM=['status','durationMs','revision','party','stored','held','changedCount','received','dropped'];
const RESULTS=new Set('ok blocked failed cancelled changed unchanged reviewed ignored connected disconnected waiting review error started stopped accepted queued ready unknown'.split(' '));
const OUTPUT_REASONS=new Set('revision-changed writer-busy transport-unavailable holding effects-disabled no-safe-placement catch-buffer-full not-paired conflict offline stale-frame unresolved-capture recovery-required invalid-or-expired-catch'.split(' '));
const active={enabled:false,generation:0,sequence:0,current:null,started:0,used:0,next:0,ring:Array(LIMIT)};
const subs=new Set();
const millis=()=>Math.round(globalThis.performance?.now?.()??Date.now());
function write(type,code,data={},context=active.current){
 if(!active.enabled)return 0;
 const event={n:++active.sequence,ms:Math.max(0,millis()-active.started),type,code};
 if(context?.generation===active.generation){if(Number.isSafeInteger(context.action)&&context.action>0)event.action=context.action;if(Number.isSafeInteger(context.span)&&context.span>0)event.span=context.span;}
 for(const k of BOOL)if(typeof data[k]==='boolean')event[k]=data[k];
 for(const k of NUM)if(Number.isSafeInteger(data[k])&&data[k]>=0&&data[k]<=Number.MAX_SAFE_INTEGER)event[k]=data[k];
 if(RESULTS.has(data.result))event.result=data.result;
 if(OUTPUT_REASONS.has(data.reason))event.reason=data.reason;
 if(CONTROLS.has(data.control))event.control=data.control;
 if(NAV_KEYS.has(data.key))event.key=data.key;
 if(typeof data.kind==='string'&&['button','link','select','text','toggle','file','range','form','canvas','summary','other'].includes(data.kind))event.kind=data.kind;
 for(const [k,values] of Object.entries(SEMANTICS))if(k!=='action'&&values.has(data[k]))event[k]=data[k];
 if(SEMANTICS.action.has(data.semantic))event.semantic=data.semantic;
 active.ring[active.next]=event;active.next=(active.next+1)%LIMIT;active.used=Math.min(LIMIT,active.used+1);return event.n;
}
export function traceEnabled(){return active.enabled}
export function subscribeTrace(fn){subs.add(fn);return()=>subs.delete(fn)}
function sync(){for(const fn of subs)try{fn()}catch{}}
export function startTrace(){
 if(active.enabled)return;
 Object.assign(active,{enabled:true,generation:active.generation+1,sequence:0,current:null,started:millis(),used:0,next:0,ring:Array(LIMIT)});
 write('trace','start');sync();
}
export function stopTrace(){if(!active.enabled)return;write('trace','stop');active.enabled=false;active.current=null;sync()}
export function traceSnapshot(){
 const start=(active.next-active.used+LIMIT)%LIMIT,events=[];
 for(let i=0;i<active.used;i++)events.push({...active.ring[(start+i)%LIMIT]});
 return {enabled:active.enabled,limit:LIMIT,dropped:active.sequence-active.used,events};
}
export function traceNote(code,data){if(INTERNAL.has(code))write('runtime',code,data)}
const method=x=>['GET','POST','PUT','PATCH','DELETE'].includes(x)?x:'other';
function begin(code,source){
 if(!active.enabled)return null;
 const parent=active.current,s=write('begin',code);
 return{code,source,generation:active.generation,action:parent?.action,span:s,start:millis()};
}
function finish(ctx,result,details={}){
 if(ctx?.generation!==active.generation)return;
 write('end',ctx.code,{result,durationMs:Math.max(0,millis()-ctx.start),...details},ctx);
}
export function traceStep(code,{call,classify}){
 if(!INTERNAL.has(code)||!active.enabled)return call();
 return observe(code,call,classify);
}
function observe(code,call,classify){
 if(!active.enabled)return call();
 const ctx=begin(code);
 function success(value){try{const facts=classify?.(value)||{};finish(ctx,facts.result||'ok',facts)}catch{finish(ctx,'ok')}return value}
 function error(err){finish(ctx,err?.name==='AbortError'?'cancelled':'failed');throw err}
 let value;const prior=active.current;active.current=ctx;
 try{value=call()}catch(e){return error(e)}finally{if(active.current===ctx)active.current=prior;}
 return value&&typeof value.then==='function'?value.then(success,error):success(value);
}
export function traceBridge(bridge,group){
 if(!bridge||!['native-link','native-studio'].includes(group))return bridge;
 const descriptors={};
 for(const key of Object.keys(bridge)){
  const fn=bridge[key];
  descriptors[key]={enumerable:true,value:typeof fn==='function'?function(...args){
   // Poll readiness/status and audio packets at their transition/aggregate producers.
   return CALLS.has(key)?observe(group+'.'+key,()=>Reflect.apply(fn,bridge,args),v=>({result:v===false||v?.ok===false?'failed':(v?.cancelled===true||v?.canceled===true)?'cancelled':v?.changed===false?'unchanged':'ok'})):Reflect.apply(fn,bridge,args);
  }:fn};
 }
 return Object.defineProperties({},descriptors);
}
export function installTracePlatform(platform){
 const request=platform.request;
 if(typeof request==='function')platform.request=function(url,options){
  const call=()=>Reflect.apply(request,this,[url,options]);
  if(!active.enabled)return call();
  // Pass the complete request through, but record only a static route code and method.
  const path=typeof url==='string'?url.split(/[?#]/,1)[0]:'';
  const route=ROUTES.get(path);if(!route)return call();
  return observe('api.'+method(options?.method??'GET')+'.'+route,call,r=>({result:r?.ok===false?'failed':'ok',status:r?.status}));
 };
 for(const key of ['loadDraft','saveDraft','encodeDraft','rawDraft']){
  const fn=platform[key];if(typeof fn==='function')platform[key]=function(...args){return observe('storage.'+key,()=>Reflect.apply(fn,this,args));};
 }
 platform.nativeLink=traceBridge(platform.nativeLink,'native-link');
}
function controlInfo(target,path){
 const els=path.filter(x=>typeof x?.getAttribute==='function');
 const interactive=els.find(x=>['BUTTON','A','INPUT','TEXTAREA','SELECT','SUMMARY','FORM','CANVAS'].includes(x.tagName)||['button','tab','menuitem','option','slider','switch','gridcell'].includes(x.getAttribute('role')));
 const leaf=interactive??els[0]??target;
 if(!leaf?.tagName)return null;
 const last=els.find(x=>CONTROLS.has(x.id));
 const out={control:last?.id};
 const tag=leaf.tagName,type=tag==='INPUT'?leaf.getAttribute('type'):'';
 out.kind=tag==='BUTTON'?'button':tag==='A'?'link':tag==='SELECT'?'select':tag==='FORM'?'form':tag==='SUMMARY'?'summary':tag==='CANVAS'?'canvas':tag==='INPUT'?(type==='file'?'file':type==='range'?'range':['radio','checkbox'].includes(type)?'toggle':'text'):tag==='TEXTAREA'?'text':'other';
 for(const [attr,values] of Object.entries(SEMANTICS)){
  const value=els.map(x=>x.getAttribute('data-'+attr)).find(v=>values.has(v));
  if(value)out[attr==='action'?'semantic':attr]=value;
 }
 if(!interactive&&!last&&!out.semantic&&!out.part)return null;
 return out;
}
const installed=new WeakSet();
export function installTraceListeners(doc=globalThis.document,win=globalThis.window){
 if(!doc||installed.has(doc))return;installed.add(doc);
 let drag=null;
 const event=(e)=>{
  if(!active.enabled)return;
  const path=e.composedPath?.()??[e.target];const data=controlInfo(e.target,path);
  if(!data)return;
  let kind=e.type;
  if(kind==='keydown'){kind='key';const key=e.key===' '?'Space':e.key;if(!NAV_KEYS.has(key)||e.repeat)return;data.key=key;data.modified=Boolean(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey);}
  if(kind==='pointerdown'){
   if(!data.part&&data.kind!=='canvas'&&!path.some(x=>x?.id==='preview'))return;
   drag={x:e.clientX,y:e.clientY,generation:active.generation};kind='drag-start';
  }
  if(kind==='pointerup'){
   if(drag?.generation!==active.generation)return;
   data.changed=Math.abs(e.clientX-drag.x)+Math.abs(e.clientY-drag.y)>4;drag=null;kind='drag-end';
  }
  if(!KIND.has(kind))return;
  const id=write('ui',kind,{...data,trusted:e.isTrusted===true},active.current);
  const token={generation:active.generation,action:id};active.current=token;
  setTimeout(()=>{if(active.current===token)active.current=null;},0);
 };
 for(const t of ['click','submit','input','change','toggle','keydown','pointerdown','pointerup'])doc.addEventListener(t,event,true);
 doc.addEventListener('visibilitychange',()=>traceNote(doc.hidden?'app.hidden':'app.visible'));
 win?.addEventListener('error',()=>traceNote('app.error',{result:'error'}));
 win?.addEventListener('unhandledrejection',()=>traceNote('app.rejection',{result:'error'}));
}

// A delayed debounced write can carry its originating UI action without leaking state.
export function traceContext(){return active.enabled&&active.current?{...active.current}:null}
export function withinTrace(ctx,call){
 if(!active.enabled||ctx?.generation!==active.generation||active.current)return call();
 active.current=ctx;try{return call()}finally{if(active.current===ctx)active.current=null}
}
