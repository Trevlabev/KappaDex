# Product specification
Three shared-state workspaces: Design Studio (composition, geometry, layer controls, history, style, four editable presets); Live Command (quick six-slot party operations, local spoiler-aware search, counters, explicit publish and optional OBS tools); Adventure Archive (named profiles, visual reuse, checkpoints, discovery summary, encounter/death records, optional per-area allowance, private notes, manual polls and JSON recap). Preserve prominent facecam. No required cloud, AI or account. Target a Pokémon streamer who wants minimal operational friction. Not an emulator, automated game detector or official Pokémon product. Game/fan artwork user-supplied; no canonical claims for unverified variants. OBS rehearsal scene creates new scene and overlay source only, requiring manual capture sources. Full Twitch integration and actual hardware acceptance pending.

0.5.0: portable visual-only templates, published composition preview (not video capture), named profile CRUD/export and explicit persistent OBS recovery. Background art may be included in templates; review before sharing. No automatic restore or broadcast controls.

## Distribution decision — 2026-12-10
Free-to-use public product for GreenKappa Labs brand recognition. Both editions should ship a useful, immediately available licensed creative library. User-imported packs are optional customization, not prerequisite setup. Do not infer redistribution rights for Pokémon or fan-game artwork from free pricing. No premium-content gate proposed for the standard library.

## Curated default / progressive disclosure — 2026-12-10
Default experience is Play & stream: six party slots, spoiler-safe Pokémon search, counters, note, preview and explicit publication. Archive is a separate primary destination. Settings contains composition, style, graphics, OBS, Twitch, profiles and connection setup. Default 1920×1080 Rejuvenation-inspired layout and palette replace creator-specific defaults for new projects only. Existing projects retain saved geometry/theme; explicit Apply KappaDex default design changes draft appearance only. Rejuvenation is the preferred sprite pack for the authorized private Desktop edition; public redistribution remains blocked pending rights clearance. Lite manual entry/authorized image import remains available.

## Quick Start / Smart Connect
Routine live actions accessible from primary workspace: add discovered Pokémon to first empty slot (exact preferred sprite on Desktop, manual entry on Lite), record encounter, increment shiny counter, polls, profiles and honest connection status. All mutations are draft-only until explicit publication. OBS scene creation/alignment remains explicitly confirmed and idle-only.

## Immediate media setup
Primary header exposes camera/audio setup in both editions; local camera and mic test uses explicit permission and releases on close. Windows Desktop can create a new OBS media rehearsal scene with native camera/mic and overlay after explicit confirmation, only idle. Lite does not broadcast media. Game and system audio remain OBS-managed.

Full stream setup: explicitly select game capture or game window; reuse/provision camera and mic, optional desktop audio, add published overlay, verify settings, leave output stopped. Mixer controls real OBS source gain and mute, only with idle confirmation; signal monitoring remains a future increment.

Main composition local webcam preview uses explicit permission and explicit Use in main preview. It is independent of the published overlay and stops on explicit stop, cancellation, device disconnect, navigation or OBS handoff.

Local preview supports game window sharing and local mic/game mixer. Lite may open an explicitly authorized same-origin output window; audio is opt-in and requires playback action. Desktop native OBS remains broadcast engine; no capture sent to third-party services.

Operator scene bank exposes seven draft scene presets including Starting soon, Be right back, Stream ended. Holding screens are original CSS/SVG, force capture and party regions absent in rendering, and silence mixed audio in opt-in Lite output. OBS audio is independent; fixed scene URLs remain fixed. Explicit publish required; existing layouts migrated by schema-1 defaults. Source dashboard reflects actual local tracks and local output handshake, not on-air state.

Party 04: manual HP percentage (unknown supported), health presets, status and level controls, named capture balls and custom ball labels, compact party cards and overlay vitals. Explicit Caught! queues the latest species-name popup for next publish, independent of counter/journal. Encounter form can explicitly opt into public species-name announcement. Default on, disable/preview in Settings → Layout & style; no replay on reconnect/initial snapshot and no holding-screen announcement. No automatic game-state detection. Original CSS graphics; candidate image archives remain private.

## Popup typography standard — 2026-12-10
Use Pixelify Sans SemiBold (600) for catch, encounter, shiny and future audience popup text. Sentence-case species names, compact event labels, subtle dark shadow, no logo-style lettering. Keep modern operator UI. Future overlay typography settings should expose bundled OFL fonts and optional authorized local fonts. Catch alert implemented first.

## Capture popup v2 — 2026-12-10
Four-second transparent procedural capture alert with independent latch token, three shakes, ring, bounded particles, and delayed Pixelify Sans 600 `Caught {name}!` text. No private ball or sparkle assets committed; this is a new original theme-colored procedural approximation of the documented prior effect, not a frame-exact conversion. Dynamic text matches the popup raster library style without importing 10,274 PNGs. Canonical-stage placement prefers upper-right gameplay, tests alternate positions and empty regions, uses compact graphic-rail fallback when no safe full zone exists, and omits alert if no safe region. Camera/chat/party protected; holding output suppressed. Reduced motion shows static text. Explicit publish remains required. Corrected first Lite legacy migration publication event gate and test server TTF MIME. Tests added; new CI pending.
