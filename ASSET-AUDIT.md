# Private asset audit — 2026-12-04
Both user-supplied ZIPs were opened locally. SHA-256 matches the existing installer (v0.2 also matches Drive metadata). ZIP v0.2 CRC test passed. Decoded every battle/egg PNG with Pillow, not just file headers.

| Pack | Species with battle/egg records | Battle/egg entries | Missing | Decode failures | Fully opaque | Review sheets |
|---|---:|---:|---:|---:|---:|---:|
| v0.1 | 1022 | 7876 | 0 | 0 | 0 | 60 |
| v0.2 | 1025 | 7888 | 0 | 0 | 0 | 57 |

v0.2 includes 6732 battle and 1156 egg assets; 8592 icon cells remain unmapped. The 57 exceptions include 34 64x32 icons, other nonstandard icon geometry, unusual battle sheets, shadow files and ambiguous filenames. Do not treat these as verified alternate forms. Catalog notes explicitly say form IDs are game-local, no official number mapping is inferred, palette conventions are inferred, icon semantics unmapped. Consequently no additional canonical semantic or animation mapping is asserted. Creator-authored labels and manually imported two-frame strips remain supported. No source artwork, catalog or private storage links are included in the public repository. Existing original studio mascot/mark are separate studio branding assets.

## Pokémon UI intake — 2026-12-10
71 candidate PNG assets (28 badges, 30 named ball renderings, 13 battle UI elements) archived privately for review. See docs/overlay-ecosystem/provenance/POKEMON-UI-ASSETS.md for archive checksums, inventory and release gates. No image bytes committed.
