import test from 'node:test';
import assert from 'node:assert/strict';
import {compareAudioDevices,watchAudioDeviceChanges} from '../public/capture.mjs';
import {preferredMediaSelection} from '../public/media.mjs';
import {programStartWarnings,normalizeProgramPreflight} from '../public/local-output.mjs';
import {sanitizeDebugState} from '../public/diagnostics.mjs';
const d=(kind,deviceId,groupId,label=deviceId)=>({kind,deviceId,groupId,label});
const original=[d('audioinput','default','mic','Default microphone'),d('audioinput','private-mic','mic'),d('audiooutput','default','speaker','Default speaker'),d('audiooutput','private-speaker','speaker')];
const hotplug=[...original.filter(x=>x.deviceId!=='default'),d('audioinput','default','controller'),d('audiooutput','default','controller'),d('audioinput','private-controller-in','controller'),d('audiooutput','private-controller-out','controller')];
test('default alias remains default but its underlying controller endpoint changed',()=>{
 const result=compareAudioDevices(original,hotplug,{mic:'private-mic'});
 assert.equal(result.defaultInputChanged,true);assert.equal(result.defaultOutputChanged,true);assert.equal(result.selectedMicMissing,false);assert.equal(result.changed,true);
 assert.equal(JSON.stringify(result).includes('private-'),false);
});
test('removed chosen input is independently identified and no default selection is substituted',()=>{
 const removed=hotplug.filter(x=>x.deviceId!=='private-mic');
 assert.equal(compareAudioDevices(hotplug,removed,{mic:'private-mic',game:'private-mic'}).selectedCaptureMissing,true);
 assert.deepEqual(preferredMediaSelection(removed,{kind:'audioinput',requested:'private-mic',explicit:true,saved:'private-controller-in'}),{value:'private-mic',available:false});
 assert.deepEqual(preferredMediaSelection(removed,{kind:'audioinput',requested:'',explicit:true,saved:'private-controller-in'}),{value:'',available:true});
 assert.deepEqual(preferredMediaSelection(removed,{kind:'audioinput',active:'default'}),{value:'',available:true});
});
test('video-only changes with observable endpoints do not raise audio warning; hidden aliases marked uncertain',()=>{
 assert.equal(compareAudioDevices(original,[...original,d('videoinput','cam','cam')]).changed,false);
 const hidden=original.filter(x=>x.deviceId!=='default');
 assert.equal(compareAudioDevices(hidden,hidden).unverified,true);
});
test('device monitor is read-only, initial baseline silent and stops observing on cleanup',async()=>{
 class Devices extends EventTarget{
  rows=original;
  async enumerateDevices(){return this.rows}
  getUserMedia(){throw Error('Must never start capture')}
 }
 const devices=new Devices(),notices=[];
 const flush=()=>new Promise(r=>setTimeout(r,5));
 const stop=watchAudioDeviceChanges({devices,selected:()=>({mic:'private-mic'}),notify:d=>notices.push(d)});
 await flush();assert.equal(notices.length,0);devices.rows=hotplug;devices.dispatchEvent(new Event('devicechange'));await flush();
 assert.equal(notices.length,1);assert.equal(notices[0].defaultOutputChanged,true);
 stop();devices.rows=original;devices.dispatchEvent(new Event('devicechange'));await flush();assert.equal(notices.length,1);
});
test('game signal cannot hide muted or quiet commentary and device warning is explicit',()=>{
 const game={state:'signal',level:.8};
 for(const mic of [{state:'muted',level:1},{state:'quiet',level:0},{state:'missing'}])assert.match(programStartWarnings({game,mic,route:'windows'},{gameConnected:true})[0],/microphone/i);
 const live={game,mic:{state:'signal',level:.6},route:'windows'};
 assert.deepEqual(programStartWarnings(live,{gameConnected:true}),[]);
 assert.deepEqual(programStartWarnings({game,mic:{state:'muted'}},{holding:true,gameConnected:true}),[]);
 assert.match(programStartWarnings({...live,deviceChanged:true},{holding:true})[0],/Audio devices changed/);
 assert.equal(normalizeProgramPreflight({...live,deviceChanged:'private-controller-in'}).deviceChanged,undefined);
});
test('audio diagnostics intentionally exclude names, labels and device IDs',()=>{
 const safe=sanitizeDebugState('audioDevices',{changes:1,unacknowledged:true,defaultInputChanged:true,deviceId:'private-mic',label:'private-controller',groupId:'private-group',endpoint:'private-output'});
 assert.deepEqual(safe,{changes:1,unacknowledged:true,defaultInputChanged:true});
});
