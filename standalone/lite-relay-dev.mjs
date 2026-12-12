// Run intentionally: npm run relay:loopback (from standalone).
// A dedicated localhost origin serves Lite and an in-memory digest receiver.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createLoopbackReceiver} from './relay-loopback.mjs';
import {createFlvEncoder,verifyRelayEncoder} from './relay-flv.mjs';
import {createTwitchTestEncoder,verifyTwitchProtocol} from './relay-twitch-test.mjs';
const twitchTest=process.argv.includes('--twitch-test'),encode=process.argv.includes('--encode'),encoder=process.env.KAPPADEX_FFMPEG||'ffmpeg';if(twitchTest&&encode)throw Error('Choose one relay mode.');
if((encode||twitchTest)&&(encoder!=='ffmpeg'&&!path.isAbsolute(encoder)||!await verifyRelayEncoder(encoder))){console.error('Local FLV test requires an existing compatible FFmpeg executable (libx264/AAC). Set KAPPADEX_FFMPEG to its absolute path or install FFmpeg on PATH. No download attempted.');process.exit(1)}
if(twitchTest&&!await verifyTwitchProtocol(encoder)){console.error('RTMPS protocol unavailable. No test started.');process.exit(1)}
const root=fileURLToPath(new URL('../docs/lite/',import.meta.url)),relay=createLoopbackReceiver({mode:twitchTest?'twitch-test':encode?'flv':'digest',openEncoder:twitchTest?key=>createTwitchTestEncoder({encoder,key}):encode?()=>createFlvEncoder({encoder,onVerified:(file,receipt)=>console.log('Verified local FLV: '+file+' ('+receipt.bytes+' bytes). One successful conversion per server run.')}):null});
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.ttf':'font/ttf','.bin':'application/octet-stream','.txt':'text/plain; charset=utf-8'};
const server=http.createServer(async(req,res)=>{
 try{
  if(await relay.handle(req,res))return;
  if(req.method!=='GET'||req.headers.host!=='127.0.0.1:'+req.socket.localPort){res.writeHead(403);res.end();return}
  const url=new URL(req.url,'http://127.0.0.1');if(url.pathname==='/'){res.writeHead(302,{Location:'/lite/'});res.end();return}
  const name=url.pathname==='/lite/'?'index.html':url.pathname.slice(6);
  if(!url.pathname.startsWith('/lite/')||!(/^(?:index\.html|overlay\.html|shared\/[a-z0-9.-]+)$/i.test(name))||!mime[path.extname(name)])throw Error('Not found');
  const bytes=await readFile(path.join(root,name));res.writeHead(200,{'Content-Type':mime[path.extname(name)],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(bytes)
 }catch{if(!res.headersSent)res.writeHead(404);res.end()}
});
server.requestTimeout=10000;server.headersTimeout=5000;
server.listen(4317,'127.0.0.1',()=>console.log('KappaDex Lite local '+(twitchTest?'TWITCH BANDWIDTH TEST ONLY':encode?'FLV encoder':'digest relay')+' QA: http://127.0.0.1:4317/lite/ — separate browser storage. '+(twitchTest?'Explicitly authorized program media goes to Twitch Inspector test ingest only.':'No Twitch or uploads beyond localhost.')+''));
server.on('close',()=>relay.dispose());for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{relay.dispose();server.close();server.closeAllConnections?.()});
