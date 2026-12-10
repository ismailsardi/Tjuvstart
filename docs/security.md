# Security

How Tjuvstart protects learners' data and keeps its free-tier hosting from being abused. The privacy notice for learners is [PRIVACY.md](../PRIVACY.md).

## What there is to protect

- **A learner's Anthropic API key**, stored only in their browser.
- **Synced progress and the Google account ID and e-mail** of learners who sign in, stored by the sync API.
- **The hosting budget.** The API, database and speech synthesis run on free tiers, so anything that lets one client run up usage is treated as a security issue.

## Web app

- **Content Security Policy** (`apps/web/vite.config.ts`, checked by `e2e/security.spec.ts`). The page can only connect to itself, the Anthropic API, the sync API and Google sign-in, so an injected script could not send the API key elsewhere. GitHub Pages cannot set response headers, so the policy is a `<meta>` tag; `frame-ancestors` is not available that way.
- **No secrets in the bundle.** Only `VITE_SYNC_API_URL` and `VITE_GOOGLE_CLIENT_ID` reach the client, and both are public by design. The Azure Speech key is used at build time to record audio and only the MP3 files are published.
- No `dangerouslySetInnerHTML`, `eval` or third-party analytics.

## Sync API

| Concern          | Protection                                                                                                                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Sign-in          | Google ID tokens are validated server-side: signature against Google's published keys, issuer, audience (our client ID only), expiry.                                                            |
| Sessions         | 15-minute HS256 access tokens; 60-day refresh tokens stored as SHA-256 hashes, rotated on every use, with reuse detection that revokes the whole session. Expired tokens are deleted.            |
| Data isolation   | Every query is scoped to the account ID from the verified token. There are no endpoints that take an account ID from the client. Tests cover one learner trying to read another's records.       |
| SQL injection    | EF Core and parameterised interpolated SQL only.                                                                                                                                                 |
| CORS             | Only the configured web origins (`WebClient:AllowedOrigins`); no wildcard.                                                                                                                       |
| Request flooding | Per address: 300 requests/min overall and 20/min for sign-in and refresh. Per account: 60 sync or account calls/min. Rejected requests get `429` with `Retry-After`.                             |
| Storage abuse    | Request bodies are capped at 4 MB, a push at 500 changes of up to 16 KB each, and an account at 25 MB of synced data (`Sync:MaxBytesPerAccount`). A daily learner stores well under 1 MB a year. |
| Response headers | `nosniff`, `X-Frame-Options: DENY`, `Content-Security-Policy: default-src 'none'`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store`, and HSTS outside development.                      |
| Secrets          | `ConnectionStrings__Sync` and `Auth__SigningKey` are Container Apps secrets, never in source control. The image is chiseled, has no shell and runs as non-root.                                  |
| Personal data    | Export (`GET /v1/account/export`) and hard delete (`DELETE /v1/account`) are in the app. AI settings and recordings never leave the device.                                                      |

The rate limiter uses the client address from `X-Forwarded-For`, which the Container Apps ingress sets. The API must not be exposed without such a proxy in front.

## Cost ceilings

| Service              | Ceiling                                                                                                                                                                                                                                                                                                                                                                                 |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Azure Container Apps | `--max-replicas 1` at 0.25 vCPU / 0.5 GiB caps compute: kept busy all month it would use roughly €13 more than the monthly free grant. HTTP requests beyond the free 2 million a month are billed per million, and the app's rate limits cannot stop requests that have already reached the ingress. Pay-as-you-go Azure has no hard spending cap, so a budget alert is the safety net. |
| Neon                 | The free plan suspends compute or refuses writes at its limits; it does not bill.                                                                                                                                                                                                                                                                                                       |
| Azure AI Speech      | Used only in CI with a secret key. Pull requests from forks do not get the key. The free F0 tier stops at its monthly quota rather than billing.                                                                                                                                                                                                                                        |

## Dependencies

- NuGet audit runs on every `dotnet restore`, and the build treats its warnings as errors, so a vulnerable .NET package fails CI.
- Run `pnpm audit` before releases. Patches for transitive build tools are pinned with `overrides` in `pnpm-workspace.yaml`.
- Dependabot alerts and secret scanning with push protection should stay on in the repository settings.

## Reporting a vulnerability

Please use GitHub's private vulnerability reporting on this repository (**Security → Report a vulnerability**) rather than a public issue.
