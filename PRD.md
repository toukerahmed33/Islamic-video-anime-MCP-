# Product Requirements Document (PRD) — HIWS v1.0 Foundation

## Product Vision
Provide a single-user, local-first historical research and production specification toolkit that organizes skills, primary-source-aware historical notes, period-separated architecture, character archetypes, and cinematic specs—paired with an authentic MCP TypeScript SDK v2 server foundation.

## Target User
One personal researcher / documentary producer working across desktop, tablet, and Android mobile browsers alongside external MCP-capable AI clients.

## Non-Goals (Explicitly Out of Scope)
- Video rendering, timeline editing, or media transcoding.
- AI image generation pipelines inside the app.
- Multi-user authentication, public registration, billing, or mandatory cloud storage.

## Core Functional Requirements (v1.0 Foundation)
1. **Dashboard**: Real IndexedDB counts (never fabricated statistics), recent changes feed, and working quick actions.
2. **Skills Library**: Create, edit, delete (with confirmation), enable/disable, search, tag filter, safe Markdown editor & preview, Agent Skills `SKILL.md` YAML frontmatter validation, version history, import `.md` (with overwrite confirmation), export `.md`, export collection `.zip`.
3. **Historical Knowledge Library**: Records across 8 historical periods, 12 categories, 10 evidence types, and 4 confidence levels, with search, filters, and JSON export.
4. **Navigation Libraries**: Working CRUD/notes views for Historical Timeline, City & Architecture (7 seeded cities separated by period), Character & Costume (with respectful representation rules), Scene Templates, Cinematography, Audio & Editing specs, Prompt Library, and Project Memory (with version history).
5. **MCP Server Foundation**: Authentic `@modelcontextprotocol/server` v2 stateless Streamable HTTP handler at `POST /mcp`, origin checks, optional Bearer token auth, interactive JSON-RPC 2.0 explorer, and standalone `mcp-server/stdio.ts` adapter.
6. **Backup & Restore**: Zod-4-validated Full Backup JSON export/import with explicit Merge vs Replace confirmation, plus ZIP skill export, Project Memory JSON export, and Scene Specifications JSON export.

## Success Criteria
- All records survive browser refresh via IndexedDB.
- Zero silent overwrites on skill import or backup restore.
- Mobile-usable responsive layout with collapsible drawer navigation.
- Clean TypeScript check, production build, passing unit tests, and live `POST /mcp` responses.
