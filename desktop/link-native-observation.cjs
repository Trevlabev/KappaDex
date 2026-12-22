// KD-10B trusted, read-only native selection and observation. No persistence or automatic reconciliation in main.
// Only acknowledge a preview following the trusted editor’s confirmed private save.
const {Worker}=require('node:worker_threads');
const {createHash,randomUUID}=require('node:crypto');
const path=require('node:path');
const {createSaveSource}=require('./link-save-source.cjs');
const status=value=>({status:value});
const statuses=new Set(['unchanged','unstable','unavailable','oversized','blocked','stopped','busy']);
function decode(bytes,key,signal,lineage){
 const input=Uint8Array.from(bytes),secret=Uint8Array.from(Buffer.from(key,'hex'));
 return new Promise((resolve,reject)=>{
  if(signal.aborted){input.fill(0);secret.fill(0);reject(Error('Cancelled'));return}
  let worker,timer,done=false;
  const finish=(error,value)=>{if(done)return;done=true;clearTimeout(timer);signal.removeEventListener('abort',cancel);if(worker)void worker.terminate().catch(()=>{});error?reject(error):resolve(value)};
  const cancel=()=>finish(Error('Cancelled'));
  try{worker=new Worker(path.join(__dirname,'link-observation-worker.cjs'),{workerData:{lineage,runtime:false,bytes:input.buffer,key:secret.buffer},transferList:[input.buffer,secret.buffer],resourceLimits:{maxOldGenerationSizeMb:256,maxYoungGenerationSizeMb:32}});
  }catch{input.fill(0);secret.fill(0);finish(Error('Decoder unavailable'));return}
  timer=setTimeout(()=>finish(Error('Decoder timeout')),15000);signal.addEventListener('abort',cancel,{once:true});
  worker.once('message',value=>value?.ok===true?finish(null,value.observation):finish(Error('Unsupported save')));
  worker.once('error',()=>finish(Error('Decoder failed')));worker.once('exit',()=>finish(Error('Decoder exited')));
 });
}
function createNativeObservationBridge({origin,getEditor,chooseFile,rememberSource=async()=>{},recallSource=async()=>null,forgetSource=async()=>{},lineageForSave=()=>null}={}){
 if(typeof origin!=='string'||typeof getEditor!=='function'||typeof chooseFile!=='function')throw Error('Trusted native Link adapters required');
 let owner=null,source=null,controller=null,busy=false,generation=0,pending=null,selectedPath=null,acceptedIdentity=null,selectingOwner=null;
 function trusted(frame){try{return !!frame&&!frame.detached&&new URL(frame.url).origin===origin&&new URL(frame.url).pathname==='/'}catch{return false}}
 function current(o){try{return !!o&&o.wc===getEditor()&&!o.wc.isDestroyed()&&trusted(o.wc.mainFrame)&&o.wc.mainFrame.processId===o.processId&&o.wc.mainFrame.routingId===o.routingId}catch{return false}}
 function caller(event){try{const wc=event.sender,frame=event.senderFrame,top=wc.mainFrame;if(wc!==getEditor()||wc.isDestroyed()||!trusted(frame)||!trusted(top)||frame.routingId!==top.routingId||frame.processId!==top.processId)return null;return {wc,processId:frame.processId,routingId:frame.routingId}}catch{return null}}
 function revoke(){generation++;pending=null;selectedPath=null;acceptedIdentity=null;controller?.abort();controller=null;source?.stop();source=null;if(owner){for(const name of ['did-start-navigation','render-process-gone','destroyed'])owner.wc.removeListener(name,revoke)}owner=null}
 function owns(o){return !!owner&&current(owner)&&o.wc===owner.wc&&o.processId===owner.processId&&o.routingId===owner.routingId}
 const identityOk=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
 async function acquire(event,identity=null){
  const o=caller(event);if(!o||identity!==null&&!identityOk(identity))return status('denied');if(busy)return status('busy');
  busy=true;selectingOwner=o;const epoch=generation;
  const revokeSelection=()=>{if(epoch===generation&&!owner)generation++;};
  const events=['did-start-navigation','render-process-gone','destroyed'];
  for(const name of events)o.wc.on(name,revokeSelection);
  // Do not revoke a working connection just because the operator opens or
  // cancels the file chooser. Swap only after a new read-only source opens.
  try{
   const chosen=identity===null?await chooseFile():await recallSource(identity);
   if(epoch!==generation||!current(o))return status('stopped');
   if(chosen===null)return status('cancelled');
   const next=await createSaveSource({consent:true,filePath:chosen});
   if(epoch!==generation||!current(o)){next.stop();return status('stopped')}
   revoke();owner=o;controller=new AbortController();
   for(const name of ['did-start-navigation','render-process-gone','destroyed'])o.wc.on(name,revoke);
   source=next;selectedPath=chosen;return status('selected');
  }catch{return status(epoch!==generation?'stopped':'unavailable')}
  finally{for(const name of events)o.wc.removeListener(name,revokeSelection);selectingOwner=null;busy=false}
 }
 const select=(event,...args)=>args.length?status('denied'):acquire(event);
 const resume=(event,...args)=>args.length!==1||!identityOk(args[0])?status('denied'):acquire(event,args[0]);
 async function remember(event,...args){const o=caller(event);if(!o||!owns(o)||args.length!==1||!identityOk(args[0])||args[0]!==acceptedIdentity||!selectedPath)return status('unavailable');await rememberSource(acceptedIdentity,selectedPath);return status('remembered')}
 async function forget(event,...args){if(!caller(event)||args.length)return status('denied');await forgetSource();return status('forgotten')}
 async function preview(event,...args){const o=caller(event);if(!o||args.length!==1||typeof args[0]!=='string'||!(/^[a-f0-9]{64}$/).test(args[0]))return status('denied');if(!owns(o)||!source)return status('stopped');if(busy)return status('busy');busy=true;pending=null;const epoch=generation,reader=source,signal=controller.signal;let bytes;
  try{const sample=await reader.poll();bytes=sample.bytes;if(epoch!==generation||!current(o)){if(epoch===generation)revoke();return status('stopped')}if(sample.status!=='snapshot'){if(sample.status==='blocked'||sample.status==='stopped')revoke();return status(statuses.has(sample.status)?sample.status:'unavailable')}const digest=createHash('sha256').update(bytes).digest('hex');const observation=await decode(bytes,args[0],signal,await lineageForSave(digest));if(epoch!==generation||!current(o)){if(epoch===generation)revoke();return status('stopped')}const ticket=randomUUID();pending={ticket,token:sample.token,identity:observation.trainerIdentity};return {status:'preview',digest,observation,ticket}}
  catch{if(epoch!==generation||!current(o)){if(epoch===generation)revoke();return status('stopped')}return status('rejected')}finally{bytes?.fill(0);busy=false}
 }
 function acknowledge(event,...args){const o=caller(event);if(!o||args.length!==1||typeof args[0]!=='string'||!(/^[a-f0-9-]{36}$/).test(args[0]))return status('denied');if(!owns(o)||!source)return status('stopped');if(busy)return status('busy');if(!pending||pending.ticket!==args[0])return status('stale');const receipt=pending;pending=null;if(source.acknowledge(receipt.token)!==true){revoke();return status('stopped')}acceptedIdentity=receipt.identity;return status('acknowledged')}
 function stop(event,...args){const o=caller(event);if(!o||args.length)return status('denied');if(owns(o)||selectingOwner?.wc===o.wc)revoke();return status('stopped')}
 return Object.freeze({select,resume,remember,forget,preview,acknowledge,stop,dispose:revoke});
}
module.exports={createNativeObservationBridge};
