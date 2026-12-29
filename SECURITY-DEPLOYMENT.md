# HIWS Deployment Security Model (Phase 9)

## Secrets Management
- **Zero Hardcoded Secrets**: Never commit `MCP_AUTH_TOKEN`, API keys, `.env`, or `wrangler.toml` with secrets.
- **Cloudflare Workers**: Store `MCP_AUTH_TOKEN` strictly via `npx wrangler secret put MCP_AUTH_TOKEN --env production`.
- **Browser Client**: Tokens entered in HIWS **MCP Server** page live solely in React memory (`useState`)—never in `localStorage` or `sessionStorage`.

## Authentication & Authorization
- Static Bearer token checked with a runtime-agnostic **constant-time UTF-8 byte-XOR** comparison.
- HTTP `401` responses include `WWW-Authenticate: Bearer realm="hiws-mcp"` per RFC 6750.
- **Honest Compliance Note**: Static Bearer authentication is designed for single-user personal setups; it is **not** full OAuth 2.1 Authorization Server / Dynamic Client Registration.

## Network & Input Hardening
- **No Wildcard CORS**: `Access-Control-Allow-Origin` is echoed strictly for explicitly allowlisted hostnames.
- **Size Limit**: `512 KiB` body cap (`HTTP 413`, JSON-RPC `-32003`) enforced on both `server.ts` and Cloudflare Workers.
- **Schema Validation**: All 12 tool inputs and manual context exchange import bundles are strictly validated with **Zod 4**.
- **Security Headers**: `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer` on all responses.
- **Safe Error Responses**: Never leaks stack traces, tokens, or internal environment state.

## Token Rotation Checklist
If a token is ever pasted publicly or shared inadvertently:
1. Run `npx wrangler secret put MCP_AUTH_TOKEN --env production` with a new 32+ byte random string.
2. Update your Claude custom connector **API key** header immediately.
3. Re-run **Test Connection** in the HIWS web app.
