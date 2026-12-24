// One native output authority owns reservation, identity and terminal receipt.
// Electron's caller identity is checked independently by main before this lease.
// A renderer epoch is useful for UI, but only a host-owned lease fences native IPC.
const {randomUUID}=require('node:crypto');
function createOutputSessionAuthority({idFactory=randomUUID,onComplete=()=>{}}={}){
 let slot=null,terminal=null;
 const matches=(owner,id)=>!!slot&&slot.lease.owner===owner&&slot.lease.id===id;
 const safeStatus=worker=>{try{return worker.status()||{}}catch{return {}}};
 const snapshot=()=>slot?Object.freeze({...slot.lease,phase:slot.phase}):null;
 function reserve(owner,mode){
  if(slot)throw Error('An output session already exists.');
  if(!Number.isSafeInteger(owner)||owner<1||!['record','twitch'].includes(mode))throw Error('Invalid output owner or mode');
  const id=idFactory();if(typeof id!=='string'||!id||terminal?.lease.id===id)throw Error('Invalid output session identity');
  const lease=Object.freeze({owner,id,mode});slot={lease,phase:'starting',worker:null,stopPromise:null};return lease;
 }
 function mayStart(lease){return matches(lease?.owner,lease?.id)&&slot.phase==='starting'}
 function releaseReservation(lease){
  if(matches(lease?.owner,lease?.id)&&['starting','cancelled'].includes(slot.phase)){slot=null;return true}
  return false;
 }
 async function attach(lease,worker){
  if(!worker||typeof worker.stop!=='function'||typeof worker.status!=='function')throw Error('Invalid native output worker');
  if(!mayStart(lease)){
   // A modal or worker startup can complete after the Program window has died.
   // Stop the orphan before releasing the reservation or allowing another start.
   try{await worker.stop()}finally{releaseReservation(lease)}
   return false;
  }
  slot.worker=worker;slot.phase='running';return true;
 }
 function workerFor(owner,id){return matches(owner,id)&&slot.phase==='running'?slot.worker:null}
 function status(owner,id){
  if(matches(owner,id)&&slot.worker)return {...safeStatus(slot.worker),sessionPhase:slot.phase};
  if(terminal?.lease.owner===owner&&terminal.lease.id===id)return {...terminal.status};
  return null;
 }
 function finish(owner,id){
  if(!matches(owner,id)){
   if(terminal?.lease.owner===owner&&terminal.lease.id===id){
    return terminal.error?Promise.reject(new Error(terminal.error)):Promise.resolve(terminal.result);
   }
   return Promise.resolve(null);
  }
  const current=slot;
  if(!current.worker){current.phase='cancelled';return Promise.resolve(null)}
  if(current.stopPromise)return current.stopPromise;
  current.phase='stopping';
  current.stopPromise=Promise.resolve().then(()=>current.worker.stop()).then(result=>{
   terminal={lease:current.lease,result,error:null,status:{...safeStatus(current.worker),sessionPhase:'stopped'}};
   // A consumer notification must not turn a successful native stop into failure.
   try{onComplete(result,current.lease)}catch{}
   return result;
  },error=>{
   const message=String(error?.message||'Native output failed');
   let info={};try{info=current.worker.status()}catch{}
   terminal={lease:current.lease,result:null,error:message,status:{...info,failed:true,error:message,sessionPhase:'failed'}};
   throw error;
  }).finally(()=>{if(slot===current)slot=null});
  return current.stopPromise;
 }
 function cancelOwner(owner){
  const lease=slot?.lease;
  if(!lease||lease.owner!==owner)return Promise.resolve(null);
  return finish(lease.owner,lease.id);
 }
 function reportWorkerFailure(lease){
  if(!matches(lease?.owner,lease?.id)||slot.phase!=='running')return Promise.resolve(null);
  // Finalize through the same authority even if the renderer is unresponsive.
  return finish(lease.owner,lease.id);
 }
 return Object.freeze({reserve,mayStart,releaseReservation,attach,workerFor,status,finish,cancelOwner,reportWorkerFailure,snapshot,busy:()=>!!slot});
}
module.exports={createOutputSessionAuthority};
