import {models as livingModels} from './public/living-model-index.mjs';
import http from 'node:http';
import {readFile,writeFile,mkdir,rename,stat,realpath,lstat,rm} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import os from 'node:os';
import {createVault} from './vault.mjs';
import {acquireDataLock,atomicJson} from './storage.mjs';
import {randomUUID,createHash} from 'node:crypto';
import {createTwitchSession} from './twitch-session.mjs';
import {createTwitchAudience} from './twitch-audience.mjs';
const twitchClientId=process.env.KAPPADEX_TWITCH_CLIENT_ID??'edfkjoqlh6ew1839orgy6gq0ncafxz';
const twitch=createTwitchSession({clientId:twitchClientId});
const audience=createTwitchAudience({session:twitch,clientId:twitchClientId});
setInterval(()=>{void twitch.validate().then(()=>audience.status())},60000).unref();
import {CATCH_ART_LIMIT} from './public/gameplay-delivery.mjs';
import {createProgramLiveState,createDeliveryJournal,PARTY_TTL} from './public/program-live-state.mjs';
import {defaults,cleanState,ArchiveCapacityError,exactQuery,safeVariants,popupKinds,isIdleClipKey} from './public/model.mjs';
const require=createRequire(import.meta.url),{buildIndex,searchIndex}=require('../sprite-library.js');
const root=path.dirname(fileURLToPath(import.meta.url));
const version=JSON.parse(await readFile(new URL('./package.json',import.meta.url),'utf8')).version;
const home=process.env.KAPPADEX_DATA_DIR||path.join(os.homedir(),'.kappadex-live');
const lib=process.env.KAPPADEX_LIBRARY_DIR||path.join(home,'library-pack');
const port=Number(process.env.PORT||4180),host='127.0.0.1';
const origins=new Set([host+':'+port,'localhost:'+port]);
if(!Number.isSafeInteger(port)||port<1024||port>65535)throw Error('Invalid local port');
const unlock=await acquireDataLock(home),instance=process.env.KAPPADEX_INSTANCE||randomUUID();
const vault=await createVault(home);
let live=defaults(),revision=0;
const stateFile=path.join(home,'live.json');
try{const d=JSON.parse(await readFile(stateFile,'utf8'));live=cleanState(d.state);revision=Number.isSafeInteger(d.revision)&&d.revision>=0?d.revision:0;}catch(e){if(e.code!=='ENOENT'){console.error('Saved project cannot be loaded. Back up or repair '+stateFile);process.exit(1)}}
const eventReceiptFile=path.join(home,'program-event-receipts.json');let eventReceipts=[];try{const saved=JSON.parse(await readFile(eventReceiptFile,'utf8'));if(Array.isArray(saved))eventReceipts=saved.filter(x=>typeof x==='string').slice(-2048)}catch(e){if(e.code!=='ENOENT')console.error('Program receipt journal unavailable; continuing without durable recovery.')}const eventReceiptSet=new Set(eventReceipts);
async function rememberEventReceipt(id){
 if(eventReceiptSet.has(id))return;
 const next=[...eventReceipts,id].slice(-2048);
 await atomicJson(eventReceiptFile,next);
 eventReceipts=next;eventReceiptSet.clear();for(const receipt of next)eventReceiptSet.add(receipt);
}
let library=null,files=new Map(),loading=false,libraryGeneration=0,libraryRoot=null,libraryError='No local pack installed.';
async function loadLibrary(){
 if(loading)return;loading=true;libraryGeneration++;library=null;files=new Map();libraryRoot=null;
 try{
  const realRoot=await realpath(lib),catPath=path.join(realRoot,'catalog.json'),info=await stat(catPath);
  if(info.size>16000000)throw Error('Catalog too large');
  const catalog=JSON.parse(await readFile(catPath,'utf8'));
  if(catalog.schema!==1||!Array.isArray(catalog.sprites)||catalog.sprites.length>50000)throw Error('Invalid catalog');
  const next=new Map(),rows=catalog.sprites.filter(x=>x&&['battle-sprite','egg-sprite'].includes(x.kind)&&/^library\/(?:battle|egg)\/[a-z0-9_-]+\/[a-z0-9_-]+\/[a-z0-9_-]+\.png$/.test(x.path||''));
  // Bounded parallel metadata checks, no image bytes loaded until selected.
  for(let i=0;i<rows.length;i+=64)await Promise.all(rows.slice(i,i+64).map(async row=>{try{const abs=await realpath(path.join(realRoot,row.path));if(!abs.startsWith(realRoot+path.sep))return;const st=await stat(abs);if(st.isFile()&&st.size>0&&st.size<=1048576)next.set(row.path,{size:st.size,abs});}catch{}}));
  const idx=buildIndex(catalog,next);
  const accepted=new Set(idx.species.flatMap(s=>s.variants.map(v=>v.path)));
  files=new Map([...next].filter(([k])=>accepted.has(k)));libraryRoot=realRoot;library=idx;libraryError='';
 }catch(e){libraryError=e.code==='ENOENT'?'Default Rejuvenation pack unavailable. Enter Pokémon manually in Party or install an authorized pack in Settings.':String(e.message||e).slice(0,180);}
 finally{loading=false}
}
await loadLibrary();
const clients=new Map(),routes={'/':'index.html','/overlay':'overlay.html','/model.mjs':'model.mjs','/link-evidence.mjs':'link-evidence.mjs','/link-draft-transaction.mjs':'link-draft-transaction.mjs','/rejuv-link.mjs':'rejuv-link.mjs','/rejuv-intelligence.mjs':'rejuv-intelligence.mjs','/kappalink-live.mjs':'kappalink-live.mjs','/rejuv-panel.mjs':'rejuv-panel.mjs','/rejuv-worker.mjs':'rejuv-worker.mjs','/rejuv-link-MIT.txt':'rejuv-link-MIT.txt','/game-observation.mjs':'game-observation.mjs','/link-tools.mjs':'link-tools.mjs','/species-reference.mjs':'species-reference.mjs','/kappalink-ironmon.lua':'kappalink-ironmon.lua','/kappalink-ironmon.txt':'kappalink-ironmon.txt','/ironmon-LICENSE.txt':'ironmon-LICENSE.txt','/pokeapi-LICENSE.txt':'pokeapi-LICENSE.txt','/lucide-LICENSE.txt':'lucide-LICENSE.txt','/render.mjs':'render.mjs','/idle-media.mjs':'idle-media.mjs','/idle-hark-kat.webm':'idle-hark-kat.webm','/idle-hark-orbital.mp4':'idle-hark-orbital.mp4','/idle-hark-orbital.webm':'idle-hark-orbital.webm','/components.mjs':'components.mjs','/kenney-cues.mjs':'kenney-cues.mjs','/component-panel.mjs':'component-panel.mjs','/effects.mjs':'effects.mjs','/motion-package.mjs':'motion-package.mjs','/vendor-confetti.mjs':'vendor-confetti.mjs','/app.mjs':'app.mjs','/gameplay-event-id.mjs':'gameplay-event-id.mjs','/gameplay-delivery.mjs':'gameplay-delivery.mjs','/gameplay-event-outbox.mjs':'gameplay-event-outbox.mjs','/living-interface.mjs':'living-interface.mjs','/living-hardware.mjs':'living-hardware.mjs','/living-three.mjs':'living-three.mjs','/living-workspace.mjs':'living-workspace.mjs','/living-model-index.mjs':'living-model-index.mjs','/platform.mjs':'platform.mjs','/program-live-state.mjs':'program-live-state.mjs','/overlay.mjs':'overlay.mjs','/style.css':'style.css','/pixelify-sans.ttf':'pixelify-sans.ttf','/pixelify-sans-OFL.txt':'pixelify-sans-OFL.txt','/obs.mjs':'obs.mjs','/obs-panel.mjs':'obs-panel.mjs','/obs-stream.mjs':'obs-stream.mjs','/desk.mjs':'desk.mjs','/workspace-preferences.mjs':'workspace-preferences.mjs','/media.mjs':'media.mjs','/input-dialog.mjs':'input-dialog.mjs','/private-sprite-preview.mjs':'private-sprite-preview.mjs','/bulk-artwork.mjs':'bulk-artwork.mjs','/sprite-index.mjs':'sprite-index.mjs','/default-sprites.mjs':'default-sprites.mjs','/capture.mjs':'capture.mjs','/diagnostics.mjs':'diagnostics.mjs','/debug-trace.mjs':'debug-trace.mjs','/broadcast-transport.mjs':'broadcast-transport.mjs','/local-output.mjs':'local-output.mjs','/native-pcm-worklet.mjs':'native-pcm-worklet.mjs','/twitch-panel.mjs':'twitch-panel.mjs','/twitch-chat.mjs':'twitch-chat.mjs','/twitch-auth-policy.mjs':'twitch-auth-policy.mjs','/brand-mark.svg':'brand-mark.svg','/studio-mark.svg':'studio-mark.svg','/brand-icons.svg':'brand-icons.svg','/mascot.svg':'mascot.svg','/brand-tokens.css':'brand-tokens.css'};
Object.assign(routes,{'/conduit.mjs':'conduit.mjs','/conduit-presentation.mjs':'conduit-presentation.mjs','/conduit-panel.mjs':'conduit-panel.mjs'});
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8','.lua':'text/plain; charset=utf-8','.mp4':'video/mp4','.webm':'video/webm'};
// Volatile presentation only. Never serialize telemetry into an Adventure,
 // revision, journal, queued effects, or Studio design.
const program=createProgramLiveState(),deliveryJournal=createDeliveryJournal();
const journalFile=path.join(home,'program-delivery-v1.json');
try{const info=await stat(journalFile);if(info.size>2500000)throw Error('Journal exceeds limit');deliveryJournal.restore(JSON.parse(await readFile(journalFile,'utf8')))}catch(e){if(e.code!=='ENOENT')console.error('Program delivery journal could not be read; see local diagnostics.')}
let journalWrites=Promise.resolve();
function changeDelivery(change){
 const job=journalWrites.then(async()=>{
  const draft=createDeliveryJournal();draft.restore(deliveryJournal.snapshot());
  const result=change(draft);
  if(result.changed){
   const next=draft.snapshot();
   try{await atomicJson(journalFile,next)}catch{return {accepted:false,status:503,reason:'receipt-persistence-failed'}}
   deliveryJournal.restore(next);
  }
  return result;
 });journalWrites=job.catch(()=>{});return job;
}
let partyTimer=null,writerLease=null;
const publication=()=>({state:live,revision,instance});
const data=(broadcast=false)=>broadcast?{...program.project(publication()),delivery:deliveryJournal.live(publication())}:publication();
function notifyParty(){for(const [c,b] of clients)if(b){if(c.writableLength>5000000)c.end();else c.write(event(true))}}
function armProgramExpiry(){
 clearTimeout(partyTimer);
 // A live roster and its fallback art may expire independently.
 let previous=program.projectionKey(publication());
 partyTimer=setInterval(()=>{const key=program.projectionKey(publication());
  if(key!==previous){previous=key;notifyParty()}
  if(key===null){clearInterval(partyTimer);partyTimer=null}
 },250);partyTimer.unref();
}
const event=(broadcast)=>'data: '+JSON.stringify(data(broadcast))+'\n\n';
function json(res,code,obj){res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(obj))}
let queue=Promise.resolve(),closing=false,pendingWrites=0;
// One authority serializes publication, live writes and durable render receipts.
function serializePublication(res,operation){
 if(closing||pendingWrites>=128)return json(res,503,{error:'Publication writer unavailable'});
 pendingWrites++;
 const job=queue.then(operation);
 queue=job.catch(()=>{}).finally(()=>{pendingWrites--});
 return job;
}
const motionWrites=new Set();
const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://static-cdn.jtvnw.net/emoticons/v2/; media-src 'self' blob:; connect-src 'self' ws://127.0.0.1:4455 https://raw.githubusercontent.com/PokeAPI/sprites/; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
 if(!origins.has(req.headers.host)||req.headers['sec-fetch-site']==='cross-site'||(req.headers.origin&&req.headers.origin!=='http://'+req.headers.host))return json(res,403,{error:'Local host only'});
 try{
 if(closing)return json(res,503,{error:'Local server is stopping'});
 const u=new URL(req.url,'http://'+host+':'+port),p=u.pathname;
 if(req.method==='GET'&&p.startsWith('/assets/awentities/')){
  const name=p.slice('/assets/awentities/'.length),base=path.join(root,'public','assets','awentities');
  if(!/^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.(?:webp|png|svg|webm|json)$/.test(name)||name.split('/').includes('..'))return json(res,404,{error:'Not found'});
  try{
   const manifest=JSON.parse(await readFile(path.join(base,'manifest.json'),'utf8')),spec=Object.hasOwn(manifest.files||{},name)?manifest.files[name]:null;
   if(!spec&&!['manifest.json','catalog.json'].includes(name))return json(res,404,{error:'Not found'});
   const realBase=await realpath(base),file=await realpath(path.join(realBase,name));if(!file.startsWith(realBase+path.sep))return json(res,404,{error:'Not found'});
   const info=await lstat(file);if(!info.isFile()||info.isSymbolicLink()||info.size>16*1024*1024||spec&&spec.bytes!==info.size)return json(res,404,{error:'Not found'});
   const bytes=await readFile(file);if(spec&&createHash('sha256').update(bytes).digest('hex')!==spec.sha256)return json(res,422,{error:'Asset checksum mismatch'});
   const type={'.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.webm':'video/webm'}[path.extname(name)];
   res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'});res.end(bytes);return;
  }catch(e){if(['ENOENT','ENOTDIR','ELOOP'].includes(e.code)||e instanceof SyntaxError)return json(res,404,{error:'Not found'});throw e}
 }
 if(req.method==='GET'&&p.startsWith('/living-models/')){
  const name=p.slice('/living-models/'.length),spec=Object.hasOwn(livingModels,name)?livingModels[name]:null;
  if(!spec)return json(res,404,{error:'Not found'});
  const base=path.join(root,'private-living'),file=path.join(base,name);
  try{
   const dir=await lstat(base),info=await lstat(file);
   if(!dir.isDirectory()||dir.isSymbolicLink()||!info.isFile()||info.isSymbolicLink()||info.size!==spec.bytes)return json(res,404,{error:'Not found'});
   const bytes=await readFile(file);res.writeHead(200,{'Content-Type':'model/gltf-binary','Cache-Control':'no-store'});res.end(bytes);return;
  }catch(e){if(e.code==='ENOENT'||e.code==='ENOTDIR')return json(res,404,{error:'Not found'});throw e}
 }
 if(req.method==='GET'&&p.startsWith('/living-assets/')){
  const name=p.slice('/living-assets/'.length);
  // Prefer shipped first-party files. Keep older private sidecar installations compatible.
  const bundled=path.join(root,'public','living-assets'),legacy=path.join(root,'living-assets');
  const base=await lstat(path.join(bundled,'manifest.json')).then(()=>bundled,e=>{if(e.code==='ENOENT')return legacy;throw e}),file=path.join(base,name);
  try{const realBase=await realpath(base),manifest=JSON.parse(await readFile(path.join(realBase,'manifest.json'),'utf8')),allowed=new Set(['manifest.json',...Object.keys(manifest.files||{})]);if(!allowed.has(name)||name.includes('/')||name.includes('\\'))return json(res,404,{error:'Not found'});const realFile=await realpath(file);if(!realFile.startsWith(realBase+path.sep)||realFile===realBase)return json(res,404,{error:'Not found'});const info=await lstat(realFile);if(!info.isFile()||info.isSymbolicLink())return json(res,404,{error:'Not found'});const bytes=await readFile(realFile);const type=name==='manifest.json'?'application/json':name.endsWith('.webm')?'video/webm':'image/webp';res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});res.end(bytes);return}catch(e){if(e.code==='ENOENT'||e.code==='ELOOP'||e.code==='ENOTDIR'||e instanceof SyntaxError)return json(res,404,{error:'Not found'});throw e}
 }
 if(p==='/api/motion'){
  const kind=u.searchParams.get('kind'),idle=isIdleClipKey(kind);if(!popupKinds.includes(kind)&&!['starting-soon','be-right-back'].includes(kind)&&!idle)return json(res,400,{error:'Unknown animation event or scene'});
  const dir=path.join(home,'motion-clips'),file=path.join(dir,kind+(idle?'.clip':'.webm')),limit=16*1024*1024;const mediaType=bytes=>bytes.subarray(0,4).toString('hex')==='1a45dfa3'?'video/webm':idle&&bytes.subarray(4,8).toString()==='ftyp'?'video/mp4':'';
  let info;try{const d=await lstat(dir);if(!d.isDirectory()||d.isSymbolicLink())return json(res,403,{error:'Invalid local animation directory'});info=await lstat(file);if(!info.isFile()||info.isSymbolicLink()||info.size>limit)return json(res,422,{error:'Invalid local animation file'})}catch(e){if(e.code!=='ENOENT')throw e}
  if(req.method==='GET'){if(u.searchParams.get('status')==='1')return json(res,200,{available:!!info,bytes:info?.size||0});if(!info)return json(res,404,{error:'No local animation'});const bytes=await readFile(file);const type=mediaType(bytes);if(bytes.length>limit||!type||idle&&!kind.endsWith(createHash('sha256').update(bytes).digest('hex')))return json(res,422,{error:'Invalid animation or checksum'});res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});res.end(bytes);return}
  if(req.headers.origin!=='http://'+req.headers.host)return json(res,403,{error:'Same-origin request required'});
  if(req.method==='DELETE'){if(idle)return json(res,400,{error:'Idle media may be referenced by saved designs; reset to built-in in Settings.'});if(info)await rm(file);return json(res,200,{available:false})}
  if(req.method!=='PUT'||!['video/webm',...(idle?['video/mp4']:[])].includes(req.headers['content-type']))return json(res,400,{error:'WebM required'});
  let n=0,chunks=[];for await(const chunk of req){n+=chunk.length;if(n>limit)return json(res,413,{error:'Animation exceeds 16 MB'});chunks.push(chunk)}
  const bytes=Buffer.concat(chunks);if(bytes.length<32||mediaType(bytes)!==req.headers['content-type']||idle&&!kind.endsWith(createHash('sha256').update(bytes).digest('hex')))return json(res,422,{error:'Invalid animation or checksum'});if(idle&&info)return json(res,200,{available:true,bytes:info.size});
  await mkdir(dir,{recursive:true});const d=await lstat(dir);if(!d.isDirectory()||d.isSymbolicLink())return json(res,403,{error:'Invalid local animation directory'});
  if(req.headers['if-none-match']==='*'){
   if(motionWrites.has(file))return json(res,409,{error:'Local animation write already in progress; no replacement made'});
   motionWrites.add(file);
   const tmp=path.join(dir,randomUUID()+'.tmp');
   try{await writeFile(tmp,bytes,{flag:'wx',mode:0o600});
    try{await lstat(file);return json(res,409,{error:'Local animation already exists; no replacement made'})}catch(e){if(e.code!=='ENOENT')throw e}
    await rename(tmp,file);
   }catch(e){if(e.code==='EEXIST')return json(res,409,{error:'Local animation already exists; no replacement made'});throw e}
   finally{motionWrites.delete(file);await rm(tmp,{force:true}).catch(()=>{})}
  }else await writeFile(file,bytes,{mode:0o600});
  return json(res,200,{available:true,bytes:bytes.length});
 }
 if(req.method==='GET'&&p==='/api/profiles'){const id=u.searchParams.get('id');return json(res,id&&!vault.get(id)?404:200,id?(vault.get(id)||{error:'Snapshot not found'}):{entries:vault.list()})}
 if(req.method==='POST'&&p==='/api/profiles'){if(req.headers.origin!=='http://'+req.headers.host||!req.headers['content-type']?.startsWith('application/json'))return json(res,403,{error:'Same-origin JSON required'});let n=0,chunks=[];for await(const chunk of req){n+=chunk.length;if(n>4200000)return json(res,413,{error:'Profile too large'});chunks.push(chunk)}const body=JSON.parse(Buffer.concat(chunks).toString());if(typeof body.name!=='string'||!body.name.trim())return json(res,400,{error:'Profile name required'});if(body.kind!==undefined&&body.kind!=='adventure')return json(res,400,{error:'Invalid backup type'});
  try{const entry=await vault.save(body.name,cleanState(body.state),body.kind||'named');return json(res,201,{id:entry.id})}
  catch(e){if(e instanceof ArchiveCapacityError)return json(res,422,{error:e.message});if(/^(Named profile limit reached|Adventure backup limit reached|Saved adventures storage is full)/.test(e.message))return json(res,409,{error:e.message});return json(res,500,{error:'Could not save the adventure backup. Check local storage access and free disk space. The active draft was not changed.'})}}
 if(req.method==='PATCH'&&p==='/api/profiles'){if(req.headers.origin!=='http://'+req.headers.host||!req.headers['content-type']?.startsWith('application/json'))return json(res,403,{error:'Same-origin JSON required'});let n=0,chunks=[];for await(const chunk of req){n+=chunk.length;if(n>4096)return json(res,413,{error:'Request too large'});chunks.push(chunk)}const body=JSON.parse(Buffer.concat(chunks).toString());if(typeof body.id!=='string'||!['rename','delete'].includes(body.action))return json(res,400,{error:'Invalid profile action'});try{await vault.modify(body.id,body.action,body.name);return json(res,200,{ok:true})}catch(e){return json(res,400,{error:['Named profile not found','Profile name required','Profile name already exists','Invalid profile action'].includes(e.message)?e.message:'Profile update could not be saved'})}}
 if(req.method==='GET'&&p==='/api/twitch/status')return json(res,200,twitch.status());
 if(req.method==='POST'&&['/api/twitch/start','/api/twitch/check','/api/twitch/disconnect'].includes(p)){
  if(req.headers.origin!=='http://'+req.headers.host||!req.headers['content-type']?.startsWith('application/json'))return json(res,403,{error:'Same-origin JSON required'});
  let bytes=0;for await(const chunk of req){bytes+=chunk.length;if(bytes>1024)return json(res,413,{error:'Request too large'})}
  const action=p.split('/').pop();if(action==='disconnect')audience.stop();return json(res,200,await twitch[action]());
 }
 // Private chat remains memory-only, absent from project state and SSE. Public output is separately opted in.
 if(req.method==='POST'&&['/api/twitch/chat/start','/api/twitch/chat/stop','/api/twitch/chat/snapshot'].includes(p)){
  if(req.headers.origin!=='http://'+req.headers.host||req.headers['content-type']?.split(';')[0].trim()!=='application/json')return json(res,403,{error:'Same-origin JSON required'});
  let bytes=0,chunks=[];for await(const chunk of req){bytes+=chunk.length;if(bytes>1024)return json(res,413,{error:'Request too large'});chunks.push(chunk)}
  let body;try{body=JSON.parse(Buffer.concat(chunks).toString())}catch{return json(res,400,{error:'Empty JSON object required'})}
  if(!body||Array.isArray(body)||typeof body!=='object'||Object.keys(body).length)return json(res,400,{error:'Empty JSON object required'});
  if(closing)return json(res,503,{error:'Local server is stopping'});
  const action=p.split('/').pop();return json(res,200,audience[action]());
 }
 // Explicit audience controls: no Twitch writes or project-state mutations.
 if(req.method==='GET'&&p==='/api/twitch/program')return json(res,200,audience.program());
 if(req.method==='POST'&&p.startsWith('/api/twitch/audience/')){
  if(req.headers.origin!=='http://'+req.headers.host||req.headers['content-type']?.split(';')[0].trim()!=='application/json')return json(res,403,{error:'Same-origin JSON required'});
  const action=p.split('/').pop();if(!['status','chat-enable','chat-disable','hide','poll-open','poll-close','poll-show','poll-hide','poll-reset','highlights-enable','highlights-disable','highlights-clear'].includes(action))return json(res,404,{error:'Unknown audience action'});
  let bytes=0,chunks=[];for await(const chunk of req){bytes+=chunk.length;if(bytes>2048)return json(res,413,{error:'Request too large'});chunks.push(chunk)}
  let body;try{body=JSON.parse(Buffer.concat(chunks).toString())}catch{return json(res,400,{error:'Invalid JSON'})}
  const keys=action==='poll-open'?['options','question']:action==='hide'?['messageId']:[];
  if(!body||Array.isArray(body)||typeof body!=='object'||Object.keys(body).sort().join(',')!==keys.join(',')||action==='hide'&&(typeof body.messageId!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(body.messageId)))return json(res,400,{error:'Invalid audience request'});
  try{return json(res,200,audience.action(action,body))}catch(e){return json(res,409,{error:e.message})}
 }
 if(req.method==='GET'&&p==='/api/dev-version')return process.env.KAPPADEX_DEV==='1'?json(res,200,{instance}):json(res,404,{error:'Development mode disabled'});
 if(req.method==='GET'&&p==='/api/health')return json(res,200,{application:'KappaDex Live',version,runtime:process.versions.node,instance,revision,libraryReady:!!library,libraryLoading:loading,librarySource:library?.sourceClass==='fan-game-unverified'?'rejuvenation':library?'local':'unavailable',speciesCount:library?.species.length||0,variantCount:library?.variantCount||0});
 if(req.method==='POST'&&p==='/api/program-rendered'){
  if(req.headers.origin!=='http://'+req.headers.host||req.headers['content-type']?.split(';')[0]!=='application/json')return json(res,403,{error:'Same-origin JSON required'});
  let n=0;const chunks=[];for await(const chunk of req){n+=chunk.length;if(n>512)return json(res,413,{error:'Receipt too large'});chunks.push(chunk)}
  const body=JSON.parse(Buffer.concat(chunks).toString());
  return await serializePublication(res,async()=>{
   const result=await changeDelivery(journal=>journal.acknowledge(publication(),body?.id,body?.surface));
   return json(res,result.status,{accepted:result.accepted,reason:result.reason});
  });
 }
 if((req.method==='POST'&&(p==='/api/live-catch'||p==='/api/live-event'))||(req.method==='PUT'&&p==='/api/live-party')){
  if(req.headers.origin!=='http://'+req.headers.host||req.headers['content-type']?.split(';')[0].trim()!=='application/json')return json(res,403,{error:'Same-origin JSON required'});
  const kind=p==='/api/live-event'?'event':p.endsWith('catch')?'catch':'party',field=kind==='party'?'party':'event',limit=kind==='party'?3000000:kind==='catch'?2048+CATCH_ART_LIMIT:2048;
  let n=0;const chunks=[];for await(const chunk of req){n+=chunk.length;if(n>limit)return json(res,413,{error:'Output request too large'});chunks.push(chunk)}
  const body=JSON.parse(Buffer.concat(chunks).toString()),keys=[field,'instance','revision','writer',...(kind==='party'?['mode']:[])];
  if(!body||!Object.hasOwn(body,field)||Object.keys(body).some(k=>!keys.includes(k))||
    (body.writer!==undefined&&(typeof body.writer!=='string'||!/^[a-f0-9-]{36}$/i.test(body.writer)))||
    (body.mode!==undefined&&!['live','published-art'].includes(body.mode)))return json(res,400,{error:'Invalid output request'});
  return await serializePublication(res,async()=>{
  if(body.instance!==instance||body.revision!==revision||revision<1)return json(res,409,{reason:'revision-changed',error:'Published revision changed'});
  const liveWrite=body.mode!=='published-art',owner=body.writer||'legacy',now=Date.now();
  if(liveWrite&&writerLease?.until>now&&writerLease.owner!==owner)return json(res,409,{reason:'writer-busy',error:'Another control room owns live output'});
  if(kind!=='party'&&body.event?.deliveryVersion===1){
   if((kind==='catch')!==(body.event.kind==='caught'))return json(res,422,{accepted:false,reason:'invalid-or-expired-event'});
   const result=await changeDelivery(journal=>{
    if(body.instance!==instance||body.revision!==revision)return {accepted:false,status:409,reason:'revision-changed'};
    return journal.admit(publication(),body.event);
   });
   if(result.accepted&&liveWrite)writerLease={owner,until:Date.now()+PARTY_TTL+1000};
   if(result.accepted&&result.changed)notifyParty();
   return json(res,result.status,{accepted:result.accepted,reason:result.reason,delivery:result.delivery});
  }
  if(kind==='event'&&typeof body.event?.id==='string'&&eventReceiptSet.has(body.event.id))return json(res,200,{accepted:true,recovered:true});
  const prepared=kind==='event'?program.prepareEvent(publication(),body,kind):null;
  const result=prepared?.result??program.write(publication(),body,kind);
  if(prepared&&result.accepted){
   try{await rememberEventReceipt(body.event.id)}catch{return json(res,503,{accepted:false,reason:'receipt-persistence-failed'})}
   prepared.commit?.();
  }
  if(result.accepted&&liveWrite)writerLease=kind==='party'&&body.party===null?null:{owner,until:Date.now()+PARTY_TTL+1000};
  if(result.changed)notifyParty();
  if(result.accepted&&kind==='party')armProgramExpiry();
  return json(res,result.status,{accepted:result.accepted,...(kind==='party'?{active:result.active}:{}),reason:result.reason});
  });
 }
 if(req.method==='GET'&&p==='/api/state')return json(res,200,data(u.searchParams.get('broadcast')==='1'));
 if(req.method==='GET'&&p==='/api/events'){if(clients.size>=32)return json(res,503,{error:'Too many clients'});const broadcast=u.searchParams.get('broadcast')==='1';res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','Connection':'keep-alive'});res.write(event(broadcast));clients.set(res,broadcast);res.on('close',()=>clients.delete(res));return}
 if(req.method==='POST'&&p==='/api/library/reload'){if(req.headers.origin!=='http://'+req.headers.host||!req.headers['content-type']?.startsWith('application/json'))return json(res,403,{error:'Same-origin JSON required'});if(loading)return json(res,409,{error:'Library indexing is already running'});let bytes=0;for await(const chunk of req){bytes+=chunk.length;if(bytes>1024)return json(res,413,{error:'Request too large'})}await loadLibrary();return json(res,200,{ready:!!library,generation:libraryGeneration,error:libraryError})}
 if(req.method==='GET'&&p==='/api/library'){const q=(u.searchParams.get('q')||'').slice(0,80),blind=u.searchParams.get('blind')!=='0';return json(res,200,{ready:!!library,loading,error:libraryError,generation:libraryGeneration,source:library?.sourceClass==='fan-game-unverified'?'Pokémon Rejuvenation artwork (unverified)':'local artwork (unverified)',speciesCount:library?.species.length||0,variantCount:library?.variantCount||0,results:library?safeVariants(exactQuery(library,q,blind,searchIndex),blind,u.searchParams.get('reveal')==='1',u.searchParams.get('palette')==='Shiny'?'Shiny':'Normal'):[]})}
 if(req.method==='GET'&&p==='/api/art'){const entry=files.get(u.searchParams.get('path'));if(!entry)return json(res,404,{error:'Unknown artwork'});const actual=await realpath(entry.abs);if(!libraryRoot||!actual.startsWith(libraryRoot+path.sep))return json(res,403,{error:'Artwork path changed'});const st=await stat(actual);if(!st.isFile()||st.size>1048576)return json(res,422,{error:'Invalid artwork size'});const buf=await readFile(actual);if(buf.length>1048576||buf.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')return json(res,422,{error:'Invalid PNG'});res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'no-store'});res.end(buf);return}
 if(req.method==='PUT'&&p==='/api/state'){if(req.headers.origin!=='http://'+req.headers.host||!req.headers['content-type']?.startsWith('application/json'))return json(res,403,{error:'Same-origin JSON required'});let n=0,chunks=[];for await(const chunk of req){n+=chunk.length;if(n>4200000){json(res,413,{error:'Project too large'});return}chunks.push(chunk)}const body=JSON.parse(Buffer.concat(chunks).toString()),next=cleanState(body.state);if(!Number.isSafeInteger(body.revision)||body.revision<0)return json(res,400,{error:'Invalid revision'});return await serializePublication(res,async()=>{if(body.revision!==revision){json(res,409,{error:'Live state changed. Export draft and reload live first.'});return}const rev=revision+1;if(revision>0)await vault.save('Revision '+revision,live,'auto');await atomicJson(stateFile,{state:next,revision:rev});live=next;revision=rev;clearInterval(partyTimer);partyTimer=null;for(const [c,b] of clients){if(c.writableLength>5000000)c.end();else c.write(event(b))}json(res,200,data())})}
 if(req.method==='GET'&&(p==='/holding-presets.mjs'||/^\/holding-(?:starting-(?:0[0-9]|1[01])|brb-(?:0[0-9]|1[0-8]))\.bin$/.test(p))){const bytes=await readFile(path.join(root,'public',p.slice(1)));res.writeHead(200,{'Content-Type':p.endsWith('.mjs')?'text/javascript; charset=utf-8':'application/octet-stream','Cache-Control':'no-cache'});res.end(bytes);return}
 if(req.method==='GET'&&Object.hasOwn(routes,p)){const f=routes[p];res.writeHead(200,{'Content-Type':mime[path.extname(f)],'Cache-Control':'no-store'});res.end(await readFile(path.join(root,'public',f)));return}
 return json(res,404,{error:'Not found'});
 }catch(e){if(!res.headersSent){if(e instanceof ArchiveCapacityError)json(res,422,{error:e.message});else json(res,e instanceof SyntaxError||e.message==='Invalid schema'?400:500,{error:'Request failed'})}else res.end()}
});
server.requestTimeout=15000;server.headersTimeout=10000;server.maxHeadersCount=64;
setInterval(()=>{for(const c of clients.keys()){if(c.writableLength>5000000)c.end();else c.write(': heartbeat\n\n')}},15000).unref();
async function shutdown(){if(closing)return;closing=true;audience.stop();twitch.disconnect();for(const c of clients.keys())c.end();server.close(async()=>{await queue;await vault.flush();unlock();process.exit(0)});server.closeIdleConnections?.()}
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);process.on('message',m=>{if(m==='shutdown')shutdown()});process.on('disconnect',shutdown);
server.on('error',e=>{console.error(e.message);process.exit(1)});
server.listen(port,host,()=>{console.log('KappaDex Live v'+version+'\nControl room: http://'+host+':'+port+'/\nOverlay: http://'+host+':'+port+'/overlay\nLibrary: '+(library?library.species.length+' species':libraryError)+'\nKeep this process running during OBS capture.')});
