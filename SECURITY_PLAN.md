# Security Plan — HIWS Motion Studio

> Note: Existing [`SECURITY.md`](./SECURITY.md) covers baseline v1 studio protections and is preserved untouched. This document (`SECURITY_PLAN.md`) defines the security controls for the **existing MCP/Express server** and the **planned Motion Studio Rendering Orchestration layer**.

---

## 1. Current Verified Controls (Already Active)

| Control | Implementation Location | Status |
|---|---|---|
| **Timing-safe Bearer Auth** | `mcp-server/src/security/auth.ts` (`verifyBearerToken`, UTF-8 XOR accumulator, no `node:crypto` dependency) | Active when `MCP_AUTH_TOKEN` is set (static token, **not** full OAuth 2.1) |
| **Origin Allowlist / Scoped CORS** | `mcp-server/src/index.ts`, `auth.ts` (`MCP_ALLOWED_ORIGINS`, `APP_URL`, no wildcard `*`, rejects wildcards/`javascript:`) | Active |
| **Request Payload Caps** | `512 KiB` on `/mcp` (`HTTP 413`, JSON-RPC `-32003`); `256 KiB` on `/api/ai/execute`; `25 MB` on local backup imports | Active |
| **Rate Limiting** | `server.ts`: bounded in-memory `Map` (max 5,000 buckets), `120 req/min` on `/mcp`, `30 req/min` on `/api/ai/execute` | Active (Node Express); add Cloudflare Rate Limiting rules at edge for production Worker |
| **SSRF Protection** | `server.ts`: `isSafeExternalHttpsUrl()` + `redirect: 'error'` on `OPENAI_COMPAT_BASE_URL` / external provider calls | Active |
| **Explicit User Approval for External AI** | `server.ts`: `POST /api/ai/execute` requires `userApproved: true` + same-origin check + `25s` AbortController timeout | Active |
| **Zero Client Key Leakage** | API keys live exclusively in server/Worker secrets (`GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_COMPAT_API_KEY`, `MCP_AUTH_TOKEN`). Never stored in IndexedDB or exposed by `/api/ai/providers`. | Active |
| **Security Headers & Safe Errors** | `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, sanitized JSON errors (zero stack traces or secrets leaked) | Active |
| **Safe Markdown Rendering** | `react-markdown` + `remark-gfm` with zero raw HTML injection | Active |
| **Islamic & Historical Safeguards** | `mcp-server/src/utils/safeguards.ts` hard-blocks Prophet Muhammad ﷺ visual depictions and fabricated quotes | Active |

---

## 2. Planned Rendering & Agent Security Controls (Phases 05–07)

1. **Render Agent Authentication**
   - Each external Render Agent authenticates with a dedicated scoped secret (`RENDER_AGENT_TOKEN` stored only in Cloudflare Worker secrets / agent env), distinct from user `MCP_AUTH_TOKEN`.
   - Prefer short-lived per-job signed claim tokens for pulling inputs and uploading outputs.
2. **HMAC-SHA256 Webhook Verification**
   - Every callback to the Control Plane must include `WebhookSignatureHeaders`:
     - `x-hiws-signature-256`: hex HMAC-SHA256 over `${timestamp}.${rawBody}` verified in constant time (Web Crypto `crypto.subtle`).
     - `x-hiws-timestamp`: reject replay requests outside ±300 seconds skew.
     - `x-hiws-delivery-id`: deduplicate idempotently.
3. **Allowlisted Render Operations (Command Injection Prevention)**
   - Control Plane rejects any `operation` outside `ALLOWLISTED_RENDER_OPERATIONS`.
   - Render Agent uses parameter arrays with `shell: false`—never interpolates user prompts, filenames, or titles into shell strings.
   - `.blend` scene files undergo `blender_validate_blend_scene` with `--disable-autoexec` to block embedded malicious Python scripts!
4. **Upload Validation & Path Traversal Protection**
   - Enforce strict MIME type allowlists (`image/png`, `image/jpeg`, `image/webp`, `video/mp4`, `audio/wav`, `audio/mpeg`, `text/vtt`, `application/octet-stream` for `.exr`/`.blend`), max byte quotas per asset class, and SHA-256 verification.
   - Reject user-supplied file paths containing `..`, null bytes, or absolute prefixes; assign opaque UUID object keys.
5. **Private Storage & Ownership Boundaries**
   - Rendered assets in R2/S3-compatible storage stay **private by default** and are served only via short-lived signed URLs scoped to the owning `project_id`.
   - Enforce strict project/user ownership checks when multi-user auth is added.
6. **SSRF & Webhook Callback Guard**
   - All `webhook_callback_url` and external adapter endpoints must pass HTTPS-only public-host validation (blocking loopback, link-local, RFC1918 private IPs, and cloud metadata IPs `169.254.169.254`), with `redirect: 'error'`.
7. **Quotas & Cost Abuse Protection**
   - Cap concurrent active `RenderJob`s per project, enforce max shot duration per adapter, and require explicit user approval before submitting any job where `adapter.capabilities.requires_paid_api === true`.
8. **Cloudflare Secrets Hygiene**
   - `mcp-server/wrangler.toml` contains **zero** secrets. Provision `MCP_AUTH_TOKEN`, `RENDER_AGENT_TOKEN`, and `WEBHOOK_SIGNING_SECRET` solely via `wrangler secret put` or Cloudflare Dashboard Secrets.
9. **Auth Upgrade Path**
   - Current static Bearer token auth is documented honestly as personal-use auth (not OAuth 2.1). When remote multi-user connectors require OAuth 2.1 + PKCE + DCR, place an OAuth-compliant gateway in front of `/mcp`.
