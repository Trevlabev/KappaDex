const {test}=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {createLiveSetup}=require('../link-live-setup.cjs');
async function expectSetup(run,want){const r=await run;assert.equal(r.status,want,JSON.stringify(r));}
async function fixture(t,{crlf=false}={}){
 const base=await fs.mkdtemp(path.join(os.tmpdir(),'kd-live-install-'));t.after(()=>fs.rm(base,{recursive:true,force:true}));
 const root=path.join(base,'game'),profile=path.join(base,'profile');
 await fs.mkdir(path.join(root,'patch'),{recursive:true});await fs.mkdir(path.join(root,'Data'));await fs.mkdir(profile);
 await fs.writeFile(path.join(root,'Rejuvenation.exe'),'MZ synthetic fixture');
 await fs.writeFile(path.join(root,'Game.ini'),'[Game]\r\nTitle=Pokémon Rejuvenation\r\n');
 await fs.writeFile(path.join(root,'Modding.txt'),'Scripts overriding works differently. Add extra scripts into patch/Mods directory.');
 await fs.writeFile(path.join(root,'Game.rxdata'),'private save sentinel');
 const source=path.resolve(__dirname,'../../adapters/rejuvenation/KappaLink.rb');
 const adapter=crlf?path.join(base,'bundle-crlf.rb'):source;
 if(crlf)await fs.writeFile(adapter,(await fs.readFile(source,'utf8')).replace(/\r?\n/g,'\r\n'));
 return {root,profile,adapter,setup:createLiveSetup({profile,adapter})};
}
test('setup is explicit, installs only the bundled adapter, and resumes without touching a save',async t=>{
 const {root,profile,adapter,setup}=await fixture(t);
 assert.equal((await setup.install(root,{version:'14.0.27',consent:false})).status,'denied');
 assert.equal((await setup.install(root,{version:'14.0.24',consent:true})).status,'version');
 await expectSetup(setup.install(root,{version:'14.0.27',consent:true}),'installed');
 const mod=path.join(root,'patch','Mods','KappaLink.rb');
 assert.deepEqual(await fs.readFile(mod),Buffer.from((await fs.readFile(adapter,'utf8')).replace(/\r\n/g,'\n')));
 assert.equal(await fs.readFile(path.join(root,'Game.rxdata'),'utf8'),'private save sentinel');
 assert.equal((await createLiveSetup({profile,adapter}).resume()).status,'ready');
 assert.equal((await setup.read()).status,'waiting');
 const bytes=Buffer.from('KDL1 synthetic fixture');
 await fs.writeFile(path.join(root,'KappaLink','live.kdl'),bytes);
 assert.deepEqual(Buffer.from((await setup.read()).bytes),bytes);
 assert.equal((await setup.forget()).status,'forgotten');
 assert.equal((await createLiveSetup({profile,adapter}).resume()).status,'unconfigured');
 assert.deepEqual(await fs.readFile(mod),Buffer.from((await fs.readFile(adapter,'utf8')).replace(/\r\n/g,'\n')));
});
test('existing mods and existing unowned telemetry are never overwritten',async t=>{
 const {root,setup}=await fixture(t);await fs.mkdir(path.join(root,'patch','Mods'));
 const dest=path.join(root,'patch','Mods','KappaLink.rb');await fs.writeFile(dest,'owner version');
 await expectSetup(setup.install(root,{version:'14.0.27',consent:true}),'conflict');
 assert.equal(await fs.readFile(dest,'utf8'),'owner version');
 await fs.unlink(dest);await fs.mkdir(path.join(root,'KappaLink'));await fs.writeFile(path.join(root,'KappaLink','private.txt'),'not ours');
 await expectSetup(setup.install(root,{version:'14.0.27',consent:true}),'conflict');
 assert.equal(await fs.readFile(path.join(root,'KappaLink','private.txt'),'utf8'),'not ours');
});
test('malformed or changed adapter or symlink does not produce a native snapshot',async t=>{
 const {root,profile,adapter,setup}=await fixture(t);
 const wrong=path.join(profile,'bad.rb');await fs.writeFile(wrong,'not the bundled adapter');
 assert.equal((await createLiveSetup({profile,adapter:wrong}).install(root,{version:'14.0.27',consent:true})).status,'unsupported');
 const st=await setup.install(root,{version:'14.0.27',consent:true});assert.equal(st.status,'installed',JSON.stringify(st));
 const other=path.join(profile,'other');await fs.writeFile(other,'private');
 const snap=path.join(root,'KappaLink','live.kdl');try{await fs.symlink(other,snap)}catch(e){if(e.code==='EPERM'||e.code==='EACCES'){t.diagnostic('Symlink fixture unavailable');return}throw e}
 assert.equal((await setup.read()).status,'blocked');
 await fs.writeFile(path.join(root,'patch','Mods','KappaLink.rb'),'changed');
 assert.equal((await createLiveSetup({profile,adapter}).resume()).status,'conflict');
});

test('installed Ruby producer streams into the chosen game folder even with a different working directory',async t=>{
 const {root,profile,setup}=await fixture(t);
 const {spawnSync}=require('node:child_process');
 const runner=path.resolve(__dirname,'../../adapters/rejuvenation/fixture.rb');
 await expectSetup(setup.install(root,{version:'14.0.27',consent:true}),'installed');
 const installed=path.join(root,'patch','Mods','KappaLink.rb');
 const run=spawnSync('ruby',['--disable-gems',runner,installed],{cwd:profile,timeout:15000});
 if(run.error?.code==='ENOENT')return t.skip('Ruby interpreter unavailable');
 assert.equal(run.status,0,String(run.stderr));
 assert.ok(await fs.stat(path.join(root,'KappaLink','live.kdl')));
 await assert.rejects(fs.stat(path.join(profile,'KappaLink')),/ENOENT/);
 const {unpackLive,liveSession}=await import('../../standalone/public/kappalink-live.mjs');
 const {observeRejuvSave}=await import('../../standalone/public/rejuv-link.mjs');
 const {bootstrapObservedRoster,bindObservedRoster}=await import('../../standalone/public/rejuv-intelligence.mjs');
 const {defaults}=await import('../../standalone/public/model.mjs');
 const raw1=await fs.readFile(path.join(profile,'1.bin')),raw2=await setup.read();
 assert.equal(raw2.status,'frame');
 const tim=b=>Number(Buffer.from(b).subarray(0,Buffer.from(b).indexOf(10)).toString().split(' ')[5]);
 const first=unpackLive(raw1,tim(raw1)),second=unpackLive(raw2.bytes,tim(raw2.bytes));
 const key=new Uint8Array(32),saved=await observeRejuvSave(first.payload,key),advanced=await observeRejuvSave(second.payload,key);
 const draft=bootstrapObservedRoster(defaults(),saved),binding=bindObservedRoster(draft,saved);
 const session=liveSession(),context={draft,binding,saved,now:first.time};
 session.accept(first,saved,context);
 const update=session.accept(second,advanced,{...context,now:second.time});
 assert.equal(update.roster.party[0].hp,0);
 assert.equal(draft.party[0].hp,40);
 assert.equal(await fs.readFile(path.join(root,'Game.rxdata'),'utf8'),'private save sentinel');
});

test('a Windows CRLF checkout still pins the same adapter and installs canonical LF',async t=>{
 const {root,profile,adapter}=await fixture(t);
 const original=(await fs.readFile(adapter,'utf8')).replace(/\r\n/g,'\n');
 const checkout=path.join(profile,'windows-checkout.rb');
 await fs.writeFile(checkout,original.replace(/\n/g,'\r\n'));
 const manager=createLiveSetup({profile,adapter:checkout});
 await expectSetup(manager.install(root,{version:'14.0.27',consent:true}),'installed');
 assert.equal(await fs.readFile(path.join(root,'patch','Mods','KappaLink.rb'),'utf8'),original);
});

test('previously managed folder reconnects after owner removes the old mod; no existing file is replaced',async t=>{
 const {root,profile,adapter,setup}=await fixture(t);
 const mod=path.join(root,'patch','Mods','KappaLink.rb'),spool=path.join(root,'KappaLink');
 await fs.mkdir(path.dirname(mod));await fs.mkdir(spool);
 await fs.writeFile(mod,'pretend existing mod, must not be replaced');
 await fs.writeFile(path.join(spool,'sentinel'),'existing spool');
 await fs.writeFile(path.join(profile,'kappalink-live-setup-v1.json'),JSON.stringify({
  version:'14.0.27',sha:'26db80458524e1a7d71a68cf437bf3598de2ed8670017645752844ee7bc3af82',root
 }));
 assert.equal((await setup.resume()).status,'conflict');
 await expectSetup(setup.install(root,{version:'14.0.27',consent:true}),'conflict');
 assert.equal(await fs.readFile(mod,'utf8'),'pretend existing mod, must not be replaced');
 await fs.rename(mod,path.join(root,'previous-kappalink.txt'));
 await expectSetup(setup.install(root,{version:'14.0.27',consent:true}),'installed');
 assert.equal(await fs.readFile(mod,'utf8'),(await fs.readFile(adapter,'utf8')).replace(/\r\n/g,'\n'));
 assert.equal(await fs.readFile(path.join(spool,'sentinel'),'utf8'),'existing spool');
 assert.equal(await fs.readFile(path.join(root,'Game.rxdata'),'utf8'),'private save sentinel');
 assert.equal((await createLiveSetup({profile,adapter}).resume()).status,'ready');
});


test('managed upgrade accepts a second path spelling for the same approved folder, but not a different folder',async t=>{
 const {root,profile,setup}=await fixture(t);
 const oldSHA='26db80458524e1a7d71a68cf437bf3598de2ed8670017645752844ee7bc3af82';
 const base=path.dirname(root),alias=path.join(base,'approved-alias');
 // Resolve an alias in a parent, never accept a final symlink as a game root.
 const container=path.join(base,'actual');await fs.mkdir(container);await fs.rename(root,path.join(container,'game'));
 try{await fs.symlink(container,alias,process.platform==='win32'?'junction':'dir')}catch(e){if(['EACCES','EPERM'].includes(e.code))return t.skip('Symlink fixture unavailable');throw e;}
 const actual=path.join(container,'game'),legacy=path.join(alias,'game');
 await fs.writeFile(path.join(profile,'kappalink-live-setup-v1.json'),JSON.stringify({version:'14.0.27',sha:oldSHA,root:legacy}));
 await expectSetup(setup.install(actual,{version:'14.0.27',consent:true}),'installed');
 await expectSetup(setup.resume(),'ready');
 await fs.rename(actual,root);
 await expectSetup(setup.install(root,{version:'14.0.27',consent:true}),'unsupported');
});

test('private game sprite read is scoped to the approved install and exact species/form/palette',async t=>{
 const {root,profile,adapter,setup}=await fixture(t);
 const folder=path.join(root,'Graphics','Battlers','ogerpon');
 await fs.mkdir(folder,{recursive:true});
 const png=Buffer.alloc(45);Buffer.from('89504e470d0a1a0a0000000d49484452','hex').copy(png);
 png.writeUInt32BE(384,16);png.writeUInt32BE(384,20);
 await fs.writeFile(path.join(folder,'2.png'),png);
 const key={species:'OGERPON',form:2,shiny:true};
 await expectSetup(setup.sprite(key),'unconfigured');
 await expectSetup(setup.install(root,{version:'14.0.27',consent:true}),'installed');
 const manager=createLiveSetup({profile,adapter});
 const art=await manager.sprite(key);
 assert.equal(art.status,'sprite');
 assert.deepEqual(art.crop,{x:192,y:0,width:192,height:192});
 assert.deepEqual(Buffer.from(art.bytes),png);
 const female=Buffer.from(png);female.writeUInt32BE(512,16);
 await fs.writeFile(path.join(folder,'2f.png'),female);
 assert.equal((await manager.sprite({...key,female:true})).crop.x,256);
 assert.equal((await manager.sprite({...key,female:false})).crop.x,192);
 assert.equal((await manager.sprite({...key,female:'../'})).status,'unsupported');
 await fs.unlink(path.join(folder,'2f.png'));
 assert.equal((await manager.sprite({...key,female:true})).crop.x,192);
 assert.equal((await manager.sprite({...key,form:0})).status,'missing');
 assert.equal((await manager.sprite({...key,species:'../Ogerpon'})).status,'unsupported');
 assert.equal((await manager.sprite({...key,path:'Game.rxdata'})).status,'unsupported');
 png.writeUInt32BE(192,16);await fs.writeFile(path.join(folder,'2.png'),png);
 assert.equal((await manager.sprite(key)).status,'missing');
 assert.equal((await manager.sprite({...key,shiny:false})).status,'sprite');
 await fs.rename(folder,path.join(root,'outside'));
 try{await fs.symlink(path.join(root,'outside'),folder,process.platform==='win32'?'junction':'dir');}
 catch(e){if(['EACCES','EPERM'].includes(e.code))return;throw e;}
 assert.equal((await manager.sprite({...key,shiny:false})).status,'blocked');
});
test('lineage reads require managed adapter, bounded digest name and regular receipt',async t=>{
 const {root,setup}=await fixture(t),digest='d'.repeat(64);
 assert.equal(await setup.lineage(digest),null);
 await expectSetup(setup.install(root,{version:'14.0.27',consent:true}),'installed');
 const file=path.join(root,'KappaLink',digest+'.kdi');
 await fs.writeFile(file,'receipt');
 assert.equal(await setup.lineage(digest),'receipt');
 assert.equal(await setup.lineage('../Game.rxdata'),null);
 await fs.writeFile(file,Buffer.alloc(131073));
 assert.equal(await setup.lineage(digest),null);
 await fs.unlink(file);
 try{await fs.symlink(path.join(root,'Game.rxdata'),file)}catch(e){if(e.code==='EPERM')return;throw e}
 assert.equal(await setup.lineage(digest),null);
});

test('compact game sprites use the exact local icon form and shiny pair',async t=>{
 const {root,setup}=await fixture(t);
 await expectSetup(setup.install(root,{version:'14.0.27',consent:true}),'installed');
 const concat=(...p)=>Buffer.concat(p.map(x=>Buffer.isBuffer(x)?x:Buffer.from(x)));
 const n=x=>Buffer.from([x===0?0:x+5]), txt=x=>concat('"',n(x.length),x), sym=x=>concat(':',n(x.length),x), i=x=>concat('i',n(x));
 const hash=(...pairs)=>concat('{',n(pairs.length),...pairs.flat());
 const obj=(...pairs)=>concat('o',sym('S'),n(pairs.length),...pairs.flatMap(([k,v])=>[sym(k),v]));
 const form='Exact';
 const cat=concat(Buffer.from([4,8]),hash([sym('TESTMON'),obj(['@forms',hash([i(2),txt(form)])],['@pokemonData',hash([txt(form),obj(['@dexnum',i(84)])])])]));
 await fs.writeFile(path.join(root,'Data','mons.dat'),cat);
 const folder=path.join(root,'Graphics','Icons','Pokemon');await fs.mkdir(folder,{recursive:true});
 const png=Buffer.alloc(45);Buffer.from('89504e470d0a1a0a0000000d49484452','hex').copy(png);png.writeUInt32BE(256,16);png.writeUInt32BE(192,20);
 await fs.writeFile(path.join(folder,'icon084.png'),png);
 const art=await setup.sprite({species:'TESTMON',form:2,shiny:true,presentation:'party'});
 assert.equal(art.status,'sprite');
 assert.equal(art.frames,2);
 assert.deepEqual(art.crop,{x:128,y:128,width:128,height:64});
 assert.equal((await setup.sprite({species:'TESTMON',form:1,shiny:true,presentation:'party'})).status,'missing');
});

test('explicit selection recovers a byte-verified CRLF adapter without overwriting mod or save',async t=>{
 const {root,profile,adapter,setup}=await fixture(t);
 const dest=path.join(root,'patch','Mods','KappaLink.rb');
 await fs.mkdir(path.dirname(dest));await fs.mkdir(path.join(root,'KappaLink'));
 const exact=(await fs.readFile(adapter,'utf8')).replace(/\r?\n/g,'\r\n');
 await fs.writeFile(dest,exact);
 assert.equal((await setup.resume()).status,'unconfigured');
 await expectSetup(setup.install(root,{version:'14.0.27',consent:true}),'ready');
 assert.equal(await fs.readFile(dest,'utf8'),exact);
 assert.equal(await fs.readFile(path.join(root,'Game.rxdata'),'utf8'),'private save sentinel');
 assert.equal((await createLiveSetup({profile,adapter}).resume()).status,'ready');
 const next=path.join(path.dirname(profile),'new-profile');await fs.mkdir(next);
 assert.equal((await createLiveSetup({profile:next,legacyProfile:profile,adapter}).resume()).status,'ready');
});

for(const missing of ['both','adapter','telemetry'])test('managed recovery restores missing '+missing+' without manufacturing telemetry',async t=>{
 const {root,profile,adapter,setup}=await fixture(t,{crlf:true}),mod=path.join(root,'patch','Mods','KappaLink.rb'),spool=path.join(root,'KappaLink');
 await expectSetup(setup.install(root,{version:'14.0.27',consent:true}),'installed');
 await fs.writeFile(path.join(path.dirname(mod),'Unrelated.rb'),'unrelated');
 if(missing!=='telemetry')await fs.unlink(mod);
 if(missing!=='adapter')await fs.rmdir(spool);
 const restarted=createLiveSetup({profile,adapter});
 await expectSetup(restarted.resume(),'ready');
 assert.equal(await fs.readFile(mod,'utf8'),(await fs.readFile(adapter,'utf8')).replace(/\r\n/g,'\n'));
 assert.deepEqual(await fs.readdir(spool),[]);
 await expectSetup(restarted.read(),'waiting');
 await expectSetup(restarted.install(root,{version:'14.0.27',consent:true}),'ready');
 assert.deepEqual((await fs.readdir(path.dirname(mod))).sort(),['KappaLink.rb','Unrelated.rb']);
});

test('legacy profile migrates a verified install; Forget prevents importing it again',async t=>{
 const {root,profile,adapter,setup}=await fixture(t);
 await expectSetup(setup.install(root,{version:'14.0.27',consent:true}),'installed');
 const next=path.join(path.dirname(profile),'new');await fs.mkdir(next);
 const opts={profile:next,legacyProfile:profile,adapter},manager=createLiveSetup(opts);
 await fs.unlink(path.join(root,'patch','Mods','KappaLink.rb'));await fs.rmdir(path.join(root,'KappaLink'));
 await expectSetup(manager.resume(),'ready');
 assert.equal(JSON.parse(await fs.readFile(path.join(next,'kappalink-live-setup-v1.json'),'utf8')).root,await fs.realpath(root));
 await expectSetup(manager.forget(),'forgotten');
 await expectSetup(createLiveSetup(opts).resume(),'unconfigured');
});

test('recognized historical adapter upgrades once with a non-executable exact backup',async t=>{
 const old=process.env.KD_HISTORICAL_ADAPTER;
 if(!old)return t.skip('Provide the canonical 987f75d historical fixture with KD_HISTORICAL_ADAPTER');
 const {root,profile,adapter}=await fixture(t),spool=path.join(root,'KappaLink'),mods=path.join(root,'patch','Mods'),dest=path.join(mods,'KappaLink.rb');
 const bytes=await fs.readFile(old);assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex'),'26db80458524e1a7d71a68cf437bf3598de2ed8670017645752844ee7bc3af82');
 await fs.mkdir(mods);await fs.mkdir(spool);await fs.writeFile(dest,bytes);
 await fs.writeFile(path.join(mods,'unrelated.rb'),'keep');
 await fs.writeFile(path.join(profile,'kappalink-live-setup-v1.json'),JSON.stringify({version:'14.0.27',sha:'26db80458524e1a7d71a68cf437bf3598de2ed8670017645752844ee7bc3af82',root}));
 const manager=createLiveSetup({profile,adapter}),phases=[];
 assert.deepEqual(await manager.resume({onPhase:p=>phases.push(p)}),{status:'ready',action:'updated'});
 assert.deepEqual(phases,['updating']);assert.deepEqual(await fs.readFile(dest),Buffer.from((await fs.readFile(adapter,'utf8')).replace(/\r\n/g,'\n')));
 const entries=await fs.readdir(mods),backups=entries.filter(x=>x.endsWith('.bak'));
 assert.equal(backups.length,1);assert.deepEqual(await fs.readFile(path.join(mods,backups[0])),bytes);
 assert.deepEqual(await manager.resume(),{status:'ready',action:'reused'});
 assert.deepEqual(await fs.readdir(mods),entries);
 await expectSetup(manager.read(),'waiting');
});
