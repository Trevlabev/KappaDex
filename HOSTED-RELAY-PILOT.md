# Hosted relay pilot — Foundation 06

Status: development source only; no deployment or Twitch forwarding.

## Scope and trust boundary
The existing static Lite remains local-first. A compatible same-origin HTTPS reverse proxy may route only `/lite/__hosted-relay/*` to the separate localhost-bound Node service on port 4318. Never expose this port publicly. Default hosting must not route it until explicitly authorized. The application probes the same-origin status endpoint; no media or credential leaves the program window without an explicit invitation and confirmation. No CORS, arbitrary destination, Twitch key, encoder subprocess, retained media, or server-side file output in this mode.

## Operator setup (private staging only, not production)
Generate a fresh 256-bit random invitation and SHA-256 digest using a local trusted terminal. Give the raw invitation only to the intended tester; configure only its digest in the service. Do not commit either or put raw invitations in URLs, screenshots or logs. Set KAPPADEX_RELAY_ORIGIN to the exact HTTPS origin (no path) and KAPPADEX_RELAY_INVITE_HASHES to a comma-separated list of digests. Run `npm run relay:hosted-pilot` from standalone. Configure the reverse proxy to preserve the Origin header and forward the fixed route; require HTTPS, cap request bodies at 2 MiB, disable request body/header logging and caching, enforce edge rate limits, connection limits and request deadlines. Do not expose a public endpoint until reviewed and approved. Enter the raw invitation in the program monitor when the private hosted transfer test becomes available.

## Enforced defaults
- One concurrent session; one reserved 64 MiB session per process lifetime. Factory supports up to two concurrent and 128 MiB cumulative reserved budget, not exposed by the default server.
- One-use invite hash, opaque random 192-bit session bearer, exact Origin, consent marker, ordered chunks, 256 chunk maximum, 2 MiB per chunk, 75 s server TTL, 60 s browser recorder limit.
- Reserve the full session allocation at admission, never refund after completion, cancellation or expiry. Invalid ordering/oversize closes that session. Data is hashed in memory, discarded, and receipt verified against the local recording.
- No durable user identity or account authentication. Invitations and sessions are in memory; restarting resets configured invites and budget. Do not use replicas, automatic restart, or autoscaling as a production quota system. Rotate/revoke all pilot invitations after restart. No raw invite/session tokens in logs.

## Production gates
Actual HTTPS provider deployment, authenticated account ownership and revocation, persistent atomic quota ledger with hard spending ceiling across restarts/replicas, ingress and denial-of-service controls, media worker sandbox and credential isolation, provider cost review, Twitch Inspector physical acceptance, privacy notice/retention, long-duration tests and explicit release authorization. Digest receipt proves identical bytes received, not audio/video quality, transcoding or Twitch delivery.

Rollback: remove the private reverse proxy route and stop the local pilot service. The static Lite and local relay remain independent. No schema migration.
