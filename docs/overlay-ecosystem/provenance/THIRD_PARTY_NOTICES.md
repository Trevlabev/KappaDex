# Third-party notices

## Integrated code

- canvas-confetti 1.9.4, Kiril Vatev, ISC. Upstream commit `20eebad51dde793070c373d594099a7ed8d96e22`, `src/confetti.js` blob `3eec864ebf6d07511b062d77cc3047c2108c6ee2`, LICENSE blob `d703e2ecc9af0d5919992e4326d7f85ca8e7c95f`. Vendored as `standalone/public/vendor-confetti.mjs`: exact source plus local ESM wrapper and complete license header. No npm/runtime dependency; useWorker disabled, bounded 80 particles and 5 s cleanup, reduced motion respected. Upstream: https://github.com/catdad/canvas-confetti/tree/20eebad51dde793070c373d594099a7ed8d96e22 .

## External staging only

- Tabler Icons MIT, Paweł Kuna, commit `39628b9e7bed71aa7a75afb565faeadc6ce9c272`: eight verified outline path designs, adapted as 16 light/dark SVGs in external starter ZIP with license and upstream blob manifest; not bundled; converted externally to an importable vector JSON pack with the complete MIT notice and pinned source URL on each item. Runtime supports user-selected pack import; no Tabler artwork committed. https://github.com/tabler/tabler-icons/tree/39628b9e7bed71aa7a75afb565faeadc6ce9c272 .
- Kenney: Pattern Pack publisher page indicates CC0; archive download failed in available environment. No pack acquisition or individual file verification claimed.

 Do not treat candidate repositories or downloaded archives as approved. For each approved source record upstream URL, exact commit or archive SHA-256, file path, authors, license text and SPDX identifier, modifications, dependency review, rights decision and required notices. Retain original license text with any future distribution.

## External broadcast pack — 2026-12-10
Tabler Icons, MIT, Paweł Kuna, same pinned commit 39628b9e7bed71aa7a75afb565faeadc6ce9c272; license blob 3e82379dab3fe93d9ee22251949604ed63ddea39. 30 outline designs retrieved via GitHub and adapted into external KappaDex-Tabler-Broadcast-Pack-v1.json. Exact upstream source URL and full notice on each entry; separate manifest lists per-file upstream blob IDs and extracted path checksums. JSON SHA-256 3c64186a9564bfe30a35b0e7fd5a174d4a3f694ecbd355280cfa0f1b7eeffe6e. No raw SVG markup is imported; runtime provides viewBox and styling. Import and markup tests passed; no browser acceptance or prior-pack deduplication. No artwork or archive committed. No additional third-party runtime code approved or integrated.

## Bundled broadcast graphics — 2026-12-10
User authorized distribution of rights-cleared standard content. The same 30 Tabler outline designs from the previously acquired MIT pack are embedded as path-only data in standalone/public/components.mjs and generated docs/lite/shared/components.mjs. Complete MIT license constant is included in both and each placed asset retains its notice/source. Pinned source commit and license blob are recorded above. No new executable third-party dependency, raw archive or private artwork. No claim of broader Pokémon artwork rights.

## Pokémon UI candidate artwork — 2026-12-10
User-provided badge and battle UI source images and mixed Poké Ball derivatives remain unverified for redistribution. Private intake only. See [asset intake](POKEMON-UI-ASSETS.md). No new public licensed artwork or runtime dependencies.

## Pixelify Sans — 2026-12-10
SIL Open Font License 1.1; Copyright 2021 The Pixelify Sans Project Authors. Google Fonts revision 0971bed9ebd93c249db44ee5a31ec097da47fe24; font blob 2d7eb388ee499fbcf3e992723ec409c095640104; license blob 6aa5bfbae9e8654b83e5fff942b9540830403022. Unmodified 79,160-byte variable TTF, weight 400–700; shipped as pixelify-sans.ttf and full pixelify-sans-OFL.txt in canonical/shared Lite paths. No new runtime dependency. Used for catch popup weight 600.
