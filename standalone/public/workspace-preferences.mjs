// UI-only settings; never included in a project, receiver projection or backup.
export const WORKSPACE_PREFERENCES_KEY='kappadex-workspace-preferences-v1';
export const displayDefaults=Object.freeze({width:340,zoom:'1',guides:false,snap:true,ratio:false,density:'comfortable'});
export const readinessKeys=Object.freeze(['input','preview','recording','backup']);
export function cleanWorkspacePreferences(value){
 const v=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
 const width=typeof v.width==='number'&&Number.isFinite(v.width)?Math.max(280,Math.min(440,Math.round(v.width/10)*10)):340;
 const out={width,zoom:['1','.75','.5'].includes(v.zoom)?v.zoom:'1',guides:typeof v.guides==='boolean'?v.guides:false,snap:typeof v.snap==='boolean'?v.snap:true,ratio:typeof v.ratio==='boolean'?v.ratio:false,density:v.density==='compact'?'compact':'comfortable',readiness:{}};
 for(const key of readinessKeys)out.readiness[key]=v.readiness?.[key]===true;
 return out;
}
export function createWorkspacePreferences(storage=()=>globalThis.localStorage){
 let current=cleanWorkspacePreferences(null),available=true;
 try{const raw=storage().getItem(WORKSPACE_PREFERENCES_KEY);if(raw!==null)current=cleanWorkspacePreferences(JSON.parse(raw))}catch{available=false}
 const get=()=>cleanWorkspacePreferences(current);
 function set(patch){current=cleanWorkspacePreferences({...current,...patch});try{storage().setItem(WORKSPACE_PREFERENCES_KEY,JSON.stringify(current));available=true}catch{available=false}return get()}
 return {get,set,available:()=>available,resetDisplay:()=>set(displayDefaults),resetReadiness:()=>set({readiness:{}})};
}
export const workspacePreferences=createWorkspacePreferences();
