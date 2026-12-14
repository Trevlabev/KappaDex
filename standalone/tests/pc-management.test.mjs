import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../public/model.mjs';
function fixture(){let s=m.defaults();for(const name of ['Same','Same','Third']){s=m.stageCapture(s,{name},'caught');s=m.placePendingCapture(s,s.pendingCaptures[0].pokemon.instanceId,'pc',{box:0})}return s;}
test('favorite and archive protection belong to stable individuals, not species or slots',()=>{
 const s=fixture(),[a,b]=s.pc.map(p=>p.instanceId);const next=m.setPokemonManagement(s,a,{favorite:true,protected:true});
 assert.deepEqual(m.pokemonManagement(next,a),{favorite:true,protected:true});assert.deepEqual(m.pokemonManagement(next,b),{favorite:false,protected:false});assert.equal(s.pokemonManagement,undefined);
 assert.deepEqual(m.selectPCPokemon(next,{filter:'favorite'}).map(p=>p.instanceId),[a]);assert.deepEqual(m.selectPCPokemon(next,{filter:'protected'}).map(p=>p.instanceId),[a]);
 const party=m.transferPokemon(next,{slot:0,pcId:a}),reloaded=m.cleanState(JSON.parse(JSON.stringify(party)));assert.equal(reloaded.party[0].instanceId,a);assert.equal(m.pokemonManagement(reloaded,a).protected,true);assert.throws(()=>m.archivePokemonRecord(reloaded,a,'retired'),/protected/i);
 const unprotected=m.setPokemonManagement(reloaded,a,{protected:false});assert.equal(m.archivePokemonRecord(unprotected,a,'retired').archivedPokemon[0].pokemon.instanceId,a);
 assert.deepEqual(m.onAir(next),m.onAir(s));assert.deepEqual(m.exportAdventureRecap(next).pokemonManagement,next.pokemonManagement);
});
test('batch box move creates one immutable event per actual move, no extra captures or output',()=>{
 let s=fixture();s=m.startAdventureSession(s,'Fixture');const [a,b,c]=s.pc.map(p=>p.instanceId);s=m.movePCPokemon(s,a,1);const before=JSON.stringify(s),n=s.adventureEvents.length;
 const next=m.movePCPokemonBatch(s,[a,b],1);assert.equal(JSON.stringify(s),before);assert.equal(next.pcBoxes.placements[a],1);assert.equal(next.pcBoxes.placements[b],1);assert.equal(next.pcBoxes.placements[c],0);assert.deepEqual(next.pc,s.pc);assert.equal(next.adventureEvents.length,n+1);assert.equal(next.adventureEvents.at(-1).pokemonId,b);assert.equal(next.adventureEvents.at(-1).sessionId,m.activeAdventureSession(s).id);assert.deepEqual(m.onAir(next),m.onAir(s));assert.deepEqual(m.movePCPokemonBatch(next,[a,b],1),next);
});
test('batch rejects duplicate, missing, malformed and overflowing destination without partial changes',()=>{
 let s=fixture();for(let i=0;i<29;i++){s=m.stageCapture(s,{name:'Filler '+i},'caught');s=m.placePendingCapture(s,s.pendingCaptures[0].pokemon.instanceId,'pc',{box:1})}const [a,b]=s.pc.map(p=>p.instanceId),before=JSON.stringify(s);
 for(const [ids,box,pattern] of [[[a,b],1,/capacity|full/i],[[a,a],2,/duplicate/i],[[a,'missing'],2,/no longer|missing/i],[[a],50,/valid/i],[[],2,/select/i]]){assert.throws(()=>m.movePCPokemonBatch(s,ids,box),pattern);assert.equal(JSON.stringify(s),before)}
 const one=m.movePCPokemonBatch(s,[a],1);assert.equal(m.pcBoxCounts(one)[1],30);
});
test('management rejects malformed and unknown records; empty flags removed, no prototype keys',()=>{
 const s=fixture(),id=s.pc[0].instanceId;assert.throws(()=>m.setPokemonManagement(s,'missing',{favorite:true}),/active/i);assert.throws(()=>m.setPokemonManagement(s,id,{protected:'yes'}),/boolean|invalid/i);assert.throws(()=>m.cleanState({...s,pokemonManagement:[{id,favorite:true}]}),/management/i);assert.throws(()=>m.cleanState({...s,pokemonManagement:JSON.parse('{"__proto__":{"favorite":true}}')}),/management/i);
 const next=m.setPokemonManagement(s,id,{favorite:true});assert.equal(m.setPokemonManagement(next,id,{favorite:false}).pokemonManagement,undefined);
});
