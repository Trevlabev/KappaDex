# Project state — 2026-12-04
Version 0.6.0 development build; application refinement commit d361610a4a0abdfe7910c6f9460c0d86c2573ab3, corrected QA commit fb8bb252f31fa0a7dcd097f1c1bca10ed784b061.

Compact desktop shell, fitted canvas, persistent design layer rail, fit-relative zoom/center guides, session-only geometry locks, selected-slot inspector, separate artwork and live polls, collapsible/width-adjustable inspector, private discovery collection and encounter timeline, responsive layouts. Existing schema-1 state, explicit publishing, profile/recovery and local-only OBS safeguards unchanged. No real hardware acceptance. No new runtime dependencies.

Latest corrected QA run: https://github.com/Trevlabev/KappaDex/actions/runs/47433062398
- Windows and Linux runtime: 35/35 each.
- Browser: success at documentation check.
- Packaging: in_progress at documentation check.
2026-12-04T21:55:13.8362025Z PASS: settled single-screen composition { width: 549.3333740234375, height: 309, top: 364, bottom: 673 }
2026-12-04T21:55:14.4015513Z PASS: real browser controls, library, draft isolation, SSE overlay, poll, profile and mobile width
2026-12-04T21:55:15.4557550Z Artifact download URL: https://github.com/Trevlabev/KappaDex/actions/runs/47433062398/artifacts/15892969959

The initial 0.6.0 Chromium run passed; the refined layout screenshot exposed a resize-assertion timing issue, corrected by waiting for all final bounds and dimensions together. See VALIDATION.md. Do not promote until final CI and physical rehearsal gates pass.
