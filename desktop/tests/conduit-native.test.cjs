const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {createConduitReader,conduitPath}=require('../link-conduit.cjs');
test('fixed Godot source paths and bounded read after consent',async()=>{
 assert.equal(conduitPath('win32',{APPDATA:'C:/User/AppData/Roaming'},'C:/User').replaceAll('\\','/'),'C:/User/AppData/Roaming/Godot/app_userdata/AWEntities- IRREGULAR/kappalink-conduit-v1.json');
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'conduit-native-'));try{
 const file=path.join(dir,'kappalink-conduit-v1.json'),grant=path.join(dir,'grant.json');await fs.writeFile(file,'{"game":"awentities"}');
 const reader=createConduitReader({file,grant});
 assert.equal((await reader.read()).status,'consent-required');assert.equal((await reader.connect(false)).status,'cancelled');assert.equal((await reader.read()).status,'consent-required');
 assert.equal((await reader.connect(true)).status,'connected');assert.equal((await reader.read()).raw,'{"game":"awentities"}');
 const next=createConduitReader({file,grant});assert.equal((await next.resume()).status,'connected');
 await fs.unlink(file);assert.equal((await next.read()).status,'waiting');
 await fs.writeFile(file,Buffer.alloc(2097153));assert.equal((await next.read()).status,'invalid');
 await fs.unlink(file);try{await fs.symlink(grant,file);assert.equal((await next.read()).status,'invalid')}catch(e){if(process.platform!=='win32'||e.code!=='EPERM')throw e;}
 await next.disconnect();assert.equal((await next.read()).status,'consent-required');assert.equal((await createConduitReader({file,grant}).resume()).status,'consent-required');
 }finally{await fs.rm(dir,{recursive:true,force:true})}
});
