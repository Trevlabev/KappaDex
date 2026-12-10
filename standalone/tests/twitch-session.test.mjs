import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTwitchSession} from '../twitch-session.mjs';
const clientId='syntheticclient123',device={device_code:'private-device-token',user_code:'ABCD1234',verification_uri:'https://www.twitch.tv/activate?device-code=ABCD1234',expires_in:1800,interval:5};
function fixture(){
 let clock=100000,requests=[],responses=[];
 const session=createTwitchSession({clientId,now:()=>clock,request:async(url,opt)=>{requests.push({url,opt});const r=responses.shift();if(!r)throw Error('Unexpected request');return {ok:r[0]>=200&&r[0]<300,status:r[0],json:async()=>r[1]}}});
 return {session,requests,responses,advance:n=>clock+=n};
}
test('unconfigured integration never calls Twitch',async()=>{
 let calls=0;const s=createTwitchSession({request:async()=>{calls++}});
 assert.equal((await s.start()).state,'unconfigured');await s.check();await s.validate();assert.equal(calls,0);
});
test('device authorization limits polling and never returns access or device tokens',async()=>{
 const f=fixture(),s=f.session;
 f.responses.push([200,device]);const pending=await s.start();assert.equal(pending.state,'pending');assert.equal(pending.userCode,'ABCD1234');assert.ok(!JSON.stringify(pending).includes('private-device-token'));
 await s.check();assert.equal(f.requests.length,1);
 f.advance(5000);f.responses.push([400,{message:'authorization_pending'}]);assert.equal((await s.check()).state,'pending');
 f.advance(5000);f.responses.push([200,{access_token:'private-access-token',refresh_token:'private-refresh-token'}],[200,{client_id:clientId,user_id:'123',login:'test_creator',scopes:['user:read:chat'],expires_in:14400}]);
 const connected=await s.check();assert.equal(connected.state,'connected');assert.equal(connected.login,'test_creator');assert.ok(!JSON.stringify(connected).includes('private-'));
 assert.equal(f.requests[2].opt.body.get('grant_type'),'urn:ietf:params:oauth:grant-type:device_code');
 assert.equal(f.requests[3].opt.headers.Authorization,'OAuth private-access-token');
 f.advance(45*60*1000);f.responses.push([401,{}]);assert.equal((await s.validate()).state,'disconnected');
});
test('rejects hostile verification URL and expires pending device',async()=>{
 const f=fixture();f.responses.push([200,{...device,verification_uri:'https://evil.example/activate'}]);assert.equal((await f.session.start()).state,'disconnected');
 f.advance(10000);f.responses.push([200,{...device,expires_in:10}]);await f.session.start();f.advance(10000);assert.equal(f.session.status().state,'disconnected');
});
test('cancel clears device and session',async()=>{
 const f=fixture();f.responses.push([200,device]);await f.session.start();assert.equal(f.session.disconnect().state,'disconnected');assert.equal(f.session.status().userCode,undefined);
});
test('token for wrong client is never accepted',async()=>{
 const f=fixture();f.responses.push([200,device]);await f.session.start();f.advance(5000);f.responses.push([200,{access_token:'private'}],[200,{client_id:'otherclient',user_id:'123',login:'test_creator',scopes:['user:read:chat'],expires_in:14400}]);assert.equal((await f.session.check()).state,'disconnected');
});
