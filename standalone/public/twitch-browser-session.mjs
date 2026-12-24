import {createTwitchValidationWindow,transientValidationStatus} from './twitch-auth-policy.mjs';
// Browser-only OAuth PKCE. Access token, verifier and authorization code stay in
// the requesting editor's memory. A separate same-origin callback returns only
// the code; no token or viewer data ever uses browser persistence.
const AUTH='https://id.twitch.tv/oauth2/';
const SCOPE='user:read:chat';
const exchangeRejected=new Error('Twitch rejected the browser sign-in exchange. Reconnect once. If it repeats, GreenKappa Labs must check the public client and registered callback.');
const accountRejected=new Error('Twitch did not verify the signed-in account for private chat. Disconnect and authorize it again.');
export const PUBLIC_TWITCH_CLIENT_ID='edfkjoqlh6ew1839orgy6gq0ncafxz';
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
export const oauthChannel=state=>'kappadex-twitch-pkce-v1-'+state;
const validState=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
export function callbackPayload(search){
 const q=new URLSearchParams(search),state=q.get('state'),code=q.get('code');
 if(q.getAll('state').length!==1||!validState(state))return null;
 if(q.has('error'))return {state,error:true};
 if(q.getAll('code').length!==1||typeof code!=='string'||!code||code.length>512||!(/^[A-Za-z0-9_-]+$/).test(code))return null;
 return {state,code};
}
export function createBrowserTwitchSession({clientId=PUBLIC_TWITCH_CLIENT_ID,redirectUri,request=globalThis.fetch,channel=name=>new BroadcastChannel(name),now=Date.now,randomValue=random,subtle=globalThis.crypto?.subtle}={}){
 let pending=null,session=null,busy=false,generation=0,controller=null,lastStart=-Infinity,message='';const validation=createTwitchValidationWindow(now);
 let configured=false;try{const u=new URL(redirectUri);configured=/^[A-Za-z0-9]{10,80}$/.test(clientId)&&!!subtle&&(u.protocol==='https:'||u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname))&&!u.search&&!u.hash&&!u.username&&!u.password}catch{}
 function clearPending(){pending?.channel?.close();pending=null}
 function expire(){if(pending&&now()>=pending.deadline){clearPending();message='Authorization expired. Connect again.'}if(session&&(now()>=session.deadline||!validation.fresh())){session=null;validation.reset();message='Session expired or hourly verification unavailable. Connect again.'}}
 function status(){expire();return {configured,state:session?'connected':pending?'pending':configured?'disconnected':'unconfigured',busy,message,...(pending?{verificationUrl:pending.url,expiresIn:Math.max(0,Math.ceil((pending.deadline-now())/1000)),retryIn:1}:{}),...(session?{login:session.login,expiresIn:Math.max(0,Math.ceil((session.deadline-now())/1000))}:{})}}
 async function run(fn){if(busy)return status();const g=++generation,c=new AbortController();busy=true;controller=c;try{await fn(g,c.signal)}catch(error){if(g===generation){clearPending();session=null;message=error===exchangeRejected||error===accountRejected?error.message:'Could not reach Twitch from this browser. Check the network, then retry.'}}finally{if(g===generation){busy=false;controller=null}}return status()}
 async function call(path,params,token,signal){const options={credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.any([signal,AbortSignal.timeout(8000)])};if(params){options.method='POST';options.body=new URLSearchParams(params)}if(token)options.headers={Authorization:'OAuth '+token};const r=await request(AUTH+path,options);if(!r.ok){if(path==='validate'&&transientValidationStatus(r.status))throw Error('Twitch validation temporarily unavailable');if(r.status>=400&&r.status<500)throw path==='token'?exchangeRejected:accountRejected;throw Error('Twitch unavailable');}const reader=r.body?.getReader();if(!reader)throw Error('Missing response');let size=0;const chunks=[];try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>65536){await reader.cancel();throw Error('Oversized response')}chunks.push(value)}}finally{reader.releaseLock()}const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength}return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}
 async function verify(token,signal){if(typeof token!=='string'||!token||token.length>2048||/[\s\u0000-\u001f\u007f]/.test(token))throw Error('Invalid token');const v=await call('validate',null,token,signal);if(v.client_id!==clientId||!/^\d{1,30}$/.test(v.user_id||'')||!/^[A-Za-z0-9_]{1,25}$/.test(v.login||'')||!Array.isArray(v.scopes)||!v.scopes.includes(SCOPE)||!Number.isFinite(v.expires_in)||v.expires_in<=0)throw accountRejected;return {token,userId:v.user_id,login:v.login,deadline:now()+v.expires_in*1000}}
 async function start(){expire();if(!configured||pending||session||now()-lastStart<10000)return status();return run(async g=>{lastStart=now();const state=randomValue(),verifier=randomValue();if(!validState(state)||!validState(verifier)||state===verifier)throw Error('Invalid randomness');const digest=await subtle.digest('SHA-256',new TextEncoder().encode(verifier));if(g!==generation)return;const challenge=btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');const url=AUTH+'authorize?'+new URLSearchParams({client_id:clientId,redirect_uri:redirectUri,response_type:'code',scope:SCOPE,state,code_challenge:challenge,code_challenge_method:'S256'});const ch=channel(oauthChannel(state)),p={state,verifier,url,deadline:now()+600000,channel:ch,result:null};pending=p;ch.onmessage=e=>{if(pending!==p||p.result||now()>=p.deadline)return;const v=e.data;if(v?.state!==state)return;if(v.error===true)p.result={error:true};else if(typeof v.code==='string'&&v.code.length<=512&&/^[A-Za-z0-9_-]+$/.test(v.code))p.result={code:v.code};if(p.result)ch.close()};message='Choose Open Twitch authorization, approve in the new tab, then return here.'})}
 async function check(){expire();if(!pending?.result||busy)return status();return run(async(g,signal)=>{const p=pending;clearPending();if(p.result.error){message='Twitch authorization denied. Connect again when ready.';return}const v=await call('token',{client_id:clientId,code:p.result.code,code_verifier:p.verifier,grant_type:'authorization_code',redirect_uri:redirectUri},null,signal);if(g!==generation)return;const verified=await verify(v.access_token,signal);if(g!==generation)return;session=verified;validation.confirm();message='Account verified. Private chat can now connect.'})}
 async function validate(){
  expire();if(!session||!validation.due())return status();
  return run(async(g,signal)=>{
   const previous=session;
   try{
    const verified=await verify(previous.token,signal);
    if(g!==generation||session!==previous)return;
    if(now()>=previous.deadline||!validation.fresh()||verified.userId!==previous.userId){session=null;validation.reset();message='Authorization no longer valid. Connect again.';return}
    session=verified;validation.confirm();message='Account verified. Private chat can now connect.';
   }catch(error){
    if(g!==generation||session!==previous)return;
    if(error===accountRejected){session=null;validation.reset();message=accountRejected.message;return}
    expire();if(session){validation.retry();message='Twitch verification temporarily unavailable; retrying before the hourly deadline.'}
   }
  })
 }
 function disconnect(){generation++;controller?.abort();controller=null;busy=false;clearPending();session=null;validation.reset();message='Disconnected locally. You can revoke access in Twitch settings.';return status()}
 function getAuthorization(){expire();return session?{token:session.token,userId:session.userId,deadline:Math.min(session.deadline,validation.deadline())}:null}
 return Object.freeze({status,start,check,validate,disconnect,getAuthorization});
}
