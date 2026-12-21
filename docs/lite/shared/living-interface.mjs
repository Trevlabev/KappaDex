// Original GreenKappa Labs Living Interface derivatives. No state or publication authority.
export const assets=Object.freeze(Object.fromEntries(Object.entries({"Dock.webp":{"sha256":"4d75ac9527c6ba40219687400e7fbc11ec24040ca99ca288a1947da5dcfb20ae","bytes":4808,"type":"image/webp"},"Field02.webm":{"sha256":"7796aaf723599bdc6c9d1f7484a19a1978e7b78c10d8d1f9472b57222b9fccbe","bytes":315825,"type":"video/webm"},"Field02.webp":{"sha256":"dd0820ef779b97fc045159257fc19758c503a64d33b02d294cdb7be20c1d428b","bytes":26038,"type":"image/webp"},"Meridian.webp":{"sha256":"2ed5a185458595b90770eaf2400d7cb9d4506d77bc2c1135065976f572637e8f","bytes":35158,"type":"image/webp"},"Relay.webm":{"sha256":"a6679dc5ba81553cc68647e05dcf38e4d693954c7ba76a577b0a2ebd1bb02153","bytes":786640,"type":"video/webm"},"Relay.webp":{"sha256":"25b6bf3ee809b6edf4ac9b9f5499567e3b1f4048e8af21843c7f8d8735a408a2","bytes":13496,"type":"image/webp"},"pc-deposited.webm":{"sha256":"ccf980cbcecaa6cb14b16cbf465ddecf56f4b1407af7430dba3b1e2c2431146a","bytes":31636,"type":"video/webm"},"pc-withdrawn.webm":{"sha256":"63a543ffc63efcaf5197caf04c9750710b4c03a9a28d23a8c4f2c3dbf9e7a5a5","bytes":32200,"type":"video/webm"},"popup-badge.webm":{"sha256":"7b6848ee835545b36c186e0b47fb07099c31c63f447089f474f7a76eaf1b361b","bytes":173200,"type":"video/webm"},"popup-encountered.webm":{"sha256":"580ed68722fc6bb1cdb56ffbfd48cbb22e49b3723b3325b27b5984f68f1809be","bytes":139558,"type":"video/webm"},"popup-recovered.webm":{"sha256":"26741cae115d03d6d02630885baeb6e136d4ab274def09d95d5d28d924ebd79e","bytes":120740,"type":"video/webm"}}).map(([k,v])=>[k,Object.freeze(v)])));
export async function verifyLivingFile(file, digest=bytes=>crypto.subtle.digest('SHA-256',bytes)){
 const spec=Object.hasOwn(assets,file.name)?assets[file.name]:null;
 if(!spec||file.size!==spec.bytes)throw Error('Unknown or incomplete Living asset');
 const bytes=await file.arrayBuffer();
 const hash=Array.from(new Uint8Array(await digest(bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!==spec.sha256)throw Error('Living asset checksum mismatch');
 return new Blob([bytes],{type:spec.type});
}
// One atomic, origin-local pack. Never included in project state or public output.
export async function validatePack(files, verify=verifyLivingFile){
 const result=new Map();for(const file of files){if(result.has(file.name))throw Error('Duplicate asset');result.set(file.name,await verify(file));}
 if(!result.has('Field02.webp'))throw Error('Field02.webp is required');
 for(const [a,b] of [['Dock.webp','Meridian.webp'],['Relay.webp','Relay.webm']])if(result.has(b)&&!result.has(a)||a==='Dock.webp'&&result.has(a)&&!result.has(b))throw Error('Incomplete hardware pair: '+a+' / '+b);
 return result;
}
export function createLivingStore(factory=()=>globalThis.indexedDB){
 async function transaction(mode,operation){
  const db=await new Promise((resolve,reject)=>{const req=factory().open('kd-private-living-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('packs');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Hardware storage blocked'));});
  try{return await new Promise((resolve,reject)=>{const tx=db.transaction('packs',mode);const req=operation(tx.objectStore('packs'));tx.oncomplete=()=>resolve(req.result);tx.onabort=tx.onerror=()=>reject(tx.error||Error('Hardware storage failed'));});}finally{db.close()}
 }
 return {load:()=>transaction('readonly',s=>s.get('active')),save:pack=>transaction('readwrite',s=>s.put([...pack],'active')),clear:()=>transaction('readwrite',s=>s.delete('active'))};
}
// Resolve from this module so Studio, Lite and prefixed previews all stay on their own origin.
async function boundedBundleBytes(response,limit){
 if(!response.ok||!response.body)throw Error('Bundled Living media unavailable');
 const reader=response.body.getReader(),bytes=new Uint8Array(limit);let used=0,complete=false;
 try{while(true){const {done,value}=await reader.read();if(done){complete=true;return bytes.slice(0,used)}if(value.length>limit-used)throw Error('Bundled Living media exceeds pinned size');bytes.set(value,used);used+=value.length}}
 finally{if(!complete)await reader.cancel().catch(()=>{});reader.releaseLock()}
}
async function openBundledLivingPack(moduleURL,request,verify){
 const base=new URL('../living-assets/',moduleURL),get=name=>request(new URL(name,base),{cache:'no-store',redirect:'error'});
 const manifest=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await boundedBundleBytes(await get('manifest.json'),8192)));
 const inventory=manifest?.files,names=Object.keys(assets);
 if(!inventory||typeof inventory!=='object'||Array.isArray(inventory)||Object.keys(inventory).length!==names.length||!names.every(name=>{
  const spec=assets[name],entry=inventory[name];return Object.hasOwn(inventory,name)&&entry?.bytes===spec.bytes&&entry.sha256===spec.sha256&&entry.type===spec.type;
 }))throw Error('Invalid bundled Living inventory');
 return async name=>{
  const spec=assets[name],bytes=await boundedBundleBytes(await get(name),spec.bytes);
  if(bytes.length!==spec.bytes)throw Error('Bundled Living size mismatch');
  return [name,await verify(new File([bytes],name,{type:spec.type}))];
 };
}
export async function loadBundledLivingPack({moduleURL=import.meta.url,request=fetch,verify=verifyLivingFile}={}){
 const read=await openBundledLivingPack(moduleURL,request,verify),pack=new Map();
 for(const name of Object.keys(assets)){const [key,blob]=await read(name);pack.set(key,blob)}
 return pack;
}
const bundledEffects=Object.freeze({caught:'Relay.webm',shiny:'Relay.webm',badge:'popup-badge.webm',encountered:'popup-encountered.webm',recovered:'popup-recovered.webm',deposited:'pc-deposited.webm',withdrawn:'pc-withdrawn.webm'});
export async function loadBundledLivingClip(kind,{moduleURL=import.meta.url,request=fetch,verify=verifyLivingFile}={}){
 if(!Object.hasOwn(bundledEffects,kind))return null;
 const read=await openBundledLivingPack(moduleURL,request,verify);
 return (await read(bundledEffects[kind]))[1];
}
export async function restoreLivingPack(records,verify=verifyLivingFile){
 if(!Array.isArray(records)||records.length>Object.keys(assets).length)throw Error('Invalid saved hardware pack');
 return validatePack(records.map(([name,blob])=>new File([blob],name)),verify);
}
// Consume only already-authorized publication receipts, never roster diffs or previews.
export function createLivingEventQueue({present,eligible=()=>true,limit=8}={}){
 const seen=new Set();let pending=[],active=false,generation=0;
 async function drain(){if(active)return;active=true;const token=generation;try{while(pending.length&&token===generation){const event=pending.shift();if(eligible())try{await present(event)}catch{/* private media cannot affect publication */}}}finally{active=false;if(pending.length)void drain()}}
 return {push(events){for(const e of events){if(!e?.id||seen.has(e.id))continue;seen.add(e.id);if(seen.size>512)seen.delete(seen.values().next().value);if(eligible()&&pending.length<limit)pending.push(e)}void drain()},cancel(){generation++;pending=[]}};
}
export function livingEventMedia(event){const mapping={caught:'Relay',shiny:'Relay',badge:'popup-badge',encountered:'popup-encountered',recovered:'popup-recovered',deposited:'pc-deposited',withdrawn:'pc-withdrawn'};return Object.hasOwn(mapping,event.kind)?mapping[event.kind]:'Field02'}
export function mountLivingInterface(hero,{store=createLivingStore(),box=document.getElementById('kd-trainer-box')}={}){
 if(!hero)return;
 const panel=document.createElement('section');panel.className='kd-living-panel';
 panel.innerHTML='<div class="kd-living-console" hidden><div class="kd-living-media"><img alt="Field Unit 02"><video muted playsinline hidden></video></div><div class="kd-living-readout"><small>FIELD UNIT 02 / PRIVATE</small><strong data-title></strong><span data-subtitle></span><span data-event role="status" aria-live="polite"></span><div class="actions"><button type="button" data-pc>Open PC</button><button type="button" data-link>Game connection</button><button type="button" data-motion disabled>Mechanical preview</button><button type="button" data-relay disabled>Relay preview</button></div></div></div><details><summary>Living hardware appearance</summary><p>Import original Field Unit, Relay, Dock and Meridian derivatives together, optionally including badge, encounter, recovery and PC transfer clips. Bundled art is ready to use. A manually imported pack stays on this device.</p><label>Load hardware media <input type="file" multiple accept=".webp,.webm"></label><button type="button" data-reset>Restore standard appearance</button><small role="status"></small></details>';
 hero.after(panel);
 const q=s=>panel.querySelector(s),input=q('input'),status=q('details [role=status]'),consoleView=q('.kd-living-console'),img=q('img'),video=q('video'),motion=q('[data-motion]'),relay=q('[data-relay]');
 let priorBox=null;let urls=new Map(),revision=0,playRevision=0,disposed=false;let pending=Promise.resolve();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let finishEvent=null;function stop(){if(finishEvent){const done=finishEvent;finishEvent=null;done()}q('[data-event]').textContent='';playRevision++;video.pause();video.removeAttribute('src');video.load();video.hidden=true;img.hidden=false;}
 function clear(){eventQueue.cancel();stop();img.removeAttribute('src');if(box?.dataset.livingPack==='true'){box.classList.toggle('kd-hardware',priorBox?.active||false);for(const k of ['--kd-dock','--kd-meridian']){const v=priorBox?.[k];if(v)box.style.setProperty(k,v);else box.style.removeProperty(k);}priorBox=null;delete box.dataset.livingPack;}for(const url of urls.values())URL.revokeObjectURL(url);urls.clear();consoleView.hidden=true;motion.disabled=relay.disabled=true;}
 function apply(pack){clear();for(const [name,blob] of pack)urls.set(name,URL.createObjectURL(blob));img.src=urls.get('Field02.webp');consoleView.hidden=false;motion.disabled=!urls.has('Field02.webm');relay.disabled=!urls.has('Relay.webp');if(box&&urls.has('Dock.webp')){priorBox={active:box.classList.contains('kd-hardware'),'--kd-dock':box.style.getPropertyValue('--kd-dock'),'--kd-meridian':box.style.getPropertyValue('--kd-meridian')};for(const name of ['Dock','Meridian'])box.style.setProperty('--kd-'+name.toLowerCase(),'url("'+urls.get(name+'.webp')+'")');box.classList.add('kd-hardware');box.dataset.livingPack='true';}}
 function serialize(fn){const job=pending.then(fn);pending=job.catch(()=>{});return job;}
 function refresh(){q('[data-title]').textContent=hero.querySelector('#archive-title')?.textContent||'Your adventure';q('[data-subtitle]').textContent=hero.querySelector('#archive-subtitle')?.textContent||'Private adventure';}
 const observer=new MutationObserver(refresh);observer.observe(hero,{childList:true,subtree:true,characterData:true});refresh();
 q('[data-pc]').onclick=()=>document.getElementById('kd-pc-archive')?.click();q('[data-link]').onclick=()=>document.getElementById('kd-link-archive-open')?.click();
 input.onchange=()=>{const files=Array.from(input.files);input.value='';if(!files.length)return;const token=++revision;void serialize(async()=>{try{const pack=await validatePack(files);if(token!==revision||disposed)return;await store.save(pack);if(token!==revision||disposed)return;apply(pack);status.textContent='Verified hardware saved on this device.';}catch(e){if(token===revision&&!disposed)status.textContent=e.message+'; appearance unchanged.';}});};
 async function play(name){stop();img.src=urls.get(name+'.webp')||urls.get('Field02.webp');img.alt=name==='Relay'?'Relay capture mechanism':'Field Unit 02';if(reduced.matches||!urls.has(name+'.webm'))return;const token=playRevision;video.src=urls.get(name+'.webm');video.hidden=false;img.hidden=true;try{await video.play()}catch{if(token===playRevision){stop();status.textContent='Motion unavailable; showing static hardware.';}}}
 const eligible=()=>!disposed&&!consoleView.hidden&&document.body.dataset.workspace==='archive';
 const eventQueue=createLivingEventQueue({eligible,present:async event=>{
  const name=livingEventMedia(event);const label=(event.shiny?'Shiny · ':'')+(event.kind||'caught').replaceAll('-',' ')+' · '+event.name;
  if(name==='Field02'&&!['caught','shiny'].includes(event.kind)){stop();img.src=urls.get('Field02.webp');img.alt='Field Unit 02';}else void play(name);q('[data-event]').textContent=label;
  await new Promise(resolve=>{const timer=setTimeout(()=>{if(finishEvent===done)stop()},4500);function done(){clearTimeout(timer);resolve()}finishEvent=done;});
 }});
 motion.onclick=()=>{eventQueue.cancel();void play('Field02')};relay.onclick=()=>{eventQueue.cancel();void play('Relay')};video.onended=stop;video.onerror=()=>{if(!video.hidden)stop()};const onReduced=()=>{if(reduced.matches)stop()};reduced.addEventListener('change',onReduced);
 q('[data-reset]').onclick=()=>{const token=++revision;void serialize(async()=>{try{await store.clear();if(token!==revision||disposed)return;clear();status.textContent='Standard appearance restored.';}catch{if(token===revision&&!disposed)status.textContent='Could not remove saved hardware; appearance unchanged.';}});};
 void serialize(async()=>{const token=revision;try{const records=await store.load();const pack=records?await restoreLivingPack(records):await loadBundledLivingPack();if(token===revision&&!disposed){if(!records)await store.save(pack);apply(pack);status.textContent=records?'Verified saved hardware restored.':'Verified bundled Living hardware loaded.';}}catch{if(token===revision&&!disposed)status.textContent='Bundled/saved Living media unavailable; manual import and procedural fallback remain available.';}});
 const workspaceObserver=new MutationObserver(()=>{if(document.body.dataset.workspace!=='archive'){eventQueue.cancel();stop()}});workspaceObserver.observe(document.body,{attributes:true,attributeFilter:['data-workspace']});
 window.addEventListener('pagehide',e=>{if(e.persisted){eventQueue.cancel();stop();return;}disposed=true;revision++;observer.disconnect();workspaceObserver.disconnect();reduced.removeEventListener('change',onReduced);clear()},{once:false});
 return {receive:events=>eventQueue.push(events),cancel:()=>{eventQueue.cancel();stop()}};
}
