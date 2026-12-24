// KD-09B1: private, transport-independent EventSub chat intake. No I/O.
// Only pass frames from an authorized EventSub socket; this is not authentication.
const TYPE = 'channel.chat.message';
const uid = v => typeof v === 'string' && /^\d{1,30}$/.test(v);
const id = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(v);
const login = v => typeof v === 'string' && /^[A-Za-z0-9_]{1,25}$/.test(v);
const bounded = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max && !/[\u0000-\u001f\u007f-\u009f]/u.test(v);
// EventSub envelope IDs are opaque provider keys, not UUIDs or URL paths.
// RFC3339 timestamps can include numeric offsets and nanosecond precision.
export const validEventFrameId=v=>typeof v==='string'&&v.length>0&&v.length<=512&&/^[\x21-\x7e]+$/.test(v);
export function parseEventSubTimestamp(v){
 if(typeof v!=='string'||!/^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])[Tt](?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,9})?(?:[Zz]|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(v))return NaN;
 const y=Number(v.slice(0,4)),m=Number(v.slice(5,7)),d=Number(v.slice(8,10)),leap=y%4===0&&(y%100!==0||y%400===0);
 if(d>[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][m-1])return NaN;
 return Date.parse(v);
}
const iso=v=>Number.isFinite(parseEventSubTimestamp(v));
export const CHAT_BADGES=Object.freeze(['broadcaster','moderator','vip','subscriber','founder','staff','admin','global_mod','partner','turbo']);
const validEmoteId=v=>typeof v==='string'&&/^[A-Za-z0-9_]{1,80}$/.test(v);
// Retain only bounded spans into exact existing text, plus Twitch emote IDs.
// No HTML, image URL, broadcaster ID, mention, or raw fragment survives.
export function cleanChatEmotes(text,spans){if(typeof text!=='string'||!Array.isArray(spans)||spans.length>16)return [];const out=[];let last=0;for(const s of spans){if(!s||!Number.isInteger(s.start)||!Number.isInteger(s.end)||s.start<last||s.end<=s.start||s.end>text.length||s.end-s.start>100||!validEmoteId(s.id))return [];out.push({start:s.start,end:s.end,id:s.id});last=s.end;}return out;}
export function extractChatEmotes(text,fragments){if(typeof text!=='string'||!Array.isArray(fragments)||fragments.length>100)return [];let joined='',spans=[];for(const f of fragments){if(typeof f?.text!=='string'||joined.length+f.text.length>2000)return [];const start=joined.length;joined+=f.text;if(f.type==='emote'&&validEmoteId(f.emote?.id))spans.push({start,end:joined.length,id:f.emote.id});}return joined===text?cleanChatEmotes(text,spans):[];}
export function chatPresentationMetadata(m,text){const out={},color=m?.color;if(typeof color==='string'&&/^#[a-f0-9]{6}$/i.test(color))out.color=color;const badges=Array.isArray(m?.badges)?[...new Set(m.badges.slice(0,8).filter(b=>CHAT_BADGES.includes(b)))]:[];if(badges.length)out.badges=badges;const spans=Array.isArray(m?.emotes)?m.emotes.filter(e=>e?.end<=text.length):[];const emotes=cleanChatEmotes(text,spans);if(emotes.length)out.emotes=emotes;const at=Number.isSafeInteger(m?.at)?m.at:Date.parse(m?.timestamp);if(Number.isSafeInteger(at)&&at>=0&&at<=8640000000000000)out.at=at;return out;}
function limit(v, max) { if (!Number.isInteger(v) || v < 1 || v > max) throw new RangeError('Invalid chat limit'); return v; }
export function createTwitchChatIntake({broadcasterId, readerId, subscriptionId, capacity=100, dedupeCapacity=4096, maxAgeMs=600000, now=Date.now}={}) {
  if (!uid(broadcasterId) || !uid(readerId) || !id(subscriptionId) || typeof now !== 'function') throw new TypeError('Invalid chat binding');
  limit(capacity, 500); limit(dedupeCapacity, 20000); limit(maxAgeMs, 3600000);
  const seenFrames = new Map(), seenMessages = new Map(), messages = [];
  const deleted = new Map(), userClears = new Map(), moderationFrames=new Map();
  let clearThrough=-Infinity, moderatedRemoved=0, suppressed=0;
  let closed = false, dropped = 0;
  const outcome = reason => ({accepted:false, reason});
  function ingest(raw) {
    if (closed) return outcome('closed');
    if (typeof raw !== 'string' || raw.length > 65536 || new TextEncoder().encode(raw).byteLength > 65536) return outcome('frame-size-or-type');
    let obj; try { obj=JSON.parse(raw); } catch { return outcome('malformed-json'); }
    const m=obj?.metadata, s=obj?.payload?.subscription, e=obj?.payload?.event;
    if (m?.message_type !== 'notification' || m.subscription_type !== TYPE || m.subscription_version !== '1') return outcome('unsupported-event');
    if (s?.type !== TYPE || s.version !== '1' || s.status !== 'enabled' || s.transport?.method !== 'websocket' || s.id !== subscriptionId || s.condition?.broadcaster_user_id !== broadcasterId || s.condition?.user_id !== readerId || e?.broadcaster_user_id !== broadcasterId) return outcome('wrong-subscription');
    // Shared chat policy is deliberately excluded until operator/consent rules are defined.
    if (e.source_broadcaster_user_id != null || e.source_message_id != null || e.is_source_only != null && e.is_source_only !== false) return outcome('shared-chat-unsupported');
    if (!validEventFrameId(m.message_id) || !id(e.message_id) || !uid(e.chatter_user_id) || !login(e.chatter_user_login) || !bounded(e.chatter_user_name,100) || !bounded(e.message?.text,2000) || !iso(m.message_timestamp)) return outcome('invalid-fields');
    const t=now(), ts=Date.parse(m.message_timestamp);
    if (!Number.isFinite(t) || ts < t-maxAgeMs || ts > t+30000) return outcome('stale-or-future');
    for (const map of [seenFrames,seenMessages]) for (const [k,expiry] of map) if (expiry < t) map.delete(k);
    if (seenFrames.has(m.message_id) || seenMessages.has(e.message_id)) return outcome('duplicate');
    pruneModeration(t);
    if (deleted.has(e.message_id) || ts<=clearThrough || ts<=(userClears.get(e.chatter_user_id)??-Infinity)) { suppressed++; return outcome('moderated'); }
    // Fail closed under dedupe pressure rather than evicting still-valid IDs.
    if (seenFrames.size >= dedupeCapacity || seenMessages.size >= dedupeCapacity) return outcome('dedupe-capacity');
    const expiry=ts+maxAgeMs;
    seenFrames.set(m.message_id,expiry); seenMessages.set(e.message_id,expiry);
    // Explicit allowlist. Text is untrusted plain text, never markup. No raw payload retained.
    const color=typeof e.color==='string'&&/^#[a-f0-9]{6}$/i.test(e.color)?e.color:null;
    const allowedBadges=new Set(CHAT_BADGES);
    const badges=Array.isArray(e.badges)?[...new Set(e.badges.slice(0,32).map(b=>b?.set_id).filter(b=>allowedBadges.has(b)))].slice(0,8):[];
    const emotes=extractChatEmotes(e.message.text,e.message.fragments);const entry=Object.freeze({messageId:e.message_id, broadcasterId, viewerId:e.chatter_user_id, login:e.chatter_user_login, displayName:e.chatter_user_name, text:e.message.text, timestamp:m.message_timestamp,...(color?{color}:{}),...(badges.length?{badges:Object.freeze(badges)}:{}),...(emotes.length?{emotes:Object.freeze(emotes.map(Object.freeze))}:{})});
    if (messages.length === capacity) { messages.shift(); dropped++; }
    messages.push(entry);
    return {accepted:true, entry};
  }
  function pruneModeration(t){
    for(const [key,expiry] of deleted)if(expiry<t)deleted.delete(key);
    for(const [key,record] of moderationFrames)if(record.expiry<t)moderationFrames.delete(key);
    for(const [key,through] of userClears) if(through+maxAgeMs<t)userClears.delete(key);
  }
  function removeWhere(predicate){for(let i=messages.length-1;i>=0;i--)if(predicate(messages[i])){messages.splice(i,1);moderatedRemoved++}}
  // Only called after the lifecycle verifies the exact active subscription and frame.
  // Timestamp ordering is conservative at millisecond precision; equal times suppress.
  function moderate(kind,event,at,frameId){
    if(closed)return outcome('closed');
    const t=now(),ts=Date.parse(at);
    if(!validEventFrameId(frameId)||!iso(at)||!Number.isFinite(t)||ts<t-maxAgeMs||ts>t+30000||event?.broadcaster_user_id!==broadcasterId)return outcome('invalid-moderation');
    pruneModeration(t);
    if(!['channel.chat.message_delete','channel.chat.clear_user_messages','channel.chat.clear'].includes(kind)||kind!=='channel.chat.clear'&&!uid(event.target_user_id)||kind==='channel.chat.message_delete'&&!id(event.message_id))return outcome('invalid-moderation');
    const signature=JSON.stringify([kind,kind==='channel.chat.clear'?null:event.target_user_id,kind==='channel.chat.message_delete'?event.message_id:null,at]);
    if(moderationFrames.has(frameId))return moderationFrames.get(frameId).signature===signature?{accepted:true,duplicate:true}:outcome('conflicting-moderation');
    if(moderationFrames.size>=dedupeCapacity)return outcome('moderation-capacity');
    if(kind==='channel.chat.message_delete'){
      if(!deleted.has(event.message_id)&&deleted.size>=dedupeCapacity)return outcome('moderation-capacity');
      deleted.set(event.message_id,t+maxAgeMs+30000);removeWhere(m=>m.messageId===event.message_id);
    }else if(kind==='channel.chat.clear_user_messages'){
      if(!userClears.has(event.target_user_id)&&userClears.size>=dedupeCapacity)return outcome('moderation-capacity');
      const through=Math.max(userClears.get(event.target_user_id)??-Infinity,ts);userClears.set(event.target_user_id,through);removeWhere(m=>m.viewerId===event.target_user_id);
    }else if(kind==='channel.chat.clear'){
      clearThrough=Math.max(clearThrough,ts);removeWhere(()=>true);
    }else return outcome('invalid-moderation');
    moderationFrames.set(frameId,{expiry:t+maxAgeMs+30000,signature});return {accepted:true};
  }
  // Any fresh connection can have missed upstream removals. Never carry visible text across a gap.
  function resetForGap(at=now()){if(!Number.isFinite(at))throw new TypeError('Invalid gap timestamp');messages.length=0;clearThrough=Math.max(clearThrough,at);}
  function moderationStatus(){return {moderatedRemoved,suppressed}}
  function rebind(next) { if (closed || !id(next)) throw new TypeError('Invalid chat rebind'); subscriptionId=next; }
  function close() { closed=true; messages.length=0; seenFrames.clear(); seenMessages.clear(); deleted.clear(); userClears.clear(); moderationFrames.clear(); clearThrough=-Infinity; dropped=0; moderatedRemoved=0; suppressed=0; }
  return Object.freeze({ingest, moderate, resetForGap, moderationStatus, rebind, close, snapshot:()=>messages.slice(), status:()=>({closed,size:messages.length,dropped})});
}
