# KappaDex Live 1.0.0-rc.1 — standalone control room

Independent fan-oriented OBS companion. This is the standalone application in the independent KappaDex repository. The existing website preview is separate. Reconstructed from the original v0.1.0 implementation described in the studio conversation because its original ZIP was not available during consolidation. Existing schema-1 backups remain importable; this is not claimed to be a byte-identical migration.

## Start
Download/clone the repository and keep the entire repository directory together (the standalone server reuses the adjacent sprite-library.js). Install Node.js 20 or newer. Open `standalone` and double-click Start-KappaDex.cmd or run `node server.mjs`. No npm dependencies. Local control room: http://127.0.0.1:4180/.

## Install optional private pack
Obtain your own authorized KappaDex-Local-Sprite-Library-v0.1.zip. On Windows run `powershell -NoProfile -File .\Install-Library.ps1 -ZipPath "C:\path\KappaDex-Local-Sprite-Library-v0.1.zip"` from standalone; script checks exact verified archive SHA-256 and refuses to overwrite an existing pack. Alternatively extract into `~/.kappadex-live/library-pack/` with catalog.json and library/ at that root. KAPPADEX_LIBRARY_DIR can point to a different extracted schema-1 pack. Restart server. No artwork is fetched from the internet or included in the repository. Runtime state and assets default to the user home directory, outside the checkout. KAPPADEX_DATA_DIR overrides state directory.

## Select sprites
In the party editor choose Find sprite or use the library search. Spoiler-safe mode defaults to exact species names only, no suggestions or full catalog browsing. Uncheck for partial search. Choose a numbered form, normal/shiny, front/back or egg variant. Assign to the selected slot. The chosen image is embedded in the draft and persists on publishing/export. All source labels remain Rejuvenation-specific; canonical form names and icon-cell animation are not inferred. No Twitch chat spoiler filtering. Only use assets you have permission to display.

## OBS
Use a 1920x1080 canvas. Add your existing capture, camera and optional chat source; copy positions from KappaDex and set matching bounds in OBS manually. Add browser source at (0,0), 1920x1080, above capture sources, using http://127.0.0.1:4180/overlay?scene=balanced (or gameplay, reaction, chatting). The unpinned /overlay follows the published scene; fixed URLs preserve layout. Click Publish to OBS to commit changes. Switching/dragging does not move actual OBS sources. The overlay receives server-sent state events with journal excluded. Source transforms, chat filtering and broadcast control remain OBS tasks. Test a private recording before live use.

## Backups
Published state is saved under ~/.kappadex-live/live.json; browser draft persists separately. Export/import JSON preserves party artwork and private notes. To migrate a previous v0.1.0 project, export from the old app and import here; publish when ready. No automatic migration of the old server's data directory. Never expose the loopback service publicly.

## Tests
Run `npm test` from standalone, which runs the local model, HTTP integration and shared index tests. At release, physical Windows/OBS validation remains pending. Artwork pack is private and rights are unverified; do not commit extracted sprites or private links.

## 0.2.1 broadcast improvements
Quick level +/- and faint/revive controls, one-step party undo (session only), and name edits clear previous species artwork. Blind exact-name searches now return only preferred base-form normal front sprites by default; explicitly reveal other variants for the current query if desired. Rejuvenation art is still not guaranteed canonical. For the experimental OBS alignment panel, enable authenticated OBS WebSocket v5 at 127.0.0.1:4455, open the target scene in OBS, publish the KappaDex layout, connect, map existing capture sources manually and confirm alignment while not streaming or recording. The password stays in browser memory only and is cleared from the field. The tool checks base canvas, source identity/locks, idle stream/record state and transform readback. It never starts/stops outputs or creates sources. Changes may be partial if OBS rejects a transform; use OBS Undo or manually restore geometry. No automatic rollback or physical OBS validation yet. Browser WebSocket support and OBS configuration are required.

## 0.3.0 production desk
Tabbed inspector, fast party controls and variant gallery. User-supplied form labels persist locally per variant; no canonical names inferred. Local background artwork, pattern, opacity and optional sprite motion. For actual two-frame animation import a horizontal image with two equal cells and enable the slot's two-frame switch and Style > Animate sprites. Icon-cell semantics in the pack remain unmapped. Private pack v0.2 recovers 12 sprites; installer accepts both verified versions and refuses overwrite. Move old library-pack aside with server stopped to upgrade.

Projects: save named profiles (same name replaces), restore as draft, five automatic prior-live checkpoints and twelve named profiles retained. Data stored in profiles.json outside the checkout. Export for long-term backups. Adventure: manual one-caught/missed encounter per area rule and a manual audience poll ticker. No Twitch chat integration or automatic game tracking. OBS setup still requires physical testing.

## 0.3.1 OBS rehearsal tools
Inspect an existing scene without switching it. An explicit idle-only switch is available. Alignment records original writable transforms in browser memory before writing; Restore last alignment rechecks item identity, locks, idle state and verifies readback. No automatic rollback, scene creation, live-output control or guaranteed recovery after disconnect. The snapshot is cleared on disconnect or reconnect and replaced by the next alignment. If OBS changes concurrently, inspect manually. Named profiles no longer silently evict old named profiles when full. Physical OBS acceptance is still required.

## 0.3.2 refinement
Twelve-step session party undo/redo (typing grouped by field); history retained across own successful publication but cleared on project replacement. Direct sprite search from each party slot, debounced partial search outside blind mode. Draft indicators, keyboard focus restoration and compact desk refinements. Sprite requests invalidated on changed selection or slot. Publish reconciles newer incoming live events. Browser test uses a valid synthetic PNG; no game artwork in tests.

## 0.4.x workspace upgrade
Design Studio, Live Command, Adventure Archive share the same schema-1 project. Use layout history, snapping, alignment and aspect lock in Design Studio. Live Command uses 1–6 to edit slots when focus is outside controls; Ctrl+Enter explicitly publishes when available. Use Projects > Apply design only to reuse saved composition and style without replacing adventure progress. Archive rule settings support 1–6 counted catches/misses per area; missed encounters can be excluded. Custom rule text is informational/private. Explicit Death is separate from Fainted. JSON recap stays private.

Reload local library without restarting; filter only the returned variants by palette or pose. Unverified fan-game and user-pack labels are explicit. Numbered forms and icon-cell semantics remain unknown; do not infer canonical names. Optional authenticated OBS rehearsal scene creates only a new scene and a 1920×1080 local overlay browser source, after collision/canvas/idle checks and confirmation. No existing source overwritten or broadcast deliberately switched. Setup can be partial if OBS fails; inspect manually. Add your capture sources beneath the overlay. Physical OBS validation remains required.

## 0.4.2 operational polish
Live party controls are above the preview. Design Studio reports overlapping visible regions without blocking intentional compositions. The Windows launcher checks Node version and waits for the KappaDex health endpoint before opening the control room. Source-only package generated after validation; Node remains required. No production release or physical hardware acceptance is implied.

## 0.5.0 production workflow
Use Draft/Published to compare the proposed and current published compositions; this is a KappaDex layout preview, not a video monitor of OBS. Design Studio exports/imports a versioned design-only JSON template, including user-supplied background artwork, but excluding adventure data and identity fields. Review background art before sharing. Projects supports exporting, renaming and explicitly deleting named profiles, with automatic checkpoints protected. OBS recovery persists in browser local storage before alignment begins; save a separate recovery JSON for durability. Restore requires matching collection, scene, source name/ID (UUID where supplied), unlocked sources and idle stream/record status. Do not use multiple operators or tabs concurrently. If the saved snapshot exists, restore it or export and explicitly discard it before another alignment. Source names alone are not a guarantee against reuse on older OBS versions. No real OBS hardware test has been performed.

## 0.6.0 interface
Desktop workspaces fit the window and independently scroll the inspector and main content. Design Studio includes a layer rail and fit-relative zoom, center guides, and session-only position locks (not saved in project files). Live Command has compact party controls, a single selected-slot editor and dedicated Artwork and Polls tabs. Archive shows recorded species and a private encounter timeline; artwork is shown only if already assigned in the party. Phone/tablet layouts stack controls; use on the same machine only. OBS output and save formats are unchanged.

## Release candidate
Use the validated portable Windows package from RELEASE.md. Export unpublished draft and OBS recovery separately. Stop the server with Ctrl+C before Backup-Data.cmd. See WINDOWS.md for data lock and legacy draft recovery guidance. Physical OBS acceptance is not yet complete.

## Curated startup — 2026-12-10
Open Play & stream, add Pokémon to the party, review preview and publish explicitly. Layout, scene presets, style, graphics, OBS/Twitch and projects are grouped under Settings. The new default design is for new projects; Settings > Layout & style > Apply KappaDex default design applies it to the draft only. The authorized private v0.2 Rejuvenation pack is the preferred default library and loads automatically from the existing library-pack directory. Public sprite redistribution remains unverified; public source and portable builds remain artwork-free. Existing private installer is unchanged and does not yet contain this new frontend.
