// Explicit private pilot. Bind localhost only; TLS reverse proxy required outside local QA.
// The proxy MUST route only /lite/__hosted-relay/* from the exact configured HTTPS origin.
// Restart-persistent single-host admission ledger; explicit bandwidth-test mode only.
import http from 'node:http';
import {createHostedRelay,HOSTED_LIMITS,HOSTED_LIVE_LIMITS} from './relay-hosted.mjs';
import {initializeRelayLedger,openRelayLedger} from './relay-admissions.mjs';
import {checkHostedScratch,createHostedFlvWorker} from './relay-hosted-worker.mjs';
import {verifyRelayEncoder} from './relay-flv.mjs';
import {verifyTwitchProtocol} from './relay-twitch-test.mjs';
import {createHostedTwitchFactory} from './relay-hosted-twitch.mjs';
import path from 'node:path';
import {readOperatorKey,handleLocalHealth} from './relay-hosted-ops.mjs';
const origin=process.env.KAPPADEX_RELAY_ORIGIN;
const inviteHashes=(process.env.KAPPADEX_RELAY_INVITE_HASHES||'').split(',').filter(Boolean);
const twitchLive=process.argv.includes('--twitch-live');
const limits=twitchLive?HOSTED_LIVE_LIMITS:HOSTED_LIMITS;
const config={directory:process.env.KAPPADEX_RELAY_LEDGER_DIR,origin,budget:limits.maxSessionBytes,allocation:limits.maxSessionBytes};
if(process.argv.includes('--init-ledger')){await initializeRelayLedger(config);console.log('New private relay ledger initialized. No server started.');process.exit(0)}
const encode=process.argv.includes('--encode'),twitchTest=process.argv.includes('--twitch-test'),encoder=process.env.KAPPADEX_FFMPEG||'ffmpeg';if(Number(encode)+Number(twitchTest)+Number(twitchLive)>1)throw Error('Choose one hosted relay mode.');
if(twitchLive&&inviteHashes.length!==1)throw Error('A live relay needs exactly one bounded operator invitation.');
let key=process.env.KAPPADEX_RELAY_TWITCH_KEY;delete process.env.KAPPADEX_RELAY_TWITCH_KEY;
if(twitchTest||twitchLive){key=await readOperatorKey({directory:process.env.CREDENTIALS_DIRECTORY,environmentKey:key})}else key=null;
const ledger=await openRelayLedger(config);
let relay;try{
 if(encode){await checkHostedScratch(config.directory);if(encoder!=='ffmpeg'&&!path.isAbsolute(encoder)||!await verifyRelayEncoder(encoder))throw Error('Compatible local FFmpeg required; no automatic installation.')}
 if((twitchTest||twitchLive)&&(encoder!=='ffmpeg'&&!path.isAbsolute(encoder)||!await verifyRelayEncoder(encoder)||!await verifyTwitchProtocol(encoder)))throw Error('Compatible RTMPS FFmpeg required.');
 const openWorker=(twitchTest||twitchLive)?createHostedTwitchFactory({encoder,key,live:twitchLive}):encode?()=>createHostedFlvWorker({encoder,root:config.directory}):null;key=null;
 relay=createHostedRelay({origin,inviteHashes,ledger,openWorker,...(twitchLive?{maxProcessBytes:limits.maxProcessBytes}:{}),mode:twitchLive?'hosted-twitch-live':twitchTest?'hosted-twitch-test':encode?'hosted-flv':'hosted-digest'})
}catch(e){await ledger.close();throw e}
const server=http.createServer({maxHeaderSize:8192,requestTimeout:10000,headersTimeout:5000,connectionsCheckingInterval:1000},async(req,res)=>{
 try{if(handleLocalHealth(req,res,relay)||await relay.handle(req,res))return;res.writeHead(404,{'Cache-Control':'no-store'});res.end()}
 catch{if(!res.headersSent&&!res.destroyed){res.writeHead(400,{'Cache-Control':'no-store'});res.end()}else if(!res.destroyed)res.destroy()}
});
server.maxConnections=16;server.keepAliveTimeout=2000;server.setTimeout(40000,socket=>socket.destroy());
server.listen(4318,'127.0.0.1',()=>console.log('Invite-only hosted '+(twitchLive?'operator-authorized Twitch Live':twitchTest?'Twitch bandwidth-test ONLY':encode?'disposable FLV':'digest')+' pilot listening on localhost:4318. HTTPS reverse proxy required.'));
let shutdown;
function release(){return shutdown||(shutdown=relay.dispose().finally(()=>ledger.close()))}
server.on('error',()=>{void release().catch(()=>{}).finally(()=>{process.exitCode=1})});
server.on('close',()=>{void release().catch(()=>{process.exitCode=1})});
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{void release().catch(()=>{process.exitCode=1});server.close();server.closeAllConnections?.()});
