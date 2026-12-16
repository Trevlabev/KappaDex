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

## Acquired interface and sound assets — 2026-12-15 ET (candidate)
Kenney UI Pack 2.0, UI Pack: Sci-fi 2.0 and Interface Sounds 1.0; exact archived License.txt for each states Creative Commons Zero (CC0-1.0), credit Kenney (https://kenney.nl/). No source archives, private Pokémon art, or third-party executable code are included. Selected vector path geometry adapted to the existing monochrome 24-unit stroke component contract; selected Ogg audio bytes unchanged. Sounds are explicit local-speaker auditions only, not Program mixer channels or automatic broadcast effects. System audio or microphone capture may include audible local sounds; audition off-air.

- kenney_ui-pack.zip — https://kenney.nl/assets/ui-pack; archive SHA-256 `a8a14a234911eb648c062622915c93e79e94e97cb7f9f375a70f6617f1174318`; exact License.txt SHA-256 `69f7eaa5e05913b4d09cf5848f75390b5c3c9a409ef8555777803d9ca0c171fb`.
- kenney_ui-pack-space-expansion.zip — https://kenney.nl/assets/ui-pack-space-expansion; archive SHA-256 `4ae5a4949b71ba6c08bfb4d4708b3880915782f7deae7bc5872e1d56f0a668af`; exact License.txt SHA-256 `80e091ef18f6b88becb3b7c2306c159d16217ca620bfa21b7177582c72924221`.
- kenney_interface-sounds.zip — https://kenney.nl/assets/interface-sounds; archive SHA-256 `f2193d072726d6758a5f7871b2dcc54dcce0d5c35c6f0a62f92549b327c81232`; exact License.txt SHA-256 `f7966c773bbed0eca6a9c75081c44a178b38eae112724dbb5fdfbd4192d118a9`.

Exact selected entries (source bytes SHA-256; for vectors, zero-based source path index and adapted path SHA-256):

- `Vector/Blue/arrow_basic_e_small.svg` (`6e9d4df67f5108d2816553ecc807a2d0f4e1ac27e59bbee125ffc73ee8513d51`), path 2 → `kenney-arrow-basic-e-small` (`c7ca1fe474074fb6e11601735d2d8509aace9a686109cc2f4aecd90faa2dee42`).
- `Vector/Blue/arrow_basic_n_small.svg` (`f0d02505b7a3ccbc7272bd1f030a72b66a0055c4d112b4f877540da43b6f7b7e`), path 2 → `kenney-arrow-basic-n-small` (`15efbb610fa3f72e7097cf61d4198e67fd223c253cae202c8c64dcceb6771152`).
- `Vector/Blue/arrow_basic_s_small.svg` (`16c7817a82eee183ee0895bbe46d684c58e8b98ab9c8c698f384c80ac257178c`), path 2 → `kenney-arrow-basic-s-small` (`2bebf1ded0f02cb01c98350388554f9c687a28cdea8f5220fc381ac8d2ee92f6`).
- `Vector/Blue/arrow_basic_w_small.svg` (`4472020125cd8125021a0952849ed8071cee55cead4d4501859abcb567b05006`), path 2 → `kenney-arrow-basic-w-small` (`2ed16d68797941ef60f3e5bbb8a8be1d051f0c19d1a825b56ceffa58e0f4cefa`).
- `Vector/Blue/icon_checkmark.svg` (`110c4b3d96a82d75871b4def766552d245745076f4f4764274b20216dd66588c`), path 0 → `kenney-icon-checkmark` (`8c1a3647be974ed8cde26939f6a96993d477e500be455cd8c9abe3b8e488e64c`).
- `Vector/Blue/icon_cross.svg` (`08cbeece658c877682faed0921266a2789dc02409418cfaf7e8eec0105165411`), path 1 → `kenney-icon-cross` (`fadf748e1a7804332a51cd552cbbc2fd8d4a5531ae050bf8e19b049044021ad9`).
- `Vector/Blue/star_outline_depth.svg` (`2872807a9e6beb8fb04a03dcaa8549ca0cc277dc5bebd2667b0bc1f4cb7cebdd`), path 1 → `kenney-star-outline-depth` (`b5bbb31e05a88bd49fa268f752f1f539c63122ca65f0d7cc0b977c4a17dea414`).
- `Vector/Blue/crosshair_color_a.svg` (`b52156babd9a5529738a887d652aa31df577fa6b69dee6f2e492da284cdb4baa`), path 1 → `kenney-crosshair-color-a` (`993e163af6312d58ef5e37ca6ce6cbd041a6bbded2663a87f7804b89176ac0a4`).
- `Vector/Blue/crosshair_color_b.svg` (`ae31e2fcbbb53126bd85f78d57b5cc62bf1f8646ad9cd9c2019c147cc2e1bf97`), path 1 → `kenney-crosshair-color-b` (`46f60914d0e73f029f0da09ab8e2377574357c719661f968ff85e8b140934f71`).
- `Vector/Blue/crosshair_color_c.svg` (`ca3ee73105bc4b666221ad01d60d43cecacde9a765525cf26d52089d5d7ffebb`), path 1 → `kenney-crosshair-color-c` (`3404def15ea091acb7fdb9584f6a1d3efaa7038484126792253f47d6d42408be`).
- `Vector/Blue/crosshair_color_d.svg` (`708dc062f2860cab90e86c65be9a0e7183e6c91ff9293425e0dd11641bd8aaf3`), path 1 → `kenney-crosshair-color-d` (`6ba45985eae023e053fdb0f4cdbb6bcc2a284b9006978e60b523fe280eda77b7`).
- `Audio/confirmation_001.ogg` (`063564703b6094d70718a3e787a55cc9141611e4ecd6b6637f8828f79b4a8c3a`), exact Ogg bytes, explicit audition.
- `Audio/select_001.ogg` (`aec0c31ea934a35936ae0d2ab8fac8123c93aa5647f935853a58dbaf90278b7a`), exact Ogg bytes, explicit audition.
- `Audio/drop_001.ogg` (`692ee3a6f1821402ca649ff735bee9591dc4846c8098fc7d6a90fd15fa57c1af`), exact Ogg bytes, explicit audition.
- `Audio/open_001.ogg` (`a27c6bb0df7da1e6af5dd5937593c98bc58b6e513f42fe6a3254cd6a6949c648`), exact Ogg bytes, explicit audition.
- `Audio/switch_001.ogg` (`3b74efad87f1e69dbd1d05c5ad952ab90859b5a3d11da6ec5bd79b4f03b42afa`), exact Ogg bytes, explicit audition.
- `Audio/error_001.ogg` (`46e67425d16339772e8d328fb36a49426c9467418686e11beeb71ff84b0f6433`), exact Ogg bytes, explicit audition.

License: https://creativecommons.org/publicdomain/zero/1.0/. Full original license text retained in private acquisition evidence.
