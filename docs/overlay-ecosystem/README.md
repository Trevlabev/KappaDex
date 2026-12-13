# Overlay ecosystem acquisition — 2026-12-10

Research and staging only. Canonical application remains on main. No production changes, new runtime dependencies, or redistribution approval. Do not put artwork, archives, private storage links, secrets, or real user data in this public repository. Keep all raw downloads outside Git and the runtime asset library.

Run tools/overlay-acquisition/Get-OverlaySources.ps1 using Windows PowerShell 5.1 or PowerShell 7. Git is required for repository HEAD resolution. Use -IncludeLibraries to add optional rendering/integration libraries, -SkipRepositories or -SkipKenney to select source groups, and -Root to select a local or Drive-synced acquisition folder outside Git.

The external workspace contains:
- 01 Upstream Source Snapshots
- 02 Original Asset Packs
- 03 License and Provenance
- 04 Review and Quarantine
- 05 Approved Working Assets
- 06 Theme and Widget Prototypes
- 07 Release Exports

GitHub holds only source catalogs, code, specifications, public notices and synthetic tests. Original and adapted artwork stays external unless the existing public-repository policy is explicitly revised. Never use a repository license as blanket clearance for embedded artwork or audio. Review dependencies, security and per-file license, preserve notices and pin the source revision before integrating. Archive checksums identify downloaded bytes; they are not publisher authentication or clearance.

Design integration target: standalone/public/model.mjs, render.mjs, app.mjs and overlay.mjs, preserving schema 1 and shared draft/publish isolation. Prefer native CSS/SVG and no new runtime dependencies until benchmarked. No OBS writes or release promotion in this phase.

Status: scaffold only; downloader not executed against live sources. No runtime testing claimed.

## First runtime integration — 2026-12-10
Pinned Canvas Confetti code is integrated with an optional shiny celebration, manual preview and six original palette presets. External Tabler starter ZIP assembled from eight fetched outline paths; not bundled. Direct Kenney archive download blocked by network restrictions. No other repository imported. See provenance notices and current CI.

## Increment 2
Native data-only vector library supports external licensed JSON packs, local catalog/search/favorites, and bounded editable matte graphics persisted with design templates and published state. External Tabler vector pack prepared; see VECTOR-LIBRARY.md. No additional third-party runtime code or bundled artwork.

## Parallel acquisition increment — 2026-12-10
Run on a network-capable workstation from repo root:
```powershell
.\tools\overlay-acquisition\Get-OverlaySources.ps1 -IncludeLibraries
```
The optional catalog now includes Konva, Fabric.js, Moveable, Seriously.js, Tone.js, Howler.js, WaveSurfer.js and Lottie Web in addition to existing sources. Add -IncludeMediaPipe only when a large source snapshot is justified. Raw archives and manifests stay outside Git; use -SkipRepositories for asset-only acquisition or -SkipKenney for source-only acquisition. All archives remain pending review and are never executed automatically. PowerShell and live download execution are unverified in this chat environment.
The external KappaDex-Tabler-Broadcast-Pack-v1.json contains 30 outline designs and is compatible with the existing vector pack contract; prior starter pack overlap unknown. Importer and markup checks passed; browser acceptance pending. Acquisition remains concurrent with original feature work and release qualification. See BACKLOG.md and third-party notices.

## Bundled content policy supersedes staging-only artwork rule — 2026-12-10
Free distribution for GreenKappa Labs brand recognition. Rights-reviewed assets are intended to ship by default; acquisition scripts are developer tools, never user prerequisites. The 30-design Tabler pack is now embedded in shared source, with full MIT notice and pinned per-item URLs. Raw downloads, private art, unreviewed assets and archives remain external. Browser/packaging acceptance pending.

## Acquisition reconciliation — 2026-12-13 ET
Earlier scaffold-only status superseded by observed Drive listings: 15 source snapshot ZIPs, five Kenney original packs, provenance archive, approved v2 capture ZIP/exports, and three quarantined Pokémon UI packs. Separately Issue #26 records newer native media and game-tool acquisitions (12 of 14 after retry). Raw bytes and full per-file licenses still require verification, and duplicate snapshots are not new integrations. Use existing motion package/vector/effects controls. See canonical ASSET-AUDIT.md and BACKLOG.md for evidence, disposition and release gates; no parallel roadmap or raw private paths here.
