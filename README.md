# KappaDex Live

Local-first OBS companion for creature-collection game streams. Independent GreenKappa Labs product. Development version **1.0.0-rc.1**; not yet certified for production use.

## Download KappaDex Live — Windows x64

**Recommended: one-click Windows Setup.** No separate Node.js installation, manual ZIP extraction of the application, or administrator access is normally required.

| Edition | Download | Artwork |
| --- | --- | --- |
| Private creator edition | [**Download setup with Pokémon assets**](https://drive.google.com/file/d/1Qiua8u7-MZBCQ6M7Ylv5GZfsKWKtdz1P/view?usp=drivesdk) | Includes the v0.2 local sprite library. Restricted Google Drive access; request permission from the owner if needed. |
| Public application | [**Download Windows Setup**](https://github.com/Trevlabev/KappaDex/actions/runs/47559677604/artifacts/15949306860) | No game artwork. Sign in to GitHub, extract the build artifact and run `KappaDex-Setup.exe`. |

Private creator installer: 1.0.0-rc.1, 86 MiB, SHA-256 `12992b175b89b51cd5a5ea2312c8d70c09e8817ffa9022a4466cc187b3c8e5de`.

1. Download and double-click the setup executable.
2. Confirm installation and choose to open KappaDex.
3. Follow the built-in Setup instructions for OBS. The private creator edition installs its artwork automatically on a fresh installation; existing libraries and saves are preserved.

The installer is unsigned. Windows may show a security warning; follow your device's security policy. The candidate has passed automated Windows installation tests; physical OBS acceptance is pending. The public GitHub Actions artifact is retained for 30 days after its build and may expire. See [installer documentation](installer/README.md) and [release notes](RELEASE.md).

## Quick start — source alternative

Install a supported Node.js LTS release, download/clone this repository or extract the source-only CI package. Open standalone and double-click Start-KappaDex.cmd (Windows), or run `node server.mjs`. Open http://127.0.0.1:4180/. See [installation and OBS instructions](standalone/README.md). No runtime package dependencies, accounts or AI services.

Design Studio configures the broadcast layout. Live Command manages party and publishing. Adventure Archive stores private notes, encounter/death history and project profiles. Existing schema-1 backups remain supported. Export/import portable design-only templates, manage named profiles, inspect published versus draft composition, and persist/export OBS alignment recovery.

Game artwork is NOT included in the public repository or public installer. The separate private creator edition is access-restricted and intended only for authorized use. Only install artwork you have permission to use. KappaDex is an unofficial, independent fan-oriented tool; no endorsement is implied.

## Development
Run `cd standalone && npm test`. Browser suite: install Playwright 1.56.1 and Chromium, then run `node tests/browser-smoke.mjs`. See [CI](https://github.com/Trevlabev/KappaDex/actions), [project state](PROJECT-STATE.md), [agent instructions](AGENTS.md), [architecture](ARCHITECTURE.md), [backlog](BACKLOG.md), [asset audit](ASSET-AUDIT.md).

Source migration: GreenKappa-Labs commit 95c0faae0a67f6739d1ae547c02f1ab9acbd25fc, standalone v0.3.2. The studio retains its separate public demonstration.

## Portable Windows preview
Use the Windows x64 ZIP from the current validated Actions run. Extract the entire archive, read START-HERE.txt and launch standalone/Start-KappaDex.cmd. Bundled Node.js removes the need for a separate runtime installation. See WINDOWS.md. Unsigned development build; actual OBS and creator acceptance are still required.
