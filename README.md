# KappaDex

**Your Pokémon adventure. Your stream. One control room.**

KappaDex is a free Pokémon creator companion from GreenKappa Labs. Play your game, manage your party and PC, record your adventure, and put your gameplay, camera, Pokémon graphics and animations on stream.

**[Open KappaDex Lite — no download](https://kappadex.site/lite/)** · [Windows Studio downloads and release information](https://kappadex.site/download/) · [Twitch Creator Dashboard](https://dashboard.twitch.tv/)

## Start here: choose how to stream

| I want to… | Use |
| --- | --- |
| Stream with no downloads or OBS | **Option A: Lite + Twitch's browser streaming beta** |
| Stream and record directly from a Windows app | **Option B: KappaDex Studio** |
| Keep using my existing OBS setup | **Option C: OBS** |

You do not need Git, coding, a KappaDex account or an AI subscription to use the creator workflows. Twitch requires your own account. KappaDex is currently a preview (1.0.0-rc.2); automated software tests passed, but real Twitch transmission and creator-PC acceptance are not yet certified.

## Option A — Stream from your browser (try this first)

Use Chrome or Edge on your computer. Twitch's [browser streaming beta](https://help.twitch.tv/s/article/stream-from-browser?language=en_US) supports sharing a browser tab with audio. This lets Twitch do the streaming while KappaDex supplies the finished picture. The combined KappaDex-to-Twitch workflow has not yet been physically rehearsed; check the picture and sound before going live.

### 1. Set up KappaDex

1. Open your Pokémon game, then open [KappaDex Lite](https://kappadex.site/lite/).
2. Click **Inputs → Share game** for a game running on your PC. Select only the game window, not your entire desktop. For a console connected through a USB capture card, choose **Inputs → HDMI capture**, select the card and its audio device if available, then **Connect to gameplay**.
3. Click **Inputs → Camera & mic** if you want a facecam or microphone. Allow the relevant device permissions. Select your actual devices and check the preview.
4. In **Play**, check that your game appears. Use **Studio** if you want to customize the layout, then **Publish graphics** (the button wording may vary with edition or state).
5. Click **Program output**. In its separate tab/window, choose **Enable output audio** if you want KappaDex to supply sound, then **Clean output** to hide operator controls. Press H to restore controls if needed.
6. Keep both KappaDex tabs open. The Program output is what viewers should see; the Control Room is private.

### 2. Connect the finished picture to Twitch

1. In another tab, open [Twitch Stream (Beta)](https://dashboard.twitch.tv/stream). Sign into **your own** Twitch account.
2. Choose **Main Scene**. Set the stream title and category at the top.
3. Click the screen-share control below the preview (the monitor icon). Select the **Chrome tab** or **Edge tab** containing KappaDex's Program output, not the KappaDex editor, your Twitch dashboard or the entire screen.
4. Enable **Share tab audio** in the browser's sharing prompt. If tab sharing is unavailable, a separate window may work, but window audio support varies by browser and computer.
5. Check Twitch's preview. Fit the KappaDex picture to the scene if needed. If you already have your camera, chat or alerts in KappaDex, avoid duplicating them in Twitch's scene. You can still use Twitch's own alerts if desired.
6. If KappaDex supplies both game sound and your microphone through the shared tab, mute Twitch's separate microphone input to avoid double audio. Alternatively, use Twitch's microphone directly and omit that microphone from KappaDex. Use headphones and test which audio reaches the preview; do not assume screen share carries every source.
7. Check the entire picture, audio and privacy before clicking **Go Live** in Twitch. When finished, end the stream **in Twitch**, then stop sharing and close the program tab.

> A Twitch warning that its camera is blocked does not mean the shared KappaDex picture is broken. If your facecam is already visible inside KappaDex, you may not need Twitch's separate camera. Do not allow another device unless you intend to use it. If the beta is unavailable or the audio cannot be made reliable, use Option B or C instead.

**No stream key, OBS or KappaDex relay is required for this screen-share method.** It is Twitch's own browser broadcaster, not native Lite streaming. A public KappaDex-hosted relay is not available.

## Option B — Windows Studio: stream directly without OBS

The standalone Windows Studio app includes the native desktop runtime. You do not need a repository clone, Node.js, Git or OBS.

### 1. Install

The last software-qualified HARK baseline is available for private creator rehearsal (not a newly designated public release). The subsequent A/V correction is undergoing Windows qualification; do not treat the earlier baseline as accepted for audio or background playback.

**[Download Windows Studio Setup — HARK baseline](https://github.com/Trevlabev/KappaDex/actions/runs/49078632764/artifacts/16661292396)** · [Portable HARK baseline](https://github.com/Trevlabev/KappaDex/actions/runs/49078632764/artifacts/16661746199)

- Requires GitHub sign-in. These are temporary CI artifacts; verify their availability before distribution. If expired or inaccessible, ask Trevor for a verified current package; do not download an unknown replacement.
- Extract the ZIP, then double-click `KappaDex-Studio-Setup.exe`. The installer is unsigned; follow Windows security policy. Do not disable security protection.
- On an upgrade, first export your adventure and back up your existing project and artwork. Close all older KappaDex windows/launchers before installing or opening the new build.
- Open **KappaDex Studio** from the Start menu. The installer includes Electron; a compatible FFmpeg recording/streaming encoder may require a one-time consent-based, checksum-verified download (about 198 MB). If preparation fails, KappaDex can still open; retry encoder preparation when connected to the internet.
- Public packages do not include privately archived Pokémon artwork. Use optional authorized artwork imports only.

### 2. Connect your game and camera

For the A/V follow-up package after qualification, extract the entire portable ZIP and double-click `START KAPPADEX.bat` instead of installing. `OPEN SEPARATE WORKSPACE.bat` opens a separate persistent workspace without deleting existing data. See `START STUDIO.txt`.

**Headphones:** listen to the game directly. Leave Program headphone monitoring off; the native broadcast and recording mixer is separate. Select HDMI audio where applicable. A Windows game-window share may return video only. Whole-display computer audio is an explicit choice that includes other playback and notifications; Studio disables its local monitor for that capture route to prevent feedback. Do not play the live Twitch preview into captured system audio. Isolated per-application audio is not yet implemented.

Follow Option A's KappaDex setup steps using the installed app. Select **720p30** initially in the Program output controls; increase quality only after a successful test. A requested capture mode is not a guarantee of performance.

### 3. Test recording first

1. Open **Program output** and check that game, camera, graphics and audio are correct.
2. Select **Record** and save a short recording (MKV is the recovery-safe option).
3. Click **Stop output**; play the saved file to confirm game audio and microphone are present once each, with acceptable synchronization.
4. If recording fails, fix it before attempting Twitch. Keep enough free disk space. For interrupted recordings use **Recover recording** with a retained partial MKV and a new destination; recovery is not guaranteed.

### 4. Test and start Twitch

1. Sign in to your own Twitch account and open [Settings → Stream](https://dashboard.twitch.tv/settings/stream). Copy your stream key privately. Never send it to another person, enter it into chat, or show it on stream.
2. In the KappaDex Program output window select **Twitch**. Paste the key into the **Twitch stream key** field.
3. Leave **Bandwidth test (not public)** checked, then choose **Start Twitch output**. Open [Twitch Inspector](https://inspector.twitch.tv/) and check that the test reaches Twitch and remains stable. Stop the output when finished.
4. Only after successful testing, set your title/category in Twitch and repeat the output setup with **Bandwidth test (not public)** unchecked. Read and accept the public broadcast confirmation only when you intend to go live. Do not also press Go Live in Twitch's browser broadcaster or start OBS output.
5. Confirm your channel is live from another device with headphones or muted playback. When finished choose **Stop output** in KappaDex and confirm Twitch is offline.

The native encoder exists; the current A/V correction must pass Windows qualification and actual Twitch ingest, hardware performance and physical audio/video synchronization remain unaccepted. See [Twitch Inspector help](https://help.twitch.tv/s/article/guide-to-using-twitch-inspector?language=en_US) and [stream key help](https://help.twitch.tv/s/article/twitch-stream-key-faq?language=en_US).

## Option C — Existing OBS users

You can use the clean KappaDex Program output as a window capture in OBS. Configure audio in OBS so each source is captured once. For Desktop graphics-only integration, use a 1920 × 1080 OBS Browser Source at `http://127.0.0.1:4180/overlay`, above your existing game and camera sources. Keep KappaDex open and publish graphics. Use the unpinned URL to follow scene changes. Lite uses browser-local state, so a separate OBS browser source may not share the editor's project or media. See the [OBS and local runtime guide](standalone/README.md). OBS setup actions must be performed while idle and explicitly confirmed.

## Twitch chat and viewer voting (optional)

This is separate from transmitting video. You can connect your Twitch account without starting a stream.

1. Click the purple **Twitch setup** button in KappaDex.
2. Choose **Connect Twitch & start chat**, then follow the Twitch authorization prompts. Desktop may ask you to copy a device code. Return to KappaDex.
3. Wait for **Chat ready** and verify the correct channel. Open your own channel and send a test message yourself.
4. Chat stays private unless you explicitly enable the public chat display. Do not enable it unless you want messages on stream.
5. Set up a question and two to four options in the viewer voting controls. Open voting and explicitly show the results ticker. Viewers type `!vote 1`, `!vote 2`, `!vote 3` or `!vote 4` for their choice. Each eligible viewer can vote once. Close voting when finished; hide/reset the display as needed.
6. Disconnect when done. Reload or token expiry may require authorization again.

The shared chat/voting software passed synthetic browser and runtime checks. Real Twitch authorization, chat and moderation events remain unverified. Lite requires the studio's Public Twitch application to have the exact callback `https://kappadex.site/lite/twitch-auth.html` registered. If setup fails, report the message to Trevor (never your token or key); you can still use the browser screen-share or native video path without linking KappaDex chat. These are KappaDex chat polls, not Twitch's native channel polls. See [Twitch setup details](docs/TWITCH.md).

## While playing

Camera and gameplay areas display the bundled HARK idle loops when their live sources are unavailable. Customize or disable either under **Studio → Animations & Popups → Idle screen animations**. Publish to update Program output.


| Where | What to do |
| --- | --- |
| **Play** | Record acquisitions, update your six-Pokémon party, manage the PC, change scenes and control media. |
| **Adventure** | Review your recorded Pokémon, discoveries, encounters, history and private journal. |
| **Studio** | Arrange graphics, choose scenes, customize the layout and privately preview animations. |

**Saving your adventure, publishing graphics, connecting Program output and starting a stream are different actions.** A saved change may not yet be visible to viewers. Publish when needed; the app protects unpublished layout edits from automatic publication. Catching Pokémon is currently manual; KappaDex does not yet automatically detect Rejuvenation game events. Imported or restored history does not automatically trigger live effects.

## Before each stream

- [ ] Game and camera look correct in Program output.
- [ ] Game audio and microphone can be heard without echo or double sound.
- [ ] No private editor, journal, credentials or unrelated windows are visible.
- [ ] Correct Twitch account, title and category.
- [ ] A test recording or preview checked before public output.
- [ ] Know where to stop the stream in whichever broadcaster you chose.

## If something goes wrong

| Problem | What to try |
| --- | --- |
| Black game picture | Reconnect the correct game window or capture card in Inputs. Check game/device permissions. |
| Camera or microphone blocked | Allow the device in browser/Windows privacy settings for the app that actually needs it. Close conflicting camera apps. |
| Graphics do not change | Publish graphics; check Program output is connected and showing the intended scene. |
| Twitch preview is black | Share the Program output tab again, not the private editor. Check that Clean output still shows the composition. |
| No sound or echo | Enable intended program audio, check tab-audio sharing or the native recording, use headphones and remove duplicate mic/audio sources. |
| Twitch chat does not connect | Check correct account, readiness and authorization; report the error without credentials. Chat is optional for broadcasting. |
| Stream stutters | Stop the test, select a lower output quality, check internet upload and Twitch Inspector. |
| App fails to open | Close duplicate launchers, use Retry or Open diagnostics; do not delete project files or locks blindly. |

## Developers and advanced setup

Most creators should not use the repository launchers. Contributors: [Development guide](DEVELOPMENT.md) · [Windows installation and troubleshooting](WINDOWS.md) · [Local runtime and OBS](standalone/README.md) · [Lite capabilities](LITE.md) · [Release qualification](RELEASE-QUALIFICATION.md) · [Hardware rehearsal](HARDWARE-REHEARSAL.md).

For Windows source checkouts, the tracked `KappaDex.exe` launches the current local Studio checkout after consent to obtain the pinned runtime. `KappaDex-Dev.exe` is isolated development mode with a clean Git checkout and Git for Windows; public streaming is disabled there. The existing `Launch-KappaDex.cmd`, `Update-and-Launch-KappaDex.cmd`, `Live-Development-KappaDex.cmd`, `Launch-KappaDex-Studio.cmd` and `Live-Development-Studio.cmd` workflows remain available for contributors. Do not use automatic development reloads during a stream. See the developer and Windows guides before using them.

---

A GreenKappa Labs product. KappaDex is an unofficial fan-oriented companion, not affiliated with or endorsed by Pokémon or Twitch. Only use assets you have permission to display. Core projects and artwork stay local; streaming and optional Twitch integration communicate with Twitch. The public download designation has not changed.
