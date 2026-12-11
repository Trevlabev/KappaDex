## One-step Studio installation

The Windows setup includes Electron and the application; double-click it and approve the installation once. Studio opens automatically and prepares its recording encoder before opening the workspace. If a compatible FFmpeg is missing, the setup consent covers a one-time approximately 198 MB checksum-verified download directly from upstream. If the internet is unavailable or encoder preparation fails, the application still opens and recording can be retried later. No Git, npm, Node.js, OBS, or command scripts are required for installed use. The first-time root checkout launcher consent similarly includes recording-engine preparation for normal mode; existing checkout runtimes do not force a new download. Development remains isolated and never broadcasts publicly. FFmpeg is not redistributed in the installer because corresponding-source distribution clearance remains outstanding.

## Studio quick start

Double-click the tracked `KappaDex.exe` in the repository root. First launch requires consent to acquire the pinned desktop runtime. Studio opens its own startup window; if the workspace cannot open, use Retry or Open diagnostics. No manual port or lock changes are normally required. In Studio, click **Connect HDMI**, select the card and audio, then **Connect & play**. **Program output** opens the local composed feed; recording and streaming require separate explicit actions. OBS is optional. Development opens the current checkout immediately and checks GitHub after startup; it never discards local work. The packaged setup is still the no-runtime-download option.

## Double-click from a local checkout

The **KappaDex Checkout EXEs** workflow synchronizes the two Windows x64 checkout launchers into the repository root. Pull main to obtain them once synchronization passes. A separate download is also available from the workflow artifact. `KappaDex.exe` opens the checkout's actual Studio desktop application; `KappaDex-Dev.exe` opens isolated development mode with the existing Git update supervisor (requires Git for Windows and a clean main clone). Both are native GUI launchers, not the full packaged app. They acquire the pinned Electron runtime once with consent and verify SHA-256 before extraction. No npm or Node installation is needed. The launchers are tracked generated files; the build workflow updates them directly on main, rejecting stale publication and never force-pushing. The packaged Studio setup remains the recommended standalone distribution outside a checkout. Source: desktop/checkout-launcher/main.go. Runtime v45.6.2 archive digest from official Electron release metadata: 0aa6bf239dec143cff672ff7e86ff8c1d4ff27b6539f604758d0607403905290. Windows first-run and update acceptance are pending.

## Studio recording recovery

In the dedicated Program output window, choose **Recover recording**, select a retained `.partial.mkv`, then choose a new MKV or MP4 destination. The original is never modified. Recovery succeeds only if the recovered file decodes; some abrupt interruptions may leave no recoverable frames. A compatible local FFmpeg is required. Recording requires at least 256 MiB available disk space initially; keep enough space for the whole session and MP4 finalization. For the first run, the encoder download requires consent. 1080p60 and GPU encoders remain target-hardware acceptance items, not guaranteed performance.

# Windows Studio executable

The **KappaDex Studio Windows EXE** Actions workflow builds a self-contained x64 `KappaDex-Studio-Setup.exe`, installing `KappaDex Studio.exe` and its bundled Electron runtime. No separate Node.js or OBS installation is required for the desktop application. Download the setup artifact only from a successful workflow. Direct Twitch streaming uses FFmpeg and offers a consent-based, checksum-verified one-time encoder download if a compatible installation is absent. The installer is unsigned; private sprite assets are not bundled.

# KappaDex Studio (desktop candidate)

Run **Launch-KappaDex-Studio.cmd** from a Git checkout. The first launch installs the pinned Electron runtime with your confirmation. Studio opens a dedicated desktop window and starts its local server; no OBS or external browser required. Close any existing KappaDex server first. **Live-Development-Studio.cmd** uses the isolated auto-updating development server; shell-code changes require restarting Studio. Use HDMI/camera inputs, select mixed audio, publish and open the dedicated program output. Record WebM from that output; press Esc in the program window to stop. Twitch encoding is experimental, offers optional verified FFmpeg acquisition, and is disabled in development mode. Bandwidth test is the default; public streaming requires explicit native confirmation. No stream key is stored; local process inspection can expose encoder arguments. Hardware capture, real Twitch ingest, and Windows GUI acceptance remain to be verified. OBS remains optional.

---

# Run KappaDex from your local repository (Windows)

Install Git for Windows and Node.js 22 or 24 LTS. Use a real Git clone of main, not a downloaded ZIP, for updates. Double-click **Launch-KappaDex.cmd** for the normal local control room (port 4180). **Update-and-Launch-KappaDex.cmd** checks a clean main tracking origin/main, fetches and fast-forwards only, then launches. Close any running KappaDex server first. **Live-Development-KappaDex.cmd** checks origin/main every 30 seconds, restarts only its own local server after a clean fast-forward, and refreshes the editor and overlay. Development uses port 4181 and ~/.kappadex-dev, separate from normal adventure data; the existing library is read from ~/.kappadex-live/library-pack. This is a development test environment, not a live broadcast mode; do not use it for an active stream. No automatic merge of divergent commits, reset, stash, or deletion. Keep the console open; Ctrl+C shuts down the server gracefully. Browser camera/HDMI/OBS connections need reconnecting after a development reload. Local working-tree modifications pause remote updates. Normal launch never fetches automatically.

---

# KappaDex Live

**Your Pokémon adventure. Your stream. One control room.**

KappaDex Live is a Windows companion for Pokémon and creature-collection game streams, built by GreenKappa Labs. Design your overlay, manage your team while playing, and keep a record of your adventure.

## Download & install

**Windows 64-bit · Version 1.0.0-rc.1 · 86 MiB**

[![Download KappaDex with Pokémon assets](https://img.shields.io/badge/Download-KappaDex%20Windows%20Setup-438763?style=for-the-badge&logo=windows)](https://drive.google.com/file/d/1Qiua8u7-MZBCQ6M7Ylv5GZfsKWKtdz1P/view?usp=drivesdk)

**[Download the complete Windows installer](https://drive.google.com/file/d/1Qiua8u7-MZBCQ6M7Ylv5GZfsKWKtdz1P/view?usp=drivesdk)** — private creator edition with Pokémon artwork included. If Google Drive asks for permission, request access from the owner.

1. Download and open `KappaDex-Live-Setup-Private-x64.exe`.
2. Confirm installation.
3. Choose to open KappaDex, or launch it from your desktop or Start Menu.
4. Open the built-in Setup panel when you're ready to connect OBS.

That's it. The installer includes the required runtime and automatically installs the artwork library on a fresh installation. Existing adventures and libraries are preserved. No separate software setup or command-line work is needed.

KappaDex opens in your default browser and runs locally on your computer. Keep its launcher window open while streaming. OBS is needed for broadcast integration, not for exploring KappaDex.

> **Release candidate:** Automated installation and application tests have passed. Physical OBS testing is still pending. The installer is unsigned; follow your Windows device's security policy if a warning appears.

## Make your stream your own

| Workspace | What you can do |
| --- | --- |
| **Design Studio** | Customize your stream layout, facecam, gameplay area, themes and reusable designs. |
| **Live Command** | Manage your six Pokémon, select sprites, adjust levels and counters, and publish updates to your overlay. |
| **Adventure Archive** | Track discoveries, encounters, challenge rules, milestones and saved adventures. |

The private creator edition includes artwork for **1,025 catalogued species and 7,888 battle and egg sprites**. Spoiler-aware search helps protect blind playthroughs. Artwork is local; KappaDex does not automatically fetch new-game information.

## Good to know

- No subscription, KappaDex account or AI service required.
- No administrator access normally required.
- Your adventures and artwork stay on your computer.
- Your stream overlay changes when you publish.
- Uninstalling the application preserves your saved adventures and artwork.

## Other downloads & help

The [public Windows setup without game artwork](https://github.com/Trevlabev/KappaDex/actions/runs/47559677604/artifacts/15949306860) is also available. This GitHub Actions artifact requires GitHub sign-in and extraction before running `KappaDex-Setup.exe`; it may expire after its 30-day retention period.

For technical help, see [Windows setup and troubleshooting](WINDOWS.md) and [release information](RELEASE.md). Developers can find source setup, testing, architecture and distribution details in the [developer guide](DEVELOPMENT.md).

---

A GreenKappa Labs product. KappaDex is an unofficial fan-oriented companion, not affiliated with or endorsed by the Pokémon rights holders. Game artwork is not included in the public repository or public installer. The private edition is restricted to authorized use; only use artwork you have permission to use.
