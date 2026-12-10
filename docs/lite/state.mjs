import {defaults,cleanState,onAir} from './shared/model.mjs';
export const DRAFT_KEY='kappadex-lite:v1:draft', LIVE_KEY='kappadex-lite:v1:published';
export const MAX_JSON=6_000_000;
export function initial(){return cleanState({...defaults(),creator:'Your channel',title:'The next adventure',game:'Adventure'});}
export function decode(text){if(typeof text!=='string'||text.length>MAX_JSON)throw Error('Project exceeds size limit');return cleanState(JSON.parse(text));}
export function encode(state){const text=JSON.stringify(cleanState(state));if(text.length>MAX_JSON)throw Error('Project exceeds size limit');return text;}
export function read(store,key,fallback=initial()){const value=store.getItem(key);return value===null?fallback:decode(value);}
export function save(store,key,state){store.setItem(key,encode(state));}
export function broadcastSnapshot(state){const live=cleanState(onAir(cleanState(state)));live.journal=[];live.encounterLog=[];live.challengeRules='';return live;}
export function publish(store,state){const live=broadcastSnapshot(state);save(store,LIVE_KEY,live);return live;}
export function adjustCounter(value,delta){return Math.max(0,Math.min(999999,Math.round(Number(value)||0)+delta));}
