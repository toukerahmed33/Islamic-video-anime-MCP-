# HIWS MCP Architecture (Phase 8)

HIWS intentionally separates two independent systems:

1. **HIWS Web Application (`src/`)**: React 19 + TypeScript + Vite + Tailwind CSS + Dexie.js IndexedDB (Schema v7, 57 tables). Runs locally in the user's browser and holds all personal research records, skills, visuals, scenes, audio plans, and project memory.
2. **HIWS MCP Server (`mcp-server/`)**: Separate, stateless TypeScript server built with the official **`@modelcontextprotocol/server` v2.6.0** SDK using **Streamable HTTP** transport.

## Storage Boundary
The remote MCP server **cannot and does not read browser IndexedDB automatically**. It exposes:
- Built-in curated packaged reference data (`mcp-server/src/utils/packagedData.ts`)
- Rule-based planning/QA tools that accept explicitly supplied user context (`context` field)

## Deployment Targets
- **Integrated Express Server (`server.ts`)**: Serves `POST /mcp` alongside the web app on port `3000` (12 Phase 8 tools + 3 legacy v1 aliases = 15 tools).
- **Standalone Cloudflare Workers (`mcp-server/src/worker.ts`)**: Runtime-agnostic Fetch handler (`handleMcpFetchRequest`) ready for HTTPS deployment via Wrangler (`mcp-server/wrangler.toml.example`).
- **Local stdio Adapter (`mcp-server/stdio.ts`)**: Run locally via `npm run mcp:stdio` for desktop MCP clients.

## Shared Request Pipeline
Every HTTP MCP request passes through:
1. Origin allowlist validation (`isOriginAllowed`) — no wildcard `*` CORS
2. Scoped CORS headers for allowed origins and `OPTIONS` preflight
3. Optional timing-safe static Bearer token verification (`MCP_AUTH_TOKEN`)
4. Strict `512 KiB` body limit (`HTTP 413`, JSON-RPC `-32003`)
5. JSON syntax validation (`HTTP 400`, JSON-RPC `-32700`)
6. Stateless `createMcpHandler(() => createHiwsMcpServer(), { legacy: 'stateless' })`
7. Safe error handling (never leaks secrets or stack traces)
