import {decodeConduit,planConduit,CONDUIT_MAX} from './conduit.mjs';
import {aweAssetUrl} from './conduit-presentation.mjs';
const delay=1000;
export function mountConduit({root,native,getDraft,onSnapshot,onStatus=()=>{},onFrame=()=>{},onPublish=()=>{},onEnableLive=()=>{},canWrite=()=>true,request=fetch}){
 const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
 const panel=make('section',undefined,'kd-conduit-panel');panel.id='kd-conduit';panel.dataset.connected='false';
 const title=make('h4','AWEntities: IRREGULAR'),info=make('p',native?'Enable KappaLink / Local Game Sharing in the native game’s Settings. Studio discovers its committed local snapshot. Connect here to synchronize privately.':'A browser cannot discover desktop game files. Choose the local CONDUIT snapshot to pair it.');
 const buttons=make('div',undefined,'actions'),connect=make('button',native?'Connect AWEntities':'Connect AWEntities snapshot','primary'),disconnect=make('button','Disconnect'),status=make('p','Not paired');status.id='kd-conduit-status';status.setAttribute('role','status');
 const program=make('small','Program party: no fresh native connection.');program.id='kd-conduit-program-status';program.setAttribute('role','status');
 const programActions=make('div',undefined,'actions'),publish=make('button','Publish paired graphics','primary'),enableLive=make('button','Enable automatic party updates','primary');
 publish.type=enableLive.type='button';publish.id='kd-conduit-publish';enableLive.id='kd-conduit-enable-live';
 publish.hidden=enableLive.hidden=true;publish.title='Publish the current graphics draft once. Does not start output or a stream.';enableLive.title='Enable existing Auto-publish eligible actions, including the native live party.';
 publish.onclick=onPublish;enableLive.onclick=onEnableLive;programActions.append(publish,enableLive);
 const roster=make('div',undefined,'kd-conduit-identity');roster.setAttribute('aria-live','off');disconnect.disabled=true;connect.type=disconnect.type='button';connect.id='kd-conduit-connect';disconnect.id='kd-conduit-disconnect';
 buttons.append(connect,disconnect);panel.append(title,info,buttons,status,program,programActions,roster);root.prepend(panel);
 let timer=null,active=false,inFlight=false,generation=0,catalog=null,continuous=false,handle=null;
 let lastRendered='',lastTime=0,discoveryTimer=null,checkingDiscovery=false,acceptedFrames=0;
 function message(t,result='unknown'){if(status.textContent!==t)status.textContent=t;const connected=panel.dataset.connected==='true';onStatus(t,connected,{native:!!native,active,detected:panel.dataset.detected==='true',paired:connected,acceptedFrames,party:connected?getDraft().party.filter(p=>p.instanceId).length:0,stored:connected?getDraft().pc.length:0,result})}
 function stopPolling(){generation++;clearTimeout(timer);timer=null;active=false;continuous=false;lastTime=0;handle=null;panel.dataset.connected='false';connect.disabled=false;disconnect.disabled=true;onFrame(null);}
 async function loadCatalog(){
  if(catalog)return catalog;
  const response=await request(new URL('./assets/awentities/catalog.json',import.meta.url).href,{cache:'no-store',signal:AbortSignal.timeout(6000)});
  if(!response.ok)throw Error('Bundled AWEntities catalog unavailable');
  const data=await response.json();if(data?.game!=='awentities'||!data.entities||!data.affinities)throw Error('Invalid bundled AWEntities catalog');catalog=data;return catalog;
 }
 function show(next){
  const key=JSON.stringify([next.party.map(p=>[p.instanceId,p.name,p.level,p.awe]),next.pc.length,next.conduitLink?.location]);if(key===lastRendered)return;lastRendered=key;
  roster.replaceChildren();const summary=make('small',next.party.filter(p=>p.instanceId).length+' active · '+next.pc.length+' in containment'+(next.conduitLink?.location?' · '+next.conduitLink.location:''));roster.append(summary);
  const chips=make('div',undefined,'kd-conduit-specimens');for(const p of next.party.filter(p=>p.instanceId)){const item=make('span',undefined,'kd-conduit-chip'),im=make('img');im.src=aweAssetUrl(p.awe?.sprite);im.alt=p.awe?.fallback?'Unillustrated specimen':'';item.append(im,make('span',p.name+' · Lv. '+p.level));for(const a of p.awe?.affinities||[]){const glyph=make('img');glyph.src=aweAssetUrl(a.icon);glyph.alt=a.name;glyph.title=a.name;glyph.className='kd-conduit-affinity';item.append(glyph)}chips.append(item)}roster.append(chips);
 }
 async function readSource(){if(native)return await native.read();if(!handle)return {status:'waiting'};try{const file=await handle.getFile();if(file.size>CONDUIT_MAX)return {status:'invalid'};return {status:'frame',raw:await file.text()}}catch{return {status:'unavailable'}}}
 async function poll(token){
  if(!active||token!==generation)return;if(inFlight){timer=setTimeout(()=>poll(token),delay);return;}
  inFlight=true;
  try{
   const read=await readSource();if(token!==generation||!active)return;
   if(read.status!=='frame'){
    continuous=false;panel.dataset.connected='false';if(read.status==='waiting')panel.dataset.detected='false';onFrame(null);message(read.status==='waiting'?'Waiting for AWEntities. Start the game and enable KappaLink.':read.status==='invalid'?'Invalid snapshot; previous Adventure retained.':read.status==='consent-required'?'Local sharing permission is required. Disconnect and connect again.':'Snapshot unavailable; previous Adventure retained.',read.status==='waiting'?'waiting':read.status==='invalid'?'invalid':read.status==='consent-required'?'consent-required':'unavailable');return;
   }
   const now=Date.now();let frame;try{frame=decodeConduit(read.raw,now)}catch{continuous=false;panel.dataset.connected='false';onFrame(null);message('Waiting for a fresh committed AWEntities snapshot.','stale-or-invalid');return;}
   const c=await loadCatalog();if(token!==generation||!active)return;
   if(!canWrite()){onFrame(null);message('Waiting for the private Adventure draft to finish saving.','blocked');return;}
   const before=getDraft(),result=planConduit(before,frame,c,{continuous:continuous&&now-lastTime<6000,now});
   if(result.next!==before)await onSnapshot(result,before,()=>active&&token===generation);
   if(token!==generation||!active)return;
   if(result.status==='ignored'){continuous=false;onFrame(null);panel.dataset.connected='false';message('Waiting for the latest committed AWEntities snapshot.','stale-or-invalid');return;}
   panel.dataset.connected='true';if(native)panel.dataset.detected='true';continuous=true;lastTime=now;acceptedFrames++;show(getDraft());onFrame(frame);message('Connected · committed gameplay synchronized privately','synchronized');
  }catch(e){continuous=false;panel.dataset.connected='false';onFrame(null);message(e.message||'CONDUIT synchronization stopped; previous Adventure retained.','rejected')}
  finally{inFlight=false;if(active&&token===generation)timer=setTimeout(()=>poll(token),delay)}
 }
 function start(){stopPolling();active=true;connect.disabled=true;disconnect.disabled=false;panel.dataset.connected='pending';message('Looking for AWEntities…','pending');timer=setTimeout(()=>poll(generation),0)}
 connect.onclick=async()=>{
  if(active)return;connect.disabled=true;
  try{
   if(native){const result=await native.connect();if(result.status==='connected')start();else message(result.status==='cancelled'?'Connection cancelled.':'Could not grant local connection.',result.status==='cancelled'?'cancelled':'unavailable');}
   else if(typeof showOpenFilePicker==='function'){const [chosen]=await showOpenFilePicker({multiple:false,types:[{description:'AWEntities CONDUIT snapshot',accept:{'application/json':['.json']}}]});start();handle=chosen;}
   else{const file=make('input');file.type='file';file.accept='.json,application/json';file.onchange=async()=>{const f=file.files[0];if(!f)return;try{if(f.size>CONDUIT_MAX)throw Error('Snapshot too large');const frame=decodeConduit(await f.text()),before=getDraft(),result=planConduit(before,frame,await loadCatalog(),{continuous:false});await onSnapshot(result,before,()=>true);show(getDraft());message('Snapshot imported privately. Re-select after gameplay to refresh.','private-import');}catch(e){message(e.message)}};file.click();}
  }catch(e){message(e.name==='AbortError'?'Connection cancelled.':e.message)}finally{if(!active)connect.disabled=false}
 };
 disconnect.onclick=async()=>{stopPolling();try{await native?.disconnect()}catch{}message('Disconnected · Adventure preserved','disconnected');};
 // Restore explicitly granted native permission, but first observation is always silent.
 async function discover(){
  if(!native||active||checkingDiscovery||connect.disabled)return;checkingDiscovery=true;
  try{const d=await native.discovery();if(active||connect.disabled)return;
   const detected=d.status==='detected',prior=panel.dataset.detected==='true',first=panel.dataset.detected===undefined;panel.dataset.detected=String(detected);
   if(detected&&!prior)message('AWEntities local snapshot detected · ready to connect','detected');
   else if(!detected&&prior)message('Waiting for an enabled AWEntities local snapshot.','waiting');
   else if(first)message('Waiting for an enabled AWEntities local snapshot.','waiting');
  }catch{}finally{checkingDiscovery=false}
 }
 message('Not paired','idle');
 if(native)void native.resume().then(r=>{if(r.status==='connected'&&!active)start();else void discover()}).catch(()=>{});
 if(native)discoveryTimer=setInterval(discover,2000);
 return {disconnect:()=>disconnect.click(),dispose:()=>{stopPolling();clearInterval(discoveryTimer)}};
}
