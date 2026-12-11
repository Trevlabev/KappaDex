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


## Adventure 02 — development candidate (2026-12-10)
Initial transaction foundation on feat/adventure-02-state only; no runtime integration or release promotion. See [implementation gate](docs/ADVENTURE-02-IMPLEMENTATION.md) for base CI failures, architecture and outstanding integration requirements.
