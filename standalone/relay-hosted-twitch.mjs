// Operator-bound single-use Twitch test sink. Never accepts a key or target from HTTP.
import {validTestKey,createTwitchTestEncoder,createAuthorizedTwitchLiveEncoder} from './relay-twitch-test.mjs';
export function createHostedTwitchFactory({encoder,key,live=false,makeEncoder=live?createAuthorizedTwitchLiveEncoder:createTwitchTestEncoder}={}){
 if(!validTestKey(key))throw Error('Valid operator-provisioned Twitch test key required.');
 let secret=key;key=null;
 // Keep only OS executable discovery and certificate environment. Do not inherit relay secrets.
 const env=Object.fromEntries(['PATH','Path','SystemRoot','WINDIR','TEMP','TMP','TMPDIR','SSL_CERT_FILE','SSL_CERT_DIR'].filter(k=>typeof process.env[k]==='string').map(k=>[k,process.env[k]]));
 return async()=>{
  if(!secret)throw Error('Operator credential already consumed.');
  let value=secret;secret=null;let inner;
  try{inner=await makeEncoder({encoder,key:value,strictCleanup:true,childEnv:env})}finally{value=null}
  return{write:bytes=>inner.write(bytes),stats:()=>inner.stats(),async finish(){const receipt=await inner.finish();inner.commit();return{...receipt,retained:false}},abort:()=>inner.abort()}
 }
}
