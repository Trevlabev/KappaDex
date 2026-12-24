// Own the FFmpeg process, audio timeline and mux pacing off Electron's main
// thread. Only actual compositor acquisition stays in Electron. The worker
// can ask for one frame at a time; it cannot acquire media independently.
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');

if(!isMainThread){
 const {createNativeOutput}=require('./native-output.cjs');
 let encoder=null,statusTimer=null,frameRequest=null,frameSeq=0;
 const snapshot=()=>{if(encoder)parentPort.postMessage({kind:'status',status:encoder.status()})};
 function capture(width,height){
  if(frameRequest)return Promise.reject(Error('Program capture already pending'));
  return new Promise((resolve,reject)=>{
   const id=++frameSeq;
   // Clear this pending request if Electron no longer answers; the encoder
   // has its independent first-frame/capture-stall and write deadlines too.
   const timer=setTimeout(()=>{if(frameRequest?.id!==id)return;frameRequest=null;reject(Error('Program capture timed out'))},5000);
   frameRequest={id,resolve,reject,timer};parentPort.postMessage({kind:'capture',id,width,height});
  });
 }
 parentPort.on('message',async m=>{
  if(m.kind==='frame'){
   const p=frameRequest;if(!p||p.id!==m.id)return;
   frameRequest=null;clearTimeout(p.timer);
   if(!m.bytes){p.reject(Error('Program capture failed'));return}
   p.resolve(Buffer.from(m.bytes));return;
  }
  if(!encoder)return;
  try{
   if(m.kind==='audio')parentPort.postMessage({kind:'ack',id:m.id,ok:encoder.addAudio(m.bytes,m.offset)});
   else if(m.kind==='clear')parentPort.postMessage({kind:'ack',id:m.id,ok:encoder.clearAudio()});
   else if(m.kind==='stop'){
    const result=await encoder.stop();clearInterval(statusTimer);snapshot();parentPort.postMessage({kind:'done',result});
    if(frameRequest){clearTimeout(frameRequest.timer);frameRequest.reject(Error('Output stopped'));frameRequest=null}
    parentPort.close();
   }
  }catch(e){
   if(m.kind==='stop'){clearInterval(statusTimer);snapshot();parentPort.postMessage({kind:'failed',error:workerData.mode==='record'?e.message:(encoder.status().error||'Native stream output failed (encoder-exit).')});parentPort.close()}
   else parentPort.postMessage({kind:'ack',id:m.id,ok:false});
  }
 });
 void (async()=>{
  try{encoder=await createNativeOutput({...workerData,capture});snapshot();statusTimer=setInterval(snapshot,125);statusTimer.unref();parentPort.postMessage({kind:'ready',preset:encoder.preset,clockEpochMs:encoder.clockEpochMs})}
  catch(e){parentPort.postMessage({kind:'failed',error:workerData.mode==='record'?e.message:'Native stream encoder could not start (encoder-start).'});parentPort.close()}
 })();
}else{
 const {nativeStopTimeoutMs}=require('./native-output.cjs');
 function createProgramEncoderWorker({capture,onFailure=()=>{},...options}){
  const worker=new Worker(__filename,{workerData:options}),requests=new Map();
  let id=0,failed=null,closing=false,finished=false,latest={},preset=null,clockEpochMs=null,stopPromise=null,started=false,readyResolve,readyReject,stopResolve,stopReject;
  let failureNotified=false;const notifyFailure=()=>{if(!started||failureNotified)return;failureNotified=true;try{onFailure()}catch{}};
  const ready=new Promise((res,rej)=>{readyResolve=res;readyReject=rej});
  const startup=setTimeout(()=>{fail(Error('Native encoder worker startup timed out'));void worker.terminate()},10000);
  function fail(error){
   if(failed||finished)return;failed=error;clearTimeout(startup);
   if(!started)readyReject(error);else notifyFailure();
   stopReject?.(error);
   for(const res of requests.values()){clearTimeout(res.timer);res.resolve(false)}requests.clear();
  }
  function send(kind,args={},transfer=[]){
   if(closing||failed||finished||requests.size>=32)return Promise.resolve(false);
   return new Promise(resolve=>{
    const key=++id,timer=setTimeout(()=>{requests.delete(key);resolve(false)},2000);
    requests.set(key,{resolve,timer});
    try{worker.postMessage({kind,id:key,...args},transfer)}catch{requests.delete(key);clearTimeout(timer);resolve(false)}
   });
  }
  worker.on('message',m=>{
   if(m.kind==='status'){latest=m.status;if(latest.failed)notifyFailure();return}
   if(m.kind==='ready'){clearTimeout(startup);preset=m.preset;clockEpochMs=m.clockEpochMs;started=true;readyResolve(proxy);if(latest.failed)notifyFailure();return}
   if(m.kind==='failed'){fail(Error(m.error));return}
   if(m.kind==='ack'){
    const p=requests.get(m.id);if(p){requests.delete(m.id);clearTimeout(p.timer);p.resolve(m.ok===true)}return;
   }
   if(m.kind==='done'){finished=true;stopResolve?.(m.result);return}
   if(m.kind==='capture'){
    void (async()=>{
     let bytes;
     try{
      if(!closing&&!failed){
       const jpeg=await capture(m.width,m.height);
       if(Buffer.isBuffer(jpeg)&&jpeg.length<=4*1024*1024)bytes=Uint8Array.from(jpeg).buffer;
      }
     }catch{}
     if(finished||failed)return;
     try{worker.postMessage({kind:'frame',id:m.id,bytes},bytes?[bytes]:[])}catch{}
    })();
   }
  });
  worker.on('error',()=>fail(Error('Native encoder worker crashed')));
  worker.on('exit',code=>{if(!finished)fail(Error('Native encoder worker exited ('+code+')'))});
  const proxy={
   owner:options.owner,get preset(){return preset},get clockEpochMs(){return clockEpochMs},get closing(){return closing},
   status:()=>({...latest,...(failed?{failed:true,error:failed.message}:{})}),
   addAudio(bytes,offset){
    if(bytes instanceof ArrayBuffer)return send('audio',{bytes,offset},[bytes]);
    if(Buffer.isBuffer(bytes)){const copy=Uint8Array.from(bytes).buffer;return send('audio',{bytes:copy,offset},[copy])}
    return Promise.resolve(false);
   },
   clearAudio:()=>send('clear'),
   stop(){
    if(stopPromise)return stopPromise;
    if(failed){void worker.terminate();return Promise.reject(failed)}
    closing=true;
    stopPromise=new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>{fail(Error('Native encoder worker stop timed out; partial recording may be recoverable'));void worker.terminate()},nativeStopTimeoutMs(options.mode,options.format));
     stopResolve=r=>{clearTimeout(timer);resolve(r)};
     stopReject=e=>{clearTimeout(timer);reject(e)};
     try{worker.postMessage({kind:'stop'})}catch{fail(Error('Could not stop native encoder worker'))}
    });
    return stopPromise;
   }
  };
  return ready;
 }
 module.exports={createProgramEncoderWorker};
}
