function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
export function renderStage(el,s,preview=false,selected="",scene=s.scene,interactive=preview){const l=s.layouts[scene]||s.layouts[s.scene],t=s.theme;el.className="stage"+(s.decor?.motion?" animate-party":"");el.dataset.theme=t.style||"midnight";el.style.cssText=`width:1920px;height:1080px;--accent:${t.accent};--bg:${t.background};--surface:${t.surface};--fg:${t.foreground}`;const windows=["game","camera","chat"].filter(k=>l[k].visible);const cut=windows.map(k=>{const r=l[k];return `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="black"/>`}).join("");let html=`<svg class="matte" width="1920" height="1080" viewBox="0 0 1920 1080"><defs><mask id="cut"><rect width="1920" height="1080" fill="white"/>${cut}</mask></defs><g mask="url(#cut)"><rect width="1920" height="1080" fill="${t.background}"/>${s.decor?.art?`<image href="${s.decor.art}" width="1920" height="1080" preserveAspectRatio="xMidYMid slice" opacity="${s.decor.opacity/100}"/>`:""}${patternMarkup(s.decor?.pattern||"grid",t.accent)}</g></svg>`;for(const k of (s.layers?.[scene]||Object.keys(l))){const r=l[k];if(!r.visible)continue;let body="";if(windows.includes(k)){if(preview)body=`<div class="placeholder"><strong>${{game:"GAME CAPTURE",camera:"CREATOR FACECAM",chat:"CHAT SOURCE"}[k]}</strong><small>${r.w} × ${r.h} · OBS</small></div>`;}else if(k==="header")body=`<div class="brand"><small>GREENKAPPA LIVE / KAPPADEX</small><strong>${esc(s.creator)}</strong></div><div class="stream"><strong>${esc(s.title)}</strong><small>${esc(s.game)} · EP ${s.episode}</small></div><div class="tag">${s.spoiler?"SPOILER-FREE":"ADVENTURE"}</div>`;else if(k==="party")body=`<div class="team">${s.party.map((p,i)=>`<div class="mon ${p.status==="Fainted"?"fainted":""}"><span class="slot">${i+1}</span>${p.image?`<div class="art-box ${p.artFrames===2?"two-frame":""}"><img src="${p.image}" alt=""></div>`:`<div class="empty-mark" aria-hidden="true"><svg viewBox="0 0 64 64" width="52" height="52" fill="none" stroke="currentColor" stroke-width="2"><circle cx="32" cy="32" r="25"/><path d="M7 32h50"/><circle cx="32" cy="32" r="7" fill="var(--surface)"/></svg></div>`}<div><strong>${esc(p.nickname||p.name||"Empty")}</strong><small>${esc([p.nickname&&p.name,p.formLabel,p.level&&"Lv. "+p.level,p.name&&p.status].filter(Boolean).join(" · "))}</small></div></div>`).join("")}</div>`;else if(k==="footer")body=`<div class="ticker"><span>${esc(pollText(s.poll)||s.note)}</span><strong>ENCOUNTERS ${s.encounters}　·　SHINY ${s.shiny}　·　MILESTONES ${s.milestones}</strong></div>`;html+=`<div data-part="${k}" class="block ${windows.includes(k)?"capture":"graphic"} ${interactive&&selected===k?"selected":""}" style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px">${body}${interactive?`<button class="drag" data-drag="move" aria-label="Move ${k}">${k}</button><button class="resize" data-drag="resize" aria-label="Resize ${k}"></button>`:""}</div>`}el.innerHTML=html}
export function fit(wrapper,el){const scale=Math.min(wrapper.clientWidth/1920,wrapper.clientHeight/1080);el.style.transform=`scale(${scale})`;el.style.left=(wrapper.clientWidth-1920*scale)/2+"px";el.style.top=(wrapper.clientHeight-1080*scale)/2+"px";return scale}

function patternMarkup(pattern,accent){if(pattern==="solid")return "";if(pattern==="starfield")return starfield(accent);if(pattern==="rings")return '<g fill="none" stroke="'+accent+'" opacity=".10"><circle cx="1820" cy="100" r="200"/><circle cx="1820" cy="100" r="270"/><circle cx="90" cy="980" r="230"/><circle cx="90" cy="980" r="310"/></g>';const line=pattern==="diagonal"?'<path d="M-20 20L20 -20M0 48L48 0M28 68L68 28" fill="none"/>':'<path d="M48 0H0V48" fill="none"/>';return '<defs><pattern id="kd-pattern" width="48" height="48" patternUnits="userSpaceOnUse"><g stroke="'+accent+'" opacity=".12">'+line+'</g></pattern></defs><rect width="1920" height="1080" fill="url(#kd-pattern)"/>'}
function pollText(p){return p?.visible?(p.closed?"RESULT · ":"POLL · ")+p.question+" — "+p.options.filter(x=>x.label.trim()).map(x=>x.label+" "+x.votes).join(" / "):""}

/* Seeded integer PRNG adapted from Clawmark src/ornaments.js,
 * commit e11a0abdd4959c812565e769dd628e3de2c27ef0.
 * MIT License
 * 
 * Copyright (c) 2026 Hardclaws <thehardclaws@gmail.com>
 * 
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * 
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * 
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
function starRandom(seed){
 let h=seed>>>0;
 return function(){
  h=Math.imul(h^(h>>>16),2246822507);
  h=Math.imul(h^(h>>>13),3266489909);
  h^=h>>>16;
  return (h>>>0)/4294967296;
 };
}
function starfield(accent){
 const next=starRandom(0x4b444558);
 let marks='';
 for(let i=0;i<120;i++){
  const x=Math.floor(next()*1920),y=Math.floor(next()*1080),r=(1+next()*2).toFixed(2),opacity=(.08+next()*.26).toFixed(2);
  marks+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" opacity="'+opacity+'"/>';
 }
 return '<g data-pattern="starfield" fill="'+accent+'">'+marks+'</g>';
}
