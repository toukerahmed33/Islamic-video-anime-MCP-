# Test Report — HIWS v1.0.0 (Phase 11 QA)

All tests below were actually executed during Phase 11 verification. No test results have been fabricated.

## 1. Automated Unit & Integration Tests
- **Command**: `npm test` (`tsx --test`)
- **Result**: **89 / 89 passed** (`0` failed, `0` skipped, `6` suites, `~4.47s`).
- **Coverage Areas**: Zod 4 validation schemas, `SKILL.md` YAML frontmatter round-trip & Unicode/bidi sanitization, LCS diffing, Phase 2 Skills Engine (dependencies, cycle detection, simulator), Phase 3 Historical Research, Phase 4 Visual Production & Islamic depiction safeguard, Phase 5 Scene Builder & formula-safe CSV exports, Phase 6 Cinema & Audio, Phase 7 Project Memory & Continuity, Phase 10 Workflow DAG validation / Islamic History Verification guardrails / secret redaction, and backup backward compatibility (v1–v8).

## 2. MCP Protocol & Security Tests
- **Command**: `npm run test:mcp`
- **Result**: **14 / 14 passed** (`0` failed).
- **Verified**: `initialize`, `tools/list` (12 Phase 8 + 7 Phase 10 tools on standalone Worker), `tools/call` including depiction refusal, `resources/list`, `resources/read`, `prompts/list`, `prompts/get`, invalid input errors, `handleMcpFetchRequest` HTTP `400`/`401`/`403`/`413`, Worker routes, constant-time Bearer token check, and Origin allowlist check.

## 3. Build, Type Check & Worker Bundle
- **`npm run lint` (`tsc --noEmit`)**: Passed (`0` errors).
- **`npm run build` (Vite 8)**: Passed in `1.10s`. Code-splitting reduced initial JS chunk from `2,243.97 kB` (`525.56 kB` gzip) to **`1,007.01 kB` (`294.40 kB` gzip)** across 15 lazy-loaded secondary pages.
- **`npm run worker:build`**: Built `mcp-server/dist/worker.mjs` (`753.2 kB`, **`0` `node:*` imports**).
- **`bun audit`**: **0 vulnerabilities** across **377 packages**.

## 4. Live Local Server Endpoint Checks (`http://127.0.0.1:3000`)
| Check | Expected | Observed |
| :--- | :--- | :--- |
| `GET /api/mcp/health` | `200 OK` | `200 OK` (`authRequired: true`) |
| `GET /api/mcp/info` | `200 OK`, no secrets | `200 OK` (`22` tools, `15` resources, `11` prompts) |
| `GET /api/ai/providers` | `200 OK`, no secrets | `200 OK` (`GEMINI_API_KEY` set/untested; Claude & OpenAI-compat unset) |
| `POST /api/ai/execute` (missing `userApproved`) | `400` | `400` |
| `POST /api/ai/execute` (cross-origin `Origin`) | `403` | `403` |
| `POST /api/ai/execute` (`modelName: "../../bad"`) | `400` | `400` |
| `POST /api/ai/execute` (unconfigured Claude / OpenAI-compat) | `503` | `503` |
| `POST /mcp` (missing Bearer token) | `401` | `401` |

## 5. Browser & Android Responsive Checks (Headless Chromium)
- **Console Errors / Warnings**: **0 errors, 0 warnings** across desktop and mobile checks.
- **Desktop `1440×900`**: Dashboard, Skills Library, Historical Knowledge, Visual Studio, Scene Builder, Cinema & Audio, Memory & Continuity, MCP Server, Workflows, and Settings & Backup all loaded cleanly with zero horizontal overflow (`scrollWidth: 1440`). Settings & Backup verified `v1.0.0`, `65` tables, schema `v8`, backup packages, Selected Project selector, MCP status, AI provider env statuses, 11-doc index, and zero leaked secrets.
- **Android `390×844`**: Dashboard, Scene Builder, Timeline, Memory & Continuity, Workflows, and Settings & Backup all rendered with `scrollWidth: 390` (`overflow: false`).
- **Android `412×915`**: Settings & Backup and Workflows rendered with `scrollWidth: 412` (`overflow: false`). Workflows tab bar wraps cleanly with zero clipped labels.
- **Visual Fixes Applied & Re-Verified**: Balanced the 5 export cards + full-width Selected Project Backup row in `SettingsBackupPage.tsx`; enabled tab wrapping in `WorkflowsPage.tsx`.

## 6. Not Tested in This Environment
- Live calls to Gemini, Claude, or OpenAI-compatible paid APIs (no user-approved live prompt execution performed).
- Live connection from an external Claude mobile/web client to a publicly deployed HTTPS Worker URL (public deployment not performed).
- Real physical Android device touch testing on Chrome/Safari (verified via Chromium mobile viewports `390×844` and `412×915`).
