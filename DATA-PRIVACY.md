# Data Privacy & Security Boundaries (`DATA-PRIVACY.md`)

HIWS is architected as a **local-first** workspace with strict privacy boundaries.

## Local Storage vs Remote Processing
- **Browser IndexedDB (`hiws-studio-db` v8)**: Stores your workflows, custom steps, run history, approvals, skills, knowledge records, visual specs, scripts, and project memory strictly on your device.
- **No Silent Upload**: Private project memory is never automatically sent to external AI providers or the remote MCP server.
- **Explicit Data-Egress Approval**: Calling `POST /api/ai/execute` requires both a configured server-side key **and** explicit user confirmation (`userApproved: true`). Only the inputs visible in the runner form are sent.

## API Key & Secret Handling
- Plaintext API keys are **never** stored in IndexedDB, `localStorage`, or exported JSON/Markdown/CSV files.
- Optional provider keys (`GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_COMPAT_API_KEY`) live only in server environment variables (`process.env`).
- `redactSecrets()` scrubs key-like fields and bearer tokens before logs, exports, or MCP responses.

## Honest Security Limitations
- If you self-host the Express server with BYOK keys enabled, protect server access appropriately before exposing it to the public internet.
- On Android browsers, clearing site data clears IndexedDB — export periodic JSON backups from **Settings & Backup**.
