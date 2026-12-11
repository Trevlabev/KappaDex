const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('kdStudio',Object.freeze({
 audio:bytes=>ipcRenderer.invoke('studio:audio',bytes),
 clearAudio:()=>ipcRenderer.invoke('studio:audio-clear'),
 start:(options)=>ipcRenderer.invoke('studio:start',options),
 finish:()=>ipcRenderer.invoke('studio:finish'),
 status:()=>ipcRenderer.invoke('studio:status')
}));
