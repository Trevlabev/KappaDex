// KD-10B: native read-only save observation foundation. No IPC, file writes,
// discovery, background polling, decoding, publication or real game access here.
const fs = require('node:fs/promises');
const {constants} = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {setTimeout: delay} = require('node:timers/promises');
const MAX_SAVE_BYTES = 32 * 1024 * 1024;
const extensions = new Set(['.rxdata', '.dat', '.bin']);
const readFlags = constants.O_RDONLY | (constants.O_NOFOLLOW || 0) | (constants.O_NONBLOCK || 0);
const sameObject = (a, b) => a.dev === b.dev && a.ino === b.ino;
const sameVersion = (a, b) => sameObject(a, b) && a.size === b.size && a.mtimeNs === b.mtimeNs && a.ctimeNs === b.ctimeNs;
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
function selectedPath(input) {
  if (typeof input !== 'string' || input.includes('\0') || !path.isAbsolute(input)) throw Error('Select an absolute save-file path');
  if (process.platform === 'win32' && (!/^[A-Za-z]:[\\/]/.test(input) || input.slice(2).includes(':'))) throw Error('Select a local-drive save file');
  const normalized = path.resolve(input);
  if (!extensions.has(path.extname(normalized).toLowerCase())) throw Error('Unsupported save-file extension');
  if (process.platform === 'win32' && /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(path.basename(normalized))) throw Error('Invalid save-file name');
  return normalized;
}
function errorStatus(error) {
  if (error?.code === 'ABORT_ERR') return 'stopped';
  if (error?.code === 'ELOOP') return 'blocked';
  return 'unavailable'; // Never return system error text, which may expose a private path.
}
function result(status) { return {status}; }
async function createSaveSource({consent = false, filePath, settleMs = 350, maxBytes = MAX_SAVE_BYTES} = {}) {
  if (consent !== true) throw Error('Explicit save-file selection consent required');
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > MAX_SAVE_BYTES) throw Error('Invalid save size limit');
  if (!Number.isSafeInteger(settleMs) || settleMs < 50 || settleMs > 5000) throw Error('Invalid stability interval');
  const requested = selectedPath(filePath);
  const requestedParent = path.dirname(requested);
  let parent, parentIdentity;
  try {
    parent = await fs.realpath(requestedParent);
    parentIdentity = await fs.lstat(parent, {bigint:true});
    const initial = await fs.lstat(path.join(parent, path.basename(requested)), {bigint:true});
    if (!parentIdentity.isDirectory() || parentIdentity.isSymbolicLink() || !initial.isFile() || initial.isSymbolicLink()) throw Error();
  } catch { throw Error('Selected regular save file is unavailable or unsafe'); }
  const target = path.join(parent, path.basename(requested));
  const controller = new AbortController();
  let busy = false, stopped = false, accepted = null, pending = null;
  async function parentMatches() {
    try {
      if (await fs.realpath(requestedParent) !== parent) return false;
      const current = await fs.lstat(parent, {bigint:true});
      return current.isDirectory() && !current.isSymbolicLink() && sameObject(current, parentIdentity);
    } catch { return false; }
  }
  async function sample() {
    let file;
    try {
      if (stopped) return result('stopped');
      if (!await parentMatches()) return result('blocked');
      const before = await fs.lstat(target, {bigint:true});
      if (!before.isFile() || before.isSymbolicLink()) return result('blocked');
      if (before.size < 1n) return result('unstable');
      if (before.size > BigInt(maxBytes)) return result('oversized');
      file = await fs.open(target, readFlags);
      const opened = await file.stat({bigint:true});
      if (!opened.isFile() || !sameVersion(before, opened)) return result('unstable');
      const bytes = Buffer.alloc(Number(before.size));
      for (let offset = 0; offset < bytes.length;) {
        if (stopped) return result('stopped');
        const {bytesRead} = await file.read(bytes, offset, Math.min(64 * 1024, bytes.length - offset), offset);
        if (!bytesRead) return result('unstable');
        offset += bytesRead;
      }
      const after = await file.stat({bigint:true});
      const named = await fs.lstat(target, {bigint:true});
      if (!await parentMatches()) return result('blocked');
      if (!named.isFile() || named.isSymbolicLink() || !sameVersion(opened, after) || !sameVersion(after, named)) return result('unstable');
      return stopped ? result('stopped') : {status:'sample', bytes, version:after, digest:digest(bytes)};
    } catch (error) { return result(stopped ? 'stopped' : errorStatus(error)); }
    finally { if (file) await file.close(); }
  }
  async function poll() {
    if (stopped) return result('stopped');
    if (busy) return result('busy');
    busy = true; pending = null;
    try {
      const first = await sample();
      if (first.status !== 'sample') { if (first.status === 'blocked') stop(); return result(first.status); }
      // Discard first byte buffer; a second independently read sample must match.
      const fingerprint = first.digest, version = first.version;
      first.bytes = null;
      await delay(settleMs, undefined, {signal:controller.signal});
      const second = await sample();
      if (second.status !== 'sample') { if (second.status === 'blocked') stop(); return result(second.status); }
      if (!sameVersion(version, second.version) || fingerprint !== second.digest) return result('unstable');
      if (stopped) return result('stopped');
      if (accepted === second.digest) return result('unchanged');
      const token = Object.freeze({}); // Opaque, session-only acknowledgement; no path or content in token.
      pending = {token, digest:second.digest};
      return {status:'snapshot', bytes:second.bytes, token};
    } catch (error) { return result(stopped ? 'stopped' : errorStatus(error)); }
    finally { busy = false; }
  }
  function acknowledge(token) {
    if (stopped || !pending || token !== pending.token) return false;
    accepted = pending.digest; pending = null; return true;
  }
  function stop() { stopped = true; pending = null; accepted = null; controller.abort(); }
  return Object.freeze({poll, acknowledge, stop});
}
module.exports = {createSaveSource, MAX_SAVE_BYTES};
