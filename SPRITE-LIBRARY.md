# Local sprite library (preview integration)

The public KappaDex page accepts an extracted user-supplied schema-1 catalog folder. No game artwork or private storage links are committed. Extract your own compatible pack to a folder; select that folder using the library file picker; enter two or more characters; choose a species, numbered form, pose and palette; assign to a party slot. Clear/reset removes the artwork. Images stay in the local browser session using object URLs. No files are sent to a server. Directory selection depends on browser support (desktop Chromium recommended).

The prepared Rejuvenation 14.0 pack has 1,025 species directories and 16,468 derived assets; only battle and egg sprites with known species and present files enter the selector. Icon cells are not yet semantically mapped. Shiny palettes, egg palettes and numbered forms are game-local; do not treat them as verified official game variants. No future-game information is loaded. Search is intentionally blank until the creator enters a query.

This is a real library integration for the **website preview**, not the standalone OBS control room. The reusable functions in sprite-library.js validate, index and search the catalog independently of rendering. The full local application must reuse the index and convert the chosen local File to its existing party artwork field before its explicit publish step. No live OBS output or persistent artwork selection is provided on the website. Reloading requires selecting the library again.

Rights: the pack is optional, user-supplied and not licensed for redistribution by this project. Keep source art outside the repository and public deploy output. Do not commit extracted files, catalog, archives or private Drive links.

Test: node --test tools/kappadex/sprite-library.test.cjs

## Party 02 — Lite control room
The private v14 pack was verified at 1,025 species / 7,888 battle and egg variants (installer/README.md). This does not certify every normal/shiny/form combination. Connect the existing extracted pack, use Export coverage report to audit indexed species and missing base normal/shiny artwork, and Fill missing party sprites to repair name-only entries without duplication. Unconnected Add now refuses silent name-only creation; explicit manual fallback remains. Local files only. The report is a local export and does not compare IDs against an external canonical roster.

## Party 03 — audited default online catalog
See docs/DEFAULT-SPRITE-COVERAGE.md and pinned default-sprites.mjs. 1,025/1,025 base normal and shiny, 1,347/1,351 normal and shiny form records; 1,025 base species with animated-file entries for both palettes; four Koraidon/Miraidon ride variants absent. Tree presence only, not decoded or license clearance. Lite requests selected public images on demand from the pinned PokéAPI sprite host, animation-first fallback; no bulk image bytes committed. Local folder overrides are optional in Settings → Sprites. Desktop retains installed local library. PokéAPI LICENCE.txt asserts CC0 for the repository and acknowledges Pokémon Company copyright; no independent grant of Pokémon artwork rights established. Default service is online; assigned images persist in local project data. Private Rejuvenation archive unavailable for current per-file audit.
