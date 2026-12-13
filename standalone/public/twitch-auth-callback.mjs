import {callbackPayload,oauthChannel} from './twitch-browser-session.mjs';
const value=callbackPayload(location.search);history.replaceState(null,'',location.pathname);
const result=document.getElementById('result');
if(value){try{const ch=new BroadcastChannel(oauthChannel(value.state));ch.postMessage(value);ch.close();result.textContent=value.error?'Authorization declined. Return to your original KappaDex tab.':'Authorization returned. Go back to your original KappaDex tab to verify your account and connect chat.'}catch{result.textContent='Unable to return authorization. Return to the editor, cancel and reconnect.'}}else result.textContent='No valid authorization response. Return to the editor and connect again.';
