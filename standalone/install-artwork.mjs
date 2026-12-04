import {createHash,randomUUID} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {mkdir,stat,rename,rm,readFile,lstat} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline/promises';
import path from 'node:path';import os from 'node:os';
const approved=new Set(['3d08d65a30b8b31a1ff3d30eb6ebf7983f5a148951604a4843d8a262bc8dd267','cb5fe293b6cd99b4fce7f744202bd16a37be90204b918ee86969f33e6b6c6754']);
const home=process.env.KAPPADEX_DATA_DIR||path.join(os.homedir(),'.kappadex-live'),dest=process.env.KAPPADEX_LIBRARY_DIR||path.join(home,'library-pack');
let temp,verified;
try{
 let input=process.argv[2];if(!input){const rl=createInterface({input:process.stdin,output:process.stdout});try{input=(await rl.question('Path to authorized KappaDex v0.1/v0.2 ZIP: ')).trim().replace(/^"(.*)"$/,'$1')}finally{rl.close()}}
 if(!input)throw Error('No archive selected.');const source=path.resolve(input),info=await stat(source);if(!info.isFile()||info.size>1024*1024*1024)throw Error('Expected a ZIP under 1 GB.');
 const parent=path.dirname(dest);await mkdir(parent,{recursive:true});try{await lstat(dest);throw Error('Library already exists. Move it to a backup location manually first; nothing overwritten.')}catch(e){if(e.code!=='ENOENT')throw e}
 temp=path.join(parent,'kd-import-'+randomUUID());await mkdir(temp);verified=path.join(temp,'verified.zip');
 // Hash a private copy, then extract exactly the verified bytes, avoiding a source-swap race.
 const {copyFile}=await import('node:fs/promises');await copyFile(source,verified);
 const hash=createHash('sha256');for await(const chunk of createReadStream(verified))hash.update(chunk);if(!approved.has(hash.digest('hex')))throw Error('Archive checksum does not match either verified pack. Nothing extracted.');
 const extract=path.join(temp,'pack');await mkdir(extract);
 const tar=process.platform==='win32'?path.join(process.env.SystemRoot||'C:\\Windows','System32','tar.exe'):'bsdtar';
 await new Promise((resolve,reject)=>{const child=spawn(tar,['-xf',verified,'-C',extract],{stdio:'inherit',windowsHide:true});child.once('error',reject);child.once('exit',code=>code===0?resolve():reject(Error('Archive extraction failed.')))});
 const catalog=JSON.parse(await readFile(path.join(extract,'catalog.json'),'utf8'));if(catalog.schema!==1||!Array.isArray(catalog.sprites))throw Error('Catalog invalid.');
 try{await lstat(dest);throw Error('Library destination appeared during installation. Nothing overwritten.')}catch(e){if(e.code!=='ENOENT')throw e}
 await rename(extract,dest);console.log('Verified local artwork installed. In KappaDex, open Artwork and reload local library.');
}catch(e){console.error('Artwork installation: '+e.message);process.exitCode=1}finally{if(temp)await rm(temp,{recursive:true,force:true})}
