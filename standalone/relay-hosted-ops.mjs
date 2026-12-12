// Local operator-only health endpoint and systemd credential reader.
import {open} from 'node:fs/promises';
import path from 'node:path';
import {validTestKey} from './relay-twitch-test.mjs';
export async function readOperatorKey({directory,environmentKey}={}){
 if(directory&&environmentKey)throw Error('Choose one credential source.');
 if(!directory){if(!validTestKey(environmentKey))throw Error('Operator Twitch credential required.');return environmentKey}
 if(!path.isAbsolute(directory))throw Error('Invalid credential directory.');
 let file;try{
  file=await open(path.join(directory,'twitch-key'),'r');
  const st=await file.stat();if(!st.isFile()||st.size<13||st.size>207)throw Error('Invalid credential file.');
  const bytes=Buffer.alloc(208);try{const {bytesRead}=await file.read(bytes,0,208,0);if(bytesRead!==st.size)throw Error('Invalid credential file.');const key=bytes.subarray(0,bytesRead).toString('utf8').replace(/\r?\n$/,'');if(!validTestKey(key))throw Error('Invalid credential file.');return key}finally{bytes.fill(0)}
 }catch{throw Error('Operator Twitch credential unavailable or invalid.')}finally{await file?.close()}
}
export function handleLocalHealth(req,res,relay){
 if(req.url!=='/__kd_relay_health')return false;
 const forwarded=['forwarded','x-forwarded-for','x-forwarded-host','x-forwarded-proto','origin','via'].some(h=>req.headers[h]!==undefined);
 const allowed=req.method==='GET'&&req.socket.remoteAddress==='127.0.0.1'&&req.headers.host==='127.0.0.1:'+req.socket.localPort&&!forwarded;
 if(!allowed){res.writeHead(404,{'Cache-Control':'no-store'});res.end();return true}
 const health=relay.health();res.writeHead(health.healthy?200:503,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(health));return true
}
