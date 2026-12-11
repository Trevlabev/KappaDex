import test from 'node:test';
import assert from 'node:assert/strict';
import {captureIdentity,cleanCatchEvent,cleanPopupSettings,defaults,onAir} from '../public/model.mjs';
import {partyMarkup,renderStage} from '../public/render.mjs';
const id='00000000-0000-4000-8000-000000000001',event={id,name:'Eevee',kind:'caught',at:123};
test('Motion 02 capture identity is explicit, bounded and backward-compatible',()=>{
 assert.deepEqual(cleanCatchEvent(event),event);
 const identity=captureIdentity({name:'Eevee',nickname:'Star',shiny:true,ball:'Friend Ball',level:'12',image:'data:image/png;base64,AA=='});
 assert.equal(cleanCatchEvent({...event,identity}).identity.ball,'Friend Ball');
 assert.equal(cleanCatchEvent({...event,identity}).identity.shiny,true);
 assert.equal(cleanCatchEvent({...event,identity:{...identity,name:'Ralts'}}).identity,undefined);
 assert.equal(captureIdentity({...identity,image:'https://example.test/image.png'}).image,'');
 assert.equal(captureIdentity({...identity,image:'data:image/png;base64,'+'A'.repeat(96000)}).image,'');
 const state=defaults();state.catchEvent={...event,identity};assert.equal(onAir(state).catchEvent.identity.nickname,'Star');
});
test('new default is 4800ms; explicit existing settings are preserved',()=>{
 assert.equal(cleanPopupSettings().caught.duration,4800);
 assert.equal(cleanPopupSettings({caught:{duration:4000}}).caught.duration,4000);
});
test('roster identity attributes escape markup and preserve independent HP',()=>{
 const s=defaults();s.party[0]={...s.party[0],name:'Eevee',nickname:'<test>',formLabel:'"x',hp:25,shiny:true};
 const html=partyMarkup(s,s.layouts.balanced.party);
 assert.match(html,/data-roster-identity=/);assert.match(html,/&quot;/);assert.match(html,/aria-valuenow="25"/);assert.doesNotMatch(html,/<test>/);
 const el={dataset:{},style:{},innerHTML:''};renderStage(el,s);
 assert.match(el.innerHTML,/class="signal-ambient"/);assert.match(el.innerHTML,/mask="url\(#cut\)"/);
});
