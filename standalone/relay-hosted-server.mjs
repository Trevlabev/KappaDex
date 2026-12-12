// Explicit private pilot. Bind localhost only; TLS reverse proxy required outside local QA.
// The proxy MUST route only /lite/__hosted-relay/* from the exact configured HTTPS origin.
// Restart-persistent single-host admission ledger is mandatory. No Twitch transmission.
import http from 'node:http';
import {createHostedRelay,HOSTED_LIMITS} from './relay-hosted.mjs';
import {initializeRelayLedger,openRelayLedger} from './relay-admissions.mjs';
import {checkHostedScratch,createHostedFlvWorker} from './relay-hosted-worker.mjs';
import {verifyRelayEncoder} from './relay-flv.mjs';
import path from 'node:path';
const origin=process.env.KAPPADEX_RELAY_ORIGIN;
const inviteHashes=(process.env.KAPPADEX_RELAY_INVITE_HASHES||'').split(',').filter(Boolean);
const config={directory:process.env.KAPPADEX_RELAY_LEDGER_DIR,origin,budget:HOSTED_LIMITS.maxSessionBytes,allocation:HOSTED_LIMITS.maxSessionBytes};
if(process.argv.includes('--init-ledger')){await initializeRelayLedger(config);console.log('New private relay ledger initialized. No server started.');process.exit(0)}
const ledger=await openRelayLedger(config),encode=process.argv.includes('--encode'),encoder=process.env.KAPPADEX_FFMPEG||'ffmpeg';
let relay;try{
 if(encode){await checkHostedScratch(config.directory);if(encoder!=='ffmpeg'&&!path.isAbsolute(encoder)||!await verifyRelayEncoder(encoder))throw Error('Compatible local FFmpeg required; no automatic installation.')}
 relay=createHostedRelay({origin,inviteHashes,ledger,openWorker:encode?()=>createHostedFlvWorker({encoder,root:config.directory}):null})
}catch(e){await ledger.close();throw e}
const server=http.createServer({maxHeaderSize:8192,requestTimeout:10000,headersTimeout:5000,connectionsCheckingInterval:1000},async(req,res)=>{
 try{if(await relay.handle(req,res))return;res.writeHead(404,{'Cache-Control':'no-store'});res.end()}
 catch{if(!res.headersSent&&!res.destroyed){res.writeHead(400,{'Cache-Control':'no-store'});res.end()}else if(!res.destroyed)res.destroy()}
});
server.maxConnections=16;server.keepAliveTimeout=2000;server.setTimeout(40000,socket=>socket.destroy());
server.listen(4318,'127.0.0.1',()=>console.log('Invite-only hosted '+(encode?'disposable FLV':'digest')+' pilot listening on localhost:4318. HTTPS reverse proxy required. No Twitch forwarding.'));
let shutdown;
function release(){return shutdown||(shutdown=relay.dispose().finally(()=>ledger.close()))}
server.on('error',()=>{void release().catch(()=>{}).finally(()=>{process.exitCode=1})});
server.on('close',()=>{void release().catch(()=>{process.exitCode=1})});
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{void release().catch(()=>{process.exitCode=1});server.close();server.closeAllConnections?.()});
