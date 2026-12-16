const test=require('node:test'),assert=require('node:assert/strict'),{readFileSync}=require('node:fs'),vm=require('node:vm');
const main=readFileSync(require('node:path').join(__dirname,'../main.cjs'),'utf8');
test('installed self-test confirmation stays scoped across asynchronous watched import',async()=>{
 const code=main.match(/const acceptedOneImport=await mainEval\(`([\s\S]*?)`\);/)?.[1];assert.ok(code);
 const original=()=>{throw Error('The native modal would block this test')},window={confirm:original};
 const document={querySelector:()=>({onclick:async()=>{
  await new Promise(r=>setTimeout(r,30));
  assert.equal(window.confirm('Unrelated permission?'),false);
  assert.equal(window.confirm('Import observed party and PC into this EMPTY adventure draft? Extra detail.'),true);
 }})};
 assert.equal(await vm.runInNewContext(code,{document,window}),1);assert.equal(window.confirm,original);
});
test('the installed watcher test advances a valid synthetic save without altering any source identity',async()=>{
 const raw=Buffer.from(main.match(/const linkFixture=Buffer.from\('([^']+)'/)[1],'base64'),nextFixture=Buffer.from(raw);
 const start=main.indexOf('const advanceFixtureInteger='),end=main.indexOf('    const replacement=',start);
 vm.runInNewContext(main.slice(start,end),{Buffer,nextFixture});
 const {observeRejuvSave}=await import('../../standalone/public/rejuv-link.mjs'),key=new Uint8Array(32).fill(7);
 const first=await observeRejuvSave(Uint8Array.from(raw),key),next=await observeRejuvSave(Uint8Array.from(nextFixture),key);
 assert.equal(first.saveCount,1);assert.equal(next.saveCount,2);assert.equal(next.party[0].level,6);
 assert.equal(next.trainerIdentity,first.trainerIdentity);
 assert.deepEqual([...next.party,...next.storage].map(x=>x.identity),[...first.party,...first.storage].map(x=>x.identity));
});
