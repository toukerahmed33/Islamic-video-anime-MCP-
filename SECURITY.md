# Security & Privacy — Historical Islamic World Studio

## Privacy Posture
- Personal, single-user, local-first workspace.
- No public registration, multi-user accounts, tracking beacons, or mandatory cloud database.
- No API keys or secrets embedded in browser bundles.

## Implemented Safeguards
- **Input & Import Validation**: All `SKILL.md` frontmatter, Historical Knowledge entries, Project Memory imports, and Full Backup JSON files are validated with strict **Zod 4** schemas before touching IndexedDB.
- **No Silent Overwrites or Deletions**: Importing a colliding skill ID warns and archives the previous snapshot into `skillVersions`. Deleting records or resetting the database requires explicit confirmation through accessible `<dialog>` prompts.
- **Safe Markdown Rendering**: Skill previews use `react-markdown` with `remark-gfm` and safe React rendering (no `dangerouslySetInnerHTML`).
- **MCP Origin, CORS, Rate Limiting & Auth Middleware**:
  - `/mcp` validates the `Origin` header via `normalizeOriginHostname` (accepts bare hostnames or `http`/`https` URLs, rejects wildcards `*` and non-HTTP schemes) against `localhost`, `127.0.0.1`, `[::1]`, `req.hostname`, `APP_URL`, and optional `MCP_ALLOWED_ORIGINS`.
  - Preflight `OPTIONS /mcp` returns `204` with origin-scoped `Access-Control-Allow-Origin` only for validated origins (never `*`) and `403` for disallowed origins.
  - Sliding-window in-memory rate limiting enforces `120` requests/minute per IP on `/mcp` (`HTTP 429`, JSON-RPC `-32002`, `Retry-After` header).
  - Security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `x-powered-by` disabled) are set globally without blocking iframe preview embedding.
  - When `MCP_AUTH_TOKEN` is configured in the server environment, all `/mcp` requests require `Authorization: Bearer <token>` verified via `crypto.timingSafeEqual`. Starting in production without `MCP_AUTH_TOKEN` logs a startup warning.
  - Any Bearer token entered in the in-browser MCP Explorer stays strictly in React memory and is never persisted to `localStorage` or IndexedDB.
- **No Arbitrary Filesystem or Code Execution**: Tools operate strictly on in-memory packaged data and validated string inputs.
- **Production Hardening Note**: When running outside a container preview (e.g., on a personal machine), set `HOST=127.0.0.1` to bind strictly to localhost and configure `MCP_AUTH_TOKEN` (and `MCP_ALLOWED_ORIGINS` when accessed from a browser origin) before exposing `/mcp` over a network.
