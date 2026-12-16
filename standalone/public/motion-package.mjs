// Private motion-package reader. Never extracts files or executes archive contents.
// Supports ordinary stored/deflated ZIP entries, not encrypted or ZIP64 archives.
export const CLIP_LIMIT=16*1024*1024,PACKAGE_LIMIT=64*1024*1024;
const fail=m=>{throw Error(m)};
const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
export function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0}
export async function sha256(blob){const hash=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')}
export async function inspectMotionPackage(file){
 if(!file||file.size<22||file.size>PACKAGE_LIMIT)fail('Choose a ZIP archive up to 64 MiB.');
 const tailAt=Math.max(0,file.size-65557),tail=new DataView(await file.slice(tailAt).arrayBuffer());let end=-1;
 for(let i=tail.byteLength-22;i>=0;i--)if(tail.getUint32(i,true)===0x06054b50&&i+22+tail.getUint16(i+20,true)===tail.byteLength){end=i;break}
 if(end<0)fail('ZIP end record not found.');
 const u16=o=>tail.getUint16(end+o,true),u32=o=>tail.getUint32(end+o,true),count=u16(10),length=u32(12),offset=u32(16);
 if(u16(4)||u16(6)||u16(8)!==count||count===65535||count>4096||length>4*1024*1024||offset+length!==tailAt+end)fail('Unsupported, split, oversized or ZIP64 package.');
 const raw=await file.slice(offset,offset+length).arrayBuffer(),view=new DataView(raw),decoder=new TextDecoder('utf-8',{fatal:true}),entries=[],names=new Set();let pos=0;
 for(let i=0;i<count;i++){
  if(pos+46>length||view.getUint32(pos,true)!==0x02014b50)fail('Invalid ZIP directory.');
  const flags=view.getUint16(pos+8,true),method=view.getUint16(pos+10,true),crc=view.getUint32(pos+16,true),compressed=view.getUint32(pos+20,true),size=view.getUint32(pos+24,true),n=view.getUint16(pos+28,true),extra=view.getUint16(pos+30,true),comment=view.getUint16(pos+32,true),disk=view.getUint16(pos+34,true),local=view.getUint32(pos+42,true);
  const next=pos+46+n+extra+comment;if(next>length||disk)fail('Invalid ZIP directory entry.');
  let name;try{name=decoder.decode(new Uint8Array(raw,pos+46,n))}catch{fail('ZIP filenames must be valid UTF-8.')}
  if(/\.webm$/i.test(name)){
   if(!name||name.length>240||name.includes('\\')||name.startsWith('/')||name.includes(':')||name.split('/').some(s=>!s||s==='.'||s==='..')||/[\x00-\x1f\x7f]/.test(name))fail('Unsafe WebM archive path.');
   if(names.has(name))fail('Duplicate WebM archive entry.');names.add(name);
   if(flags&0x2041||![0,8].includes(method)||size<32||size>CLIP_LIMIT||compressed>PACKAGE_LIMIT||local+30>offset)fail('Unsupported or oversized WebM archive entry.');
   if(method===0&&compressed!==size)fail('Stored ZIP size mismatch.');
   entries.push(Object.freeze({name,flags,method,crc,compressed,size,local,directory:offset}));
  }
  pos=next;
 }
 if(pos!==length||!entries.length||entries.length>64)fail('Package must contain 1–64 supported WebM clips.');
 return Object.freeze(entries);
}
export async function extractMotionClip(file,entry){
 const header=new DataView(await file.slice(entry.local,entry.local+30).arrayBuffer());
 if(header.byteLength!==30||header.getUint32(0,true)!==0x04034b50||header.getUint16(6,true)!==entry.flags||header.getUint16(8,true)!==entry.method)fail('ZIP local header mismatch.');
 const n=header.getUint16(26,true),extra=header.getUint16(28,true),start=entry.local+30+n+extra;
 if(start+entry.compressed>entry.directory)fail('ZIP entry extends beyond media data.');
 const name=new TextDecoder('utf-8',{fatal:true}).decode(await file.slice(entry.local+30,entry.local+30+n).arrayBuffer());if(name!==entry.name)fail('ZIP entry name mismatch.');
 const compressed=file.slice(start,start+entry.compressed);let bytes;
 if(entry.method===0)bytes=new Uint8Array(await compressed.arrayBuffer());
 else{
  const reader=compressed.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),out=new Uint8Array(entry.size);let total=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;if(total+value.byteLength>entry.size)fail('ZIP decompression exceeded declared size.');out.set(value,total);total+=value.byteLength}if(total!==entry.size)fail('ZIP decompressed size mismatch.');bytes=out}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
 }
 if(bytes.length!==entry.size||crc32(bytes)!==entry.crc)fail('WebM ZIP integrity check failed.');
 if(bytes[0]!==26||bytes[1]!==69||bytes[2]!==223||bytes[3]!==163)fail('Archive entry is not an EBML/WebM clip.');
 return new Blob([bytes],{type:'video/webm'});
}

// A named private pack can be installed only when every WebM maps exactly to one
// known event. Arbitrary names and alternate variants remain single-clip imports.
export function namedMotionEntries(entries,kinds){
 const allowed=new Set(kinds),seen=new Set(),mapped=[];
 for(const entry of entries){const match=/^([a-z][a-z-]*)\.webm$/.exec(entry.name);if(!match||!allowed.has(match[1])||seen.has(match[1]))return [];seen.add(match[1]);mapped.push({kind:match[1],entry});}
 return mapped;
}
// Validate every archive entry before storing anything. Existing clips are not
// replaced. The production caller uses conditional native writes / IndexedDB add.
// Writes are per-event (native storage is not a multi-file transaction).
export async function installNamedMotionPack(file,entries,kinds,{status,save,read,onReceipt=()=>{}}){
 const mapping=namedMotionEntries(entries,kinds);if(!mapping.length)throw Error('Use a ZIP containing only uniquely named event WebMs.');
 // Cap aggregate decoded bytes, not just compressed archive/per-clip size.
 // Otherwise many valid compressed entries could retain nearly 1 GiB before writes.
 let decoded=0;for(const {entry} of mapping){if(!Number.isSafeInteger(entry.size)||entry.size<32||entry.size>CLIP_LIMIT||(decoded+=entry.size)>PACKAGE_LIMIT)throw Error('Named motion pack exceeds 64 MiB decoded media budget.');}
 const archive=await sha256(file),prepared=[];
 for(const {kind,entry} of mapping){const clip=await extractMotionClip(file,entry);prepared.push({kind,name:entry.name,clip,sha:await sha256(clip)});}
 const result={installed:[],skipped:[],failed:[]};
 for(const {kind,name,clip,sha} of prepared){try{
  if(await status(kind)){result.skipped.push(kind);continue}
  const info=await save(kind,clip),stored=await read(kind);if(!stored||await sha256(stored)!==sha)throw Error('Stored clip checksum could not be verified.');
  onReceipt(kind,{name,sha,archive,...info});result.installed.push(kind);
 }catch(e){result.failed.push({kind,error:e instanceof Error?e.message:String(e)})}}
 return result;
}
