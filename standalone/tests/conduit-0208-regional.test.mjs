import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {defaults} from '../public/model.mjs';
import {decodeConduit,planConduit,acceptedConduitParty,conduitPartyForProgram} from '../public/conduit.mjs';
import {createProgramLiveState} from '../public/program-live-state.mjs';
const catalog=JSON.parse(await readFile(new URL('../public/assets/awentities/catalog.json',import.meta.url),'utf8'));
const manifest=JSON.parse(await readFile(new URL('../public/assets/awentities/manifest.json',import.meta.url),'utf8'));
const frames=JSON.parse(await readFile(new URL('./fixtures/conduit-0208-regional-earned.json',import.meta.url),'utf8'));
const native=JSON.parse(await readFile(new URL('./fixtures/conduit-0208-native-earned.json',import.meta.url),'utf8'));
const species=['AWE-091','AWE-092'];
const art=[];
for(const id of species){for(const side of ['front','back','icon'])art.push(['entities/'+id+'-'+side+'.webp',id,side]);for(const side of ['front','back'])art.push(['actions/'+id+'-'+side+'-'+(id==='AWE-091'?'alert':'action')+'.webp',id,side])}
for(const name of ['nell','jonah'])for(const kind of ['actors','portraits'])art.push([kind+'/'+name+'.webp',null,null]);
test('all newly reachable regional art has exact provenance and mirrored bytes',async()=>{
 assert.equal(Object.keys(catalog.entities).length,151);
 assert.equal(catalog.coverage.completeEntityArt,74);
 assert.equal(catalog.coverage.missingEntityArt,77);
 const lite=JSON.parse(await readFile(new URL('../../docs/lite/shared/assets/awentities/catalog.json',import.meta.url),'utf8'));
 const lm=JSON.parse(await readFile(new URL('../../docs/lite/shared/assets/awentities/manifest.json',import.meta.url),'utf8'));
 assert.deepEqual(lite,catalog);assert.deepEqual(lm,manifest);
 for(const [file,id,side] of art){const row=manifest.files[file];assert.ok(row,file);const a=await readFile(new URL('../public/assets/awentities/'+file,import.meta.url)), b=await readFile(new URL('../../docs/lite/shared/assets/awentities/'+file,import.meta.url));assert.ok(a.equals(b));assert.equal(createHash('sha256').update(a).digest('hex'),row.sha256);assert.equal(row.sourceRevision,'c625806f442f671955a8dd0f16fdd494199d87d2');if(id)assert.equal(row.entityId,id)}
});
test('native 0.208 earned Knurl bind, isolated native evolution, lead and containment update accepted Program art',()=>{
 let draft=defaults(),published=null,program=null,pub=null,t=0,lastSequence=null,seen=new Set();const effects=[];
 for(const x of frames){
  const raw=x.snapshot;assert.equal(raw.gameVersion,'0.208.0-alpha');t=raw.observedAt;
  const f=decodeConduit(JSON.stringify(raw),t);const r=planConduit(draft,f,catalog,{continuous:published!==null,now:t});draft=r.next;effects.push(...r.effects);const accepted=acceptedConduitParty(draft,f);assert.ok(accepted,x.phase);
  if(!published){assert.equal(conduitPartyForProgram(draft,defaults(),accepted,t),null);published=structuredClone(draft);program=createProgramLiveState(()=>t);pub={instance:'regional-fixture',revision:1,state:published}}
  const roster=conduitPartyForProgram(draft,published,accepted,t);assert.ok(roster,x.phase);
  assert.ok(program.write(pub,{instance:pub.instance,revision:pub.revision,party:roster,mode:'live'},'party').accepted);
  const air=program.project(pub).state;assert.equal(air.conduitLink,undefined);assert.equal(air.pc,undefined);
  for(const row of f.roster.filter(x=>x.placement==='party')){const p=air.party[row.slot];assert.equal(p.instanceId,'awe-'+row.instanceId);assert.equal(p.awe.entityId,row.entityId);assert.equal(Number(p.level),row.level);assert.equal(p.hp,row.hp);if(species.includes(row.entityId)){assert.equal(p.awe.fallback,undefined);assert.equal(p.awe.sprite,catalog.entities[row.entityId].front);assert.ok(p.awe.sprite.includes(row.entityId));seen.add(row.entityId)}}
  for(const row of f.roster.filter(x=>x.placement==='containment'))assert.ok(!air.party.some(v=>v.instanceId==='awe-'+row.instanceId));
 }
 assert.deepEqual([...seen],species);assert.ok(effects.some(x=>x.kind==='caught'));assert.ok(effects.some(x=>x.kind==='evolved'));
 t+=6001;assert.equal(conduitPartyForProgram(draft,published,acceptedConduitParty(draft,decodeConduit(JSON.stringify(frames.at(-1).snapshot),frames.at(-1).snapshot.observedAt)),t),null);
});
test('real 0.208 producer event frames decode without reinterpreting protocol',()=>{
 assert.ok(native.length>=20);
 for(const x of native){const f=decodeConduit(JSON.stringify(x.snapshot),x.snapshot.observedAt);assert.equal(f.gameVersion,'0.208.0-alpha');assert.equal(f.catalogVersion,catalog.catalogVersion);for(const row of f.roster)assert.ok(catalog.entities[row.entityId]);}
});

test('real desktop HTTP route authorizes catalog and new canonical assets through manifest integrity',async()=>{
 const {spawn}=await import('node:child_process'),{mkdtemp,rm}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path'),{createServer}=await import('node:net');
 const probe=createServer();
 await new Promise((resolve,reject)=>probe.once('error',reject).listen(0,'127.0.0.1',resolve));
 const port=probe.address().port;await new Promise(resolve=>probe.close(resolve));
 const home=await mkdtemp(join(tmpdir(),'kd-conduit-0208-'));
 const child=spawn(process.execPath,[new URL('../server.mjs',import.meta.url).pathname],{env:{...process.env,PORT:String(port),KAPPADEX_DATA_DIR:home},stdio:['ignore','pipe','pipe']});
 let logs='';child.stdout.on('data',d=>logs+=d);child.stderr.on('data',d=>logs+=d);
 try{
  const origin='http://127.0.0.1:'+port;let ok=false;
  for(let i=0;i<50;i++){try{const r=await fetch(origin+'/');if(r.ok){ok=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}
  assert.ok(ok,logs);
  for(const name of ['catalog.json',...art.map(x=>x[0])]){
   const r=await fetch(origin+'/assets/awentities/'+name);assert.equal(r.status,200,name);
   const bytes=Buffer.from(await r.arrayBuffer()),row=manifest.files[name];
   assert.equal(bytes.length,row.bytes,name);assert.equal(createHash('sha256').update(bytes).digest('hex'),row.sha256,name);
  }
  assert.equal(catalog.coverage.bytes,Object.values(manifest.files).reduce((n,r)=>n+r.bytes,0));
  assert.equal((await fetch(origin+'/assets/awentities/not-a-real-image.webp')).status,404);
 }finally{child.kill('SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),new Promise(r=>setTimeout(r,1500))]);await rm(home,{recursive:true,force:true})}
});
