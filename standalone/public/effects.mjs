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
 return !!(previous&&next&&previous.instance&&previous.instance===next.instance&&Number.isSafeInteger(previous.revision)&&next.revision===previous.revision+1&&next.catchEnabled===true&&!next.holding&&e&&e.id!==previous.catchEvent?.id&&Number.isSafeInteger(e.at)&&now-e.at>=-5000&&now-e.at<=120000);
}
export function showCatch(container,event,theme){
 if(!container||!event?.name)return false;
 container.querySelector(':scope > .kd-catch')?.remove();
 const popup=document.createElement('div');popup.className='kd-catch';popup.setAttribute('role','status');popup.style.setProperty('--catch-accent',/^#[0-9a-f]{6}$/i.test(theme?.accent||'')?theme.accent:'#77e6c3');
 const icon=document.createElement('span');icon.className='kd-catch-mark';icon.setAttribute('aria-hidden','true');icon.textContent='✓';
 const text=document.createElement('div'),label=document.createElement('small'),name=document.createElement('strong');label.textContent='POKÉMON CAUGHT';name.textContent=String(event.name).slice(0,48);text.append(label,name);popup.append(icon,text);container.append(popup);
 setTimeout(()=>popup.remove(),4200);return true;
}
