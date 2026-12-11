# KappaDex developer guide

This guide is for contributors and developers. Most Windows users should use the installer linked in [README.md](README.md).

## Quick start — source alternative

Install a supported Node.js LTS release, download/clone this repository or extract the source-only CI package. Open standalone and double-click Start-KappaDex.cmd (Windows), or run `node server.mjs`. Open http://127.0.0.1:4180/. See [installation and OBS instructions](standalone/README.md). No runtime package dependencies, accounts or AI services.

## Build and test

Run `cd standalone && npm test`. For browser testing, install Playwright 1.56.1 and Chromium, then run `node tests/browser-smoke.mjs` from standalone.

## Architecture and development resources

- [CI workflows](https://github.com/Trevlabev/KappaDex/actions)
- [Current project state](PROJECT-STATE.md)
- [Agent instructions](AGENTS.md)
- [Architecture](ARCHITECTURE.md)
- [Backlog](BACKLOG.md)
- [Asset audit](ASSET-AUDIT.md)
- [Installer build instructions](installer/README.md)

Source migration: GreenKappa-Labs commit 95c0faae0a67f6739d1ae547c02f1ab9acbd25fc, standalone v0.3.2. The studio retains its separate public demonstration.

## Portable Windows preview
Use the Windows x64 ZIP from the current validated Actions run. Extract the entire archive, read START-HERE.txt and launch standalone/Start-KappaDex.cmd. Bundled Node.js removes the need for a separate runtime installation. See WINDOWS.md. Unsigned development build; actual OBS and creator acceptance are still required.

## Distribution integrity

Private creator installer: 1.0.0-rc.1, 86 MiB, SHA-256 `12992b175b89b51cd5a5ea2312c8d70c09e8817ffa9022a4466cc187b3c8e5de`.

Do not commit or redistribute private artwork or asset-inclusive binaries publicly. See [release information](RELEASE.md) for current validation and acceptance boundaries. Existing schema-1 backups remain supported.

## Canonical main and Windows checkout — 2026-12-10
Commit routine changes directly to main. Root Launch-KappaDex.cmd opens the stable local checkout, Update-and-Launch-KappaDex.cmd safely fast-forwards clean main before launch, and Live-Development-KappaDex.cmd polls origin/main every 30 seconds using isolated test data, port 4181 and graceful restart. No forced reset or stash. A downloaded ZIP cannot auto-update; clone with Git. Auto-reload is development-only and persists draft first. Physical Windows acceptance remains required. Do not use automatic update mode for an actual stream.
