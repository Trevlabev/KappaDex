# KappaDex Live

Local-first OBS companion for creature-collection game streams. Independent GreenKappa Labs product. Development version **1.0.0-rc.1**; not yet certified for production use.

## Quick start
Install Node.js 20+ (22 recommended), download/clone this repository or extract the source-only CI package. Open standalone and double-click Start-KappaDex.cmd (Windows), or run `node server.mjs`. Open http://127.0.0.1:4180/. See [installation and OBS instructions](standalone/README.md). No runtime dependencies, accounts or AI services.

Design Studio configures the broadcast layout. Live Command manages party and publishing. Adventure Archive stores private notes, encounter/death history and project profiles. Existing schema-1 backups remain supported. Export/import portable design-only templates, manage named profiles, inspect published versus draft composition, and persist/export OBS alignment recovery.

Game artwork is NOT included. Only install artwork you have permission to use. KappaDex is an unofficial, independent fan-oriented tool; no endorsement is implied.

## Development
Run `cd standalone && npm test`. Browser suite: install Playwright 1.56.1 and Chromium, then run `node tests/browser-smoke.mjs`. See [CI](https://github.com/Trevlabev/KappaDex/actions), [project state](PROJECT-STATE.md), [agent instructions](AGENTS.md), [architecture](ARCHITECTURE.md), [backlog](BACKLOG.md), [asset audit](ASSET-AUDIT.md).

Source migration: GreenKappa-Labs commit 95c0faae0a67f6739d1ae547c02f1ab9acbd25fc, standalone v0.3.2. The studio retains its separate public demonstration.

## Portable Windows preview
Use the Windows x64 ZIP from the current validated Actions run. Extract the entire archive, read START-HERE.txt and launch standalone/Start-KappaDex.cmd. Bundled Node.js removes the need for a separate runtime installation. See WINDOWS.md. Unsigned development build; actual OBS and creator acceptance are still required.
