# Implementation Roadmap — HIWS Motion Studio (Phases 01–08)

Tracks execution of the HIWS Motion Studio master architecture while preserving 100% of existing HIWS functionality (41/44 MCP tools, 17 resources, 11 prompts, 80 skills, 65 IndexedDB tables).

---

## Phase 01 — Repository Audit & Architecture *(COMPLETE)*
- [x] Audited existing MCP SDK (`@modelcontextprotocol/server ^2.6.0`), Worker entry (`mcp-server/src/worker.ts`), Wrangler config (`mcp-server/wrangler.toml`), transport, 41/44 tools, 17 resources, 11 prompts, 80 skills, 65 Dexie IndexedDB tables, auth/env vars, and build/test scripts.
- [x] Defined 9-module architecture (`MODULES.md`) spanning Script Intelligence, Podcast, 2.5D, 3D, Cinematography, Audio, Rendering Orchestration, Post Production, and Quality Control.
- [x] Created all 7 required Phase 01 docs: `ARCHITECTURE.md`, `MODULES.md`, `DATA_MODEL.md`, `MCP_TOOL_REGISTRY.md`, `RENDERING_ARCHITECTURE.md`, `SECURITY_PLAN.md`, `IMPLEMENTATION_ROADMAP.md`.
- [x] Created pure TypeScript domain contracts in `src/types/motionStudio.ts` (`Project`, `Scene`, `Shot` with all 19 fields, `Character`, `Environment`, `AudioAsset`, `RenderJob`, `RenderAdapter` + 6 specialized adapters, `OutputAsset`, webhook types).
- [x] Verified existing `vite build`, `tsc --noEmit`, and `npm run test:mcp` (23/23 pass) remain green with zero regressions.

> **Cleanup completed in Phase 02**: Updated discovery text in `mcp-server/src/index.ts` to exact verified counts (**46 standalone / 49 Express tools**).

---

## Phase 02 — Core Production Intelligence *(COMPLETE)*
- [x] Implemented unified script-to-production intelligence engine (`mcp-server/src/utils/productionIntelligence.ts`) reusing `scriptIntelligence.ts`, `documentaryProduction.ts`, `languagePolicy.ts`, and `safeguards.ts`.
- [x] Added 5 net-new MCP tools (`mcp-server/src/tools/motionStudio.ts`): `analyze_production_script`, `create_documentary_storyboard`, `generate_production_blueprint`, `generate_shot_sequence`, `generate_production_timeline` (existing `generate_scene_breakdown`, `create_character_bible`, `create_environment_bible` preserved backward-compatibly).
- [x] Enforced adaptive variable shot counts per scene with all 19 canonical `Shot` fields.
- [x] Supported `16:9`, `9:16`, `1:1` output formats and `podcast | 2.5d | 3d | hybrid` mode selector.
- [x] Added dedicated `Motion Studio` UI page (`src/pages/MotionStudioPage.tsx`) with editable/approvable storyboard persisted locally in `localStorage`.
- **Acceptance**: Unit & MCP integration tests pass (**28/28**), Cloudflare Worker bundle builds with **0 `node:` imports**, `vite build` & `tsc --noEmit` succeed, and browser UI verified.

## Phase 03 — Podcast Production Engine *(COMPLETE)*
- [x] Implemented `podcast-production` module (`mcp-server/src/utils/podcastProduction.ts`): host/guest speaker profiles (`CAM-A/B/C/D`, 180-degree eye-line axis lock, `-16 LUFS`), multi-language speaker-prefix parsing (EN/BN/AR), dynamic camera switching, chapter markers + copy-ready YouTube timestamps, waveform visualizer specs, archival/2.5D/3D B-roll cutaway triggers, lower-thirds, and subtitle cue specs.
- [x] Added 2 net-new MCP tools (`mcp-server/src/tools/motionStudio.ts`): `create_podcast_episode_plan`, `generate_podcast_visual_layout` (bringing verified totals to **48 standalone / 51 Express tools**).
- [x] Added dedicated **Podcast Studio** tab inside `src/pages/MotionStudioPage.tsx` with proportional SVG safe-zone wireframe preview (`16:9` / `9:16` / `1:1`), speaker cards, switching/B-roll schedule, and copyable chapter markers labeled `spec_only`.
- [x] Supported bilingual/multilingual podcast transcripts strictly following `languagePolicy.ts` and Islamic depiction safeguards.
- **Acceptance**: Complete podcast episode blueprint & editing layout generated deterministically with zero paid API dependency and zero `node:*` imports.

## Phase 04 — 2.5D & Realistic 3D Animation Specs *(COMPLETE)*
- [x] Implemented `animationSpecs` engine (`mcp-server/src/utils/animationSpecs.ts`): 2.5D parallax layer planner (`buildParallaxLayerPlan` with ordered Z-depths, parallax speed ratios, masking/occlusion rules, static-image separation workflow, and Wardrobe-Rule I2V motion prompts) + true 3D Blender scene manifest builder (`generateBlenderSceneSpec` with Cycles/Eevee Next, Kelvin lighting locks, PBR weathering, crowd choreography, MovieLook & Realism skill bindings, and `--disable-autoexec`).
- [x] Added 2 net-new MCP tools (`mcp-server/src/tools/motionStudio.ts`): `build_parallax_layer_plan`, `generate_blender_scene_spec` (bringing verified totals to **50 standalone / 53 Express tools**).
- [x] Added dedicated **2.5D & 3D Specs** tab inside `src/pages/MotionStudioPage.tsx` with depth-stack SVG schematic, flat-image honesty notice, separation workflow, Cycles/Eevee manifest panel, PBR materials, bound skills, and JSON export.
- **Acceptance**: Explicit 2.5D vs true 3D separation verified; flat-image honesty enforced; prophetic depiction hard blocks active; zero `node:*` imports.

## Phase 05 — Rendering Orchestration & External Render Agent *(COMPLETE)*
- [x] Implemented `renderOrchestration` engine (`mcp-server/src/utils/renderOrchestration.ts`): `RenderJob` state machine, idempotency key deduplication, exponential retry backoff, strict `ALLOWLISTED_RENDER_OPERATIONS` validation, path-traversal/shell-meta rejection, HTTPS-only SSRF callback guard, paid-adapter approval gate, and `COMPLETED` checksum+bytes gate.
- [x] Implemented Web Crypto (`crypto.subtle`) HMAC-SHA256 webhook signing & constant-time verification with ±300s replay protection and delivery deduplication (zero `node:*` imports).
- [x] Added 4 net-new MCP tools (`mcp-server/src/tools/motionStudio.ts`): `create_render_job`, `get_render_job_status`, `cancel_render_job`, `list_render_adapters` (bringing verified totals to **54 standalone / 57 Express tools**).
- [x] Added dedicated **Render Queue** tab inside `src/pages/MotionStudioPage.tsx` with honest `unconfigured` adapter registry, allowlisted job submission, paid-API approval gate, and job cancellation.
- **Acceptance**: Control Plane never executes shell commands or claims prompts/queued jobs are rendered videos; security tests pass.

## Phase 06 — Post Production & Delivery Pipeline *(COMPLETE)*
- [x] Implemented allowlisted FFmpeg assembly engine (`mcp-server/src/utils/postProduction.ts`): clip concat, audio/video mux, two-pass `-14`/`-16` LUFS `loudnorm`, optional RTL-aware subtitle burn-in, waveform & thumbnail generation, and multi-aspect H.264/AAC delivery transcodes (zero `node:*` imports, zero shell command strings).
- [x] Added MCP tool: `assemble_post_production_package` (bringing verified totals to **55 standalone / 58 Express tools**).
- [x] Supported multi-aspect delivery manifests (`16:9` master, `9:16` reel, `1:1` square) with explicit `not_rendered` honesty state.
- [x] Added dedicated **Delivery & Post** tab inside `src/pages/MotionStudioPage.tsx` with format multi-select, LUFS selector, optional toggles, **Test Upstream Gate** honesty verification, ordered assembly pipeline table, delivery matrix cards, and manifest JSON export.
- **Acceptance**: Assembly cleanly rejects missing, unsafe/path-traversal, safeguard-blocked, or non-rendered upstream assets (`UNRENDERED_UPSTREAM_ASSET`) unless `preview_spec_only: true`.

## Phase 07 — End-to-End Quality Control Gates *(COMPLETE)*
- [x] Implemented pre-render (`VALIDATING`) and post-render (`QUALITY_CHECK`) automated gates (`mcp-server/src/utils/qualityControl.ts`) covering Islamic visual safeguards, modern anachronisms, period separation, character/environment continuity, audio LUFS/true-peak clipping, subtitle sync/drift/RTL shaping, and SHA-256 media integrity (zero `node:*` imports).
- [x] Added MCP tool: `run_production_qc_gate` (bringing verified totals to **56 standalone / 59 Express tools**).
- [x] Added dedicated **QC Gate** tab inside `src/pages/MotionStudioPage.tsx` with `VALIDATING`/`QUALITY_CHECK` toggle, optional FFmpeg loudnorm probe inputs, readiness score strip, hard-block alert banner, check matrix table, remediation list, and JSON report export.
- **Acceptance**: Hard blocks prevent unsafe, unrendered, clipping, or broken assets from reaching `COMPLETED`.

## Phase 08 — Studio UI Integration, Worker Deployment & Production Readiness *(READY — Live Deploy Pending Approval)*
- [x] Unified **Motion Studio** workspace UI complete with 9 integrated tabs (`Script Analysis`, `Editable Storyboard`, `Podcast Studio`, `2.5D & 3D Specs`, `Render Queue`, `Delivery & Post`, `QC Gate`, `Bibles & Audio`, `Timeline`), honest `prompt_only` vs `rendered` labels, live queued job & QC verdict summary, and zero-secret adapter health panel.
- [x] Full regression & security hygiene verified: `npm test` (**111/111 PASS**), `npm run worker:build` (**0 `node:` imports**), `npm run lint` (**0 errors**), `vite build` (**PASS**), secret/debug scan clean, live `/health` & `/api/mcp/info` verified.
- [x] Prepared zero-secret Cloudflare Worker production deployment guide (`DEPLOYMENT_CHECKLIST.md`) using `wrangler secret put` and fail-closed post-deploy smoke checks. *(Live `wrangler deploy` intentionally held pending explicit user approval.)*
- **Acceptance**: Zero console errors, zero secret leakage, verified `/health`, `/api/mcp/info`, and `/mcp` compatibility.
