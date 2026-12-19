import test from 'node:test';
import assert from 'node:assert/strict';
import * as sprites from '../public/private-sprite-preview.mjs';
test('sprite bounds ignore transparent padding but retain relative scale',()=>{
 const pixels=new Uint8ClampedArray(16*16*4);
 for(let y=6;y<12;y++)for(let x=5;x<9;x++)pixels[(y*16+x)*4+3]=255;
 assert.deepEqual(sprites.visibleSpriteBounds(pixels,16,16),{x:5,y:6,width:4,height:6});
 assert.equal(sprites.visibleSpriteBounds(new Uint8ClampedArray(16*16*4),16,16),null);
 const a=sprites.spriteDisplaySide(16,16,{width:4,height:6}),b=sprites.spriteDisplaySide(16,16,{width:10,height:12});
 assert.ok(a<16&&6/a<12/b&&12/b<=1);
 assert.equal(sprites.spriteDisplaySide(17,17,{width:17,height:17}),17);
});

test('exact local icon frames carry two animation instructions without flattening',()=>{
 const bytes=Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNQb5z4HwAERQI5cRNBMgAAAABJRU5ErkJggg==','base64'));
 const out=sprites.combineSpriteFrames(bytes,bytes);
 let p=8;const chunks=[];
 while(p<out.length){const n=new DataView(out.buffer,p,4).getUint32(0);chunks.push(Buffer.from(out.slice(p+4,p+8)).toString());p+=n+12}
 assert.deepEqual(chunks,['IHDR','acTL','fcTL','IDAT','fcTL','fdAT','IEND']);
 const invalid=Uint8Array.from(bytes);invalid[19]=2;
 assert.throws(()=>sprites.combineSpriteFrames(bytes,invalid),/mismatch/);
});
