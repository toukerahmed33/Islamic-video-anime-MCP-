# HIWS Standalone MCP Server (`mcp-server/`)

Stateless Model Context Protocol (MCP) server v2.0.0 built with the official **`@modelcontextprotocol/server` v2.6.0** TypeScript SDK.

## Capabilities
- **12 Phase 8 Tools** (`get_period_profile`, `get_city_profile`, `verify_historical_claim`, `search_knowledge_library`, `get_historical_timeline`, `create_character_profile`, `create_environment_profile`, `generate_scene_breakdown`, `generate_3d_scene_prompt`, `generate_camera_plan`, `generate_audio_plan`, `run_historical_qa`)
- **12+ Read-Only Resources** (`hiws://about`, `hiws://skills/catalog`, `hiws://history/*`, `hiws://production/*`, `hiws://quality/*`, plus dynamic `hiws://cities/{slug}`)
- **11 Reusable Prompts** (`historical-documentary` through `historical-quality-check`)

## Important Boundaries
- **No Automatic IndexedDB Sync**: Remote clients receive built-in packaged knowledge or explicitly supplied context only.
- **Auth Mode**: Supports optional static Bearer token (`MCP_AUTH_TOKEN`). It is **not** a full OAuth 2.1 authorization server.
- **Request Cap**: Enforces a `512 KiB` body limit on `POST /mcp`.

## Run Modes
- **Integrated Express Web App**: Automatically mounted at `POST /mcp` by root `server.ts`.
- **Local stdio Adapter**: `npm run mcp:stdio` (executes `mcp-server/stdio.ts`).
- **Cloudflare Workers Target**: See `src/worker.ts` and `wrangler.toml.example` (do **not** deploy publicly without explicit confirmation).
