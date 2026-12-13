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
