const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('kdStudio',Object.freeze({
 audio:(bytes,offset,sessionId)=>ipcRenderer.invoke('studio:audio',bytes,offset,sessionId),
 clearAudio:sessionId=>ipcRenderer.invoke('studio:audio-clear',sessionId),
 recover:()=>ipcRenderer.invoke('studio:recover'),
 clip:range=>ipcRenderer.invoke('studio:clip',range),
 start:(options)=>ipcRenderer.invoke('studio:start',options),
 finish:sessionId=>ipcRenderer.invoke('studio:finish',sessionId),
 readiness:()=>ipcRenderer.invoke('studio:readiness'),
 showLast:()=>ipcRenderer.invoke('studio:show-last'),
 status:sessionId=>ipcRenderer.invoke('studio:status',sessionId)
}));

contextBridge.exposeInMainWorld('kdNativeLink',Object.freeze({
 select:()=>ipcRenderer.invoke('link:select'),
 resume:identity=>ipcRenderer.invoke('link:resume',identity),
 remember:identity=>ipcRenderer.invoke('link:remember',identity),
 forget:()=>ipcRenderer.invoke('link:forget'),
 preview:key=>ipcRenderer.invoke('link:preview',key),
 acknowledge:ticket=>ipcRenderer.invoke('link:acknowledge',ticket),
 stop:()=>ipcRenderer.invoke('link:stop')
}));

if(process.platform==='win32')contextBridge.exposeInMainWorld('kdNativeLive',Object.freeze({
 install:version=>ipcRenderer.invoke('link:live-install',version),
 resume:()=>ipcRenderer.invoke('link:live-resume'),
 forget:()=>ipcRenderer.invoke('link:live-forget'),
 onSetupPhase:listener=>{
  const notify=(_event,phase)=>{if(['repairing','updating','installing'].includes(phase))listener(phase)};
  ipcRenderer.on('link:live-setup-phase',notify);
  return ()=>ipcRenderer.removeListener('link:live-setup-phase',notify);
 },
 read:()=>ipcRenderer.invoke('link:live-read'),
 lineage:digest=>ipcRenderer.invoke('link:live-lineage',digest),
 sprite:key=>ipcRenderer.invoke('link:game-sprite',key)
}));

contextBridge.exposeInMainWorld('kdNativeConduit',Object.freeze(Object.fromEntries(['discovery','connect','resume','disconnect','read'].map(method=>[method,()=>ipcRenderer.invoke('link:conduit-'+method)]))));
