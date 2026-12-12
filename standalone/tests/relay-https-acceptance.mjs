// Real local HTTPS deployment integration; synthetic inputs only; never Twitch.
import assert from 'node:assert/strict';
import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,mkdir,readFile,writeFile,rm,access} from 'node:fs/promises';
import {createHash,randomBytes} from 'node:crypto';
import {request} from 'node:https';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const exec=promisify(execFile),standalone=fileURLToPath(new URL('../',import.meta.url)),docs=path.resolve(standalone,'../docs'),entry=path.join(standalone,'relay-hosted-server.mjs');
const nginx=process.env.KAPPADEX_NGINX||'/usr/sbin/nginx',ffmpeg=process.env.KAPPADEX_FFMPEG||'ffmpeg',origin='https://127.0.0.1:4443',prefix='/lite/__hosted-relay/',local='http://127.0.0.1:4318';
const root=await mkdtemp(path.join(os.tmpdir(),'kd-https-qa-')),children=new Set();
const delay=ms=>new Promise(r=>setTimeout(r,ms)),digest=b=>createHash('sha256').update(b).digest('hex');
async function free(port){const s=net.createServer();await new Promise((resolve,reject)=>{s.once('error',reject);s.listen(port,'127.0.0.1',resolve)});await new Promise(r=>s.close(r))}
function start(exe,args,env=process.env){
 const child=spawn(exe,args,{cwd:standalone,env,stdio:['ignore','pipe','pipe']});
 let log='';for(const stream of [child.stdout,child.stderr])stream.on('data',b=>{log=(log+b.toString()).slice(-4000)});
 const closed=new Promise(resolve=>{child.once('error',e=>resolve({error:e}));child.once('close',(code,signal)=>resolve({code,signal}))});
 const item={child,closed,log:()=>log};children.add(item);return item
}
async function stop(item){
 if(!item)return;
 if(item.child.exitCode===null&&item.child.signalCode===null)item.child.kill('SIGTERM');
 let timer;try{const result=await Promise.race([item.closed,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Process did not stop gracefully')),12000)})]);assert.equal(result.code,0,item.log())}
 catch(e){item.child.kill('SIGKILL');await item.closed;throw e}finally{clearTimeout(timer);children.delete(item)}
}
async function ready(item,probe){
 for(let i=0;i<100;i++){if(item.child.exitCode!==null||item.child.signalCode!==null)throw Error('Process exited: '+item.log());try{if(await probe())return}catch{}await delay(100)}
 throw Error('Readiness timeout: '+item.log())
}
let cert;
function https(route,{method='GET',headers={},body}={}){
 return new Promise((resolve,reject)=>{
  const req=request(origin+route,{method,ca:cert,headers:{...headers,...(body?{'Content-Length':body.length}:{})}},res=>{
   const parts=[];res.on('data',b=>parts.push(b));res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(parts)}));res.on('error',reject)
  });req.setTimeout(40000,()=>req.destroy(Error('HTTPS request timeout')));req.on('error',reject);req.end(body)
 })
}
const json=r=>JSON.parse(r.body.toString('utf8'));
const post=(action,headers={},body)=>https(prefix+action,{method:'POST',headers:{Origin:origin,'Sec-Fetch-Site':'same-origin','X-KD-Relay':'1',...headers},body});
async function health(){const r=await fetch(local+'/__kd_relay_health',{signal:AbortSignal.timeout(1000)});assert.equal(r.status,200);return r.json()}
async function relay(env,encode=false){const item=start(process.execPath,[entry,...(encode?['--encode']:[])],env);await ready(item,async()=>(await health()).healthy);return item}
async function setup(name){
 const directory=path.join(root,name);await mkdir(directory,{mode:0o700});const invite=randomBytes(32).toString('hex');
 // Deliberately do not inherit any Twitch credentials from the runner.
 const env={PATH:process.env.PATH,HOME:root,KAPPADEX_RELAY_ORIGIN:origin,KAPPADEX_RELAY_INVITE_HASHES:digest(invite),KAPPADEX_RELAY_LEDGER_DIR:directory,KAPPADEX_FFMPEG:ffmpeg};
 await exec(process.execPath,[entry,'--init-ledger'],{env,timeout:10000});return{directory,invite,env}
}
async function proxy(allow){
 const http=await readFile(path.join(standalone,'deploy/nginx-http.conf'),'utf8');
 let locations=await readFile(path.join(standalone,'deploy/nginx-relay-location.conf'),'utf8');
 if(allow){assert.equal(locations.split('    deny all;').length,2);locations=locations.replace('    deny all;','    allow 127.0.0.1;\n    deny all;')}
 const conf=path.join(root,'nginx.conf');
 await writeFile(conf,'worker_processes 1;\npid "'+root+'/nginx.pid";\nerror_log "'+root+'/nginx-error.log" warn;\nevents { worker_connections 64; }\nhttp {\n access_log off;\n client_body_temp_path "'+root+'/body";\n proxy_temp_path "'+root+'/proxy";\n fastcgi_temp_path "'+root+'/fastcgi";\n uwsgi_temp_path "'+root+'/uwsgi";\n scgi_temp_path "'+root+'/scgi";\n'+http+'\n server { listen 127.0.0.1:4443 ssl; server_name 127.0.0.1; ssl_certificate "'+root+'/cert.pem"; ssl_certificate_key "'+root+'/key.pem"; root "'+docs+'";\n'+locations+'\n location / { try_files $uri $uri/ =404; }\n }\n}\n');
 await exec(nginx,['-t','-p',root+'/', '-c',conf],{timeout:10000});
 const item=start(nginx,['-p',root+'/', '-c',conf,'-g','daemon off;']);
 await ready(item,async()=>(await https('/lite/index.html')).status===200);return item
}
async function admit(f,mode){const r=await post('start',{'X-KD-Invite':f.invite,'X-KD-Consent':mode});assert.equal(r.status,201);const x=json(r);assert.equal(x.mode,mode);assert.match(x.session,/^[a-f0-9]{48}$/);return x.session}
async function transfer(session,bytes,mode){
 let seq=0;
 for(let offset=0;offset<bytes.length;offset+=16384){const part=bytes.subarray(offset,offset+16384);const r=await post('chunk',{'X-KD-Session':session,'X-KD-Sequence':String(seq),'Content-Type':'application/octet-stream'},part);assert.equal(r.status,200);assert.deepEqual(json(r),{sequence:seq++,bytes:offset+part.length});await delay(125)}
 const r=await post('finish',{'X-KD-Session':session});assert.equal(r.status,200);const receipt=json(r);assert.equal(receipt.mode,mode);assert.equal(receipt.bytes,bytes.length);assert.equal(receipt.chunks,seq);assert.equal(receipt.sha256,digest(bytes));return receipt
}
try{
 await free(4318);await free(4443);
 await exec('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1','-keyout',path.join(root,'key.pem'),'-out',path.join(root,'cert.pem')],{timeout:10000});cert=await readFile(path.join(root,'cert.pem'));
 const f=await setup('digest');let server=await relay(f.env),gateway=await proxy(false);
 assert.deepEqual((await https('/lite/index.html')).body,await readFile(path.join(docs,'lite/index.html')));
 assert.equal((await https(prefix+'status')).status,403);assert.equal((await https('/__kd_relay_health')).status,404);
 console.log('PASS exact static Lite bytes, trusted local TLS and untouched deny-all proxy template');
 await stop(gateway);gateway=await proxy(true);
 assert.equal((await https('/__kd_relay_health')).status,404);
 assert.equal((await post('start',{'X-KD-Invite':f.invite,'X-KD-Consent':'hosted-digest',Origin:'https://example.invalid'})).status,403);
 assert.equal((await post('start',{'X-KD-Consent':'hosted-digest'})).status,401);
 assert.equal((await post('chunk',{'Content-Type':'application/octet-stream'},Buffer.alloc(2*1024*1024+1))).status,413);
 assert.equal((await health()).reservedBytes,0);
 const sample=path.join(root,'sample.webm');await exec(ffmpeg,['-hide_banner','-loglevel','error','-f','lavfi','-i','testsrc2=size=320x180:rate=15','-f','lavfi','-i','sine=frequency=440:sample_rate=48000','-t','2','-c:v','libvpx','-threads','2','-c:a','libopus','-f','webm','-n',sample],{timeout:20000});
 const bytes=await readFile(sample),sid=await admit(f,'hosted-digest');
 await transfer(sid,bytes,'hosted-digest');assert.equal((await health()).reservedBytes,64*1024*1024);
 await stop(server);await assert.rejects(fetch(local+'/__kd_relay_health',{signal:AbortSignal.timeout(1000)}));
 server=await relay(f.env);assert.equal((await health()).available,false);assert.equal((await post('start',{'X-KD-Invite':f.invite,'X-KD-Consent':'hosted-digest'})).status,401);await stop(server);
 console.log('PASS HTTPS digest transfer, rejected origin/invite/oversize, durable quota and clean relay restart');
 const g=await setup('flv');server=await relay(g.env,true);
 const encoded=await transfer(await admit(g,'hosted-flv'),bytes,'hosted-flv');assert.equal(encoded.encoding.video,'h264');assert.equal(encoded.encoding.audio,'aac');assert.equal(encoded.encoding.retained,false);assert.ok(encoded.encoding.bytes>1000);
 await assert.rejects(access(path.join(g.directory,'hosted-encoder-work')),{code:'ENOENT'});await stop(server);
 console.log('PASS real HTTPS WebM-to-FLV conversion, decode receipt and scratch cleanup');
 const k=await setup('shutdown');server=await relay(k.env,true);await admit(k,'hosted-flv');await access(path.join(k.directory,'hosted-encoder-work'));
 await stop(server);await assert.rejects(access(path.join(k.directory,'hosted-encoder-work')),{code:'ENOENT'});await assert.rejects(fetch(local+'/__kd_relay_health',{signal:AbortSignal.timeout(1000)}));
 const logs=await readFile(path.join(root,'nginx-error.log'),'utf8').catch(()=> '');
 for(const secret of [f.invite,g.invite,k.invite,sid])assert.ok(!logs.includes(secret),'Sensitive synthetic token found in gateway log');
 await stop(gateway);await assert.rejects(https(prefix+'status'));
 console.log('PASS active worker shutdown, closed ports, inspected gateway log redaction; no external transmission');
}finally{for(const item of [...children].reverse()){try{await stop(item)}catch{}}await rm(root,{recursive:true,force:true})}
