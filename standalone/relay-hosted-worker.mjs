// Hosted FLV proof: supervised FFmpeg subprocess, no network output or retained artifact.
// Not an operating-system sandbox. Use only private staging until isolation is reviewed.
import {mkdir,lstat,rm} from 'node:fs/promises';
import path from 'node:path';
import {createFlvEncoder} from './relay-flv.mjs';
export async function checkHostedScratch(root){
 if(typeof root!=='string'||!path.isAbsolute(root))throw Error('Absolute private worker parent required.');
 const info=await lstat(root);
 if(!info.isDirectory()||info.isSymbolicLink()||process.platform!=='win32'&&(info.mode&0o077)!==0)throw Error('Private worker parent required.');
 const scratch=path.join(root,'hosted-encoder-work');
 try{await lstat(scratch);throw Error('Existing worker scratch requires operator review; no automatic deletion.')}catch(e){if(e.code!=='ENOENT')throw e}
 return scratch
}
export async function createHostedFlvWorker({encoder='ffmpeg',root}={}){
 const scratch=await checkHostedScratch(root);await mkdir(scratch,{mode:0o700});
 let inner,cleanup=null,canceled=false;
 try{inner=await createFlvEncoder({encoder,root:scratch})}catch(e){await rm(scratch,{recursive:true,force:true});throw e}
 function abort(){canceled=true;return clean()}
 function clean(){
  if(!cleanup)cleanup=(async()=>{await inner.abort();await rm(scratch,{recursive:true,force:true,maxRetries:3,retryDelay:100});try{await lstat(scratch);throw Error('Worker scratch not removed')}catch(e){if(e.code!=='ENOENT')throw e}})();
  return cleanup
 }
 return{
  write:async bytes=>{if(canceled||cleanup)throw Error('Worker is closed');await inner.write(bytes)},
  async finish(){if(canceled||cleanup)throw Error('Worker is closed');try{const receipt=await inner.finish();if(canceled)throw Error('Worker canceled');await clean();if(canceled)throw Error('Worker canceled');return{...receipt,retained:false}}catch(e){await clean();throw e}},
  abort
 }
}
