// Bounded inert parser in a disposable worker; no filesystem/network operations.
const {parentPort,workerData}=require('node:worker_threads');
const {webcrypto}=require('node:crypto');
(async()=>{const bytes=new Uint8Array(workerData.bytes),key=new Uint8Array(workerData.key);try{
 if(!globalThis.crypto)globalThis.crypto=webcrypto;
 const {observeRejuvSave}=await import('../standalone/public/rejuv-link.mjs');
 const observation=await observeRejuvSave(bytes,key,{lineage:workerData.lineage});
 if(!['14.0.20','14.0.24','14.0.27'].includes(observation?.version)||!Array.isArray(observation.party)||observation.party.length>6||!Array.isArray(observation.storage)||observation.storage.length>1500||Buffer.byteLength(JSON.stringify(observation))>8*1024*1024)throw Error('Observation exceeds supported bounds');
 bytes.fill(0);key.fill(0);
 parentPort.postMessage({ok:true,observation});
 }catch{parentPort.postMessage({ok:false})}finally{bytes.fill(0);key.fill(0)}})();
