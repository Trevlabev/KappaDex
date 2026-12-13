const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const {setTimeout:delay} = require('node:timers/promises');
const {createSaveSource, MAX_SAVE_BYTES} = require('../link-save-source.cjs');
async function fixture(t, bytes='save-a') {
  const root = await fs.mkdtemp(path.join(os.tmpdir(),'kd-link-source-'));
  const dir = path.join(root,'game'), filePath = path.join(dir,'Game.rxdata');
  await fs.mkdir(dir); await fs.writeFile(filePath,bytes);
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  const sources=[]; t.after(()=>sources.forEach(s=>s.stop()));
  const open=async options=>{const s=await createSaveSource({consent:true,filePath,settleMs:50,...options});sources.push(s);return s;};
  return {root,dir,filePath,open};
}
test('explicit consent, absolute selected path, supported extension and bounded settings required',async t=>{
  const {filePath}=await fixture(t);
  for (const options of [{filePath},{consent:true,filePath:'Game.rxdata'},{consent:true,filePath:filePath+'\0'},{consent:true,filePath:filePath+'.txt'},{consent:true,filePath,maxBytes:MAX_SAVE_BYTES+1},{consent:true,filePath,settleMs:0}]) await assert.rejects(createSaveSource(options));
});
test('snapshot is private, exact bytes and only explicit acknowledgement deduplicates',async t=>{
  const {open,filePath}=await fixture(t);const s=await open();
  const first=await s.poll();assert.equal(first.status,'snapshot');assert.equal(first.bytes.toString(),'save-a');assert.deepEqual(Object.keys(first).sort(),['bytes','status','token']);
  const retry=await s.poll();assert.equal(retry.status,'snapshot');assert.equal(s.acknowledge(first.token),false);assert.equal(s.acknowledge({}),false);assert.equal(s.acknowledge(retry.token),true);assert.equal(s.acknowledge(retry.token),false);
  assert.deepEqual(await s.poll(),{status:'unchanged'});assert.equal(await fs.readFile(filePath,'utf8'),'save-a');
});
test('atomic replacement with new bytes is accepted on subsequent stable poll',async t=>{
  const {open,filePath,dir}=await fixture(t);const s=await open();s.acknowledge((await s.poll()).token);
  const replacement=path.join(dir,'temp-save');await fs.writeFile(replacement,'save-b');await fs.rename(replacement,filePath);
  const next=await s.poll();assert.equal(next.status,'snapshot');assert.equal(next.bytes.toString(),'save-b');assert.equal(s.acknowledge(next.token),true);assert.equal((await s.poll()).status,'unchanged');
});
test('changed file during stability window is never delivered as a settled snapshot',async t=>{
  const {open,filePath}=await fixture(t);const s=await open({settleMs:250});
  const p=s.poll();await delay(100);await fs.writeFile(filePath,'save-b');assert.equal((await p).status,'unstable');
  const stable=await s.poll();assert.equal(stable.status,'snapshot');assert.equal(stable.bytes.toString(),'save-b');
});
test('unchanged content across atomic replacement stays deduplicated',async t=>{
  const {open,filePath,dir}=await fixture(t);const s=await open();s.acknowledge((await s.poll()).token);
  const tmp=path.join(dir,'other');await fs.writeFile(tmp,'save-a');await fs.rename(tmp,filePath);assert.equal((await s.poll()).status,'unchanged');
});
test('overlapping polls are bounded and cancellation revokes pending acknowledgement',async t=>{
  const {open}=await fixture(t);const s=await open({settleMs:250});const p=s.poll();assert.equal((await s.poll()).status,'busy');await delay(50);s.stop();assert.equal((await p).status,'stopped');assert.equal((await s.poll()).status,'stopped');assert.equal(s.acknowledge({}),false);
  const other=await open();const pending=await other.poll();other.stop();assert.equal(other.acknowledge(pending.token),false);
});
test('missing, empty and oversized saves are recoverable without returning bytes or paths',async t=>{
  const {open,filePath}=await fixture(t);const s=await open({maxBytes:8});s.acknowledge((await s.poll()).token);
  await fs.unlink(filePath);assert.deepEqual(await s.poll(),{status:'unavailable'});
  await fs.writeFile(filePath,'');assert.deepEqual(await s.poll(),{status:'unstable'});
  await fs.writeFile(filePath,'123456789');assert.deepEqual(await s.poll(),{status:'oversized'});
  await fs.writeFile(filePath,'save-b');assert.equal((await s.poll()).status,'snapshot');
});
test('replacement directory at selected pathname is blocked',async t=>{
  const {open,filePath}=await fixture(t);const s=await open();await fs.unlink(filePath);await fs.mkdir(filePath);assert.deepEqual(await s.poll(),{status:'blocked'});
});
test('initial symlink and later symlink substitution are rejected',async t=>{
  const {open,root,filePath}=await fixture(t);const s=await open();const other=path.join(root,'outside.rxdata');await fs.writeFile(other,'not selected');await fs.unlink(filePath);
  try {await fs.symlink(other,filePath,'file');} catch(e){if(['EPERM','EACCES','ENOTSUP'].includes(e.code)){t.skip('Symlink capability unavailable');return;}throw e;}
  assert.deepEqual(await s.poll(),{status:'blocked'});await assert.rejects(open(),/unavailable or unsafe/);
  await fs.unlink(filePath);await fs.writeFile(filePath,'restored');assert.deepEqual(await s.poll(),{status:'stopped'});assert.equal((await (await open()).poll()).status,'snapshot');
});
test('replaced parent directory revokes original path identity',async t=>{
  const {open,filePath,dir,root}=await fixture(t);const s=await open();await fs.rename(dir,path.join(root,'original'));await fs.mkdir(dir);await fs.writeFile(filePath,'unselected');assert.deepEqual(await s.poll(),{status:'blocked'});
  assert.deepEqual(await s.poll(),{status:'stopped'});
});
test('new session has no implicit permission or dedup state',async t=>{
  const {open}=await fixture(t);const a=await open();a.acknowledge((await a.poll()).token);a.stop();const b=await open();assert.equal((await b.poll()).status,'snapshot');
});

test('source selection does not accept directories or nonexistent files',async t=>{
  const {dir,root}=await fixture(t);const fake=path.join(root,'directory.rxdata');await fs.mkdir(fake);
  for(const filePath of [fake,path.join(dir,'missing.rxdata')])await assert.rejects(createSaveSource({consent:true,filePath}),/unavailable or unsafe/);
});
