const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('kdStudio',Object.freeze({
 start:(options)=>ipcRenderer.invoke('studio:start',options),
 chunk:(bytes)=>ipcRenderer.invoke('studio:chunk',bytes),
 finish:()=>ipcRenderer.invoke('studio:finish'),
 status:()=>ipcRenderer.invoke('studio:status')
}));
