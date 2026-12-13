// KD-09B1: private, transport-independent EventSub chat intake. No I/O.
// Only pass frames from an authorized EventSub socket; this is not authentication.
const TYPE = 'channel.chat.message';
const uid = v => typeof v === 'string' && /^\d{1,30}$/.test(v);
const id = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(v);
const login = v => typeof v === 'string' && /^[A-Za-z0-9_]{1,25}$/.test(v);
const bounded = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max && !/[\u0000-\u001f\u007f-\u009f]/u.test(v);
const iso = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/.test(v) && Number.isFinite(Date.parse(v));
function limit(v, max) { if (!Number.isInteger(v) || v < 1 || v > max) throw new RangeError('Invalid chat limit'); return v; }
export function createTwitchChatIntake({broadcasterId, readerId, subscriptionId, capacity=100, dedupeCapacity=4096, maxAgeMs=600000, now=Date.now}={}) {
  if (!uid(broadcasterId) || !uid(readerId) || !id(subscriptionId) || typeof now !== 'function') throw new TypeError('Invalid chat binding');
  limit(capacity, 500); limit(dedupeCapacity, 20000); limit(maxAgeMs, 3600000);
  const seenFrames = new Map(), seenMessages = new Map(), messages = [];
  let closed = false, dropped = 0;
  const outcome = reason => ({accepted:false, reason});
  function ingest(raw) {
    if (closed) return outcome('closed');
    if (typeof raw !== 'string' || raw.length > 65536 || Buffer.byteLength(raw, 'utf8') > 65536) return outcome('frame-size-or-type');
    let obj; try { obj=JSON.parse(raw); } catch { return outcome('malformed-json'); }
    const m=obj?.metadata, s=obj?.payload?.subscription, e=obj?.payload?.event;
    if (m?.message_type !== 'notification' || m.subscription_type !== TYPE || m.subscription_version !== '1') return outcome('unsupported-event');
    if (s?.type !== TYPE || s.version !== '1' || s.status !== 'enabled' || s.transport?.method !== 'websocket' || s.id !== subscriptionId || s.condition?.broadcaster_user_id !== broadcasterId || s.condition?.user_id !== readerId || e?.broadcaster_user_id !== broadcasterId) return outcome('wrong-subscription');
    // Shared chat policy is deliberately excluded until operator/consent rules are defined.
    if (e.source_broadcaster_user_id != null || e.source_message_id != null || e.is_source_only != null) return outcome('shared-chat-unsupported');
    if (!id(m.message_id) || !id(e.message_id) || !uid(e.chatter_user_id) || !login(e.chatter_user_login) || !bounded(e.chatter_user_name,100) || !bounded(e.message?.text,2000) || !iso(m.message_timestamp)) return outcome('invalid-fields');
    const t=now(), ts=Date.parse(m.message_timestamp);
    if (!Number.isFinite(t) || ts < t-maxAgeMs || ts > t+30000) return outcome('stale-or-future');
    for (const map of [seenFrames,seenMessages]) for (const [k,expiry] of map) if (expiry < t) map.delete(k);
    if (seenFrames.has(m.message_id) || seenMessages.has(e.message_id)) return outcome('duplicate');
    // Fail closed under dedupe pressure rather than evicting still-valid IDs.
    if (seenFrames.size >= dedupeCapacity || seenMessages.size >= dedupeCapacity) return outcome('dedupe-capacity');
    const expiry=ts+maxAgeMs;
    seenFrames.set(m.message_id,expiry); seenMessages.set(e.message_id,expiry);
    // Explicit allowlist. Text is untrusted plain text, never markup. No raw payload retained.
    const entry=Object.freeze({messageId:e.message_id, broadcasterId, viewerId:e.chatter_user_id, login:e.chatter_user_login, displayName:e.chatter_user_name, text:e.message.text, timestamp:m.message_timestamp});
    if (messages.length === capacity) { messages.shift(); dropped++; }
    messages.push(entry);
    return {accepted:true, entry};
  }
  function rebind(next) { if (closed || !id(next)) throw new TypeError('Invalid chat rebind'); subscriptionId=next; }
  function close() { closed=true; messages.length=0; seenFrames.clear(); seenMessages.clear(); dropped=0; }
  return Object.freeze({ingest, rebind, close, snapshot:()=>messages.slice(), status:()=>({closed,size:messages.length,dropped})});
}
