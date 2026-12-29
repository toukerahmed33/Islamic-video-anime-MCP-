# Project Memory & Continuity System (Phase 7)

HIWS Phase 7 adds a persistent, project-specific, **local-first** memory and continuity engine inside the **Memory & Continuity** workspace (`nav: memory-system`), while preserving the original Phase 1 **Project Memory** ledger (`db.assets`) intact.

## Important Honest Boundaries
- **Strictly Local-First**: All memory records, Bibles, rules, warnings, decisions, version snapshots, relationships, and context packages live exclusively inside browser IndexedDB (`hiws-studio-db`, Schema v7).
- **No Automatic External AI Sync**: External AI services do **not** automatically read HIWS memory. Users must explicitly copy or download an **AI Context Package** (Markdown, JSON, or TXT) to share context externally.
- **No Paid APIs**: Zero external LLM or cloud API calls are used.
- **Non-Destructive by Design**: The Continuity Checker never silently rewrites scenes, and JSON imports never overwrite existing records without explicit preview and conflict resolution.

## Database Tables Added (Schema v6 → v7, 57 Total)
1. `projectMemory` — 6-category project memory entries (`Project Identity`, `Historical Memory`, `Character Memory`, `Environment Memory`, `Production Memory`, `Decision Memory`).
2. `characterBibles` — Reusable Character Bibles with stable IDs (`CHAR-...`), appearance/costume/voice rules, forbidden changes, approved variations, and multi-scene link arrays.
3. `environmentBibles` — Reusable Environment Bibles with stable IDs (`ENV-...`), architecture, lighting, materials, continuity rules, and multi-scene link arrays.
4. `continuityRules` — Structured rules (`Mandatory`, `Preferred`, `Optional`, `Prohibited`) with optional prohibited keyword scanning.
5. `continuityWarnings` — Persisted checker findings with preserved `unresolved` / `approved` / `dismissed` statuses and resolution notes.
6. `productionDecisions` — Decision ledger (`Draft`, `Active`, `Approved`, `Superseded`) with rationale, date, and `supersededById` linkage.
7. `memoryVersions` — Non-destructive version snapshots for memory entries, Character Bibles, Environment Bibles, and decisions (supports line diff comparison & restore).
8. `memoryRelationships` — Manual knowledge graph edges merged with auto-inferred links across projects, sources, bibles, scenes, shots, audio plans, and decisions.
9. `contextPackages` — History of generated AI Context Packages (Markdown, JSON, TXT).

## Import & Export Formats
- **AI Context Package** (`markdown`, `json`, `txt`): Compact copyable/downloadable briefing with stable IDs, source citations, uncertainty warnings, safeguards, and an explicit non-automatic-sync disclosure.
- **Project Memory Bundle** (`hiws-project-memory-v7` JSON): Validated via Zod 4 on import with preview, duplicate ID detection, and explicit **Skip / Overwrite / Keep Both** conflict resolution.
- **Full Workspace Backup** (`hiws-backup` JSON): Includes all 57 tables while remaining backward-compatible with v1–v6 backups.

## Manual Verification on Android
1. Open HIWS on Chrome for Android (`390px` portrait viewport) and tap the top-left menu button → **Memory & Continuity**.
2. Confirm zero horizontal overflow across all 6 tabs (`Dashboard`, `Memory & Decisions`, `Bibles`, `Rules & Checker`, `Graph & Search`, `Context & Import`).
3. Create a new memory entry, edit it, open **History**, compare diffs, and restore v1 — confirm a new incremented version is created without deleting history.
4. Toggle scene links inside **Bibles** to reuse the same Character Bible / Environment Bible across multiple scenes.
5. Run **Continuity Checker** under **Rules & Checker**, approve/dismiss a finding, refresh the browser, and verify persistence.
6. Generate a Markdown/JSON/TXT **AI Context Package** and test **Copy Package** / **Export**, plus **Export Project JSON** → **Import JSON Preview** to confirm duplicate ID detection.
