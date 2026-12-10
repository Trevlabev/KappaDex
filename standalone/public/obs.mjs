// OBS WebSocket v5, official protocol: https://github.com/obsproject/obs-websocket/blob/master/docs/generated/protocol.md
const address='ws://127.0.0.1:4455';
const encode=new TextEncoder();
async function sha64(value){const hash=await crypto.subtle.digest('SHA-256',encode.encode(value));return btoa(String.fromCharCode(...new Uint8Array(hash)))}
export async function obsAuth(password,salt,challenge){return sha64(await sha64(password+salt)+challenge)}
export function makeTransform(rect){return {positionX:rect.x,positionY:rect.y,alignment:5,boundsType:'OBS_BOUNDS_SCALE_INNER',boundsAlignment:0,boundsWidth:rect.w,boundsHeight:rect.h}}
export function transformMatches(actual,target){return Object.entries(target).every(([k,v])=>typeof v==='number'?typeof actual[k]==='number'&&Math.abs(actual[k]-v)<0.6:actual[k]===v)}
export class ObsClient{
 constructor(Socket=WebSocket){this.Socket=Socket;this.pending=new Map();this.socket=null;this.serial=0;this.ready=false}
 async connect(password){
  this.close();const ws=new this.Socket(address);this.socket=ws;
  await new Promise((resolve,reject)=>{
   let settled=false;const finish=(err)=>{if(settled)return;settled=true;clearTimeout(timer);if(err){this.close();reject(err)}else resolve()};
   const timer=setTimeout(()=>finish(Error('OBS connection timed out')),5000);
   ws.addEventListener('message',async e=>{if(this.socket!==ws)return;try{
    const m=JSON.parse(e.data);if(m.op===0){if(m.d.rpcVersion<1)throw Error('OBS WebSocket v5 required');const identify={rpcVersion:1,eventSubscriptions:0};if(m.d.authentication){const {salt,challenge}=m.d.authentication;identify.authentication=await obsAuth(password,salt,challenge)}else throw Error('Enable OBS WebSocket authentication first');password='';if(this.socket===ws)ws.send(JSON.stringify({op:1,d:identify}));}
    else if(m.op===2){this.ready=true;finish();}
    else if(m.op===7){const p=this.pending.get(m.d.requestId);if(p){clearTimeout(p.timer);this.pending.delete(m.d.requestId);m.d.requestStatus?.result?p.resolve(m.d.responseData||{}):p.reject(Error(m.d.requestType+' failed ('+m.d.requestStatus?.code+')'));}}
   }catch(err){finish(err)}});
   ws.addEventListener('error',()=>finish(Error('OBS WebSocket unavailable')));
   ws.addEventListener('close',()=>{if(this.socket===ws){this.ready=false;this.socket=null;this.rejectPending();finish(Error('OBS connection closed'));}});
  });
 }
 rejectPending(){for(const p of this.pending.values()){clearTimeout(p.timer);p.reject(Error('OBS disconnected'))}this.pending.clear()}
 close(){const ws=this.socket;this.socket=null;this.ready=false;this.rejectPending();if(ws)try{ws.close()}catch{}}
 request(requestType,requestData={}){
  if(!this.ready||!this.socket)return Promise.reject(Error('Connect to OBS first'));
  const requestId=String(++this.serial);
  return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{this.pending.delete(requestId);reject(Error(requestType+' timed out'))},4000);this.pending.set(requestId,{resolve,reject,timer});try{this.socket.send(JSON.stringify({op:6,d:{requestType,requestId,requestData}}))}catch(e){clearTimeout(timer);this.pending.delete(requestId);reject(e)}});
 }
}
export async function inspectObs(client,targetScene){
 const [video,program,collectionData]=await Promise.all([client.request('GetVideoSettings'),client.request('GetCurrentProgramScene'),client.request('GetSceneCollectionList')]);const collection=collectionData.currentSceneCollectionName;if(typeof collection!=='string'||!collection)throw Error('Current OBS scene collection unavailable');
 const scene=targetScene||program.sceneName||program.currentProgramSceneName;if(!scene)throw Error('Current scene unavailable');
 if(video.baseWidth!==1920||video.baseHeight!==1080)throw Error('OBS base canvas must be 1920 × 1080');
 const items=(await client.request('GetSceneItemList',{sceneName:scene})).sceneItems||[];
 return {scene,collection,items:items.filter(i=>!i.isGroup&&i.sourceType!=='OBS_SOURCE_TYPE_SCENE'&&Number.isSafeInteger(i.sceneItemId)&&i.sceneItemLocked!==true)};
}
async function idle(client){const [s,r]=await Promise.all([client.request('GetStreamStatus'),client.request('GetRecordStatus')]);if(s.outputActive!==false||r.outputActive!==false)throw Error('Stop streaming and recording before changing OBS.')}
export async function alignObs(client,inspection,mapping,layout,onSnapshot=()=>{}){
 const entries=Object.entries(mapping).filter(([k])=>['game','camera','chat'].includes(k)&&layout[k]?.visible);
 if(!entries.length)throw Error('Select at least one capture source');
 if(new Set(entries.map(([,id])=>id)).size!==entries.length)throw Error('Each region needs a distinct OBS source');
 await idle(client);
 const current=await inspectObs(client,inspection.explicit?inspection.scene:undefined);if(current.collection!==inspection.collection||current.scene!==inspection.scene)throw Error('OBS scene or collection changed; inspect again');
 const plans=[];
 for(const [part,id] of entries){const before=inspection.items.find(x=>x.sceneItemId===id),item=current.items.find(x=>x.sceneItemId===id);if(!before||!item||before.sourceName!==item.sourceName||(before.sourceUuid&&before.sourceUuid!==item.sourceUuid))throw Error('Source changed or locked; inspect again');const data={sceneName:current.scene,sceneItemId:id};const original=(await client.request('GetSceneItemTransform',data)).sceneItemTransform;if(!original||Math.abs(original.rotation||0)>0.01)throw Error('Rotated sources must be aligned manually');plans.push({data,target:makeTransform(layout[part]),name:item.sourceName,sourceUuid:item.sourceUuid||'',original:restorableTransform(original)});}
 await onSnapshot(validateSnapshot({schema:1,collection:current.collection,scene:current.scene,at:new Date().toISOString(),plans:plans.map(p=>({data:p.data,name:p.name,sourceUuid:p.sourceUuid,transform:p.original}))}));
 const done=[];
 try{for(const p of plans){await verifyWritable(client,current.collection,current.scene,p);await client.request('SetSceneItemTransform',{...p.data,sceneItemTransform:p.target});done.push(p.name);const actual=(await client.request('GetSceneItemTransform',p.data)).sceneItemTransform;if(!actual||!transformMatches(actual,p.target))throw Error('Readback mismatch for '+p.name)}return done;}
 catch(e){throw Error(e.message+'; alignment may be partial. Sources acknowledged by OBS: '+(done.join(', ')||'none')+'. Inspect OBS before continuing.')}
}

const writableTransformKeys=['positionX','positionY','rotation','scaleX','scaleY','alignment','boundsType','boundsAlignment','boundsWidth','boundsHeight','cropLeft','cropRight','cropTop','cropBottom'];
export function restorableTransform(transform){return Object.fromEntries(writableTransformKeys.filter(k=>typeof transform[k]==='number'||typeof transform[k]==='string').map(k=>[k,transform[k]]))}
export async function listObsScenes(client){const data=await client.request('GetSceneList');return (data.scenes||[]).filter(x=>typeof x.sceneName==='string').map(x=>x.sceneName)}
export async function restoreObs(client,snapshot){
 await idle(client);snapshot=validateSnapshot(snapshot);const current=await inspectObs(client,snapshot.scene);if(current.collection!==snapshot.collection)throw Error('OBS scene collection differs from recovery snapshot');
 for(const p of snapshot.plans){const item=current.items.find(x=>x.sceneItemId===p.data.sceneItemId);if(!item||item.sourceName!==p.name||(p.sourceUuid&&item.sourceUuid!==p.sourceUuid))throw Error('Source changed or locked; cannot restore');if(!Object.keys(p.transform).length)throw Error('Original transform unavailable')}
 const done=[];
 try{for(const p of snapshot.plans){await verifyWritable(client,snapshot.collection,snapshot.scene,p);await client.request('SetSceneItemTransform',{...p.data,sceneItemTransform:p.transform});const actual=(await client.request('GetSceneItemTransform',p.data)).sceneItemTransform;if(!actual||!transformMatches(actual,p.transform))throw Error('Readback mismatch for '+p.name);done.push(p.name)}return done}catch(e){throw Error(e.message+'; restore may be partial. Verified: '+(done.join(', ')||'none'))}
}
export async function switchIdleScene(client,scene){await idle(client);if(!(await listObsScenes(client)).includes(scene))throw Error('Scene no longer exists');await client.request('SetCurrentProgramScene',{sceneName:scene});const p=await client.request('GetCurrentProgramScene');if((p.sceneName||p.currentProgramSceneName)!==scene)throw Error('Scene switch readback mismatch');return scene}

export function validateOverlayUrl(value){
 const u=new URL(value);if(u.protocol!=='http:'||!['127.0.0.1','localhost'].includes(u.hostname)||!u.port||u.username||u.password||u.hash||u.pathname!=='/overlay'||[...u.searchParams.keys()].some(k=>k!=='scene')||u.searchParams.getAll('scene').length>1||(u.searchParams.has('scene')&&!['balanced','gameplay','reaction','chatting','starting','intermission','ending'].includes(u.searchParams.get('scene'))))throw Error('Expected a KappaDex loopback overlay URL');return u.href;
}
export async function createRehearsalScene(client,name,value,{prepare=null}={}){
 const scene=String(name).trim(),url=validateOverlayUrl(value),inputName=scene+' — KappaDex Overlay';
 if(!/^[A-Za-z0-9 _.-]{1,64}$/.test(scene))throw Error('Use a scene name with 1–64 letters, digits, spaces, underscores, periods or hyphens');
 await idle(client);
 const [video,kinds,inputs,scenes]=await Promise.all([client.request('GetVideoSettings'),client.request('GetInputKindList',{unversioned:true}),client.request('GetInputList'),listObsScenes(client)]);
 if(video.baseWidth!==1920||video.baseHeight!==1080)throw Error('OBS base canvas must be 1920 × 1080');
 if(!(kinds.inputKinds||[]).includes('browser_source'))throw Error('OBS Browser Source is unavailable');
 if(scenes.includes(scene)||(inputs.inputs||[]).some(x=>x.inputName===scene||x.inputName===inputName))throw Error('Scene or source name already exists; choose another name');
 let created=false,inputCreated=false;
 try{
  await idle(client);await client.request('CreateScene',{sceneName:scene});created=true;
  const media=prepare?await prepare(scene):null;
  await idle(client);const input=await client.request('CreateInput',{sceneName:scene,inputName,inputKind:'browser_source',inputSettings:{is_local_file:false,url,width:1920,height:1080},sceneItemEnabled:true});inputCreated=true;
  if(!Number.isSafeInteger(input.sceneItemId))throw Error('OBS did not return an item ID');
  const settings=(await client.request('GetInputSettings',{inputName})).inputSettings;
  if(settings?.url!==url||Number(settings.width)!==1920||Number(settings.height)!==1080)throw Error('Browser source settings readback mismatch');
  const data={sceneName:scene,sceneItemId:input.sceneItemId},target=makeTransform({x:0,y:0,w:1920,h:1080});
  await idle(client);await client.request('SetSceneItemTransform',{...data,sceneItemTransform:target});
  const actual=(await client.request('GetSceneItemTransform',data)).sceneItemTransform;if(!actual||!transformMatches(actual,target))throw Error('Overlay transform readback mismatch');
  return{scene,inputName,sceneItemId:input.sceneItemId,...(media?{media}:{})};
 }catch(e){throw Error(e.message+'; rehearsal setup may be partial. Scene acknowledged: '+created+'; input acknowledged: '+inputCreated+'. Inspect OBS; no automatic deletion performed.')}
}

export function validateSnapshot(value){
 if(!value||value.schema!==1||typeof value.collection!=='string'||!value.collection||value.collection.length>256||typeof value.scene!=='string'||!value.scene||value.scene.length>256||!Array.isArray(value.plans)||value.plans.length<1||value.plans.length>3)throw Error('Invalid recovery snapshot');
 const ids=new Set(),plans=value.plans.map(p=>{if(!p||!p.data||p.data.sceneName!==value.scene||!Number.isSafeInteger(p.data.sceneItemId)||p.data.sceneItemId<0||ids.has(p.data.sceneItemId)||typeof p.name!=='string'||!p.name||p.name.length>256||!p.transform||typeof p.transform!=='object')throw Error('Invalid recovery source');ids.add(p.data.sceneItemId);
 const transform={};for(const [k,v] of Object.entries(p.transform)){if(!writableTransformKeys.includes(k))throw Error('Invalid recovery transform');if(k==='boundsType'){if(!['OBS_BOUNDS_NONE','OBS_BOUNDS_STRETCH','OBS_BOUNDS_SCALE_INNER','OBS_BOUNDS_SCALE_OUTER','OBS_BOUNDS_SCALE_TO_WIDTH','OBS_BOUNDS_SCALE_TO_HEIGHT','OBS_BOUNDS_MAX_ONLY'].includes(v))throw Error('Invalid recovery bounds')}else if(typeof v!=='number'||!Number.isFinite(v)||Math.abs(v)>1e7)throw Error('Invalid recovery coordinate');transform[k]=v}
 if(!Object.keys(transform).length)throw Error('Original transform unavailable');return{data:{sceneName:value.scene,sceneItemId:p.data.sceneItemId},name:p.name,sourceUuid:typeof p.sourceUuid==='string'?p.sourceUuid.slice(0,128):'',transform}});
 return{schema:1,collection:value.collection,scene:value.scene,at:typeof value.at==='string'?value.at.slice(0,40):'',plans};
}
async function verifyWritable(client,collection,scene,p){
 await idle(client);const current=await inspectObs(client,scene);
 if(current.collection!==collection)throw Error('OBS scene collection changed');
 const item=current.items.find(i=>i.sceneItemId===p.data.sceneItemId);
 if(!item||item.sourceName!==p.name||(p.sourceUuid&&p.sourceUuid!==item.sourceUuid))throw Error('Source changed or locked');
 const lock=await client.request('GetSceneItemLocked',p.data);
 if(lock.sceneItemLocked!==false)throw Error('Source locked or lock status unavailable');
 await idle(client);
}

// Windows native source setup. Existing sources are reused, never reconfigured.
export async function createMediaRehearsalScene(client,name,url,cameraRect,choose=async items=>items.length===1?items[0]:null,{prepareAdditional=null}={}){
 if(!cameraRect?.visible||!['x','y','w','h'].every(k=>Number.isFinite(cameraRect[k])))throw Error('The published layout must have a visible camera region');
 await idle(client);
 const [kinds,inputs,special]=await Promise.all([client.request('GetInputKindList',{unversioned:true}),client.request('GetInputList'),client.request('GetSpecialInputs')]);
 const supported=kinds.inputKinds||[],existing=inputs.inputs||[],kind=x=>x.unversionedInputKind||x.inputKind;
 const cameras=existing.filter(x=>kind(x)==='dshow_input'),globalMic=[special.mic1,special.mic2,special.mic3,special.mic4].find(x=>typeof x==='string'&&x);
 const microphones=existing.filter(x=>kind(x)==='wasapi_input_capture');
 if(!cameras.length&&!supported.includes('dshow_input'))throw Error('Windows OBS video capture source unavailable');
 if(!globalMic&&!microphones.length&&!supported.includes('wasapi_input_capture'))throw Error('Windows OBS audio input source unavailable');
 const camChoice=cameras.length?await choose(cameras.map(x=>({name:x.inputName,value:x.inputName})),'Select an existing OBS camera'):null;
 if(cameras.length&&!camChoice)throw Error('Camera selection canceled');
 const micChoice=!globalMic&&microphones.length?await choose(microphones.map(x=>({name:x.inputName,value:x.inputName})),'Select an existing OBS microphone'):null;
 if(!globalMic&&microphones.length&&!micChoice)throw Error('Microphone selection canceled');
 const cameraName=camChoice?.value||name+' — Camera',micName=globalMic||micChoice?.value||name+' — Microphone';
 if((!camChoice&&existing.some(x=>x.inputName===cameraName))||(!globalMic&&!micChoice&&existing.some(x=>x.inputName===micName)))throw Error('Media source name already exists; choose a new scene name');
 return createRehearsalScene(client,name,url,{prepare:async scene=>{
  const attach=async sourceName=>{await idle(client);return client.request('CreateSceneItem',{sceneName:scene,sourceName,sceneItemEnabled:true})};
  let cameraItem;
  if(camChoice)cameraItem=await attach(cameraName);
  else{
   await idle(client);cameraItem=await client.request('CreateInput',{sceneName:scene,inputName:cameraName,inputKind:'dshow_input',inputSettings:{deactivate_when_not_showing:true},sceneItemEnabled:false});
   const props=await client.request('GetInputPropertiesListPropertyItems',{inputName:cameraName,propertyName:'video_device_id'});
   const devices=(props.propertyItems||[]).filter(x=>x.itemEnabled!==false&&typeof x.itemValue==='string'&&x.itemValue).map(x=>({name:x.itemName,value:x.itemValue}));
   const chosen=await choose(devices,'Select webcam for OBS');if(!chosen||!devices.some(x=>x.value===chosen.value))throw Error('No webcam selected; inspect the new rehearsal scene');
   await idle(client);await client.request('SetInputSettings',{inputName:cameraName,inputSettings:{video_device_id:chosen.value},overlay:true});
   const settings=(await client.request('GetInputSettings',{inputName:cameraName})).inputSettings;
   if(settings?.video_device_id!==chosen.value)throw Error('Camera device readback mismatch');
   await idle(client);await client.request('SetSceneItemEnabled',{sceneName:scene,sceneItemId:cameraItem.sceneItemId,sceneItemEnabled:true});
  }
  if(!Number.isSafeInteger(cameraItem.sceneItemId))throw Error('Camera item ID unavailable');
  const data={sceneName:scene,sceneItemId:cameraItem.sceneItemId},target=makeTransform(cameraRect);
  await idle(client);await client.request('SetSceneItemTransform',{...data,sceneItemTransform:target});
  if(!transformMatches((await client.request('GetSceneItemTransform',data)).sceneItemTransform||{},target))throw Error('Camera transform readback mismatch');
  if(!globalMic){if(micChoice)await attach(micName);else{await idle(client);await client.request('CreateInput',{sceneName:scene,inputName:micName,inputKind:'wasapi_input_capture',inputSettings:{device_id:'default'},sceneItemEnabled:true});const settings=(await client.request('GetInputSettings',{inputName:micName})).inputSettings;if(settings?.device_id!=='default')throw Error('Default microphone readback mismatch')}}
  const additional=prepareAdditional?await prepareAdditional(scene):null;
  const items=(await client.request('GetSceneItemList',{sceneName:scene})).sceneItems||[];
  if(!items.some(x=>x.sourceName===cameraName&&x.sceneItemEnabled!==false)||(!globalMic&&!items.some(x=>x.sourceName===micName&&x.sceneItemEnabled!==false)))throw Error('Media scene item readback mismatch');
  return {cameraName,micName,globalMic:!!globalMic,...(additional||{})};
 }});
}
