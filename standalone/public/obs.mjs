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
 const [video,program]=await Promise.all([client.request('GetVideoSettings'),client.request('GetCurrentProgramScene')]);
 const scene=targetScene||program.sceneName||program.currentProgramSceneName;if(!scene)throw Error('Current scene unavailable');
 if(video.baseWidth!==1920||video.baseHeight!==1080)throw Error('OBS base canvas must be 1920 × 1080');
 const items=(await client.request('GetSceneItemList',{sceneName:scene})).sceneItems||[];
 return {scene,items:items.filter(i=>!i.isGroup&&i.sourceType!=='OBS_SOURCE_TYPE_SCENE'&&Number.isSafeInteger(i.sceneItemId)&&i.sceneItemLocked!==true)};
}
async function idle(client){const [s,r]=await Promise.all([client.request('GetStreamStatus'),client.request('GetRecordStatus')]);if(s.outputActive!==false||r.outputActive!==false)throw Error('Stop streaming and recording before changing OBS.')}
export async function alignObs(client,inspection,mapping,layout,onSnapshot=()=>{}){
 const entries=Object.entries(mapping).filter(([k])=>['game','camera','chat'].includes(k)&&layout[k]?.visible);
 if(!entries.length)throw Error('Select at least one capture source');
 if(new Set(entries.map(([,id])=>id)).size!==entries.length)throw Error('Each region needs a distinct OBS source');
 await idle(client);
 const current=await inspectObs(client,inspection.explicit?inspection.scene:undefined);if(current.scene!==inspection.scene&&!inspection.explicit)throw Error('OBS scene changed; inspect again');
 const plans=[];
 for(const [part,id] of entries){const before=inspection.items.find(x=>x.sceneItemId===id),item=current.items.find(x=>x.sceneItemId===id);if(!before||!item||before.sourceName!==item.sourceName)throw Error('Source changed or locked; inspect again');const data={sceneName:current.scene,sceneItemId:id};const original=(await client.request('GetSceneItemTransform',data)).sceneItemTransform;if(!original||Math.abs(original.rotation||0)>0.01)throw Error('Rotated sources must be aligned manually');plans.push({data,target:makeTransform(layout[part]),name:item.sourceName,original:restorableTransform(original)});}
 onSnapshot({scene:current.scene,plans:plans.map(p=>({data:p.data,name:p.name,transform:p.original}))});
 const done=[];
 try{for(const p of plans){await idle(client);await client.request('SetSceneItemTransform',{...p.data,sceneItemTransform:p.target});done.push(p.name);const actual=(await client.request('GetSceneItemTransform',p.data)).sceneItemTransform;if(!actual||!transformMatches(actual,p.target))throw Error('Readback mismatch for '+p.name)}return done;}
 catch(e){throw Error(e.message+'; alignment may be partial. Sources acknowledged by OBS: '+(done.join(', ')||'none')+'. Inspect OBS before continuing.')}
}

const writableTransformKeys=['positionX','positionY','rotation','scaleX','scaleY','alignment','boundsType','boundsAlignment','boundsWidth','boundsHeight','cropLeft','cropRight','cropTop','cropBottom'];
export function restorableTransform(transform){return Object.fromEntries(writableTransformKeys.filter(k=>typeof transform[k]==='number'||typeof transform[k]==='string').map(k=>[k,transform[k]]))}
export async function listObsScenes(client){const data=await client.request('GetSceneList');return (data.scenes||[]).filter(x=>typeof x.sceneName==='string').map(x=>x.sceneName)}
export async function restoreObs(client,snapshot){
 if(!snapshot||!Array.isArray(snapshot.plans)||!snapshot.plans.length)throw Error('No saved alignment');
 await idle(client);const current=await inspectObs(client,snapshot.scene);
 for(const p of snapshot.plans){const item=current.items.find(x=>x.sceneItemId===p.data.sceneItemId);if(!item||item.sourceName!==p.name)throw Error('Source changed or locked; cannot restore');if(!Object.keys(p.transform).length)throw Error('Original transform unavailable')}
 const done=[];
 try{for(const p of snapshot.plans){await idle(client);await client.request('SetSceneItemTransform',{...p.data,sceneItemTransform:p.transform});const actual=(await client.request('GetSceneItemTransform',p.data)).sceneItemTransform;if(!actual||!transformMatches(actual,p.transform))throw Error('Readback mismatch for '+p.name);done.push(p.name)}return done}catch(e){throw Error(e.message+'; restore may be partial. Verified: '+(done.join(', ')||'none'))}
}
export async function switchIdleScene(client,scene){await idle(client);if(!(await listObsScenes(client)).includes(scene))throw Error('Scene no longer exists');await client.request('SetCurrentProgramScene',{sceneName:scene});const p=await client.request('GetCurrentProgramScene');if((p.sceneName||p.currentProgramSceneName)!==scene)throw Error('Scene switch readback mismatch');return scene}

export function validateOverlayUrl(value){
 const u=new URL(value);if(u.protocol!=='http:'||!['127.0.0.1','localhost'].includes(u.hostname)||!u.port||u.username||u.password||u.hash||u.pathname!=='/overlay'||[...u.searchParams.keys()].some(k=>k!=='scene')||u.searchParams.getAll('scene').length>1||(u.searchParams.has('scene')&&!['balanced','gameplay','reaction','chatting'].includes(u.searchParams.get('scene'))))throw Error('Expected a KappaDex loopback overlay URL');return u.href;
}
export async function createRehearsalScene(client,name,value){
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
  await idle(client);const input=await client.request('CreateInput',{sceneName:scene,inputName,inputKind:'browser_source',inputSettings:{is_local_file:false,url,width:1920,height:1080},sceneItemEnabled:true});inputCreated=true;
  if(!Number.isSafeInteger(input.sceneItemId))throw Error('OBS did not return an item ID');
  const settings=(await client.request('GetInputSettings',{inputName})).inputSettings;
  if(settings?.url!==url||Number(settings.width)!==1920||Number(settings.height)!==1080)throw Error('Browser source settings readback mismatch');
  const data={sceneName:scene,sceneItemId:input.sceneItemId},target=makeTransform({x:0,y:0,w:1920,h:1080});
  await idle(client);await client.request('SetSceneItemTransform',{...data,sceneItemTransform:target});
  const actual=(await client.request('GetSceneItemTransform',data)).sceneItemTransform;if(!actual||!transformMatches(actual,target))throw Error('Overlay transform readback mismatch');
  return{scene,inputName,sceneItemId:input.sceneItemId};
 }catch(e){throw Error(e.message+'; rehearsal setup may be partial. Scene acknowledged: '+created+'; input acknowledged: '+inputCreated+'. Inspect OBS; no automatic deletion performed.')}
}
