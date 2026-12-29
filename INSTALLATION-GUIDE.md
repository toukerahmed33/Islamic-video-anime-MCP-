# Installation & Running Guide — HIWS v1.0.0

HIWS is a **web application** (React + TypeScript + Vite + Node.js Express). **There is no native Android APK**—Android users open the hosted HTTPS web URL in Chrome (or add it to their home screen as a browser shortcut).

## Option 1: Using HIWS on Android (Recommended)
1. Open the app's HTTPS URL in **Chrome for Android**.
2. Tap the three-dot browser menu (**⋮**) → **Add to Home screen** for quick one-tap access.
3. No local PC, terminal, or USB cable is needed for normal studio work.

## Option 2: Running Locally on a Computer (Developers)
### Requirements
- Node.js 20 or newer
- npm

### Setup Steps
1. Install dependencies:
   ```bash
   npm install
   ```
2. Optional: Copy `.env.example` to `.env` if you want to configure server-side environment variables:
   - `MCP_AUTH_TOKEN` — Protects `/mcp` requests with a required Bearer token.
   - `MCP_ALLOWED_ORIGINS` — Comma-separated allowlist of trusted browser origins (no wildcards).
   - `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_COMPAT_API_KEY` — Optional server-only keys for AI workflow execution. Never put secret keys in client-side `VITE_` variables.
3. Start the combined Express + Vite server on port `3000`:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000` in your browser.

## Build & Verification Commands
- `npm run lint` — TypeScript type check (`tsc --noEmit`).
- `npm test` — Runs all 89 unit and integration tests.
- `npm run test:mcp` — Runs the 14 MCP protocol and security checks.
- `npm run build` — Builds the code-split production frontend into `dist/`.
- `npm run worker:build` — Bundles the standalone Cloudflare Workers MCP server into `mcp-server/dist/worker.mjs`.
- `npm start` — Runs the production Node server (`node server.ts`).

## Deployment Status
As of v1.0.0, **HIWS has not been publicly deployed to production hosting** without your explicit approval. Cloudflare Workers configuration examples live in `mcp-server/wrangler.toml.example` and step-by-step instructions live in [MCP-SETUP.md](MCP-SETUP.md).
