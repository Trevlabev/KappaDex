// Trusted main-process Link orchestration; not an IPC registration or a shipping entry point.
// Only trusted adapters may supply paths, decoded observations and atomic draft commits.
const {randomUUID} = require('node:crypto');
const {createSaveSource} = require('./link-save-source.cjs');
const versions = new Set(['14.0.20', '14.0.24', '14.0.27']);
const statuses = new Set(['unchanged', 'unstable', 'unavailable', 'oversized', 'blocked', 'stopped', 'busy']);
const result = status => ({status});
function createLinkSession({chooseFile, decode, getContext, commitDraft, openSource = createSaveSource} = {}) {
  if (![chooseFile, decode, getContext, commitDraft, openSource].every(f => typeof f === 'function')) throw Error('Trusted Link adapters required');
  let source = null, pending = null, busy = false, generation = 0, controller = null;
  function context() {
    const value = getContext();
    if (typeof value !== 'string' || !value || value.length > 256) throw Error('Invalid adventure revision');
    return value;
  }
  function stop() {
    generation++; pending = null;
    controller?.abort(); controller = null;
    source?.stop(); source = null;
  }
  async function select() {
    if (busy) return result('busy');
    stop(); busy = true;
    const epoch = generation;
    controller = new AbortController();
    try {
      // No renderer-provided file path. The trusted dialog supplies the sole path.
      const chosen = await chooseFile({signal:controller.signal});
      if (epoch !== generation) return result('stopped');
      if (chosen === null) { stop(); return result('cancelled'); }
      const opened = await openSource({consent:true, filePath:chosen});
      if (epoch !== generation) { opened.stop(); return result('stopped'); }
      source = opened;
      return result('selected');
    } catch { if (epoch !== generation) return result('stopped'); stop(); return result('unavailable'); }
    finally { busy = false; }
  }
  async function preview() {
    if (busy) return result('busy');
    if (!source) return result('stopped');
    busy = true; pending = null;
    const epoch = generation, reader = source, signal = controller.signal;
    let bytes;
    try {
      const expected = context();
      const sample = await reader.poll();
      if (epoch !== generation) { sample.bytes?.fill(0); return result('stopped'); }
      if (sample.status !== 'snapshot') {
        if (sample.status === 'blocked' || sample.status === 'stopped') stop();
        return result(statuses.has(sample.status) ? sample.status : 'unavailable');
      }
      bytes = sample.bytes;
      const observation = await decode(bytes, {signal});
      if (epoch !== generation) return result('stopped');
      if (context() !== expected) return result('conflict');
      if (!versions.has(observation?.version) || !Array.isArray(observation.party) || observation.party.length > 6 || !Array.isArray(observation.storage) || observation.storage.length > 1500) return result('rejected');
      const ticket = randomUUID();
      pending = {ticket, expected, observation, token:sample.token};
      // This is a minimal private status summary, not the eventual detailed conflict/diff UI.
      return {status:'preview', ticket, version:observation.version, partyCount:observation.party.length, storageCount:observation.storage.length};
    } catch { return result(epoch !== generation ? 'stopped' : 'rejected'); }
    finally { bytes?.fill(0); busy = false; }
  }
  async function commit(ticket) {
    if (busy) return result('busy');
    if (!source) return result('stopped');
    if (typeof ticket !== 'string' || !pending || ticket !== pending.ticket) return result('stale');
    const selected = pending, reader = source, epoch = generation, signal = controller.signal;
    pending = null; busy = true;
    try {
      if (context() !== selected.expected) return result('conflict');
      // The trusted adapter MUST perform atomic compare-and-save against expectedContext.
      // It must never publish graphics or effects and must report committed only after persistence.
      const outcome = await commitDraft(selected.observation, {expectedContext:selected.expected, signal});
      if (outcome === 'committed') {
        let acknowledged = false;
        try { acknowledged = epoch === generation && reader.acknowledge(selected.token) === true; } catch { /* persistence already succeeded */ }
        if (!acknowledged && epoch === generation) stop();
        return {status:'committed', acknowledged};
      }
      if (outcome === 'conflict' || outcome === 'rejected') return result(epoch === generation ? outcome : 'stopped');
      // Unknown outcomes cannot safely be replayed. Reselect after inspecting the saved draft.
      stop(); return result('commit-unknown');
    } catch { stop(); return result('commit-unknown'); }
    finally { busy = false; }
  }
  return Object.freeze({select, preview, commit, stop});
}
module.exports = {createLinkSession};
