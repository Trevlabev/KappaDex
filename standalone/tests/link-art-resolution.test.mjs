import {test} from 'node:test';
import assert from 'node:assert/strict';
import {privateBaseVariant,exactLocalSprite,privateArtworkIdentity} from '../public/private-sprite-preview.mjs';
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

test('a nickname and friendly catalog form do not replace accepted source species and form in artwork lookup',()=>{
 const member={instanceId:'stable',name:'Pikachu',nickname:'Sparky',formLabel:'Regular',shiny:false};
 const evidence={id:'stable',name:'Pikachu',form:'Regular',sourceSpecies:'PIKACHU',sourceForm:0,egg:false};
 const key=privateArtworkIdentity(member,evidence);
 assert.equal(key.name,'PIKACHU');assert.equal(key.formLabel,'Source form 0');
 assert.equal(privateBaseVariant(key).path,'public:25:Normal');
 assert.equal(privateArtworkIdentity({...member,formLabel:'User-supplied form'},evidence).formLabel,'User-supplied form');
 assert.equal(privateArtworkIdentity(member,{...evidence,unresolvedIdentity:true}).formLabel,'Regular');
 const existing={...member,image:'do not change'};
 assert.equal(privateArtworkIdentity(existing,evidence),existing);
});
