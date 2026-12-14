const test=require('node:test'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),vm=require('node:vm');
const main=fs.readFileSync(require('node:path').join(__dirname,'../main.cjs'),'utf8');
const probe=main.slice(main.indexOf("let healthFailure="),main.indexOf('async function stopOwnedServer'));
test('startup health accepts bounded loopback JSON and diagnoses malformed, HTTP, oversized, and unavailable endpoints',async()=>{
 let mode='good';const server=http.createServer((req,res)=>{assert.equal(req.url,'/api/health');if(mode==='bad'){res.end('not json');return}if(mode==='array'){res.end('[]');return}if(mode==='denied'){res.writeHead(403);res.end();return}if(mode==='large'){res.end('x'.repeat(17000));return}res.end(JSON.stringify({application:'KappaDex Live',instance:'fixture'}))});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;const ctx=vm.createContext({http,port,Buffer,setTimeout,clearTimeout});vm.runInContext(probe,ctx);
 try{assert.equal((await vm.runInContext('health()',ctx)).instance,'fixture');for(const [m,expected] of [['bad','Invalid health JSON'],['array','Invalid health JSON'],['denied','HTTP 403'],['large','Health response too large']]){mode=m;assert.equal(await vm.runInContext('health()',ctx),null);assert.equal(vm.runInContext('healthFailure',ctx),expected)}}finally{await new Promise(r=>server.close(r))}assert.equal(await vm.runInContext('health()',ctx),null);assert.equal(vm.runInContext('healthFailure',ctx),'ECONNREFUSED');
});
