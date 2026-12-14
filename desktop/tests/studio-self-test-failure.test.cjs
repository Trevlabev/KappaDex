const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const main=fs.readFileSync(path.join(__dirname,'../main.cjs'),'utf8');
test('self-test aborts the recording wait as soon as its IPC reports a failure',async()=>{
 const start=main.indexOf('const testTrace=[];'),end=main.indexOf('const delay=',start);assert.ok(start>=0&&end>start);
 const w=main.indexOf('async function waitFor('),z=main.indexOf('\n   await waitFor(',w);assert.ok(w>=0&&z>w);
 let polls=0,delays=0;const ctx=vm.createContext({test:true,evaluate:async()=>{polls++;vm.runInContext("noteTestFailure(Error('synthetic encoder failure'))",ctx);return false},delay:async()=>{delays++}});vm.runInContext(main.slice(start,end)+main.slice(w,z),ctx);
 await assert.rejects(vm.runInContext("waitFor('false','unexpected timeout',100)",ctx),/synthetic encoder failure/);assert.equal(polls,1);assert.equal(delays,0);
});
