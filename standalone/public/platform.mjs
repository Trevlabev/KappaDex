import {defaults} from './model.mjs';
export default {
 desktop:true, application:'KappaDex Live', initial:defaults, configure(){},
 request:(url,options)=>fetch(url,options),events:(broadcast=false)=>new EventSource('/api/events'+(broadcast?'?broadcast=1':'')),
 outputUrl:scene=>location.origin+'/overlay'+(scene?'?scene='+encodeURIComponent(scene):''),
 loadDraft:()=>JSON.parse(localStorage.getItem('kappadex-draft-v1')),
 saveDraft:value=>localStorage.setItem('kappadex-draft-v1',JSON.stringify(value)),
 connection:online=>online?'Local server connected':'Disconnected',publishLabel:'Publish output',publishedLabel:'Published output',
 profileLimit:'12 named profiles, 5 checkpoints max'
};
