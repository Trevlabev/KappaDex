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
