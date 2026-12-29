# Historical Islamic World Studio (HIWS) — v1.0.0

A personal, single-user, local-first historical research and cinematic video pre-production studio built with **React 19**, **TypeScript**, **Vite 8**, **Tailwind CSS v4**, **Dexie.js v4 (IndexedDB schema v8, 65 tables)**, **Zod 4**, and the official **Model Context Protocol (MCP) TypeScript SDK v2** (`@modelcontextprotocol/server v2.6.0`, `@modelcontextprotocol/node`).

> **Release Status:** Version `1.0.0` (Phase 11 QA, Security & Release Preparation Complete — **not publicly deployed**, **web application only, no native Android APK built**).

## What HIWS Is
- A modular **Skills Engine** (`SKILL.md` editor, version history, dependencies, local simulator, ZIP export).
- A **Historical Knowledge & Evidence System** supporting BCE/CE/approximate dates, epistemic labels, and multi-source claims.
- A **Visual Production Studio** (characters, costumes, architecture, environments, 11-section prompt builder).
- A **Scene Builder & Storyboard Engine** plus **Cinematography & Audio Production Engine**.
- A local **Project Memory & Continuity System** (Character/Environment Bibles, continuity rules, checker warnings).
- A modular **Workflow Orchestration Engine** (5 built-in workflows, DAG validation, approval gates, local offline rule-based execution, optional server-proxied AI providers).
- A separate **Stateless MCP Server** (Express `/mcp` with 22 tools, 15 resources, 11 prompts; Cloudflare Workers build with 19 standalone tools).

## What HIWS Is Not
- Not a video editor, 3D renderer, AI image generator, or voice/music synthesizer.
- Not a multi-user SaaS platform or cloud-synced database.
- Not a native Android APK (designed as a mobile-responsive web application tested at `390×844` and `412×915`).

## Storage & Data Boundary
- **Browser IndexedDB (`hiws-studio-db`, schema v8, 65 tables)** is the sole store for personal user records. Clearing browser site data deletes local data unless you export a backup first.
- **Remote MCP Server (`POST /mcp`)** serves **packaged knowledge and stateless tools only** — it cannot read browser IndexedDB.
- Use **Settings & Backup** to export Full Workspace JSON, Selected Project JSON, Skills ZIP, Historical Library JSON, Project Memory JSON, or Scene Templates JSON.

## Key Commands
- `npm run dev` — Start Express + Vite dev server on port `3000` (with `/mcp`, `/api/mcp/health`, `/api/mcp/info`, `/api/ai/providers`, `/api/ai/execute`).
- `npm run build` — Build code-split frontend bundle with Vite.
- `npm run lint` — Type-check with TypeScript (`tsc --noEmit`).
- `npm test` — Run all 89 unit and integration tests (`tsx --test`).
- `npm run test:mcp` — Run the 14 MCP protocol, Worker route, and security tests.
- `npm run worker:build` — Bundle the Cloudflare Workers MCP target (`mcp-server/dist/worker.mjs`).
- `npm run mcp:stdio` — Run the optional desktop stdio adapter (`mcp-server/stdio.ts`).

## Phase 11 Documentation Index
- [USER-GUIDE.md](USER-GUIDE.md) — Beginner-friendly walkthrough for Android & desktop users.
- [INSTALLATION-GUIDE.md](INSTALLATION-GUIDE.md) — Running locally, building, and preparing deployment.
- [ARCHITECTURE.md](ARCHITECTURE.md) — System separation, frontend, server, and MCP Worker.
- [DATA-MODEL.md](DATA-MODEL.md) — All 65 Dexie IndexedDB tables and v1→v8 migrations.
- [MCP-SETUP.md](MCP-SETUP.md) — Remote HTTPS MCP setup, auth, and Claude connection.
- [SECURITY-REPORT.md](SECURITY-REPORT.md) — Plain-language security audit, fixes, and remaining risks.
- [TEST-REPORT.md](TEST-REPORT.md) — Automated tests, live API checks, and Android browser tests.
- [BACKUP-RESTORE.md](BACKUP-RESTORE.md) — Export options, duplicate preview, and disaster recovery.
- [KNOWN-LIMITATIONS.md](KNOWN-LIMITATIONS.md) — Honest scope boundaries and pending work.
- [RELEASE-NOTES.md](RELEASE-NOTES.md) — v1.0.0 highlights and rollback instructions.

## Historical & Respectful Representation Standards
- Never visually depict Prophet Muhammad ﷺ and never compose invented quotations attributed to him.
- Never fabricate Qur'an references, hadith gradings, scholarly consensus (*ijma*), or historical citations.
- Keep distinct historical periods separated and distinguish verified evidence from artistic reconstruction.
