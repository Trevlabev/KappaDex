const {test}=require('node:test');const assert=require('node:assert/strict');const {EventEmitter}=require('node:events');const fs=require('node:fs/promises');const os=require('node:os');const path=require('node:path');const {readFileSync}=require('node:fs');
const fixture=Buffer.from(readFileSync(path.join(__dirname,'../../standalone/tests/rejuv-convergence.test.mjs'),'utf8').match(/const first=Buffer.from\('([^']+)'/)[1],'base64');
const origin='http://127.0.0.1:4180',key='00'.repeat(32);
async function setup(t,chooser){
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'kd-link-native-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));const file=path.join(dir,'synthetic.rxdata');await fs.writeFile(file,fixture);
 const editor=new EventEmitter();editor.mainFrame={url:origin+'/',routingId:1,processId:2};editor.isDestroyed=()=>false;
 const event={sender:editor,senderFrame:editor.mainFrame};
 const {createNativeObservationBridge}=require('../link-native-observation.cjs');let dialogs=0;
 const bridge=createNativeObservationBridge({origin,getEditor:()=>editor,chooseFile:async()=>{dialogs++;return chooser?await chooser(file):file}});t.after(()=>bridge.dispose());return {bridge,event,editor,file,dialogs:()=>dialogs};
}
test('native dialog selects only the authorized synthetic save; normalized private observation refreshes without file writes',async t=>{const {bridge,event,file,dialogs}=await setup(t);assert.deepEqual(await bridge.select(event),{status:'selected'});assert.equal(dialogs(),1);const result=await bridge.preview(event,key);assert.equal(result.status,'preview');assert.equal(result.observation.version,'14.0.20');assert.equal(result.observation.party.length,2);assert.equal(result.observation.storage.length,1);assert.match(result.digest,/^[a-f0-9]{64}$/);assert.deepEqual(Object.keys(result).sort(),['digest','observation','status','ticket']);assert.doesNotMatch(JSON.stringify(result),/synthetic\.rxdata|personalID|trainerID|123456|987654/);assert.deepEqual(await fs.readFile(file),fixture);const changed=Buffer.from(fixture);changed.write('14.0.24',changed.indexOf('14.0.20'));await fs.writeFile(file,changed);const updated=await bridge.preview(event,key);assert.equal(updated.observation.version,'14.0.24');assert.notEqual(result.digest,updated.digest);assert.deepEqual(await fs.readFile(file),changed);});
test('untrusted frame, renderer path argument, and malformed key cannot open or read a file',async t=>{const {bridge,event,editor,dialogs}=await setup(t);assert.equal((await bridge.select({...event,senderFrame:{...editor.mainFrame,routingId:3}})).status,'denied');assert.equal((await bridge.select({...event,sender:{mainFrame:editor.mainFrame}})).status,'denied');assert.equal((await bridge.select(event,'C:/other.rxdata')).status,'denied');assert.equal(dialogs(),0);await bridge.select(event);assert.equal((await bridge.preview(event,'bad')).status,'denied');assert.equal((await bridge.preview(event,key,'extra')).status,'denied');assert.equal((await bridge.stop({...event,senderFrame:null})).status,'denied');assert.equal((await bridge.preview(event,key)).status,'preview');});
test('stop and navigation revoke pending observations and require new native selection',async t=>{const {bridge,event,editor}=await setup(t);assert.equal((await bridge.select(event)).status,'selected');const pending=bridge.preview(event,key);editor.emit('did-start-navigation');assert.equal((await pending).status,'stopped');assert.equal((await bridge.preview(event,key)).status,'stopped');await bridge.select(event);assert.equal((await bridge.stop(event)).status,'stopped');assert.equal((await bridge.preview(event,key)).status,'stopped');});
test('cancelled or revoked dialog does not leave a usable selection',async t=>{let resolve;const {bridge,event,editor,file}=await setup(t,()=>new Promise(r=>{resolve=r}));const selection=bridge.select(event);editor.emit('render-process-gone');resolve(file);assert.equal((await selection).status,'stopped');assert.equal((await bridge.preview(event,key)).status,'stopped');});
test('corrupt save produces only a bounded status and preserves original file',async t=>{const {bridge,event,file}=await setup(t);await bridge.select(event);const corrupt=Buffer.from([4,8,255]);await fs.writeFile(file,corrupt);assert.deepEqual(await bridge.preview(event,key),{status:'rejected'});assert.deepEqual(await fs.readFile(file),corrupt);});

test('unsupported version and replaced editor frame cannot reuse selection',async t=>{const {bridge,event,editor,file}=await setup(t);assert.equal((await bridge.select(event)).status,'selected');const bad=Buffer.from(fixture);bad.write('14.0.19',bad.indexOf('14.0.20'));await fs.writeFile(file,bad);assert.deepEqual(await bridge.preview(event,key),{status:'rejected'});editor.mainFrame={...editor.mainFrame,routingId:8};assert.equal((await bridge.preview(event,key)).status,'denied');assert.equal((await bridge.preview({sender:editor,senderFrame:editor.mainFrame},key)).status,'stopped');});

test('private commit acknowledgement is single-use, bound to latest preview, and suppresses unchanged reads',async t=>{
 const {bridge,event,file}=await setup(t);await bridge.select(event);
 const first=await bridge.preview(event,key);assert.equal(first.status,'preview');assert.match(first.ticket,/^[a-f0-9-]{36}$/);
 const second=await bridge.preview(event,key);assert.notEqual(second.ticket,first.ticket);
 assert.equal((await bridge.acknowledge(event,first.ticket)).status,'stale');
 assert.equal((await bridge.acknowledge({...event,senderFrame:null},second.ticket)).status,'denied');
 assert.equal((await bridge.acknowledge(event,second.ticket,'extra')).status,'denied');
 assert.equal((await bridge.acknowledge(event,second.ticket)).status,'acknowledged');
 assert.equal((await bridge.acknowledge(event,second.ticket)).status,'stale');
 assert.equal((await bridge.preview(event,key)).status,'unchanged');
 const changed=Buffer.from(fixture);changed.write('14.0.24',changed.indexOf('14.0.20'));await fs.writeFile(file,changed);
 const third=await bridge.preview(event,key);assert.equal(third.status,'preview');assert.notEqual(third.ticket,second.ticket);
 await bridge.stop(event);assert.equal((await bridge.acknowledge(event,third.ticket)).status,'stopped');
});

test('review persists the exact private draft before acknowledging source; failed writes cannot acknowledge',async t=>{
 const {bridge,event}=await setup(t);await bridge.select(event);const preview=await bridge.preview(event,key);
 const {completeNativeReview}=await import('../../standalone/public/rejuv-panel.mjs');
 const {createDesktopDraftStore}=await import('../../standalone/public/platform.mjs');
 const {createLinkDraftTransaction}=await import('../../standalone/public/link-draft-transaction.mjs');
 const {defaults,cleanState,onAir}=await import('../../standalone/public/model.mjs');
 const {bootstrapObservedRoster,bindObservedRoster,attachLinkEvidence,persistRejuvDraft}=await import('../../standalone/public/rejuv-intelligence.mjs');
 const mem=new Map();let fail=false;const storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>{if(fail)throw Error('quota');mem.set(k,v)}};
 const store=createDesktopDraftStore({storage:()=>storage});const live=cleanState(defaults());let draft=structuredClone(live);const original=JSON.stringify(onAir(live));
 store.saveDraft({draft,baseRevision:0,dirty:false,baseFingerprint:'fixture',pendingCatchIds:[]});
 const tx=createLinkDraftTransaction({store,encodeDraft:store.encodeDraft,readContext:()=>({draft,live,base:0,revision:0,baseFingerprint:'fixture',liveFingerprint:'fixture',pendingCatchIds:[]}),canWrite:()=>true,plan:(_s,next)=>({next}),persist:persistRejuvDraft,install:r=>{draft=r.draft}});
 const next=bootstrapObservedRoster(draft,preview.observation),paired=bindObservedRoster(next,preview.observation),proposed=attachLinkEvidence(next,preview.observation,{},paired);
 const context=tx.getContext();const oldRaw=store.rawDraft();let ackCalls=0;
 fail=true;await assert.rejects(completeNativeReview({ticket:preview.ticket,save:()=>tx.commitDraft(proposed,{expectedContext:context}),acknowledge:async ticket=>{ackCalls++;return bridge.acknowledge(event,ticket)},stop:()=>bridge.stop(event)}));
 assert.equal(ackCalls,0);assert.equal(store.rawDraft(),oldRaw);assert.equal((await bridge.preview(event,key)).status,'stopped');
 fail=false;await bridge.select(event);const retry=await bridge.preview(event,key);const approval=tx.getContext();
 const receipt=await completeNativeReview({ticket:retry.ticket,save:()=>tx.commitDraft(proposed,{expectedContext:approval}),acknowledge:async ticket=>{assert.equal(JSON.parse(store.rawDraft()).draft.linkEvidence.history.length,1);ackCalls++;return bridge.acknowledge(event,ticket)},stop:()=>bridge.stop(event)});
 assert.equal(receipt.acknowledged,true);assert.equal(ackCalls,1);assert.equal((await bridge.preview(event,key)).status,'unchanged');assert.equal(JSON.stringify(onAir(live)),original);assert.ok(!('linkEvidence' in onAir(draft)));
});

test('lost acknowledgement after confirmed persistence is reported as saved but stops observation',async t=>{
 const {bridge,event}=await setup(t);await bridge.select(event);const preview=await bridge.preview(event,key);const {completeNativeReview}=await import('../../standalone/public/rejuv-panel.mjs');let saved=false;
 const receipt=await completeNativeReview({ticket:preview.ticket,save:()=>{saved=true;return 'committed'},acknowledge:()=>{throw Error('IPC lost')},stop:()=>bridge.stop(event)});
 assert.equal(saved,true);assert.equal(receipt.acknowledged,false);assert.equal((await bridge.preview(event,key)).status,'stopped');
});
