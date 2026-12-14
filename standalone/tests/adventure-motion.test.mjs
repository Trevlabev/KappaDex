import test from 'node:test';
import assert from 'node:assert/strict';
import {ADVENTURE_EVENT_LIMIT,defaults,cleanState,acquirePokemon,transferPokemon,onAir,cleanCatchBatch,CATCH_BATCH_LIMIT,PC_CAPACITY,archiveSummary,restorePendingCatches,stageCapture,placePendingCapture,progressPokemon,captureDestinations,validateCaptureDestination,PENDING_CAPTURE_LIMIT,PC_BOX_SIZE,PC_BOX_COUNT,pcBoxCounts,renamePCBox,movePCPokemon,selectPCPokemon,adventureTimeline,cleanStartingCountdown,startingRemainingMs,startingClockText,editStartingCountdown,exportDesign} from '../public/model.mjs';
import {publishedCatchEvents} from '../public/effects.mjs';

test('legacy adventure migration preserves existing party and produces distinct stable instance ids',()=>{
 const old=defaults();delete old.pc;delete old.adventureEvents;delete old.catchBatch;
 old.party[0].name='Synthetic';old.party[1].name='Synthetic';
 delete old.party[0].instanceId;delete old.party[1].instanceId;
 const next=cleanState(old);
 assert.equal(next.party[0].name,'Synthetic');assert.notEqual(next.party[0].instanceId,next.party[1].instanceId);
 assert.deepEqual(cleanState(next),next);assert.deepEqual(next.pc,[]);
});
test('capture, storage, withdrawal and full-party exchange are atomic and retain metadata',()=>{
 let state=defaults();const original=state;
 for(let i=0;i<6;i++)state=acquirePokemon(state,{name:'Synthetic '+i,level:String(i+1),ball:'Friend Ball'},i);
 assert.equal(original.party[0].name,'');
 const old=state.party[2];const next=acquirePokemon(state,{name:'Synthetic shiny',shiny:true},2);
 assert.equal(next.party[2].shiny,true);assert.deepEqual(next.pc[0],old);assert.equal(state.pc.length,0);
 const swapped=transferPokemon(next,{slot:2,pcId:old.instanceId});
 assert.equal(swapped.party[2].instanceId,old.instanceId);assert.equal(swapped.pc[0].name,'Synthetic shiny');
 const deposited=transferPokemon(swapped,{slot:0});assert.equal(deposited.party[0].name,'');
 const withdrawn=transferPokemon(deposited,{slot:0,pcId:deposited.pc[1].instanceId});
 assert.equal(withdrawn.party[0].name,'Synthetic 0');
 assert.equal(archiveSummary(withdrawn).captures,7);assert.equal(archiveSummary(withdrawn).owned,7);
 assert.equal('pc' in onAir(withdrawn),false);assert.equal('adventureEvents' in onAir(withdrawn),false);
 assert.deepEqual(cleanState(JSON.parse(JSON.stringify(withdrawn))),withdrawn);
});
test('duplicate captures remain individually identifiable; invalid operations leave input untouched',()=>{
 let state=acquirePokemon(defaults(),{name:'Eevee'},'pc');
 state=acquirePokemon(state,{name:'Eevee',shiny:true},'pc');
 assert.notEqual(state.pc[0].instanceId,state.pc[1].instanceId);
 const before=JSON.stringify(state);
 assert.throws(()=>transferPokemon(state,{slot:6,pcId:state.pc[0].instanceId}));
 assert.throws(()=>transferPokemon(state,{slot:0,pcId:'nonexistent'}));
 assert.throws(()=>transferPokemon(state,{slot:0}));
 assert.equal(JSON.stringify(state),before);
 const full=cleanState({...defaults(),pc:Array.from({length:PC_CAPACITY},(_,i)=>({name:'Synthetic '+i}))});
 assert.throws(()=>acquirePokemon(full,{name:'Extra'},'pc'),/full/i);
 assert.equal(full.pc.length,PC_CAPACITY);
});
test('capture batches are bounded, deduplicated and never replay on reconnect or skipped revisions',()=>{
 const now=1000000,make=i=>({id:'11111111-1111-4111-8111-'+String(i).padStart(12,'0'),name:'Synthetic '+i,at:now,kind:'caught'});
 const batch=[make(1),make(2),make(3)],prior={instance:'x',revision:5,catchEvent:batch[0],catchBatch:[batch[0]]};
 const next={instance:'x',revision:6,catchEnabled:true,holding:false,catchBatch:batch,catchEvent:batch[2]};
 assert.deepEqual(publishedCatchEvents(prior,next,now).map(e=>e.id),[batch[1].id,batch[2].id]);
 assert.deepEqual(publishedCatchEvents(null,next,now),[]);
 assert.deepEqual(publishedCatchEvents(prior,{...next,revision:7},now),[]);
 assert.deepEqual(publishedCatchEvents(prior,{...next,holding:true},now),[]);
 assert.deepEqual(publishedCatchEvents(next,{...next,revision:7},now),[]);
 assert.equal(cleanCatchBatch(Array.from({length:20},(_,i)=>make(i))).length,CATCH_BATCH_LIMIT);
 assert.equal(cleanCatchBatch([make(1),make(1)]).length,1);
 assert.equal(cleanCatchBatch([{...make(1),image:'javascript:alert(1)'}])[0].image,undefined);
});

test('restore only explicit pending operator IDs and never already published events',()=>{const one={id:'11111111-1111-4111-8111-000000000001',name:'One',at:1},two={id:'11111111-1111-4111-8111-000000000002',name:'Two',at:2};const draft={catchBatch:[one,two]};assert.deepEqual(restorePendingCatches(draft,undefined),[]);assert.deepEqual(restorePendingCatches(draft,[one.id,two.id],{catchBatch:[one]}),[two]);assert.deepEqual(restorePendingCatches(draft,[one.id],{}),[one]);});

test('pending acquisition survives clean state, is private and places once with the original identity',()=>{const s=stageCapture(defaults(),{name:'Synthetic',shiny:true},'gift'),id=s.pendingCaptures[0].pokemon.instanceId;assert.equal('pendingCaptures' in onAir(s),false);const next=placePendingCapture(cleanState(JSON.parse(JSON.stringify(s))),id,0);assert.equal(next.party[0].instanceId,id);assert.equal(next.adventureEvents[0].kind,'gift');assert.equal(next.pendingCaptures.length,0);assert.throws(()=>placePendingCapture(next,id,'pc'));});
test('deliberate progression retains individual identity and records history; no-op is silent',()=>{const s=acquirePokemon(defaults(),{name:'Synthetic',level:'100'},0),id=s.party[0].instanceId;assert.deepEqual(progressPokemon(s,0,'up'),s);const e=progressPokemon(s,0,'evolved','Synthetic evolved');assert.equal(e.party[0].instanceId,id);assert.equal(e.adventureEvents.at(-1).previousName,'Synthetic');assert.equal(e.adventureEvents.at(-1).kind,'evolved');const faint=progressPokemon(e,0,'faint');assert.equal(faint.party[0].hp,0);assert.equal(faint.adventureEvents.at(-1).kind,'fainted');const heal=progressPokemon(faint,0,'heal');assert.equal(heal.party[0].hp,100);assert.equal(heal.adventureEvents.at(-1).kind,'recovered');assert.equal(s.party[0].name,'Synthetic');});

test('pending imports never silently drop overflow, malformed or duplicated acquisitions',()=>{
 const staged=stageCapture(defaults(),{name:'Synthetic'},'gift'),p=staged.pendingCaptures[0],before=JSON.stringify(staged);
 assert.throws(()=>cleanState({...staged,pendingCaptures:[p,p]}),/duplicate pending/i);
 assert.throws(()=>cleanState({...staged,pendingCaptures:Array.from({length:PENDING_CAPTURE_LIMIT+1},()=>p)}),/capacity/i);
 assert.throws(()=>cleanState({...staged,pendingCaptures:[{...p,method:'unknown'}]}),/method/i);
 assert.throws(()=>cleanState({...staged,pendingCaptures:[{...p,pokemon:{...p.pokemon,instanceId:''}}]}),/pending Pokémon/i);
 const owned=placePendingCapture(staged,p.pokemon.instanceId,0);
 assert.throws(()=>cleanState({...owned,pendingCaptures:[p]}),/duplicate pending/i);
 assert.equal(JSON.stringify(staged),before);
 assert.deepEqual(cleanState(JSON.parse(before)),staged);
});
test('capture destination plans reject stale slots and full storage without losing pending data',()=>{
 let s=stageCapture(defaults(),{name:'Pending'},'caught');
 const choice=captureDestinations(s)[0];assert.equal(validateCaptureDestination(s,choice),0);
 s=acquirePokemon(s,{name:'Different'},0);
 assert.throws(()=>validateCaptureDestination(s,choice),/destination changed/i);
 const full=cleanState({...s,party:Array.from({length:6},(_,i)=>({name:'Party '+i})),pc:Array.from({length:PC_CAPACITY},(_,i)=>({name:'Stored '+i}))});
 assert.ok(captureDestinations(full).every(x=>!x.available));
 assert.throws(()=>validateCaptureDestination(full,captureDestinations(full)[0]),/full/i);
 assert.equal(full.pendingCaptures.length,1);
 const vacancy=transferPokemon(full,{slot:0,pcId:full.pc[0].instanceId});
 assert.equal(vacancy.pc.length,PC_CAPACITY);
 assert.equal(vacancy.pendingCaptures.length,1);
});

test('acquisition is recorded at stage and placement cannot duplicate it across reload',()=>{
 const s=stageCapture(defaults(),{name:'Synthetic shiny',shiny:true,ball:'Great Ball'},'caught'),p=s.pendingCaptures[0];
 assert.equal(s.party.filter(x=>x.name).length,0);assert.equal(s.adventureEvents.length,1);
 assert.equal(p.acquisitionId,s.adventureEvents[0].id);assert.equal(s.adventureEvents[0].kind,'caught');
 assert.equal(archiveSummary(s).captures,1);assert.equal(archiveSummary(s).owned,1);
 const reloaded=cleanState(JSON.parse(JSON.stringify(s)));assert.deepEqual(reloaded,s);
 const next=placePendingCapture(reloaded,p.pokemon.instanceId,0);
 assert.equal(next.adventureEvents.filter(e=>e.kind==='caught').length,1);assert.equal(next.adventureEvents.at(-1).kind,'party-entry');assert.equal(next.party[0].instanceId,p.pokemon.instanceId);
 assert.equal(next.pendingCaptures.length,0);assert.equal(archiveSummary(next).owned,1);
 assert.throws(()=>placePendingCapture(next,p.pokemon.instanceId,'pc'));
});
test('legacy pending capture records acquisition exactly once on placement',()=>{
 const staged=stageCapture(defaults(),{name:'Legacy'},'gift'),p=staged.pendingCaptures[0];
 delete p.acquisitionId;staged.adventureEvents=[];
 const next=placePendingCapture(cleanState(staged),p.pokemon.instanceId,'pc');
 assert.equal(next.adventureEvents.filter(e=>e.kind==='gift').length,1);assert.equal(next.adventureEvents.at(-1).kind,'deposited');
});
test('full party replacement preserves recorded capture ID and transfer identity',()=>{
 let s=defaults();for(let i=0;i<6;i++)s=acquirePokemon(s,{name:'Synthetic '+i},i);
 const old=s.party[2];s=stageCapture(s,{name:'New',shiny:true},'caught');const p=s.pendingCaptures[0];
 const next=placePendingCapture(s,p.pokemon.instanceId,2);
 assert.equal(next.adventureEvents.filter(e=>e.pokemonId===p.pokemon.instanceId&&e.kind==='caught').length,1);
 assert.equal(next.adventureEvents.find(e=>e.pokemonId===p.pokemon.instanceId&&e.kind==='caught').id,p.acquisitionId);
 assert.deepEqual(next.pc.at(-1),old);assert.equal(next.adventureEvents.at(-1).kind,'swapped');
});

test('legacy PC preserves historical placements when capacity expands',()=>{
 const s=defaults();delete s.pcBoxes;s.pc=Array.from({length:500},(_,i)=>({name:'Synthetic '+i,instanceId:'pc-'+i}));
 const clean=cleanState(s);assert.equal(clean.pc.length,500);assert.equal(clean.pcBoxes.names.length,PC_BOX_COUNT);
 assert.deepEqual(pcBoxCounts(clean),[...Array(20).fill(25),...Array(PC_BOX_COUNT-20).fill(0)]);assert.equal(clean.pcBoxes.placements['pc-25'],1);
 assert.deepEqual(cleanState(JSON.parse(JSON.stringify(clean))),clean);assert.equal('pcBoxes' in onAir(clean),false);
});
test('box movement, rename, chosen deposit and full-box swap preserve identity and capacity',()=>{
 let s=acquirePokemon(defaults(),{name:'Lead'},0);s=transferPokemon(s,{slot:0,box:3});const id=s.pc[0].instanceId;
 assert.equal(s.pcBoxes.placements[id],3);s=renamePCBox(s,3,'Reserve');s=movePCPokemon(s,id,4);assert.equal(s.pcBoxes.placements[id],4);assert.equal(s.adventureEvents.at(-1).kind,'box-move');assert.equal(s.adventureEvents.at(-1).fromBox,'Reserve');
 const full=cleanState({...defaults(),pc:Array.from({length:PC_BOX_SIZE},(_,i)=>({name:'Stored '+i,instanceId:'stored-'+i}))});const ready=acquirePokemon(full,{name:'Lead'},0);
 assert.throws(()=>transferPokemon(ready,{slot:0,box:0}),/box is full/i);assert.equal(ready.party[0].name,'Lead');
 const swap=transferPokemon(ready,{slot:0,pcId:'stored-0'});assert.equal(swap.pc.length,PC_BOX_SIZE);assert.equal(swap.pcBoxes.placements[ready.party[0].instanceId],0);assert.equal(swap.party[0].instanceId,'stored-0');assert.deepEqual(cleanState(swap),swap);
 assert.throws(()=>movePCPokemon(ready,'stored-0',PC_BOX_COUNT),/valid PC box/i);
});
test('PC filters and unified timeline do not mutate owned Pokémon or private journal',()=>{
 let s=acquirePokemon(defaults(),{name:'Beta',level:'8',shiny:true},'pc');s=acquirePokemon(s,{name:'Alpha',level:'25'},'pc');
 s.journal=[{text:'Private route note',at:'2026-01-01T12:00:00Z'}];s.encounterLog=[{species:'Wild',area:'Route 1',outcome:'Seen',at:'2026-01-01T12:01:00Z'}];
 const before=JSON.stringify(s);assert.deepEqual(selectPCPokemon(s,{sort:'level'}).map(p=>p.name),['Alpha','Beta']);assert.equal(selectPCPokemon(s,{filter:'shiny'})[0].name,'Beta');assert.equal(selectPCPokemon(s,{box:1}).length,0);
 assert.equal(adventureTimeline(s,{category:'acquisition'}).length,2);assert.equal(adventureTimeline(s,{query:'route',category:'all'}).length,2);assert.equal(adventureTimeline(s,{pokemonId:s.pc[0].instanceId}).length,2);assert.equal(JSON.stringify(s),before);
});

test('capture can explicitly target a PC box, including the outgoing party Pokémon',()=>{
 let s=stageCapture(defaults(),{name:'Stored'},'caught');s=placePendingCapture(s,s.pendingCaptures[0].pokemon.instanceId,'pc',{box:7});
 assert.equal(s.pcBoxes.placements[s.pc[0].instanceId],7);
 s=acquirePokemon(s,{name:'Outgoing'},0);const out=s.party[0].instanceId;s=stageCapture(s,{name:'Incoming'},'gift');s=placePendingCapture(s,s.pendingCaptures[0].pokemon.instanceId,0,{box:9});assert.equal(s.pcBoxes.placements[out],9);assert.equal(s.party[0].name,'Incoming');
 const full=cleanState({...defaults(),pc:Array.from({length:PC_BOX_SIZE},(_,i)=>({name:'Synthetic '+i}))});const pending=stageCapture(full,{name:'Pending'},'caught');
 assert.throws(()=>placePendingCapture(pending,pending.pendingCaptures[0].pokemon.instanceId,'pc',{box:0}),/box is full/i);assert.equal(pending.pendingCaptures.length,1);assert.equal(pending.pc.length,PC_BOX_SIZE);
});

test('starting countdown is a durable absolute deadline, independent of revision and scene',()=>{
 const old=defaults();delete old.startingCountdown;const s=cleanState(old);assert.deepEqual(s.startingCountdown,{visible:false,durationSeconds:300,remainingMs:300000,deadline:0});
 const set=editStartingCountdown(s.startingCountdown,'duration',65,1000),started=editStartingCountdown(set,'start',undefined,1000);assert.equal(started.deadline,66000);
 assert.equal(startingClockText(started,1000),'01:05');assert.equal(startingClockText(started,2001),'01:04');assert.equal(startingClockText(started,66001),'00:00');
 assert.deepEqual(editStartingCountdown(started,'start',undefined,5000),started);
 const paused=editStartingCountdown(started,'pause',undefined,6000);assert.equal(paused.remainingMs,60000);assert.equal(startingClockText(paused,999999),'01:00');
 const resumed=editStartingCountdown(paused,'start',undefined,9000);assert.equal(resumed.deadline,69000);assert.equal(startingRemainingMs(resumed,69001),0);
 const reset=editStartingCountdown(resumed,'reset',undefined,10000);assert.equal(reset.deadline,0);assert.equal(reset.remainingMs,65000);assert.equal(editStartingCountdown(reset,'hide').visible,false);
 const restored=cleanState(JSON.parse(JSON.stringify({...s,startingCountdown:started})));assert.deepEqual(restored.startingCountdown,started);assert.deepEqual(onAir(restored).startingCountdown,started);assert.equal('startingCountdown' in exportDesign(restored),false);
 assert.equal(startingClockText(editStartingCountdown(set,'duration',7200),'0'),'02:00:00');assert.equal(cleanStartingCountdown({visible:true,deadline:-1,durationSeconds:0,remainingMs:-1}).remainingMs,0);assert.throws(()=>editStartingCountdown(set,'duration',7201),/duration/);
});

test('extended adventure retains oldest acquisition and receipt beyond the previous 1000-event limit',()=>{
 let s=acquirePokemon(defaults(),{name:'Original visitor',level:'5'},0);
 const first=s.adventureEvents[0];first.effectSkip='queue-full';
 const template=s.adventureEvents[1];s.adventureEvents.push(...Array.from({length:1000},(_,i)=>({...template,id:'fixture-'+i,kind:'level-up'})));
 s=progressPokemon(s,0,'up');assert.equal(s.adventureEvents.length,1003);assert.deepEqual(s.adventureEvents[0],first);
 assert.equal(archiveSummary(s).captures,1);assert.equal(s.party[0].level,'6');
 const restored=cleanState(JSON.parse(JSON.stringify(s)));assert.deepEqual(restored,s);assert.ok(!('adventureEvents' in onAir(restored)));
});
test('explicit history ceiling rejects overflow without mutating existing state',()=>{
 const s=acquirePokemon(defaults(),{name:'Visitor',level:'5'},0),template=s.adventureEvents[0];
 s.adventureEvents=Array.from({length:ADVENTURE_EVENT_LIMIT},(_,i)=>({...template,id:'history-'+i}));
 const before=JSON.stringify(s);
 assert.throws(()=>progressPokemon(s,0,'up'),/Adventure history limit reached/);
 assert.equal(JSON.stringify(s),before);
 assert.throws(()=>cleanState({...s,adventureEvents:[...s.adventureEvents,template]}),/Adventure history limit reached/);
});
