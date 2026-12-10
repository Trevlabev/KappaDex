// Operator-only Twitch controls. No token or private device code reaches the browser.
export function mountTwitchPanel(){
 const $=id=>document.getElementById(id);
 const status=$('twitch-status'),start=$('twitch-connect'),cancel=$('twitch-disconnect'),link=$('twitch-activate'),code=$('twitch-code'),help=$('twitch-help');
 if(!status||!start||!cancel||!link||!code||!help)return;
 let pending=false,inFlight=false,delay=5000,nextCheck=0;
 function render(s){
  pending=s.state==='pending';delay=Math.max(pending?1000:5000,(s.retryIn||0)*1000);nextCheck=Date.now()+delay;
  start.disabled=!s.configured||s.busy||pending||s.state==='connected';
  cancel.disabled=s.busy||(!pending&&s.state!=='connected');
  link.hidden=!pending;code.hidden=!pending;
  if(pending){link.href=s.verificationUrl;code.textContent='Authorization code: '+s.userCode;}else{link.removeAttribute('href');code.textContent='';}
  const title={unconfigured:'Studio setup required',disconnected:'Not connected',pending:'Waiting for authorization',connected:'Connected as '+s.login}[s.state]||'Unknown';
  if(status.textContent!==title)status.textContent=title;
  const chip=$('quick-twitch'),label=$('quick-twitch-status');if(chip&&label){chip.dataset.state=s.state==='connected'?'ready':pending?'checking':'idle';label.textContent=s.state==='connected'?'Connected':pending?'Authorize':s.configured?'Not connected':'Setup required'}
  help.textContent=s.state==='unconfigured'?'A registered GreenKappa Labs Twitch public-client ID must be configured in the application runtime. No streamer token is required.':s.message||'Connect your channel using Twitch. Account authorization only; chat and alerts are not enabled yet.';
 }
 async function action(name){
  if(inFlight)return;inFlight=true;
  try{const res=await fetch('/api/twitch/'+name,name==='status'?{cache:'no-store',signal:AbortSignal.timeout(20000)}:{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(20000)});
   if(!res.ok)throw Error('Local integration unavailable');render(await res.json());
  }catch{if($('quick-twitch')){$('quick-twitch').dataset.state='idle';$('quick-twitch-status').textContent='Unavailable'}status.textContent='Local integration unavailable';help.textContent='Check KappaDex is running, then try again.';}
  finally{inFlight=false}
 }
 start.onclick=()=>action('start');cancel.onclick=()=>action('disconnect');
 const refresh=()=>action('status');
 document.querySelector('[data-tab="twitch"]')?.addEventListener('click',refresh);
 refresh();
 setInterval(()=>{if(pending&&Date.now()>=nextCheck)action('check');else if(!pending&&document.visibilityState!=='hidden'&&Date.now()>=nextCheck){nextCheck=Date.now()+5000;refresh()}},1000);
}
