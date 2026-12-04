# Project state — 2026-12-04
Version **1.0.0-rc.1**, validated release candidate, not final production release.

Implemented: exclusive per-data-folder writer lock, synchronized atomic JSON replacement, graceful local server shutdown, offline backup utility with checksums, offline draft recovery, saved-base fingerprint conflict guard, restart-aware overlay, stricter HTTP origin checks, persistent storage-failure warning and keyboard skip link. Preserves v0.7.0 portable package, three workspaces, schema 1, private art boundaries and simulated OBS safeguards. No new runtime dependencies.

Application commit be75f464f4a9f3f22ddb5b7aa3ebc85720e8a44b; storage hardening commit 89f457894dd1305d76e7cf2d09b52eebb61127d8.
Actions: https://github.com/Trevlabev/KappaDex/actions/runs/47439816336 — all five jobs passed.
Linux and Windows: 36/36 runtime tests each, including single-writer exclusion, cross-origin read rejection, offline backup manifest, graceful restart and existing HTTP/SSE/OBS simulation regression.
Chromium: passed keyboard skip navigation, first-run setup, offline reload with draft preserved, reconnection, publishing, profiles, archive, design controls, responsive viewport checks and 549 × 309 composition at 1366 × 768. Synthetic artwork only.
Windows portable: pinned Node.js checksum and runtime version passed; ZIP extracted; actual CMD launcher self-check twice; offline Backup-Data.cmd produced manifest; invalid artwork rejected with expected exit code. Source ZIP also built and validated.
Windows artifact: https://github.com/Trevlabev/KappaDex/actions/runs/47439816336/artifacts/15897550782
Source artifact: https://github.com/Trevlabev/KappaDex/actions/runs/47439816336/artifacts/15895639679
Browser screenshots: https://github.com/Trevlabev/KappaDex/actions/runs/47439816336/artifacts/15895724508
No physical OBS, target PC, actual private artwork installation using the new helper, independent security penetration test, exhaustive accessibility audit or signing. No separate post-download checksum verification in this pass.

Next: creator rehearsal and defect correction. Do not promote to 1.0.0 until physical acceptance. Legacy drafts without fingerprints may require explicit export/reimport; crash locks need manual resolution after verifying no live process. Older versions do not honor the lock. See WINDOWS.md, RELEASE.md and VALIDATION.md.
