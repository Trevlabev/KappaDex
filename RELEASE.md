## 2026-12-24 ET · Public KappaDex Studio Beta 1.0 — Update 8

The maintainer accepted Update 8 as definitive after successful extended playback and authorized publication on December 24. Published the exact approved Windows installer unchanged as [v1.0.0-beta.8](https://github.com/Trevlabev/KappaDex/releases/tag/v1.0.0-beta.8), source `a471855ceabc76466e0db2d1e742f1f353d7ca4a`, tree `ac7687339c2da1feebda15d29d5f099533276dce`, embedded version `1.0.0-beta.8`, frontend `kd-structural-convergence-20261224.1`. NSIS 3.11 Windows x64, 187831484 bytes, SHA-256 `057a5f6b58bce15458c11c2739df39c5bd2530811c4cae9224c2346452268ddd`. GitHub asset digest matches the exact qualification artifact and retained private backup. No rebuild; no newer runtime corrections included. The previous Beta 4 remains the rollback download.

[Exact installed Windows gate](https://github.com/Trevlabev/KappaDex/actions/runs/51538286284) and [exact runtime gate](https://github.com/Trevlabev/KappaDex/actions/runs/51538286282) passed: install/reinstall/removal, startup, native MKV/MP4 audio/video, recovery, synthetic local RTMP, KappaLink and Adventure preservation. The preceding identical shared frontend passed [Lite qualification](https://github.com/Trevlabev/KappaDex/actions/runs/51537407014); served diagnostics module verified against the exact shared bytes. Maintainer confirmed extended playback; no universal device or independent real-provider certification is implied. Direct hosted Lite-to-Twitch A/V is still independently gated. This is a public beta, not a final production certification. The installer is unsigned and excludes private Pokémon artwork.

# Historical qualification — 1.0.0-rc.2 / UI 08F (2026-12-12 ET)
[Release qualification record](RELEASE-QUALIFICATION.md) is the current evidence and decision authority. UI 08E application commit `aca44fdfe6bd3fc73ce8eb61ef93ab87c30b6697` matches the validated candidate tree. All three candidate workflows passed; main packaging and live deployment are not yet fully verified. Final promotion blocked pending physical acceptance and distribution validation. The older rc.1 record below is historical, not the current build.

# Release candidate — 1.0.0-rc.1
Application commit be75f464f4a9f3f22ddb5b7aa3ebc85720e8a44b; storage hardening commit 89f457894dd1305d76e7cf2d09b52eebb61127d8.
Actions: https://github.com/Trevlabev/KappaDex/actions/runs/47439816336 — all five jobs passed.
Linux and Windows: 36/36 runtime tests each, including single-writer exclusion, cross-origin read rejection, offline backup manifest, graceful restart and existing HTTP/SSE/OBS simulation regression.
Chromium: passed keyboard skip navigation, first-run setup, offline reload with draft preserved, reconnection, publishing, profiles, archive, design controls, responsive viewport checks and 549 × 309 composition at 1366 × 768. Synthetic artwork only.
Windows portable: pinned Node.js checksum and runtime version passed; ZIP extracted; actual CMD launcher self-check twice; offline Backup-Data.cmd produced manifest; invalid artwork rejected with expected exit code. Source ZIP also built and validated.
Windows artifact: https://github.com/Trevlabev/KappaDex/actions/runs/47439816336/artifacts/15897550782
Source artifact: https://github.com/Trevlabev/KappaDex/actions/runs/47439816336/artifacts/15895639679
Browser screenshots: https://github.com/Trevlabev/KappaDex/actions/runs/47439816336/artifacts/15895724508
No physical OBS, target PC, actual private artwork installation using the new helper, independent security penetration test, exhaustive accessibility audit or signing. No separate post-download checksum verification in this pass.

## Install and rehearse
1. Export any unpublished draft and OBS recovery from the old version. Close the server and back up existing data.
2. Extract the Windows x64 portable ZIP, verify SHA256SUMS.txt and run standalone/Start-KappaDex.cmd. Keep the console open.
3. Install authorized artwork separately using Install-Artwork.cmd; reload in Artwork. Never overwrite an existing library automatically.
4. Use Setup, confirm health and artwork status, and configure a private OBS recording with actual gameplay and facecam. Publish a draft and test alignment, explicit restoration, recording, reconnect and backup.
5. Close OBS recording and press Ctrl+C in KappaDex. Run Backup-Data.cmd. Export browser drafts and OBS recovery separately.

## Final acceptance gates
- Successful actual launch and authorized sprite-pack installation on the creator PC.
- Correct 1920 × 1080 transparent overlay and prominent facecam in actual OBS.
- Private recording with publish, party/artwork, scene alignment and restore; no unintended broadcast changes.
- Restart, backup and recovery verification; deliberate conflict behavior.
- Creator usability feedback, manual keyboard/screen-reader and focused security review; resolve critical defects.
- Final release notes, license review for public distribution, verified artifact and rollback guidance.

## Rollback
Stop KappaDex, preserve the current data folder and export draft/recovery. Use verified 0.7.0 package in a separate directory. Do not run old and new servers against the same data. See WINDOWS.md for crash-lock handling. Source builds require supported Node.js. Unsigned portable x64 preview, not a final release.

## Easier setup
Use the native Windows setup when available. The public installer excludes artwork. A separately assembled private installer can include the approved v0.2 artwork ZIP without public redistribution; see installer/README.md. The installer preserves existing project data and libraries. Physical setup/OBS acceptance still required.

## Public Beta 1 · 2026-12-20

The maintainer approved the exact Windows Studio installer following a successful physical test. Distribution tag: `v1.0.0-beta.1` (GitHub pre-release). The embedded app is still `1.0.0-rc.2`; the installer was promoted unchanged, not rebuilt. Application source: `84801f7e278fceb3e4499479e368b5765aaa2edb`, tree `b24b8327bd57fc9d6c6241c81e5b9594ee60c74d`. SHA-256: `bd38dfa46e0f1c1f7dca2a071ad2299e2823f935f3747231d8fd7fe73ff510f8`.

The indexed audio path passed an isolated 121-second RTMP regression with a 560 ms maximum delivery gap and no missing PCM frames. Studio and Lite browser checks covered shared artwork, catch effects and the Program output. This is public beta, not a final release or certification for all hardware. The installer is unsigned and does not bundle Pokémon game artwork.
