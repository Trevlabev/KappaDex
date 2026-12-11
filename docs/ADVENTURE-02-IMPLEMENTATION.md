# Adventure 02 / Motion 02 — initial engineering gate (2026-12-10)
Development authorized. Candidate branch only: no release promotion, installer change, private artwork publication or OBS write.

## G0 — baseline
- Canonical source: standalone/public; Lite generated under docs/lite/shared, platform adapter separate. Base main commit 76379c721ddfa8a7f82613634ad3bbc3848be85c.
- README and package identify 1.0.0-rc.1; installed and provider-delivered versions unverified.
- Main local runtime [48679975702](https://github.com/Trevlabev/KappaDex/actions/runs/48679975702) failed Linux/Windows regression (Linux migration/new-fields assertion); browser smoke passed; packaging skipped. Lite [48679975824](https://github.com/Trevlabev/KappaDex/actions/runs/48679975824) failed browser Pixelify Sans assertion (system font instead). Website static QA [48679975642](https://github.com/Trevlabev/KappaDex/actions/runs/48679975642) passed. Root causes not resolved.
- Existing overlay branch: 35 ahead, 144 behind main at audit; visual fix branch: 0 ahead, 144 behind. No deletion or merge.
- Schema 1 currently owns six party slots, private journal and encounter log. No persistent PC or individual identity in cleanState. Desktop uses revision-checked explicit publication and atomic JSON storage; Lite has separate browser quota/recovery constraints.
- effects.mjs already contains nine popup kinds, five-pending FIFO, revision/reconnection gate, protected-region geometry and compact fallback. app.mjs queues one latest manual event per publish. Extend this engine instead of replacing it. Preserve draft/publish isolation; automatic publication must be explicitly armed. Approved capture v2.1 media archive not located by searches in the two connected Drive accounts; no artwork copied. Current procedural token is not the approved v2.1 animation.

## G1 — initial candidate
- Pure migrateAdventureParty and adventureTransfer in canonical model and byte-identical Lite copy. Capture registers a pending record, place/deposit/withdraw/swap validate source and destination, maintain six slots and provisional PC capacity, preserve individual metadata and append historical snapshots. Duplicate commands reject. Legacy identities are scoped to the adventure; one-time migration only.
- Twelve direct V8 checks passed against the initial equivalent prototype; five Node test groups committed, not yet executed against the actual repository. No full regression claimed.
- NOT wired into cleanState, UI, persistence, onAir projection or publication. Existing cleanState would discard candidate fields. Do not invoke from the application until all paths are reconciled. Next: integrate validation, private-field exclusion in onAir, migration/fingerprint behavior, save/restore and size limits; reconcile direct slot editing and undo before exposing PC UI. Capacity of 300 is a provisional design parameter, not a game-specific limit.
- No public release, no installer change, no user data touched. Rollback: revert candidate commits or discard candidate branch. Main unchanged.

## G1 increment 2 — storage boundary (2026-12-10)
- Merged main ebad11f13074dcd2f6bba67d51d1acd02474e77b into candidate. Prior candidate CI run 48681042948 executed all five original Adventure tests successfully on Linux and Windows; unrelated legacy migration test failed. Main run 48681810000 Lite passed; main runtime 48681810022 Linux/Windows passed, Desktop browser failed due ambiguous workspace selector. Scope test selectors to navigation buttons.
- Optional schema-1 adventureStorage now round-trips through cleanState, used by server, profile vault and Lite adapter. Legacy saves remain unchanged until explicit activation. Validate identity uniqueness, arrays, event transitions and snapshots. Reject malformed/oversized records rather than trimming storage arrays. Private storage and individual IDs omitted by onAir. Candidate limits 300 PC, 100 pending, 5000 events, 3.8 MB UTF-8 project budget below existing 4.2 MB transport cap. Browser quota still applies.
- Do not expose tracked state in production until all existing direct slot edit/clear/undo paths and acquisition publication are integrated. Five new regression groups cover round-trip, privacy, malformed/oversized data and partially entered slots. CI pending; no full integration claim.

- Added real HTTP/SSE restart and named profile checks, and isolated Lite adapter draft reload, quota rejection, publication/profile recovery and private output regression. These are committed tests, not yet executed at this update.
