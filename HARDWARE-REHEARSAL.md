# KappaDex physical acceptance — UI 08E
Status: **NOT RUN**. Procedure revision 1, 2026-12-12 ET. Owner: creator/operator; evidence reviewer: GreenKappa Labs.
Use a disposable rehearsal adventure, not the production save. The source baseline is 3c92aa4 (UI 08D integrated); record the actual installed artifact, checksum, application/frontend version and commit when executing. No credentials, private art, raw saves or personal device IDs in public issues.

## Preconditions
- Export current draft/project and private artwork separately. Stop KappaDex before offline Backup-Data.cmd. Confirm manifest and backup location. Keep previous working installer separately; never overwrite the only saved copy.
- Verify the exact downloaded artifact checksum, install into a separate version directory where supported, and confirm editor/program build and revision agreement in Output diagnostics. No bypass of Windows restrictions.
- Choose actual intended production edition (Windows Studio/native, Desktop with OBS, or browser Lite). Mark inapplicable cases N/A with rationale; N/A does not qualify another edition.
- Record OS/build, CPU/GPU/RAM, capture-card model, driver, browser/OBS version, display resolution, target capture mode, encoder/preset and intended audio routing. Do not include serial numbers or credentials.
- Close competing capture apps unless intentionally testing coexistence. Use a private local recording first. Never start a public Twitch broadcast as part of this procedure.

## Execution gates
| ID | Operator action | Proposed acceptance criterion | Evidence |
|---|---|---|---|
| HW-01 | Launch installed build; open Play and program receiver | Correct edition/build; matching published revision; no startup error | sanitized diagnostics and screenshot |
| HW-02 | Connect intended HDMI/card at 1080p60 or declared supported mode; inspect game-only and composition | Correct chosen source; actual resolution/settings reported; no unsolicited alternate source; acceptable stable picture | input settings, 60s clip |
| HW-03 | Connect camera and microphone; set gain; check game audio separately | Each intended source audible once; no feedback, clipping or unauthorized audio | local recording and operator observation |
| HW-04 | Record 60 seconds of known flash/click source or clap visible on camera | Decode file and measure lip-sync/flash-click offset at start/end; proposed absolute offset <=100 ms and drift <=50 ms/min | recording metadata and timestamp measurements |
| HW-05 | Capture, fill party, store seventh, swap, level up, faint/recover; publish | Seven unique identities, correct party/PC, effects ordered, no duplicate acquisition, private journal absent on-air | before/after private state locally; sanitized screenshot/notes |
| HW-06 | Unplug mic then game source; reconnect selected card | Surviving source stays active; no unintended publication; only authorized exact-device retry; manual recovery possible | timings and diagnostic snapshots |
| HW-07 | Switch holding/intermission and return; reload output | Correct audio suppression/resume and receiver handshake; no stale effects | local recording and diagnostics |
| HW-08 | Record intended preset 10 min; inspect resulting file | Decodes audio/video through end; no encoder failure; proposed encoder/OBS drops <1% where measured; report observed capture/encode rate separately | encoder/OBS stats, file metadata |
| HW-09 | Operate representative session for >=120 min with actions every 5 min | No crash, missing identities, unintended stream, persistent audio fault or unbounded memory growth; record baseline and 15-min samples | evidence worksheet |
| HW-10 | Close normally, restart, verify saved state; offline backup and restore into isolated test folder | Published/draft expectations met; manifest digest and recovered state verified; original retained | hash and recovery notes |
| HW-11 | Optional explicit operator-authorized OBS/Twitch bandwidth test | Only after local acceptance; inspect actual service health; never use public stream as automatic test | redacted OBS/Twitch Inspector evidence |
| HW-12 | Separate disposable-project unexpected process termination | Recover latest acknowledged publication; retain recoverable draft; no automatic deletion of lock or saved data | exact failure method and outcome |

Thresholds are proposed qualification targets, not measured product guarantees. A missed target must be documented and resolved or explicitly scoped out before release promotion.
Browser video playback counters are cumulative per video element and can reset on replacement/reload. Capture settings are not observed throughput. Browser counters are not encoder dropped frames, network losses, end-to-end latency, or A/V sync measurements. Record unavailable as UNKNOWN, never zero.

## Measurements
For HW-04, the optional offline calibration analyzer is `node desktop/tests/av-sync-analyzer.cjs RECORDING [x y width height]` (Node 22 and local FFmpeg/ffprobe on PATH). Use a disposable finalized MKV/MP4/WebM, known duration <=120s, <=2 GiB, one or two audio channels and a quiet calibrated dark/bright region and short click at each reference event. Coordinates are decoded-video pixels (not window coordinates). Positive offset means audio follows video. JSON reports event timestamps, signed offsets, end-to-start drift and maximum video-frame interval; inconclusive matching exits 3, input/decoder failure exits 1. The tool does not determine PASS or capture/transmit/alter footage. Record source calibration, timestamp and frame uncertainty, artifact and test conditions; manually review evidence against existing proposed criteria. Local Linux synthetic fixtures passed; real Windows execution and operator acceptance remain outstanding.

At t=0, 15, 30, 45, 60, 75, 90, 105, 120 minutes: elapsed, editor/program revision, app processes' CPU and RAM (include renderer/encoder; identify units and process scope), GPU engine/load if available, capture mode, playback counters, OBS/encoder stats, audio status, free disk, incidents. Record raw counters and deltas only within the same video/encoder lifetime. If a counter resets, mark reset and start another interval. Compare local recording start and end; document exact test equipment and measurement uncertainty.

## Stop conditions and recovery
Stop the rehearsal safely on sustained encoder failure, disk-space warning, unexpected public output, overheating, or loss of project integrity. Save/export if possible; do not discard pending acquisitions or overwrite recovery files. Stop recording through the operator UI and preserve recoverable partial media. If server restart fails on a writer lock, confirm all processes are stopped and follow WINDOWS.md; do not remove an ambiguous lock. Restore only to a separate test folder until verified. Never restore over the only live adventure.

## Evidence record
Use HARDWARE-REHEARSAL-RESULTS.md as a blank template; copy it locally per test. Keep private evidence outside the public repository. For each gate use PASS, FAIL, BLOCKED, NOT RUN or justified N/A. Release approval requires the reviewer to inspect the actual evidence and record unresolved defects. UI 08F is not final approval until applicable physical gates pass.
