# Development Roadmap — Historical Islamic World Studio

## Completed: Milestone 1 — Foundation
- Modular React + TypeScript + Vite + Tailwind CSS v4 studio shell (dark cinematic charcoal, antique gold, muted sand, deep teal).
- Responsive layout with collapsible mobile navigation drawer and all 13 sections wired.
- Dexie.js v4 IndexedDB database with all 12 typed tables and non-destructive initial seed data.
- Live Dashboard metrics, recent changes feed, and working quick actions.
- Skills Library with full CRUD, enable/disable, search/filter, safe Markdown preview, Agent Skills YAML frontmatter validation, version history, `.md` import/export, and `.zip` package export.
- Historical Knowledge Library with periods, categories, evidence types, confidence levels, filters, CRUD, and JSON export.
- Functional foundation editors for Timeline, Cities & Environments, Characters & Costumes, Scene Templates, Cinematography, Audio & Editing, Prompt Library, and Project Memory (with version history).
- Real MCP TypeScript SDK v2 backend (`POST /mcp` stateless Streamable HTTP + `mcp-server/stdio.ts` adapter) and live browser JSON-RPC 2.0 Explorer.
- Full Backup JSON export/restore (Zod 4 validated, Merge vs Replace confirmation) and Reset safeguard.
- Automated unit tests (`node:test` via `tsx --test`).

## Completed: Milestone 2 — Research Rigor & Authoring Polish
- Dedicated **Claims & Citation Verification** manager (`db.claims`) inside **Historical Knowledge** linked to `historicalSources` rows, with period filter, evidence/confidence classification, delete confirmation, and JSON export.
- Full **Environment Profile CRUD** editor in `City & Architecture` → **Environments** tab (`db.environments`).
- Cross-library reference linking inside **Scene Templates** (insert City, Environment, Character, Camera, Lighting, and Audio records with period-mismatch warnings), plus single-scene JSON export and scene duplication.
- Unified line-based **Version Diff viewer** (`VersionDiffModal` + LCS diff utility) wired into both **Skills Library** and **Project Memory** history panels.
- Hardened `/mcp` HTTP security middleware (`normalizeOriginHostname`, in-memory rate limiting, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, scoped CORS `OPTIONS /mcp` preflight, and production unset-token warning).

## Completed: Phase 2 — Advanced Skills Engine
- **Dexie Schema v2 Migration**: Non-destructive upgrade adding `skillCategories`, `skillDependencies`, and `skillTestRuns` while preserving and backfilling all Phase 1 records.
- **Skills Dashboard**: Live counts for Total, Active, Draft, Disabled skills, category distribution, and recently updated skills.
- **Structured Skill Editor**: 9-section authoring form (Role, Objective, Required Inputs, Workflow, Rules, Research Requirements, Output Format, Quality Checklist, Failure Handling) synchronized with standard `SKILL.md` frontmatter and preview.
- **Categories (13 Predefined + Custom)**: Protected core taxonomy plus custom category CRUD with safe reassignment on delete.
- **Dependencies & Cycle Prevention**: Directed prerequisite links with DFS circular dependency detection and draft/disabled/missing warnings.
- **Two-Version Diff & Non-Destructive History**: Compare any two historical snapshots or draft vs snapshot; restore bumps patch version without overwriting history.
- **Local Execution Simulator**: Validates required inputs, reports missing fields and dependency warnings, shows expected output structure, and saves copyable/downloadable instruction packages locally (no AI APIs or code execution).
- **Phase 1 Backup Compatibility**: Existing v1 `hiws-backup` JSON files validate and restore cleanly into schema v2.

## Completed: Phase 3 — Historical Knowledge & Evidence Management
- Dexie Schema v3 (22 tables): historical periods (BCE/CE/approximate), events, figures, multi-source claims verification, Islamic references (8 separated categories), historical geography, typed relationships, and filtered JSON/MD/CSV exports.

## Completed: Phase 4 — Historical Visual Production Studio
- Dexie Schema v4 (30 tables): character, costume, architecture, and environment profile designers, visual styles, references, reusable Character Consistency Sheets, 11-section editable visual prompts, and Islamic representation guardrails.

## Completed: Phase 5 — Scene Builder & Storyboard Engine
- Dexie Schema v5 (39 tables): production projects, verbatim script importer & rule-based analyzer, ordered scenes with cross-module snapshots, shots, storyboard panels, narration/dialogue tracks, timeline calculation, continuity checks, and 7-format export history.

## Completed: Phase 6 — Cinematography & Audio Production Engine
- Dexie Schema v6 (48 tables): camera planning engine (14 fields, 8 angles), 6 editable optical lens presets (`14mm`–`135mm`), 13 lighting types, 8 cinematic looks, audio plans, 12-category sound library, voice profiles, music directions with anachronism flags, audio mix specs, and 8-type prompt generator.

## Completed: Phase 7 — Project Memory & Continuity System
- **Dexie Schema v7 (57 tables)**: Non-destructive upgrade adding `projectMemory`, `characterBibles`, `environmentBibles`, `continuityRules`, `continuityWarnings`, `productionDecisions`, `memoryVersions`, `memoryRelationships`, and `contextPackages` while preserving Phase 1 `db.assets`.
- **Dashboard & 6-Category Memory**: Live KPIs, recent updates feed, 6 project memory categories, and production decisions ledger with non-destructive version snapshots, diff modal, and restore.
- **Reusable Bibles**: Character Bibles (`CHAR-...`) and Environment Bibles (`ENV-...`) with quick multi-scene toggle linking without duplication.
- **Rules & Non-Destructive Continuity Checker**: `Mandatory`/`Preferred`/`Optional`/`Prohibited` rules, keyword scanning, timeline/character/environment/lighting/voice/decision conflict detection, and approve/dismiss resolution persistence.
- **Unified Search & Knowledge Graph**: Cross-module search with project/category/date filters plus navigable relationship explorer supporting manual links.
- **AI Context Package Builder & Safe Import**: Compact Markdown/JSON/TXT context exports with explicit non-automatic-sync disclosure, plus `hiws-project-memory-v7` import preview with duplicate ID detection and Skip / Overwrite / Keep Both conflict handling.

## Completed: Phase 8 — MCP Server & AI Tool Integration
- **Standalone Runtime-Agnostic `mcp-server/` Module**: Built with official **`@modelcontextprotocol/server` v2.6.0**, supporting Node.js Express (`server.ts`), local `stdio` (`mcp-server/stdio.ts`), and Cloudflare Workers (`mcp-server/src/worker.ts` + `wrangler.toml.example`).
- **12 Phase 8 Tools + 3 Legacy Aliases**: Historical knowledge (`get_period_profile`, `get_city_profile`, `verify_historical_claim`, `search_knowledge_library`, `get_historical_timeline`), visual planning (`create_character_profile`, `create_environment_profile`), and production/QA (`generate_scene_breakdown`, `generate_3d_scene_prompt`, `generate_camera_plan`, `generate_audio_plan`, `run_historical_qa`).
- **12+ Read-Only Resources & 11 Reusable Prompts**: Classified references/templates (`hiws://about`, `hiws://skills/catalog`, `hiws://history/*`, `hiws://production/*`, `hiws://quality/*`, `hiws://cities/{slug}`) and safeguard-anchored prompt templates.
- **Security Hardening**: Constant-time static Bearer auth (`MCP_AUTH_TOKEN`, honestly documented as non-OAuth 2.1), allowlisted Origin validation (no wildcard CORS), `512 KiB` payload limit (`413`), malformed JSON rejection (`400`), safe errors, and Prophet Muhammad ﷺ visual/quote safeguards.
- **Android-Responsive MCP Configuration Page**: Honest live `initialize` + `tools/list` connection tester, editable endpoint URL, in-memory-only Bearer token input, placeholder client snippets, categorized catalog tabs, and updated JSON-RPC 2.0 Explorer.

## Completed: Phase 9 — MCP Deployment & Claude Connection
- **Cloudflare Workers Free-Tier Target Verified**: Zero `node:*` imports (`~732.5 KB raw / ~171 KiB gzipped` ESM bundle via `npm run worker:build`), `/health`, `/api/mcp/info`, `/`, and `/mcp` routes, `WWW-Authenticate: Bearer realm="hiws-mcp"` on `401`, and `Mcp-Protocol-Version` CORS support.
- **Connection Tester & Full 12-Tool Suite UI**: Android-responsive tabs inside **MCP Server** with live health + `initialize` + `tools/list` / `resources/list` / `prompts/list` checks, last-successful-test timestamp, one-tap runner for all 12 Phase 8 tools + resource/prompt/edge tests, and honest `Not deployed publicly yet` report.
- **Manual Local Project Data Exchange**: Explicit export/import (`hiws-context-exchange-v1`, Zod 4 validated) for Selected Project Context, Character Bible, Environment Bible, Historical References, and Continuity Rules with zero automatic remote uploads.
- **Deployment & Claude Docs**: Added `DEPLOYMENT-GUIDE.md`, `CLOUDFLARE-WORKERS.md`, `CLAUDE-CONNECTION.md` (verified against current Claude Custom Connectors plans & Android cloud execution), `MCP-TROUBLESHOOTING.md`, and `SECURITY-DEPLOYMENT.md`.

## Planned: Milestone 3 — Local MCP Package Workflow
- Load exported `hiws-skills-*.zip` directly into `mcp-server/stdio.ts` for desktop AI clients.
- Expand MCP tools for automated anachronism matrix checks and prompt assembly.
- Printable / Markdown documentary production bible export combining linked city, character, scene, and audio specs.
