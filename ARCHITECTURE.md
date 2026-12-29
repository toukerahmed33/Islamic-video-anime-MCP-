# Architecture — Historical Islamic World Studio (v1.0.0)

## High-Level System Separation
HIWS maintains a strict boundary between the **local-first browser studio** and the **stateless remote MCP v2 server**:

```text
Browser SPA (React 19 + TypeScript + Vite 8 + Tailwind CSS v4)
  ├── src/App.tsx                 Code-split shell (React.lazy for 15 secondary pages; Dashboard eager)
  ├── src/pages/*                 16 studio views (Dashboard, Skills, Knowledge, Visual, Scene Builder,
  │                               Cinema & Audio, Memory & Continuity, MCP Server, Workflows, Settings & Backup, etc.)
  ├── src/components/*            Modular UI panels across skills, knowledge, visual, scene-builder,
  │                               cinema-audio, memory-system, and workflows
  ├── src/hooks/useStudioData.ts  Dexie init, live counts, MCP capability discovery
  ├── src/db/database.ts          Dexie.js v4 IndexedDB (hiws-studio-db, schema v8, 65 tables)
  ├── src/validators/*            Strict Zod 4 schemas (Phase 1–10 backward-compatible)
  └── src/services/*              Local engines: Skills, Historical Research, Visual Production,
                                  Scene Builder, Cinema & Audio, Project Memory, Workflow Engine,
                                  Backup/Restore (25 MB limit + duplicate scan), LCS Diff, ZIP/CSV/MD exports

Node.js Express Server (server.ts — port 3000)
  ├── GET  /api/mcp/health        Non-secret health & authRequired status
  ├── GET  /api/mcp/info          Capability catalog (22 tools, 15 resources, 11 prompts)
  ├── GET  /api/ai/providers      Server env configuration check (zero keys exposed)
  ├── POST /api/ai/execute        Optional server-proxied AI execution (requires userApproved=true,
  │                               same-origin guard, bounded 30 req/min rate limit, modelName regex,
  │                               hardened HTTPS URL check, redirect='error', 25s AbortController timeout)
  ├── POST /mcp                   Stateless Streamable HTTP MCP v2 endpoint (Origin + Bearer token + 512 KiB limit)
  └── Vite Dev Middleware / Static dist serving

Standalone Cloudflare Workers Build (mcp-server/src/worker.ts -> dist/worker.mjs)
  └── 19 standalone MCP tools, 0 node:* imports, 753.2 kB minified ESM bundle (ready to deploy after user approval)

Optional Desktop Stdio Adapter
  └── mcp-server/stdio.ts         serveStdio() via @modelcontextprotocol/server/stdio
```

## Key Architectural Decisions
- **Performance (Code-Splitting)**: All 15 non-dashboard pages load lazily via `React.lazy()` and `<Suspense>`, reducing the initial JavaScript bundle from `2,243.97 kB` (`525.56 kB` gzip) to `1,007.01 kB` (`294.40 kB` gzip).
- **MCP SDK v2**: Uses `@modelcontextprotocol/server` v2.6.0 and `@modelcontextprotocol/node` v2.1.3 with fresh per-request stateless `McpServer` instances.
- **No Unwired Fake Services**: Local rule-based workflows run honestly offline in the browser; external AI providers stay `configured_untested` or `not_configured` until explicitly tested with real server keys and user approval.
- **Safe Rendering**: Markdown preview uses `react-markdown` + `remark-gfm` with zero raw HTML injection.
