# Project state — 2026-12-04
Version 0.5.0, development preview. Canonical repo Trevlabev/KappaDex, main.
Tested application commit: 5ac09c18c7fbf8f2efa466b9a70d485b0533cd24. GitHub Actions run 47428389816: 35/35 runtime tests on Linux and Windows, Chromium browser suite and source ZIP package passed. No new runtime dependencies. Prior baseline 0.4.2 remains available.

New: portable design-only templates, draft/published composition preview, reduced redundant preview rendering, profile export/rename/delete with checkpoints protected, serialized profile operations, persistent/exportable OBS recovery and pre-write scene collection/source identity/lock checks. Existing schema-1 data, three workspaces, private artwork integration, manual polls and explicit publishing remain intact. OBS recovery is browser-local; exporting a file is recommended. UUID comparison is used where OBS supplies UUIDs; no guarantee across recreated sources, simultaneous external changes or older OBS versions. OBS remains experimental and does not start/stop output.

Unverified: actual OBS/physical capture, physical Windows launcher/installer, exhaustive accessibility, real-pack browser test, advanced typography and template management, Twitch. See VALIDATION.md and RELEASE.md. Next: physical rehearsal, correct concrete defects, then consider self-contained Windows distribution.
