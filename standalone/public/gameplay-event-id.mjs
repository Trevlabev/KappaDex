export async function stableGameplayEventId(producerId){
 const raw=String(producerId||'');if(!raw)throw Error('Producer event ID required');
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('kappadex-live-event:'+raw)));
 const h=Array.from(bytes.slice(0,16),x=>x.toString(16).padStart(2,'0')).join('');
 return h.slice(0,8)+'-'+h.slice(8,12)+'-4'+h.slice(13,16)+'-8'+h.slice(17,20)+'-'+h.slice(20);
}
