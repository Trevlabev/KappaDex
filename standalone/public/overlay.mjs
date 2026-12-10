import {celebrate,shouldCelebrate} from './effects.mjs';
import {cleanState,scenes} from './model.mjs';
import {renderStage,fit} from './render.mjs';
const wrap=document.querySelector('#output'),stage=document.querySelector('#stage'),scene=new URLSearchParams(location.search).get('scene');
let revision=-1,instance='',previous=null;
const events=new EventSource('/api/events?broadcast=1');
events.onerror=()=>{previous=null};
events.onmessage=e=>{try{const d=JSON.parse(e.data);if(d.instance===instance&&d.revision<revision)return;const s=cleanState(d.state);instance=d.instance||'';revision=d.revision;renderStage(stage,s,false,'',scenes.includes(scene)?scene:s.scene);fit(wrap,stage);const current={instance,revision,shiny:s.shiny,enabled:s.decor.celebrate};if(shouldCelebrate(previous,current))celebrate(wrap,s.theme);previous=current;document.documentElement.dataset.revision=String(revision)}catch(err){console.error(err)}};
new ResizeObserver(()=>fit(wrap,stage)).observe(wrap);
