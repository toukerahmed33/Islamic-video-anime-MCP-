# HIWS Remote MCP Deployment Guide (Phase 9)

HIWS maintains **two completely separate systems**:
1. **HIWS Web App (`src/`)**: React + Vite + Dexie IndexedDB (local browser storage).
2. **HIWS Remote MCP Server (`mcp-server/`)**: Stateless Streamable HTTP server built with the official **`@modelcontextprotocol/server` v2.6.0** SDK.

> **Actual Current Status**: Prepared and verified locally. **NOT publicly deployed yet** — public deployment requires explicit user approval and Wrangler login/secrets.

## Free-First Hosting Architecture
- **Primary Target**: **Cloudflare Workers (Free Tier)** — confirmed zero `node:*` imports in the minified ESM bundle (`~732.5 KB raw / ~171 KiB gzipped`, well below the `3 MB` compressed free limit).
- **No Mandatory Paid Services**: No paid database, no paid LLM API, and no persistent filesystem required.
- **Alternative Target**: Any Node.js 20+ host supporting Express (`server.ts`, e.g., Render / Fly.io / Railway free tiers subject to provider sleep/bandwidth caps).

## Safe Environment Variables (Never Commit Secrets)
Copy `.env.example` or `mcp-server/wrangler.toml.example`:
- `MCP_AUTH_TOKEN`: Secret Bearer token protecting `POST /mcp` (set via `wrangler secret put` or host secret manager).
- `MCP_ALLOWED_ORIGINS`: Comma-separated browser hostnames allowed via CORS (no wildcards `*`).
- `ENVIRONMENT`: `development` or `production`.
- `APP_URL`: Optional canonical HTTPS web app URL.

## Quick Verification Commands
- `npm run worker:build` — Bundle `mcp-server/src/worker.ts` → `mcp-server/dist/worker.mjs`.
- `npm run worker:dev` — Run locally with Wrangler (requires `mcp-server/wrangler.toml`).
- `npm run worker:deploy` — Deploy to Cloudflare Workers production env (ONLY after explicit user approval & setting `MCP_AUTH_TOKEN` secret).
- `npm run test:mcp` — Run MCP protocol, Worker route, and security tests.
