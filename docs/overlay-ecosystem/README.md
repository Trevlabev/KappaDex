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

Status: initial native theme integration on feature branch; see PROJECT-STATE.md. Original archive acquisition is complete for the 20 supplied files; tsParticles was not supplied. First external design pack is in the private prototype workspace. No production release or runtime validation claimed.


Decorative component library implemented on feature branch: independent frame, ornament and panel styles, three additional patterns, and local PNG edge skins. See themes/README.md and validation. External Kenney Panel Skins v0.1 contains twelve source PNGs and provenance; import through Design Studio > Decorative components > Local panel edge skin (PNG). No public artwork or promotion.
