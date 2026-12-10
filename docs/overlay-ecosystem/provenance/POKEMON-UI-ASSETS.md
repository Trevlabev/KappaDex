# Pokémon UI asset intake — 2026-12-10

Status: archived for review; **not approved for public redistribution or runtime bundling**.

Three user-supplied/derived UI packs were archived in the private KappaDex Overlay Ecosystem review-and-quarantine collection. No private storage links or image bytes belong in public Git.

| Archive | Individual PNGs | Archive bytes | SHA-256 |
|---|---:|---:|---|
| KappaDex-Pokemon-Badge-Assets.zip | 28 | 434019 | de11ec9927f7ce29f1cbb0878c21b03b8789eec2519929739b45dbe764b37c4b |
| KappaDex-PokeBall-Named-v2.zip | 30 | 3668566 | 6c1dd376c40ffabdaf64f82482184d8df693c1ea9582f4f5bff82c503d1b8b53 |
| KappaDex-Battle-UI-Assets.zip | 13 | 12922 | ec09f69f77eb6d9afd1c43b6cafb76c8729984b30aef3de3bf458565903a2111 |

## Inventory

- Badges: 19 type labels (18 standard types plus unknown), 3 damage categories, 6 status labels; RGBA PNG, 192 × 68 pixels. Extracted from a supplied image.
- Balls: 24 primary designs and six alternate renderings; RGBA PNG, 384 × 384 pixels. Mixed generated derivatives and source-sheet crops, including a lower-native-resolution group; identifications are provisional. Pikachu-themed Ball is a descriptive custom label, not a verified official ball. Green S Safari Ball is an anime-design label. Original unnamed archive is superseded for working purposes by Named-v2.
- Battle UI: two gender symbols, one composite HP/EXP/level panel and ten digit glyphs; RGBA PNG, native dimensions. Panel 468 × 159, male 23 × 33, female 23 × 37, digits 28 pixels high and 28–33 pixels wide. Extracted from supplied pixel artwork. Composite panel is not yet a dynamic widget.

## Integration requirements

1. Establish source provenance and applicable permissions for each group, including stock-reference-derived designs. Generated derivatives are not presumed rights-cleared.
2. Review transparency, dark/light contrast, naming and source fidelity; split HP/EXP elements if building a dynamic widget. Verify pixel scaling and avoid distorting source art.
3. Define stable semantic IDs, optional local imports, accessibility labels and original/rights-cleared defaults. Preserve schema-1 migration and draft/publish isolation.
4. Only after explicit clearance, add approved bytes to canonical shared asset paths and sync Lite; test both editions. Until then, no public downloads, embedded image data, private links or automatic fetching from private storage.

## Verification

All three local ZIPs passed integrity checks; 71 non-preview PNG entries were opened and confirmed RGBA with dimensions recorded above. Drive upload and listing confirmed all three archive names and byte sizes, with files reported not shared. Remote cryptographic readback and full visual/pixel review were not performed. This intake is documentation only, not application integration or release approval.
