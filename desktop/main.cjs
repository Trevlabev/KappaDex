// Standalone Windows shell; all content remains the canonical local server.
const {app,BrowserWindow,session,desktopCapturer,dialog,shell,ipcMain,Menu,nativeImage}=require('electron');
const {spawn}=require('node:child_process');const http=require('node:http');
const fs=require('node:fs');const fsp=require('node:fs/promises');const path=require('node:path');const {pathToFileURL}=require('node:url');const os=require('node:os');const {randomUUID}=require('node:crypto');
const {getEncoder}=require('./encoder.cjs');
const {createNativeObservationBridge}=require('./link-native-observation.cjs');
const {createLiveSetup}=require('./link-live-setup.cjs');
const {createConduitReader}=require('./link-conduit.cjs');
const {chooseDisplayAudio}=require('./display-audio.cjs');
const {createProgramEncoderWorker}=require('./program-encoder-worker.cjs');
const {createNativeOutput,recoverRecording,verifyRecording,verifyAudibleRecording,preflightCodec,exportRecordingClip}=require('./native-output.cjs');
const prepareEncoder=process.argv.includes('--prepare-encoder'),dev=process.argv.includes('--dev'),conduitPreview=process.argv.includes('--conduit-preview'),startupTest=process.argv.includes('--startup-test'),test=startupTest||process.argv.includes('--self-test'),port=test?4298:conduitPreview?4182:dev?4181:4180,origin='http://127.0.0.1:'+port;
const root=path.resolve(__dirname,'..'),preload=path.join(__dirname,'preload.cjs'),instance=randomUUID();
let server,main,quitting=false,sessionDir,starting=false,exitCode=0,serverLog='',preparedEncoder=null,encoderPreparationError='',encoderTask=null,encoderPhase='idle',encoderPercent=0,lastRecording=null;
const {createOutputSessionAuthority}=require('./output-session.cjs');
const outputSessions=createOutputSessionAuthority({onComplete:result=>{if(result?.mode==='record')lastRecording=result.path}});
let syntheticLinkFile=null,syntheticGameArt=null; // Only assigned inside the existing isolated self-test.
const rememberedSave=()=>path.join(app.getPath('userData'),'kappalink-authorized-save-v1.json');
const nativeLink=createNativeObservationBridge({origin,
 recallSource:async identity=>{const file=rememberedSave();try{const st=await fsp.lstat(file);if(!st.isFile()||st.isSymbolicLink()||st.size>8192)return null;const x=JSON.parse(await fsp.readFile(file,'utf8'));return x.identity===identity&&typeof x.file==='string'?x.file:null}catch{return null}},
 rememberSource:async(identity,file)=>{const {atomicJson}=await import(pathToFileURL(path.join(root,'standalone','storage.mjs')).href);await atomicJson(rememberedSave(),{identity,file})},
 forgetSource:()=>fsp.rm(rememberedSave(),{force:true}),lineageForSave:digest=>liveManager().lineage(digest),getEditor:()=>main?.webContents,chooseFile:async()=>{if(test&&syntheticLinkFile)return syntheticLinkFile;const selected=await dialog.showOpenDialog(main,{title:'Choose an active Rejuvenation save (read only)',defaultPath:fs.existsSync(path.join(os.homedir(),'Saved Games','Rejuv'))?path.join(os.homedir(),'Saved Games','Rejuv'):undefined,properties:['openFile'],filters:[{name:'Supported game save',extensions:['rxdata','dat','bin']}]});return selected.canceled||selected.filePaths.length!==1?null:selected.filePaths[0]}});
for(const method of ['select','resume','remember','forget','preview','acknowledge','stop'])ipcMain.handle('link:'+method,(event,...args)=>nativeLink[method](event,...args));
const testTrace=[];const trace=message=>{if(!test)return;testTrace.push(message);try{const marker=process.env.KAPPADEX_STUDIO_TEST_MARKER;if(marker)fs.appendFileSync(marker+'.trace',message+'\n')}catch{}};
let testFailure='';
function noteTestFailure(error){if(test&&!testFailure){testFailure=String(error?.message||error).slice(-2500);trace('output failure: '+testFailure)}}
function checkTestFailure(){if(testFailure)throw Error(testFailure)}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
function local(url){try{return new URL(url).origin===origin}catch{return false}}
function output(url){try{const u=new URL(url);return local(url)&&u.pathname==='/overlay'&&/^#local-media=[0-9a-f-]{36}$/i.test(u.hash)}catch{return false}}
function prefs(){return {preload,contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true,backgroundThrottling:false}}
function parentWindow(event){return BrowserWindow.fromWebContents(event.sender)||main}
function requireOutput(event){const frame=event.senderFrame,top=event.sender.mainFrame;if(!frame||!top||!output(frame.url)||frame.routingId!==top.routingId||frame.processId!==top.processId)throw Error('Studio recording is restricted to the dedicated output window.');return event.sender.id}
let healthFailure='No response';
async function health(){return new Promise(resolve=>{
 let finished=false,timer,req;const done=(value,reason)=>{if(finished)return;finished=true;clearTimeout(timer);healthFailure=reason||'';resolve(value)};
 try{req=http.get({hostname:'127.0.0.1',port,path:'/api/health',agent:false,headers:{Accept:'application/json'}},res=>{
  if(res.statusCode!==200){done(null,'HTTP '+res.statusCode);res.destroy();return}
  let size=0,body='';res.setEncoding('utf8');res.on('data',chunk=>{size+=Buffer.byteLength(chunk);if(size>16384){done(null,'Health response too large');req.destroy()}else body+=chunk});
  res.on('error',e=>done(null,e.code||e.message));res.on('aborted',()=>done(null,'Health response aborted'));res.on('end',()=>{try{const value=JSON.parse(body);if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Expected object');done(value)}catch{done(null,'Invalid health JSON')}})
 });timer=setTimeout(()=>{done(null,'Loopback request timed out');req.destroy()},1200);req.on('error',e=>done(null,e.code||e.message))}catch(e){done(null,e.code||e.message)}
})}
async function stopOwnedServer(){const p=server;if(!p)return;if(p.exitCode===null&&p.signalCode===null){const done=new Promise(r=>p.once('exit',r));if(p.connected)p.send('shutdown',()=>{});else p.kill();let timer;try{await Promise.race([done,new Promise(r=>{timer=setTimeout(r,5000)})])}finally{clearTimeout(timer)}if(p.exitCode===null&&p.signalCode===null){p.kill();await Promise.race([done,delay(2000)])}}if(p.exitCode===null&&p.signalCode===null)throw Error('The previous Studio session has not stopped. Close Studio and retry.');if(server===p)server=null}
async function startServer(){
 serverLog='';if(await health())throw Error('Close the existing KappaDex server on port '+port+' first. Studio will not take ownership of another process.');
 const env={...process.env,ELECTRON_RUN_AS_NODE:'1',PORT:String(port),KAPPADEX_INSTANCE:instance};
 if(conduitPreview){env.KAPPADEX_DATA_DIR=path.join(app.getPath('userData'),'adventure-data');env.KAPPADEX_LIBRARY_DIR=path.join(env.KAPPADEX_DATA_DIR,'library-pack');}
 if(test){const marker=process.env.KAPPADEX_STUDIO_TEST_MARKER;const parent=marker?path.dirname(path.resolve(marker)):os.tmpdir();sessionDir=await fsp.mkdtemp(path.join(parent,'kd-studio-test-'));env.KAPPADEX_DATA_DIR=sessionDir;env.KAPPADEX_LIBRARY_DIR=path.join(sessionDir,'test-library');
 const catalog={schema:1,species:[],sprites:[]};
 for(const [id,png] of [['synthetic','iVBORw0KGgoAAAANSUhEUgAAABEAAAARCAYAAAA7bUf6AAAAJUlEQVR4nGM4wRX1X2TBr/+U0AyUGgCiGUZdMuqSUZeMuiTqPwAwvLvKQYyllQAAAABJRU5ErkJggg==']]){
  const rel='library/battle/'+id+'/0/front-normal.png',file=path.join(env.KAPPADEX_LIBRARY_DIR,rel);
  await fsp.mkdir(path.dirname(file),{recursive:true});await fsp.writeFile(file,Buffer.from(png,'base64'));
  catalog.species.push({id,display_name:id.toUpperCase()});
  catalog.sprites.push({kind:'battle-sprite',species:id,form_index:0,pose:'front',palette:'normal',path:rel});
 }
 await fsp.writeFile(path.join(env.KAPPADEX_LIBRARY_DIR,'catalog.json'),JSON.stringify(catalog));
 if(dev)env.KAPPADEX_DEV_STARTUP_TEST='1'}
 const args=dev?['dev.mjs','--no-browser']:['server.mjs'];
 server=spawn(process.execPath,args,{cwd:path.join(root,'standalone'),env,stdio:['ignore','pipe','pipe','ipc'],windowsHide:true});
 const collect=b=>{serverLog=(serverLog+b.toString()).slice(-12000)};server.stdout.on('data',b=>{collect(b);if(test)process.stdout.write(b)});server.stderr.on('data',b=>{collect(b);if(test)process.stderr.write(b)});
 let error;server.on('error',e=>error=e);
 for(const deadline=Date.now()+90000;Date.now()<deadline;){if(error)throw error;if(server.exitCode!==null||server.signalCode!==null)throw Error('Local server exited (code '+String(server.exitCode??server.signalCode)+').');const h=await health();if(h?.application==='KappaDex Live'&&(dev||h.instance===instance))return;if(h)healthFailure='Unexpected application or workspace instance';await delay(500)}
 throw Error('Local server readiness timed out on port '+port+' ('+healthFailure+').');
}
function installSecurity(){
 const ses=session.defaultSession;
 ses.setPermissionCheckHandler((wc,permission,requestingOrigin)=>!!wc&&local(wc.getURL())&&local(requestingOrigin)&&['media','display-capture','fullscreen'].includes(permission));
 ses.setPermissionRequestHandler((wc,permission,cb,details)=>cb(!!wc&&local(wc.getURL())&&local(details.requestingUrl||wc.getURL())&&['media','display-capture','fullscreen'].includes(permission)));
 ses.setDisplayMediaRequestHandler(async(request,callback)=>{
  try{
   const frame=request.frame;if(!frame||!local(frame.url)||!request.userGesture||!request.videoRequested)return callback({});
   // Recording captures precisely the dedicated composition, never a desktop or camera chooser.
   if(output(frame.url)){trace('display capture authorized for program frame');return callback({video:frame})}
   const editor=main?.webContents,editorFrame=editor?.mainFrame;
   if(!editorFrame||frame.routingId!==editorFrame.routingId||frame.processId!==editorFrame.processId||new URL(frame.url).pathname!=='/')return callback({});
   const sources=await desktopCapturer.getSources({types:['window','screen'],thumbnailSize:{width:0,height:0}});
   const choices=sources.slice(0,20);if(!choices.length)return callback({});
   const answer=await dialog.showMessageBox(main,{type:'question',title:'Choose game capture',message:'Select the window or display to share locally.',buttons:[...choices.map(s=>s.name.slice(0,90)),'Cancel'],cancelId:choices.length,defaultId:choices.length,noLink:true});
   const selected=choices[answer.response];if(!selected)return callback({});
   const grant=await chooseDisplayAudio({platform:process.platform,audioRequested:request.audioRequested,source:selected,ask:options=>dialog.showMessageBox(main,options)});
   const current=editor?.mainFrame;
   if(!grant.allowed||!current||current.routingId!==frame.routingId||current.processId!==frame.processId||!local(current.url)||new URL(current.url).pathname!=='/')return callback({});
   callback({video:selected,...(grant.audio?{audio:grant.audio}:{})});

  }catch{callback({})}
 });
}
function protect(wc){
 wc.on('will-navigate',(e,url)=>{if(!local(url))e.preventDefault()});
 wc.on('will-redirect',(e,url)=>{if(!local(url))e.preventDefault()});
 wc.setWindowOpenHandler(({url})=>{if(local(url))return{action:'allow',overrideBrowserWindowOptions:{width:1280,height:800,webPreferences:prefs(),autoHideMenuBar:true}};try{const u=new URL(url);if(u.protocol==='https:')void shell.openExternal(u.href)}catch{}return{action:'deny'}});
 wc.on('did-create-window',(win,{url})=>{if(output(url)){win.webContents.setBackgroundThrottling(false);win.setTitle('KappaDex Studio · Program output');win.setContentSize(1280,720);win.setAspectRatio(16/9);win.on('close',e=>{const lease=outputSessions.snapshot();if(lease?.owner===win.webContents.id&&!quitting&&['running','stopping'].includes(lease.phase)){e.preventDefault();requestGracefulOutputStop(win.webContents,lease)}else if(lease?.owner===win.webContents.id)void outputSessions.cancelOwner(lease.owner).catch(()=>{})})} });
 const outputOwner=wc.id;wc.on('destroyed',()=>{void outputSessions.cancelOwner(outputOwner).catch(()=>{})});
 wc.on('render-process-gone',()=>{void outputSessions.cancelOwner(outputOwner).catch(()=>{})});
}
function validateOptions(o){
 if(!o||!['record','twitch'].includes(o.mode))throw Error('Unknown output mode');
 if(o.mode==='twitch'&&(typeof o.key!=='string'||!/^live_[A-Za-z0-9_]{8,200}$/.test(o.key)))throw Error('Enter a valid Twitch stream key.');
 return o.mode;
}
function requireEditor(event){const frame=event.senderFrame,top=event.sender.mainFrame;if(!frame||!top||frame.routingId!==top.routingId||frame.processId!==top.processId||!local(frame.url)||new URL(frame.url).pathname!=='/'||event.sender!==main?.webContents)throw Error('Studio controls are restricted to the main workspace.')}
// AWEntities is first-party and exports to its fixed Godot user-data path after opt-in.
let conduitReader,conduitConnecting=false;
const conduit=()=>conduitReader??=createConduitReader({grant:path.join(app.getPath('userData'),'kappalink-conduit-consent-v1.json')});
for(const method of ['discovery','resume','disconnect','read'])ipcMain.handle('link:conduit-'+method,event=>{requireEditor(event);return conduit()[method]()});
ipcMain.handle('link:conduit-connect',async event=>{
 requireEditor(event);if(conduitConnecting)return {status:'busy'};conduitConnecting=true;
 try{const result=await dialog.showMessageBox(main,{type:'question',title:'Connect AWEntities: IRREGULAR',message:'Allow KappaDex to read the opt-in local AWEntities gameplay snapshot?',detail:'Party, containment and committed gameplay events stay in the local private Adventure. This does not start a stream or publish graphics. Disconnect anytime.',buttons:['Cancel','Connect'],defaultId:0,cancelId:0,noLink:true});requireEditor(event);return await conduit().connect(result.response===1)}finally{conduitConnecting=false}
});
// Game path comes from an OS dialog, never from untrusted renderer arguments.
let liveSetup=null, selectingLive=false;
const liveManager=()=>liveSetup||(liveSetup=createLiveSetup({profile:app.getPath('userData'),legacyProfile:test||dev||conduitPreview?null:path.join(app.getPath('appData'),'kappadex-studio'),adapter:path.join(root,'adapters','rejuvenation','KappaLink.rb')}));
ipcMain.handle('link:live-install',async(event,version)=>{
 requireEditor(event);
 if(process.platform!=='win32'||test||dev)return {status:'unsupported'};
 if(version!=='14.0.27')return {status:'version'};
 if(selectingLive||starting||outputSessions.busy())return {status:'busy'};
 selectingLive=true;
 try{
  const chosen=await dialog.showOpenDialog(main,{title:'Select the Pokémon Rejuvenation installation folder',buttonLabel:'Connect KappaLink',properties:['openDirectory']});
  if(chosen.canceled||chosen.filePaths.length!==1)return {status:'cancelled'};
  requireEditor(event);
  if(starting||outputSessions.busy())return {status:'busy'};
  return await liveManager().install(chosen.filePaths[0],{version,consent:true,onPhase:phase=>{try{requireEditor(event);event.sender.send('link:live-setup-phase',phase)}catch{}}});
 }catch{return {status:'unavailable'}}finally{selectingLive=false}
});
ipcMain.handle('link:live-resume',event=>{
 requireEditor(event);return process.platform==='win32'&&!test&&!dev?liveManager().resume({onPhase:phase=>{try{requireEditor(event);event.sender.send('link:live-setup-phase',phase)}catch{}}}):{status:'unsupported'};
});
ipcMain.handle('link:live-forget',event=>{
 requireEditor(event);return process.platform==='win32'&&!test&&!dev?liveManager().forget():{status:'unsupported'};
});
ipcMain.handle('link:game-sprite',async(event,key)=>{
 requireEditor(event);
 if(process.platform!=='win32'||dev||(test&&!syntheticGameArt))return {status:'unsupported'};
 const result=await (syntheticGameArt||liveManager()).sprite(key);
 try{requireEditor(event);return result}catch{return {status:'blocked'}}
});
ipcMain.handle('link:live-lineage',async(event,digest)=>{
 requireEditor(event);
 if(process.platform!=='win32'||dev||test)return null;
 const labels=await liveManager().lineage(digest);
 requireEditor(event);
 return labels;
});
ipcMain.handle('link:live-read',event=>{
 requireEditor(event);return liveSetup?.read()??{status:'unconfigured'};
});
function getPreparation(){return {phase:encoderPhase,percent:encoderPercent,ready:!!preparedEncoder,error:encoderPreparationError}}
async function acquireEncoder(win,allow){if(preparedEncoder)return preparedEncoder;if(encoderTask)return encoderTask;encoderPhase='checking';encoderPercent=0;encoderPreparationError='';encoderTask=(async()=>{try{const encoder=await getEncoder(app.getPath('userData'),allow,(bytes,total)=>{encoderPhase='downloading';encoderPercent=Math.round(bytes/total*100);if(win&&!win.isDestroyed())win.setProgressBar(bytes/total)});preparedEncoder=encoder;encoderPhase=encoder?'ready':'idle';return encoder}catch(e){encoderPhase='error';encoderPreparationError=String(e.message||e).slice(0,350);throw e}finally{if(win&&!win.isDestroyed())win.setProgressBar(-1);encoderTask=null}})();return encoderTask}
async function prepareMediaEncoder(win){try{await acquireEncoder(win,async()=>true);trace('Encoder prepared during setup')}catch(e){trace('Encoder preparation failed: '+encoderPreparationError);if(test)throw e}}
ipcMain.handle('studio:readiness',event=>{requireEditor(event);return getPreparation()});
ipcMain.handle('studio:show-last',event=>{requireEditor(event);if(!lastRecording)return false;shell.showItemInFolder(lastRecording);return true});
function requestGracefulOutputStop(wc,lease){
 const fallback=()=>{void outputSessions.finish(lease.owner,lease.id).catch(()=>{})};
 const timer=setTimeout(fallback,2000);timer.unref?.();
 if(wc.isDestroyed()){clearTimeout(timer);fallback();return}
 void wc.executeJavaScript('window.kdStopStudioOutput?.(); true').catch(()=>{clearTimeout(timer);fallback()});
}

const frameBusy=new Set();
async function captureFrame(wc,width,height){const id=wc.id;if(frameBusy.has(id))throw Error('Frame already pending');frameBusy.add(id);try{if(wc.isDestroyed())throw Error('Program window closed');const image=await wc.capturePage(undefined,{stayHidden:true,stayAwake:true});if(image.isEmpty())throw Error('Program frame unavailable');const size=image.getSize();return (size.width>width*1.5||size.height>height*1.5?image.resize({width,height,quality:'good'}):image).toJPEG(90)}finally{frameBusy.delete(id)}}
ipcMain.handle('studio:start',async(event,options)=>{
 const owner=requireOutput(event),mode=validateOptions(options);trace('output session requested: '+mode);if(starting)throw Error('Another native output operation is in progress.');const lease=outputSessions.reserve(owner,mode);
 try{
  if(mode==='twitch'&&(dev||test))throw Error('Direct broadcasting is disabled in isolated development mode.');
  const win=parentWindow(event),encoder=await acquireEncoder(win,async pin=>{if(test)return true;const r=await dialog.showMessageBox(win,{type:'question',title:'Install local media encoder',message:'Download FFmpeg for standalone recording and streaming?',detail:'One-time '+Math.round(pin.bytes/1000000)+' MB upstream download. SHA-256 verified before installation. No stream starts.',buttons:['Cancel','Download encoder'],defaultId:0,cancelId:0,noLink:true});return r.response===1});
  if(!encoder)return{canceled:true};if(quitting||event.sender.isDestroyed()||!outputSessions.mayStart(lease))return{canceled:true};let file,target,format=options.format==='mp4'?'mp4':'mkv';
  if(mode==='record'){
   const choice=test?{canceled:false,filePath:path.join(sessionDir,'program-recording.'+format)}:await dialog.showSaveDialog(win,{title:'Save KappaDex recording',defaultPath:path.join(app.getPath('videos'),'KappaDex-'+new Date().toISOString().replace(/[:.]/g,'-')+'.'+format),filters:[{name:format==='mp4'?'MP4 video':'Matroska video',extensions:[format]}]});if(choice.canceled||!choice.filePath)return{canceled:true};file=choice.filePath;if(!file.toLowerCase().endsWith('.'+format))file+='.'+format;try{await fsp.lstat(file);throw Error('File exists; choose a new recording filename.')}catch(e){if(e.code!=='ENOENT')throw e}
  }else{
   const choice=await dialog.showMessageBox(win,{type:'warning',title:'Start Twitch broadcast',message:options.test?'Start a Twitch bandwidth test?':'Start a live public Twitch broadcast?',detail:'Selected KappaDex program video and mixed audio will be sent to Twitch. The key is not saved; local process inspection can reveal encoder arguments.',buttons:['Cancel','Start'],defaultId:0,cancelId:0,noLink:true});if(choice.response!==1)return{canceled:true};
   target='rtmps://ingest.global-contribute.live-video.net/app/'+options.key+(options.test?'?bandwidthtest=true':'');
  }
  const chosen=await preflightCodec(encoder,options.codec||'libx264',options.preset);if(quitting||event.sender.isDestroyed()||!outputSessions.mayStart(lease))return{canceled:true};
  const worker=await createProgramEncoderWorker({encoder,owner,mode,preset:options.preset,codec:chosen.codec,format,file,target,capture:(w,h)=>captureFrame(event.sender,w,h),onFailure:()=>{void outputSessions.reportWorkerFailure(lease).catch(()=>{})}});
  if(quitting||event.sender.isDestroyed())await outputSessions.cancelOwner(owner);
  if(!await outputSessions.attach(lease,worker))return{canceled:true};
  if(worker.status().failed)void outputSessions.reportWorkerFailure(lease).catch(()=>{});
  return{mode,sessionId:lease.id,preset:worker.preset,codec:chosen.codec,fallback:chosen.fallback,clockEpochMs:worker.clockEpochMs};
 }catch(e){noteTestFailure(e);throw e}finally{outputSessions.releaseReservation(lease);try{const win=parentWindow(event);if(win&&!win.isDestroyed())win.setProgressBar(-1)}catch{}}
});
ipcMain.handle('studio:recover',async event=>{requireOutput(event);if(outputSessions.busy()||starting)throw Error('Stop output before recovering a recording.');starting=true;try{const win=parentWindow(event);const selected=await dialog.showOpenDialog(win,{title:'Select interrupted KappaDex recording',properties:['openFile'],filters:[{name:'Partial Matroska recording',extensions:['mkv']}]});if(selected.canceled)return{canceled:true};const source=selected.filePaths[0];if(!/\.partial\.mkv$/i.test(source))throw Error('Choose a .partial.mkv file.');const choice=await dialog.showSaveDialog(win,{title:'Save recovered recording (original preserved)',defaultPath:source.replace(/\.partial\.mkv$/i,'.recovered.mkv'),filters:[{name:'Matroska video',extensions:['mkv']},{name:'MP4 video',extensions:['mp4']}]});if(choice.canceled)return{canceled:true};const encoder=await getEncoder(app.getPath('userData'),async()=>false);if(!encoder)throw Error('Install the encoder by starting a recording first.');return await recoverRecording(encoder,source,choice.filePath)}finally{starting=false}});
ipcMain.handle('studio:clip',async(event,range)=>{requireEditor(event);if(outputSessions.busy()||starting)throw Error('Stop output before exporting a local clip.');if(!range||Object.keys(range).sort().join(',')!=='lengthMs,startMs'||!Number.isSafeInteger(range.startMs)||range.startMs<0||range.startMs>86400000||!Number.isSafeInteger(range.lengthMs)||range.lengthMs<500||range.lengthMs>120000)throw Error('Invalid clip interval.');starting=true;try{const win=parentWindow(event),selected=await dialog.showOpenDialog(win,{title:'Choose local recording (original preserved)',properties:['openFile'],filters:[{name:'Recording',extensions:['mkv','mp4','webm']}]});if(selected.canceled||selected.filePaths.length!==1)return{canceled:true};const source=selected.filePaths[0],choice=await dialog.showSaveDialog(win,{title:'Save a new MP4 clip',defaultPath:source.replace(/\.[^.]+$/,'.clip.mp4'),filters:[{name:'MP4 video',extensions:['mp4']}]});if(choice.canceled||!choice.filePath||quitting||event.sender.isDestroyed())return{canceled:true};const encoder=await getEncoder(app.getPath('userData'),async()=>false);if(!encoder)throw Error('Local encoder not installed. Prepare it before exporting clips.');return await exportRecordingClip(encoder,source,choice.filePath,range.startMs,range.lengthMs)}finally{starting=false}});
ipcMain.handle('studio:audio',(event,bytes,offset,sessionId)=>{const owner=requireOutput(event),s=outputSessions.workerFor(owner,sessionId);if(!s)return false;if(!(bytes instanceof ArrayBuffer)||bytes.byteLength>65536||!Number.isSafeInteger(offset)||offset<0)return false;return s.addAudio(bytes,offset)});
ipcMain.handle('studio:audio-clear',(event,sessionId)=>{const owner=requireOutput(event),s=outputSessions.workerFor(owner,sessionId);return s?s.clearAudio():false});
ipcMain.handle('studio:finish',async(event,sessionId)=>{const owner=requireOutput(event);try{return await outputSessions.finish(owner,sessionId)}catch(e){noteTestFailure(e);throw e}});
ipcMain.handle('studio:status',(event,sessionId)=>{const owner=requireOutput(event),status=outputSessions.status(owner,sessionId);if(status?.failed)noteTestFailure(status.error||'Native output failed');return status});
app.setName(conduitPreview?'KappaDex Studio CONDUIT Preview':'KappaDex Studio');if(conduitPreview)app.setPath('userData',path.join(app.getPath('appData'),'KappaDex Studio CONDUIT Preview'));if(dev&&!conduitPreview)app.setPath('userData',path.join(app.getPath('appData'),'KappaDex Studio Dev'));if(test)app.setPath('userData',path.join(os.tmpdir(),'kd-studio-electron-test-'+process.pid));
if(!app.requestSingleInstanceLock()){app.quit()}else{
 app.on('second-instance',()=>{if(main&&!main.isDestroyed()){main.show();main.focus()}});
 app.on('web-contents-created',(_e,wc)=>protect(wc));
 app.whenReady().then(async()=>{
  trace('Electron ready');installSecurity();Menu.setApplicationMenu(null);
  main=new BrowserWindow({title:'KappaDex Studio',width:1440,height:960,minWidth:760,minHeight:540,autoHideMenuBar:true,webPreferences:prefs()});
  if(!test||startupTest){const html='<!doctype html><html><head><meta charset="utf-8"><meta name="color-scheme" content="dark"><title>KappaDex Studio</title></head><body style="margin:0;background:#162c24;color:#e5efdf;font:16px system-ui;display:grid;place-items:center;height:100vh"><main style="text-align:center"><div style="font-size:12px;letter-spacing:3px;color:#9cc6a8">GREENKAPPA LABS</div><h1 style="font-size:36px;margin:12px">KappaDex Studio</h1><p id="startup-status">Opening your adventure and preparing local devices…</p><progress aria-label="Starting KappaDex"></progress><p style="color:#9cc6a8">Your existing saves stay on this computer.</p></main></body></html>';await main.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent(html));}
  for(;;){try{await startServer();break}catch(e){if(test||quitting)throw e;try{await stopOwnedServer()}catch{}const logPath=path.join(app.getPath('userData'),'startup-error.log');const details=serverLog.trim().replace(/https?:\/\/[^\s/@]+:[^\s/@]+@/gi,'https://[redacted]@');try{await fsp.mkdir(path.dirname(logPath),{recursive:true});await fsp.writeFile(logPath,new Date().toISOString()+'\n'+e.message+'\n'+details+'\n',{mode:0o600})}catch{}const reason=/locked|already running|existing KappaDex server|EADDRINUSE|occupied/i.test(e.message+' '+details)?'Another KappaDex session or local service is using the workspace. Close the other session and select Retry. Your adventure files have not been changed.':/Saved project cannot be loaded/i.test(details)?'Your saved adventure needs attention. Studio has preserved it unchanged. Open diagnostics to inspect the saved-file error.':'Studio could not open its local workspace. Retry or open diagnostics for the underlying error.';const answer=await dialog.showMessageBox(main,{type:'warning',title:'KappaDex Studio',message:'Could not open your adventure',detail:reason+'\n\n'+(details||e.message).slice(-1200),buttons:['Retry','Open diagnostics','Close'],defaultId:0,cancelId:2,noLink:true});if(answer.response===1){shell.showItemInFolder(logPath);continue}if(answer.response!==0){app.quit();return}}}
  trace('local server ready');if(test&&prepareEncoder&&!startupTest){trace('preparing verified encoder');await prepareMediaEncoder(main);}
  if(quitting||main.isDestroyed())return;
  await main.loadURL(origin+'/');if(!test){if(prepareEncoder)void prepareMediaEncoder(main);else void acquireEncoder(main,async()=>false).catch(()=>{})}main.on('close',e=>{const lease=outputSessions.snapshot();if(lease&&!quitting){e.preventDefault();const win=BrowserWindow.getAllWindows().find(w=>w.webContents.id===lease.owner);if(win&&['running','stopping'].includes(lease.phase)){win.show();win.focus();requestGracefulOutputStop(win.webContents,lease)}else void outputSessions.cancelOwner(lease.owner).catch(()=>{})}});main.on('closed',()=>{main=null;app.quit()});
  if(startupTest){const result=await main.webContents.executeJavaScript("({ready:!!document.querySelector('#quick-species'),studio:!!window.kdStudio,recordControl:!!document.querySelector('#studio-record-main'),deviceControl:!!document.querySelector('#studio-connect-main')})");if(!result.ready||!result.studio||!result.recordControl||!result.deviceControl)throw Error('Checkout UI did not load');if(process.env.KAPPADEX_STUDIO_TEST_MARKER)await fsp.writeFile(process.env.KAPPADEX_STUDIO_TEST_MARKER,JSON.stringify({...result,dev}));app.quit();return}
  if(test){
   trace('editor loaded');const result=await main.webContents.executeJavaScript("({title:document.title,ready:!!document.querySelector('#quick-species'),studio:!!window.kdStudio})");
   if(!result.ready||!result.studio)throw Error('Studio shell smoke check failed');
   // Exercise the actual control-room flow with a synthetic USB capture card. No real devices are opened.
   const mainEval=code=>main.webContents.executeJavaScript(code,true);
   async function waitMain(code,label,attempts=150){for(let i=0;i<attempts;i++){checkTestFailure();try{if(await mainEval(code))return}catch{}checkTestFailure();await delay(100)}checkTestFailure();throw Error(label+' · '+await mainEval("document.querySelector('#game-status')?.textContent+' / '+document.querySelector('#local-output-status')?.textContent"))}
   await waitMain("document.querySelector('#connection')?.textContent==='Local server connected' && document.body.dataset.draft==='clean' && !!document.querySelector('#studio-connect-main')",'Main workspace not ready');
   await mainEval(`(()=>{const c=document.createElement('canvas');c.width=640;c.height=360;const x=c.getContext('2d');let i=0;const draw=()=>{x.fillStyle='#606060';x.fillRect(0,0,640,360);x.fillStyle='#707070';x.fillRect(20+(i++%120)*4,168,24,24)};draw();window.kdSyntheticTimer=setInterval(draw,66);window.kdSyntheticTrack=c.captureStream(15).getVideoTracks()[0];const audio=new AudioContext({sampleRate:48000}),dest=audio.createMediaStreamDestination(),osc=audio.createOscillator(),gain=audio.createGain();osc.frequency.value=440;gain.gain.value=.04;osc.connect(gain);gain.connect(dest);osc.start();void audio.resume();window.kdSyntheticAudio=audio;window.kdSyntheticTone=osc;Object.defineProperty(navigator.mediaDevices,'enumerateDevices',{configurable:true,value:async()=>[{kind:'videoinput',label:'Synthetic USB HDMI Capture',deviceId:'kd-card',groupId:'kd-group'},{kind:'audioinput',label:'Synthetic HDMI Audio',deviceId:'kd-audio',groupId:'kd-group'}]});Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async c=>{if(c.video){if(c.video.deviceId?.exact!=='kd-card')throw Error('Wrong video device');return new MediaStream([window.kdSyntheticTrack])}if(c.audio){if(c.audio.deviceId?.exact!=='kd-audio')throw Error('Wrong audio device');return dest.stream}throw Error('No requested input')}});document.querySelector('#studio-connect-main').click();return true})()`);
   await waitMain("!!document.querySelector('#stage .local-game-video') && document.querySelector('#dash-game-status')?.textContent==='Video + audio'",'Synthetic HDMI and paired audio did not connect');
   trace('Main Connect & Play paired synthetic HDMI audio and video');
   const childReady=new Promise(resolve=>main.webContents.once('did-create-window',resolve));
   await mainEval("document.querySelector('#studio-record-main').click();true");
   const out=await Promise.race([childReady,delay(10000).then(()=>null)]);if(!out)throw Error('Program window did not open');trace('Main Record opened program window');
   const evaluate=code=>out.webContents.executeJavaScript(code,true);
   async function waitFor(code,description,attempts=100){for(let i=0;i<attempts;i++){checkTestFailure();try{if(await evaluate(code))return}catch{}checkTestFailure();await delay(100)}checkTestFailure();let detail='';try{detail=await evaluate("JSON.stringify({url:location.href,opener:!!window.opener,ready:document.readyState,status:document.querySelector('#studio-output-status')?.textContent})")}catch{}throw Error(description+' · '+detail)}
   await waitFor("!!document.querySelector('video[data-output-media=game]') && !!document.querySelector('audio')?.srcObject?.getAudioTracks().length",'Program did not receive synthetic HDMI media');trace('Program received paired video and audio');
   await waitFor("document.querySelector('#studio-input-game-status')?.textContent==='Signal' && document.querySelector('#studio-input-mic-status')?.textContent==='Not connected'",'Separate Program audio preflight did not reflect the HDMI tone and absent mic');
   result.audioInputsVerified=true;trace('Program input preflight distinguished HDMI tone from absent microphone');

   await waitFor("document.body.classList.contains('studio-recording')",'Program recording did not start');trace('recording started');
   await waitFor("(()=>{const x=window.kdStudioOutputInfo()?.metrics;return x?.frames>=15&&x.audioReceived>0&&x.audioPeak>.001})()",'Native encoder did not receive frames and audible PCM',450);await waitMain("!document.querySelector('#kd-main-marker-add').disabled",'Private marker control unavailable');await mainEval("document.querySelector('#kd-main-marker-label').value='Synthetic highlight';document.querySelector('#kd-main-marker-add').click();true");await delay(1800);await waitMain("!document.querySelector('#studio-stop-main').hidden",'Main stop control unavailable');await mainEval("document.querySelector('#studio-stop-main').click();true");
   await waitFor("!document.body.classList.contains('studio-recording') && document.querySelector('#studio-output-status').textContent.startsWith('Saved ')",'Recording did not finalize successfully');trace('recording finalized');
   const bytes=await fsp.readFile(path.join(sessionDir,'program-recording.mkv'));
   if(bytes.length<1000||bytes.subarray(0,4).toString('hex')!=='1a45dfa3')throw Error('Invalid Matroska recording: '+bytes.length+' bytes');
   await waitMain("!document.querySelector('#studio-show-last').hidden && document.querySelector('#local-output-status').textContent.startsWith('Saved ')",'Main recording completion status missing');result.mainWorkflowVerified=true;result.recordingBytes=bytes.length;result.programOutput=true;result.recordingVerified=true;const signalEncoder=await getEncoder(app.getPath('userData'),async()=>false);result.recordingPeakDb=await verifyAudibleRecording(signalEncoder,path.join(sessionDir,'program-recording.mkv'));result.encoderPreparedAtStartup=!!preparedEncoder&&prepareEncoder&&!encoderPreparationError;await waitFor("window.kdRecordingMarkerInfo?.().exportable && window.kdRecordingMarkerInfo().count===1",'Recording sidecar missing');result.recordingMarkersVerified=true;const clip=await exportRecordingClip(signalEncoder,path.join(sessionDir,'program-recording.mkv'),path.join(sessionDir,'creator-clip.mp4'),0,1000);result.creatorClipVerified=clip.bytes>1000&&(await fsp.readFile(path.join(sessionDir,'program-recording.mkv'))).equals(bytes);if(!result.creatorClipVerified)throw Error('Creator clip verification failed');
   await evaluate("document.querySelector('#studio-format').value='mp4';document.querySelector('#studio-record').click();true");
   await waitFor("window.kdStudioOutputInfo()?.metrics?.frames>=15",'MP4 recording did not start',300);await delay(1500);await evaluate("window.kdStopStudioOutput();true");
   await waitFor("!document.body.classList.contains('studio-recording') && document.querySelector('#studio-output-status').textContent.startsWith('Saved ')",'MP4 finalization failed',600);
   const mp4=path.join(sessionDir,'program-recording.mp4'),encoder=await getEncoder(app.getPath('userData'),async()=>false);result.mp4Bytes=await verifyRecording(encoder,mp4);result.mp4Verified=true;result.mp4PeakDb=await verifyAudibleRecording(encoder,mp4);trace('MP4 recording finalized, decoded and audible');
   const original=path.join(sessionDir,'program-recording.mkv'),partial=path.join(sessionDir,'recovery.partial.mkv'),recovered=path.join(sessionDir,'recovered.mp4');await fsp.copyFile(original,partial);const st=await fsp.stat(partial);await fsp.truncate(partial,Math.floor(st.size*.9));const repair=await recoverRecording(encoder,partial,recovered);result.recoveredBytes=repair.bytes;result.recoveryVerified=(await fsp.stat(partial)).size===Math.floor(st.size*.9);if(!result.recoveryVerified)throw Error('Recovery modified source');trace('Truncated recording recovered without modifying source');
   // Validate the same FLV streaming encoder without contacting a public service.
   const flv=path.join(sessionDir,'local-stream-test.flv');const local=await createNativeOutput({encoder,owner:out.webContents.id,mode:'twitch',preset:'720p30',target:flv,capture:(w,h)=>captureFrame(out.webContents,w,h)});const pcs=Buffer.alloc(4800*4);let phase=0;
   for(let i=0;i<150&&local.frames<24&&!local.failed;i++){for(let j=0;j<4800;j++,phase++){const v=Math.round(3500*Math.sin(2*Math.PI*440*phase/48000));pcs.writeInt16LE(v,j*4);pcs.writeInt16LE(v,j*4+2)}local.addAudio(pcs);await delay(100)}
   await local.stop();result.localStreamBytes=await verifyRecording(encoder,flv);result.localStreamPeakDb=await verifyAudibleRecording(encoder,flv);result.localStreamVerified=true;trace('Local FLV streaming transport verified');
   // Real installed preload, IPC, worker and editor transaction; the trusted
   // dialog's result is replaced ONLY in isolated --self-test with a generated
   // Ruby Marshal fixture. No actual game, real device, or public service.
   syntheticLinkFile=path.join(sessionDir,'synthetic-link.rxdata');
   const linkFixture=Buffer.from('BAh7CkkiDFRyYWluZXIGOgZFVG86DFRyYWluZXIKOghAaWRpA0DiAToOQHNlY3JldElEaQMGEg86C0BwYXJ0eVsIbzoMUG9rZW1vbhI6EEBwZXJzb25hbElEaQ86D0B0cmFpbmVySURpA0DiAToNQHNwZWNpZXM6DlNZTlRIRVRJQzoKQGZvcm1pADoKQG5hbWVJIg5TWU5USEVUSUMGOwBGOgtAbGV2ZWxpCjoPQHNoaW55ZmxhZ0Y6DkBlZ2dzdGVwc2kAOghAaHBpEToNQHRvdGFsaHBpFDoLQG1vdmVzWwA6CEBpdlsLaQZpB2kIaQlpCmkLOghAZXZbC2kAaQBpAGkAaQBpADBvOwoSOwtpEDsMaQNA4gE7DToPSElEREVOX0VHRzsPaQA7EEkiD0hJRERFTl9FR0cGOwBGOxFpBjsSRjsTaWk7FGkROxVpFDsWWwA7F1sLaQZpB2kIaQlpCmkLOxhbC2kAaQBpAGkAaQBpADoMQGJhZGdlc1sHVEY6DUBwb2tlZGV4bzoMUG9rZWRleAY6DUBkZXhMaXN0ewBJIhNQb2tlbW9uU3RvcmFnZQY7AFRvOhNQb2tlbW9uU3RvcmFnZQY6C0Bib3hlc1sGbzoPUG9rZW1vbkJveAc7EEkiElN5bnRoZXRpYyBCb3gGOwBUOg1AcG9rZW1vblsHbzsKEjsLaRE7DGkDQOIBOw06EVNZTlRIRVRJQ19QQzsPaQA7EEkiEVNZTlRIRVRJQ19QQwY7AEY7EWkKOxJGOxNpADsUaRE7FWkUOxZbADsXWwtpBmkHaQhpCWkKaQs7GFsLaQBpAGkAaQBpAGkAMEkiC3N5c3RlbQY7AFRvOhJQb2tlbW9uU3lzdGVtBzoSQGdhbWVfdmVyc2lvbkkiDDE0LjAuMjAGOwBUOhBAc2F2ZV9jb3VudGkGSSILbWFwX2lkBjsAVGkGSSISUG9rZW1vbkdsb2JhbAY7AFRvOhJQb2tlbW9uR2xvYmFsAA==','base64');
   // Replace the display strings in the Marshal fixture, not species symbols.
   const nicknames=[['SYNTHETIC','PARTY_NIC'],['SYNTHETIC_PC','PC_NICK_NAME']];
   for(const [species,nickname] of nicknames){
    const token=Buffer.concat([Buffer.from([0x49,0x22,species.length+5]),Buffer.from(species)]);
    const where=linkFixture.indexOf(token);
    if(where<0||nickname.length!==species.length)throw Error('Invalid synthetic nickname fixture');
    linkFixture.write(nickname,where+3,'ascii');
   }
   await fsp.writeFile(syntheticLinkFile,linkFixture,{flag:'wx'});
   try{
    const before=await mainEval("fetch('/api/state').then(r=>r.json()).then(d=>JSON.stringify({revision:d.revision,state:d.state}))");
    await waitMain("!!document.querySelector('#kd-link-native-watch')&&!document.querySelector('#kd-link-native-watch').disabled&&document.querySelector('#kd-save-readiness')?.textContent==='Draft saved locally'",'Native Link controls or private draft not ready');
    await mainEval("window.kdOnboardingConfirmations=0;window.kdOriginalConfirm=window.confirm;window.confirm=()=>{window.kdOnboardingConfirmations++;return false};document.querySelector('#kd-link-native-watch').click();true");
    await waitMain("document.querySelector('#kd-link-auto')?.checked&&localStorage.getItem('kd-link-save-resume-v1')==='yes'",'Native selection did not automatically import, remember and enable sync');
    if(await mainEval('window.confirm=window.kdOriginalConfirm;window.kdOnboardingConfirmations')!==0)throw Error('Native save connection requested redundant confirmation');
    trace('Synthetic native save selected, imported, remembered and enabled without confirmation');
    const saved=await mainEval("(()=>{const d=JSON.parse(localStorage.getItem('kappadex-draft-v1'));return {history:d?.draft?.linkEvidence?.history?.length,party:d?.draft?.party?.filter(p=>p.instanceId).length,pc:d?.draft?.pc?.length,dirty:d?.dirty,pending:d?.pendingCatchIds?.length}})()");
    if(saved.history!==1||saved.party!==2||saved.pc!==1||saved.dirty!==true||saved.pending!==0)throw Error('Native Link private draft did not match fixture');
    await waitMain("document.querySelector('#kd-link-status')?.textContent.includes('accepted save unchanged')&&document.querySelector('#kd-link-apply').disabled",'Native Link repeated read not suppressed',150);
    if(await mainEval("fetch('/api/state').then(r=>r.json()).then(d=>JSON.stringify({revision:d.revision,state:d.state}))")!==before)throw Error('Native Link changed published state');
    if(!(await fsp.readFile(syntheticLinkFile)).equals(linkFixture))throw Error('Native Link modified save source');
    const getLinkedRoster="(()=>{const d=JSON.parse(localStorage.getItem('kappadex-draft-v1')).draft;return {ids:[...d.party,...d.pc].map(x=>x.instanceId).filter(Boolean).sort(),level:d.party[0].level,total:d.linkEvidence.history.length}})()";
    const firstRoster=await mainEval(getLinkedRoster);
    if(firstRoster.ids.length!==3||firstRoster.level!=='5'||!await mainEval("document.querySelector('#kd-link-auto')?.checked"))throw Error('Synthetic watched import did not arm expected roster');
    // Advance only the synthetic save. Its filename stays identical, as with an atomic game save.
    const nextFixture=Buffer.from(linkFixture);
    const advanceFixtureInteger=(field,from,to)=>{const key=Buffer.from(field),start=nextFixture.indexOf(key);if(start<0||nextFixture[start+key.length]!==0x69||nextFixture[start+key.length+1]!==from+5)throw Error('Synthetic save fixture format changed');nextFixture[start+key.length+1]=to+5};
    advanceFixtureInteger('@level',5,6);advanceFixtureInteger('@save_count',1,2);
    const replacement=syntheticLinkFile+'.replacement';await fsp.writeFile(replacement,nextFixture,{flag:'wx'});
    await fsp.rename(replacement,syntheticLinkFile);
    await waitMain("document.querySelector('#kd-link-status')?.textContent.includes('saved locally at save 2')||JSON.parse(localStorage.getItem('kappadex-draft-v1'))?.draft?.party?.[0]?.level==='6'",'Installed Windows watcher did not apply next synthetic save',220);
    const advancedRoster=await mainEval(getLinkedRoster);
    if(advancedRoster.level!=='6'||advancedRoster.total!==2||JSON.stringify(advancedRoster.ids)!==JSON.stringify(firstRoster.ids))throw Error('Native watched update changed identities or did not save expected history');
    await waitMain("document.querySelector('#kd-link-status')?.textContent.includes('accepted save unchanged')",'Native watcher did not acknowledge second save');
    if(await mainEval("fetch('/api/state').then(r=>r.json()).then(d=>JSON.stringify({revision:d.revision,state:d.state}))")!==before)throw Error('Native watched update changed published state');
    if(!(await fsp.readFile(syntheticLinkFile)).equals(nextFixture))throw Error('Native watcher modified replacement save');
    // Assert the installer contains the vetted Ruby asset and its real setup
    // helper can install/reconnect in a synthetic root. Never open a real game.
    const probeRoot=path.join(sessionDir,'synthetic-rejuvenation'),probeProfile=path.join(sessionDir,'synthetic-live-profile');
    await fsp.mkdir(path.join(probeRoot,'patch'),{recursive:true});await fsp.mkdir(path.join(probeRoot,'Data'));await fsp.mkdir(probeProfile);
    await fsp.writeFile(path.join(probeRoot,'Rejuvenation.exe'),'MZ synthetic');
    await fsp.writeFile(path.join(probeRoot,'Game.ini'),'[Game]\r\nTitle=Rejuvenation\r\n');
    await fsp.writeFile(path.join(probeRoot,'Modding.txt'),'Install new scripts in patch/Mods.');
    const probe=createLiveSetup({profile:probeProfile,adapter:path.join(root,'adapters','rejuvenation','KappaLink.rb')});
    if((await probe.install(probeRoot,{version:'14.0.27',consent:true})).status!=='installed')throw Error('Packaged KappaLink setup assets missing or invalid');
    const now=Date.now(),marker=Buffer.from('KDL1 rejuv14 roster,map,badges '+now+'-1 1 '+now+' '+nextFixture.length+'\n');
    const snap=Buffer.concat([marker,nextFixture]);await fsp.writeFile(path.join(probeRoot,'KappaLink','live.kdl'),snap);
    const battlers=path.join(probeRoot,'Graphics','Battlers','synthetic_pc');
    await fsp.mkdir(battlers,{recursive:true});
    const sheet=nativeImage.createFromBitmap(Buffer.alloc(384*384*4,220),{width:384,height:384});
    await fsp.writeFile(path.join(battlers,'0.png'),sheet.toPNG());
    syntheticGameArt=probe;
    const connected=createLiveSetup({profile:probeProfile,adapter:path.join(root,'adapters','rejuvenation','KappaLink.rb')});
    if((await connected.resume()).status!=='ready')throw Error('Packaged KappaLink setup did not remember the test root');
    const got=await connected.read();if(got.status!=='frame'||!Buffer.from(got.bytes).equals(snap))throw Error('Packaged KappaLink reader did not reconnect');
    result.nativeLiveSetupVerified=true;trace('Bundled adapter setup and scoped reconnect verified in synthetic game folder');
    result.nativeWatchVerified=true;trace('Native watched next save, stable roster identities and unchanged publication verified');
    await mainEval("document.querySelector('#kd-link-stop').click();true");
    await main.loadURL(origin+'/');
    await waitMain("document.querySelector('#connection')?.textContent==='Local server connected'&&document.body.dataset.draft==='dirty'&&document.querySelector('#quick-party')?.textContent.includes('PARTY_NIC')",'Native Link draft did not recover after reload');
    // Verify decoded, visible renderer images after ordinary import and reload.
    // Use the shipped view controls and wait for the requested cell to mount;
    // an off-screen, lazy-loaded image cannot be qualified by an existence check.
    main.show();main.focus();
    const checkArt=async(selector,width)=>{
     await waitMain(`!!document.querySelector(${JSON.stringify(selector)})`,'Missing sprite tile '+width);
     try{
      await waitMain(`(()=>{const i=document.querySelector(${JSON.stringify(selector)});if(!i)return false;const r=i.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight||r.left<0||r.right>innerWidth)i.scrollIntoView({block:'center',inline:'nearest'});return i.complete&&i.naturalWidth===${width}&&i.naturalHeight===${width}&&i.dataset.artReady==='true'&&i.checkVisibility({opacityProperty:true,visibilityProperty:true})&&i.getBoundingClientRect().width>0})()`,'Missing automatic local sprite '+width);
     }catch(e){
      const detail=await mainEval(`(()=>{const i=document.querySelector(${JSON.stringify(selector)}),b=document.querySelector('#kd-trainer-box');return {workspace:document.body.dataset.workspace,visualHidden:b?.hidden,box:document.querySelector('#kd-pc-box')?.value,alt:i?.alt,mime:i?.src?.slice(0,26),natural:i?.naturalWidth,width:i?.getBoundingClientRect().width,ready:i?.dataset.artReady,visible:i?.checkVisibility({opacityProperty:true,visibilityProperty:true})}})()`);
      trace('Synthetic sprite diagnostic '+JSON.stringify(detail));throw e;
     }
     await mainEval(`document.querySelector(${JSON.stringify(selector)}).decode().then(()=>true)`);
    };
    await mainEval("document.querySelector('#workspace-nav [data-workspace=live]').click();true");
    await checkArt('#quick-party .quick-art img',17);
    if(!await mainEval("document.querySelector('#quick-party')?.textContent.includes('PARTY_NIC')"))throw Error('Nicknamed party fixture did not reach the workspace');

    await mainEval("document.querySelector('#workspace-nav [data-workspace=archive]').click();true");
    await waitMain("document.body.dataset.workspace==='archive'&&document.querySelector('#kd-trainer-view')?.getBoundingClientRect().width>0",'Adventure PC controls unavailable');
    await mainEval("(()=>{const box=document.querySelector('#kd-pc-box'),view=document.querySelector('#kd-trainer-view');if(box.value!=='0'){box.value='0';box.dispatchEvent(new Event('change',{bubbles:true}));}if(document.querySelector('#kd-trainer-box').hidden&&!view.disabled)view.click();return true})()");
    await waitMain("!document.querySelector('#kd-trainer-box')?.hidden&&document.querySelector('#kd-trainer-cells [data-trainer-position=\"0\"]')?.getAttribute('aria-label')?.includes('PC_NICK_NAME')",'Synthetic visual PC cell unavailable');
    await checkArt('#kd-trainer-cells [data-trainer-position="0"] .kd-pc-art img',192);
    result.automaticSpritesVerified=true;trace('Visible party image and PC game-folder front crop decoded, both with nicknames');
    if(await mainEval("JSON.parse(localStorage.getItem('kappadex-draft-v1'))?.draft?.linkEvidence?.history?.length")!==2)throw Error('Native Link history was not retained');
    result.frontendBuild=await mainEval("import('/diagnostics.mjs').then(m=>m.FRONTEND_BUILD)");const packagedBuild=(await import(pathToFileURL(path.join(root,'standalone','public','diagnostics.mjs')).href)).FRONTEND_BUILD;if(!packagedBuild||result.frontendBuild!==packagedBuild)throw Error('Served frontend does not match packaged frontend');result.nativeLinkVerified=true;trace('Native Link private import, acknowledgement, unchanged read, publication isolation and reload verified');
   }finally{nativeLink.dispose();syntheticLinkFile=null}
   result.trace=testTrace;
   console.log('PASS native H.264/AAC Matroska program recording '+bytes.length+' bytes');
   if(!out.isDestroyed())out.close();trace('Program window cleanup complete');
   if(process.env.KAPPADEX_STUDIO_TEST_MARKER)await fsp.writeFile(process.env.KAPPADEX_STUDIO_TEST_MARKER,JSON.stringify(result));app.quit()
  }
 }).catch(async e=>{console.error('Studio startup failed: '+e.message);if(test&&process.env.KAPPADEX_STUDIO_TEST_MARKER){try{await fsp.writeFile(process.env.KAPPADEX_STUDIO_TEST_MARKER,JSON.stringify({error:e.message,stack:e.stack,trace:testTrace,sessionDir:sessionDir||null},null,2))}catch{}}if(!test){const logPath=path.join(app.getPath('userData'),'startup-error.log');const details=serverLog.trim().replace(/https?:\/\/[^\s/@]+:[^\s/@]+@/gi,'https://[redacted]@');let saved=false;try{await fsp.mkdir(path.dirname(logPath),{recursive:true});await fsp.writeFile(logPath,new Date().toISOString()+'\n'+e.message+'\n'+details+'\n',{mode:0o600});saved=true}catch{}dialog.showErrorBox('KappaDex Studio',e.message+(details?'\n\n'+details.slice(-1700):'')+(saved?'\n\nDiagnostic file: '+logPath:''))}exitCode=1;app.quit()});
 app.on('window-all-closed',()=>app.quit());
 app.on('before-quit',e=>{if(quitting)return;e.preventDefault();quitting=true;void(async()=>{try{const lease=outputSessions.snapshot();if(lease)await outputSessions.cancelOwner(lease.owner);for(const deadline=Date.now()+15000;outputSessions.busy()&&Date.now()<deadline;)await delay(50)}catch(err){console.error('Studio output shutdown: '+err.message);if(test)exitCode=1}try{if(server&&server.exitCode===null){if(server.connected)server.send('shutdown',()=>{});else server.kill('SIGINT');await Promise.race([new Promise(r=>server.once('exit',r)),delay(15000)]);if(server.exitCode===null&&server.signalCode===null)server.kill()}if(sessionDir&&!(test&&process.env.KAPPADEX_STUDIO_TEST_MARKER))await fsp.rm(sessionDir,{recursive:true,force:true})}catch(err){console.error('Studio shutdown: '+err.message)}app.exit(exitCode)})()});
}
