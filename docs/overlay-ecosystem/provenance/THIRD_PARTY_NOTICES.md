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
