# Project state — 2026-12-04
Version 0.7.0 development preview; application commit d26ce21fcd7791592ac97fa965aedb8be5a9ccb6, corrected QA commit be53f9ca86f6d7c3eee01a5e90fa158a24329d23.

Portable Windows x64 package with pinned Node.js 24.23.0 LTS and license; CMD launcher, checksum-verified private artwork installation, optional first-run Setup and sanitized diagnostics. Source distribution remains available. Existing schema-1 state, local-only publishing, guarded OBS recovery and v0.6 workspace layout preserved. No public game art or new runtime package dependencies.

Validation: https://github.com/Trevlabev/KappaDex/actions/runs/47434394066 — all five jobs passed. Runtime 35/35 on Linux and Windows; Chromium setup/diagnostic and prior interaction regression; source packaging; Windows portable ZIP built, extracted and launched using bundled executable, invalid artwork archive rejected. Portable artifact: https://github.com/Trevlabev/KappaDex/actions/runs/47434394066/artifacts/15893856326 ; source artifact: https://github.com/Trevlabev/KappaDex/actions/runs/47434394066/artifacts/15894347854 ; QA screenshots: https://github.com/Trevlabev/KappaDex/actions/runs/47434394066/artifacts/15894987279.

Not a production release: no physical OBS/webcam/game capture acceptance, no actual private pack installation using new CMD helper, no verified launch on creator's own PC, no code signing, no ARM64 native package, no exhaustive accessibility/security audit. Next: release candidate stabilization and creator rehearsal. See WINDOWS.md and RELEASE.md.
