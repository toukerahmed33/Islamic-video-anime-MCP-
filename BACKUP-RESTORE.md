# Backup & Disaster Recovery — HIWS v1.0.0

Because HIWS saves your personal workspace **locally inside your browser** (`hiws-studio-db`, schema v8, **65 tables**), regular backups are essential—especially on Android phones where clearing browser cache or switching devices can wipe local site data.

## Available Export Packages (in Settings & Backup)
1. **Full Workspace Backup (`.json`)**: Exports all 65 IndexedDB tables with `schemaVersion` and export timestamp. Use this for full recovery or moving between devices.
2. **Skills Library Package (`.zip`)**: Exports every skill as `<skill-id>/SKILL.md` plus `manifest.json` (`schemaVersion: 2`).
3. **Historical Library (`.json`)**: Exports historical periods, events, figures, locations, claims, sources, and Islamic references.
4. **Project Memory Backup (`.json`)**: Exports Character Bibles, Environment Bibles, continuity rules, warnings, decisions, and version history.
5. **Scene Templates (`.json`)**: Exports reusable scene planning specifications.
6. **Selected Project Backup (`.json`)**: Pick one video production project from the dropdown to export that project along with its scenes, shots, bibles, continuity records, and history.

## How to Safely Restore a Full Backup
1. Download a fresh **Full Workspace Backup** first (even before testing a restore).
2. Under **Restore Full Backup (JSON)**, tap **Select Backup File** and pick your `.json` file.
3. HIWS automatically checks:
   - File size (enforces a **25 MB** safety cap).
   - Structure via strict **Zod 4** schemas (supports backward-compatible v1–v8 backups).
   - **Duplicate ID scan**: shows schema version, export timestamp, count of new records, and count of matching IDs **before anything is written**.
4. Choose your restore mode:
   - **Merge**: Keeps existing unique records and updates/adds entries safely without wiping unrelated items.
   - **Replace**: Recommended when restoring onto a clean/empty browser database.

## Disaster Recovery Checklist
- Store at least one recent backup `.json` outside the phone's Downloads folder (for example, Google Drive or cloud storage you control).
- Never store API keys or passwords inside studio records—backups do **not** include server environment secrets anyway, and keeping notes clean makes backups safe to store.
- If a bad edit or accidental deletion occurs, restore your latest verified backup in **Settings & Backup** and verify record counts under **Local Storage Health**.
