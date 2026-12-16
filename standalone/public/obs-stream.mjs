import {askLocalInput} from './input-dialog.mjs';
// OBS streaming preparation and mixer; desktop-only, no third-party runtime.
import {createRehearsalScene,createMediaRehearsalScene,makeTransform,transformMatches} from './obs.mjs';
const kind=x=>x.unversionedInputKind||x.inputKind;
const audioKinds=new Set(['wasapi_input_capture','wasapi_output_capture','wasapi_process_output_capture','dshow_input','browser_source','ffmpeg_source','vlc_source','window_capture','game_capture']);
async function idle(client){const [s,r]=await Promise.all([client.request('GetStreamStatus'),client.request('GetRecordStatus')]);if(s.outputActive!==false||r.outputActive!==false)throw Error('Stop streaming and recording before changing OBS.')}
function names(s){return [...new Set([s.desktop1,s.desktop2,s.mic1,s.mic2,s.mic3,s.mic4].filter(x=>typeof x==='string'&&x))]}
function validRect(r){return r?.visible&&['x','y','w','h'].every(k=>Number.isFinite(r[k]))&&r.x>=0&&r.y>=0&&r.w>0&&r.h>0&&r.x+r.w<=1920&&r.y+r.h<=1080}
export async function createStreamRehearsal(client,name,url,layout,choose,{desktopAudio=true}={}){
 if(!validRect(layout?.game)||!validRect(layout?.camera))throw Error('Select and publish a layout with visible gameplay and camera regions.');
 await idle(client);
 const [kinds,all,special]=await Promise.all([client.request('GetInputKindList',{unversioned:true}),client.request('GetInputList'),client.request('GetSpecialInputs')]);
 const existing=all.inputs||[],supported=kinds.inputKinds||[],gameName=name+' — Game',audioName=name+' — Desktop audio';
 const games=existing.filter(x=>['window_capture','game_capture'].includes(kind(x))).map(x=>({name:'Reuse '+x.inputName,value:x.inputName}));
 const addNew=supported.includes('window_capture');if(addNew)games.push({name:'Choose a new game window',value:''});
 if(!games.length)throw Error('No supported Windows game/window capture source is available.');
 const chosen=await choose(games,'Game capture source',true);if(!chosen||!games.some(x=>x.value===chosen.value))throw Error('Game selection canceled.');
 const globalDesktop=[special.desktop1,special.desktop2].find(x=>typeof x==='string'&&x);
 let desktopChoice=null;
 if(desktopAudio&&!globalDesktop){const outputs=existing.filter(x=>kind(x)==='wasapi_output_capture').map(x=>({name:'Reuse '+x.inputName,value:x.inputName}));if(supported.includes('wasapi_output_capture'))outputs.push({name:'Capture default system output',value:''});if(!outputs.length)throw Error('Desktop audio capture unavailable. Uncheck desktop audio to proceed.');desktopChoice=await choose(outputs,'Desktop audio source',true);if(!desktopChoice||!outputs.some(x=>x.value===desktopChoice.value))throw Error('Desktop audio selection canceled.')}
 if((!chosen.value&&existing.some(x=>x.inputName===gameName))||(desktopChoice&&!desktopChoice.value&&existing.some(x=>x.inputName===audioName)))throw Error('Source name already exists; retry with a new scene.');
 return createMediaRehearsalScene(client,name,url,layout.camera,choose,{prepareAdditional:async scene=>{
  const attach=async sourceName=>{await idle(client);return client.request('CreateSceneItem',{sceneName:scene,sourceName,sceneItemEnabled:true})};
  let gameItem,actualGame=chosen.value||gameName;
  if(chosen.value)gameItem=await attach(chosen.value);
  else{
   await idle(client);gameItem=await client.request('CreateInput',{sceneName:scene,inputName:gameName,inputKind:'window_capture',inputSettings:{capture_audio:false,cursor:false},sceneItemEnabled:false});
   if(!Number.isSafeInteger(gameItem.sceneItemId))throw Error('Game scene item ID unavailable');
   const props=await client.request('GetInputPropertiesListPropertyItems',{inputName:gameName,propertyName:'window'});
   const windows=(props.propertyItems||[]).filter(x=>x.itemEnabled!==false&&typeof x.itemValue==='string'&&x.itemValue).map(x=>({name:x.itemName,value:x.itemValue}));
   const selected=await choose(windows,'Choose the game window to capture',true);if(!selected||!windows.some(x=>x.value===selected.value))throw Error('No game window selected. New scene may be partial; inspect OBS.');
   await idle(client);await client.request('SetInputSettings',{inputName:gameName,inputSettings:{window:selected.value,capture_audio:false,cursor:false},overlay:true});
   const settings=(await client.request('GetInputSettings',{inputName:gameName})).inputSettings;if(settings?.window!==selected.value)throw Error('Game window readback mismatch');
   await idle(client);await client.request('SetSceneItemEnabled',{sceneName:scene,sceneItemId:gameItem.sceneItemId,sceneItemEnabled:true});
  }
  if(!Number.isSafeInteger(gameItem.sceneItemId))throw Error('Game scene item ID unavailable');
  const data={sceneName:scene,sceneItemId:gameItem.sceneItemId},target=makeTransform(layout.game);await idle(client);await client.request('SetSceneItemTransform',{...data,sceneItemTransform:target});if(!transformMatches((await client.request('GetSceneItemTransform',data)).sceneItemTransform||{},target))throw Error('Game transform readback mismatch');
  let desktopName=globalDesktop||null;
  if(desktopAudio&&!globalDesktop){desktopName=desktopChoice.value||audioName;if(desktopChoice.value)await attach(desktopName);else{await idle(client);await client.request('CreateInput',{sceneName:scene,inputName:audioName,inputKind:'wasapi_output_capture',inputSettings:{device_id:'default'},sceneItemEnabled:true});if((await client.request('GetInputSettings',{inputName:audioName})).inputSettings?.device_id!=='default')throw Error('Desktop audio device readback mismatch')}}
  const items=(await client.request('GetSceneItemList',{sceneName:scene})).sceneItems||[];if(!items.some(x=>x.sourceName===actualGame&&x.sceneItemEnabled!==false)||desktopAudio&&!globalDesktop&&!items.some(x=>x.sourceName===desktopName&&x.sceneItemEnabled!==false))throw Error('Stream source readback mismatch');
  return{gameName:actualGame,desktopName,globalDesktop:!!globalDesktop};
 }});
}
// Dedicated HDMI route; existing sources are never reconfigured.
export async function createHDMIRehearsal(client,name,url,layout,choose){
 if(!validRect(layout?.game))throw Error('Select and publish a layout with visible gameplay.');
 await idle(client);
 const [kinds,all]=await Promise.all([client.request('GetInputKindList',{unversioned:true}),client.request('GetInputList')]);
 const existing=all.inputs||[],supported=kinds.inputKinds||[],sourceName=name+' — HDMI';
 const options=existing.filter(x=>kind(x)==='dshow_input').map(x=>({name:'Reuse '+x.inputName,value:x.inputName}));
 if(supported.includes('dshow_input'))options.push({name:'Choose a new HDMI capture device',value:''});
 if(!options.length)throw Error('OBS has no supported Windows video capture device source.');
 const choice=await choose(options,'Select HDMI game source',true);if(!choice||!options.some(x=>x.value===choice.value))throw Error('HDMI source selection canceled.');
 if(!choice.value&&existing.some(x=>x.inputName===sourceName))throw Error('Source name already exists.');
 return createRehearsalScene(client,name,url,{prepare:async scene=>{
  let item,actual=choice.value||sourceName;await idle(client);
  if(choice.value)item=await client.request('CreateSceneItem',{sceneName:scene,sourceName:actual,sceneItemEnabled:true});
  else{
   item=await client.request('CreateInput',{sceneName:scene,inputName:sourceName,inputKind:'dshow_input',inputSettings:{deactivate_when_not_showing:true},sceneItemEnabled:false});
   if(!Number.isSafeInteger(item.sceneItemId))throw Error('HDMI scene item ID unavailable');
   const props=await client.request('GetInputPropertiesListPropertyItems',{inputName:sourceName,propertyName:'video_device_id'});
   const devices=(props.propertyItems||[]).filter(x=>x.itemEnabled!==false&&typeof x.itemValue==='string'&&x.itemValue).map(x=>({name:x.itemName,value:x.itemValue}));
   const selected=await choose(devices,'Select the HDMI capture card (not your webcam)',true);if(!selected||!devices.some(x=>x.value===selected.value))throw Error('HDMI device selection canceled.');
   await idle(client);await client.request('SetInputSettings',{inputName:sourceName,inputSettings:{video_device_id:selected.value},overlay:true});
   if((await client.request('GetInputSettings',{inputName:sourceName})).inputSettings?.video_device_id!==selected.value)throw Error('HDMI device readback mismatch');
   await idle(client);await client.request('SetSceneItemEnabled',{sceneName:scene,sceneItemId:item.sceneItemId,sceneItemEnabled:true});
  }
  if(!Number.isSafeInteger(item.sceneItemId))throw Error('HDMI scene item ID unavailable');
  const data={sceneName:scene,sceneItemId:item.sceneItemId},target=makeTransform(layout.game);await idle(client);await client.request('SetSceneItemTransform',{...data,sceneItemTransform:target});if(!transformMatches((await client.request('GetSceneItemTransform',data)).sceneItemTransform||{},target))throw Error('HDMI transform readback mismatch');
  if(!((await client.request('GetSceneItemList',{sceneName:scene})).sceneItems||[]).some(x=>x.sourceName===actual&&x.sceneItemEnabled!==false))throw Error('HDMI scene item readback mismatch');
  return {gameName:actual};
 }});
}
export async function readMixer(client,scene){
 const [all,special,program,collection]=await Promise.all([client.request('GetInputList'),client.request('GetSpecialInputs'),client.request('GetCurrentProgramScene'),client.request('GetSceneCollectionList')]);
 const collectionName=collection.currentSceneCollectionName;if(typeof collectionName!=='string'||!collectionName)throw Error('OBS scene collection unavailable');
 const name=scene||program.currentProgramSceneName||program.sceneName;if(!name)throw Error('No scene selected');
 const items=(await client.request('GetSceneItemList',{sceneName:name})).sceneItems||[],global=new Set(names(special)),inScene=new Set(items.filter(x=>!x.isGroup&&x.sceneItemEnabled!==false).map(x=>x.sourceName));
 const candidates=(all.inputs||[]).filter(x=>global.has(x.inputName)||inScene.has(x.inputName)&&audioKinds.has(kind(x))).slice(0,24);
 const rows=await Promise.all(candidates.map(async x=>{try{const data={inputName:x.inputName},[volume,mute]=await Promise.all([client.request('GetInputVolume',data),client.request('GetInputMute',data)]);if(typeof volume.inputVolumeMul!=='number'||!Number.isFinite(volume.inputVolumeMul)||typeof mute.inputMuted!=='boolean')return null;return{name:x.inputName,uuid:x.inputUuid||'',global:global.has(x.inputName),volume:volume.inputVolumeMul,muted:mute.inputMuted}}catch{return null}}));
 return{scene:name,collection:collectionName,rows:rows.filter(Boolean)};
}
export async function writeMixer(client,snapshot,row,change){
 if(!snapshot?.rows?.some(x=>x.name===row.name&&x.uuid===row.uuid))throw Error('Refresh audio sources first');
 if(!['volume','muted'].includes(change.key))throw Error('Invalid mixer change');
 if(change.key==='volume'&&(!Number.isFinite(change.value)||change.value<0||change.value>1)||change.key==='muted'&&typeof change.value!=='boolean')throw Error('Invalid audio value');
 await idle(client);const latest=await readMixer(client,snapshot.scene);if(latest.collection!==snapshot.collection||!latest.rows.some(x=>x.name===row.name&&x.uuid===row.uuid))throw Error('Audio source or scene collection changed. Refresh.');
 const input={inputName:row.name};await idle(client);
 if(change.key==='volume'){await client.request('SetInputVolume',{...input,inputVolumeMul:change.value});const actual=(await client.request('GetInputVolume',input)).inputVolumeMul;if(!Number.isFinite(actual)||Math.abs(actual-change.value)>.002)throw Error('Volume readback mismatch');return actual}
 await client.request('SetInputMute',{...input,inputMuted:change.value});const actual=(await client.request('GetInputMute',input)).inputMuted;if(actual!==change.value)throw Error('Mute readback mismatch');return actual;
}
export function mountStreamControls({client,getLayout,releaseMedia,run,connect,selectScene,getScene}){
 const $=id=>document.getElementById(id),dialog=$('stream-dialog'),mixer=$('mixer-dialog'),rows=$('mixer-rows');let snapshot=null,refreshing=false;
 const choose=async(items,label,explicit=false)=>{if(!items.length)return null;if(items.length===1&&!explicit)return items[0];const answer=await askLocalInput(label,{value:'1',options:items.map((x,i)=>({value:String(i+1),label:x.name}))});return answer!==null&&/^\d+$/.test(answer)?items[Number(answer)-1]||null:null};
 async function refresh(){if(refreshing)return;refreshing=true;$('mixer-refresh').disabled=true;rows.replaceChildren();snapshot=null;try{if(!client.ready)throw Error('Connect OBS first.');snapshot=await readMixer(client,getScene());$('mixer-status').textContent=snapshot.scene+' · '+snapshot.rows.length+' audio source(s)';for(const row of snapshot.rows){const el=document.createElement('section');el.className='mixer-row';const title=document.createElement('strong');title.textContent=row.name+(row.global?' · global':'');const label=document.createElement('label');label.textContent='Gain (0–100%)';const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='100';slider.step='1';slider.value=String(Math.min(100,Math.max(0,Math.round(row.volume*100))));const value=document.createElement('output');value.textContent=Math.round(row.volume*100)+'%';slider.setAttribute('aria-label',row.name+' gain');slider.oninput=()=>value.textContent=slider.value+'%';slider.onchange=()=>void change(row,{key:'volume',value:Number(slider.value)/100});label.append(slider,value);const mute=document.createElement('button');mute.type='button';mute.textContent=row.muted?'Unmute':'Mute';mute.onclick=()=>void change(row,{key:'muted',value:!row.muted});el.append(title,label,mute);rows.append(el)}if(!snapshot.rows.length)$('mixer-status').textContent+=' · no readable audio sources. Add sources in OBS first.'}catch(e){$('mixer-status').textContent=e.message}finally{refreshing=false;$('mixer-refresh').disabled=false}}
 async function change(row,change){const snap=snapshot;if(!snap)return;if(!confirm('Change '+row.name+' in OBS? This may affect other scenes. OBS must be idle.')){await refresh();return}await run(async()=>{try{await writeMixer(client,snap,row,change);await refresh();$('mixer-status').textContent+=' · change verified'}catch(e){await refresh();$('mixer-status').textContent=e.message}})}
 $('quick-stream').onclick=()=>{dialog.showModal();$('stream-result').textContent=client.ready?'OBS connected. Choose game to proceed.':'Open OBS with authenticated WebSocket v5 enabled on port 4455.'};
 $('quick-mixer').onclick=()=>{mixer.showModal();void refresh()};
 $('stream-close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{$('stream-password').value=''});
 $('mixer-close').onclick=()=>mixer.close();$('mixer-refresh').onclick=()=>void refresh();$('mixer-connect').onclick=()=>{mixer.close();dialog.showModal();$('stream-password').focus()};
 $('stream-connect-only').onclick=()=>run(async()=>{const b=$('stream-connect-only'),result=$('stream-result');b.disabled=true;try{const password=$('stream-password').value;$('stream-password').value='';await connect(password);result.textContent='OBS connected. No scene or output changes made.';$('stream-open-mixer').disabled=false}catch(e){result.textContent=e.message}finally{b.disabled=false}});
 $('stream-open-mixer').onclick=()=>{dialog.close();mixer.showModal();void refresh()};
 $('stream-hdmi-prepare').onclick=()=>run(async()=>{const result=$('stream-result'),state=getLayout();if(!state.published){result.textContent='Publish the selected layout first.';return}if(!confirm('Create a new idle OBS rehearsal scene with your selected HDMI capture card and the published KappaDex overlay? No existing source settings will be changed and no stream or recording will start.'))return;const buttons=['stream-hdmi-prepare','stream-prepare','stream-connect-only'];buttons.forEach(id=>$(id).disabled=true);try{releaseMedia();const password=$('stream-password').value;$('stream-password').value='';await connect(password);const name='KappaDex HDMI '+new Date().toISOString().replace(/[^0-9]/g,'').slice(0,17);const done=await createHDMIRehearsal(client,name,state.overlayUrl,state.layout,choose);await selectScene(done.scene);result.textContent='Created '+done.scene+' · '+done.media.gameName+'. Verify video, resolution and HDMI audio in OBS; no output started.';$('stream-open-mixer').disabled=false}catch(e){result.textContent=e.message}finally{buttons.forEach(id=>$(id).disabled=false)}});
 $('stream-prepare').onclick=()=>run(async()=>{const button=$('stream-prepare'),result=$('stream-result'),state=getLayout();if(!state.published){result.textContent='Publish the selected layout first.';return}if(!confirm('Create a new idle OBS rehearsal scene with the selected game, camera, mic and optional desktop audio? Desktop audio can include other applications. No stream or recording will start.'))return;button.disabled=true;$('stream-connect-only').disabled=true;$('stream-open-mixer').disabled=true;try{releaseMedia();const password=$('stream-password').value;$('stream-password').value='';result.textContent='Connecting and preparing sources…';await connect(password);const name='KappaDex Stream '+new Date().toISOString().replace(/[^0-9]/g,'').slice(0,17);const done=await createStreamRehearsal(client,name,state.overlayUrl,state.layout,choose,{desktopAudio:$('stream-desktop-audio').checked});await selectScene(done.scene);result.textContent='Created '+done.scene+'. Game: '+done.media.gameName+' · Mic: '+done.media.micName+' · Desktop audio: '+(done.media.desktopName||'not added')+'. Inspect actual video and audio in OBS. No output started.';$('stream-open-mixer').disabled=false}catch(e){result.textContent=e.message}finally{button.disabled=false;$('stream-connect-only').disabled=false}});
}
