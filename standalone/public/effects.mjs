import confetti from './vendor-confetti.mjs';

// An initial snapshot, reconnect, skipped revision or counter reset is never a celebration.
export function shouldCelebrate(previous,next){
 return !!(previous&&next&&previous.instance&&previous.instance===next.instance&&
 Number.isSafeInteger(previous.revision)&&Number.isSafeInteger(next.revision)&&next.revision===previous.revision+1&&
 previous.enabled===true&&next.enabled===true&&Number.isSafeInteger(previous.shiny)&&Number.isSafeInteger(next.shiny)&&next.shiny>previous.shiny);
}
export function celebrate(container,theme){
 if(!container||container.clientWidth<1||container.clientHeight<1||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return false;
 if(container.querySelector(':scope > .kd-celebration'))return false;
 const canvas=document.createElement('canvas');
 canvas.className='kd-celebration';canvas.setAttribute('aria-hidden','true');
 canvas.width=Math.min(1920,container.clientWidth);canvas.height=Math.min(1080,container.clientHeight);
 container.append(canvas);
 const fire=confetti.create(canvas,{resize:false,useWorker:false,disableForReducedMotion:true});
 const colors=[theme.accent,theme.foreground,'#ffffff'].filter(x=>/^#[0-9a-f]{6}$/i.test(x||''));
 let timer;
 const finish=()=>{clearTimeout(timer);fire.reset();canvas.remove()};
 try{
  timer=setTimeout(finish,5000);
  Promise.resolve(fire({particleCount:80,spread:85,startVelocity:30,gravity:.9,ticks:140,origin:{x:.5,y:.45},colors,disableForReducedMotion:true})).then(finish,finish);
  return true;
 }catch{finish();return false}
}

// A catch is a named, explicitly published event, not a party edit or an initial snapshot.
export function shouldShowCatch(previous,next,now=Date.now()){
 const e=next?.catchEvent;
 return !!(previous&&next&&previous.instance&&(previous.instance===next.instance||previous.instance==='lite-v1'&&previous.revision===0&&next.revision===1&&!!next.instance)&&Number.isSafeInteger(previous.revision)&&next.revision===previous.revision+1&&next.catchEnabled===true&&!next.holding&&e&&e.id!==previous.catchEvent?.id&&Number.isSafeInteger(e.at)&&now-e.at>=-5000&&now-e.at<=120000);
}
// Canonical 1920×1080 geometry. Camera/chat/party are protected; game can
// host a modest transparent alert. If no safe full-sized zone, use a compact
// text-only header/footer message rather than obscure a creator's face.
const valid=r=>r?.visible&&['x','y','w','h'].every(k=>Number.isFinite(r[k]))&&r.w>0&&r.h>0;
const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const inside=r=>r.x>=0&&r.y>=0&&r.x+r.w<=1920&&r.y+r.h<=1080;
export function catchPlacement(layout){
 const blocks=Object.entries(layout||{}).filter(([,r])=>valid(r));
 const protectedRects=blocks.filter(([k])=>k!=='game').map(([,r])=>r);
 const game=layout?.game, w=560,h=222,pad=28;
 const safe=r=>inside(r)&&protectedRects.every(b=>!overlap(r,b));
 if(valid(game)&&game.w>=w+2*pad&&game.h>=h+2*pad){
  for(const [x,y] of [[game.x+game.w-w-pad,game.y+pad],[game.x+(game.w-w)/2,game.y+pad],[game.x+pad,game.y+pad],[game.x+game.w-w-pad,game.y+game.h-h-pad],[game.x+(game.w-w)/2,game.y+game.h-h-pad],[game.x+pad,game.y+game.h-h-pad]]){
   const r={x,y,w,h,compact:false};if(safe(r))return r;
  }
 }
 // Prefer empty composition space (not another capture or existing graphics).
 for(const y of [120,360,600,780])for(const x of [1332,680,28]){
  const r={x,y,w,h,compact:false};if(safe(r)&&blocks.every(([,b])=>!overlap(r,b)))return r;
 }
 // Compact typography-only fallback on a graphic rail. Never overlap capture.
 const captures=blocks.filter(([k])=>['game','camera','chat','party'].includes(k)).map(([,r])=>r);
 for(const rail of [layout?.footer,layout?.header]){
  if(!valid(rail)||rail.w<320||rail.h<38)continue;
  const width=Math.min(640,rail.w-24),height=Math.min(76,rail.h-4);
  const r={x:rail.x+(rail.w-width)/2,y:rail.y+(rail.h-height)/2,w:width,h:height,compact:true};
  if(inside(r)&&captures.every(b=>!overlap(r,b)))return r;
 }
 return null;
}
export function positionCatch(container,layout){
 const popup=container?.querySelector(':scope > .kd-catch');if(!popup)return false;
 const rect=catchPlacement(layout),stage=container.querySelector('#stage');
 if(!rect||!stage){popup.remove();return false}
 const a=stage.getBoundingClientRect(),b=container.getBoundingClientRect(),scale=a.width/1920;
 if(!(scale>0)){popup.remove();return false}
 popup.dataset.compact=String(rect.compact);
 Object.assign(popup.style,{left:(a.left-b.left-container.clientLeft+rect.x*scale)+'px',top:(a.top-b.top-container.clientTop+rect.y*scale)+'px',width:rect.w+'px',height:rect.h+'px',transform:'scale('+scale+')'});
 return true;
}
export function showCatch(container,event,theme,layout){
 if(!container||!event?.name||!catchPlacement(layout))return false;
 container.querySelector(':scope > .kd-catch')?.remove();
 const popup=document.createElement('div');popup.className='kd-catch';popup.setAttribute('role','status');
 const accent=/^#[0-9a-f]{6}$/i.test(theme?.accent||'')?theme.accent:'#77e6c3';
 popup.style.setProperty('--catch-accent',accent);
 const icon=document.createElement('div');icon.className='kd-catch-visual';icon.setAttribute('aria-hidden','true');
 // Original, theme-colored capture token; no unreviewed ball PNGs embedded.
 icon.innerHTML='<span class="kd-catch-ring"></span><svg class="kd-catch-token" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50" fill="#fff8e7" stroke="#142126" stroke-width="6"/><path d="M10 60a50 50 0 0 1 100 0Z" fill="var(--catch-accent)" stroke="#142126" stroke-width="6"/><path d="M10 60h100" stroke="#142126" stroke-width="8"/><circle cx="60" cy="60" r="16" fill="#142126"/><circle class="kd-catch-latch" cx="60" cy="60" r="10" fill="#fff8e7"/><path d="M29 35q12-15 28-14" stroke="#fff" stroke-opacity=".72" stroke-width="5" stroke-linecap="round" fill="none"/></svg>';
 for(let i=0;i<10;i++){const star=document.createElement('span');star.className='kd-catch-star';const angle=(i*36+12)*Math.PI/180;star.style.setProperty('--dx',Math.round(Math.cos(angle)*(72+(i%3)*12))+'px');star.style.setProperty('--dy',Math.round(Math.sin(angle)*(53+(i%3)*8))+'px');star.style.setProperty('--delay',(1.87+(i%3)*.05)+'s');star.style.setProperty('--star-size',(9+i%3*4)+'px');icon.append(star)}
 const copy=document.createElement('strong');copy.className='kd-catch-copy';const name=String(event.name).trim().slice(0,48);copy.textContent='Caught '+name+'!';copy.style.setProperty('--catch-font',name.length>26?'28px':name.length>18?'35px':'46px');
 popup.append(icon,copy);container.append(popup);
 if(!positionCatch(container,layout))return false;
 setTimeout(()=>popup.remove(),4000);return true;
}
