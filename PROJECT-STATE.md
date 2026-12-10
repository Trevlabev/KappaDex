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
