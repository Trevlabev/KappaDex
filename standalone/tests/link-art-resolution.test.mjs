import {test} from 'node:test';
import assert from 'node:assert/strict';
import {privateBaseVariant,exactLocalSprite,privateArtworkIdentity,privateArtworkKey} from '../public/private-sprite-preview.mjs';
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

test('mounted preview retries when a library refresh invalidates a pending sprite',async t=>{
 const lib=await import('../public/private-sprite-preview.mjs?refresh-regression');
 const restore={document:globalThis.document,IntersectionObserver:globalThis.IntersectionObserver,Image:globalThis.Image,FileReader:globalThis.FileReader};
 t.after(()=>{Object.assign(globalThis,restore)});
 let callback,release,calls=0;
 globalThis.document={createElement:()=>({isConnected:true,src:'',alt:'',dataset:{},addEventListener(){}})};
 globalThis.IntersectionObserver=class{constructor(cb){callback=cb}observe(){}disconnect(){}};
 globalThis.Image=class{naturalWidth=1;naturalHeight=1;async decode(){}};
 globalThis.FileReader=class{readAsDataURL(){this.result='data:image/png;base64,AA==';this.onload()}};
 const sprite=new Blob(['fixture'],{type:'image/png'});
 lib.configureLocalSprites(async()=>{calls++;if(calls===1)await new Promise(r=>{release=r});return sprite});
 const img=lib.privateSpriteElement({name:'Pikachu',formLabel:'Source form 0'});
 callback([{isIntersecting:true}]);
 assert.equal(calls,1);
 lib.resetPrivateSprites();release();
 for(let i=0;i<15&&calls<2;i++)await new Promise(r=>setImmediate(r));
 for(let i=0;i<6&&!img.src.startsWith('data:image/png');i++)await new Promise(r=>setImmediate(r));
 assert.equal(calls,2);
 assert.equal(img.src,'data:image/png;base64,AA==');
});

test('an already visible mounted sprite starts without waiting on an intersection notification',async t=>{
 const lib=await import('../public/private-sprite-preview.mjs?visible-regression');
 const restore={document:globalThis.document,IntersectionObserver:globalThis.IntersectionObserver,Image:globalThis.Image,FileReader:globalThis.FileReader};
 t.after(()=>{Object.assign(globalThis,restore)});
 globalThis.document={documentElement:{clientWidth:100,clientHeight:100},createElement:()=>({isConnected:true,src:'',alt:'',dataset:{},getBoundingClientRect:()=>({top:5,left:5,bottom:25,right:25,width:20,height:20}),addEventListener(){}})};
 globalThis.IntersectionObserver=class{observe(){}disconnect(){}};
 globalThis.Image=class{naturalWidth=1;naturalHeight=1;async decode(){}};
 globalThis.FileReader=class{readAsDataURL(){this.result='data:image/png;base64,AA==';this.onload()}};
 lib.configureLocalSprites(async()=>new Blob(['fixture'],{type:'image/png'}));
 const img=lib.privateSpriteElement({name:'Pikachu',formLabel:'Source form 0'});
 for(let i=0;i<6&&!img.src.startsWith('data:image/png');i++)await new Promise(r=>setImmediate(r));
 assert.equal(img.src,'data:image/png;base64,AA==');
});

test('older rosters with the nickname in both display fields still resolve from matching save evidence',()=>{
 const member={instanceId:'stable',name:'Sparky',nickname:'Sparky',formLabel:'Source form 0',shiny:false};
 const evidence={id:'stable',name:'Pikachu',form:'0',sourceSpecies:'PIKACHU',sourceForm:0,egg:false};
 assert.equal(privateBaseVariant(privateArtworkIdentity(member,evidence))?.path,'public:25:Normal');
 assert.equal(privateArtworkIdentity({...member,name:'Eevee'},evidence).name,'Eevee');
 assert.equal(privateArtworkIdentity(member,{...evidence,id:'other'}),member);
 assert.equal(privateArtworkIdentity(member,{...evidence,sourceForm:2}).name,'Sparky');
});

test('a verified local base sprite accepts explicit Base or Normal labels and ignores nonmatching aliases',()=>{
 const row={name:'Mr. Mime',id:'mr-mime',variants:[{kind:'battle-sprite',pose:'Front',palette:'Normal',formIndex:0,artFrames:1,path:'local',label:'verified'}]};
 const other={...row,name:'Mime Jr.',id:'mime-jr'};
 for(const formLabel of ['Base','Normal'])assert.equal(exactLocalSprite([other,row],{name:'MRMIME',formLabel,shiny:false})?.path,'local');
});

test('catalog fallback prefers explicitly observed female artwork without guessing ambiguous variants',()=>{
 const p={name:'Fixture',formLabel:'Source form 2',shiny:true,female:true};
 const standard={kind:'battle-sprite',pose:'Front',palette:'Shiny',formIndex:2,artFrames:1,path:'standard',label:'Form 2'};
 const female={...standard,path:'female',label:'Form 2 · Female'};
 const row={name:'Fixture',variants:[standard,female]};
 assert.equal(exactLocalSprite([row],p),female);
 assert.equal(exactLocalSprite([row],{...p,female:false}),standard);
 assert.equal(exactLocalSprite([row],{...p,female:undefined}),standard);
 assert.equal(exactLocalSprite([{...row,variants:[standard]}],p),standard);
 assert.equal(exactLocalSprite([{...row,variants:[standard,female,{...female,path:'ambiguous'}]}],p),null);
});

 test('private preview key changes with accepted artwork identity but not unrelated evidence',()=>{
 const p={instanceId:'stable',name:'Sparky',nickname:'Sparky',formLabel:'Source form 0'};
 const e={id:'stable',name:'Pikachu',form:'0',sourceSpecies:'PIKACHU',sourceForm:0,egg:false};
 const resolved=privateArtworkIdentity(p,e);
 assert.notEqual(privateArtworkKey(p),privateArtworkKey(resolved));
 assert.equal(privateArtworkKey(resolved),privateArtworkKey(privateArtworkIdentity(p,{...e,hp:12})));
 assert.notEqual(privateArtworkKey(resolved),privateArtworkKey({...resolved,female:true}));
 assert.notEqual(privateArtworkKey(resolved),privateArtworkKey({...resolved,presentation:'party'}));
 assert.equal(privateArtworkKey({...resolved,image:'manual'}),'');
 });

test('verified horizontal catalog sheets are eligible without guessing an unsupported frame mapping',()=>{
 const sprite={kind:'battle-sprite',pose:'Front',palette:'Normal',formIndex:2,label:'Form 2 · Front · Normal',path:'library/battle/example/front/two.png',artFrames:2};
 assert.equal(exactLocalSprite([{name:'Example',id:'example',variants:[sprite]}],{name:'Example',formLabel:'Source form 2'}),sprite);
 assert.equal(exactLocalSprite([{name:'Example',id:'example',variants:[sprite]}],{name:'Example',formLabel:'Source form 1'}),null);
});
