import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,onAir} from '../public/model.mjs';
import {decodeConduit,planConduit,acceptedConduitParty,conduitPartyForProgram} from '../public/conduit.mjs';
import {createProgramLiveState,PARTY_TTL} from '../public/program-live-state.mjs';
import {sanitizeDebugState,updateDebugState,debugReport} from '../public/diagnostics.mjs';
const now=Date.now();
const catalog={game:'awentities',catalogVersion:'0.116.0-alpha',fallback:'assets/awentities/fallback.webp',entities:{'AWE-001':{id:'AWE-001',name:'Whisplet',front:'assets/awentities/entities/AWE-001-front.webp',affinities:['Memetic']},'AWE-002':{id:'AWE-002',name:'Whisper',front:null,affinities:['Memetic']}},affinities:{Memetic:{name:'Memetic',icon:'assets/awentities/affinities/memetic.webp'}}};
const specimen=(n,entityId='AWE-001',placement='party',slot=0,level=5,hp=100)=>({instanceId:'ICS-'+String(n).padStart(8,'0'),entityId,placement,slot:placement==='party'?slot:null,level,hp});
const frame=(sequence,roster,events=[],more={})=>decodeConduit(JSON.stringify({protocol:'conduit/1',game:'awentities',saveId:'save-one',sessionId:'session-one',sequence,observedAt:now,gameVersion:'0.165.0-alpha',catalogVersion:catalog.catalogVersion,location:'Directorate',roster,events,...more}),now);
const plan=(s,f,continuous=true)=>planConduit(s,f,catalog,{continuous,now});
const start=()=>{const f=frame(0,[specimen(1)]);const state=plan(defaults(),f,false).next;return {state,frame:f,accepted:acceptedConduitParty(state,f)}};
test('first private pairing never broadcasts until matching Adventure was explicitly published',()=>{
 const {state,accepted}=start();
 assert.equal(conduitPartyForProgram(state,defaults(),accepted,now),null);
 assert.equal(conduitPartyForProgram(state,state,accepted,now)[0].name,'Whisplet');
 assert.equal(conduitPartyForProgram(state,state,accepted,now+6000),null);
});
test('plain HP/level updates and silent gap reconciliation reach transient Program without eligible effects or draft publication',()=>{
 const {state:published}=start();let draft=structuredClone(published),t=now;
 const program=createProgramLiveState(()=>t),pub={instance:'instance-one',revision:4,state:published};
 for(const [seq,roster] of [[1,[specimen(1,'AWE-001','party',0,6,42)]],[5,[specimen(1,'AWE-001','party',1,6,41),specimen(2,'AWE-002','party',0,5,82)]]]){
  const f=frame(seq,roster),result=plan(draft,f);assert.deepEqual(result.effects,[]);draft=result.next;
  draft.title='PRIVATE UNPUBLISHED TITLE';draft.note='PRIVATE';
  draft.party.find(p=>p.instanceId==='awe-ICS-00000001').nickname='PRIVATE NICKNAME';
  const accepted=acceptedConduitParty(draft,f);
  const party=conduitPartyForProgram(draft,published,accepted,now);assert.ok(party);
  assert.equal(party.find(p=>p.instanceId==='awe-ICS-00000001').nickname,'');
  assert.equal(program.write(pub,{instance:pub.instance,revision:pub.revision,party,mode:'live'},'party').accepted,true);
  const display=program.project(pub);
  assert.equal(display.state.title,published.title);assert.equal(display.revision,pub.revision);
  assert.equal(display.state.conduitLink,undefined);assert.equal(display.state.pc,undefined);assert.equal(display.state.party[seq===1?0:1].hp,seq===1?42:41);
  if(seq===5){assert.equal(display.state.party[0].name,'Whisper');assert.equal(display.state.party[0].awe.fallback,true)}
 }
 assert.equal(pub.state.party.filter(p=>p.instanceId).length,1);
 t=now+PARTY_TTL+1;
 assert.equal(program.project(pub).state.party.filter(p=>p.instanceId).length,1);
});
test('evolution, containment, exchange and gaps repaint exact canonical identities without leaking draft art',()=>{
 const {state:published}=start();
 published.party[0].nickname='Approved name';
 const f=frame(1,[specimen(1,'AWE-002','party',3,9,22),specimen(2,'AWE-001','containment',0)],[]);
 const draft=plan(published,f).next;draft.party[3].nickname='Private evolution nickname';
 const accepted=acceptedConduitParty(draft,f),party=conduitPartyForProgram(draft,published,accepted,now);
 assert.equal(party[3].instanceId,'awe-ICS-00000001');assert.equal(party[3].name,'Whisper');
 assert.equal(party[3].nickname,'');assert.equal(party[3].status,'Healthy');
 assert.equal(party.filter(p=>p.instanceId).length,1);assert.equal(onAir(published).conduitLink,undefined);
 const switched=structuredClone(draft);switched.conduitLink.saveId='new-save';assert.equal(conduitPartyForProgram(switched,published,accepted,now),null);
 const edited=structuredClone(draft);edited.party[3].hp=99;assert.equal(conduitPartyForProgram(edited,published,accepted,now),null);
 assert.equal(acceptedConduitParty(draft,frame(0,[specimen(1)])),null);
});
test('privacy-safe CONDUIT telemetry is distinct from legacy link, includes only counts and fixed statuses',()=>{
 updateDebugState('link',{watching:false,paired:false,native:true,result:'unknown'});
 updateDebugState('conduit',{native:true,active:true,detected:true,paired:true,party:3,acceptedFrames:4,programEligible:true,programAccepted:true,result:'synchronized',saveId:'private-id',location:'private-location',url:'private-path'});
 const r=debugReport();
 assert.equal(r.current.link.paired,false);assert.equal(r.current.conduit.paired,true);assert.equal(r.current.conduit.programAccepted,true);
 assert.equal(r.current.conduit.saveId,undefined);assert.equal(r.current.conduit.location,undefined);assert.equal(r.current.conduit.url,undefined);
 assert.deepEqual(sanitizeDebugState('conduit',{result:'raw exception body',programAccepted:'yes',path:'C:/Private'}),{});
});
