// Durable, single-host pilot admission ledger. No media, raw invitation, session token or Twitch key.
// Append+fsync before granting admission; partial/corrupt records fail closed.
// This is not a distributed quota store or a monetary spending ceiling.
import {open,readFile,lstat,realpath} from 'node:fs/promises';
import {writeSync,fsyncSync} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {acquireDataLock} from './storage.mjs';
const NAME='relay-admissions.v1.jsonl',FORMAT='kd-hosted-admissions-v1',MAX_FILE=16384,MAX_RECORDS=16;
const digest=value=>createHash('sha256').update(value).digest('hex');
const validHash=value=>typeof value==='string'&&value.length===64&&!/[^a-f0-9]/.test(value);
function checkConfig({origin,budget,allocation}){
 const u=new URL(origin);if(u.origin!==origin||u.protocol!=='https:')throw Error('Ledger requires exact HTTPS origin.');
 if(!Number.isSafeInteger(budget)||!Number.isSafeInteger(allocation)||![64*1024*1024,512*1024*1024].includes(allocation)||budget<allocation||budget>(allocation===512*1024*1024?allocation:128*1024*1024)||budget%allocation!==0)throw Error('Invalid durable relay allocation.');
}
async function lockDirectory(directory){
 if(typeof directory!=='string'||!path.isAbsolute(directory))throw Error('Set KAPPADEX_RELAY_LEDGER_DIR to an absolute, dedicated existing directory.');
 const info=await lstat(directory);if(!info.isDirectory()||info.isSymbolicLink())throw Error('Ledger directory must be an existing real directory.');
 if(process.platform!=='win32'&&(info.mode&0o077)!==0)throw Error('Ledger directory must be private (0700).');
 const root=await realpath(directory),release=await acquireDataLock(root);return{root,release}
}
function encode(value){return JSON.stringify(value)+'\n'}
function exactFields(value,keys){return value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).sort().join(',')===keys.slice().sort().join(',')}
function parse(raw,config){
 if(!raw.length||raw.length>MAX_FILE||!raw.endsWith('\n'))throw Error('Ledger missing, truncated or oversized; admission disabled.');
 const lines=raw.slice(0,-1).split('\n');if(lines.length>MAX_RECORDS+1)throw Error('Ledger record limit exceeded.');
 const header=JSON.parse(lines[0]);if(!exactFields(header,['format','origin','budget','allocation'])||header.format!==FORMAT||header.origin!==config.origin||header.budget!==config.budget||header.allocation!==config.allocation)throw Error('Ledger configuration mismatch; admission disabled.');
 let previous=digest(lines[0]),reserved=0;const consumed=new Set();
 for(const line of lines.slice(1)){
  const record=JSON.parse(line);
  if(!exactFields(record,['inviteHash','reserved','previous'])||!validHash(record.inviteHash)||consumed.has(record.inviteHash)||record.previous!==previous||record.reserved!==reserved+config.allocation||record.reserved>config.budget)throw Error('Invalid admission ledger chain; admission disabled.');
  consumed.add(record.inviteHash);reserved=record.reserved;previous=digest(line)
 }
 return{consumed,reserved,previous}
}
export async function initializeRelayLedger({directory,...config}){
 checkConfig(config);const {root,release}=await lockDirectory(directory);let file;
 try{
  file=await open(path.join(root,NAME),'wx',0o600);
  await file.writeFile(encode({format:FORMAT,origin:config.origin,budget:config.budget,allocation:config.allocation}));await file.sync();await file.close();file=null;
  // Persist the new directory entry on POSIX; Windows does not support directory fsync here.
  if(process.platform!=='win32'){const dir=await open(root,'r');try{await dir.sync()}finally{await dir.close()}}
 }finally{try{await file?.close()}finally{release()}}
}
export async function openRelayLedger({directory,...config}){
 checkConfig(config);const {root,release}=await lockDirectory(directory);let file;
 try{
  const filename=path.join(root,NAME),info=await lstat(filename);
  if(!info.isFile()||info.isSymbolicLink()||info.size>MAX_FILE||process.platform!=='win32'&&(info.mode&0o077)!==0)throw Error('Invalid or non-private ledger file.');
  const state=parse(await readFile(filename,'utf8'),config);
  file=await open(filename,'a');let closed=false,poisoned=false;
  const available=()=>!closed&&!poisoned&&state.reserved+config.allocation<=config.budget;
  function hasConsumed(inviteHash){return state.consumed.has(inviteHash)}
  function reserve(inviteHash){
   if(!validHash(inviteHash)||hasConsumed(inviteHash))return false;
   if(!available())return false;
   const record={inviteHash,reserved:state.reserved+config.allocation,previous:state.previous},line=encode(record),bytes=Buffer.from(line);
   try{if(writeSync(file.fd,bytes)!==bytes.length)throw Error('Short ledger write');fsyncSync(file.fd)}
   catch{poisoned=true;throw Error('Ledger persistence failed; admissions disabled.')}
   state.consumed.add(inviteHash);state.reserved=record.reserved;state.previous=digest(line.slice(0,-1));return true
  }
  return{available,hasConsumed,reserve,snapshot:()=>({reserved:state.reserved,budget:config.budget,consumed:state.consumed.size,healthy:!poisoned&&!closed}),async close(){if(closed)return;closed=true;try{await file.close()}finally{release()}}}
 }catch(e){try{await file?.close()}finally{release()}throw e}
}
