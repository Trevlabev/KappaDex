# Twitch setup and audience parity — software-qualified preview

Desktop and Lite use the same operator controls, shared private moderated chat and opt-in redacted broadcast chat, plus read-only chat-driven voting (!vote 1 through !vote 4). No native Twitch poll management or chat sends. Use the purple Twitch header button; authorize the account, then verify all four subscriptions. Lite requires the studio Public Twitch app to register exactly `https://kappadex.site/lite/twitch-auth.html`; approve in the Twitch authorization tab and return to the original editor. Credentials remain in memory only; reload/expiry requires reconnect. One browser editor owns Twitch per origin, receivers get only the explicitly enabled program projection. Open voting with two to four options, show/hide the ticker explicitly, close voting, optionally copy closed results to the manual draft. Enabling chat does not publish older private history. No output starts automatically. Actual Twitch OAuth and CORS acceptance remain unverified until a real authorized rehearsal; no change to the developer console performed. Browser secure context, Web Locks, BroadcastChannel and WebSocket required. Integrated at 373f123; pre-merge and main software workflows passed. Actual account acceptance remains pending. For the video path, see the [creator quick start](../README.md). Twitch's browser beta can share Lite's clean Program output tab with audio; this alternative requires an actual combined rehearsal.

## Previous implementation notes

# Twitch setup — Desktop
Current qualified baseline: B3b private chat and read-only deletion/clear synchronization. This candidate adds a prominent purple **Twitch setup** icon button in the top header of Play, Adventure and Studio, plus a guided setup action. After qualification, use the current Desktop build (not an older designated installer).
1. Click **Twitch setup**. Choose **Connect Twitch & start chat**.
2. Select **Open Twitch authorization** and approve read-only chat on Twitch; copy the displayed code if requested. The activation page is Twitch-hosted. Return to KappaDex.
3. Wait for **Chat ready** (all four subscriptions acknowledged). Select **Open your Twitch channel**, type a test message in your own channel and confirm it appears privately. No stream is needed. If already authorized without guided intent, select **Start chat** explicitly.
4. Stop chat or disconnect when finished. Restart/expiry requires reauthorization; tokens are memory-only. If denied, expired, throttled or disconnected, follow the displayed diagnostics. A local status indicator is not evidence of real message reception until tested.
**Video output setup** opens the existing program/OBS setup surface; account authorization is not Twitch video transmission. Never paste a stream key into the chat authorization flow. No stream/recording starts from this setup action. Real video/OBS acceptance requires separate operator action and existing safeguards. Public chat projection, automatic votes, alerts, provider-side moderation writes and real account acceptance remain outstanding. Hide locally is not Twitch moderation. Lite does not support native Twitch chat. Existing offline and manual poll workflows unchanged.

## Prior documentation (historical)
# Twitch integration — private Desktop audience development

Current software: optional in-memory Device Code Grant authorization, explicit private read-only EventSub chat transport, local-only operator feed, Start chat, Stop chat, Refresh chat and Hide locally. No real account acceptance is claimed. Lite remains offline/browser-local and does not load the Desktop chat panel. Chat messages never enter project saves or overlays. Candidate B3b adds read-only provider deletion/clear subscriptions, withheld text until four subscriptions acknowledge, stale-buffer clearing and local diagnostics. The public widget remains gated; Hide locally is not a Twitch moderation action. No sending, automated voting, alerts or stream management. Existing manual polls remain available.

Open Play > Twitch. Connect and authorize your channel, then explicitly select Start chat. To erase the local session and private buffer, select Stop chat or Cancel / disconnect. Local hides affect only the current view and are not persisted. If the local connection fails the panel removes displayed text; recheck status before restarting. The B3b candidate applies provider delete/clear events to the private buffer, conservatively suppresses delayed messages and fails closed on subscription or frame errors. Actual provider acceptance remains unverified; do not use as public chat output.

## Historical authorization documentation (2026-12-10)

# Twitch integration — development increment (2026-12-10)

Current implementation: optional public-client Device Code Grant, token validation, account identity display and local disconnect. No actual Twitch chat, votes, EventSub, alerts or stream management are enabled yet. The studio-supplied public client ID is bundled by default; registration and live account authorization remain unverified. Existing manual polls, project state, OBS and offline features are unchanged.

## Studio prerequisite
KappaDex's public client ID has been supplied by the studio. For future registration changes, register KappaDex as a **Public** application at https://dev.twitch.tv/console/apps. Use a dedicated studio-controlled Twitch account and enable 2FA. The client ID is a public identifier, not an access token or client secret. Do not commit secrets or request them from streamers. For development, set the runtime environment variable KAPPADEX_TWITCH_CLIENT_ID before launching KappaDex. On Windows PowerShell, for example: `$env:KAPPADEX_TWITCH_CLIENT_ID = 'your-registered-client-id'`; then launch the app from that PowerShell session. The default public client ID is already configured in server.mjs. Streamers do not need to supply a client ID. The environment variable is only a developer override; set it to an empty string to disable Twitch.

Open Setup > Twitch or Live Command > Twitch. Click Connect Twitch, open the official activation page, approve the scope, and wait for the connected account name. Cancel/disconnect clears local authorization state. Revoke app access in Twitch account settings if desired. Access tokens are held in server memory only; restart or expiry requires reauthorization. Refresh-token storage, refresh and persistent login are deliberately deferred; credentials must never enter project exports, logs, broadcast payloads or screenshots.

Scope: user:read:chat (future read-only chat connection). No channel management or sending messages. Startup/initial authorization and periodic token validation via Twitch's validate endpoint. A failed validation clears the session. Same-origin POST routes, fixed HTTPS endpoints, bounded polling, timeouts and no redirects.

## Acceptance and next implementation
- [x] Studio-supplied public client ID configured by default.
- [ ] Test actual activation, denial, cancel, expiry, revoke, offline and reconnect.
- [ ] Implement EventSub WebSocket chat with a server-side token interface, session welcome/subscription, keepalive, reconnect, deduplication, bounded queue and safe text rendering.
- [ ] Chat-based vote counting (one vote per viewer, explicit open/close, preview/publish separation), retain manual polls.
- [ ] Read-only follower/subscriber/raid events with granular opt-in scopes, capability checks and mock/real event testing.
- [ ] Secure credential lifecycle (including refresh or clear reauthorization UX), physical OBS rehearsal and release packaging; do not promote as fully integrated before these tests.

References: https://dev.twitch.tv/docs/authentication/getting-tokens-oauth/ ; https://dev.twitch.tv/docs/authentication/validate-tokens/ ; https://dev.twitch.tv/docs/eventsub/handling-websocket-events/
