const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('kdStudio',Object.freeze({
 frame:()=>ipcRenderer.invoke('studio:frame'),
 start:(options)=>ipcRenderer.invoke('studio:start',options),
 chunk:(bytes)=>ipcRenderer.invoke('studio:chunk',bytes),
 finish:()=>ipcRenderer.invoke('studio:finish'),
 status:()=>ipcRenderer.invoke('studio:status')
}));
