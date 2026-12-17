import {test} from 'node:test';
import assert from 'node:assert/strict';
import {privateBaseVariant,exactLocalSprite} from '../public/private-sprite-preview.mjs';
test('palette, punctuation, exact local forms and private overrides',()=>{
 const p={name:'MRMIME',formLabel:'Source form 0',shiny:true};
 assert.equal(privateBaseVariant(p).path,'public:122:Shiny');
 assert.equal(privateBaseVariant({...p,shiny:false}).path,'public:122:Normal');
 assert.equal(privateBaseVariant({...p,image:'manual'}),null);
 const other={...p,formLabel:'Source form 4'};
 assert.equal(privateBaseVariant(other),null);
 const row={name:'Mr. Mime',id:'mr-mime',variants:[{kind:'battle-sprite',pose:'Front',palette:'Shiny',formIndex:4,artFrames:1,path:'local',label:'verified'}]};
 assert.equal(exactLocalSprite([row],other).path,'local');
 assert.equal(exactLocalSprite([row],p),null);
 assert.equal(exactLocalSprite([row],{...other,shiny:false}),null);
 assert.equal(exactLocalSprite([row,row],other),null);
});
