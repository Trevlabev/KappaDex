// Canonical browser-safe modules are authored once in standalone/public.
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
export const shared=['components.mjs','model.mjs','render.mjs','component-panel.mjs','effects.mjs','vendor-confetti.mjs'];
const source=join(root,'standalone/public'),target=join(root,'docs/lite/shared');
const write=process.argv.includes('--write');
if(write)mkdirSync(target,{recursive:true});
let drift=0;
for(const name of shared){
 const bytes=readFileSync(join(source,name));let dest;
 try{dest=readFileSync(join(target,name))}catch{}
 if(!dest||!bytes.equals(dest)){drift++;if(write){writeFileSync(join(target,name),bytes);console.log('Synced '+name)}else console.error('Lite drift: '+name)}
 // Reject shared imports that are not explicitly included in the public allowlist.
 for(const m of bytes.toString('utf8').matchAll(/(?:from\s*|import\s*)['"]\.\/([^'"]+)['"]/g)){
  if(!shared.includes(m[1]))throw Error(name+' has unsynchronized dependency '+m[1]);
 }
}
const extras=readdirSync(target).filter(n=>!shared.includes(n));
if(extras.length)throw Error('Unexpected Lite shared files: '+extras.join(', '));
console.log('Lite shared modules: '+shared.length+'; '+(write?'updated ':'drift ')+drift);
if(drift&&!write)process.exitCode=1;
