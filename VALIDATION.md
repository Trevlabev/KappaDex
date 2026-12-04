# 0.7.0 verification
CI adds first-run setup and diagnostics browser checks, pinned Node.js download checksum, actual extracted CMD launcher self-check and invalid archive rejection. Check exact run before claiming pass. Physical OBS and real private pack install not tested.

# 0.6.0 verification
Initial UI overhaul: https://github.com/Trevlabev/KappaDex/actions/runs/47432189321 — Windows and Linux 35/35, Chromium passed; screenshots visually reviewed. Initial 1366×768 stage was too small despite passing the container bounds check. Refined UI: https://github.com/Trevlabev/KappaDex/actions/runs/47432710060 — Windows and Linux 35/35; browser failed at the new stage-bounds assertion immediately after resizing; actual captured screenshot showed the larger stage. Corrected test waits for final dimensions and bounds together rather than checking an intermediate scale.
Latest corrected QA run: https://github.com/Trevlabev/KappaDex/actions/runs/47433062398
- Windows and Linux runtime: 35/35 each.
- Browser: success at documentation check.
- Packaging: in_progress at documentation check.
2026-12-04T21:55:13.8362025Z PASS: settled single-screen composition { width: 549.3333740234375, height: 309, top: 364, bottom: 673 }
2026-12-04T21:55:14.4015513Z PASS: real browser controls, library, draft isolation, SSE overlay, poll, profile and mobile width
2026-12-04T21:55:15.4557550Z Artifact download URL: https://github.com/Trevlabev/KappaDex/actions/runs/47433062398/artifacts/15892969959

New browser assertions cover full preview bounds at desktop sizes, inspector collapse, guide/zoom and geometry lock controls, discovery/search, selected-slot editor and relocated poll. Synthetic artwork only; physical OBS not tested.

# Validation record — 2026-12-04
## 0.5.0 application commit
5ac09c18c7fbf8f2efa466b9a70d485b0533cd24
Actions: https://github.com/Trevlabev/KappaDex/actions/runs/47428389816
- Ubuntu runtime: 35 tests passed, 0 failed.
- Windows runtime: 35 tests passed, 0 failed; installer syntax validation passed.
- Chromium: passed existing workflow, draft/published preview checks, profile export/delete and design template import/export, responsive viewport checks. Synthetic art only.
- OBS simulated tests: recovery storage failure prevents transform writes; collection mismatch and locked sources prevent restoration; valid snapshot round-trip and restore; malformed transform rejected. Real hardware remains unverified.
- Browser QA artifact: https://github.com/Trevlabev/KappaDex/actions/runs/47428389816/artifacts/15890601967
- Source package: https://github.com/Trevlabev/KappaDex/actions/runs/47428389816/artifacts/15891301633 (CI archive integrity passed; package built before this documentation-only update, so repository documentation is authoritative). No independent post-download checksum verification in this pass.

## Previous 0.4.2 baseline evidence (not rerun with actual packs in this pass)
## Application commit
5d6976b3e67114b3121d29127869a7cf489e925a
GitHub Actions: https://github.com/Trevlabev/KappaDex/actions/runs/47426856217

- Ubuntu runtime: 31 tests passed; 0 failed.
- Windows runtime: 31 tests passed; 0 failed; PowerShell installer parse passed.
- Chromium: passed end-to-end browser workflow including design operations/history, overlap warning, local artwork reload/filter/assignment, party history, draft/live isolation, SSE, archive/poll/profile flows and responsive widths 1440, 820, 390 px. Synthetic test artwork only.
- Browser artifacts: https://github.com/Trevlabev/KappaDex/actions/runs/47426856217/artifacts/15890797357 — ten actual PNGs; ZIP CRC passed; overlay 1920x1080 RGBA alpha samples gameplay center 0, facecam center 0, party panel 255. Visual inspection confirmed top-positioned party desk and non-overlapping balanced layout in the desktop live screenshot.
- Source distribution: https://github.com/Trevlabev/KappaDex/actions/runs/47426856217/artifacts/15890762443 — 35 tracked source/documentation/brand files, no sprite library or ZIP included. Source ZIP SHA-256: 41ac75128ff3f89570379ead3693336c54a277b6624a3013881674d8d09898be. CRC and checksum verified after download. Requires Node.js 20+; not a signed installer.

## Additional private local test
Ran downloaded source package on Node 22.16.0 with temporary state and separately extracted real user-owned packs; v0.1 indexed 1,022 species / 7,876 variants and v0.2 indexed 1,025 / 7,888. Exact lookup and partial-query rejection passed. Retrieved/decoded real artwork for three species, HTTP published and read back, confirmed private encounter/rules excluded from broadcast payload, reloaded library and restarted with preserved state. Separate local Chromium attempt blocked by administrator policy (ERR_BLOCKED_BY_ADMINISTRATOR); no bypass attempted. CI browser test remains the browser evidence, not real-pack UI validation.

## Unverified
Physical Windows launcher execution, private pack installer extraction on Windows, actual OBS authentication/browser-source settings/capture transforms/recording on target machine, Twitch, new-game discovery assets, full accessibility audit and creator acceptance. OBS request behavior is simulated in automated tests. No claim of production release.
