# Vector graphics library — increment 2 (2026-12-10)

In Design Studio, open **Graphics**. Import the external `KappaDex-Tabler-Vector-Pack.json` file, search or filter favorites, and select a graphic to place it. Edit X/Y, size, opacity or stroke; choose the current theme accent, duplicate or remove. Coordinates use the 1920 × 1080 composition. Graphics are clipped to the background matte (beneath existing panels, with transparent game/camera/chat cutouts). They are shared across scenes. Default position is the left matte margin; adjust for custom layouts. Publish explicitly to update OBS. Layout undo/redo includes placement and edits.

The browser-local catalog is independent of a project and bounded to 64 graphics. Clearing it leaves placed graphics intact. Each placed item embeds its path geometry, source and license in schema-1 decor, and therefore travels with design templates, backups and profiles. A project can hold up to 12 placed graphics. Browser storage failure is reported during import; the catalog is not part of the offline data-folder backup. Keep the original pack separately.

## Pack contract (v1)
JSON format `kappadex-vector-pack`, version 1, assets array. Each entry has a unique lowercase ID, display name, array of 1–24 SVG path d strings in a 24 × 24 viewBox, source reference and full license notice. Import is limited to 512 KB. Only path command/numeric characters are accepted. Arbitrary SVG/HTML, scripts, images, URLs as rendering inputs, styles, filters and external resources are not executed or rendered. Source and license metadata are retained as text. Import only assets you have rights to use. No auto-fetch or ZIP extraction.

Starter pack: eight Tabler outline designs, MIT license, pinned revision `39628b9e7bed71aa7a75afb565faeadc6ce9c272`. External JSON pack assembled from staged SVGs, not committed to the public repository. Source geometry is unchanged; stroke color and size are runtime parameters. See [third-party notices](provenance/THIRD_PARTY_NOTICES.md).

This increment is a decorative vector library, not a generic widget runtime. Raster asset packs, sound effects, arbitrary widget layouts, scene-specific placement and drag-and-drop are not implemented here.

## Built-in library — 2026-12-10
30 built-in broadcast icons appear immediately without importing anything. The earlier 64-item limit applies to personal imports, not built-ins; the 12 placed graphics limit still applies. Existing personal catalog entries and favorites remain stored under the original key. Clear imported graphics leaves built-in designs and placed project content intact. Imports are optional and do not add identical copies of bundled IDs. Conflicting new IDs are rejected; pre-existing personal entries retain precedence. No raw SVG execution. Source includes full MIT notice and pinned per-icon URLs.
