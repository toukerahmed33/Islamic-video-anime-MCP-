# Architecture — Historical Islamic World Studio (HIWS Motion Studio)

> **Phase 01 Repository Audit & Target Modular Architecture**
> This document records the verified current HIWS codebase (audited directly on disk) and defines the extensible control-plane / execution-plane architecture for **Podcast + 2.5D + Full 3D + Hybrid** photorealistic cinematic production.

---

## 1. Verified Repository Audit Summary

| Area | Verified Implementation on Disk |
|---|---|
| **Frontend SPA** | React `^19.0.1`, TypeScript `^7.0.2`, Vite `^8.3.0`, Tailwind CSS `^4.3.3` (`src/App.tsx`, 15 lazy-loaded pages + eager Dashboard) |
| **MCP SDK & Version** | `@modelcontextprotocol/server` `^2.6.0`, `@modelcontextprotocol/express` `^2.0.3`, `@modelcontextprotocol/node` `^2.1.3` |
| **Cloudflare Worker Entry** | `mcp-server/src/worker.ts` → bundled via `npm run worker:build` to `mcp-server/dist/worker.mjs` (`esbuild`, zero `node:*` imports) |
| **Wrangler Config** | `mcp-server/wrangler.toml` (`name = "hiws-mcp-server"`, `env.production = "hiws-mcp-server-prod"`, `compatibility_date = "2025-04-01"`, `compatibility_flags = ["nodejs_compat"]`) |
| **MCP Transport** | Stateless Streamable HTTP via `createMcpHandler(..., { legacy: 'stateless' })` in `mcp-server/src/index.ts`; Express mount in `server.ts` (`/mcp`); desktop stdio adapter in `mcp-server/stdio.ts` |
| **Existing MCP Surface** | **41 standalone tools** (Worker / stdio) + **3 legacy compat tools** = **44 Express tools**; **15 static resources + 2 dynamic templates (17)**; **11 prompts**; **80 packaged skills** |
| **Database & Storage** | Browser-side **Dexie.js v4 (`hiws-studio-db`, schema v8, 65 tables)** in `src/db/database.ts`. Server-side (`server.ts`, Worker) is **stateless** (in-memory rate-limit `Map`s only). No plaintext API keys stored in IndexedDB. |
| **Auth & Env Vars** | Optional timing-safe static Bearer token (`MCP_AUTH_TOKEN` — **not** full OAuth 2.1), Origin allowlist (`MCP_ALLOWED_ORIGINS`, `APP_URL`), `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_COMPAT_API_KEY`, `OPENAI_COMPAT_BASE_URL`, `PORT` (`3000`), `HOST` (`0.0.0.0`), `NODE_ENV` |
| **Build & Test Scripts** | `dev`/`start`: `tsx server.ts`, `build`: `vite build`, `lint`: `tsc --noEmit`, `worker:build`: esbuild ESM bundle, `worker:dev`/`worker:deploy`: wrangler, `test:mcp`: `node:test` via `tsx --test` (**23/23 passing**), `test`: full suite across validators, services, and MCP |
| **Audit Findings (Minor Drift)** | `mcp-server/src/index.ts` discovery `note` string still mentions `40 / 43` tools (stale after adding `build_realism_boost_pack`; actual count is **41 / 44**). Previous `ARCHITECTURE.md` was stale at `22 / 19` tools. Legacy standalone v1 helpers remain in `src/mcp/tools.ts`, `src/mcp/resources.ts`, and `src/mcp/prompts.ts`. |

---

## 2. System Separation: Control Plane vs. Execution Plane

HIWS Motion Studio enforces a strict three-tier boundary so Cloudflare Workers stays lightweight, free-tier safe, and honest about what is **planned** versus **rendered**:

```text
┌────────────────────────────────────────────────────────────────────────────┐
│  TIER 1: Browser Studio SPA (Local-First)                                  │
│  React 19 + TypeScript + Vite 8 + Tailwind v4                              │
│  ├── Existing 16 studio pages & Dexie v4 IndexedDB (65 tables, schema v8) │
│  └── New Phase 01 contracts: src/types/motionStudio.ts                     │
└───────────────────────────────┬────────────────────────────────────────────┘
                                │ HTTPS (same-origin / Bearer token)
                                ▼
┌────────────────────────────────────────────────────────────────────────────┐
│  TIER 2: Control Plane (Stateless Orchestration & MCP v2)                  │
│  Cloudflare Worker (mcp-server/src/worker.ts)                              │
│  Node.js Express (server.ts, port 3000) + Stdio (mcp-server/stdio.ts)      │
│  ├── 41 standalone MCP tools (44 on Express) | 17 resources | 11 prompts  │
│  ├── 80 Skills Registry + Language Matching Policy + Islamic Safeguards    │
│  ├── Planned Motion Studio Modules:                                        │
│  │     [1] Script Intelligence   [5] Cinematography                        │
│  │     [2] Podcast Production    [6] Audio Production                      │
│  │     [3] 2.5D Animation        [7] Rendering Orchestration (Job Queue)   │
│  │     [4] Realistic 3D          [8] Post Production (EDL / Spec)          │
│  │                               [9] Quality Control                       │
│  └── Endpoints: POST /mcp | GET /health | GET /api/mcp/info                │
│                 GET /api/ai/providers | POST /api/ai/execute (userApproved)│
└───────────────────────────────┬────────────────────────────────────────────┘
                                │ Signed Job Queue & Allowlisted Operations
                                │ (NEVER executes arbitrary shell/FFmpeg here)
                                ▼
┌────────────────────────────────────────────────────────────────────────────┐
│  TIER 3: Execution Plane (External Render Agent & Optional Adapters)       │
│  Self-hosted / Local GPU Workstation / Approved External Provider          │
│  ├── BlenderRenderAdapter   (Eevee / Cycles, .blend validation, EXR/MP4)   │
│  ├── FFmpegRenderAdapter    (allowlisted transcode, concat, mux, loudnorm) │
│  ├── ImageGenerationAdapter (optional external / local ComfyUI / API)      │
│  ├── VideoGenerationAdapter (optional I2V external provider)               │
│  ├── SpeechGenerationAdapter(optional TTS with timestamp markers)          │
│  └── TranscriptionAdapter   (word-level timestamp alignment for lip-sync)  │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Core Architectural Principles

1. **Preserve Existing Functionality**: All 41/44 MCP tools, 17 resources, 11 prompts, 80 skills, 65 IndexedDB tables, and existing docs (`DATA-MODEL.md`, `SECURITY.md`, etc.) remain untouched and backward-compatible.
2. **Typed Modular Contracts First**: Phase 01 introduces `src/types/motionStudio.ts` (zero `node:*` imports) defining `Project`, `Scene`, `Shot`, `Character`, `Environment`, `AudioAsset`, `RenderJob`, `RenderAdapter` (plus 6 specialized adapter contracts), and `OutputAsset`.
3. **Adaptive Scene & Shot Planning**: Never hardcode a fixed number of shots per scene; shot count, duration, and mode (`podcast | 2.5d | 3d | hybrid`) follow narrative pacing and complexity.
4. **Honesty About Rendering**: Prompts, storyboards, and plans are **never** labeled as rendered video. `OutputAsset.execution_state` stays `prompt_only` or `spec_only` until verified media bytes are produced by the Execution Plane.
5. **No Mandatory Paid AI API**: Deterministic rule-based planning, packaged historical data, and open-source local rendering (Blender / FFmpeg) work without paid cloud API keys.
6. **Islamic Historical Integrity**: Hard blocks prevent visual depiction or fabricated quotes of Prophet Muhammad ﷺ, require source-evidence labeling, prevent unlabelled period mixing, and flag Artistic Reconstructions.
7. **Automatic Language Policy**: Single-language inputs produce outputs strictly in that language; bilingual/multilingual requests produce all requested languages together cleanly separated; code/JSON keys/IDs stay valid English.
8. **Safe UI Rendering**: Markdown views use `react-markdown` + `remark-gfm` with zero raw HTML injection.

---

## 4. Phase 01 Companion Documents

- [`MODULES.md`](./MODULES.md) — Responsibilities, boundaries, inputs, outputs, and dependencies for all 9 modular domains.
- [`DATA_MODEL.md`](./DATA_MODEL.md) — Existing 65 Dexie IndexedDB tables + new `motionStudio.ts` entity schemas and relationships. *(Existing `DATA-MODEL.md` preserved intact.)*
- [`MCP_TOOL_REGISTRY.md`](./MCP_TOOL_REGISTRY.md) — Verified inventory of existing 41/44 tools, 17 resources, 11 prompts, and planned Phase 02–07 additions.
- [`RENDERING_ARCHITECTURE.md`](./RENDERING_ARCHITECTURE.md) — Control Plane vs. Execution Plane, RenderJob lifecycle state machine, adapter hierarchy, retry/timeout/idempotency, and allowlisted commands.
- [`SECURITY_PLAN.md`](./SECURITY_PLAN.md) — Threat model, Render Agent auth, HMAC webhooks, SSRF protection, upload limits, quotas, and safeguard gates. *(Existing `SECURITY.md` preserved intact.)*
- [`IMPLEMENTATION_ROADMAP.md`](./IMPLEMENTATION_ROADMAP.md) — Staged Phases 01–08 execution plan and acceptance criteria.
