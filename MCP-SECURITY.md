# HIWS MCP Security Model (Phase 8)

## Authentication Mode (Honest Disclosure)
- The server supports an optional **static Bearer token** via `MCP_AUTH_TOKEN` (`Authorization: Bearer <token>`), verified using a runtime-agnostic constant-time UTF-8 byte-XOR comparison.
- **Important Limitation**: This is personal-use static Bearer authentication — it is **NOT** a full OAuth 2.1 Authorization Server or Dynamic Client Registration (DCR) implementation. Hosted remote AI connectors that require OAuth 2.1 need an OAuth gateway placed in front of this server.

## Transport & Browser Controls
- **No Wildcard CORS**: `Access-Control-Allow-Origin` is echoed strictly for explicitly allowed hostnames in `MCP_ALLOWED_ORIGINS` (plus `localhost` / `127.0.0.1` / `[::1]` / `APP_URL`). Wildcard entries (`*`) and non-HTTP(S) schemes are rejected.
- **In-Memory Client Token**: The browser `MCP Server` page keeps any test Bearer token strictly in React memory (`useState`), never writing it to `localStorage` or `sessionStorage`.
- **Request Size Limit**: `POST /mcp` enforces a strict `512 KiB` body cap (returning HTTP `413` JSON-RPC `-32003`) both on Content-Length and while streaming bytes in Express.
- **Input & JSON Validation**: Malformed JSON returns HTTP `400` (`-32700`). Tool inputs are validated strictly with Zod 4.
- **Security Headers**: Responses include `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer`.
- **Zero Secret Leakage**: Errors return safe generic messages without stack traces, presented tokens, or environment values.

## Rate Limiting
- The integrated Express endpoint enforces an in-memory per-IP rate limit of `120 requests / minute` (returning HTTP `429` with `Retry-After`). Cloudflare Workers deployments should also configure edge rate-limiting rules as desired.

## Islamic & Historical Safeguards
- Requests attempting to visually depict Prophet Muhammad ﷺ or fabricate quotes attributed to him are blocked by `checkIslamicAndHistoricalSafeguards()`.
- Claims without supplied primary/academic sources never receive fabricated citations.
