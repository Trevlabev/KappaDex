## KD-09B2a CI closure and independently tested candidates — 2026-12-12 ET
[CONFIRMED] Inactive protocol foundation commit e3417d5ee82e943c1aa0c74e3a210493f058d779: [runtime 49054693493](https://github.com/Trevlabev/KappaDex/actions/runs/49054693493), [Studio 49054693540](https://github.com/Trevlabev/KappaDex/actions/runs/49054693540), [Pages 49054692279](https://github.com/Trevlabev/KappaDex/actions/runs/49054692279) all completed successfully. UI08E frontend unchanged; served custom-domain identity still unknown.
- KD-09B2 activation: private server endpoints, explicit start/stop/snapshot, OAuth cancellation generation, request abort, shutdown cleanup, four additional portable runtime modules. Candidate patch `KappaDex-KD-09B2-activation.patch` SHA-256 `6bd13e75eb061f1354f38d9b52d0a25f3f6850af1982d7465030de899fb48a1b`. Isolated Node 22.16.0 Linux 146/146 passed, 0 skipped/failed; patch reverse-check passed. Packaging hunk based on exact current workflow context; Windows packaging execution for activation not run. Browser navigation blocked by administrator; do not activate or promote until required gate runs. Existing session and server remain unchanged on main. No live account access.
- KD-11A candidate: explicit capacity rejection (existing 100 journal and 300 encounter limits unchanged), private raw draft recovery export and block on invalid Desktop draft, explicit 422 for oversized server state, Lite recovery-state reporting. Preserve prior files/revision and private projection. Patch `KappaDex-KD-11A.patch` SHA-256 `140d92d74e7d62b69f27f8685e9c54b2d57a9d001691c6d9039b256a7feac229`. Six new runtime tests; independent source reconstruction on B2a baseline: Node 22.16.0 Linux 145/145 passed, 0 skipped/failed, exact verified sync script generated 60 files, zero drift, existing Lite state test plus extended session and new capacity/recovery assertions passed. Patch reverse-check and diff whitespace check passed. This is not a full checked-out repository or real browser/Windows test; current shared-source patch not integrated. Candidate frontend marker kd11a-20261212.1 not published. Existing malformed non-capacity inputs not comprehensively audited. Preserve raw data; do not automatically delete or reset. Existing normalizer previously sliced the two collections, so historical loss cannot be reconstructed from current data.
- Both candidates are independent against the same application baseline; server.mjs overlaps. Rebase and rerun after integrating either; do not blindly combine patches. Candidate files and logs are preserved in the development conversation, not new parallel source trees in Git. Next gate: execute existing Desktop/Lite browser and packaging checks in a capable authorized environment, integrate narrowly under main-first, verify exact CI and served identity. Independent work may continue on Link feasibility, asset review and isolated Adventure read-only derivations. No branch, provider change, public installer replacement, paid service or final promotion.

## KD-09B2a — inactive protocol foundation, 2026-12-12 ET
[CONFIRMED] Integrate the five files from the previously tested KD-09B2 patch (Git blob identities matched fresh local recheck). Fresh UI08E source archive plus B1 and B2 patches: Node 22.16.0 Linux 139/139 passed, zero failed/skipped. Active server and OAuth session are unchanged from main; no shared frontend, no new runtime import, no account or real connection, no new dependencies. B2 activation candidate separately tested 146/146 runtime; Chromium navigation to localhost blocked by environment administrator (ERR_BLOCKED_BY_ADMINISTRATOR), not a product failure or a pass. Hold active OAuth/server/HTTP and portable manifest changes until required prepromotion browser gate can run. No new branch, no alternate pipeline, no installer or final promotion. Existing CI will test the inactive foundation after integration; custom domain/physical acceptance remains unverified.

## KD-10A / KD-12A — research update, 2026-12-12 ET
[CONFIRMED] Official Rejuvenation download page https://rejuvenationgame.com/download advertises V14 for Windows/macOS/Linux and an integrated updater; it lists Discord integration, not a documented general-purpose gameplay telemetry API. Exact installed creator patch/version and save format remain UNKNOWN. Community troubleshooting thread https://www.rebornevo.com/forums/topic/80419-v14-~-savefile-troubleshooting/ search excerpt references Game.rxdata; full thread inaccessible, so file location/format for Anthony's installation is not certified. Next: authorized disposable new-game fixtures for before/after save, capture, swap, evolution, restart; fingerprint version, investigate bounded inert parsing (never execute Ruby Marshal object deserialization on untrusted input), detect partial writes and stale snapshots, compare normalized state before proposing events. Save observation cannot prove instantaneous in-battle detection. No game modification, private data acquisition or redistribution. Official asset guidance https://rejuvenationgame.com/asset-usage-permissions restricts custom battle UI, Aevian/Rift/Karma forms, crests, maps and certain audio/art; mod-specific allowance is not blanket permission to distribute a separate creator application or third-party Pokémon IP. Preserve private import option and seek file-level permissions. No new assets bundled.

## KD-09B1 CI closure / KD-09B2 local candidate — 2026-12-12 ET
[CONFIRMED] Main application source checkpoint `95bede5883ca74f5a96b112383d56a605e580462`: [runtime 49053119933](https://github.com/Trevlabev/KappaDex/actions/runs/49053119933), [Studio packaging 49053120009](https://github.com/Trevlabev/KappaDex/actions/runs/49053120009), and [Pages deployment 49053118766](https://github.com/Trevlabev/KappaDex/actions/runs/49053118766) all completed successfully. No shared frontend change, no served custom-domain identity or physical acceptance claim. KD-09B2 local candidate adds transport lifecycle, injected WebSocket/HTTP adapter, session rebind preserving dedupe, bounded retries, keepalive, handover, revocation/expiry cleanup, synchronous authorization before snapshots, and 20 synthetic tests. Node 22.16.0 Linux runtime 139/139 passed, no failures/skips; patch replay on fresh B1 file baseline 28/28 new tests passed; patch SHA-256 `e90733862a0e056843ae61a8ff37908f0918026328313329854d19b501d2701f`. Candidate not integrated: next reapply and verify against main, wire existing private authorization/session with explicit start/stop, same-origin protection and shutdown, update Windows portable manifest, run full affected gates. No actual account/network/OBS activity, no new runtime dependency, no UI or public chat publication. No final promotion.

# KD-09B1 — 2026-12-12 ET
KD-09B1: server-side, transport-independent private Twitch chat intake and 8 synthetic tests. Fresh isolated Node 22.16.0 Linux runtime suite 119/119, no skips/failures. Source archive checksum verified and existing session blob matched main. No runtime import, OAuth changes, frontend, public projection, network, new dependencies or actual account use. Studio packaging collects server modules; legacy portable explicit manifest will be extended when the transport is wired. Full Windows/browser/packaging CI pending; no feature or final release promotion. Shared-chat excluded, no moderation/public widget until later gates. Next KD-09B2: mock lifecycle and transport, preserve dedupe during reconnect; separate real account authorization.

# KD-09A — current evidence and execution state, 2026-12-12 ET
[CONFIRMED 2026-12-12 ET] UI08E main application aca44fdfe6bd3fc73ce8eb61ef93ab87c30b6697: static [49049544997](https://github.com/Trevlabev/KappaDex/actions/runs/49049544997), Lite [49049545019](https://github.com/Trevlabev/KappaDex/actions/runs/49049545019), runtime [49049545003](https://github.com/Trevlabev/KappaDex/actions/runs/49049545003), Studio [49049544998](https://github.com/Trevlabev/KappaDex/actions/runs/49049544998) all completed successfully (fresh Actions API read). Additional [GitHub Pages run 49049543707](https://github.com/Trevlabev/KappaDex/actions/runs/49049543707) has successful build/deploy/report jobs for the same SHA; not proof of custom-domain/Cloudflare identity or served editor/receiver smoke. Provider endpoints /pages and /deployments were not available through the connector. Earlier initialization audit recorded independent 111/111 Linux tests and SHA-256 match for Studio setup artifact 16648319913 (inner EXE 1b7a0e459c57bfa2a46b47a9a2b26e078bb12e6ba3e575bb14fad3bf82693f80), portable artifact 16649325451 (inner ZIP e64ceff21472ad0ed6d9db36e3472f6d24a9283ad5847c786b2cb90a74ed24b6), and source artifact 16648696825. These are prior-session measurements, not rerun in this documentation increment. Native hardware, real account, rights, public domain and final release remain open. Existing designated download 15949306860 expires 2027-01-04 UTC; no change authorized.
Application version 1.0.0-rc.2 / ui08e-20261212.1 unchanged. Autonomous queue now reconciled into BACKLOG.md; next eligible increment KD-09B1. Documentation only; no new build or final release. Historical records below are dated.

# Current state — UI 08F, 2026-12-12 ET
Integrated UI 07 and UI 08A–E; application commit `aca44fdfe6bd3fc73ce8eb61ef93ab87c30b6697`, version 1.0.0-rc.2, frontend ui08e-20261212.1. Candidate software gates passed. Actual deployment, post-merge packaging, physical rehearsal and final release promotion remain open. [Qualification record](RELEASE-QUALIFICATION.md).

## 2026-12-12 ET — UI 08 production-readiness checkpoint
Canonical integrated baseline: 3c92aa4 (UI 08D). UI 07 and UI 08A–D integrated after candidate CI success. UI 08D candidate workflows: [static](https://github.com/Trevlabev/KappaDex/actions/runs/49048725862), [Lite](https://github.com/Trevlabev/KappaDex/actions/runs/49048725878), [runtime](https://github.com/Trevlabev/KappaDex/actions/runs/49048725902). UI 08E candidate adds read-only video-element playback counters and a physical acceptance procedure; validation pending at authoring. No physical hardware, public deployment or release promotion claimed. See HARDWARE-REHEARSAL.md and HARDWARE-REHEARSAL-RESULTS.md.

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

## Native Windows setup — 2026-12-05
Installer source commit 83f111326adbcf288b16d01ef9acc9ddade74bae. Windows installer CI: https://github.com/Trevlabev/KappaDex/actions/runs/47559677604 — passed Go unit tests, native Windows x64 build, actual silent installer extraction, installed launcher self-check and repeat installation. Public asset-free setup and build stub: https://github.com/Trevlabev/KappaDex/actions/runs/47559677604/artifacts/15949306860. The application remains the verified 1.0.0-rc.1 package; no application code changes. A separate private asset-inclusive executable was assembled locally from that exact Windows stub and the SHA-256 verified v0.2 pack, with no private bytes sent to GitHub. Identical cross-platform installer core tested locally with the actual app and artwork ZIPs: fresh install, repeat install preserving existing library, refusal while server active, runtime health 1,025 species / 7,888 battle/egg variants, exact blind search and three real sprite retrievals. Windows GUI prompts, Start Menu/Desktop shortcuts, Apps & Features uninstall flow and private pack installation on physical Windows remain unverified; public Windows CI used silent/no-shortcuts setup. Setup is unsigned. The private executable is for authorized personal use; do not redistribute publicly without rights review. No actual OBS or creator acceptance yet. See installer/README.md.

## Operator UI revision — 2026-12-10 (merged)
Graphite control-room stylesheet replaces forest-green chrome with neutral surfaces, off-white primary actions, muted blue focus/selection, and semantic green status/branding. CSS-only, no dependencies or save-schema changes. Candidate commit baca0b5e9e9c95debe78fe91515e79dfebcdc8bf. Pull request CI passed (run 48550121279); merged into main at fd8d43445330aeaab451043fb3576b1e07cc00e4. Independent screenshot and creator acceptance pending; existing installer unchanged.

## Graphite build and overlay consolidation — 2026-12-10
Main build fd8d43445330aeaab451043fb3576b1e07cc00e4 passed all five CI jobs (run 48550457752). Portable Windows artifact: https://github.com/Trevlabev/KappaDex/actions/runs/48550457752/artifacts/16407042593. Browser QA: https://github.com/Trevlabev/KappaDex/actions/runs/48550457752/artifacts/16408333247. Existing overlay research consolidated into main at 11123b9db6fb0df788040bebd11116162a53b986; no runtime imports. Native installer still pins the prior payload and rejects a different payload in the same version directory; release version and checksum update plus Windows installer verification required. No new development branches.

## Twitch foundation — 2026-12-10
Main now includes a public-client device authorization module, local same-origin routes and Twitch account panel accessible from Setup and Live Command. Development configuration: KAPPADEX_TWITCH_CLIENT_ID. No production client ID, no real channel authorization or EventSub/chat/alerts yet. In-memory credentials only; reauthorize after exit/expiry. Five synthetic authorization tests added. Initial module tests passed Linux and Windows CI jobs in run 48609559675; integrated run 48609717136 pending at initial review. Source includes first-run shortcut at f7432ec3ff4acf17ecfa3e216b0141895fa53864. See docs/TWITCH.md. No version or installer promotion; main-only development.


## Product website shell — 2026-12-10
Static website navigation, mobile disclosure menu, footer and local graphite/blue shell CSS implemented; no local application behavior or installer promotion. Static preservation checks passed; browser/provider verification pending. See WEBSITE.md. Existing runtime CI failure remains separate and unresolved.

## Twitch configuration — 2026-12-10
Studio supplied a public client ID; default configured in server.mjs at 3f461ca6fe21e545ef7ac2c1e8991f5d392ea604. Prior integrated run 48609816828 passed Linux, Windows runtime, browser and source packaging but Windows portable failed because twitch-session.mjs was absent from the explicit copy list. Corrected at 2525ceba5d0ec7abdcab0b82726217c366450b87. Fresh CI and live account authorization pending; existing installer unchanged.

## Overlay integration increment 1 — 2026-12-10
Pinned ISC canvas-confetti 1.9.4 vendored with full license; native six new palette presets; opt-in shiny celebration on consecutive published revisions, local preview, reduced-motion and bounded cleanup. Old schema-1 project support and template roundtrip tests added. CI run 48616015027: Linux, Windows runtime and Chromium passed; package jobs queued at review. External Tabler staging ZIP contains 8 designs/16 adapted SVGs, no artwork committed. Kenney archives blocked by network. No version or native installer promotion.

## Overlay integration increment 2 — 2026-12-10
Native Graphics panel and data-only vector pack contract implemented on main. Local catalog/search/favorites, bounded X/Y/size/color/opacity, duplicate/remove and layout undo/redo; placed components persist through schema-1 state and design exports and render in shared matte without altering capture holes. External Tabler JSON pack (8 designs) assembled from staged SVGs with per-item source and MIT license; no artwork committed. CI run 48619709151 at 35778534a19542b430a3b3d45930bb0b32382c0b pending at initial review. No version/installer promotion. See docs/overlay-ecosystem/VECTOR-LIBRARY.md.


## Product website increment 02 — 2026-12-10
Homepage byte freeze; standalone /start/ and 404 pages, dependency inventory and repeatable static audit. Equivalent source checks passed; provider/browser/Node CLI verification pending. No runtime or installer release. See WEBSITE.md.


## Website increment 03 — 2026-12-10
Standalone secondary pages /download/, /setup/, /showcase/, /support/ and browser Lite alpha /lite/ implemented. Shared desktop schema/model/renderer snapshots with local storage adapter, six slots, scenes, themes, counters, private journal, local draft/publish and same-browser output. No network or OBS/Twitch integration. In-turn equivalent state/renderer/syntax tests passed; checked-in Node test and live browser/provider verification pending. Homepage and desktop runtime untouched. See LITE.md.


Lite alpha follow-up: broadcast dirty-state comparison uses the same public snapshot as publication, so private journal edits alone do not incorrectly mark the overlay unpublished. Equivalent synthetic assertion passed; browser qualification pending. Homepage and desktop source unchanged.

## Unified desktop and Lite — 2026-12-10
Desktop vector library run 48619709151 completed successfully across all five jobs. Lite now consumes six canonical modules via synchronized copies, shares the graphics panel and celebration effect, and retains its existing local project data/storage. Dedicated downstream workflow commit 21d004bd64275de30bbecfe3da3b4da18a17f826; generation and state checks successful in runs 48622612477 (superseded) and 48622695250, browser regression pending at review. No homepage, hosting, installer or public release changes. Live website and automated write path not yet verified. See LITE.md.

Verification update: Lite run [48622801116](https://github.com/Trevlabev/KappaDex/actions/runs/48622801116) passed generation, state tests and Chromium regression against combined graphics/effects and publication-state changes; same-profile output, graphics import/edit, celebration, reload and mobile width tested. No drift meant the write path was a no-op. Workflow conflict protection refined at 760c882523c4249bf4e6ec80f0e0c6fa5895e386; run 48623124554 pending at this check. Provider delivery not verified. For every shared change, prefer committing regenerated Lite modules together with canonical sources; automated sync is a recovery mechanism, not a replacement for provider build-time sync.


## Official product hub — 2026-12-10
Root redesigned around actual /lite/ and Windows release-candidate edition, direct application CTA, comparison, public artifact guidance and independent CSS. Existing Lite/shared and desktop code unchanged. Old clone recoverable in Git; studio exhibit linked. Static source checks passed; provider and visual acceptance pending. See WEBSITE.md. No release promotion.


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

## Parallel acquisition increment — 2026-12-10
Canonical baseline 3dbedb2efd8791528dc6163bcaf9073219c19cbc; desktop run 48629927960 and Lite run 48629926585 passed at the previous runtime change b500d47. Latest Pages workflow 48630374873 succeeded; Cloudflare exact deployment remains unverified. External Tabler broadcast pack v1: 30 designs retrieved at existing pinned revision, transformed to data-only JSON, full license per item, provenance with upstream file blob SHA. JSON SHA-256 3c64186a9564bfe30a35b0e7fd5a174d4a3f694ecbd355280cfa0f1b7eeffe6e. Node 22.16.0 importer/markup tests passed using byte-identical components.mjs blob 887998bd15be73aa26e72e5e5d3dcac545645edf; duplicate and invalid path negative controls passed. External pack not committed; prior eight designs not deduplicated. Two candidate filenames returned 404; omitted. No browser import/physical acceptance performed. Acquisition downloader optional library list expanded across composition/video/audio/motion; MediaPipe requires separate opt-in. No PowerShell runtime available in current environment; script download execution remains unverified. No runtime code changes, deployment request, installer promotion, or OBS writes. Draft PR #3 remains unmerged.

## Bundled standard content direction — 2026-12-10
User directed free distribution for brand recognition and automatic standard assets. Source increment embeds 30 Tabler outline designs from previously acquired pinned MIT pack in components.mjs, with per-item source and complete license. Desktop and Lite use same built-in catalog, separate from up to 64 personal imports. Existing personal IDs take precedence, imported copies of identical built-in assets are skipped, conflicting new IDs rejected, clear removes personal graphics but preserves built-ins and existing placed state. Favorite persistence handles empty personal catalog. Canonical and Lite files changed together; test coverage added. No private sprite packs or new third-party executable dependencies; no installer/version promotion. Runtime CI and live/provider verification pending. Previous acquisition downloader remains developer-only.

## Curated default and settings disclosure — 2026-12-10
New projects use the Rejuvenation-inspired palette, neutral channel title, 1280×720 gameplay, 576×324 facecam, chat, six-slot party and ticker at 1920×1080. Shared shell labels Settings, Play & stream and Adventure Archive; routine live tabs restricted to Party, Find Pokémon (Desktop) and Polls; advanced tabs under Settings. Scene switching/geometry only in Settings; one-click default design changes draft only. Desktop sprite lookup still indexes the installed authorized local Rejuvenation pack; private bundle packaging remains separate and Lite has no redistributed sprites. Successful sprite assignment returns to Party. Existing projects preserved by schema-1 cleaning. Shared modules and generated shell committed together; browser/packaging/provider checks pending. Acquisition process on user's computer not interrupted; downloaded status user-reported.

## Quick Start and Smart Connect increment — 2026-12-10
Previous curated startup commit 9660a26 passed Desktop 48634549665, Lite 48634549675 and Pages 48634546150. New shared quick-action panel provides exact-name preferred sprite assignment to first empty slot on Desktop, manual name entry in Lite, encounter/poll/profile navigation, draft-only shiny increment, party occupancy and connection indicators. Desktop sprite status polls local health while visible; OBS chip reflects authenticated client readiness and disconnect; Twitch chip reflects account state, not chat support. OBS connection guide opens existing guarded rehearsal/align controls; no automatic OBS writes. Quick add retains existing party undo, explicit publication and no implicit replacement. Updated shared/generated shell and controllers and browser tests. CI and physical acceptance pending at implementation. No release promotion, new dependencies or private pack redistribution.

Quick Start follow-up: explicit manual name fallback for missing preferred sprites; automatic assignment guarded against slot/tab/search changes; stale OBS close event guarded. New-adventure action saves a named backup before replacing draft, aborts on backup failure or concurrent draft change, retains layout/theme/channel/game, clears adventure-specific data and never publishes automatically. New adventure flow needs dedicated browser acceptance. No new release.

Quick Start initial increment CI passed on 8032caf (Desktop 48635611063; Lite 48635611095; Pages 48635609536). New-adventure dedicated Lite regression subsequently added; follow-up results pending. No installer promotion.

## Immediate media setup — 2026-12-10
Previous Quick Start 5cf3d25 passed Desktop 48636173469, Lite 48636173535 and Pages 48636170479. Prominent header camera/audio button now opens permission-based local device preview, selectors, microphone meter, mute, stop and retry; closing releases devices. No recording, network transfer or speaker monitoring. Desktop also has explicit idle-only OBS media rehearsal creation: reuse existing camera/mic or configure Windows DirectShow and WASAPI default input, avoid duplicating global microphone, add overlay last and verify configuration. Multiple camera options require choice. No automatic scene switching, streaming or recording. Lite local test only. Shared module synced; physical device and OBS validation outstanding; no installer promotion.

Media follow-up: synthetic browser and OBS new-source tests added; local test status now reflects release before OBS handoff. CI pending.

## Integrated stream setup / mixer — 2026-12-10
User deferred slow bulk acquisition; development continues with native OBS/browser features and existing licensed assets. Baseline bdcfc44 passed Desktop 48637249869, Lite 48637249775 and Pages 48637247347. New live actions Set up full stream and Audio mixer use desktop-only obs-stream.mjs: explicit existing game source or Windows window selection, existing/native camera and mic, optional desktop output capture or detected global reuse, overlay last, transform/settings readback and no automatic output/scene switch. Mixer reads selected/current scene and global sources, gain and mute; writes require explicit confirmation, idle checks and readback. Source gain is not a signal meter. Lite hides these controls. No new dependencies, no new asset imports, no release promotion. Mock tests and browser checks added; physical OBS and new CI pending.

Follow-up: explicit connection-only path enables mixer without creating a scene; warns about desktop-wide audio and possible existing-source duplication. Browser modal checks run after existing keyboard skip-link assertion. CI pending.

## Main preview camera — 2026-12-10
628dca3 Desktop 48639456936, Lite 48639457371 and Pages 48639454457 passed. User reported face absent on live Lite; inspected existing browser tab confirming setup controls and facecam placeholder. Added explicit Use in main preview action, session-only muted video in camera region, persistent capture after setup close, stop control and renderer reattachment. Cancel/close or OBS handoff releases tracks. Published output remains media-free. New synthetic regression pending; custom-domain delivery not verified.

## Local media composition — 2026-12-10
Added explicit browser game/window sharing, muted local game preview, local mic/game gain/mute and input meters via Web Audio, and opt-in Lite same-origin popup output with live camera/game and separately authorized mixed audio playback. Normal overlay stays graphics-only and Desktop uses OBS. No network media transfer, recording, persistent credentials or dependencies. Synthetic display capture via test adapter and popup regression added; actual browser picker, physical hardware and deployment pending. Bulk acquisition not required.

Media 02 follow-up: retain old capture end handling when a replacement picker is canceled, accept same-origin clean-URL overlay redirect only with exact session fragment, clear audio enable on disconnect, and expose visible development build marker. CI pending.

Validation update: f21f77d Lite synthetic media regression (48640559057) and Pages (48640553747) passed; Linux/Windows runtime passed but Desktop browser-smoke (48640558961) failed the existing 1366×768 composition size/visibility assertion. The new mixer occupied the left preview column; moved it into scrollable inspector and retained original assertion. Revalidation pending; package was skipped on failed run.

## Unified source dashboard / scene bank — 2026-12-10
Added live inspector source status controls and seven quick scenes with three original holding screens. Schema 1 preserved, existing geometry retained, new scenes filled by defaults. Holding render suppresses all capture/party windows even if configured visible. Lite media output suppresses audio on published holding screens; OBS remains independent. Draft selection does not publish. Browser migration, scene and media-output assertions added; latest CI pending, no hardware or custom-domain claim.

Media 03 follow-up: fixed fake DOM dataset test, game preview track replacement, microphone-only preview setup and holding-screen audio reset. No automatic local audio resume. Existing OBS audio independence unchanged.


## Website QA — 2026-12-10
Expanded static website audit (all nine HTML pages and five local CSS files) passed source checks and one positive/three negative fixtures; added read-only website QA workflow and pinned studio CSS inventory. This does not establish current deployed behavior or complete browser QA. No docs, application source, storage, shared generated files, release markers or deployment configuration changed. See WEBSITE.md.

## Party 01 — searchable Pokémon selector
Shared quick picker and slot picker expose Normal/Shiny, native searchable suggestions, optional discovery browsing (default spoiler-safe), and manual name fallback. Lite can connect an authorized extracted catalog folder locally for the session; saved assigned images remain in projects. No private artwork distributed. Original bounded APNG/GIF preserved, two-frame strips auto-play if explicitly marked or manually chosen. Catalog metadata is unverified; no inference of frame layout. CI pending, physical pack and deployment unverified.

Party 01 follow-up: synthetic browser folder fixture exercises partial search, explicit shiny, original APNG byte preservation, undo; guard picker palette and stale suggestions. Camera preview defaults to full-frame fit; optional crop for operator preview. Local popup defaults to full-frame fit. CI pending.

Party 02: user browser inspection confirmed two name-only shiny Eevee slots and no connected pack. Existing private pack 1,025 species / 7,888 variants verified in historical installer record, not on current device. Removed remaining Lite artwork disable flag, made library connection prominent, prevented silent manual add, added coverage report and missing-party-art fill. No private assets committed; new CI pending.

Party 03 default online Lite catalog and optional sprite-folder settings implemented. 1,025/1,025 base normal and shiny, 1,347/1,351 normal and shiny form records; 1,025 base species with animated-file entries for both palettes; four Koraidon/Miraidon ride variants absent. Tree presence only, not decoded or license clearance. Private artwork remains outside public deploy; no bulk binary downloads. Actual provider browser, image decoding and CI pending.


## Website v2 — 2026-12-10
Creator-first product hub and isolated shared-renderer sample, current Lite/media descriptions and revised guides; no application/runtime changes. Static checks passed; browser/provider pending. See WEBSITE.md.

## Pokémon UI candidate assets — 2026-12-10
Three packs archived and verified by Drive listing and local ZIP checks. Public Git contains inventory/provenance only; rights, visual QA and runtime integration pending. See docs/overlay-ecosystem/provenance/POKEMON-UI-ASSETS.md.

## Party 04 — live party vitals and catch announcements
Added shared schema-1 fields hp, ball, ballLabel, catchEvent and decor.catchAlerts; unknown HP for old slots, fainted migration to 0, native operator controls and overlay meters. Explicit latest catch queue, no initial replay, no announcement on holding screens; name only, no encounter area. No imported third-party image bytes. Unit/browser regressions added; CI pending.

## Popup typography — 2026-12-10
Bundled unmodified Pixelify Sans variable font (OFL 1.1) and full notice in canonical and generated shared assets. Catch popup uses weight 600; no global UI change. Desktop local font route; no remote font requests. CI pending.

## Capture popup v2 — 2026-12-10
Four-second transparent procedural capture alert with independent latch token, three shakes, ring, bounded particles, and delayed Pixelify Sans 600 `Caught {name}!` text. No private ball or sparkle assets committed; this is a new original theme-colored procedural approximation of the documented prior effect, not a frame-exact conversion. Dynamic text matches the popup raster library style without importing 10,274 PNGs. Canonical-stage placement prefers upper-right gameplay, tests alternate positions and empty regions, uses compact graphic-rail fallback when no safe full zone exists, and omits alert if no safe region. Camera/chat/party protected; holding output suppressed. Reduced motion shows static text. Explicit publish remains required. Corrected first Lite legacy migration publication event gate and test server TTF MIME. Tests added; new CI pending.

## Motion 01 — 2026-12-10
Animation & Popups settings: nine named event types, per-event enable/color/duration (2–6 s)/size (75–125%)/particle count (0–20)/preferred safe gameplay anchor, private composition preview, stop and reset. Schema-1 compatible design export; legacy catchEvent preserved with optional kind. Live composer selects a party species or typed name, queues one explicit event per publish (latest selection; cancel supported). Published output FIFO holds up to five waiting events, no overlapping named alerts; clears on holding/scene changes, disconnect or disable. Original procedural capture token and distinct event glyphs, dynamic Pixelify Sans, no private artwork or sound. Other events are manually triggered, not game detection; no local asset import yet. Previous capture baseline 2a26dd9 all four CI workflows passed. New unit/browser tests added; pending new CI and live verification.


## Adventure Studio 1.1 — 2026-12-10
Follow-up to user review of deployed Lite: refine operator hierarchy, reduce competing header action emphasis, distinguish panels and party states, use original functional icons, shorten capture labels with accessible names, keep build information available. Canonical source and generated Lite shell/style updated together. No runtime state, renderer, capture, published output, storage or broadcast theme modifications. Control ID inventory and generated paths checked; full browser/runtime CI and visual acceptance pending.

## Party 05 — Projected Party
Party 05 — Projected Party (2026-12-10): integrated into current Adventure Studio shell; shared unboxed sprite roster, shallow arc, holographic bases, nickname-first labels, schematic capture symbols, active-condition codes and neutral unknown HP. Empty slots hidden by default; legacy Classic Cards available. Settings under Layout & style persist in schema-1 decor/design exports. Same-structure stage reconciliation preserves attached unchanged projected sprite nodes during routine updates. Native animated image playback is not forcibly paused; fainted strips stop and artwork is subdued. No private artwork, type metadata, new audio or automatic event triggers added. Existing scene geometry retained. Model and browser regression assertions added; CI and live validation pending.


## Publication recovery and Emerald Signal output (2026-12-10)
Connected user session showed `Live changed · export or reload draft`: editor contained current draft and output older publication. Implemented explicit conflict resolution against fresh revision, visible Save draft / Publish output / Saved projects controls, clear output status, lined Jade/teal empty capture surfaces in Lite, transparent OBS mode preserved. Prior CI log inspection: Lite browser failed Pixelify Sans assertion (restored in 4cb5465); Desktop failed missing-decor migration comparing new Emerald defaults to legacy fallback (fixed to use chosen style's defaults only when whole decor absent). Added browser coverage for save without publish, cancel/confirm conflict, clean republish, fresh default filled output and transparent output, and model coverage for placeholder opt-in. This is an integrated G10/G11 reliability increment, not completion of Adventure/PC/Motion roadmap. CI and physical OBS/custom-domain validation pending.


## RC2 candidate — 2026-12-10 ET
PR #6: canonical persistent PC, individual identities, atomic captures/transfers, private history/inspector, bounded broadcast batches and reload-safe unpublished queue. Same-run checksum-bound Windows native installer with side-by-side upgrades. Application commit 005b7e6d043da69d6e2b85c154feaff2b91ec41a passed all Desktop and Lite validation, including 69/69 Linux and Windows tests, Chromium, portable and native setup. Subsequent generated Lite sync a34622a05c1cffd28df72df925bbb19d3b626063 does not change canonical app code. Main unchanged; other candidate branches retained. Physical Windows/OBS and rights-cleared approved capture media remain outstanding.

## Main integration — 2026-12-10
User explicitly directed direct commits to main. Main was fast-forwarded to validated a0c580fb60db762ba92b6b888ec21733d9026e9c (Desktop run 48700889868 and Lite 48700889745 all passed). Subsequent main-only checkout launchers and native HDMI rehearsal are new changes requiring their own CI; physical devices/OBS and original production clips not verified. Earlier branches retained to avoid loss of unique work. Latest previously validated installer: https://github.com/Trevlabev/KappaDex/actions/runs/48700889868/artifacts/16481767236 .

## Studio packaging follow-up — 2026-12-10 ET
Main includes Adventure/Motion/Quick Actions/HDMI and desktop shell integration. The shared runtime, browser, Windows portable and legacy setup jobs on ff44a6c passed (48705892992). The first Studio-specific executable run 48705892902 failed before packaging because the Electron npm dependency did not install its binary; no Studio executable artifact was produced. Explicit install-electron binary acquisition and shortcut quoting correction committed; rerun native install/launch gate. Actual approved INKLITH media, physical HDMI/OBS, real Twitch ingest and complete recording acceptance remain open. No separate branches.

## Verified Studio EXE and independent output — 2026-12-10 ET
Studio installer 9dc85df83f82f166b245c8ba32ef18ae2854f7d6 passed native installation, shell launch and uninstall: https://github.com/Trevlabev/KappaDex/actions/runs/48706401991 . Setup artifact 16483179636, portable artifact 16483761360; executable SHA-256 5468e02151e2c1580a9a74245521f7d83dd302bb23775bc622bfb7d09486631e. Shared runtime passed 48706401969. Subsequent program recording acceptance test and main-window stop control require fresh CI. Exact INKLITH assets, physical HDMI/OBS and Twitch ingest remain unverified.

## Optional streaming encoder acquisition
The desktop application may acquire FFmpeg directly from upstream only after explicit user approval; pinned release autobuild-2026-12-10-15-30, ffmpeg-n8.1.4-18-g22b33bc196-win64-gpl-8.1.zip, SHA-256 61a9217fc6a6f3988959354d247b569c1be9c5bfc3fe913b6901d54c9b564138, 197551404 bytes, verified via GitHub release metadata. GPL build remains a separate locally downloaded upstream tool, not bundled or mirrored in Studio. Preserve original archive contents/licenses. No automatic public stream. Physical hardware, real Twitch ingest and optional download end-to-end remain acceptance gates.

## Native recording correction
Run 48707432716 reached recording finalized but rejected invalid WebM. Replaced WebFrameMain display capture for recording with native composited-page snapshot capture (one bounded JPEG request at a time, 1280×720 canvas, target 30 fps), preserving all rendered overlays, animations and attached videos; added invalid/empty WebM rejection at file finalization. Actual capture throughput and physical card are unverified; native CI remains required. Ordinary game/window and HDMI capture paths unchanged.

## Critical release-gate increment — 2026-12-10 ET
Native recorder changed from Chromium MediaRecorder (zero bytes in Windows CI) to FFmpeg with bounded native JPEG frames, stereo PCM at 48 kHz, monotonic timestamps and Matroska input. Local synthetic transport decoded with H.264/AAC, 320x180, 2.021 s. MKV/MP4, selectable CPU/GPU encoders, bitrate/resolution presets and output metrics added; Windows installed test 48710231272 failed at PowerShell archive extraction before encoder startup. Fixed with .NET explicit two-argument ZIP extraction; test timeout increased. Physical hardware/GPU/Twitch ingest and real audio remain unverified. Shared adventure model now supports private pending captures, acquisition classification, explicit progression transactions and semantic PC/event motion families; exact approved INKLITH clips still unavailable. HDMI/camera preferences saved locally; opt-in bounded exact-device HDMI reconnect during session. Atomic save retries transient Windows sharing errors. Native and browser test results must be checked against the current commit.

## Critical-system combined acceptance — 2026-12-10 ET
3126640629fa60be5aab4e86956317fa1fb1ddf3: all applicable CI passed including native Windows installation, H.264/AAC recording/decode and uninstall (48711165236); Desktop 48711165632, Lite 48711165259, and web build/deploy passed. Verified installer artifact 16485811369, portable 16485562661. Subsequent revision adds explicit interrupted MKV recovery to new destination, low disk threshold, frame timeout, fsync before publication, and mandatory MP4, truncated-file recovery and local FLV transport tests. Do not claim later gate passed before CI evidence. Actual HDMI, GPU, sustained throughput and external Twitch test require target hardware/account. Original approved capture archive reported at KappaDex/Overlay Ecosystem/05 Approved Working Assets/Capture Effects/KappaDex-Caught-Popup-v2-OFFICIAL.zip; both accessible Drive searches found folder metadata but no actual archive. Original assets not redistributed or substituted under approval.

## Native local-checkout entry points
Two Win64 GUI launchers (KappaDex.exe and KappaDex-Dev.exe) cross-compiled from Go 1.23.2. They locate the adjacent desktop source, request a one-time verified Electron 45.6.2 download, and launch its native application window without Node/npm. Development mode requires Git and an actual clone, uses the existing isolated update supervisor. Source and reproducible CI build committed; executable files ignored to preserve clean Git status. Windows first-run runtime acquisition and update behavior not yet tested. The full Studio installer remains separate.

## Checkout executable placement correction
Root launchers are now intended to be tracked generated files, not ignored local downloads. The Windows build synchronizes both binaries directly to main after checking that its source commit is still current. First synchronization must be verified; until then use the previously successful checkout launcher artifact (run 48715994292, artifact 16488666458). No force push or new branch.

## Checkout launch incident
User reported generic 'Local server exited; check the port and data lock.' The exact cause on their PC is unknown. Source fixes: retain bounded child diagnostics, safely archive conclusively dead writer locks, keep active/ambiguous locks, tolerate initial Git fetch failure, require normal and development checkout startup smoke tests in addition to packaged Studio checks. Do not claim target-machine resolution before readback. Root executables already tracked in c2cb210.

## Plug-and-play startup refinement
Main startup correction 3793a74 passed runtime tests; checkout native smoke reached the subsequent packaging stage. Subsequent change opens a visible startup screen immediately, provides retry/open-diagnostics/close without modifying user files, starts current dev checkout before network updates, makes HDMI connect-and-play primary and removes redundant confirmation for explicit local program output in Studio only. Actual user-machine recovery not yet verified. No automatic camera/mic acquisition or broadcast. Runtime/encoder downloads still require first-use consent; packaged setup bundles Electron.

## Consumer install refinement
428edd6 passed all applicable checks including Studio recording, MP4, recovery, local FLV and checkout startup. Verified setup run 48717357419 artifact 16488910346, portable 16488729251. Subsequent source changes automatically launch Studio after one installation consent and prepare the separately acquired encoder at startup; first-time normal checkout consent covers both runtime and encoder. Offline/failure falls back to adventure mode with explicit retry. Do not bundle GPL FFmpeg until exact corresponding-source and redistribution requirements are satisfied (https://ffmpeg.org/legal.html). CI now builds and executes the actual root launcher binaries with a preseeded runtime, checks both modes, and exercises installed encoder preparation plus existing native media gates. Physical hardware and public Twitch ingest remain unverified. No public release promotion or new branches.

## 2026-12-11 — consumer-first control room
335420a baseline passed all applicable CI; b0463c1 contains updated root launchers. New changes decouple encoder prep from workspace readiness, unify setup acquisition, expose one-click record and connect with conservative device matching, persist recording settings and show last recording. Shared Lite files synchronized. No change to storage origin, existing projects, OBS authorization or upstream distribution. Target machine acceptance and latest CI outstanding.

2026-12-11 follow-up: conservative HDMI auto selection now respects explicitly selected No audio and manual video choices; Stop all finalizes output before disconnecting devices. Added GPU preflight and CPU fallback, continuous disk threshold and installed native acceptance of main-window Connect & Play → Record → Stop → saved status using synthetic media. CI required before promoting this candidate.

## 2026-12-11 — RC3 asset integration foundation
Baseline 3cb5cf9 passed all applicable CI, including actual root EXE startup, synthetic main-window HDMI+audio → Record → Stop, MKV/MP4 decode, recovery and local FLV (48798285562); setup artifact 16529435471. Both Drive accounts and Library searched for exact approved capture archive and candidate icons; previously documented folders returned no binaries. Local production ZIP import added to shared frontend: explicit clip selection, bounded stored/deflate ZIP reader, path checks, CRC verification, decode metadata, SHA-256 of archive/clip and readback, local-only receipt. No private asset bytes committed. Original creative acceptance/alpha and source manifest verification remain pending. New CI required.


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
UI Overhaul 01 candidate: preview-first ordering, persistent inspector navigation, optional focused Capture/Scenes/Effects/Media views and All tools fallback, archive jumps; no adventure model or publishing changes. Based on 1fe80a1. Not promoted; runtime/browser/physical acceptance pending.


## UI Overhaul 02 — 2026-12-11
UI Overhaul 02: acquisition vs replay terminology, direct Scenes shortcut, persistent quick auto-publication state, and single-pass focus navigation. No state-model or publication-policy changes.


## UI Overhaul 03 — 2026-12-11
UI Overhaul 03: preserve minimum desktop preview size and reset workspace scroll on actual workspace changes. Prior 81b804b Desktop browser smoke failed the 1366×768 composition geometry gate (not the new tool navigation checks); Linux and Windows runtime, Lite and static QA passed. Correction awaits CI.


## Output Reliability 01 — 2026-12-11
Output Reliability 01: receiver-instance handshake restores unchanged tracks after program reload; same-structure graphics updates preserve capture media nodes; camera framing synchronized; authorized browser audio resumes on gameplay return from holding scenes; waiting placeholder hidden while output video attached. No schema, OBS writes, encoder or asset changes. UI Overhaul 03 baseline passed all four workflows. New exact-commit tests pending.


## Output Reliability 02 — 2026-12-11
Output Reliability 01 af543ec passed all four exact-commit workflows; Lite logs confirm media identity, reload, framing, audio resume. Output Reliability 02 adds presentation-only clean/monitor views, clean transparent overlay default, local program toggle in output and Control Room, H keyboard recovery, query view selection and forced clean native recording. No new media permissions, recording actions, OBS writes or state schema changes.


## Output Reliability 03 — 2026-12-11
Output Reliability 02 e0c83d1 passed all four workflows. Output Reliability 03 implements bounded holding segment concurrency and timeouts, warm enabled bundled presets, autonomous two-retry scene recovery, invalid local override fallback without deletion, cancellation on scene exit, source/attempt diagnostics and corrected audio safety text. No media byte, schema or OBS changes.


## OBS-free broadcasting foundation / Reliability 03a — 2026-12-11
Output Reliability 03a: corrected obsolete Lite BRB assertion to require absence of camera/game video (holding video is intentionally permitted). Baseline 8927c6d static/runtime/Studio passed, Lite failed at line 43:5466 before new retry tests. User approved OBS-free broadcasting workstream. Program-stream validation precedes transmission; no relay provisioned.


## Broadcast Foundation 01 — 2026-12-11
Broadcast Foundation 01 adds Lite-only bounded local program-tab A/V recording: explicit browser picker, Capture Handle identity and origin verification, audio-track requirement, real MediaRecorder WebM, clean-view lock, 60 s / 64 MiB limits, Control Room/Escape stop, local download, cleanup and no uploads. No relay or live Twitch implementation. Exact physical tab capture/scene audio/picture quality remain unverified.


## Broadcast Foundation 02 — 2026-12-11
Broadcast Foundation 01 514a120 all four CI workflows passed. Foundation 02 adds read-only Control Room diagnostics with explicit frontend build marker, editor/program revision comparison, program connection, receiver short identifier, visible track readiness/dimensions/configured FPS, scene audio policy, holding source and attempt, and measured browser recorder average encoded A/V bitrate. No external telemetry, secrets or recording data sent. New CI pending.


## Broadcast Foundation 02a — 2026-12-11
Foundation 02a: prior 6d3bef9 Lite regression failed because the editor panel snapshot preceded the media handoff after reload; same published revision did not imply attached tracks. Refresh diagnostics immediately following successful handoff; browser assertion waits for both revision parity and actual media state. New CI pending.


## Broadcast Foundation 03 — 2026-12-11
Broadcast Foundation 03: separate localhost QA server, browser transport, bounded ordered WebM chunks with ACK, server digest verified against local recording, explicit local relay test in compatible browser, no external destination/credentials/FFmpeg. 02a correction committed separately; CI pending. Local test origin is separate from hosted adventure storage.


## Broadcast Foundation 04 — 2026-12-11
Foundation 03 78a0dd2 all four workflows passed. Foundation 04 adds optional fixed-profile supervised FFmpeg FLV output on localhost only. Explicit npm run relay:encode, existing encoder required; 720p30 H.264/AAC, bounded stdin, private temp file, decode check first second, no overwrite, one verified file per server run. Digest-only mode retained. No Twitch key, RTMP URL or network egress. New CI pending.


## Broadcast Foundation 05 — 2026-12-11
Foundation 05 source: explicit localhost Twitch bandwidth-test mode, fixed RTMPS ingest and mandatory test flag, password field/confirmation, bounded session, numeric encoder progress, no persistent credentials or public-mode switch. Actual Twitch not contacted. CI 04a separately provisions FFmpeg; validation pending.


## Broadcast Foundation 06 — 2026-12-11
Foundation 05 exact commit 4d88d13 all four CI workflows passed; Linux 93/93, real FLV conversion and mock Twitch adapter passed, zero skips. Foundation 06 adds invite-only hosted digest pilot, same-origin HTTPS client, private localhost-bound server, one-use invite/session tokens, conservative lifetime byte reservation and expiry. No provider deployment, persistent account auth, encoder or Twitch egress in hosted mode.


## Broadcast Foundation 07 — 2026-12-11
Foundation 06 ad010c0 all four workflows passed. Foundation 07 adds mandatory durable admission ledger for actual hosted pilot entrypoint, explicit exclusive initialization, same-host writer lock, hash-chained append+fsync before session issuance, restart-persistent consumed invitation hashes and reserved byte allocations, no refund and fail-closed startup. No media or Twitch key stored. No provider deployment.


## Broadcast Foundation 08 — 2026-12-12
Foundation 07 b559501 runtime and Studio passed. Foundation 08 adds explicit hosted FLV proof, durable-admission-gated one FFmpeg worker, fixed local output and first-second decoding, disposable scratch before success, abort/expiry cleanup, no Twitch or network forwarding. Digest default preserved. CI pending.


## Broadcast Foundation 09 — 2026-12-12
Foundation 08 6b2c773 all four workflows passed. Foundation 09 implements operator-bound hosted Twitch bandwidth-test mode, one-use credential, fixed RTMPS/test flag, durable admission, no client-supplied Twitch credential or destination, restricted child environment and strict cleanup. No actual Twitch egress or deployment.


## Broadcast Foundation 10 — 2026-12-12
Foundation 09 22a6174 all four workflows passed. Foundation 10 adds loopback-only redacted health, bounded operator credential reader supporting systemd LoadCredential, Linux service resource/hardening template, fail-closed nginx staging route, cost and shutdown runbook. No frontend changes, deployment or purchase.


## Broadcast Foundation 11 — 2026-12-12
Foundation 10 d03864b runtime and Studio passed. Foundation 11 adds repeatable assembled-stack loopback HTTPS acceptance: real nginx template and actual relay entrypoint, synthetic media, durable restart, disposable FLV and active worker shutdown; dedicated Linux CI job. No host provisioned; actual cgroup/TLS provider/Twitch unverified.


## Operator UI 04 — 2026-12-12
UI04 pivots from broadcast infrastructure to task-first operator experience. Default capture inspector on startup/workspace reentry, direct media action, focused Party/Find/Polls, explicit All tools fallback; reordered workspace nav, grouped header/commands, larger form and party controls. All old IDs preserved; no state or overlay renderer changes. CI pending; visual user acceptance still required.


## Audit-led UI 05 — 2026-12-12
Audit-led UI05: December 12 desktop light-mode audit of ui04 (1363×936, synthetic data) reports 17/21 journeys pass, three partial, one untested; D01 stale pending receipt, D06 archive heading overlap, D02 conflated publication/readiness. Source changes refresh resume receipt, derive pending count from draft, clarify graphics publication, expose program source readiness near global button, prevent archive heading flex shrink. No state schema or relay changes. CI pending.


## Audit-led UI 06 — 2026-12-12
UI06 audit D02–D05: distinct save receipt; single guarded auto-publish policy adds counter steppers; capacity shown before capture and additive optional schema-1 acquisition effectSkip enum for queue/storage failures, persisted in adventure history, explicit event-ID retry never creates another Pokémon. Renamed workspaces Play/Adventure/Studio and direct New adventure/Saves; Starter defaults back to Wild after recording. No new runtime dependencies. UI05 static/unit/HTTPS passed; browser failures ambiguous tool locators, now scoped. New CI pending.
