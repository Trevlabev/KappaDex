import test from 'node:test';
import assert from 'node:assert/strict';
import {canFastForward} from '../dev.mjs';
test('development updater accepts only clean main tracking origin/main and fast-forward ancestry',()=>{const good={branch:'main',dirty:false,upstream:'origin/main',ancestor:true};assert.equal(canFastForward(good),true);for(const change of [{branch:'feature'},{dirty:true},{upstream:'other/main'},{ancestor:false}])assert.equal(canFastForward({...good,...change}),false)});
