# MCP Setup & Claude Connection — HIWS v1.0.0

HIWS includes a separate **stateless Model Context Protocol (MCP) v2 server** built with the official `@modelcontextprotocol/server` v2.6.0 SDK and Streamable HTTP transport.

> **Important Data Boundary:** A remote HTTPS MCP server **cannot read your browser's local IndexedDB**. It serves packaged historical/production tools, resources, prompts, and workflow validators. To share your personal workspace records with an AI client, export them from **Settings & Backup**.

## What the MCP Server Exposes
- **Express server (`/mcp`)**: **22 tools**, **15 resources**, **11 prompts**.
- **Standalone Cloudflare Workers build (`mcp-server/dist/worker.mjs`)**: **19 tools** (12 Phase 8 historical/visual/production tools + 7 Phase 10 workflow tools), `753.2 kB`, `0` Node built-in imports.
- **Health endpoint**: `GET /api/mcp/health` (returns status, version, runtime, and `authRequired` flag—never any secret).
- **Catalog endpoint**: `GET /api/mcp/info` (non-secret list of available tools, resources, and prompts).

## Security Settings Before Public Exposure
1. **Always set `MCP_AUTH_TOKEN`** to a long random secret on your hosting platform (e.g., Cloudflare Workers Secret or server env var).
   - **Current runtime status**: `authRequired: true` (`MCP_AUTH_TOKEN` is configured on this server; unauthenticated `/mcp` requests return HTTP `401`).
   - **Important limitation**: Authentication uses a **static Bearer token**, not full OAuth 2.1. Only share the token with trusted clients you control.
2. **Configure `MCP_ALLOWED_ORIGINS`** if browser clients call `/mcp` directly. Wildcards (`*`) are rejected.
3. **Request size limit**: Requests over `512 KiB` (`524,288` bytes) are rejected with HTTP `413`.

## Deploying the Standalone Worker (When Ready)
Deployment is **manual and requires your explicit approval**. To deploy to Cloudflare Workers Free tier:
1. Copy `mcp-server/wrangler.toml.example` to `mcp-server/wrangler.toml` and set your worker name.
2. Run `npm run worker:build` to produce `mcp-server/dist/worker.mjs`.
3. Store your token as a Worker secret: `npx wrangler secret put MCP_AUTH_TOKEN`.
4. Deploy with `npx wrangler deploy -c mcp-server/wrangler.toml`.
5. Test `https://<your-worker>.workers.dev/health` from your Android browser.

## Connecting from Claude / Compatible MCP Clients
1. In your MCP client's remote server / connector settings, enter the HTTPS endpoint ending in `/mcp`.
2. Provide the Bearer token in the `Authorization: Bearer <YOUR_TOKEN>` header if the client supports custom Bearer headers.
3. Note: Live external Claude connection has **not been tested** against a publicly deployed URL yet because public deployment awaits your approval.

See also `CLOUDFLARE-WORKERS.md`, `CLAUDE-CONNECTION.md`, `MCP-TOOLS.md`, and `MCP-TROUBLESHOOTING.md` for detailed reference guides.
