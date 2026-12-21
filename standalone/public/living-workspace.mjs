// Private operator UI only. No renderer or startup media in the Program shell.
import { loadBundledLivingClip } from './living-interface.mjs';
import { models } from './living-model-index.mjs';
const labels=Object.freeze({'Field02-Compact.glb':'Field Unit','Relay-Compact.glb':'Relay','Dock.glb':'PC Dock','Meridian.glb':'Meridian','Rails.glb':'Studio Rails'});
// Boot from the shared shell, independently of game/state initialization.
export function mountLivingStartup({moduleURL=import.meta.url,loadClip=loadBundledLivingClip}={}){
 const tile=document.getElementById('kd-field-startup');
 if(!tile||tile.dataset.started)return;
 tile.dataset.started='true';
 const match=matchMedia('(prefers-reduced-motion: reduce)');
 const abort=new AbortController();
 let stopped=false,video=null,src=null,timeout=null;
 const stop=()=>{
  if(stopped)return;stopped=true;
  clearTimeout(timeout);abort.abort();
  document.removeEventListener('keydown',onKey,true);
  document.removeEventListener('visibilitychange',onVisibility);
  match.removeEventListener('change',onMotion);
  window.removeEventListener('pagehide',stop);
  if(video){video.onended=null;video.onerror=null;video.pause();video.removeAttribute('src');video.load();}
  tile.remove();if(src)URL.revokeObjectURL(src);
 };
 const onVisibility=()=>{if(document.hidden)stop()};
 const onMotion=()=>{if(match.matches)stop()};
 const onKey=e=>{e.preventDefault();e.stopImmediatePropagation();if(e.key==='Escape')stop()};
 if(match.matches||document.hidden){stop();return}
 // Bound the entire operation, including any stalled manifest/media request.
 timeout=setTimeout(stop,7600);
 tile.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();stop()});
 document.addEventListener('keydown',onKey,true);
 document.addEventListener('visibilitychange',onVisibility);
 match.addEventListener('change',onMotion);
 window.addEventListener('pagehide',stop,{once:true});
 void loadClip('startup',{moduleURL,request:(url,options)=>fetch(url,{...options,signal:abort.signal})}).then(blob=>{
  if(stopped)return;if(!blob||document.hidden){stop();return}
  video=document.createElement('video');video.muted=true;video.defaultMuted=true;video.playsInline=true;
  video.setAttribute('aria-hidden','true');src=URL.createObjectURL(blob);
  video.onended=stop;video.onerror=stop;video.src=src;tile.append(video);
  video.play().catch(stop);
 }).catch(stop);
 return stop;
}
if(typeof document!=='undefined')mountLivingStartup();

export function mountLivingWorkspace({moduleURL=import.meta.url}={}){
 const asset=(name)=>new URL('../living-assets/'+name,moduleURL).href;
 const model=(name)=>Object.hasOwn(models,name)?new URL('../living-models/'+name,moduleURL).href:'';
 const buttons=[...document.querySelectorAll('[data-living-tab]')];
 for(const button of buttons){
  const pic=document.createElement('img');pic.alt='';pic.className='kd-dimensional-tab';pic.draggable=false;
  pic.addEventListener('load',()=>button.classList.add('kd-dimensional-ready'),{once:true});
  pic.src=asset('tab-'+button.dataset.livingTab+'.webp');button.prepend(pic);
 }
 const dialog=document.createElement('dialog');dialog.className='kd-living-3d';dialog.setAttribute('aria-label','Explore Living hardware');
 const heading=document.createElement('h3');heading.textContent='Explore Living hardware';
 const close=document.createElement('button');close.type='button';close.textContent='Close';close.autofocus=true;close.onclick=()=>dialog.close();
 const selector=document.createElement('select');selector.setAttribute('aria-label','Hardware model');
 for(const [name,label] of Object.entries(labels))selector.add(new Option(label,name));
 const notice=document.createElement('p');notice.setAttribute('role','status');
 const surface=document.createElement('div');surface.className='kd-hardware-stage';
 const actions=document.createElement('div');actions.className='actions';
 dialog.append(heading,close,selector,notice,surface,actions);document.body.append(dialog);
 let controller=null,request=0,opener=null;
 function cancelView(){request++;controller?.abort();controller=null;surface.replaceChildren();actions.replaceChildren();}
 dialog.addEventListener('close',()=>{cancelView();opener?.focus();opener=null;});
 window.addEventListener('pagehide',cancelView,{once:true});
 function action(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;actions.append(b);}
 async function load(name){
  if(!dialog.open||!model(name))return;
  cancelView();const generation=request;const local=new AbortController();controller=local;
  notice.textContent='Opening '+labels[name]+'…';
  const still=document.createElement('img');still.alt=labels[name];
  const stillName={'Field02-Compact.glb':'Field02.webp','Relay-Compact.glb':'Relay.webp','Dock.glb':'Dock.webp','Meridian.glb':'Meridian.webp','Rails.glb':'tab-studio.webp'};
  still.src=asset(stillName[name]);surface.append(still);
  const canvas=document.createElement('canvas');surface.append(canvas);
  try{
   const {renderHardware}=await import('./living-hardware.mjs');
   const engine=await renderHardware(canvas,name,{asset:model},{title:document.querySelector('#archive-title')?.textContent||'Your adventure',party:'PRIVATE HARDWARE',link:'KAPPADEX · LIVING'},local.signal);
   if(generation!==request||local.signal.aborted)return;still.remove();notice.textContent='Drag to rotate · scroll to zoom.';
   action('Reset view',engine.reset);action('Turn left',()=>engine.turn(-Math.PI/8));action('Turn right',()=>engine.turn(Math.PI/8));
   for(const clip of engine.clips)action(clip,()=>engine.play([clip]));
  }catch{if(generation===request){canvas.remove();notice.textContent='Interactive model unavailable. Showing the original hardware artwork.';}}
 }
 selector.onchange=()=>void load(selector.value);
 const placement=[
  [document.querySelector('#live-party-panel'), 'Field02-Compact.glb', 'Explore Field Unit'],
  [document.querySelector('.kd-living-readout'), 'Meridian.glb', 'Explore Adventure hardware'],
  [document.querySelector('#parts')?.parentElement, 'Rails.glb', 'Explore Studio hardware'],
  [document.querySelector('#kd-trainer-box'), 'Dock.glb', 'Explore PC hardware']
 ];
 for(const [target,name,label] of placement){
  if(!target)continue;
  const b=document.createElement('button');b.type='button';b.className='kd-explore-hardware';b.textContent=label;
  b.onclick=()=>{if(dialog.open)return;opener=b;selector.value=name;dialog.showModal();void load(name)};target.append(b);
 }
}
