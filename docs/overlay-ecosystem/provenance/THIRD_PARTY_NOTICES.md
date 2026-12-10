# Third-party notices

## Integrated code: Clawmark
- Upstream: https://github.com/hardclaws/Clawmark
- Revision: e11a0abdd4959c812565e769dd628e3de2c27ef0
- Archive SHA-256: 5fae93e1dfa6ff53a62c33cd8242d5de89ca16f6472465b3383f65bf3ace55c1
- Source: src/ornaments.js, numeric-seeded RNG only. Adapted into standalone/public/render.mjs as starRandom, retaining the original integer operations; string hashing omitted and fixed seed used. No upstream runtime, network calls, dependencies, artwork, or full ornament system imported.
- SPDX: MIT. Copyright (c) 2026 Hardclaws. Full original license notice embedded in render.mjs alongside adapted code.

## External prototype artwork: Kenney
- Upstream: https://kenney.nl/assets/pattern-pack
- Pack: Pattern Pack 1.1; SHA-256 903051a40a0d9a62de5e87b03992a7084305453806102d1e7b9d13c210be93ac
- Source members: PNG/Default/pattern_72.png, pattern_16.png, pattern_24.png, pattern_56.png, pattern_47.png, pattern_46.png.
- SPDX: CC0-1.0 per bundled License.txt. Adapted by recoloring, tiling and encoding transparent 1280x720 WebP backgrounds in external design template JSON files. Full license and per-file hashes included in external package. No artwork committed to GitHub.

Other source archives remain candidates, not blanket-cleared for redistribution. Review dependency and per-file licenses before importing; retain required notices.


## Additional Clawmark adaptation
- Source: same revision and archive above, src/ornaments.js radialPath numeric polygon loop. Adapted in render.mjs as radialOrnament for fixed gear/bloom shapes; omitted general feature vector, smoothing, phrase interpreter and animation. Original MIT notice remains in module. Other frame, corner and panel controls are native KappaDex CSS/SVG.

## External Kenney panel skins (prototype)
- Source packs: https://kenney.nl/assets/ui-pack (2.0), https://kenney.nl/assets/ui-pack-sci-fi (2.0), https://kenney.nl/assets/ui-pack-rpg-expansion.
- 12 square PNG members copied byte-for-byte and renamed; per-file source archive SHA-256, member name, hash, dimensions and original CC0 licenses included in external ZIP manifest. No fonts or audio included. ZIP SHA-256: 5858ce84957239c335f72b47a77691f1a314e6e4e28e786a3acf9fd1ebffaab2.
- Nine-slice treatment in KappaDex is a prototype; individual scaling/appearance still requires visual review. No artwork or private links committed.
