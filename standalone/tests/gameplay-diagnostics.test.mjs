import test from 'node:test';
import assert from 'node:assert/strict';
import {debugArchive,debugReport,debugResult,sanitizeDebugState,updateDebugState} from '../public/diagnostics.mjs';
import {privateSpeciesLabel,privateSpritePreview} from '../public/private-sprite-preview.mjs';
import {decodeRejuvMarshal} from '../public/rejuv-link.mjs';
test('diagnostic export excludes private identifiers, paths, raw errors and game save data',async()=>{
 const privateText='C:\\fake\\private-fixture-token.rxdata';
 const probe={native:true,identityCollisions:6,unresolvedHeld:12,observedSave:900,version:'14.0.27',result:'review',path:privateText,trainerIdentity:privateText,rawSave:privateText};
 assert.deepEqual(sanitizeDebugState('link',probe),{native:true,observedSave:900,identityCollisions:6,unresolvedHeld:12,version:'14.0.27',result:'review'});
 updateDebugState('link',probe);
 assert.equal(debugResult('Duplicate source identity'),'review');assert.equal(debugReport().current.link.unresolvedHeld,12);
 const bytes=Buffer.from(await debugArchive().arrayBuffer());assert.equal(bytes.readUInt32LE(0),0x04034b50);assert.ok(bytes.includes('diagnostics.json'));assert.ok(!bytes.includes(privateText));assert.ok(!bytes.includes('trainerIdentity'));
});
test('species label preserves nickname separately and not-yet-assigned art does not fetch remotely',()=>{
 const row={name:'Pikachu',nickname:'Test nickname',image:''};assert.equal(privateSpeciesLabel(row),'Test nickname (Pikachu)');assert.equal(privateSpritePreview(row),'');assert.equal(privateSpritePreview({...row,image:'data:image/png;base64,YQ=='}),'data:image/png;base64,YQ==');
});
test('Marshal supports bounded wide unclassified numerics without accepting an unbounded value',()=>{
 const b=n=>Buffer.concat([Buffer.from([4,8,108,43,2,n&255,n>>8]),Buffer.alloc(n*2,1)]);
 assert.equal(typeof decodeRejuvMarshal(b(80))[0],'bigint');
 assert.throws(()=>decodeRejuvMarshal(b(1249)),/bignum limit/);
});
