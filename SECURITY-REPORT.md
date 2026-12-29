# Security Report — HIWS v1.0.0

This report summarizes the Phase 11 security review of the HIWS frontend, Express server (`server.ts`), MCP server (`mcp-server/`), backup/import code, and installed dependencies.

> **Honest Assessment:** No software can guarantee 100% security. The checks below verify concrete protections implemented and tested as of v1.0.0, alongside remaining limitations to address before public multi-user hosting.

## Summary of Findings & Fixes Completed
| Area | What Was Checked | Result / Fix Applied |
| :--- | :--- | :--- |
| **External AI proxy (`POST /api/ai/execute`)** | Cross-origin requests, abuse rate, model names, custom endpoint URLs, and slow upstream servers | Added same-origin check (returns HTTP `403` on cross-origin calls), bounded per-IP rate limiting (`30 req/min`, capped at `5,000` buckets with cleanup), strict `modelName` character/path validation (blocks `..`), hardened HTTPS-only URL checks rejecting private/local/mapped IP addresses and embedded credentials, `redirect: 'error'` on custom OpenAI-compatible calls, and a `25s` timeout (`AbortController`, returns HTTP `504`). |
| **MCP endpoint (`POST /mcp`)** | Token protection, origin allowlist, request size, error leaks | Constant-time Bearer token check (`MCP_AUTH_TOKEN`), strict origin allowlist (wildcards rejected), `512 KiB` body limit, safe JSON-RPC errors. Live check confirmed unauthenticated `/mcp` returns HTTP `401`. |
| **Secret handling** | Browser code, API responses, backup exports, logs | Zero API keys or tokens appear in client source code, `localStorage`, backup files, `/api/ai/providers`, `/api/mcp/info`, or UI text. Server keys stay strictly in server environment variables. |
| **Safe rendering & code hygiene** | Frontend and server code scan | Scanned `src/`, `mcp-server/`, and `server.ts`: **0** matches for raw HTML injection (`dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write`), dynamic code execution (`eval`, `new Function`), shell spawning (`child_process`), popup dialogs (`window.open`, `window.alert`), or hardcoded API keys. |
| **Input & backup validation** | Imports, forms, and CSV exports | Strict Zod 4 validation on saves and imports; backup imports enforce a `25 MB` file-size cap and duplicate ID preview before writing; CSV exports neutralize spreadsheet formulas. |
| **Dependencies** | Automated package audit (`bun audit`) | **0 known vulnerabilities** found across **377** checked packages. |

## Remaining Security Limitations & Risks
1. **Static Bearer Token (Not OAuth 2.1)**: The MCP server uses a single shared `MCP_AUTH_TOKEN` rather than per-user OAuth 2.1 logins. Do not share this token publicly or use HIWS as a multi-user SaaS platform without adding proper user accounts and OAuth.
2. **In-Memory Rate Limiting**: Rate-limit counters live in Node.js server memory and reset when the server restarts. Behind multiple instances or heavy public traffic, place a reverse-proxy or edge rate limiter (such as Cloudflare WAF/Rate Limiting) in front of the server.
3. **Browser-Local Data Sensitivity**: IndexedDB is unencrypted on disk inside the browser profile. Do not store passwords, private API keys, or highly sensitive personal documents inside studio notes.
4. **No Live Production Penetration Test**: The app has been reviewed and tested locally and in automated suites, not audited by an independent external security firm on a public deployment.
5. **Custom AI Provider Endpoints**: Calling external AI APIs sends only the approved prompt payload from the server to the configured provider. Always review prompts before checking the explicit approval box in **Workflows**.
