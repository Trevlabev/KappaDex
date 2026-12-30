import {AWE_GAME,aweArtwork,aweAssetUrl,aweAffinityIcons} from './conduit-presentation.mjs';
import {projectLinkWidget} from './link-evidence.mjs';
import {componentMarkup} from './components.mjs';
import {holdingScenes,ballName,hpTone,cleanPartyDisplay,cleanChatDisplay} from './model.mjs';
function vitalMarkup(p){if(!p.name&&!p.nickname)return '';const hp=p.hp??null,ball=ballName(p);return `<div class="mon-vitals"><div class="mon-hp" role="meter" aria-label="HP ${hp===null?'not set':hp+' percent'}" aria-valuemin="0" aria-valuemax="100"${hp===null?'':` aria-valuenow="${hp}"`}><span data-tone="${hpTone(hp)}" style="width:${hp??0}%"></span></div><small class="mon-hp-text">${hp===null?'HP —':'HP '+hp+'%'}</small></div>${ball?`<small class="mon-ball"><i aria-hidden="true"></i>${esc(ball)}</small>`:''}`}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}

function affinityMarkup(p){return aweAffinityIcons(p).map(a=>'<img class="kd-awe-affinity-icon" src="'+esc(aweAssetUrl(a.icon))+'" alt="'+esc(a.name)+'" title="'+esc(a.name)+'">').join('');}
function classicParty(s,d){return `<div class="team classic-team" style="--classic-art-width:${40*d.scale/100}%">${s.party.map((p,i)=>`<div class="mon ${p.status==="Fainted"?"fainted":""}" data-party-slot="${i}" data-pokemon-id="${esc(p.instanceId||'')}"><span class="slot">${i+1}</span>${aweArtwork(p)?`<div class="art-box ${p.artFrames===2?"two-frame":""}"><img src="${esc(aweArtwork(p))}" alt=""></div>`:`<div class="empty-mark" aria-hidden="true"><svg viewBox="0 0 64 64" width="52" height="52" fill="none" stroke="currentColor" stroke-width="2"><circle cx="32" cy="32" r="25"/><path d="M7 32h50"/><circle cx="32" cy="32" r="7" fill="var(--surface)"/></svg></div>`}<div class="mon-detail"><strong>${esc(p.nickname||p.name||"Empty")}</strong><small>${esc([p.nickname&&p.name,p.shiny&&'Shiny',p.formLabel,p.level&&"Lv. "+p.level,p.name&&p.status].filter(Boolean).join(" · "))}</small>${affinityMarkup(p)}${vitalMarkup(p)}</div></div>`).join("")}</div>`}
// Code-drawn schematic indicators; no acquired artwork is bundled.
const captureColors={"Poké Ball":["#d95557",""],"Great Ball":["#4279d1","◆"],"Ultra Ball":["#292e38","U"],"Master Ball":["#9062bb","M"],"Premier Ball":["#e8ece9",""],"Safari Ball":["#6c8e50","S"],"Sport Ball":["#e38242","S"],"Level Ball":["#242b33","V"],"Lure Ball":["#4888a9","L"],"Moon Ball":["#3d709b","☾"],"Friend Ball":["#7caa50","✦"],"Love Ball":["#e18baa","♥"],"Heavy Ball":["#8394a4","H"],"Fast Ball":["#d96b4d","ϟ"],"Repeat Ball":["#e18137","↻"],"Timer Ball":["#e4e5df","T"],"Nest Ball":["#9ca66a","N"],"Net Ball":["#368f91","#"],"Dive Ball":["#65a6ce","≋"],"Luxury Ball":["#29282f","═"],"Heal Ball":["#e5afc4","+"],"Quick Ball":["#3983c6","X"],"Dusk Ball":["#315b46","◒"],"Cherish Ball":["#ca5559","●"],"Park Ball":["#ddc452","P"],"Dream Ball":["#c982b8","D"],"Beast Ball":["#5075b6","B"],"Custom":["#738f99","?"]};
const conditions={Burned:"BRN",Poisoned:"PSN",Paralyzed:"PAR",Asleep:"SLP",Frozen:"FRZ",Fainted:"FNT",Unknown:"?"};
export function captureIcon(p){
 const label=ballName(p);if(!label)return "";
 const [tone,symbol]=captureColors[p.ball]||captureColors.Custom;
 return '<svg class="projected-ball" viewBox="0 0 32 32" role="img" aria-label="'+esc(label)+'"><title>'+esc(label)+'</title><circle cx="16" cy="16" r="14" fill="#e9efec" stroke="#101921" stroke-width="2"/><path d="M2 16a14 14 0 0 1 28 0Z" fill="'+tone+'"/>'+(symbol?'<text x="16" y="12.5" font-family="system-ui,sans-serif" font-size="10" font-weight="800" text-anchor="middle" fill="'+(["Heavy Ball","Timer Ball","Nest Ball","Park Ball","Heal Ball"].includes(p.ball)?"#24323a":"#fff")+'">'+esc(symbol)+'</text>':'')+'<path d="M2 16h28" stroke="'+(p.ball==="Premier Ball"?"#c44d53":"#111b23")+'" stroke-width="2.5"/><circle cx="16" cy="16" r="4.5" fill="#fff" stroke="#111b23" stroke-width="2"/></svg>';
}
export function partyMarkup(s,r){
 const d=cleanPartyDisplay(s.decor?.partyDisplay);if(d.style==="classic")return classicParty(s,d);
 const list=s.party.map((p,i)=>({p,i})).filter(({p})=>d.empty||p.name.trim()||p.nickname.trim()),n=list.length;
 const signal=s.theme?.style==="emerald-signal";
 const cell=Math.max(1,Math.min(signal?400:330,(r.w-12)/Math.max(1,n))),font=Math.max(8,Math.min(22,Math.floor(cell/8),Math.floor(r.h*(signal?.12:.14)))),arc=d.formation==="arc"&&n>2?Math.max(0,Math.min(9,Math.floor(r.h*.055))):0;
 const art=Math.max(8,Math.min(signal?300:220,r.h+(signal?Math.min(52,Math.floor(r.h*.25)):0)-(d.health?10:0)-(d.level||d.species?font:0)-font*(signal?1.8:1.5)-(d.projection&&d.style==="projected"?(signal?12:17):0)-arc-(signal?15:9)));
 return '<div class="team projected-team" data-style="'+d.style+'" data-count="'+n+'" style="--party-font:'+font+'px;--party-glow:'+d.glow/100+';--sprite-scale:'+d.scale/100+';--party-cell:'+cell+'px;--party-art:'+art+'px;--sprite-rise:'+(signal?Math.min(52,Math.floor(r.h*.25)):0)+'px">'+list.map(({p,i},j)=>{
 const occupied=!!(p.name.trim()||p.nickname.trim()),name=p.nickname.trim()||p.name.trim()||"Empty",hp=p.hp??null,condition=conditions[p.status],offset=arc*Math.pow((j-(n-1)/2)/Math.max(1,(n-1)/2),2),meta=[d.species&&p.nickname.trim()&&p.name.trim()?p.name.trim():"",d.level&&p.level?"Lv. "+p.level:""].filter(Boolean).join(" · ");
 const hpLabel=hp===null?"HP not set":"HP "+hp+"%";
 const image=aweArtwork(p)?'<div class="projected-art '+(p.artFrames===2?'projected-strip':'')+'" data-sprite="true"><img src="'+esc(aweArtwork(p))+'" alt=""></div>':'<div class="projected-art projected-placeholder" aria-label="'+(occupied?'Artwork not assigned':'Empty slot')+'"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="25" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 5"/><circle cx="32" cy="32" r="6" fill="none" stroke="currentColor" stroke-width="2"/></svg></div>';
 const base=d.projection&&d.style==="projected"?'<svg class="projected-base" viewBox="0 0 180 24" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="90" cy="9" rx="84" ry="8" fill="currentColor" fill-opacity=".08"/><ellipse cx="90" cy="9" rx="74" ry="6" stroke="currentColor" fill="none" stroke-width=".9"/><ellipse cx="90" cy="9" rx="54" ry="3.6" stroke="currentColor" opacity=".45" fill="none" stroke-width=".7"/><path d="M16 9v5l25 7h98l25-7V9M35 17h19m72 0h19" fill="none" stroke="currentColor" stroke-width=".8" opacity=".65"/></svg>':'';
 const status=d.status&&occupied&&condition?'<span class="projected-status" data-condition="'+esc(p.status)+'" title="'+esc(p.status)+'" aria-label="'+esc(p.status)+'">'+condition+'</span>':'';
 const meter=d.health&&occupied?'<div class="projected-meter-row"><div class="projected-meter" data-unknown="'+(hp===null)+'" role="meter" aria-label="'+hpLabel+'" aria-valuemin="0" aria-valuemax="100"'+(hp===null?'':' aria-valuenow="'+hp+'"')+'><span data-tone="'+hpTone(hp)+'" style="width:'+(hp??0)+'%"></span></div>'+(d.percent?'<span class="projected-percent">'+(hp===null?'HP —':'HP '+hp+'%')+'</span>':'')+'</div>':'';
 return '<div class="projected-mon'+(p.status==="Fainted"?' is-fainted':'')+'" data-party-slot="'+i+'" data-pokemon-id="'+esc(p.instanceId||'')+'" style="--arc-offset:'+offset+'px"><div class="projected-figure">'+image+base+'</div><div class="projected-hud"><div class="projected-identity">'+(p.awe?affinityMarkup(p):d.balls&&occupied?captureIcon(p):'')+'<strong title="'+esc(name)+'">'+esc(name)+'</strong>'+(d.shiny&&p.shiny?'<span class="projected-shiny" title="Shiny" aria-label="Shiny">✦</span>':'')+status+'</div>'+meter+(meta?'<small class="projected-meta">'+esc(meta)+'</small>':'')+'</div></div>';
 }).join("")+'</div>';
}
// Same-structure updates preserve attached sprite nodes and unchanged src attributes.
function patchNode(old,next){
 if(old.nodeType!==next.nodeType||old.nodeName!==next.nodeName){old.replaceWith(next);return}
 if(old.nodeType!==1){if(old.nodeValue!==next.nodeValue)old.nodeValue=next.nodeValue;return}
 for(const a of Array.from(old.attributes))if(!next.hasAttribute(a.name))old.removeAttribute(a.name);
 for(const a of Array.from(next.attributes))if(old.getAttribute(a.name)!==a.value)old.setAttribute(a.name,a.value);
 const children=Array.from(next.childNodes);
 for(let i=0;i<children.length;i++){const child=old.childNodes[i];if(child)patchNode(child,children[i]);else old.append(children[i]);}
 while(old.childNodes.length>children.length)old.lastChild.remove();
}
function patchParty(old,next){
 const a=old.querySelector('.projected-team'),b=next.querySelector('.projected-team');
 if(!a||!b){old.replaceWith(next);return}
 for(const name of ['class','style'])if(old.getAttribute(name)!==next.getAttribute(name))old.setAttribute(name,next.getAttribute(name)||"");
 for(const attr of Array.from(b.attributes))if(a.getAttribute(attr.name)!==attr.value)a.setAttribute(attr.name,attr.value);
 const all=Array.from(a.children),motion=!!old.closest('.stage.animate-party')&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const existing=new Map(all.map(node=>[node.dataset.pokemonId?'id:'+node.dataset.pokemonId:'slot:'+node.dataset.partySlot,node]));
 const before=new Map(motion?all.map(node=>[node,{x:node.offsetLeft,y:node.offsetTop}]):[]);
 const moved=[];
 for(const [i,fresh] of Array.from(b.children).entries()){
  const key=fresh.dataset.pokemonId?'id:'+fresh.dataset.pokemonId:'slot:'+fresh.dataset.partySlot;
  const current=existing.get(key);
  if(current){
   const oldHP=current.querySelector('[role=meter]')?.getAttribute('aria-valuenow'),newHP=fresh.querySelector('[role=meter]')?.getAttribute('aria-valuenow');
   const reordered=current.dataset.partySlot!==fresh.dataset.partySlot;
   patchNode(current,fresh);
   if(a.children[i]!==current)a.insertBefore(current,a.children[i]||null);
   if(motion&&reordered&&current.dataset.pokemonId)moved.push(current);
   if(motion&&current.dataset.pokemonId&&oldHP!=null&&newHP!=null&&Number(oldHP)!==Number(newHP)){
    const figure=current.querySelector('.projected-figure');
    if(Number(newHP)<Number(oldHP))figure?.animate?.([{transform:'none'},{transform:'translateX(-4px)',filter:'brightness(1.25)'},{transform:'translateX(3px)'},{transform:'none'}],{duration:260,easing:'ease-out'});
    else figure?.animate?.([{filter:'brightness(1)'},{filter:'brightness(1.35)'},{filter:'brightness(1)'}],{duration:400,easing:'ease-out'});
   }
   existing.delete(key);
  }else{
   a.insertBefore(fresh,a.children[i]||null);
   if(motion&&fresh.dataset.pokemonId)fresh.animate?.([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});
  }
 }
 for(const node of existing.values())node.remove();
 for(const node of moved){
  const prior=before.get(node),dx=prior.x-node.offsetLeft,dy=prior.y-node.offsetTop;
  if(dx||dy)node.animate?.([{translate:dx+'px '+dy+'px'},{translate:'0px 0px'}],{duration:240,easing:'ease-out',id:'kd-party-reorder'});
 }
 // Retain handles when unchanged; do not disrupt pointer capture.
 const handles=Array.from(old.children).filter(x=>x!==a),newHandles=Array.from(next.children).filter(x=>x!==b);
 if(handles.length===newHandles.length)for(let i=0;i<handles.length;i++)patchNode(handles[i],newHandles[i]);else{for(const h of handles)h.remove();for(const h of newHandles)old.append(h)}
}
// A live capture region owns transient media nodes, not serialized graphics.
// Patch its static children and geometry without detaching an active stream.
function patchCaptureRegion(old,next){
 const runtimeAttr=name=>['data-local-camera','data-local-game','data-local-output-media','data-idle-state','data-idle-live','data-idle-source','data-idle-error'].includes(name);
 for(const a of Array.from(old.attributes))if(!runtimeAttr(a.name)&&!next.hasAttribute(a.name))old.removeAttribute(a.name);
 for(const a of Array.from(next.attributes))if(!runtimeAttr(a.name)&&old.getAttribute(a.name)!==a.value)old.setAttribute(a.name,a.value);
 const transient=node=>node.nodeType===1&&node.matches('.local-camera-video,.local-game-video,.local-output-video,.local-camera-label,.kd-idle-video');
 const before=Array.from(old.childNodes).filter(node=>!transient(node)),after=Array.from(next.childNodes);
 for(let i=0;i<after.length;i++){if(before[i]){if(!before[i].isEqualNode(after[i]))patchNode(before[i],after[i])}else old.append(after[i])}
 for(const node of before.slice(after.length))node.remove();
}
function installStage(el,html){
 // The string-only render harness has no DOM; retain its existing contract.
 if(!el.ownerDocument){el.innerHTML=html;return}
 const t=el.ownerDocument.createElement('template');t.innerHTML=html;
 const preserved=x=>x.hasAttribute('data-starting-media')||x.hasAttribute('data-starting-countdown');const old=Array.from(el.children).filter(x=>!preserved(x)),next=Array.from(t.content.children);
 if(old.length===next.length&&old.every((x,i)=>x.nodeName===next[i].nodeName&&x.getAttribute('data-part')===next[i].getAttribute('data-part'))){
  for(let i=0;i<old.length;i++){const part=old[i].getAttribute('data-part');if(part==="party")patchParty(old[i],next[i]);else if(part==='game'||part==='camera')patchCaptureRegion(old[i],next[i]);else if(!old[i].isEqualNode(next[i]))old[i].replaceWith(next[i]);}
 }else{for(const child of old)child.remove();el.prepend(t.content)}
}

// Choose readable chat text for arbitrary artist-selected opaque theme colors.
export function chatContrast(surface,foreground,accent){
 const lum=hex=>{const rgb=hex.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];};
 const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
 const safe=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
 surface=safe(surface)?surface:'#22312a';foreground=safe(foreground)?foreground:'#ffffff';accent=safe(accent)?accent:foreground;
 const fallback=ratio(surface,'#ffffff')>=ratio(surface,'#000000')?'#ffffff':'#000000';
 const text=ratio(surface,foreground)>=4.5?foreground:fallback;
 return {text,accent:ratio(surface,accent)>=4.5?accent:text};
}
export function renderStage(el,s,preview=false,selected="",scene=s.scene,interactive=preview,fillEmpty=false,linkText=''){const footerText=pollText(s.poll)||linkText||projectLinkWidget(s)||s.note;const l=s.layouts[scene]||s.layouts[s.scene],t=s.theme;el.className="stage"+(s.decor?.motion?" animate-party":"");el.dataset.scene=scene;el.dataset.startingMedia=String(scene==='intermission'?s.decor?.intermissionMedia===true:s.decor?.startingMedia===true);el.dataset.startingMediaRevision=(scene==='intermission'?s.decor?.intermissionMediaRevision:s.decor?.startingMediaRevision)||'';el.dataset.theme=t.style==="emerald-signal"?"emerald-signal":"standard";el.style.cssText=`width:1920px;height:1080px;--accent:${t.accent};--bg:${t.background};--surface:${t.surface};--fg:${t.foreground}`;const chat=cleanChatDisplay(s.decor?.chatDisplay),contrast=chatContrast(t.surface,t.foreground,t.accent);el.dataset.chatStyle=chat.style;el.dataset.chatCount=String(chat.maxMessages);for(const k of ['border','font','nameStyle','flow','animation','lifetime','showEmotes','showBadges','showTime'])el.dataset['chat'+k[0].toUpperCase()+k.slice(1)]=String(chat[k]);el.dataset.chatTransparent=String(chat.opacity<65);el.style.cssText+=";--chat-font:"+chat.fontSize+"px;--chat-text:"+(chat.opacity<65?'#ffffff':contrast.text)+";--chat-accent:"+(chat.opacity<65?'#ffffff':contrast.accent)+";--chat-opacity:"+chat.opacity+"%;--chat-spacing:"+chat.spacing+"px;--chat-radius:"+chat.radius+"px;--chat-emote-size:"+(chat.emoteScale/100)+"em";const holding=holdingScenes.includes(scene),intermissionChat=scene==="intermission"&&chat.showIntermission&&l.chat.visible;el.dataset.chatIntermission=String(intermissionChat);const windows=["game","camera","chat"].filter(k=>(!holding||k==="chat"&&intermissionChat)&&l[k].visible);const cut=windows.map(k=>{const r=l[k];return `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="black"/>`}).join("");let html=`<svg class="matte" width="1920" height="1080" viewBox="0 0 1920 1080"><defs><mask id="cut"><rect width="1920" height="1080" fill="white"/>${cut}</mask></defs><g mask="url(#cut)"><rect width="1920" height="1080" fill="${t.background}"/>${s.decor?.art?`<image href="${s.decor.art}" width="1920" height="1080" preserveAspectRatio="xMidYMid slice" opacity="${s.decor.opacity/100}"/>`:""}${t.style==="emerald-signal"?signalField(s.decor?.pattern!=="solid"):""}${patternMarkup(s.decor?.pattern||"grid",t.accent,t.style==="emerald-signal")}${componentMarkup(s.decor?.components,t.accent)}</g></svg>`;if(holding){const text={starting:["STARTING SOON","The adventure begins shortly"],intermission:["BE RIGHT BACK","Taking a short break"],ending:["STREAM ENDED","Thanks for joining the adventure"]}[scene];html+=`<div class="holding-screen" aria-label="${text[0]}"><div class="holding-orbit" aria-hidden="true"><span></span><span></span><span></span><svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="3"><circle cx="60" cy="60" r="45"/><path d="M15 60h90"/><circle cx="60" cy="60" r="12" fill="var(--bg)"/></svg></div><small>GREENKAPPA LABS / KAPPADEX</small><strong>${text[0]}</strong><p>${text[1]}</p><div class="holding-channel">${esc(s.creator)} · ${esc(s.game)}</div></div>`}for(const k of (s.layers?.[scene]||Object.keys(l))){const r=l[k];if(!r.visible||holding&&["game","camera","chat","party"].includes(k)&&!(k==="chat"&&intermissionChat))continue;let body="";if(windows.includes(k)){if(preview||(fillEmpty&&t.style==="emerald-signal"))body=`<div class="placeholder${t.style==="emerald-signal"?" signal-empty":""}"><strong>${{game:"GAMEPLAY",camera:"CREATOR",chat:"LIVE CHAT"}[k]}</strong><small>${preview?`${r.w} × ${r.h} · ${k==="chat"?"Chat":"Capture"}`:({game:"Waiting for gameplay",camera:"Camera not connected",chat:"The adventure awaits"}[k])}</small></div>`;}else if(k==="header")body=`<div class="brand"><small>GREENKAPPA LIVE / KAPPADEX</small><strong>${esc(s.creator)}</strong></div><div class="stream"><strong>${esc(s.title)}</strong><small>${esc(s.game)} · EP ${s.episode}</small></div><div class="tag">${s.spoiler?"SPOILER-FREE":"ADVENTURE"}</div>`;else if(k==="party")body=partyMarkup(s,r);else if(k==="footer"&&s.game===AWE_GAME)body=`<div class="ticker"><span>${esc(footerText)}</span><strong>ACTIVE PARTNERS ${s.party.filter(p=>p.instanceId).length} / 6　·　DIRECTORATE FIELD RECORD</strong></div>`;else if(k==="footer"&&t.style==="emerald-signal")body=`<div class="ticker signal-ticker"><span>${esc(footerText)}</span><div class="signal-stats"><b><small>ENCOUNTERS</small> ${s.encounters}</b><b><small>SHINY</small> ${s.shiny}</b><b><small>MILESTONES</small> ${s.milestones}</b></div></div>`;else if(k==="footer")body=`<div class="ticker"><span>${esc(footerText)}</span><strong>ENCOUNTERS ${s.encounters}　·　SHINY ${s.shiny}　·　MILESTONES ${s.milestones}</strong></div>`;html+=`<div data-part="${k}"${k==='camera'||k==='game'?` data-idle-choice="${esc(s.decor?.idleMedia?.[k]||'default')}"`:""} class="block ${windows.includes(k)?"capture":"graphic"} ${interactive&&selected===k?"selected":""}" style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px">${body}${interactive?`<button class="drag" data-drag="move" aria-label="Move ${k}">${k}</button><button class="resize" data-drag="resize" aria-label="Resize ${k}"></button>`:""}</div>`}if(t.style==="emerald-signal"&&!l.header?.visible&&!holding)html+=signalSignature(l);installStage(el,html)}
function signalSignature(l){
 const occupied=Object.values(l).filter(r=>r?.visible);
 const w=48,h=48;const points=[[12,12],[1860,12],[12,1020],[1860,1020]];
 const [x,y]=points.find(([x,y])=>occupied.every(r=>x+w<=r.x||x>=r.x+r.w||y+h<=r.y||y>=r.y+r.h))||points[0];
 return '<div class="signal-signature" style="left:'+x+'px;top:'+y+'px" role="img" aria-label="GreenKappa Labs"></div>';
}
function signalField(texture){
 return '<defs><linearGradient id="signal-field" x2="0" y2="1"><stop stop-color="#13241d" stop-opacity=".28"/><stop offset=".67" stop-color="#426752" stop-opacity=".13"/><stop offset="1" stop-color="#101d17" stop-opacity=".53"/></linearGradient><pattern id="signal-grain" width="7" height="5" patternUnits="userSpaceOnUse"><path d="M0 1h7M1 4h2" stroke="#d8d2c3" opacity=".055" stroke-width=".6"/></pattern></defs><rect width="1920" height="1080" fill="url(#signal-field)"/><path d="M0 772 Q480 738 960 772T1920 772V1080H0Z" fill="#15281e" fill-opacity=".45"/><path d="M0 804Q480 777 960 804T1920 804M0 815Q480 788 960 815T1920 815" fill="none" stroke="#59765d" opacity=".27" stroke-width="2"/><path d="M0 73H1920M0 1016H1920" stroke="#7c3738" stroke-width="3" opacity=".7"/>'+(texture?'<rect width="1920" height="1080" fill="url(#signal-grain)"/>':'');
}
export function fit(wrapper,el){const scale=Math.min(wrapper.clientWidth/1920,wrapper.clientHeight/1080);el.style.transform=`scale(${scale})`;el.style.left=(wrapper.clientWidth-1920*scale)/2+"px";el.style.top=(wrapper.clientHeight-1080*scale)/2+"px";return scale}

function patternMarkup(pattern,accent,signal=false){if(pattern==="solid")return "";if(pattern==="rings")return '<g fill="none" stroke="'+accent+'" opacity="'+(signal?".035":".10")+'"><circle cx="1820" cy="100" r="200"/><circle cx="1820" cy="100" r="270"/><circle cx="90" cy="980" r="230"/><circle cx="90" cy="980" r="310"/></g>';const line=pattern==="diagonal"?'<path d="M-20 20L20 -20M0 48L48 0M28 68L68 28" fill="none"/>':'<path d="M48 0H0V48" fill="none"/>';return '<defs><pattern id="kd-pattern" width="48" height="48" patternUnits="userSpaceOnUse"><g stroke="'+accent+'" opacity="'+(signal?".035":".12")+'">'+line+'</g></pattern></defs><rect width="1920" height="1080" fill="url(#kd-pattern)"/>'}
function pollText(p){return p?.visible?(p.closed?"RESULT · ":"POLL · ")+p.question+" — "+p.options.filter(x=>x.label.trim()).map(x=>x.label+" "+x.votes).join(" / "):""}
