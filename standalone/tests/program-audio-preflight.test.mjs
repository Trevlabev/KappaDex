import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeProgramPreflight} from '../public/local-output.mjs';
test('Program shows separate input states; substitute routes and invalid meter readings are not treated as live audio',()=>{
 const ready=normalizeProgramPreflight({route:'windows',game:{state:'signal',level:.25},mic:{state:'muted',level:.99}});
 assert.deepEqual(ready,{route:'windows',game:{state:'signal',level:.25},mic:{state:'muted',level:0}});
 const bad=normalizeProgramPreflight({route:'mystery',game:{state:'signal',level:NaN},mic:{state:'invalid',level:1}});
 assert.deepEqual(bad,{route:'none',game:{state:'quiet',level:0},mic:{state:'missing',level:0}});
});
