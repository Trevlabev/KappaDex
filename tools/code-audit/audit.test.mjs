import test from 'node:test';
import assert from 'node:assert/strict';
import {inspect,inspectFile} from './audit.mjs';
test('valid syntax with a missing concatenation cannot pass source gate',()=>{
 assert.equal(inspect("const s=(clock?'warning':'')(fallback?'fallback':'');").length,1);
 assert.equal(inspect("const s=(clock?'warning':'')+(fallback?'fallback':'');").length,0);
 assert.equal(inspect("const s=ready?()=>1:()=>2; s();").length,0);
 assert.equal(inspect("const s=(flag?fn:()=>1)();").length,0);
 assert.equal(inspect('const = ;').length,1);
});
test('inline HTML checked; JSON and external sources are not reinterpreted',()=>{
 assert.equal(inspectFile('page.html','<script type="application/json">{"a":1}</script><script src="foo.js"></script>\n<script>\n"x"();\n</script>')[0].line,3);
});
