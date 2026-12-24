// Synthetic controller integration. Real parser, reconciliation and private draft transaction;
// DOM, file-picker, native IPC and persistence adapters are isolated doubles.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mountRejuvPanel,observedTransferPreviewKind,reviewedTransferEffect} from '../public/rejuv-panel.mjs';
import {observeRejuvSave} from '../public/rejuv-link.mjs';
import {defaults,cleanState,cleanCatchEvent,projectFingerprint} from '../public/model.mjs';
import {persistRejuvDraft} from '../public/rejuv-intelligence.mjs';
import {createLinkDraftTransaction} from '../public/link-draft-transaction.mjs';
const fixture=readFileSync(new URL('./rejuv-convergence.test.mjs',import.meta.url),'utf8');
const bytes=name=>Buffer.from(fixture.match(new RegExp(`const ${name}=Buffer\\.from\\('([^']+)'`))[1],'base64');
const first=bytes('first'), advanced=bytes('advanced'), wrong=bytes('wrongVersion');
class Element {
 constructor(tag,ids){this.tag=tag;this.ids=ids;this.children=[];this.value='';this.checked=false;this.disabled=false;this.open=false;this.textContent='';this.listeners={};}
 setAttribute(k,v){this[k]=v;if(k==='id')this.ids.set(v,this)}
 append(...children){for(const c of children){if(this.tag==='select'&&this.children.length===0)this.value=c.value;this.children.push(c)}}
 replaceChildren(...children){this.children=[];this.append(...children)}
 addEventListener(k,f){this.listeners[k]=f}
 removeAttribute(k){delete this[k]}
 pause(){this.paused=true}
 load(){}
}
async function harness(t,{native=true,ack='acknowledged',readPrivateMotion=null,queueReviewedTransfer=null,beginAutoCatch=null,publishAutoCatch=null}={}){
 const ids=new Map(),timers=new Map(),events=[];let i=0,chosen=first,mod=1,transform=o=>o,failWrite=false,failReady=false,readStatus=null,ackStatus=ack,ackWait=null,acceptedDigest=null,seq=0,stopCount=0,previewWait=null,workerCount=0,previewTicket=null;
 const globals={document:globalThis.document,window:globalThis.window,confirm:globalThis.confirm,showOpenFilePicker:globalThis.showOpenFilePicker,Worker:globalThis.Worker,setInterval:globalThis.setInterval,clearInterval:globalThis.clearInterval,localStorage:globalThis.localStorage};
 t.after(()=>{for(const [k,v] of Object.entries(globals)){if(v===undefined)delete globalThis[k];else globalThis[k]=v}});
 globalThis.document={createElement:tag=>new Element(tag,ids)};globalThis.window={addEventListener(){}};globalThis.confirm=()=>true;
 globalThis.setInterval=fn=>{timers.set(++i,fn);return i};globalThis.clearInterval=id=>timers.delete(id);
 globalThis.showOpenFilePicker=async()=>[{getFile:async()=>({size:chosen.length,lastModified:mod,arrayBuffer:async()=>Uint8Array.from(chosen).buffer})}];
 const prefs=new Map();globalThis.localStorage={getItem:k=>prefs.get(k)??null,setItem:(k,v)=>prefs.set(k,v),removeItem:k=>prefs.delete(k)};
 globalThis.Worker=class {postMessage({bytes,key}){workerCount++;observeRejuvSave(new Uint8Array(bytes),key).then(value=>this.onmessage({data:{ok:true,value:transform(value)}}),e=>this.onmessage({data:{ok:false,error:e.message}}))}terminate(){}};
 const live=cleanState(defaults());let draft=structuredClone(live);const fingerprint=projectFingerprint(live);const revision=1;let pendingCatchIds=[];const initial=()=>({draft,baseRevision:revision,dirty:JSON.stringify(draft)!==JSON.stringify(live),baseFingerprint:fingerprint,pendingCatchIds});let raw=JSON.stringify(initial());const originalPublic=JSON.stringify(live);
 const store={rawDraft:()=>raw,saveDraft:r=>{events.push('persist');if(failWrite)throw Error('synthetic storage failure');raw=JSON.stringify(r)},recoveryBlocked:()=>false};
 const tx=createLinkDraftTransaction({store,retainPendingEffects:true,readContext:()=>({draft,live,base:revision,revision,baseFingerprint:fingerprint,liveFingerprint:fingerprint,pendingCatchIds}),canWrite:()=>!failReady,plan:(_s,next)=>({next}),persist:persistRejuvDraft,install:r=>{events.push('install');draft=r.draft}});
 const adapter={select:async()=>({status:'selected'}),remember:async()=>({status:'remembered'}),preview:async hex=>{events.push('preview');if(previewWait)await previewWait;if(readStatus)return {status:readStatus};const digest=String(mod);if(digest===acceptedDigest)return {status:'unchanged'};previewTicket=crypto.randomUUID();const o=await observeRejuvSave(chosen,Uint8Array.from(hex.match(/../g),x=>parseInt(x,16)));return {status:'preview',digest,ticket:previewTicket,observation:transform(o)}},acknowledge:async ticket=>{assert.equal(ticket,previewTicket);events.push('ack');if(ackWait)await ackWait;if(ackStatus==='acknowledged')acceptedDigest=String(mod);return {status:ackStatus}},stop:async()=>{events.push('stop');stopCount++;return {status:'stopped'}}};
 const panel=mountRejuvPanel({root:new Element('root',ids),nativeLink:native?adapter:null,readPrivateMotion,queueReviewedTransfer,beginAutoCatch,publishAutoCatch,getDraft:()=>draft,canWrite:()=>!failReady,getReviewContext:()=>tx.getContext(),onBootstrap:(next,{expectedContext}={})=>tx.commitDraft(next,{expectedContext})});
 const el=id=>ids.get('kd-link-'+id);const wait=async pred=>{for(let n=0;n<200;n++){if(pred())return;await new Promise(r=>setTimeout(r,10))}throw Error('timeout: '+el('status').textContent)};
 const start=async()=>{if(native){el('native-watch').onclick();await wait(()=>timers.size>0)}else await el('watch').onclick();await wait(()=>el('auto').checked)};
 let pendingTick=Promise.resolve();
 const tick=async()=>{pendingTick=Promise.all([...timers.values()].map(f=>f()));if(ackWait){await wait(()=>events.includes('ack'));return}await pendingTick;};
 const apply=async()=>{assert.equal(el('auto').checked,true);assert.equal(draft.party[0].name,'SYNTHETIC');assert.equal(draft.linkEvidence.history.length,1)};
 const arm=()=>{assert.equal(el('auto').disabled,false);el('auto').checked=true;el('auto').onchange();assert.equal(el('auto').checked,true)};
 const change=(b=advanced,fn=o=>o)=>{chosen=b;mod++;transform=fn};
 const state=()=>JSON.parse(raw).draft;
 const privateOnly=()=>{assert.equal(JSON.stringify(live),originalPublic);assert.deepEqual(state().catchBatch,live.catchBatch);assert.deepEqual(state().catchEvent,live.catchEvent);assert.equal(state().shiny,live.shiny)};
 return {el,ids,events,timers,start,tick,apply,arm,change,state,privateOnly,getEnvelope:()=>JSON.parse(raw),queue:event=>{draft={...draft,catchEvent:event,catchBatch:[event]};pendingCatchIds=[event.id];raw=JSON.stringify(initial());},settled:()=>pendingTick,get stops(){return stopCount},get workers(){return workerCount},set readStatus(v){readStatus=v},set failWrite(v){failWrite=v},set failReady(v){failReady=v},set ackStatus(v){ackStatus=v},set ackWait(v){ackWait=v},set previewWait(v){previewWait=v},wait};
}
test('native save selection enables auto-sync uses actual parser and guarded save before ACK, preserves ID and public state',async t=>{const h=await harness(t);await h.start();assert.equal(h.el('auto').checked,true);await h.apply();const id=h.state().party[0].instanceId;h.arm();h.events.length=0;h.change();await h.tick();assert.deepEqual(h.events,['preview','persist','install','ack']);assert.equal(h.state().party[0].level,'6');assert.equal(h.state().party[0].instanceId,id);assert.equal(h.state().linkEvidence.history.length,2);h.privateOnly();h.events.length=0;await h.tick();assert.deepEqual(h.events,['preview']);assert.equal(h.state().linkEvidence.history.length,2)});
test('native respects an explicit pause; re-enabling does not replay an already observed digest',async t=>{const h=await harness(t);await h.start();await h.apply();h.el('auto').checked=false;h.el('auto').onchange();h.change();await h.tick();assert.equal(h.state().party[0].level,'5');h.arm();await h.tick();assert.equal(h.state().party[0].level,'5');h.privateOnly()});
for(const [name,mut] of [['unknown identity',o=>({...o,party:o.party.map((p,i)=>i===0?{...p,identity:'f'.repeat(64)}:p)})],['missing individual',o=>({...o,storage:[]})],['stale count',o=>({...o,saveCount:1})],['wrong source',o=>({...o,trainerIdentity:'a'.repeat(64)})]])test('native pauses on '+name+' without persist or ACK',async t=>{const h=await harness(t);await h.start();await h.apply();h.arm();const before=h.state();h.events.length=0;h.change(advanced,mut);await h.tick();await h.wait(()=>h.el('auto').checked===false);assert.equal(h.el('auto').checked,false);assert.match(h.el('status').textContent,/Auto-sync paused/);assert.deepEqual(h.state(),before);assert.deepEqual(h.events,['preview']);h.privateOnly()});
test('native storage failure halts before acknowledgement',async t=>{const h=await harness(t);await h.start();await h.apply();h.arm();const before=h.state();h.events.length=0;h.failWrite=true;h.change();await h.tick();assert.equal(h.el('auto').checked,false);assert.deepEqual(h.events,['preview','persist','stop']);assert.deepEqual(h.state(),before);assert.equal(h.timers.size,0);h.privateOnly()});
test('native acknowledgement failure retains committed state, disarms and halts',async t=>{const h=await harness(t);await h.start();await h.apply();h.arm();h.events.length=0;h.ackStatus='rejected';h.change();await h.tick();assert.deepEqual(h.events,['preview','persist','install','ack','stop']);assert.equal(h.state().party[0].level,'6');assert.equal(h.el('auto').checked,false);assert.equal(h.timers.size,0);assert.match(h.el('status').textContent,/acknowledgement unavailable/);h.privateOnly()});
test('native unsafe read disarms, transient unstable does not write',async t=>{const h=await harness(t);await h.start();await h.apply();h.arm();h.readStatus='unstable';await h.tick();assert.equal(h.el('auto').checked,true);h.readStatus='rejected';await h.tick();assert.equal(h.el('auto').checked,false);assert.equal(h.state().linkEvidence.history.length,1);h.privateOnly()});
test('native stop during ACK preserves stopped status and committed private state',async t=>{const h=await harness(t);await h.start();await h.apply();h.arm();h.events.length=0;let release;h.ackWait=new Promise(r=>release=r);h.change();await h.tick();assert.ok(h.events.includes('ack'));h.el('stop').onclick();release();await h.settled();assert.match(h.el('status').textContent,/Watching stopped/);assert.equal(h.el('auto').checked,false);assert.equal(h.el('auto').disabled,true);assert.equal(h.state().party[0].level,'6');h.privateOnly()});
test('browser save selection uses same guarded private commit; Stop is reachable',async t=>{const h=await harness(t,{native:false});await h.start();assert.equal(h.el('stop').disabled,false);await h.apply();h.arm();h.events.length=0;h.change();await h.tick();assert.deepEqual(h.events,['persist','install']);assert.equal(h.state().party[0].level,'6');assert.equal(h.state().linkEvidence.history.length,2);h.el('stop').onclick();assert.equal(h.el('auto').checked,false);assert.equal(h.el('auto').disabled,true);assert.equal(h.timers.size,0);h.privateOnly()});
test('browser unsupported saved version disarms without changing accepted draft',async t=>{const h=await harness(t,{native:false});await h.start();await h.apply();h.arm();const before=h.state();h.events.length=0;h.change(wrong);await h.tick();assert.equal(h.el('auto').checked,false);assert.match(h.el('status').textContent,/Unverified save version/);assert.deepEqual(h.state(),before);assert.deepEqual(h.events,[]);h.privateOnly()});
test('private receipt follows commit and records same-box cell changes',async t=>{
 const h=await harness(t);await h.start();await h.apply();h.arm();
 const receipt=h.el('receipt');assert.equal(receipt.children.length,0);
 const before=h.state(),id=before.pc[0].instanceId,slot=before.pcBoxes.cells[id],target=(slot+1)%30;
 h.change(advanced,o=>{o.storage[0].slot=target;return o});await h.tick();
 const s=h.state(),e=s.adventureEvents.findLast(x=>x.pokemonId===id);
 assert.equal(s.pcBoxes.cells[id],target,h.el('status').textContent);
 assert.ok(e.previousPlacement.endsWith('slot '+(slot+1)));
 assert.ok(e.observedPlacement.endsWith('slot '+(target+1)));
 assert.match(receipt.children[0].textContent,/Private save/);
 await h.el('stop').onclick();assert.equal(receipt.children.length,0);h.privateOnly();
});

test('receipt motion classification never infers captures, evolution, or same-region swaps',()=>{
 const e={kind:'link-observed',pokemonId:'individual',previousName:'Fixture',previousPlacement:'Party 1',observedPlacement:'Box 50 · slot 30'};
 assert.equal(observedTransferPreviewKind(e),'deposited');assert.equal(observedTransferPreviewKind({...e,previousPlacement:e.observedPlacement,observedPlacement:e.previousPlacement}),'withdrawn');
 for(const variant of [{previousName:''},{kind:'caught'},{previousPlacement:'Archived record'},{previousPlacement:'Party 7'},{observedPlacement:'Box 51 · slot 30'},{observedPlacement:'Party 2'},{previousPlacement:'Box 1 · slot 1'}])assert.equal(observedTransferPreviewKind({...e,...variant}),null);
});
test('committed linked party-to-PC observation offers explicit private clip read, never a broadcast write',async t=>{
 const calls=[];const h=await harness(t,{readPrivateMotion:async kind=>{calls.push(kind);return null}});await h.start();await h.apply();h.arm();
 h.change(advanced,o=>{const member=o.party.shift();member.box=0;member.slot=(o.storage[0].slot+1)%30;o.storage.push(member);return o});await h.tick();
 const receipt=h.el('receipt');const panel=receipt.children.find(x=>x.class==='kd-link-motion-preview');assert.ok(panel,h.el('status').textContent);const button=panel.children.find(x=>x.tag==='button'&&x.textContent.includes('Preview PC deposit'));assert.ok(button);assert.deepEqual(calls,[]);const state=h.state();await button.onclick();assert.deepEqual(calls,['deposited']);assert.match(panel.children[0].textContent,/No local clip installed/);assert.deepEqual(h.state(),state);h.privateOnly();
});

test('private linked transfer clip URL is revoked on Stop and stale reads cannot attach media',async t=>{
 const clip=new Blob([Uint8Array.from([26,69,223,163,0,1,2,3])],{type:'video/webm'});let release=null,wait=false;
 const h=await harness(t,{readPrivateMotion:async()=>wait?new Promise(r=>release=r):clip});await h.start();await h.apply();h.arm();
 h.change(advanced,o=>{const member=o.party.shift();member.box=0;member.slot=(o.storage[0].slot+1)%30;o.storage.push(member);return o});await h.tick();
 const panel=h.el('receipt').children.find(x=>x.class==='kd-link-motion-preview'),action=panel.children.find(x=>x.tag==='button'&&x.textContent.includes('Preview PC deposit')),player=panel.children[1];const before=h.state();
 await action.onclick();const v=player.children[0],url=v.src;assert.equal(v.tag,'video');assert.equal(v.muted,true);assert.equal(v.controls,'');assert.equal(v.preload,'metadata');assert.equal(v.autoplay,undefined);assert.deepEqual(new Uint8Array(await (await fetch(url)).arrayBuffer()),new Uint8Array(await clip.arrayBuffer()));
 wait=true;const pending=action.onclick();assert.equal(player.children.length,0);await assert.rejects(fetch(url));assert.equal(v.paused,true);h.el('stop').onclick();release(clip);await pending;assert.equal(player.children.length,0);assert.equal(h.el('receipt').children.length,0);assert.deepEqual(h.state(),before);h.privateOnly();
});


test('reviewed transfer stages only on explicit click after commit; stopped receipt and repeat click cannot replay',async t=>{
 const calls=[];const h=await harness(t,{readPrivateMotion:async()=>null,queueReviewedTransfer:e=>{calls.push(e);return true}});await h.start();await h.apply();h.arm();
 h.change(advanced,o=>{const member=o.party.shift();member.box=0;member.slot=(o.storage[0].slot+1)%30;o.storage.push(member);return o});await h.tick();
 const panel=h.el('receipt').children.find(x=>x.class==='kd-link-motion-preview'),button=panel.children.find(x=>x.tag==='button'&&x.textContent.includes('Queue observed transfer'));assert.ok(button,h.el('status').textContent);const before=h.state();assert.equal(calls.length,0);
 globalThis.confirm=()=>false;button.onclick();assert.equal(calls.length,0);globalThis.confirm=()=>true;button.onclick();assert.equal(calls.length,1);assert.equal(button.disabled,true);assert.equal(reviewedTransferEffect(before,calls[0]).kind,'deposited');button.onclick();assert.equal(calls.length,1);h.el('stop').onclick();button.disabled=false;button.onclick();assert.equal(calls.length,1);assert.deepEqual(h.state(),before);h.privateOnly();
});
test('reviewed transfer rejects expired, mismatched, duplicate or superseded records and unrelated observations',()=>{
 const now=Date.now(),id=crypto.randomUUID(),e={id:crypto.randomUUID(),kind:'link-observed',pokemonId:id,name:'Fixture',shiny:false,previousName:'Fixture',previousPlacement:'Party 1',observedPlacement:'Box 1 · slot 2',at:new Date(now).toISOString()};
 const state={party:[],pc:[{instanceId:id,name:'Fixture',shiny:false}],pcBoxes:{placements:{[id]:0},cells:{[id]:1}},adventureEvents:[e]};assert.equal(reviewedTransferEffect(state,e,now).id,e.id);assert.equal(reviewedTransferEffect(state,e,now+120001),null);assert.equal(reviewedTransferEffect(state,e,now-1),null);assert.equal(reviewedTransferEffect(state,{...e,name:'Changed'},now),null);assert.equal(reviewedTransferEffect({...state,pc:[...state.pc,...state.pc]},e,now),null);assert.equal(reviewedTransferEffect({...state,adventureEvents:[e,{...e,id:crypto.randomUUID()}]},e,now),null);assert.equal(reviewedTransferEffect({...state,pcBoxes:{placements:{[id]:0},cells:{[id]:2}}},e,now),null);assert.equal(reviewedTransferEffect(null,e,now),null);
});

// KD-A03/A04: actual controller + parser + guarded transaction; synthetic adapters.
for(const native of [true,false])test((native?'Native':'Browser')+' stages mixed new observation and transfer, then shows only committed transfer motion',async t=>{
 const calls=[];const h=await harness(t,{native,readPrivateMotion:async()=>null,queueReviewedTransfer:e=>{calls.push(e);return true}});await h.start();await h.apply();h.arm();const before=h.state();h.events.length=0;
 h.change(advanced,o=>{const member=o.party.shift();const newcomer={...member,identity:'f'.repeat(64),slot:0,box:null};member.box=0;member.slot=1;o.storage.push(member);o.party.unshift(newcomer);o.saveCount++;return o});await h.tick();
 assert.equal(h.el('auto').checked,true);assert.deepEqual(h.state(),before);assert.equal(h.el('stage-new').disabled,false);
 h.el('stage-new').onclick();assert.match(h.el('status').textContent,/1 new observations prepared/);assert.deepEqual(h.state(),before);assert.equal(h.el('stage-new').disabled,true);assert.equal(calls.length,0);
 globalThis.confirm=()=>false;await h.el('reconcile').onclick();assert.deepEqual(h.state(),before);assert.equal(calls.length,0);
 globalThis.confirm=()=>true;await h.el('reconcile').onclick();const accepted=h.state();assert.equal(accepted.linkEvidence.history.length,2);assert.equal(accepted.pc.find(p=>p.instanceId===before.party[0].instanceId).name,before.party[0].name);assert.notEqual(accepted.party[0].instanceId,before.party[0].instanceId);
 assert.equal(accepted.adventureEvents.filter(e=>e.pokemonId===accepted.party[0].instanceId&&e.kind==='link-observed').length,1);assert.equal(calls.length,0);h.privateOnly();
 const receipt=h.el('receipt');assert.ok(receipt.children.some(r=>r.children?.some(x=>x.textContent.includes('acquisition method and gameplay time unknown'))));
 const motion=receipt.children.find(x=>x.class==='kd-link-motion-preview');assert.ok(motion);const queue=motion.children.filter(x=>x.tag==='button'&&x.textContent.includes('Queue observed transfer'));assert.equal(queue.length,1);queue[0].onclick();assert.equal(calls.length,1);assert.equal(calls[0].pokemonId,before.party[0].instanceId);assert.equal(reviewedTransferEffect(accepted,calls[0]).kind,'deposited');
 await h.tick();assert.equal(h.state().linkEvidence.history.length,2);h.privateOnly();
});
test('Manual review acknowledgement failure does not render a stale motion receipt',async t=>{
 const h=await harness(t,{readPrivateMotion:async()=>null});await h.start();await h.apply();h.el('auto').checked=false;h.el('auto').onchange();h.change(advanced,o=>{const member=o.party.shift();member.box=0;member.slot=1;o.storage.push(member);return o});await h.tick();h.ackStatus='rejected';await h.el('reconcile').onclick();assert.equal(h.state().linkEvidence.history.length,2);assert.match(h.el('status').textContent,/acknowledgement unavailable/);assert.equal(h.el('receipt').children.length,0);h.privateOnly();
});

test('watched import enables synchronization directly; a temporarily busy draft retries the same save without guessing',async t=>{
 const h=await harness(t);await h.start();
 await h.apply();assert.equal(h.el('auto').checked,true);
 assert.equal(h.state().party[0].level,'5');
 h.change();h.failReady=true;await h.tick();
 assert.equal(h.el('auto').checked,true);assert.match(h.el('status').textContent,/waiting for the draft/i);
 assert.equal(h.state().party[0].level,'5');
 h.failReady=false;await h.tick();
 assert.equal(h.state().party[0].level,'6');h.privateOnly();
});
test('native transient unavailable save does not disarm an already authorized watch',async t=>{
 const h=await harness(t);await h.start();await h.apply();
 h.readStatus='unavailable';await h.tick();
 assert.equal(h.el('auto').checked,true);assert.equal(h.state().party[0].level,'5');
 h.readStatus=null;h.change();await h.tick();
 assert.equal(h.state().party[0].level,'6');h.privateOnly();
});
test('Windows watch keeps 12 collisions and a newcomer pending through independent saves',async t=>{
 const h=await harness(t);
 const transform=(saveCount,total,level)=>o=>{
  const rows=Array.from({length:total},(_,i)=>({...o.party[0],identity:(i>=939&&i<945?i-920:i+1).toString(16).padStart(64,'0'),slot:i<6?i:(i-6)%30,box:i<6?null:Math.floor((i-6)/30),level:i===0?level:5}));
  return {...o,version:'14.0.27',saveCount,party:rows.slice(0,6),storage:rows.slice(6)};
 };
 h.change(first,transform(2975,945,5));await h.start();await h.apply();h.arm();
 for(const n of [2977,2978]){
  h.events.length=0;h.change(advanced,transform(n,946,n-2970));await h.tick();
  assert.equal(h.el('auto').checked,true,h.el('status').textContent);
  assert.equal(h.state().party[0].level,String(n-2970));
  assert.equal(h.state().pc.length,939);assert.deepEqual(h.events,['preview','persist','install']);
  assert.equal(h.state().linkEvidence.history.length,1);
 }
 h.el('stage-new').onclick();await h.el('reconcile').onclick();
 assert.equal(h.state().pc.length,940);assert.equal(h.events.at(-1),'ack');
 h.change(advanced,transform(2979,946,9));await h.tick();
 assert.equal(h.state().party[0].level,'9');assert.equal(h.state().linkEvidence.history.length,3);h.privateOnly();
});

test('Sync On adds a clear saved catch and passes it to overlay only after private persistence and acknowledgement',async t=>{
 let deliveries=0;
 const h=await harness(t,{beginAutoCatch:()=>({revision:1}),publishAutoCatch:async(permit,accepted,ids,consent)=>{
  assert.equal(permit.revision,1);assert.equal(ids.length,1);assert.equal(consent(),true);
  assert.match(h.events.join(','),/persist,install,ack$/);
  assert.ok(accepted.adventureEvents.some(e=>e.id===ids[0]&&e.assumedCaught));
  deliveries++;return true;
 }});
 h.change(first,o=>({...o,version:'14.0.27',saveCount:2979}));
 await h.start();await h.apply();h.arm();
 const old=h.state().party[0].instanceId, priorCount=h.state().pc.length;
 h.change(advanced,o=>({...o,version:'14.0.27',saveCount:2980,storage:[...o.storage,{...o.storage[0],identity:'a'.repeat(64),nickname:'New synthetic',slot:1}]}));
 h.events.length=0;await h.tick();
 assert.deepEqual(h.events,['preview','persist','install','ack']);
 assert.equal(h.state().party[0].instanceId,old);assert.equal(h.state().pc.length,priorCount+1);
 assert.equal(h.state().linkEvidence.history.at(-1).saveCount,2980);
 const runtime=h.ids.get('kd-link-runtime');
 assert.equal(runtime.hidden,false);
 assert.equal(runtime.open,false);
 assert.equal(runtime.children[0].tag,'summary');
 assert.equal(runtime.children[0].textContent,'Live preview without saving');
 assert.equal(deliveries,1);
 h.events.length=0;await h.tick();assert.deepEqual(h.events,['preview']);assert.equal(deliveries,1);
 h.el('stop').onclick();assert.equal(h.el('auto').checked,false);h.privateOnly();
});


test('watched update commits a normal save without consuming, altering, or publishing an existing graphic',async t=>{
 const h=await harness(t);await h.start();await h.apply();h.arm();
 const graphic=cleanCatchEvent({id:crypto.randomUUID(),name:'Existing effect',kind:'caught',at:Date.now(),shiny:false});
 h.queue(graphic);
 h.events.length=0;h.change(advanced);await h.tick();
 assert.deepEqual(h.events,['preview','persist','install','ack']);
 assert.equal(h.state().party[0].level,'6');
 assert.deepEqual(h.state().catchEvent,graphic);
 assert.deepEqual(h.state().catchBatch,[graphic]);
 assert.deepEqual(h.getEnvelope().pendingCatchIds,[graphic.id]);
 h.events.length=0;await h.tick();assert.deepEqual(h.events,['preview']);
 assert.deepEqual(h.getEnvelope().pendingCatchIds,[graphic.id]);
});

test('late browser save picker result cannot revive a disconnected watcher or import a replacement',async t=>{
 const h=await harness(t,{native:false});await h.start();const before=h.state();
 const picker=globalThis.showOpenFilePicker;let release;
 globalThis.showOpenFilePicker=async()=>{await new Promise(r=>release=r);return picker()};
 h.change(advanced);const pending=h.el('watch').onclick();await h.wait(()=>typeof release==='function');
 h.el('stop').onclick();release();await pending;
 assert.equal(h.timers.size,0,'a stale picker must not start a new watcher');
 assert.equal(h.el('auto').checked,false);
 assert.match(h.el('status').textContent,/Watching stopped/);
 assert.deepEqual(h.state(),before,'stale replacement cannot alter the Adventure');
 h.privateOnly();
});
