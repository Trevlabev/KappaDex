import test from 'node:test';import assert from 'node:assert/strict';
import {defaults,cleanState,stageCapture,placePendingCapture} from '../public/model.mjs';
test('skipped acquisition effect receipt survives normalization and placement; legacy and invalid fields remain compatible',()=>{
 const initial=defaults(),staged=stageCapture(initial,{name:'Synthetic visitor'},'caught'),pending=staged.pendingCaptures[0],event=staged.adventureEvents.find(e=>e.id===pending.acquisitionId);
 event.effectSkip='queue-full';
 const restored=cleanState(JSON.parse(JSON.stringify(staged)));
 assert.equal(restored.schema,1);assert.equal(restored.adventureEvents[0].effectSkip,'queue-full');
 const placed=placePendingCapture(restored,pending.pokemon.instanceId,'pc',{box:0});
 assert.equal(placed.pc.length,1);assert.equal(placed.pendingCaptures.length,0);assert.equal(placed.adventureEvents.filter(e=>e.id===event.id).length,1);assert.equal(placed.adventureEvents[0].effectSkip,'queue-full');
 placed.adventureEvents[0].effectSkip='arbitrary';placed.adventureEvents.at(-1).effectSkip='queue-full';
 const checked=cleanState(placed);assert.ok(checked.adventureEvents.every(e=>!Object.hasOwn(e,'effectSkip')));
 assert.equal(initial.adventureEvents.length,0)
});
