// Only pinned, self-contained exports enter GLTFLoader.
import {models} from './living-model-index.mjs';
export async function modelBytes(name,api){
 const spec=models[name],local=api.asset(name);
 if(!spec||!local)throw Error('Interactive hardware is not installed in this edition.');
 const response=await fetch(local,{redirect:'error',cache:'no-store'});
 if(!response.ok||!response.body)throw Error('Interactive hardware is not installed; rendered artwork still works.');
 const reader=response.body.getReader(),bytes=new Uint8Array(spec.bytes);let used=0;
 try{while(true){const {value,done}=await reader.read();if(done)break;if(value.length>bytes.length-used)throw Error('Incorrect model size');bytes.set(value,used);used+=value.length}}
 finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 if(used!==spec.bytes||sha!==spec.sha256)throw Error('Model verification failed.');
 return bytes.buffer;
}
export async function renderHardware(canvas,name,api,summary,signal){
 const [T,bytes]=await Promise.all([import('./living-three.mjs'),modelBytes(name,api)]);
 signal.throwIfAborted();
 const manager=new T.Manager();
 manager.setURLModifier(url=>{if(!url.startsWith('blob:'))throw Error('External media not supported');return url});
 const model=await new T.Loader(manager).parseAsync(bytes,'');
 signal.throwIfAborted();
 const scene=new T.Scene(),cam=new T.Camera(-1,1,1,-1,.001,20),root=model.scene;
 const renderer=new T.Renderer({canvas,alpha:true,antialias:true});
 const field=name.startsWith('Field'),relay=name.startsWith('Relay');
 let frame,env,controls,resize,mix,disposed=false,screen;
 function dispose(){
  if(disposed)return;disposed=true;cancelAnimationFrame(frame);resize?.disconnect();controls?.dispose();mix?.stopAllAction();
  root.traverse(n=>{if(n.isMesh){n.geometry.dispose();n.material.dispose()}});
  screen?.dispose();env?.dispose();renderer.dispose();renderer.forceContextLoss();
 }
 signal.addEventListener('abort',dispose,{once:true});
 try{
  const pm=new T.PMREM(renderer),room=new T.Room();
  env=pm.fromScene(room,.035);scene.environment=env.texture;room.dispose();pm.dispose();
  const rails=name==='Rails.glb',dock=name==='Dock.glb';scene.environmentIntensity=dock?.42:rails?2: .85;
  if(dock)root.traverse(n=>{if(n.name==='Ceramic'&&n.material){n.material=n.material.clone();n.material.color.set(0x164f4a)}});
  if(rails)root.traverse(n=>{if(n.material?.name==='Jade')n.material.emissive.set(0x37b688);if(n.material?.name==='Steel')n.material.emissive.set(0x64817b)});
  const key=new T.Light(0xfff5df,dock?.65:rails?4:1.65);key.position.set(-2,3,5);
  scene.add(root,key,new T.Hemisphere(0xe4f4ff,0x96acc1,dock?.52:1.05));
  if(field){
   const face=document.createElement('canvas');face.width=832;face.height=528;
   const ctx=face.getContext('2d');ctx.fillStyle='#06192a';ctx.fillRect(0,0,832,528);
   for(const [i,text] of ['FIELD UNIT    /    02',summary.title,summary.party,summary.link].entries()){
    ctx.fillStyle=i===1?'white':'#8df3c6';ctx.font='bold '+(i===1?64:38)+'px sans-serif';ctx.fillText(text,36,88+112*i,754);
   }
   screen=new T.Texture(face);screen.flipY=false;screen.colorSpace=T.SRGB;
   root.traverse(n=>{if(n.material?.name==='OLED'){n.material.emissiveMap=screen;n.material.emissive.set(0xffffff);n.material.color.set(0);n.material.emissiveIntensity=1}});
   root.getObjectByName('12_Shield').rotation.x=-2.513274;
  }
  mix=new T.Mixer(root);controls=new T.Orbit(cam,canvas);controls.enablePan=false;controls.minZoom=.55;controls.maxZoom=3;
  const box=new T.Bounds().setFromObject(root),center=box.getCenter(new T.Vector()),size=box.getSize(new T.Vector()).length();
  function draw(){
   if(disposed)return;
   const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
   const ratio=Math.min(1.75,devicePixelRatio,1200/w,900/h);
   if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio))renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
   const half=(field?.158:relay?.105:size*(rails?.435:.51))*Math.max(1,h/w);
   cam.top=half;cam.bottom=-half;cam.left=-half*w/h;cam.right=-cam.left;cam.updateProjectionMatrix();
   renderer.render(scene,cam);canvas.dataset.triangles=renderer.info.render.triangles;
  }
  function reset(){
   controls.target.copy(center);cam.zoom=1;
   cam.position.copy(center).add(relay?new T.Vector(.25,-.85,.27):new T.Vector(.28,-.36,.92));
   cam.up.set(0,relay?0:1,relay?1:0);controls.update();draw();
  }
  controls.addEventListener('change',draw);
  resize=new ResizeObserver(draw);resize.observe(canvas);reset();
  function play(clips){
   cancelAnimationFrame(frame);mix.stopAllAction();
   const list=model.animations.filter(a=>clips.includes(a.name));if(!list.length)return;
   const duration=Math.max(...list.map(a=>a.duration));
   for(const clip of list){const a=mix.clipAction(clip);a.reset().setLoop(T.Once,1);a.clampWhenFinished=true;a.play()}
   const start=performance.now();
   function step(now){
    if(disposed)return;
    const t=document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches?duration:Math.min(duration,(now-start)/1000);
    mix.setTime(t);canvas.dataset.pose=String(t);draw();if(t<duration)frame=requestAnimationFrame(step);
   }
   step(start);
  }
  return {reset,play,clips:model.animations.map(a=>a.name),turn:angle=>{
   const v=cam.position.clone().sub(controls.target).applyAxisAngle(cam.up,angle);cam.position.copy(controls.target).add(v);controls.update();
  }};
 }catch(e){dispose();throw e}
}
