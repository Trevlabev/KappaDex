// KD-10B: trusted, synchronous private-draft transaction boundary.
// Uses the existing draft store and reconciliation/persistence functions. Not
// an IPC handler; must execute in the sole trusted draft-owning renderer.
// This is not a cross-window lock or a filesystem fsync guarantee.
const MAX_STATE_BYTES = 4_200_000;
const encoder = new TextEncoder();
function serialize(value, limit = MAX_STATE_BYTES) {
  const raw = JSON.stringify(value);
  if (typeof raw !== 'string' || encoder.encode(raw).length > limit) throw Error('Draft storage limit exceeded');
  return raw;
}
function synchronous(value) {
  if (value && typeof value.then === 'function') {
    // A misconfigured async trusted adapter may already have begun work.
    // Never treat its return as confirmation; avoid unhandled rejection.
    Promise.resolve(value).catch(() => {});
    const error = Error('Synchronous trusted draft adapter required'); error.asyncAdapter = true; throw error;
  }
  return value;
}
const unchangedEffectFields=(before,after)=>['catchEvent','catchBatch','shiny'].every(k=>JSON.stringify(before[k])===JSON.stringify(after[k]));
export function emptyAdventureReset(before,next) {
  return !!before&&next?.catchEvent===null&&Array.isArray(next.catchBatch)&&next.catchBatch.length===0&&next.shiny===0&&
    next.encounters===0&&next.milestones===0&&Array.isArray(next.party)&&next.party.every(x=>!x.instanceId&&!x.name&&!x.image)&&
    Array.isArray(next.pc)&&next.pc.length===0&&Array.isArray(next.pendingCaptures)&&next.pendingCaptures.length===0&&
    Array.isArray(next.adventureEvents)&&next.adventureEvents.length===0&&!next.linkEvidence;
}
export function createLinkDraftTransaction({store, readContext, canWrite, plan, persist, install, encodeDraft = serialize, retainPendingEffects = false, allowDraftChange = unchangedEffectFields, newTicket = () => globalThis.crypto.randomUUID()} = {}) {
  if (![store?.rawDraft, store?.saveDraft, store?.recoveryBlocked, readContext, canWrite, plan, persist, install, encodeDraft, allowDraftChange, newTicket].every(f => typeof f === 'function')) throw Error('Trusted draft adapters required');
  let last = null, busy = false, stopped = false;
  function encodeRecord(value) {
    const raw=synchronous(encodeDraft(value));
    if(typeof raw!=='string'||encoder.encode(raw).length>MAX_STATE_BYTES)throw Error('Draft storage limit exceeded');
    return raw;
  }
  function snapshot() {
    if (stopped || synchronous(canWrite()) !== true || synchronous(store.recoveryBlocked()) !== false) return null;
    const c = synchronous(readContext());
    if (!c?.draft || !c.live || !Array.isArray(c.pendingCatchIds) || (c.pendingCatchIds.length&&!retainPendingEffects) ||
        !Number.isSafeInteger(c.base) || c.base < 0 || !Number.isSafeInteger(c.revision) || c.revision < 0 ||
        typeof c.baseFingerprint !== 'string' || !c.baseFingerprint || c.baseFingerprint !== c.liveFingerprint || c.base !== c.revision) return null;
    const ids=c.pendingCatchIds;
    if(ids.length&&(ids.length>6||new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'||!id||id.length>80)||
      !Array.isArray(c.draft.catchBatch)||c.draft.catchBatch.length!==ids.length||
      !c.draft.catchBatch.every((event,i)=>event?.id===ids[i])||serialize(c.draft.catchEvent)!==serialize(c.draft.catchBatch.at(-1))))return null;
    const raw = synchronous(store.rawDraft());
    if (typeof raw !== 'string' || encoder.encode(raw).length > MAX_STATE_BYTES) return null;
    // Refuse an unsaved or externally edited envelope. Never replace it with
    // a stale in-memory draft. Caller must explicitly resolve or save first.
    const record = {draft:c.draft,baseRevision:c.base,dirty:serialize(c.draft)!==serialize(c.live),baseFingerprint:c.baseFingerprint,pendingCatchIds:[...ids]};
    const expectedRaw = encodeRecord(record);
    if (raw !== expectedRaw) return null;
    const memory = serialize({draft:c.draft,live:c.live,base:c.base,revision:c.revision,baseFingerprint:c.baseFingerprint,liveFingerprint:c.liveFingerprint,pendingCatchIds:c.pendingCatchIds}, MAX_STATE_BYTES*2+4096);
    return {c,raw,memory};
  }
  const matches = (a,b) => !!a && !!b && a.raw === b.raw && a.memory === b.memory;
  function getContext() {
    if (busy || stopped) throw Error('Private draft transaction unavailable');
    let current; try { current = snapshot(); } catch { last=null; throw Error('Private draft unavailable'); }
    if (!current) { last=null; throw Error('Private draft unavailable'); }
    if (!matches(last,current)) last = {...current,ticket:synchronous(newTicket())};
    if (typeof last.ticket !== 'string' || !last.ticket || last.ticket.length > 256) { last=null; throw Error('Invalid draft ticket'); }
    return last.ticket;
  }
  function stop() { stopped=true;last=null; }
  function commitDraft(observation,{expectedContext,signal} = {}) {
    if (busy || stopped || signal?.aborted) return 'rejected';
    if (!last || expectedContext !== last.ticket) return 'conflict';
    busy=true; const expected=last; last=null;
    let attempted=false, written=false, expectedSaved=null, writeOpen=false, uncertainWrite=false;
    try {
      const before=snapshot();
      if (!matches(expected,before)) return 'conflict';
      const proposal=synchronous(plan(structuredClone(before.c.draft),observation));
      if (!proposal?.next || signal?.aborted) return 'rejected';
      // A Link import must not create a new capture effect, alter its queue,
      // or touch an already-published capture event. Existing events stay.
      if(synchronous(allowDraftChange(before.c.draft,proposal.next))!==true)return 'rejected';
      if (!matches(before,snapshot())) return 'conflict';
      writeOpen=true;
      let record;
      try { record=synchronous(persist(proposal.next,{live:before.c.live,base:before.c.base,revision:before.c.revision,baseFingerprint:before.c.baseFingerprint,liveFingerprint:before.c.liveFingerprint,pendingCatchIds:[...before.c.pendingCatchIds],saveDraft:value=>{
        if (!writeOpen || !busy || attempted || signal?.aborted || !matches(before,snapshot())) throw Error('Draft changed before write');
        // Validate the exact outgoing canonical envelope, not just the plan.
        if (!value?.draft || value.baseRevision!==before.c.revision || value.baseFingerprint!==before.c.liveFingerprint || value.dirty!==(serialize(value.draft)!==serialize(before.c.live)) || !Array.isArray(value.pendingCatchIds) || serialize(value.pendingCatchIds)!==serialize(before.c.pendingCatchIds)) throw Error('Invalid private draft envelope');
        if(synchronous(allowDraftChange(before.c.draft,value.draft))!==true)throw Error('Unexpected private draft change');
        expectedSaved=encodeRecord(value);attempted=true;
        try { synchronous(store.saveDraft(value)); }
        catch (error) { if (error?.asyncAdapter) uncertainWrite=true; throw error; }
        if (synchronous(store.rawDraft())!==expectedSaved) throw Error('Private draft write not confirmed');
        written=true;
      }})); } finally { writeOpen=false; }
      if (!written || encodeRecord(record)!==expectedSaved) { stop(); return 'commit-unknown'; }
      // Readback before installing in-memory state; do not publish or queue effects.
      if (synchronous(store.rawDraft())!==expectedSaved) { stop(); return 'commit-unknown'; }
      synchronous(install(record,proposal));
      const installed=snapshot();
      if (!installed || installed.raw!==expectedSaved) { stop(); return 'commit-unknown'; }
      return 'committed';
    } catch (error) {
      if (uncertainWrite || (error?.asyncAdapter && attempted)) {stop();return 'commit-unknown';}
      if (!attempted) return 'rejected';
      // If an adapter threw, distinguish proven unchanged storage from an
      // uncertain or already-performed write. Never automatically retry it.
      try { if (!written && synchronous(store.rawDraft())===expected.raw) return 'rejected'; } catch {}
      stop();return 'commit-unknown';
    } finally {busy=false;}
  }
  return Object.freeze({getContext,commitDraft,stop});
}
