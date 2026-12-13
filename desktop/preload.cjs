const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('kdStudio',Object.freeze({
 audio:bytes=>ipcRenderer.invoke('studio:audio',bytes),
 clearAudio:()=>ipcRenderer.invoke('studio:audio-clear'),
 recover:()=>ipcRenderer.invoke('studio:recover'),
 clip:options=>ipcRenderer.invoke('studio:clip',options),
 start:(options)=>ipcRenderer.invoke('studio:start',options),
 finish:()=>ipcRenderer.invoke('studio:finish'),
 readiness:()=>ipcRenderer.invoke('studio:readiness'),
 showLast:()=>ipcRenderer.invoke('studio:show-last'),
 status:()=>ipcRenderer.invoke('studio:status')
}));
