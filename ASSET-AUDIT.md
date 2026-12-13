## KD-10A / KD-12A — research update, 2026-12-12 ET
[CONFIRMED] Official Rejuvenation download page https://rejuvenationgame.com/download advertises V14 for Windows/macOS/Linux and an integrated updater; it lists Discord integration, not a documented general-purpose gameplay telemetry API. Exact installed creator patch/version and save format remain UNKNOWN. Community troubleshooting thread https://www.rebornevo.com/forums/topic/80419-v14-~-savefile-troubleshooting/ search excerpt references Game.rxdata; full thread inaccessible, so file location/format for Anthony's installation is not certified. Next: authorized disposable new-game fixtures for before/after save, capture, swap, evolution, restart; fingerprint version, investigate bounded inert parsing (never execute Ruby Marshal object deserialization on untrusted input), detect partial writes and stale snapshots, compare normalized state before proposing events. Save observation cannot prove instantaneous in-battle detection. No game modification, private data acquisition or redistribution. Official asset guidance https://rejuvenationgame.com/asset-usage-permissions restricts custom battle UI, Aevian/Rift/Karma forms, crests, maps and certain audio/art; mod-specific allowance is not blanket permission to distribute a separate creator application or third-party Pokémon IP. Preserve private import option and seek file-level permissions. No new assets bundled.

# Private asset audit — 2026-12-04
Both user-supplied ZIPs were opened locally. SHA-256 matches the existing installer (v0.2 also matches Drive metadata). ZIP v0.2 CRC test passed. Decoded every battle/egg PNG with Pillow, not just file headers.

| Pack | Species with battle/egg records | Battle/egg entries | Missing | Decode failures | Fully opaque | Review sheets |
|---|---:|---:|---:|---:|---:|---:|
| v0.1 | 1022 | 7876 | 0 | 0 | 0 | 60 |
| v0.2 | 1025 | 7888 | 0 | 0 | 0 | 57 |

v0.2 includes 6732 battle and 1156 egg assets; 8592 icon cells remain unmapped. The 57 exceptions include 34 64x32 icons, other nonstandard icon geometry, unusual battle sheets, shadow files and ambiguous filenames. Do not treat these as verified alternate forms. Catalog notes explicitly say form IDs are game-local, no official number mapping is inferred, palette conventions are inferred, icon semantics unmapped. Consequently no additional canonical semantic or animation mapping is asserted. Creator-authored labels and manually imported two-frame strips remain supported. No source artwork, catalog or private storage links are included in the public repository. Existing original studio mascot/mark are separate studio branding assets.

## Pokémon UI intake — 2026-12-10
71 candidate PNG assets (28 badges, 30 named ball renderings, 13 battle UI elements) archived privately for review. See docs/overlay-ecosystem/provenance/POKEMON-UI-ASSETS.md for archive checksums, inventory and release gates. No image bytes committed.
