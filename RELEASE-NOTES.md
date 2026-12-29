# Release Notes — HIWS v1.0.0 (Phase 11 QA & Final Release)

**Release Date:** December 2026  
**Version:** `1.0.0`  
**Database Schema:** `hiws-studio-db` v8 (**65 IndexedDB tables**, non-destructive migrations v1 → v8)  
**Deployment Status:** Ready for local use and manual deployment review (not publicly deployed; no native Android APK built).

## Highlights in v1.0.0
- **Complete 11-Phase Studio**: Combines Skills Engine (`SKILL.md`), Historical Knowledge & Evidence, Visual Production Studio, Scene Builder & Storyboard, Cinematography & Audio, Project Memory & Continuity, MCP Server (Express + Cloudflare Workers bundle), Workflow Orchestration (5 built-in workflows), and Settings & Backup.
- **Performance Optimization**: Added route-level lazy loading (`React.lazy` + `<Suspense>`) for all 15 secondary pages, shrinking initial JavaScript load from **`2,243.97 kB` (`525.56 kB` gzip)** to **`1,007.01 kB` (`294.40 kB` gzip)**.
- **Server & AI Proxy Hardening**: Added same-origin checking, bounded `30 req/min` rate limiting, strict model-name validation, hardened HTTPS-only URL checks rejecting private/local addresses and embedded credentials, `redirect: 'error'` on custom OpenAI-compatible requests, and `25s` upstream timeouts on `POST /api/ai/execute`.
- **Upgraded Settings & Backup**: Shows `v1.0.0`, live IndexedDB storage estimate and table/record counts (`65` tables), 6 export options (including **Selected Project Backup**), `25 MB` size-checked import preview with **duplicate ID detection**, non-secret MCP & AI provider env status checks, and an 11-document index.
- **Android Mobile Polish**: Fixed Workflows tab wrapping so tabs never clip at `412×915`, balanced Settings & Backup card layout, and verified zero horizontal overflow and zero console errors at `390×844`, `412×915`, and `1440×900`.
- **Full Documentation Suite**: Added/updated `README.md`, `USER-GUIDE.md`, `INSTALLATION-GUIDE.md`, `ARCHITECTURE.md`, `DATA-MODEL.md`, `MCP-SETUP.md`, `SECURITY-REPORT.md`, `TEST-REPORT.md`, `BACKUP-RESTORE.md`, `KNOWN-LIMITATIONS.md`, and `RELEASE-NOTES.md`.

## Verification Snapshot
- `npm test`: **89 / 89 passed**
- `npm run test:mcp`: **14 / 14 passed**
- `npm run lint`: **0 errors**
- `bun audit`: **0 vulnerabilities** (`377` packages checked)
- `npm run worker:build`: `753.2 kB`, `0` Node built-in imports

## Upgrade & Rollback Guidance
- **Before upgrading or making major edits**, download a **Full Workspace Backup (`.json`)** from **Settings & Backup**.
- Because schema migrations `v1 → v8` are strictly non-destructive, existing user records remain preserved.
- If you ever need to roll back data, clear/recreate the database and restore your saved `.json` backup via **Settings & Backup → Restore Full Backup (JSON)**.
- For code rollback, keep your previous git commit/tag or deployment archive and redeploy without touching browser-side backups (making sure any backup schema version matches the restored build).
