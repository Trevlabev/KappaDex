import {test} from 'node:test';
import assert from 'node:assert/strict';
import {observedVisualTypes,matchedVisualTypes} from '../public/link-evidence.mjs';
const accepted=Object.freeze({id:'one',name:'Example',form:'Standard',egg:false,types:Object.freeze([' Fire ','FLYING'])});
test('visual types use only recognized explicit observations, never infer or reveal eggs',()=>{
 assert.deepEqual(observedVisualTypes(accepted),['fire','flying']);
 for(const row of [null,{}, {...accepted,egg:true}, {...accepted,types:[]}, {...accepted,types:['Fire','Unknown custom']},{...accepted,types:['Fire','<script>']},{...accepted,types:['Fire','Water','Flying']},{...accepted,types:[1]}])assert.deepEqual(observedVisualTypes(row),[]);
 assert.deepEqual(observedVisualTypes({...accepted,types:['Water','water']}),['water']);
});
test('current individual art tint requires exact paired identity and form, including no stale evolution or unknown form',()=>{
 const state=Object.freeze({linkEvidence:Object.freeze({members:Object.freeze([accepted])})}),pokemon=Object.freeze({instanceId:'one',name:'Example',formLabel:'Standard'});
 assert.deepEqual(matchedVisualTypes(state,pokemon),['fire','flying']);
 for(const p of [{...pokemon,instanceId:'other'},{...pokemon,name:'Evolved'},{...pokemon,formLabel:'Another'},{...pokemon,formLabel:''},null])assert.deepEqual(matchedVisualTypes(state,p),[]);
 assert.deepEqual(matchedVisualTypes({},pokemon),[]);
 assert.deepEqual(accepted.types,[' Fire ','FLYING']);
});
