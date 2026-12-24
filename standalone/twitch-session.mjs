import {createTwitchValidationWindow,transientValidationStatus} from './public/twitch-auth-policy.mjs';
// Twitch public-client authorization. No secrets on disk or in browser state.
const ID='https://id.twitch.tv/oauth2/';
const SCOPES='user:read:chat';
const GRANT='urn:ietf:params:oauth:grant-type:device_code';
export function createTwitchSession({clientId='',request=globalThis.fetch,now=Date.now}={}){
 const configured=/^[a-zA-Z0-9]{10,80}$/.test(clientId);
 let device=null,session=null,working=false,lastStart=-Infinity,message='',generation=0,operation=null;const validation=createTwitchValidationWindow(now);
 const expire=()=>{if(device&&now()>=device.deadline){device=null;message='Authorization expired. Connect again.'}if(session&&(now()>=session.deadline||!validation.fresh())){session=null;validation.reset();message='Session expired or hourly verification unavailable. Connect again.'}};
 function status(){
  expire();
  return {configured,state:session?'connected':device?'pending':configured?'disconnected':'unconfigured',
   busy:working,message,
   ...(device?{userCode:device.userCode,verificationUrl:device.url,expiresIn:Math.max(0,Math.ceil((device.deadline-now())/1000)),retryIn:Math.max(0,Math.ceil((device.next-now())/1000))}:{}),
   ...(session?{login:session.login,expiresIn:Math.max(0,Math.ceil((session.deadline-now())/1000))}:{})};
 }
 async function call(endpoint,params,token){
  const opt={signal:AbortSignal.any([AbortSignal.timeout(8000),operation.signal]),redirect:'error'};
  if(params){opt.method='POST';opt.body=new URLSearchParams(params)}
  if(token)opt.headers={Authorization:'OAuth '+token};
  const res=await request(ID+endpoint,opt);
  let data={};try{data=await res.json()}catch{}
  return {ok:res.ok,code:res.status,data};
 }
 async function verify(token){
  const r=await call('validate',null,token);
  if(transientValidationStatus(r.code))throw Error('Twitch validation temporarily unavailable');
  if(!r.ok||r.data.client_id!==clientId||!/^\d{1,30}$/.test(r.data.user_id||'')||!/^[a-zA-Z0-9_]{1,25}$/.test(r.data.login||'')||!Array.isArray(r.data.scopes)||!r.data.scopes.includes(SCOPES)||!Number.isFinite(r.data.expires_in)||r.data.expires_in<=0)return null;
  return {token,login:r.data.login,userId:r.data.user_id,deadline:now()+r.data.expires_in*1000};
 }
 async function exclusive(fn){
  if(working)return status();
  working=true;const g=generation;operation=new AbortController();try{await fn(g)}catch{if(g===generation)message='Twitch request failed. Check connectivity and retry.'}finally{working=false;operation=null}return status();
 }
 async function start(){
  expire();if(!configured||device||session||now()-lastStart<10000)return status();
  return exclusive(async g=>{
   lastStart=now();
   const r=await call('device',{client_id:clientId,scopes:SCOPES});if(g!==generation)return;
   if(!r.ok){message=r.code===429?'Twitch is rate limiting authorization. Wait and retry.':r.code>=500?'Twitch authorization service unavailable. Retry later.':'Twitch authorization could not start. Verify the public client registration.';return}
   const d=r.data;
   let url;try{url=new URL(d.verification_uri)}catch{}
   if(!url||url.protocol!=='https:'||!['www.twitch.tv','twitch.tv'].includes(url.hostname)||url.username||url.password||url.port||url.pathname!=='/activate'||typeof d.device_code!=='string'||d.device_code.length>512||!/^[A-Z0-9-]{4,32}$/i.test(d.user_code||'')||!Number.isFinite(d.expires_in)||d.expires_in<=0){message='Unexpected authorization response.';return}
   const interval=Math.max(5,Math.min(60,Number(d.interval)||5))*1000;
   device={code:d.device_code,userCode:d.user_code,url:url.href,deadline:now()+Math.min(d.expires_in,1800)*1000,interval,next:now()+interval};message='Open Twitch and authorize this device.';
  });
 }
 async function check(){
  expire();if(!device||now()<device.next)return status();
  return exclusive(async g=>{
   const d=device;d.next=now()+d.interval;
   const r=await call('token',{client_id:clientId,scopes:SCOPES,device_code:d.code,grant_type:GRANT});if(g!==generation||device!==d||now()>=d.deadline)return;
   if(!r.ok){
    if((r.data.message??r.data.error)==='authorization_pending'){message='Waiting for Twitch authorization.';return}
    if((r.data.message??r.data.error)==='slow_down'||r.code===429){d.interval=Math.min(120000,d.interval+5000);d.next=now()+d.interval;message='Twitch asked KappaDex to slow down. Waiting before checking again.';return}
    if(r.code>=500){message='Twitch temporarily unavailable. Retry.';return}
    device=null;const reason=r.data.message??r.data.error;message=reason==='access_denied'?'Twitch authorization was denied. Connect again when ready.':['expired_token','invalid device code'].includes(reason)?'Twitch authorization code expired or was already used. Connect again.':'Authorization ended. Connect again.';return;
   }
   device=null;
   if(typeof r.data.access_token!=='string'||!r.data.access_token||r.data.access_token.length>2048){message='No valid access token returned.';return}
   const verified=await verify(r.data.access_token);if(g!==generation)return;session=verified;
   if(session)validation.confirm();message=session?'Account verified. Private chat can now connect; video transmission is separate.':'Token validation failed. Connect again.';
  });
 }
 async function validate(){
  expire();if(!session||!validation.due())return status();
  return exclusive(async g=>{
   const prior=session;
   try{
    const verified=await verify(prior.token);
    if(g!==generation||session!==prior)return;
    if(now()>=prior.deadline||!validation.fresh()||!verified||verified.userId!==prior.userId){session=null;validation.reset();message='Authorization no longer valid. Connect again.';return;}
    session=verified;validation.confirm();message='Account verified. Private chat can now connect; video transmission is separate.';
   }catch{
    if(g===generation&&session===prior){expire();if(session){validation.retry();message='Twitch verification temporarily unavailable; retrying before the hourly deadline.'}}
   }
  });
 }
 function disconnect(){generation++;operation?.abort();device=null;session=null;validation.reset();message='Disconnected locally. You can revoke access in Twitch settings.';return status()}
 // Internal server-only credential accessor; never serialize or expose via a route.
 function getAuthorization(){expire();return session?{userId:session.userId,token:session.token,deadline:Math.min(session.deadline,validation.deadline())}:null}
 return {status,start,check,validate,disconnect,getAuthorization};
}
