import {test} from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {obsAuth,makeTransform,transformMatches,inspectObs,alignObs} from '../public/obs.mjs';
const digest=s=>createHash('sha256').update(s).digest('base64');
test('OBS v5 authentication',async()=>assert.equal(await obsAuth('password','salt','challenge'),digest(digest('passwordsalt')+'challenge')));
function fake({active=false,locked=false,mismatch=false}={}){const calls=[],items=[{sceneItemId:1,sourceName:'Camera',sceneItemLocked:locked},{sceneItemId:2,sourceName:'Game',sceneItemLocked:false}];const transforms=new Map();return {calls,request:async(t,d={})=>{calls.push(t);if(t==='GetSceneCollectionList')return{currentSceneCollectionName:'Collection'};if(t==='GetSceneItemLocked')return{sceneItemLocked:items.find(x=>x.sceneItemId===d.sceneItemId)?.sceneItemLocked};if(t==='GetVideoSettings')return{baseWidth:1920,baseHeight:1080};if(t==='GetCurrentProgramScene')return{sceneName:'Test'};if(t==='GetSceneItemList')return{sceneItems:items};if(t==='GetStreamStatus')return{outputActive:active};if(t==='GetRecordStatus')return{outputActive:false};if(t==='GetSceneItemTransform')return{sceneItemTransform:transforms.get(d.sceneItemId)||{rotation:0}};if(t==='SetSceneItemTransform'){transforms.set(d.sceneItemId,mismatch?{}:d.sceneItemTransform);return{}}throw Error(t)}}}
const layout={camera:{x:1248,y:120,w:640,h:360,visible:true},game:{x:32,y:120,w:1184,h:666,visible:true}};
test('explicit mapping applies and verifies transforms',async()=>{const c=fake();const i=await inspectObs(c);assert.deepEqual(await alignObs(c,i,{camera:1,game:2},layout),['Camera','Game']);assert.equal(c.calls.filter(x=>x==='SetSceneItemTransform').length,2);assert.ok(transformMatches(makeTransform(layout.camera),makeTransform(layout.camera)))});
test('active output and duplicate mappings blocked before writes',async()=>{const c=fake({active:true}),i=await inspectObs(c);await assert.rejects(alignObs(c,i,{camera:1},layout),/Stop streaming/);await assert.rejects(alignObs(c,i,{camera:1,game:1},layout),/distinct/);assert.ok(!c.calls.includes('SetSceneItemTransform'))});
test('locked source excluded and mismatch surfaced',async()=>{const c=fake({locked:true}),i=await inspectObs(c);await assert.rejects(alignObs(c,i,{camera:1},layout),/locked/);assert.ok(!c.calls.includes('SetSceneItemTransform'));const d=fake({mismatch:true});await assert.rejects(alignObs(d,await inspectObs(d),{camera:1},layout),/partial/)});

import {restoreObs,restorableTransform,switchIdleScene} from '../public/obs.mjs';
test('snapshot captures original transform and supports explicit idle restore',async()=>{const c=fake();let snapshot;await alignObs(c,await inspectObs(c),{camera:1},layout,s=>snapshot=s);assert.equal(snapshot.scene,'Test');assert.deepEqual(snapshot.plans[0].transform,{rotation:0});assert.deepEqual(await restoreObs(c,snapshot),['Camera']);assert.deepEqual(restorableTransform({rotation:0,width:99,positionX:12}),{positionX:12,rotation:0})});
test('restore blocks active outputs; scene switching verifies readback',async()=>{const c=fake({active:true});await assert.rejects(restoreObs(c,{scene:'Test',plans:[{}]}),/Stop streaming/);let scene='Old';const d={request:async(t,p)=>t==='GetStreamStatus'||t==='GetRecordStatus'?{outputActive:false}:t==='GetSceneList'?{scenes:[{sceneName:'New'}]}:t==='SetCurrentProgramScene'?(scene=p.sceneName,{}):t==='GetCurrentProgramScene'?{currentProgramSceneName:scene}:{} };assert.equal(await switchIdleScene(d,'New'),'New');await assert.rejects(switchIdleScene(d,'Unknown'),/no longer exists/)});

import {createRehearsalScene,validateOverlayUrl} from '../public/obs.mjs';
test('rehearsal scene checks local URL, collisions, idle state and settings readback',async()=>{
 const calls=[];let settings,transform;const client={request:async(t,d={})=>{calls.push(t);switch(t){case 'GetStreamStatus':case 'GetRecordStatus':return{outputActive:false};case 'GetVideoSettings':return{baseWidth:1920,baseHeight:1080};case 'GetInputKindList':return{inputKinds:['browser_source']};case 'GetInputList':return{inputs:[]};case 'GetSceneList':return{scenes:[{sceneName:'Existing'}]};case 'CreateScene':return{};case 'CreateInput':settings=d.inputSettings;return{sceneItemId:42};case 'GetInputSettings':return{inputSettings:settings};case 'SetSceneItemTransform':transform=d.sceneItemTransform;return{};case 'GetSceneItemTransform':return{sceneItemTransform:transform};default:throw Error(t)}}};
 assert.throws(()=>validateOverlayUrl('https://example.com/overlay'));assert.throws(()=>validateOverlayUrl('http://127.0.0.1:4180/overlay?scene=invalid'));
 await assert.rejects(createRehearsalScene(client,'Existing','http://127.0.0.1:4180/overlay'),/already exists/);assert.ok(!calls.includes('CreateScene'));
 const result=await createRehearsalScene(client,'Rehearsal','http://127.0.0.1:4180/overlay?scene=balanced');assert.equal(result.sceneItemId,42);assert.equal(settings.width,1920);assert.ok(!calls.includes('SetCurrentProgramScene'));assert.ok(!calls.includes('StartStream'));
 const active={request:async(t)=>t==='GetStreamStatus'?{outputActive:true}:{outputActive:false}};await assert.rejects(createRehearsalScene(active,'New','http://127.0.0.1:4180/overlay'),/Stop streaming/);
});

import {validateSnapshot} from '../public/obs.mjs';
test('recovery storage failure prevents all alignment writes',async()=>{const c=fake();await assert.rejects(alignObs(c,await inspectObs(c),{camera:1},layout,()=>{throw Error('storage failure')}),/storage failure/);assert.ok(!c.calls.includes('SetSceneItemTransform'))});
test('persisted recovery checks collection and source lock before writing',async()=>{const c=fake();let snap;await alignObs(c,await inspectObs(c),{camera:1},layout,s=>snap=s);const saved=validateSnapshot(JSON.parse(JSON.stringify(snap)));assert.equal(saved.collection,'Collection');const d=fake();await assert.rejects(restoreObs(d,{...saved,collection:'Other'}),/collection differs/);assert.ok(!d.calls.includes('SetSceneItemTransform'));const locked=fake({locked:true});await assert.rejects(restoreObs(locked,saved),/locked/);assert.ok(!locked.calls.includes('SetSceneItemTransform'));assert.throws(()=>validateSnapshot({...saved,plans:[{...saved.plans[0],transform:{positionX:'bad'}}]}),/Invalid recovery coordinate/);assert.deepEqual(await restoreObs(d,saved),['Camera'])});

import {createMediaRehearsalScene} from '../public/obs.mjs';
test('media rehearsal reuses native camera and global mic, places camera before overlay, never starts output',async()=>{
 const calls=[],items=[],transforms=new Map(),settings=new Map();let id=0;
 const client={request:async(t,d={})=>{calls.push(t);switch(t){
 case 'GetStreamStatus':case 'GetRecordStatus':return{outputActive:false};
 case 'GetVideoSettings':return{baseWidth:1920,baseHeight:1080};
 case 'GetInputKindList':return{inputKinds:['browser_source','dshow_input','wasapi_input_capture']};
 case 'GetInputList':return{inputs:[{inputName:'Webcam',inputKind:'dshow_input'}]};
 case 'GetSpecialInputs':return{mic1:'Mic/Aux'};
 case 'GetSceneList':return{scenes:[{sceneName:'Existing'}]};case 'CreateScene':return{};
 case 'CreateSceneItem':items.push({sourceName:d.sourceName,sceneItemEnabled:true});return{sceneItemId:++id};
 case 'CreateInput':settings.set(d.inputName,d.inputSettings);items.push({sourceName:d.inputName,sceneItemEnabled:true});return{sceneItemId:++id};
 case 'GetInputSettings':return{inputSettings:settings.get(d.inputName)};
 case 'SetSceneItemTransform':transforms.set(d.sceneItemId,d.sceneItemTransform);return{};
 case 'GetSceneItemTransform':return{sceneItemTransform:transforms.get(d.sceneItemId)};
 case 'GetSceneItemList':return{sceneItems:items};default:throw Error(t)}}};
 const result=await createMediaRehearsalScene(client,'Media','http://127.0.0.1:4180/overlay',{x:1320,y:96,w:576,h:324,visible:true});
 assert.equal(result.media.cameraName,'Webcam');assert.equal(result.media.micName,'Mic/Aux');assert.equal(result.media.globalMic,true);assert.equal(items[0].sourceName,'Webcam');assert.equal(items[1].sourceName,'Media — KappaDex Overlay');
 assert.ok(!calls.includes('SetInputSettings'));assert.ok(!calls.includes('StartStream'));assert.ok(!calls.includes('SetCurrentProgramScene'));
});

test('media rehearsal creates Windows camera and default microphone, validates settings and rejects active outputs',async()=>{
 const calls=[],items=[],transforms=new Map(),settings=new Map();let id=0;
 const client={request:async(t,d={})=>{calls.push(t);switch(t){
 case 'GetStreamStatus':case 'GetRecordStatus':return{outputActive:false};
 case 'GetVideoSettings':return{baseWidth:1920,baseHeight:1080};
 case 'GetInputKindList':return{inputKinds:['browser_source','dshow_input','wasapi_input_capture']};
 case 'GetInputList':return{inputs:[]};case 'GetSpecialInputs':return{};
 case 'GetSceneList':return{scenes:[]};case 'CreateScene':return{};
 case 'CreateInput':settings.set(d.inputName,d.inputSettings);items.push({sourceName:d.inputName,sceneItemEnabled:d.sceneItemEnabled,sceneItemId:++id});return{sceneItemId:id};
 case 'GetInputPropertiesListPropertyItems':return{propertyItems:[{itemName:'Test camera',itemValue:'synthetic-id',itemEnabled:true}]};
 case 'SetInputSettings':settings.set(d.inputName,{...settings.get(d.inputName),...d.inputSettings});return{};
 case 'SetSceneItemEnabled':items.find(x=>x.sceneItemId===d.sceneItemId).sceneItemEnabled=d.sceneItemEnabled;return{};
 case 'GetInputSettings':return{inputSettings:settings.get(d.inputName)};
 case 'SetSceneItemTransform':transforms.set(d.sceneItemId,d.sceneItemTransform);return{};
 case 'GetSceneItemTransform':return{sceneItemTransform:transforms.get(d.sceneItemId)};
 case 'GetSceneItemList':return{sceneItems:items};default:throw Error(t)}}};
 const rect={x:1320,y:96,w:576,h:324,visible:true};
 const result=await createMediaRehearsalScene(client,'Media','http://127.0.0.1:4180/overlay',rect);
 assert.equal(result.media.globalMic,false);assert.equal(settings.get('Media — Camera').video_device_id,'synthetic-id');assert.equal(settings.get('Media — Microphone').device_id,'default');assert.equal(items[2].sourceName,'Media — KappaDex Overlay');assert.ok(items.every(x=>x.sceneItemEnabled));
 const active={request:async(t)=>{if(t==='GetStreamStatus')return{outputActive:true};if(t==='GetRecordStatus')return{outputActive:false};throw Error('Unexpected '+t)}};
 await assert.rejects(createMediaRehearsalScene(active,'Media','http://127.0.0.1:4180/overlay',rect),/Stop streaming/);
});

import {createHDMIRehearsal,createStreamRehearsal,readMixer,writeMixer} from '../public/obs-stream.mjs';
test('full stream setup provisions selected window and default desktop audio before overlay',async()=>{
 const calls=[],items=[],transforms=new Map(),settings=new Map();let id=0;
 const client={request:async(t,d={})=>{calls.push(t);switch(t){
 case 'GetStreamStatus':case 'GetRecordStatus':return{outputActive:false};case 'GetVideoSettings':return{baseWidth:1920,baseHeight:1080};
 case 'GetInputKindList':return{inputKinds:['browser_source','dshow_input','wasapi_input_capture','wasapi_output_capture','window_capture']};
 case 'GetInputList':return{inputs:[{inputName:'Webcam',inputKind:'dshow_input'}]};case 'GetSpecialInputs':return{mic1:'Mic/Aux'};
 case 'GetSceneList':return{scenes:[]};case 'CreateScene':return{};
 case 'CreateSceneItem':items.push({sourceName:d.sourceName,sceneItemEnabled:true,sceneItemId:++id});return{sceneItemId:id};
 case 'CreateInput':settings.set(d.inputName,d.inputSettings);items.push({sourceName:d.inputName,sceneItemEnabled:d.sceneItemEnabled,sceneItemId:++id});return{sceneItemId:id};
 case 'GetInputPropertiesListPropertyItems':assert.equal(d.propertyName,'window');return{propertyItems:[{itemName:'Synthetic game',itemValue:'test:class:game.exe',itemEnabled:true}]};
 case 'SetInputSettings':settings.set(d.inputName,{...settings.get(d.inputName),...d.inputSettings});return{};
 case 'SetSceneItemEnabled':items.find(x=>x.sceneItemId===d.sceneItemId).sceneItemEnabled=d.sceneItemEnabled;return{};
 case 'GetInputSettings':return{inputSettings:settings.get(d.inputName)};case 'SetSceneItemTransform':transforms.set(d.sceneItemId,d.sceneItemTransform);return{};case 'GetSceneItemTransform':return{sceneItemTransform:transforms.get(d.sceneItemId)};case 'GetSceneItemList':return{sceneItems:items};default:throw Error(t)}}};
 const layout={camera:{x:1320,y:96,w:576,h:324,visible:true},game:{x:24,y:96,w:1280,h:720,visible:true}};
 const result=await createStreamRehearsal(client,'Stream','http://127.0.0.1:4180/overlay',layout,async items=>items[0]);
 assert.equal(result.media.gameName,'Stream — Game');assert.equal(settings.get('Stream — Game').window,'test:class:game.exe');assert.equal(settings.get('Stream — Game').capture_audio,false);assert.equal(settings.get('Stream — Desktop audio').device_id,'default');assert.equal(items.at(-1).sourceName,'Stream — KappaDex Overlay');assert.ok(!calls.includes('StartStream'));assert.ok(!calls.includes('SetCurrentProgramScene'));
});
test('mixer reads scoped audio and verifies confirmed idle writes',async()=>{
 let volume=.7,muted=false,active=false;const calls=[];
 const client={request:async(t,d={})=>{calls.push(t);switch(t){case 'GetInputList':return{inputs:[{inputName:'Mic',inputKind:'wasapi_input_capture',inputUuid:'m'},{inputName:'Other',inputKind:'wasapi_output_capture'}]};case 'GetSpecialInputs':return{mic1:'Mic'};case 'GetCurrentProgramScene':return{sceneName:'Test'};case 'GetSceneCollectionList':return{currentSceneCollectionName:'Collection'};case 'GetSceneItemList':return{sceneItems:[]};case 'GetInputVolume':return{inputVolumeMul:volume};case 'GetInputMute':return{inputMuted:muted};case 'GetStreamStatus':return{outputActive:active};case 'GetRecordStatus':return{outputActive:false};case 'SetInputVolume':volume=d.inputVolumeMul;return{};case 'SetInputMute':muted=d.inputMuted;return{};default:throw Error(t)}}};
 const snap=await readMixer(client);assert.equal(snap.rows.length,1);assert.equal(snap.rows[0].name,'Mic');assert.equal(await writeMixer(client,snap,snap.rows[0],{key:'volume',value:.4}),.4);assert.equal(await writeMixer(client,snap,snap.rows[0],{key:'muted',value:true}),true);active=true;await assert.rejects(writeMixer(client,snap,snap.rows[0],{key:'volume',value:.5}),/Stop streaming/);assert.equal(volume,.4);
});

test('HDMI rehearsal selects a native capture card and verifies overlay without starting output',async()=>{
 const calls=[],items=[],transforms=new Map(),settings=new Map();let id=0;
 const client={request:async(t,d={})=>{calls.push(t);switch(t){
 case 'GetStreamStatus':case 'GetRecordStatus':return{outputActive:false};case 'GetVideoSettings':return{baseWidth:1920,baseHeight:1080};
 case 'GetInputKindList':return{inputKinds:['browser_source','dshow_input']};
 case 'GetInputList':return{inputs:[{inputName:'Webcam',inputKind:'dshow_input'}]};case 'GetSceneList':return{scenes:[]};case 'CreateScene':return{};
 case 'CreateInput':settings.set(d.inputName,d.inputSettings);items.push({sourceName:d.inputName,sceneItemEnabled:d.sceneItemEnabled,sceneItemId:++id});return{sceneItemId:id};
 case 'GetInputPropertiesListPropertyItems':assert.equal(d.propertyName,'video_device_id');return{propertyItems:[{itemName:'USB HDMI',itemValue:'synthetic-card',itemEnabled:true},{itemName:'Webcam',itemValue:'synthetic-camera',itemEnabled:true}]};
 case 'SetInputSettings':settings.set(d.inputName,{...settings.get(d.inputName),...d.inputSettings});return{};
 case 'SetSceneItemEnabled':items.find(x=>x.sceneItemId===d.sceneItemId).sceneItemEnabled=d.sceneItemEnabled;return{};
 case 'GetInputSettings':return{inputSettings:settings.get(d.inputName)};case 'SetSceneItemTransform':transforms.set(d.sceneItemId,d.sceneItemTransform);return{};case 'GetSceneItemTransform':return{sceneItemTransform:transforms.get(d.sceneItemId)};case 'GetSceneItemList':return{sceneItems:items};default:throw Error(t)}}};
 const layout={game:{x:24,y:96,w:1280,h:720,visible:true}};
 const result=await createHDMIRehearsal(client,'HDMI','http://127.0.0.1:4180/overlay',layout,async(items,label)=>label==='Select HDMI game source'?items.find(x=>x.value===''):items.find(x=>x.value==='synthetic-card'));
 assert.equal(result.media.gameName,'HDMI — HDMI');assert.equal(settings.get('HDMI — HDMI').video_device_id,'synthetic-card');assert.equal(items.at(-1).sourceName,'HDMI — KappaDex Overlay');assert.ok(!calls.includes('StartStream'));assert.ok(!calls.includes('SetCurrentProgramScene'));
});
