# Validation record — 2026-12-04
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
