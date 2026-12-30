// Generated Lite is the canonical desktop frontend plus a single browser adapter.
// Run from any directory. This is also the Cloudflare Pages build step.
import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
import {models} from '../standalone/public/living-model-index.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
export const shared=['components.mjs','kenney-cues.mjs','model.mjs','link-evidence.mjs','link-draft-transaction.mjs','rejuv-link.mjs','rejuv-intelligence.mjs','rejuv-panel.mjs','kappalink-live.mjs','rejuv-worker.mjs','rejuv-link-MIT.txt','game-observation.mjs','link-tools.mjs','species-reference.mjs','input-dialog.mjs','private-sprite-preview.mjs','bulk-artwork.mjs','kappalink-ironmon.lua','kappalink-ironmon.txt','ironmon-LICENSE.txt','pokeapi-LICENSE.txt','lucide-LICENSE.txt','sprite-index.mjs','default-sprites.mjs','render.mjs','idle-media.mjs','idle-hark-kat.webm','idle-hark-orbital.mp4','idle-hark-orbital.webm','component-panel.mjs','effects.mjs','motion-package.mjs','vendor-confetti.mjs','app.mjs','living-interface.mjs','living-hardware.mjs','living-model-index.mjs','living-workspace.mjs','living-three.mjs','three-LICENSE.txt','desk.mjs','workspace-preferences.mjs','media.mjs','capture.mjs','diagnostics.mjs','debug-trace.mjs','broadcast-transport.mjs','local-output.mjs','native-pcm-worklet.mjs','overlay.mjs','style.css','pixelify-sans.ttf','pixelify-sans-OFL.txt','brand-tokens.css','brand-mark.svg','studio-mark.svg','brand-icons.svg','mascot.svg','platform.mjs','program-live-state.mjs','holding-presets.mjs','twitch-panel.mjs','twitch-chat.mjs','twitch-eventsub-lifecycle.mjs','twitch-eventsub-transport.mjs','twitch-audience.mjs','twitch-browser-session.mjs','twitch-browser-api.mjs','twitch-auth-callback.mjs',...['starting','brb'].flatMap(k=>Array.from({length:k==='starting'?12:19},(_,i)=>'holding-'+k+'-'+String(i).padStart(2,'0')+'.bin'))];
shared.push('conduit.mjs','conduit-presentation.mjs','conduit-panel.mjs','twitch-auth-policy.mjs','gameplay-event-id.mjs','gameplay-event-outbox.mjs','gameplay-delivery.mjs');
const source=join(root,'standalone/public'),target=join(root,'docs/lite'),sharedDir=join(target,'shared');
const write=process.argv.includes('--write');
function shell(html,overlay=false){
 const output=html.replace(/\b(href|src)="\/(brand-mark\.svg|studio-mark\.svg|brand-icons\.svg|mascot\.svg|brand-tokens\.css|style\.css|app\.mjs|living-workspace\.mjs|overlay\.mjs)(#[a-z-]+)?"/g,'$1="./shared/$2$3"').replace('href="/overlay"','href="./overlay.html"');
 if(overlay)return output.replace('<title>KappaDex Live · OBS Overlay</title>','<title>KappaDex Lite · Published output</title>').replace('<head>','<head><meta name="robots" content="noindex">');
 return output.replace('<body>','<body data-edition="lite">').replace('<title>KappaDex Live · Control Room</title>','<title>KappaDex Lite · Control Room</title><link rel="canonical" href="https://kappadex.site/lite/">').replace('GREENKAPPA LABS / LIVE','GREENKAPPA LABS / BROWSER').replace('<span>Live</span>','<span>Lite</span>').replace('>Publish to OBS</button>','>Publish locally</button>').replace("<link rel=\"icon\" type=\"image/svg+xml\" href=\"./shared/studio-mark.svg\">","<link rel=\"icon\" type=\"image/svg+xml\" href=\"./shared/brand-mark.svg\">").replace("<div class=\"app-brand\"><img src=\"./shared/studio-mark.svg\" width=\"52\" height=\"52\" alt=\"\">","<div class=\"app-brand\"><a class=\"gkl-lite-studio-home\" href=\"https://greenkappalabs.art/\" target=\"_blank\" rel=\"noopener\" aria-label=\"Open GreenKappa Labs in a new tab\" title=\"GreenKappa Labs — studio home\"><img src=\"./shared/studio-mark.svg\" width=\"52\" height=\"52\" alt=\"\"></a>");
}
if(write)mkdirSync(sharedDir,{recursive:true});
let drift=0;
function sync(relative,bytes){
 const dest=join(target,relative);let current;try{current=readFileSync(dest)}catch{}
 if(!current||!bytes.equals(current)){drift++;if(write){mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,bytes);console.log('Synced '+relative)}else console.error('Lite drift: '+relative)}
}
for(const name of shared){
 const bytes=readFileSync(name==='platform.mjs'?join(root,'website-tools/lite-platform.mjs'):join(source,name));
 if(name.endsWith('.mjs'))for(const m of bytes.toString('utf8').matchAll(/(?:from\s*|import\s*)['"]\.\/([^'"]+)['"]/g)){
  if(!shared.includes(m[1]))throw Error(name+' has unsynchronized static dependency '+m[1]);
 }
 sync('shared/'+name,bytes);
}
for(const name of ['index.html','overlay.html'])sync(name,Buffer.from(shell(readFileSync(join(source,name),'utf8'),name==='overlay.html')));
sync('twitch-auth.html',readFileSync(join(source,'twitch-auth.html')));
// First-party package only. Emit no extra file from source or the Lite destination.
const media='living-assets',mediaSource=join(source,media);
const manifestBytes=readFileSync(join(mediaSource,'manifest.json'));
const mediaSpec=JSON.parse(manifestBytes.toString('utf8'));
if(mediaSpec.format!==1||!mediaSpec.files||Object.keys(mediaSpec.files).length<11||Object.keys(mediaSpec.files).length>32)throw Error('Invalid bundled Living manifest');
if(write)mkdirSync(join(target,media),{recursive:true});
sync(media+'/manifest.json',manifestBytes);
for(const [name,v] of Object.entries(mediaSpec.files)){
 if(!/^[a-zA-Z0-9_-]+\.(webp|webm)$/.test(name))throw Error('Invalid Living asset filename');
 const bytes=readFileSync(join(mediaSource,name));
 if(bytes.length!==v.bytes||createHash('sha256').update(bytes).digest('hex')!==v.sha256)throw Error('Living checksum mismatch: '+name);
 sync(media+'/'+name,bytes);
}
const expectedMedia=new Set(['manifest.json',...Object.keys(mediaSpec.files)]);
for(const path of [mediaSource,join(target,media)])if(existsSync(path)&&readdirSync(path).some(n=>!expectedMedia.has(n)))throw Error('Unlisted bundled Living file');

// Owner-cleared first-party Living hardware only; never walk or export private imports.
const modelSource=join(root,'standalone/private-living'),modelTarget=join(target,'living-models');
if(write)mkdirSync(modelTarget,{recursive:true});
for(const [name,v] of Object.entries(models)){
 if(!/^[a-zA-Z0-9_-]+\.glb$/.test(name)||v.type!=='model/gltf-binary')throw Error('Invalid Living model manifest');
 const bytes=readFileSync(join(modelSource,name));
 if(bytes.length!==v.bytes||createHash('sha256').update(bytes).digest('hex')!==v.sha256)throw Error('Living model checksum mismatch: '+name);
 sync('living-models/'+name,bytes);
}
for(const dir of [modelSource,modelTarget])if(existsSync(dir)&&readdirSync(dir).some(n=>!Object.hasOwn(models,n)))throw Error('Unlisted Living model file');

// Only first-party, explicitly manifest-listed CONDUIT assets cross to Lite.
const conduitBase=join(source,'assets','awentities'),conduitManifest=readFileSync(join(conduitBase,'manifest.json')),conduitSpec=JSON.parse(conduitManifest);
if(conduitSpec.game!=='awentities'||!conduitSpec.files||Object.keys(conduitSpec.files).length<1||Object.keys(conduitSpec.files).length>4000)throw Error('Invalid CONDUIT bundled manifest');
const packRoot='shared/assets/awentities/';
for(const file of ['catalog.json','manifest.json'])sync(packRoot+file,readFileSync(join(conduitBase,file)));
for(const [name,v] of Object.entries(conduitSpec.files)){
 if(name!=='catalog.json'&&(!/^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.(?:webp|png|svg|webm)$/.test(name)||name.split('/').includes('..')))throw Error('Invalid CONDUIT asset path');
 const bytes=readFileSync(join(conduitBase,name));
 if(bytes.length!==v.bytes||createHash('sha256').update(bytes).digest('hex')!==v.sha256)throw Error('CONDUIT checksum mismatch: '+name);
 sync(packRoot+name,bytes);
}
const expectedConduit=new Set(['catalog.json','manifest.json',...Object.keys(conduitSpec.files)]);
function verifyConduitTree(dir,relative=''){for(const entry of readdirSync(dir,{withFileTypes:true})){const name=(relative?relative+'/':'')+entry.name;if(entry.isDirectory()){verifyConduitTree(join(dir,entry.name),name);continue}if(!entry.isFile()||!expectedConduit.has(name))throw Error('Unlisted CONDUIT asset: '+name)}}
verifyConduitTree(conduitBase);verifyConduitTree(join(target,packRoot));
const extras=readdirSync(sharedDir).filter(n=>n!=='assets'&&!shared.includes(n));
if(extras.length)throw Error('Unexpected Lite shared files: '+extras.join(', '));
console.log('Lite canonical files: '+(shared.length+3)+' plus 5 pinned models; '+(write?'updated ':'drift ')+drift);
if(drift&&!write)process.exitCode=1;
