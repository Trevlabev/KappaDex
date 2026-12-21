import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,cleanState,onAir} from '../public/model.mjs';
import {linkedIndividualId,recordRuntimeAcquisitions,presentationKind} from '../public/gameplay-delivery.mjs';
import {createDeliveryJournal} from '../public/program-live-state.mjs';
const example={id:'14829312-1931-8e11-a301-41ac129cc817',kind:'caught',name:'Synthetic',at:1000,deliveryVersion:1};
const pub={instance:'first',revision:12,state:{...defaults(),linkEvidence:{members:[{id:'first-owned-individual'}]}}};
test('producer-only actions never inherit the default caught kind',()=>{
 for(const kind of ['throw','breakout','capture-success','battle-start','battle-end','encounter-end','released','storage-move','unknown'])assert.equal(presentationKind({kind}),null);
 assert.equal(presentationKind({kind:'encounter',shiny:true}),'shiny');
 assert.equal(presentationKind({kind:'storage-move',instanceId:'p',from:[-1,1],to:[0,1]}),'deposited');
});
test('one durable event per individual, direct receipts supersede inference without publication',()=>{
 const a=linkedIndividualId('01'.repeat(32)),b=linkedIndividualId('03'.repeat(32));assert.notEqual(a,b);
 const rows=[{memberId:a,name:'Synthetic',at:1000},{memberId:b,name:'Synthetic',at:1000,confirmed:true}];
 let {next,eligible}=recordRuntimeAcquisitions(defaults(),rows,{delivery:true,now:1000});assert.equal(eligible.length,2);assert.equal(next.adventureEvents.length,2);
 ({next,eligible}=recordRuntimeAcquisitions(next,[{...rows[0],confirmed:true}],{delivery:true,now:1001}));
 assert.equal(next.adventureEvents.length,2);assert.ok(next.adventureEvents.every(e=>e.runtimeAcquisition==='direct'));
 assert.equal(onAir(cleanState(next)).adventureEvents,undefined);
 const privateOnly=recordRuntimeAcquisitions(defaults(),rows,{now:1000}).next;
 assert.deepEqual(recordRuntimeAcquisitions(privateOnly,rows,{delivery:true,now:1000}).eligible,[]);
});
test('recovery retains pending work across revisions and restart, never replays acknowledged output',()=>{
 let t=1000;const first=createDeliveryJournal(()=>t), second=createDeliveryJournal(()=>t);
 assert.equal(first.admit(pub,example).delivery,'admitted');
 second.restore(JSON.parse(JSON.stringify(first.snapshot())));
 const restart={...pub,revision:13,instance:'restarted'};
 t=9000;assert.equal(second.live(restart).length,1);
 assert.equal(second.acknowledge(restart,example.id,'program').status,200);
 assert.deepEqual(second.live(restart)[0].rendered,['program']);
 assert.equal(second.admit(restart,example).delivery,'rendered');
 assert.equal(second.acknowledge(restart,example.id,'overlay').status,200);
 assert.deepEqual(second.live(restart),[]);
 assert.equal(second.acknowledge(restart,example.id,'program').changed,false);
 assert.equal(second.admit({...restart,state:{...pub.state,title:'Another Adventure'}},example).accepted,false);
});
