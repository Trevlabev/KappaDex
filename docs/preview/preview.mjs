// Disposable sample; use canonical rendering only, never the project/platform adapter.
import {defaults,scenes,themes,cleanState} from '../lite/shared/model.mjs';
import {renderStage,fit} from '../lite/shared/render.mjs';
const $=id=>document.getElementById(id),scene=$('sample-scene'),theme=$('sample-theme'),count=$('sample-count'),reset=$('sample-reset'),wrapper=$('sample-wrapper'),stage=$('sample-stage'),status=$('sample-status');
const sceneLabels={balanced:'KappaDex default',gameplay:'Gameplay focus',reaction:'Reaction focus',chatting:'Just chatting',starting:'Starting soon',intermission:'Be right back',ending:'Stream ended'};
const label=s=>sceneLabels[s]||s.charAt(0).toUpperCase()+s.slice(1);
const initial=()=>{const s=defaults();s.creator='Your channel';s.title='A new adventure';s.game='Sample journey';s.note='Every adventure begins somewhere';s.encounters=12;s.milestones=2;s.shiny=1;s.party[0]={...s.party[0],name:'Sample partner',level:12,hp:86};s.party[1]={...s.party[1],name:'Sample discovery',level:9,hp:64,shiny:true};s.decor.motion=false;return s;};
let sample=initial();
for(const v of scenes)scene.add(new Option(label(v),v));
for(const v of Object.keys(themes))theme.add(new Option(label(v),v));
function render(){try{sample=cleanState(sample);scene.value=sample.scene;theme.value=sample.theme.style;renderStage(stage,sample,true,'',sample.scene,false);fit(wrapper,stage);status.textContent=label(sample.scene)+' · '+label(sample.theme.style)+' · '+sample.encounters+' encounters · sample data';}catch{status.textContent='Preview unavailable. Open Lite for the full workspace.';}}
scene.addEventListener('change',()=>{if(scenes.includes(scene.value)){sample.scene=scene.value;render();}});
theme.addEventListener('change',()=>{if(Object.hasOwn(themes,theme.value)){sample.theme={...themes[theme.value],style:theme.value};render();}});
count.addEventListener('click',()=>{sample.encounters=Math.min(999999,sample.encounters+1);render();});
reset.addEventListener('click',()=>{sample=initial();render();});
if(typeof ResizeObserver==='function')new ResizeObserver(()=>fit(wrapper,stage)).observe(wrapper);else window.addEventListener('resize',()=>fit(wrapper,stage));
for(const el of [scene,theme,count,reset])el.disabled=false;
render();
