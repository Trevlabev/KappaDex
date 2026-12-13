## KD-11C historical Adventure evidence — integrated 2026-12-12 ET (CI 2026-12-13 UTC)
[CONFIRMED] App main 4b8dcb67972f71e6edc760bf762137b392b82d87, tree dd7f8d26ec4e64b9eb1202c6988492ccc7cd4482, frontend kd11c-20261212.1, version 1.0.0-rc.2. Private, read-only historical membership evidence after a selected event in stored (deduplicated) order; no complete lineup or slots claimed, missing/manual transitions unknown, >6 evidence flagged, malformed swap clears evidence, repeated/conflicting IDs excluded from timeline and capture totals. Encounter outcome counts by recorded area and species, separate acquisition counts and private recap statistics; existing location form retention unchanged, historical method/individual associations absent. No schema, persistence or public output changes; advanced Nuzlocke analytics remain deferred. Six new focused tests, 166/166 Linux local runtime, zero failures/skips; Lite state/extended-session/recovery/derivation passed, 60 generated files, zero drift. Ten changed Git blobs matched local tests, PR #19 exact merge test tree d339ae91daf656831fce8dffa7568334364d42bd matched candidate. Existing qualification branch proven ancestor, reused without new branch/force, fast-forward main after [static 49060978530](https://github.com/Trevlabev/KappaDex/actions/runs/49060978530), [Lite 49060978481](https://github.com/Trevlabev/KappaDex/actions/runs/49060978481), [runtime 49060978579](https://github.com/Trevlabev/KappaDex/actions/runs/49060978579) passed including both browsers, Windows runtime, source, portable, setup, loopback HTTPS relay. Main static 49061283653, Lite 49061283630, Studio 49061283634, runtime 49061283727 all completed successfully. PR 19 marked merged. [Pages 49061282522](https://github.com/Trevlabev/KappaDex/actions/runs/49061282522) reports deployment ID 4b8dcb67972f71e6edc760bf762137b392b82d87 success at 2026-12-13T03:24:24Z, environment http://kappadex.site/. Downloaded Pages artifact 16654330047 outer SHA256 ca5e48f54fd0bb9e9cf810984f2e8ed6d87b095e091dc2b5a60cba3306657acf matched, six files lite/index.html, overlay.html, shared/model.mjs, app.mjs, diagnostics.mjs, platform.mjs exactly matched local candidate, marker confirmed, no Twitch server/panel module in Lite. Direct custom-domain fetch denied; actual served identity/CDN smoke UNKNOWN. Main Studio/package artifacts produced but not independently downloaded for this increment. Physical, final release, signing, rights and public download designation remain open. Previous KD-09B2 postmerge runtime 49059562847 and Studio 49059562764 completed successfully, no real account connection.
[CONFIRMED] KD-09B3a local candidate: desktop-only operator chat controls, explicit start/stop/snapshot, text-only DOM, bounded local hide suppression, authorization loss and late response cancellation, failure clears visible text, no actual Twitch account or message. Six new runtime tests; 172/172 Linux local runtime and Lite state/sync passed. Patch KappaDex-KD-09B3a.patch SHA256 6cb8e8755935392ccab09038925ee25f30b482679b253c78ba117ec0a163d239. Not yet integrated at this checkpoint. Official Twitch chat reference https://dev.twitch.tv/docs/eventsub/reference/chat confirms `channel.chat.message_delete`, `channel.chat.clear` and `channel.chat.clear_user_messages` are separate subscriptions under user:read:chat; current shared-chat exclusion (is_source_only null outside shared chat) is consistent with documented non-shared payload. Local hide is not Twitch moderation. Provider deletion/clear sync and public widget remain gated until separately qualified. Existing manual polls unchanged. Next qualify B3a with mock browser assertions, then B3b multi-subscription moderation sync, explicit public widget consent, and KD-11D persistent sessions. No public stream, new dependencies, installer change or final promotion.

## KD-09B2 activation integrated; KD-11A/B qualification closure — 2026-12-12 ET (CI 2026-12-13 UTC)
[CONFIRMED] App main commit face3d9ba012e07eca290a905db7bf9e2962b58b, tree 2f0e8ffd2a1e2bf9353e85e6b3b916f5346127ea. [PR 18](https://github.com/Trevlabev/KappaDex/pull/18) exact test merge fd434274e19f16909f917d04510360195a551731 has same tree. Existing UI08E qualification branch reused by nonforced fast-forward, no new branch, no unique work removed. Seven changed paths, six runtime/test blobs matched local combined candidate, portable manifest amended in exact workflow context. [Pre-merge runtime 49059291809](https://github.com/Trevlabev/KappaDex/actions/runs/49059291809) all seven jobs passed: Linux 160/160, Windows 158 passed of 160, 2 skips (real WebM loopback and hosted FFmpeg conversion unavailable on Windows host), 0 failures; browser, HTTPS relay, source, portable, setup. Main fast-forward and PR merged confirmed. Candidate portable artifact 16653346020 outer SHA256 17a6bd989e76a7aeed885819c013caf5babb1de36477f283e1d3e06e72afc27c; inner ZIP c367911df345dd17fb97fe72aa17293994a19ef4ade61dc37b29b5f09fcc28f7 matched manifest/test merge. Eight runtime paths matched after Windows CRLF normalization and all four required new modules present. Main exact-app CI at inspection: KappaDex Studio Windows EXE [49059562764](https://github.com/Trevlabev/KappaDex/actions/runs/49059562764): in_progress; KappaDex local runtime [49059562847](https://github.com/Trevlabev/KappaDex/actions/runs/49059562847): in_progress. No live OAuth connection or actual chat received, no operator panel yet, no OBS/Twitch broadcast or new dependencies. Existing frontend marker kd11b-20261212.1 and Lite output unchanged, no shared application code or docs site change in this server increment. [Pages 49059561463](https://github.com/Trevlabev/KappaDex/actions/runs/49059561463) reports successful deployment ID face3d9ba012e07eca290a905db7bf9e2962b58b at 2026-12-13T03:04:23Z, environment URL http://kappadex.site/. Prior KD-11A/B Pages artifact independently matched; new server-only deployment's site tree unchanged, no new artifact download claimed. Custom domain direct browser/web fetch blocked; served identity/CDN smoke unknown. No final installer designation or host change.
[CONFIRMED] KD-11A/B integrated 7447f26: main static 49058965968, Lite 49058965883, runtime 49058965852, Studio 49058965952 all completed successfully. Main portable 16652872111 outer SHA256 178bc4d790e70609860a0898b00b2099f79322d63a77464d99d369df19e18644; inner ZIP 67b077f400cf9d90956851218fed828872df0dc32ed25163604623907e5714cd matched manifest, five runtime paths matched after CRLF normalization. Studio setup artifact 16653042236 outer SHA256 c95d6ba3711c0921966ce84c6ea5241a1ec6b35e0d74424d4efc036106e838af; inner EXE d5241a9d06551e25a1fee958f7ed3b5bcdbd33dafbf351cfa1cfe71542ecbb3b matched SHA256SUMS; embedded Studio application ZIP 42f7889b97ffa1fe96bf7c8453c5df5198b06ade963ae2be463676dbb94fa358 matched footer and manifest (manifest is application ZIP, not EXE digest), zero artwork bytes, ZIP CRC valid and five runtime paths matched after CRLF normalization. These are prior Adventure build artifacts, not B2 main build. No creator-PC physical acceptance, signing or redistribution approval claimed. Next KD-09B3 private moderated chat panel and KD-11C historical timeline, using existing qualification ref only when necessary; verify exact main workflow, provider and served build each increment.

## KD-11A/B main integration and Lite publication — 2026-12-12 ET
[CONFIRMED] Application commit `7447f26c81db6ce6b21b41f67a8c4e661734bd4a`, tree `b30eebf6a4783ae5bb3876c51744b3a7ff042df7`, frontend `kd11b-20261212.1`, version 1.0.0-rc.2. [PR 17](https://github.com/Trevlabev/KappaDex/pull/17) validated the exact candidate tree (test merge a7367bb4f27b63b613dcd19db8fb7e76d8c0dacb); existing UI08E branch was proven an ancestor of main with zero unique commits and fast-forwarded for prequalification only, no new branch or force. All 15 changed blobs matched locally tested patches, 153/153 Linux runtime and Lite state/sync. Pre-merge [static 49058703091](https://github.com/Trevlabev/KappaDex/actions/runs/49058703091), [Lite 49058703015](https://github.com/Trevlabev/KappaDex/actions/runs/49058703015), [runtime 49058703088](https://github.com/Trevlabev/KappaDex/actions/runs/49058703088) passed, including Desktop and Lite browser, Linux/Windows runtime, HTTPS relay, source, Windows portable and setup. Main fast-forward with expected HEAD confirmed; PR marked merged. Candidate source artifact 16653205125 outer SHA256 9736c97c4e908d2d32b1d73cf14e9e76e61426811517eb0e0ae73f999d300970 and inner source ZIP a55f3b8458172358e48838a2e581e5e3193000328bb19ed9b528764ae981a570 matched manifest; nine changed standalone paths matched tested files. Candidate portable/setup CI passed; those inner binaries not independently downloaded in this increment.
[CONFIRMED] [Pages build/deployment 49058964509](https://github.com/Trevlabev/KappaDex/actions/runs/49058964509) successful; deploy log ID 7447f26c81db6ce6b21b41f67a8c4e661734bd4a, environment URL http://kappadex.site/, reported success at 2026-12-13T02:57:32Z. Downloaded Pages artifact 16652233915 outer SHA256 c2c75883141bcd2027fd788cbdebec74e11af6c2206b5badd68cae9b78a2f4f9 verified; six files lite/index.html, lite/overlay.html, shared/app.mjs, model.mjs, platform.mjs, diagnostics.mjs exactly match candidate including marker. Main static 49058965968 and Lite 49058965883 passed; main runtime 49058965852 and Studio 49058965952 running at inspection. Custom-domain direct fetch denied in available web/browser tools (including extension host permission); CDN/Cloudflare identity and served user smoke remain UNKNOWN, not a failed deployment. No new provider, private save, installer designation, broadcast or final release. Physical and asset gates remain open.
[CONFIRMED] KD-09B2 activation patch reconciled against KD-11A/B: conflict resolved by preserving ArchiveCapacityError import and server 422, adding independent OAuth lifecycle and chat endpoints. Node 22.16.0 Linux 160/160 runtime, zero failures/skips; rebased patch SHA256 a90eb7eb2250fd6c4e674f6bbbd19d14a207c59b3bc014f9bc12e1acdcaeb349, server blob 75656dc1454156dad3042be7bf57d589c28b0b82. No actual account, broadcast or network tests to Twitch. Next qualification via same existing PR path, then KD-09B3/KD-11C. Current runtime/Studio CI must be checked before subsequent integration. Historical candidate-only status below is superseded for KD-11A/B.

## KD-11B — Living Dex and biography candidate, 2026-12-12 ET
[CONFIRMED] Implemented against the KD-11A candidate, itself based on the current inactive B2a application source. Derived private livingDex and pokemonBiography selectors in canonical model, existing archive and individual inspector integration, search across recorded names/forms/shiny evidence, initial 100 entries with explicit Show more, historical species and evolution evidence, separate encounter and acquisition counts, present placement/form, first recorded acquisition and direct/related event counts. Repeated identical IDs deduplicated and conflicting IDs excluded from derived views, without altering source events. Private recap discovery count uses same derivation. Existing recorded labels are not guaranteed species IDs; no canonical catalog denominator, no inferred past form/nickname/item or individual encounter link, no schema migration, no public projection or effect change. Historical snapshot fields absent cannot be recovered. Full completion, item history and challenge-specific individual associations remain partial.
Evidence: Node 22.16.0 Linux 153/153 runtime tests (145 KD-11A baseline + 8 new), zero failures/skips; fresh patch replay 8/8 focused, existing Lite state and 48-publication extended session, KD-11A recovery and shared Dex/biography assertions passed. Canonical sync script generated 60 files; drift 0. Syntax checks and diff whitespace/reverse-apply checks passed. Desktop and Lite browser smoke assertions added, syntax checked only; browser restriction from B2/11A remains unresolved. Windows/browser/publication gates not run for this candidate. Patch `KappaDex-KD-11B.patch` SHA-256 `164e7e50fd78ae183b6d1d87a6505f166deb45a8fc18dac2e1ba2f063a5b9fd2`; apply AFTER KD-11A, not independently onto main. Activation B2 patch overlaps KD-11A server; reconcile before combining. Candidate frontend marker kd11b-20261212.1 not published. No app files integrated in this documentation increment. Main remains canonical; latest docs-only Pages run 49055282598 successful at d1634eb, not proof of custom-domain served identity. Next: qualify and reconcile candidate chain in existing browser/Windows gates, advance independent KD-11C historical timeline and evidence-led encounter derivation without inventing historical slots. No branch, paid dependency, real account access, public broadcast, installer designation change or final promotion.

## KD-09B2a CI closure and independently tested candidates — 2026-12-12 ET
[CONFIRMED] Inactive protocol foundation commit e3417d5ee82e943c1aa0c74e3a210493f058d779: [runtime 49054693493](https://github.com/Trevlabev/KappaDex/actions/runs/49054693493), [Studio 49054693540](https://github.com/Trevlabev/KappaDex/actions/runs/49054693540), [Pages 49054692279](https://github.com/Trevlabev/KappaDex/actions/runs/49054692279) all completed successfully. UI08E frontend unchanged; served custom-domain identity still unknown.
- KD-09B2 activation: private server endpoints, explicit start/stop/snapshot, OAuth cancellation generation, request abort, shutdown cleanup, four additional portable runtime modules. Candidate patch `KappaDex-KD-09B2-activation.patch` SHA-256 `6bd13e75eb061f1354f38d9b52d0a25f3f6850af1982d7465030de899fb48a1b`. Isolated Node 22.16.0 Linux 146/146 passed, 0 skipped/failed; patch reverse-check passed. Packaging hunk based on exact current workflow context; Windows packaging execution for activation not run. Browser navigation blocked by administrator; do not activate or promote until required gate runs. Existing session and server remain unchanged on main. No live account access.
- KD-11A candidate: explicit capacity rejection (existing 100 journal and 300 encounter limits unchanged), private raw draft recovery export and block on invalid Desktop draft, explicit 422 for oversized server state, Lite recovery-state reporting. Preserve prior files/revision and private projection. Patch `KappaDex-KD-11A.patch` SHA-256 `140d92d74e7d62b69f27f8685e9c54b2d57a9d001691c6d9039b256a7feac229`. Six new runtime tests; independent source reconstruction on B2a baseline: Node 22.16.0 Linux 145/145 passed, 0 skipped/failed, exact verified sync script generated 60 files, zero drift, existing Lite state test plus extended session and new capacity/recovery assertions passed. Patch reverse-check and diff whitespace check passed. This is not a full checked-out repository or real browser/Windows test; current shared-source patch not integrated. Candidate frontend marker kd11a-20261212.1 not published. Existing malformed non-capacity inputs not comprehensively audited. Preserve raw data; do not automatically delete or reset. Existing normalizer previously sliced the two collections, so historical loss cannot be reconstructed from current data.
- Both candidates are independent against the same application baseline; server.mjs overlaps. Rebase and rerun after integrating either; do not blindly combine patches. Candidate files and logs are preserved in the development conversation, not new parallel source trees in Git. Next gate: execute existing Desktop/Lite browser and packaging checks in a capable authorized environment, integrate narrowly under main-first, verify exact CI and served identity. Independent work may continue on Link feasibility, asset review and isolated Adventure read-only derivations. No branch, provider change, public installer replacement, paid service or final promotion.

## KD-09B2a — inactive protocol foundation, 2026-12-12 ET
[CONFIRMED] Integrate the five files from the previously tested KD-09B2 patch (Git blob identities matched fresh local recheck). Fresh UI08E source archive plus B1 and B2 patches: Node 22.16.0 Linux 139/139 passed, zero failed/skipped. Active server and OAuth session are unchanged from main; no shared frontend, no new runtime import, no account or real connection, no new dependencies. B2 activation candidate separately tested 146/146 runtime; Chromium navigation to localhost blocked by environment administrator (ERR_BLOCKED_BY_ADMINISTRATOR), not a product failure or a pass. Hold active OAuth/server/HTTP and portable manifest changes until required prepromotion browser gate can run. No new branch, no alternate pipeline, no installer or final promotion. Existing CI will test the inactive foundation after integration; custom domain/physical acceptance remains unverified.

## KD-09B1 CI closure / KD-09B2 local candidate — 2026-12-12 ET
[CONFIRMED] Main application source checkpoint `95bede5883ca74f5a96b112383d56a605e580462`: [runtime 49053119933](https://github.com/Trevlabev/KappaDex/actions/runs/49053119933), [Studio packaging 49053120009](https://github.com/Trevlabev/KappaDex/actions/runs/49053120009), and [Pages deployment 49053118766](https://github.com/Trevlabev/KappaDex/actions/runs/49053118766) all completed successfully. No shared frontend change, no served custom-domain identity or physical acceptance claim. KD-09B2 local candidate adds transport lifecycle, injected WebSocket/HTTP adapter, session rebind preserving dedupe, bounded retries, keepalive, handover, revocation/expiry cleanup, synchronous authorization before snapshots, and 20 synthetic tests. Node 22.16.0 Linux runtime 139/139 passed, no failures/skips; patch replay on fresh B1 file baseline 28/28 new tests passed; patch SHA-256 `e90733862a0e056843ae61a8ff37908f0918026328313329854d19b501d2701f`. Candidate not integrated: next reapply and verify against main, wire existing private authorization/session with explicit start/stop, same-origin protection and shutdown, update Windows portable manifest, run full affected gates. No actual account/network/OBS activity, no new runtime dependency, no UI or public chat publication. No final promotion.

## KD-09B1 — local qualification, 2026-12-12 ET
KD-09B1: server-side, transport-independent private Twitch chat intake and 8 synthetic tests. Fresh isolated Node 22.16.0 Linux runtime suite 119/119, no skips/failures. Source archive checksum verified and existing session blob matched main. No runtime import, OAuth changes, frontend, public projection, network, new dependencies or actual account use. Studio packaging collects server modules; legacy portable explicit manifest will be extended when the transport is wired. Full Windows/browser/packaging CI pending; no feature or final release promotion. Shared-chat excluded, no moderation/public widget until later gates. Next KD-09B2: mock lifecycle and transport, preserve dedupe during reconnect; separate real account authorization.

## KD-09A — evidence reconciliation, 2026-12-12 ET
[CONFIRMED 2026-12-12 ET] UI08E main application aca44fdfe6bd3fc73ce8eb61ef93ab87c30b6697: static [49049544997](https://github.com/Trevlabev/KappaDex/actions/runs/49049544997), Lite [49049545019](https://github.com/Trevlabev/KappaDex/actions/runs/49049545019), runtime [49049545003](https://github.com/Trevlabev/KappaDex/actions/runs/49049545003), Studio [49049544998](https://github.com/Trevlabev/KappaDex/actions/runs/49049544998) all completed successfully (fresh Actions API read). Additional [GitHub Pages run 49049543707](https://github.com/Trevlabev/KappaDex/actions/runs/49049543707) has successful build/deploy/report jobs for the same SHA; not proof of custom-domain/Cloudflare identity or served editor/receiver smoke. Provider endpoints /pages and /deployments were not available through the connector. Earlier initialization audit recorded independent 111/111 Linux tests and SHA-256 match for Studio setup artifact 16648319913 (inner EXE 1b7a0e459c57bfa2a46b47a9a2b26e078bb12e6ba3e575bb14fad3bf82693f80), portable artifact 16649325451 (inner ZIP e64ceff21472ad0ed6d9db36e3472f6d24a9283ad5847c786b2cb90a74ed24b6), and source artifact 16648696825. These are prior-session measurements, not rerun in this documentation increment. Native hardware, real account, rights, public domain and final release remain open. Existing designated download 15949306860 expires 2027-01-04 UTC; no change authorized.
Documentation-only; no runtime rerun, code change, or physical test in this increment. Inspected six checked-in workflow trigger definitions; static/runtime/Lite/Studio exclude root Markdown changes. Dynamic GitHub Pages deployment may run independently. Prepromotion conflict remains to be resolved for new application changes.

## UI 08F qualification — 2026-12-12 ET
Candidate ad19d39 and integrated aca44fd share exact tree a27600b356c67838a1dde0fc93e360b24e2d529c. Runtime 111/111 Linux, 109 passed and 2 skipped of 111 Windows, zero failures; browser, relay, source, portable and setup jobs passed. Candidate Lite/static passed. Main static passed; other main runs ongoing at review. No actual public deployment or hardware acceptance claimed. [Complete evidence and exclusions](RELEASE-QUALIFICATION.md).

## 2026-12-12 ET — UI 08 production-readiness checkpoint
Canonical integrated baseline: 3c92aa4 (UI 08D). UI 07 and UI 08A–D integrated after candidate CI success. UI 08D candidate workflows: [static](https://github.com/Trevlabev/KappaDex/actions/runs/49048725862), [Lite](https://github.com/Trevlabev/KappaDex/actions/runs/49048725878), [runtime](https://github.com/Trevlabev/KappaDex/actions/runs/49048725902). UI 08E candidate adds read-only video-element playback counters and a physical acceptance procedure; validation pending at authoring. No physical hardware, public deployment or release promotion claimed. See HARDWARE-REHEARSAL.md and HARDWARE-REHEARSAL-RESULTS.md.

Motion package browser acceptance now uses the existing synthetic decodable WebM both directly and inside a deflated ZIP, checks source/clip receipts against Node SHA-256, reads server bytes back, previews and removes. Actual approved artwork remains unavailable. Results pending.

## RC3 asset intake validation — 2026-12-11
Baseline 3cb5cf9: 76/76 runtime, all applicable CI passed. Native run 48798285562 verifies actual checkout launchers and installed synthetic main control room recording workflow. New ZIP reader synthetic stored/deflated, path and CRC rejection tests added. Original approved files not recovered; no original visual acceptance or new CI result claimed.

## End-to-end control-room gate — 2026-12-11
The installed Windows test is expanded to simulate a single labelled HDMI capture device and a paired audio group through the real main-window Connect & Play controls, open Program output through main Record, stop from the editor, confirm saved status, decode H.264/AAC and continue existing MP4/recovery/local-FLV checks. Synthetic only; no real card or Twitch account. Added actual codec probe at requested dimensions and CPU fallback for unusable GPU codecs; disk space monitoring while recording. No CI result claimed yet.

## 2026-12-11 Studio UX increment
Baseline 335420a / generated launcher commit b0463c1: all applicable validation passed (Windows Studio 48720796513, shared 48720796542, root launcher build 48720796516). New source includes unique HDMI matching unit tests, actual checkout UI gate, nonblocking encoder status and main-window record shortcut. Test mode retains isolated data and preloads the encoder for existing native recording checks; real setup network-failure and physical hardware not yet validated. New CI results not assumed.


## Native Windows setup — 2026-12-05
Installer source commit 83f111326adbcf288b16d01ef9acc9ddade74bae. Windows installer CI: https://github.com/Trevlabev/KappaDex/actions/runs/47559677604 — passed Go unit tests, native Windows x64 build, actual silent installer extraction, installed launcher self-check and repeat installation. Public asset-free setup and build stub: https://github.com/Trevlabev/KappaDex/actions/runs/47559677604/artifacts/15949306860. The application remains the verified 1.0.0-rc.1 package; no application code changes. A separate private asset-inclusive executable was assembled locally from that exact Windows stub and the SHA-256 verified v0.2 pack, with no private bytes sent to GitHub. Identical cross-platform installer core tested locally with the actual app and artwork ZIPs: fresh install, repeat install preserving existing library, refusal while server active, runtime health 1,025 species / 7,888 battle/egg variants, exact blind search and three real sprite retrievals. Windows GUI prompts, Start Menu/Desktop shortcuts, Apps & Features uninstall flow and private pack installation on physical Windows remain unverified; public Windows CI used silent/no-shortcuts setup. Setup is unsigned. The private executable is for authorized personal use; do not redistribute publicly without rights review. No actual OBS or creator acceptance yet. See installer/README.md.

# 1.0.0-rc.1 verification — 2026-12-04
Application commit be75f464f4a9f3f22ddb5b7aa3ebc85720e8a44b; storage hardening commit 89f457894dd1305d76e7cf2d09b52eebb61127d8.
Actions: https://github.com/Trevlabev/KappaDex/actions/runs/47439816336 — all five jobs passed.
Linux and Windows: 36/36 runtime tests each, including single-writer exclusion, cross-origin read rejection, offline backup manifest, graceful restart and existing HTTP/SSE/OBS simulation regression.
Chromium: passed keyboard skip navigation, first-run setup, offline reload with draft preserved, reconnection, publishing, profiles, archive, design controls, responsive viewport checks and 549 × 309 composition at 1366 × 768. Synthetic artwork only.
Windows portable: pinned Node.js checksum and runtime version passed; ZIP extracted; actual CMD launcher self-check twice; offline Backup-Data.cmd produced manifest; invalid artwork rejected with expected exit code. Source ZIP also built and validated.
Windows artifact: https://github.com/Trevlabev/KappaDex/actions/runs/47439816336/artifacts/15897550782
Source artifact: https://github.com/Trevlabev/KappaDex/actions/runs/47439816336/artifacts/15895639679
Browser screenshots: https://github.com/Trevlabev/KappaDex/actions/runs/47439816336/artifacts/15895724508
No physical OBS, target PC, actual private artwork installation using the new helper, independent security penetration test, exhaustive accessibility audit or signing. No separate post-download checksum verification in this pass.

# 0.7.0 verification
Application commit d26ce21fcd7791592ac97fa965aedb8be5a9ccb6. First CI run 47434179313: Linux/Windows 35/35, Chromium and source packaging passed; extracted portable launcher succeeded and rejected invalid ZIP, but PowerShell retained expected nonzero code and marked packaging step failed. Corrected harness commit be53f9ca86f6d7c3eee01a5e90fa158a24329d23 requires expected exit code 1 for rejection and returns success only after all assertions. Final run https://github.com/Trevlabev/KappaDex/actions/runs/47434394066: all five jobs passed. Portable x64 Node.js archive matched pinned upstream hash; bundled executable version checked; extracted package launched with actual CMD self-check; invalid ZIP rejected without library creation. Browser tests included setup/diagnostics export and 1366x768 composition bounds; synthetic artwork only. Artifact links: Windows https://github.com/Trevlabev/KappaDex/actions/runs/47434394066/artifacts/15893856326 ; source https://github.com/Trevlabev/KappaDex/actions/runs/47434394066/artifacts/15894347854 ; screenshots https://github.com/Trevlabev/KappaDex/actions/runs/47434394066/artifacts/15894987279. No physical OBS, actual private pack install using new CMD helper, or target-PC test. No separate PGP verification or signing.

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

## Graphite operator revision — 2026-12-10
Candidate commit baca0b5e9e9c95debe78fe91515e79dfebcdc8bf. Static check: shared stylesheet prefix (14,498 characters) unchanged; transparent overlay body declaration retained; no runtime dependencies added. No browser screenshot, physical OBS or installer test performed in this pass. CI and visual acceptance required before merge/repackage.

## Main graphite build — 2026-12-10
Run 48550457752 on fd8d43445330aeaab451043fb3576b1e07cc00e4: windows-runtime, browser-smoke, runtime, package, windows-portable all successful. Portable artifact 16407042593; browser QA artifact 16408333247. Screenshot artifact exists; independent visual review and physical OBS still pending. Native setup was not rebuilt; existing fixed version/checksum cannot safely replace a differently hashed installation.

## Twitch authorization foundation — 2026-12-10
Five synthetic tests covering unconfigured state, rate-limited device polling, no credential exposure, expiration/invalid activation URL, disconnect, wrong-client token rejection. Initial module CI run 48609559675 Linux and Windows runtime jobs successful; integrated application run 48609717136 initially in progress. No live Twitch account, client ID, real network authorization or EventSub testing. No release promotion.


## Product website shell — 2026-12-10
Source-level checks: all original section/script blocks identical, seven scripts parse, all static fragment targets exist, CTA/setup destinations preserved. No browser/device/Cloudflare or physical OBS validation performed. Pre-existing runtime run 48609816828 failed; no claim of resolution. See WEBSITE.md.

Twitch integrated run 48609816828: Linux, Windows runtime, browser-smoke and source package passed; Windows portable failed ERR_MODULE_NOT_FOUND (twitch-session.mjs omitted from copy manifest). Packaging fix 2525ceba5d0ec7abdcab0b82726217c366450b87; configured default 3f461ca6fe21e545ef7ac2c1e8991f5d392ea604. Retest required. No real account authorized.

Overlay increment 1 CI run 48616015027 at commit 93a37862fd86c96a58b847ea2600bf7799e141af: Linux runtime, Windows runtime and Chromium smoke passed; package jobs queued at review. Tests cover opt-in backward compatibility, design roundtrip, replay prevention and actual browser preview/cleanup. Physical OBS effects and performance not verified. External Tabler starter ZIP CRC and SVG XML parsing passed; no runtime import. Kenney ZIP retrieval failed due to network.

Overlay increment 2: CI run 48619709151 at 35778534a19542b430a3b3d45930bb0b32382c0b triggered with synthetic vector sanitizer/geometry/template tests and browser import, search, favorites, placement, undo/redo, draft isolation and published SVG assertions. Pending at initial review. External starter pack generated from CRC-checked ZIP; parsed 8 light SVGs and preserved MIT notice; real pack browser import and physical OBS not verified in this pass.


## Product website increment 02 — 2026-12-10
Equivalent static checks passed on three HTML documents; injected broken-link, duplicate-ID and invalid-JS cases detected. Exact homepage blob retained. Node CLI and live browser/provider checks pending. No runtime acceptance claimed. See WEBSITE.md.


## Website increment 03 — 2026-12-10
Standalone secondary pages /download/, /setup/, /showcase/, /support/ and browser Lite alpha /lite/ implemented. Shared desktop schema/model/renderer snapshots with local storage adapter, six slots, scenes, themes, counters, private journal, local draft/publish and same-browser output. No network or OBS/Twitch integration. In-turn equivalent state/renderer/syntax tests passed; checked-in Node test and live browser/provider verification pending. Homepage and desktop runtime untouched. See LITE.md.


Lite alpha follow-up: broadcast dirty-state comparison uses the same public snapshot as publication, so private journal edits alone do not incorrectly mark the overlay unpublished. Equivalent synthetic assertion passed; browser qualification pending. Homepage and desktop source unchanged.

Vector library run 48619709151 completed all five jobs successfully. Lite downstream initial run 48622612477 superseded by 48622695250; generation and state regression checks completed successfully in both; actual Chromium test pending at initial review. No live provider verification or automatic drift-commit exercise yet.

Verification update: Lite run [48622801116](https://github.com/Trevlabev/KappaDex/actions/runs/48622801116) passed generation, state tests and Chromium regression against combined graphics/effects and publication-state changes; same-profile output, graphics import/edit, celebration, reload and mobile width tested. No drift meant the write path was a no-op. Workflow conflict protection refined at 760c882523c4249bf4e6ec80f0e0c6fa5895e386; run 48623124554 pending at this check. Provider delivery not verified. For every shared change, prefer committing regenerated Lite modules together with canonical sources; automated sync is a recovery mechanism, not a replacement for provider build-time sync.


## Official product hub — 2026-12-10
Equivalent static checks on four changed HTML documents and missing-route/duplicate-ID negative controls passed. New homepage baseline pinned; full Node CLI and provider/browser validation pending. Prior Lite downstream Chromium run 48623124554 passed before this change. No OBS, Twitch, installer or app release acceptance claimed.


## Canonical application recovery — 2026-12-10
Implementation: `1ba31984ad313ab64e8ba3b7f66369456ece5887`. Test correction: `b500d47d07ba715fd957b7bb355ed65f79e521d9`. Baseline: `4f3c76824c1721d05eac4f6484cfad7b7d799643`.
- Desktop and Lite share the canonical shell, graphite CSS, brand assets, app/desk/overlay controllers, model, graphics and effects. `website-tools/sync-lite.mjs` generates 16 browser files; the only substituted behavior module is the browser platform adapter. Desktop-only OBS and Twitch modules are loaded conditionally on desktop, and are not copied into the Lite deployment.
- Browser storage adapter provides state GET/PUT semantics, revision checks, same-origin output events, named project profiles, local file imports and recovery export. Existing schema-1 legacy draft/publication keys are retained; v2 storage uses new keys. Graphics catalog retains its existing key. Corruption or quota failure is reported; legacy raw data is never automatically deleted. Export before clearing site data. The browser has no local filesystem vault, automatic desktop checkpoints, OBS automation, private sprite pack or Twitch connection; it is not a cross-device sync system. Browser quotas still apply. Multi-tab draft conflict protection is not a multi-user collaborative editor.
- Source changes were atomic on main. No marketing homepage, DNS, installer release version/artifact link, private artwork distribution, or other product change. Existing edition-specific browser app/controller and CSS were retired from the deployed directory.
- Verification: [desktop 48629927960](https://github.com/Trevlabev/KappaDex/actions/runs/48629927960) — Linux and Windows runtime, Chromium, source and portable packaging all passed. [Lite 48629926585](https://github.com/Trevlabev/KappaDex/actions/runs/48629926585) — 16 canonical files, zero drift; adapter tests and Chromium parity tests passed. [24 screenshot comparisons](https://github.com/Trevlabev/KappaDex/actions/runs/48629926585/artifacts/16447431423) captured all three workspaces, both editions, 1366×768, 1920×1080, 820×1180, 390×844. Initial run 48629450306 captured the same four viewport sets but failed a test attempting the intentionally hidden mobile inspector toggle; corrected by testing stacked mobile inspector and desktop toggle separately. All first-run screenshots visually inspected; no visual parity claim beyond tested views.
- Commands: `node website-tools/sync-lite.mjs --write`, `node website-tools/sync-lite.mjs`, `node website-tools/lite-test.mjs`, from standalone `npm test`, `node tests/browser-smoke.mjs`, `node tests/lite-browser.mjs` with pinned Playwright/Chromium test tooling. GitHub artifact retention is limited.
- Public custom-domain app was observed in an existing browser tab: KappaDex Lite · Control Room, Browser storage ready and three workspaces. Exact provider deployment commit/build settings remain unverified; no authenticated Cloudflare write was performed. For deployment, build from main, repo root, output docs, with `node website-tools/sync-lite.mjs --write && node website-tools/lite-test.mjs`. Generated files are committed together, and workflow detects drift; no force push or extra branch. The automatic write-back path was a no-op (already synchronized).
- Remaining: targeted tests for all individual import/drag/reduced-motion states, raw recovery restoration UX, inherited mobile density and accessibility, provider commit verification, physical OBS and live Twitch testing. Do not label the edition fully release-qualified or promote 1.0.
- Rollback: first export the current v2 draft/project, named profiles and raw recovery data through Lite Setup. Use a forward revert of the application unification changes, preserving unrelated commits; original v1 keys were retained but old editor cannot read newer v2-only edits automatically. Do not clear browser storage or reset main.

## External broadcast graphics acquisition — 2026-12-10
Source baseline 3dbedb2; components.mjs exact Git blob 887998bd15be73aa26e72e5e5d3dcac545645edf. Node v22.16.0: importAssetPack accepted 30/30 entries; componentMarkup emitted matching path counts and 24×24 viewBox for all 30; duplicate ID and invalid markup path controls threw. ZIP integrity test passed. Pack JSON SHA-256 3c64186a9564bfe30a35b0e7fd5a174d4a3f694ecbd355280cfa0f1b7eeffe6e. External upstream assets manually transcribed from retrieved path strings; no automated original-byte comparison or visual/browser test. Full MIT text and upstream blob manifest included. Local environment DNS failed for github.com and kenney.nl; no archive execution, PowerShell syntax/runtime test or binary acquisition claimed. Existing runtime/Lite source unchanged; no fresh runtime CI necessary for this documentation/downloader-only increment. Actual on-device import remains required.

## Bundled graphics implementation — 2026-12-10
Added model tests for 30 licensed unique graphics, combined catalog, duplicate/collision behavior, independent personal quota and fresh catalog; added desktop/Lite browser assertions for built-in availability and adjusted Lite synthetic selection. Exact canonical shared modules committed with downstream copies. Full CI not yet observed; browser, packaging and live deployment not claimed at this checkpoint. Previous baseline remains 8b1ea9b. No private artwork or new executable dependency.

Upstream geometry recheck: all 30 pinned SVGs fetched independently; 29 matched initial source, trophy arc flags corrected directly from upstream, resulting 30/30 path-array matches. Complete embedded license compared against pinned LICENSE text after trimming terminal whitespace. Canonical and generated Lite module updated identically. Full CI remains pending at this checkpoint.

## Curated startup implementation — 2026-12-10
Model test added for default geometry, 16:9 facecam, neutral channel, palette and saved-design round trip. Desktop/Lite browser assertions updated for settings visibility and workflow navigation. Canonical source and generated Lite files changed together. Test execution and live provider acceptance pending; no physical Windows/OBS or private package rebuild claimed. Existing installer unchanged.

## Quick Start / Smart Connect implementation — 2026-12-10
Added browser assertions for initial local library readiness, exact-name preferred sprite assignment, unpublished state, undo, Lite manual quick-add and hidden unsupported integrations. Shared canonical modules mirrored into Lite. New CI results not yet observed; physical OBS, Twitch authorization, live provider, actual Rejuvenation pack and visual creator acceptance remain unverified. Prior curated startup CI passed.

Follow-up adds Desktop browser regression for missing preferred sprite and explicit manual fallback. New-adventure path implemented but not yet specifically exercised; verify named backup and unchanged published output before release. CI pending.

Added Lite browser regression for save-before-reset: original party and journal restored from generated backup, design retained and published output unchanged. Test execution pending on this commit. Quick Start initial commit 8032caf passed Desktop 48635611063, Lite 48635611095 and Pages 48635609536.

## Media Quick Connect implementation
Added mock OBS test for reused camera/global microphone, overlay ordering, no existing input mutation and no output start. Browser tests assert prominent action; full CI and real devices pending. OBS protocol/property names based on upstream OBS WebSocket protocol and Windows DirectShow source. No physical device or live provider verification; no release promotion.

Follow-up coverage: Chromium synthetic devices exercise actual permission-based video/audio, local mute and track cleanup on modal close. Added mock new-camera/default-mic setup and active-output rejection. CI pending; no physical media or OBS claims.

## Stream preparation and mixer
Prior bdcfc44 all workflows passed. Added mock OBS full scene provisioning and scoped mixer tests plus desktop browser modal visibility and Lite capability checks. No new runtime dependencies; current CI pending. No physical OBS, game capture, audio signal or provider deployment claims. Existing native installer unchanged.

Follow-up: explicit connection-only path enables mixer without creating a scene; warns about desktop-wide audio and possible existing-source duplication. Browser modal checks run after existing keyboard skip-link assertion. CI pending.

Added synthetic Lite browser assertions for retained camera after explicit use, re-render continuity, separate output isolation, stop and ordinary close cleanup. Test execution pending. Prior 628dca3 workflows all passed.

Synthetic Lite browser regression extends camera lifecycle with simulated display sharing, live media popup camera/game, opt-in mixed audio, muted output default and cleanup. CI pending. Browser screen picker/audio support and physical devices unverified.

Media 02 follow-up: retain old capture end handling when a replacement picker is canceled, accept same-origin clean-URL overlay redirect only with exact session fragment, clear audio enable on disconnect, and expose visible development build marker. CI pending.

Validation update: f21f77d Lite synthetic media regression (48640559057) and Pages (48640553747) passed; Linux/Windows runtime passed but Desktop browser-smoke (48640558961) failed the existing 1366×768 composition size/visibility assertion. The new mixer occupied the left preview column; moved it into scrollable inspector and retained original assertion. Revalidation pending; package was skipped on failed run.

Added schema-1 migration test and Lite browser holding-scene selection, media exclusion and muted output regression. CI pending. Physical capture/OBS and provider delivery not verified.

Media 03 initial Lite state test failed on synthetic renderer fixture lacking dataset; fixed fixture. Added explicit audio-enable assertion before holding and disabled resume assertion after. Corrected game preview track replacement and microphone-only activation. CI pending; not physical acceptance.


## Website QA — 2026-12-10
At 7510e0666b0a7d9142199e1a6ae4f965ebd33163 expanded in-turn source checks found zero errors across nine HTML and five local CSS files; one positive and three deliberate missing-target/required-page/CSS negative fixtures passed. Actual new Node CLI and GitHub Actions workflow execution pending at commit. Live deployment not verified.

Schema compatibility, catalog parity and spoiler-safe palette tests added. No actual private artwork used. CI pending.

Party 01 follow-up: synthetic browser folder fixture exercises partial search, explicit shiny, original APNG byte preservation, undo; guard picker palette and stale suggestions. Camera preview defaults to full-frame fit; optional crop for operator preview. Local popup defaults to full-frame fit. CI pending.

Party 01 initial Lite regression failed because legacy CSS hid the artwork panel despite selector support; removed the obsolete artwork-only hiding selectors, keeping OBS/Twitch exclusions. Revalidation pending.

Party 02: a6e5bd9 Desktop/runtime, static QA and Pages passed; Lite regression failed because the platform adapter still disabled Artwork even after CSS correction (run 48647024805, job 149511832086). Removed that disabled state; added explicit no-library fallback regression. Coverage export and fill-missing implementation not yet directly browser-tested. New CI pending.

Party 03 tree audit: 1,025/1,025 base normal and shiny, 1,347/1,351 normal and shiny form records; 1,025 base species with animated-file entries for both palettes; four Koraidon/Miraidon ride variants absent. Tree presence only, not decoded or license clearance. Unit coverage and synthetic browser default shiny and optional local import tests added. CI pending. No private archive access.


## Website v2 — 2026-12-10
Equivalent expanded static checks on five changed pages/CSS and three negative fixtures passed. Preview syntax and absence of storage/media APIs checked. Full CI and actual Chromium/HTTPS delivery pending; no runtime acceptance claimed.

## Pokémon UI intake — 2026-12-10
Local archive integrity checks passed; 71 non-preview PNGs opened as RGBA. Drive listing confirmed all three archive sizes and not-shared state. No remote hash readback, comprehensive visual QA, runtime integration or license clearance. Documentation-only change; see docs/overlay-ecosystem/provenance/POKEMON-UI-ASSETS.md.

Party 03 prior runtime/Lite and static QA succeeded (5292219). Party 04 adds model migration/clamp, catch event gating and Lite browser draft-vs-published vitals/catch/initial reload assertions. CI pending; no real capture or actual deployed browser acceptance. No image packs committed.

Popup font: exact upstream blob verified during import; unmodified font and full OFL bundled. Browser assertion added for computed font family and loaded font. Baseline Lite run 48662821118 failed waiting for catch popup before typography change; subsequent acceptance pending. No live deployment claim.

## Capture popup v2 — 2026-12-10
Four-second transparent procedural capture alert with independent latch token, three shakes, ring, bounded particles, and delayed Pixelify Sans 600 `Caught {name}!` text. No private ball or sparkle assets committed; this is a new original theme-colored procedural approximation of the documented prior effect, not a frame-exact conversion. Dynamic text matches the popup raster library style without importing 10,274 PNGs. Canonical-stage placement prefers upper-right gameplay, tests alternate positions and empty regions, uses compact graphic-rail fallback when no safe full zone exists, and omits alert if no safe region. Camera/chat/party protected; holding output suppressed. Reduced motion shows static text. Explicit publish remains required. Corrected first Lite legacy migration publication event gate and test server TTF MIME. Tests added; new CI pending.

## Motion 01 — 2026-12-10
Animation & Popups settings: nine named event types, per-event enable/color/duration (2–6 s)/size (75–125%)/particle count (0–20)/preferred safe gameplay anchor, private composition preview, stop and reset. Schema-1 compatible design export; legacy catchEvent preserved with optional kind. Live composer selects a party species or typed name, queues one explicit event per publish (latest selection; cancel supported). Published output FIFO holds up to five waiting events, no overlapping named alerts; clears on holding/scene changes, disconnect or disable. Original procedural capture token and distinct event glyphs, dynamic Pixelify Sans, no private artwork or sound. Other events are manually triggered, not game detection; no local asset import yet. Previous capture baseline 2a26dd9 all four CI workflows passed. New unit/browser tests added; pending new CI and live verification.


## Adventure Studio 1.1 — 2026-12-10
Follow-up to user review of deployed Lite: refine operator hierarchy, reduce competing header action emphasis, distinguish panels and party states, use original functional icons, shorten capture labels with accessible names, keep build information available. Canonical source and generated Lite shell/style updated together. No runtime state, renderer, capture, published output, storage or broadcast theme modifications. Control ID inventory and generated paths checked; full browser/runtime CI and visual acceptance pending.

## Party 05 — Projected Party
Party 05 — Projected Party (2026-12-10): integrated into current Adventure Studio shell; shared unboxed sprite roster, shallow arc, holographic bases, nickname-first labels, schematic capture symbols, active-condition codes and neutral unknown HP. Empty slots hidden by default; legacy Classic Cards available. Settings under Layout & style persist in schema-1 decor/design exports. Same-structure stage reconciliation preserves attached unchanged projected sprite nodes during routine updates. Native animated image playback is not forcibly paused; fainted strips stop and artwork is subdued. No private artwork, type metadata, new audio or automatic event triggers added. Existing scene geometry retained. Model and browser regression assertions added; CI and live validation pending.

Party 05 first CI: website static QA passed and downstream synchronization reported zero drift; the Lite string-only render harness failed because its stub lacks ownerDocument. Restored the string-only rendering fallback; follow-up CI pending. No change to browser reconciliation.


## Publication recovery and Emerald Signal output (2026-12-10)
Connected user session showed `Live changed · export or reload draft`: editor contained current draft and output older publication. Implemented explicit conflict resolution against fresh revision, visible Save draft / Publish output / Saved projects controls, clear output status, lined Jade/teal empty capture surfaces in Lite, transparent OBS mode preserved. Prior CI log inspection: Lite browser failed Pixelify Sans assertion (restored in 4cb5465); Desktop failed missing-decor migration comparing new Emerald defaults to legacy fallback (fixed to use chosen style's defaults only when whole decor absent). Added browser coverage for save without publish, cancel/confirm conflict, clean republish, fresh default filled output and transparent output, and model coverage for placeholder opt-in. This is an integrated G10/G11 reliability increment, not completion of Adventure/PC/Motion roadmap. CI and physical OBS/custom-domain validation pending.


## RC2 — 2026-12-10 ET
Source 005b7e6d043da69d6e2b85c154feaff2b91ec41a. Desktop workflow https://github.com/Trevlabev/KappaDex/actions/runs/48699138786 — all six jobs passed, including 69/69 runtime tests on Linux and Windows, actual Chromium PC deposit/withdraw/inspect/history flow, extracted portable validation and native installer. Lite https://github.com/Trevlabev/KappaDex/actions/runs/48699138801 — generated 25 canonical files, drift 0, state/browser tests passed. Native installer CI validated same-run manifest/checksum, verify-only, silent installation, launcher twice, repeat setup, locked-data refusal, uninstall and preservation of synthetic prior application/data/library. Setup artifact https://github.com/Trevlabev/KappaDex/actions/runs/48699138786/artifacts/16480851972; SHA-256 executable 4a8e4762dde3d25e37ac2bc0ab73db93c2c465a18ec411881e2b529513de1520. Matched portable https://github.com/Trevlabev/KappaDex/actions/runs/48699138786/artifacts/16480113942. Artifacts expire 2027-01-10 UTC. Generated frontend sync is subsequent; physical GUI/OBS/private artwork unverified. Main unchanged.


## 2026-12-11 — Adventure PC reconciliation and startup repair
Canonical main already implements the Adventure/Motion storage and PC UI, superseding the older draft PR #4's incompatible optional adventureStorage structure; do not merge that older schema. Prior branch retained. Base 2589462 runtime Linux/Windows passed; Desktop browser and Lite parity failed during Desktop startup, and native checkout startup timed out. Found missing /motion-package.mjs server allowlist entry for desk.mjs static import; added route and real HTTP regression. Hardened pending capture validation to reject malformed, duplicate and overflowing records instead of silently discarding; modal revalidates slot identity and capacity before placement, disables confirmation when no destination, and quick-add clears staged input to prevent accidental duplicate captures. Canonical shared copies synchronized. New CI required; no installer promotion, private asset inclusion or physical acceptance claimed.


## 2026-12-11 — Capture acquisition / placement separation
Baseline c043a42 passed all four workflow runs (48842360961 Desktop, 48842361023 Lite, 48842361012 Studio, 48842360992 static QA). Capture stage now records acquisition with a durable event ID and persists pending placement before queueing an acquisition popup. Explicit Catch & publish or clean-draft auto mode can publish the capture while the party remains unchanged; placement subsequently changes ownership without another capture notification. Legacy pending records without an event ID still record once at placement. Pending identities included in archive count/inspection; cancellation leaves capture pending. Added model and full-party browser regression. Existing procedural fallback and local production ZIP/WebM importer preserved; both connected Capture Effects folders again returned no accessible children. No approved artwork verification or installer promotion. New CI required.


## 2026-12-11 — Acquisition placement visuals
Reused canonical sprite and ball-icon rendering in a destination comparison card, added PC ball icons/HP metadata, included pending Pokémon in discoveries and private recap export, rechecked fast-placement vacancy after acquisition publication, and extended projected roster transitions to occupied/empty slot changes with reduced-motion respect. Full-party browser regression asserts outgoing identity preview. No new artwork or runtime dependency. Final validation required.


## 2026-12-11 — Multi-box PC and unified Adventure timeline
Baseline 5595060 passed all four workflow runs (48845964028 Desktop, 48845963823 Lite, 48845963873 Studio, 48845963852 static QA). Added private schema-1 pcBoxes metadata: 20 named boxes × 25, existing flat PC remains canonical, deterministic legacy placement, explicit deposit to selected box, capacity-neutral swap retains box, move and rename with undo, box/search/status/sort controls. Unified private timeline merges acquisition/progression/storage, journal and encounters, supports category/individual/text filtering, date grouping and incremental rendering. Box metadata included in private recap and excluded from onAir. Model and browser regressions added; CI required. No asset addition, dependency, installer promotion or storage migration outside schema-1.


## 2026-12-11 — Explicit capture box destination
Capture placement now offers a named PC box selector when sending a new capture directly to storage or replacing an occupied party slot. Destination capacity is checked again before confirmation; the pure placement transaction rejects full target boxes without losing the pending capture. Existing automatic first-available allocation remains for legacy callers. Model and full-party browser regressions extended. Shared Desktop/Lite synchronized; final CI required.


## 2026-12-11 — Published event monitoring in control-room preview
Baseline 4bcd684 passed all four workflows (48848940388 Desktop, 48848940351 Lite, 48848940426 Studio, 48848940389 static QA). Control room mirrors authorized named popup batches and shiny-counter celebrations using the same event/revision guard and FIFO as output. Successful local PUT and incoming SSE share the observer, initial/reconnect snapshots remain silent; stop affects local preview only. Draft/live selection retained unless draft holding scene prevents display. Draft test preview cannot interrupt a published queue unless explicitly stopped. Event IDs exposed on popup DOM for validation, no private artwork committed. Regressions cover full-party capture before placement in Desktop, Lite named and counter celebrations, and reload silence. Final CI required.


## 2026-12-11 — Adventure Desk capture resilience
User reported Record capture / Catch & publish not working with Shellder. Confirmed source-level blocking path: missing preferred sprite or failed library/artwork lookup aborted capture before persistence; browser failure could also hide fallback control. Acquisition now proceeds with the typed name, exact selected palette/ball/method, and explicit missing-art notice; no normal sprite substituted for shiny. Artwork lookup capped at 4.5 seconds with abort; controls locked during acquisition, feedback moved immediately below actions, capture retained if placement fails. Offline explicit captures may queue locally but only authorized publication emits effects. Publication failure reported separately from recording. New Desktop regressions use missing Shellder and failed library HTTP response; Lite blocks remote sprite requests. Prior preview baseline a347883 passed all four workflows. No change to user files or public asset policy; final CI required.


## 2026-12-11 — Exact species lookup and Desktop catalog parity
User clarified that the Adventure Desk does not visibly look up Pokémon. Source audit confirmed Desktop quick search depended solely on local library, unlike Lite; spoiler-safe mode suppressed broader suggestions. Exact lookup now visibly identifies species and selected-palette art before recording, uses local preferred variant first and pinned public catalog fallback on both editions, and keeps broader suggestions opt-in. Exact catalog matches can record if art fails; unknown names require explicit name-only action (restoring the previously expected workflow). Bounded 4.5 s lookup, local endpoint timeout and short-lived query cache. Desktop CSP permits only the existing pinned sprite provider path, no general external connect permission. Tests cover Shellder shiny remote lookup via controlled fixture, fallback when both sources fail, and Lite offline identity matching. Prior 05eb08c browser tests failed because unknown names bypassed explicit manual entry; restored behavior rather than deleting assertions. Final CI required; no private artwork bundled.


## 2026-12-11 — Hark Starting Soon scene media
Added opt-in, device-local full-scene WebM slot (16 MiB / 180 s), existing private motion store on Desktop and Lite, muted control-room preview, looping published scene playback, no restart on unrelated revisions, removal on scene exit, and native encoder media-element audio routing while holding scenes continue suppressing game/mic. Imported media stays outside project JSON and public repository. Recovered Hark Circuit Pulse and full Signal Rush from direct Drive folder listing, produced private Hark-only 1080p30 66.752s soundtrack candidate, no private bytes committed. Browser synthetic scene regression and HTTP lifecycle tests added; real audio ingest, UI import on target device and OBS audio autoplay remain acceptance gates. Baseline b6489e1 passed all four workflows. New CI required; no installer promotion.


## 2026-12-11 — Starting Soon countdown
Added opt-in, independently timed Starting Soon countdown to Live Command and published composition. Default five minutes; configurable up to 120 minutes, start/resume, pause, reset, hide, explicit Start & publish. Absolute epoch deadline persists across revisions/reload; no per-second state writes; expiry retains holding scene and displays 00:00 / STARTING SHORTLY; no automatic broadcast or scene switch. Countdown remains independent of local loop/soundtrack, above the video, preview draft/live behavior respected. Shared sources synchronized. Added deterministic model, Desktop publish/reload/exit and Lite operator control regressions; new CI required. No installer promoted.


## 2026-12-11 — Starting Soon parity repair
Prior countdown build e3298ed passed all four CI workflows. User reported scene animation/music not working in Lite. Confirmed existing media required per-device install, was disabled by default and preview was always muted. Added Live Command import/enable and audible preview control, auto-enable on verified import, checksum revision on publication, explicit loading/missing/error status, retry on later sync, and output gesture button for blocked audible autoplay. Native recording routes scene music separately; game/mic remain suppressed. Added Lite browser regression exercising actual synthetic video+audio file import, preview sound, published playback/reload and scene exit. Original Hark WebM is verified VP9/Opus stereo (66.766 s, 3,300,327 bytes, SHA-256 f9f8f0d846fe528375842fe038015651671af38eea722ab0c262c34ac2a75865). Private asset remains outside public Git pending distribution clearance; each device/browser needs one import. New CI and physical ingest acceptance required; no release promotion.


## 2026-12-11 — Holding scene media parity
Baseline dbbf796 passed four workflows. Inspected live Lite tab: Starting Soon countdown present, media disabled, no local clip installed. Added separate Be Right Back WebM slot with scene-scoped playback and native audio routing, both-scene ZIP installation, and Lite scene-switch regression. Shared Desktop/Lite files synchronized. Original Glyph Circuit Bloom v1.3 recovered; full Chamber Jazz Electronic track not accessible yet; candidate uses only the existing 22-second soundtrack excerpt. No private assets committed, no installer promotion, no public redistribution clearance assumed. New CI required; physical audio/OBS acceptance outstanding.


## 2026-12-11 — Built-in studio holding presets
Trevor explicitly requested both scenes ship with media by default. Commit 57b9688 adds original GreenKappa Labs Hark / Signal Rush full-track WebM (3300327 bytes, SHA-256 f9f8f0d846fe528375842fe038015651671af38eea722ab0c262c34ac2a75865) and Glyph Circuit Bloom v1.3 / Chamber Jazz excerpt (3180798 bytes, SHA-256 9826376df3dd196245f2356b72e17c94da482d15aa4aa84948ffab7c720ae24e). These are first-party studio assets only; no Pokémon artwork, Drive links or credentials in public source. Binary chunks are a transport workaround and verified on reconstruction; canonical and Lite bytes share identical blob IDs. Versioned schema-1 migration enables both presets for existing saves; explicit future disable survives; local overrides take precedence. Countdown independent, native audio scene-scoped, preview audio optional, browser autoplay gesture fallback. Both generated WebMs archived in secondary Drive GreenKappa Live folder; full Glyph track was not received and remains outstanding. CI runs 48869833303 Lite, 48869833317 Desktop, 48869833332 Studio. No installer promoted or live CDN/physical stream acceptance claimed.


## 2026-12-11 — Glyph landscape and full Double Bass theme
Recovered user-supplied Double Bass Mix (1).wav (159.616 s stereo 48 kHz PCM, SHA-256 5fe7524ff5a481fcde90941703bc364ad223675da732d7cd5d00d8a40311fe6e). Archived original master and landscape derivative in secondary Drive GreenKappa Live; no master overwritten. Reframed original Glyph v1.3 motion in a 1280x720 branded composition with original art preserved, 25 fps, seven 22.8 s cycles, complete track encoded Opus 112 kbps. Final WebM 159.624 s container duration, 7,002,454 bytes, SHA-256 1076623394aa2511abe6752947279bf8d2f7837615c3889906cc3acf57318e18; decoded 3990 video frames and 7982 audio frames; storyboard sampled across manifestation and logo sequence. Built-in BRB replaces the temporary excerpt; local override remains optional, no duplicate label over bundled composition. Starting Soon background and countdown now use studio palette. Previous bundled-media Lite CI failure diagnosed as missing .bin MIME in test HTTP server; repaired and added landscape playback/cleanup tests. Commit c77cb08; new CI 48871776004 Lite, 48871776276 Desktop, 48871776145 EXE, 48871776101 static. Live deployment/physical stream acceptance not yet verified; no installer manually promoted.


## UI Overhaul 01 — 2026-12-11
UI Overhaul 01 candidate static checks: unique source anchors; existing 361 static HTML IDs retained; canonical shell transformation matched existing Lite baseline; identical shared modules generated in candidate; added Desktop/Lite navigation smoke assertions. Runtime/browser/physical tests not executed; no deployment verified.


## UI Overhaul 02 — 2026-12-11
UI Overhaul 02: source anchor and ID-preservation assertions passed; added assertions to both browser suites for Scenes shortcut, visible status, and acquisition labels. New runtime/browser/deployment/physical results pending.


## UI Overhaul 03 — 2026-12-11
81b804b: local runtime workflow Linux/Windows passed; Desktop Chromium smoke failed at browser-smoke.mjs:19:426 (12000ms timeout waiting for preview/stage bounds and 285px minimum at 1366×768). Focused live navigation passed. Lite downstream and static QA passed. See https://github.com/Trevlabev/KappaDex/actions/runs/48896231715. UI Overhaul 03 source correction: minimum 300px preview in desktop viewport, compact command strip, reset stale workspace scroll; existing browser gate not relaxed. Await exact-commit validation.


## Output Reliability 01 — 2026-12-11
UI Overhaul 03 270a1e5: four CI workflows successful (48896690486 local runtime, 48896690453 Lite, 48896690405 Studio, 48896690490 static). Output Reliability 01: exact source anchors checked; canonical/generated modified modules identical. Added Lite synthetic media assertions for node identity across publish, output reload, camera framing parity and authorized audio resume. Existing expectation of forced re-enable after holding is deliberately replaced. Runtime/browser/physical validation of this change pending; same-structure preservation only, not arbitrary scene changes.


## Output Reliability 02 — 2026-12-11
af543ec workflows 48900740202, 48900740315, 48900740194, 48900740218 all passed; Lite logs PASS output media identity on publish, reload handshake and framing parity; PASS authorized audio resumes after holding scene. New 02 regression asserts clean local output retains authorized audio/video, H and Control Room restoration, transparent holding output hides unlock. Source anchors and generated parity checked; new runtime/browser/deployment results pending.


## Output Reliability 03 — 2026-12-11
e0c83d1 exact-commit CI all passed (48901716554 static, 48901716633 Lite, 48901716602 runtime, 48901716515 Studio). New 03 tests cover HTTP 503 recovery without publication and corrupted local IndexedDB override fallback. Source anchor checks and shared parity performed; new browser/runtime/deployed results pending. Warm-up is per document, not a shared cross-window cache.


## OBS-free broadcasting foundation / Reliability 03a — 2026-12-11
8927c6d runs 48902337199, 48902337155, 48902337172 passed; Lite 48902337276 failed at line 43:5466: 1 !== 0, after passing media identity and clean output. Assertion incorrectly counted all video, including intended preloaded BRB. Replace with explicit camera/game absence; retain mute check. New recovery tests not yet reached. New CI pending.


## Broadcast Foundation 01 — 2026-12-11
Added Lite synthetic browser-picker test using actual canvas/AudioContext tracks and MediaRecorder: wrong-source rejection, track shutdown, clean-view lock, valid WebM header and nontrivial size, stop from editor. Source anchors and shared parity checked. Browser tests pending; synthetic source does not prove physical tab picker or audiovisual fidelity. No actual Twitch ingest performed.


## Broadcast Foundation 02 — 2026-12-11
514a120 workflows 48904609803, 48904609639, 48904609656, 48904609663 passed. Added browser assertions for program diagnostics, matching build/revision, absent panel in output, measured bytes/time/bitrate and scene audio suppression. New CI pending; physical capture and hosting unverified.


## Broadcast Foundation 02a — 2026-12-11
6d3bef9 static and Windows Studio passed; Lite 48905448258 failed at line 60:334 after passing reload/framing, panel showed not connected while revision matched. Source correction refreshes after handoff and test waits for settled media state without weakening assertion. New CI pending.


## Broadcast Foundation 03 — 2026-12-11
Added node loopback receiver tests for cross-origin, concurrent sessions, sequence, chunk size, digest, expiry and abort; Lite browser synthetic MediaRecorder test transmits real WebM chunks and compares digest. Source parity checked; CI and actual browser capture pending. 02a still awaiting exact commit checks.


## Broadcast Foundation 04 — 2026-12-11
78a0dd2 CI all passed (48906168004 Lite, 48906168060 Studio, 48906167899 static, 48906167954 runtime). New integration test generates synthetic WebM, sends ordered HTTP chunks through actual receiver to FFmpeg, checks FLV signature, H.264/AAC decode receipt, SHA-256, abort cleanup, one verified output cap. New CI pending; real browser capture and Twitch ingest not tested.

Fixture correction: FFmpeg's VP8 encoder is named libvpx (not libvpx-vp8); confirmed via local FFmpeg encoder enumeration. Production encoder configuration unchanged.


## Foundation 04a — 2026-12-11
Linux runtime 48907472239 failed at FFmpeg capability preflight, before conversion. Windows runtime and browser smoke passed; prior Lite/static/Studio passed. Provision FFmpeg explicitly on the Linux runner; retain the required integration assertion. New CI pending.


## Broadcast Foundation 05 — 2026-12-11
Added mock receiver and target validation tests (no external egress), shared module parity. Official references https://dev.twitch.tv/docs/video-broadcast/ and https://dev.twitch.tv/docs/video-broadcast/reference/ingest. RTMPS TLS backend compatibility and actual Inspector ingest unverified. CI pending.


## Broadcast Foundation 06 — 2026-12-11
4d88d13 CI all passed (48912171677 static, 48912171667 Lite, 48912171687 runtime, 48912171703 Studio); Linux runtime job 150430052674: 93 pass, 0 fail, 0 skipped; real FLV and mock Twitch tests passed. New hosted tests cover origin, consumed invite, session isolation, sequence, reservation, expiration and size. Browser synthetic real WebM sent through hosted protocol in local QA; new CI pending. Actual HTTPS and Twitch unverified.


## Broadcast Foundation 07 — 2026-12-11
ad010c0 CI passed (48913298633 static, 48913298615 Lite, 48913298693 runtime, 48913298652 Studio). Added ledger tests for missing file, exclusive init, concurrent writer, configuration mismatch, restart, replay, exhaustion, truncated record, allowlist revocation and HTTP admission before issuance. New CI pending; filesystem crash/power-loss, multi-host and deployment not verified.


## Broadcast Foundation 08 — 2026-12-12
b559501 workflows 48915192283 and 48915192263 passed. Added real synthetic WebM HTTP-to-hosted-FFmpeg integration with durable charge before worker startup, cancellation and scratch deletion; tests for ledger requirement, mode mismatch, stale scratch and startup failure. Browser shared marker and parity updated. CI pending. No sandbox/HTTPS deployment/real Twitch test.


## Broadcast Foundation 09 — 2026-12-12
6b2c773 workflows 48965193097, 48965193044, 48965193087, 48965193043 passed. New hosted test uses mock encoder only, checks durable reservation before key use, exact consent, rejected credential body, one-use factory, numeric telemetry, receipt redaction and cleanup. CI pending; no TLS/real ingest/host sandbox verified.


## Broadcast Foundation 10 — 2026-12-12
22a6174 all workflows passed (49030424246 static, 49030424306 Lite, 49030424212 runtime, 49030424364 Studio). New tests cover bounded credential file, ambiguous source, health authorization, redaction and exhausted-but-healthy state. New CI pending. Templates not applied, actual OS/proxy/TLS/provider/Twitch unverified.


## Broadcast Foundation 11 — 2026-12-12
d03864b runtime 49034017748 and Studio 49034017715 passed. Foundation 11 dedicated relay-https-acceptance job tests trusted local TLS, default denial, actual static bytes, auth/origin/body limits, digest/FLV receipts, restart replay prevention, active worker stop and scratch cleanup. CI pending. systemd service and external provider/Twitch not tested.


## Operator UI 04 — 2026-12-12
UI04 source ID preservation 365 → 367 (all prior retained), Lite synchronized. Added focused startup/media/party/reentry assertions to browser suites; legacy cross-panel integration explicitly opens All tools. CI pending; live browser connector unavailable, no visual acceptance claimed.


## Audit-led UI 05 — 2026-12-12
UI04 d83c4b7 static 49037263779 and Studio 49037263718 passed; runtime and HTTPS jobs passed; desktop and Lite browser failures caused by ambiguous [data-workspace=live] selector matching body and nav. UI05 scopes selectors and adds pending receipt, disconnected readiness, heading geometry assertions. New CI pending; not yet visually accepted.


## Audit-led UI 06 — 2026-12-12
UI05 dbb55e4 static 49042631213, runtime unit/Windows/HTTPS jobs passed; desktop and Lite browser suites failed on strict data-live-tool selectors after focused checks passed. UI06 scopes every tool locator, adds model normalization/placement test and fresh Lite synthetic workflow testing counter guard, 7 acquisitions, deferred PC placement, reload and event-ID retry. CI pending. No actual deployment or visual acceptance.
