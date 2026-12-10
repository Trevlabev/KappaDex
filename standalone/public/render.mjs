import {decorComponentValue,validPanelArt} from './model.mjs';
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
export function renderStage(el,s,preview=false,selected="",scene=s.scene,interactive=preview){const l=s.layouts[scene]||s.layouts[s.scene],t=s.theme;el.className="stage"+(s.decor?.motion?" animate-party":"");el.dataset.theme=t.style||"midnight";for(const key of ["frame","corners","panel"])el.dataset[key]=decorComponentValue(s.decor,key);el.style.cssText=`width:1920px;height:1080px;--accent:${t.accent};--bg:${t.background};--surface:${t.surface};--fg:${t.foreground}`;const panelArt=validPanelArt(s.decor?.panelArt)?s.decor.panelArt:"";el.dataset.panelArt=String(!!panelArt);if(panelArt)el.style.cssText+=`;--kd-panel-art:url("${panelArt}")`;const windows=["game","camera","chat"].filter(k=>l[k].visible);const cut=windows.map(k=>{const r=l[k];return `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="black"/>`}).join("");let html=`<svg class="matte" width="1920" height="1080" viewBox="0 0 1920 1080"><defs><mask id="cut"><rect width="1920" height="1080" fill="white"/>${cut}</mask></defs><g mask="url(#cut)"><rect width="1920" height="1080" fill="${t.background}"/>${s.decor?.art?`<image href="${s.decor.art}" width="1920" height="1080" preserveAspectRatio="xMidYMid slice" opacity="${s.decor.opacity/100}"/>`:""}${patternMarkup(s.decor?.pattern||"grid",t.accent)}</g></svg>`;for(const k of (s.layers?.[scene]||Object.keys(l))){const r=l[k];if(!r.visible)continue;let body="";if(windows.includes(k)){if(preview)body=`<div class="placeholder"><strong>${{game:"GAME CAPTURE",camera:"CREATOR FACECAM",chat:"CHAT SOURCE"}[k]}</strong><small>${r.w} × ${r.h} · OBS</small></div>`;}else if(k==="header")body=`<div class="brand"><small>GREENKAPPA LIVE / KAPPADEX</small><strong>${esc(s.creator)}</strong></div><div class="stream"><strong>${esc(s.title)}</strong><small>${esc(s.game)} · EP ${s.episode}</small></div><div class="tag">${s.spoiler?"SPOILER-FREE":"ADVENTURE"}</div>`;else if(k==="party")body=`<div class="team">${s.party.map((p,i)=>`<div class="mon ${p.status==="Fainted"?"fainted":""}"><span class="slot">${i+1}</span>${p.image?`<div class="art-box ${p.artFrames===2?"two-frame":""}"><img src="${p.image}" alt=""></div>`:`<div class="empty-mark" aria-hidden="true"><svg viewBox="0 0 64 64" width="52" height="52" fill="none" stroke="currentColor" stroke-width="2"><circle cx="32" cy="32" r="25"/><path d="M7 32h50"/><circle cx="32" cy="32" r="7" fill="var(--surface)"/></svg></div>`}<div><strong>${esc(p.nickname||p.name||"Empty")}</strong><small>${esc([p.nickname&&p.name,p.formLabel,p.level&&"Lv. "+p.level,p.name&&p.status].filter(Boolean).join(" · "))}</small></div></div>`).join("")}</div>`;else if(k==="footer")body=`<div class="ticker"><span>${esc(pollText(s.poll)||s.note)}</span><strong>ENCOUNTERS ${s.encounters}　·　SHINY ${s.shiny}　·　MILESTONES ${s.milestones}</strong></div>`;html+=`<div data-part="${k}" class="block ${windows.includes(k)?"capture":"graphic"} ${interactive&&selected===k?"selected":""}" style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px">${body}${windows.includes(k)?cornerMarkup(decorComponentValue(s.decor,"corners"),r):""}${interactive?`<button class="drag" data-drag="move" aria-label="Move ${k}">${k}</button><button class="resize" data-drag="resize" aria-label="Resize ${k}"></button>`:""}</div>`}el.innerHTML=html}
export function fit(wrapper,el){const scale=Math.min(wrapper.clientWidth/1920,wrapper.clientHeight/1080);el.style.transform=`scale(${scale})`;el.style.left=(wrapper.clientWidth-1920*scale)/2+"px";el.style.top=(wrapper.clientHeight-1080*scale)/2+"px";return scale}

function patternMarkup(pattern,accent){if(pattern==="solid")return "";if(pattern==="starfield")return starfield(accent);if(["hex","dots","waves"].includes(pattern))return repeatDecor(pattern,accent);if(pattern==="rings")return '<g fill="none" stroke="'+accent+'" opacity=".10"><circle cx="1820" cy="100" r="200"/><circle cx="1820" cy="100" r="270"/><circle cx="90" cy="980" r="230"/><circle cx="90" cy="980" r="310"/></g>';const line=pattern==="diagonal"?'<path d="M-20 20L20 -20M0 48L48 0M28 68L68 28" fill="none"/>':'<path d="M48 0H0V48" fill="none"/>';return '<defs><pattern id="kd-pattern" width="48" height="48" patternUnits="userSpaceOnUse"><g stroke="'+accent+'" opacity=".12">'+line+'</g></pattern></defs><rect width="1920" height="1080" fill="url(#kd-pattern)"/>'}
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

// Radial polygon geometry adapted from Clawmark src/ornaments.js radialPath.
// Upstream revision e11a0abdd4959c812565e769dd628e3de2c27ef0.
// MIT license and original copyright are retained above in this module.
// Fixed parameters, no phrase interpreter, scripts, animation, or external assets.
function radialOrnament(sym,teeth,wobble){
 const pts=[],R=37,steps=teeth>.12?sym*2:sym;
 for(let i=0;i<steps;i++){
  const outer=teeth>.12?i%2===0:true;
  const a=(i/steps)*Math.PI*2-Math.PI/2;
  const rad=(outer?R:R*(1-teeth*.42))*(1+Math.sin(i*2.7)*wobble*.22);
  pts.push((50+Math.cos(a)*rad).toFixed(2)+' '+(50+Math.sin(a)*rad).toFixed(2));
 }
 return 'M '+pts.join(' L ')+' Z';
}
function cornerMarkup(kind,r){
 if(kind==='none')return '';
 const size=Math.min(34,Math.floor((r.w-8)/2),Math.floor((r.h-8)/2)),inset=4;
 if(size<8)return '';
 const shape=kind==='bracket'?'<path d="M12 78V12H78" stroke-width="13" stroke-linecap="square"/>':
  kind==='diamond'?'<path d="M50 10 90 50 50 90 10 50Z"/><path d="M50 32 68 50 50 68 32 50Z" fill="currentColor"/>':
  kind==='gear'?'<path d="'+radialOrnament(10,.8,0)+'"/><circle cx="50" cy="50" r="15"/>':
  kind==='bloom'?'<path d="'+radialOrnament(6,.65,.25)+'"/><circle cx="50" cy="50" r="10" fill="currentColor"/>':'';
 if(!shape)return '';
 const positions=[[inset,inset,0],[r.w-size-inset,inset,90],[r.w-size-inset,r.h-size-inset,180],[inset,r.h-size-inset,270]];
 return '<svg class="kd-capture-ornaments" data-ornament="'+kind+'" viewBox="0 0 '+r.w+' '+r.h+'" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round">'+positions.map(([x,y,angle])=>'<svg x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" viewBox="0 0 100 100"><g transform="rotate('+angle+' 50 50)">'+shape+'</g></svg>').join('')+'</svg>';
}
function repeatDecor(pattern,accent){
 const shapes={
  hex:['72','84','<path d="M36 0 72 21V63L36 84 0 63V21Z M0 0V21 M72 0V21" fill="none"/>'],
  dots:['32','32','<circle cx="16" cy="16" r="2.5" fill="currentColor" stroke="none"/>'],
  waves:['96','48','<path d="M0 12Q24 -4 48 12T96 12M0 36Q24 20 48 36T96 36" fill="none"/>']
 };
 const [w,h,shape]=shapes[pattern];
 return '<defs><pattern id="kd-pattern" width="'+w+'" height="'+h+'" patternUnits="userSpaceOnUse"><g color="'+accent+'" stroke="'+accent+'" stroke-width="1.5" opacity=".15">'+shape+'</g></pattern></defs><rect width="1920" height="1080" fill="url(#kd-pattern)"/>';
}
