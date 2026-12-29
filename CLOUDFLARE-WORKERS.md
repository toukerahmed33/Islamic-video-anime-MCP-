# Cloudflare Workers Deployment Guide (`mcp-server/src/worker.ts`)

## SDK Compatibility Verification
- `@modelcontextprotocol/server` v2.6.0 natively uses Web Fetch API `Request → Response` (`createMcpHandler`).
- Bundling `mcp-server/src/worker.ts` with `npm run worker:build` (`esbuild --platform=browser --target=es2022 --format=esm`) succeeds with **zero `node:*` imports**.
- Bundle size: **~732.5 KB minified (~171 KiB gzipped)** — under 6% of the free-tier 3 MB compressed Worker limit.

## Free-Tier Limits (Do Not Assume Unlimited)
- **Requests**: `100,000 requests / day` (resets 00:00 UTC)
- **CPU Time**: `10 ms active CPU / request` (waiting on network I/O does not count; stateless JSON-RPC tools run comfortably within budget)
- **Memory**: `128 MB` per isolate
- **Subrequests**: `50` per incoming request
- **Upgrade Path (Optional)**: Workers Paid ($5/mo) removes the daily request cap and raises CPU time; HIWS does not require upgrading for personal use.

## Step-by-Step Deployment (Manual — Requires Your Approval)
1. Install/authenticate Wrangler (one-time, from a terminal or CI environment):
   `npx wrangler login`
2. Copy the safe example config:
   `cp mcp-server/wrangler.toml.example mcp-server/wrangler.toml`
3. Edit `MCP_ALLOWED_ORIGINS` in `wrangler.toml` if you will test from the HIWS web app (bare hostnames only, comma-separated, **no wildcards**).
4. Set your secret Bearer token (**never** write it in `wrangler.toml`):
   `npx wrangler secret put MCP_AUTH_TOKEN --env production`
5. Build and deploy:
   `npm run worker:build && npm run worker:deploy`
6. Verify endpoints:
   - `GET https://<YOUR_SUBDOMAIN>.workers.dev/health` → `{ "status": "ok", ... }`
   - `GET https://<YOUR_SUBDOMAIN>.workers.dev/api/mcp/info` → capability catalog (no secrets)
   - `POST https://<YOUR_SUBDOMAIN>.workers.dev/mcp` with `Authorization: Bearer <TOKEN>` → MCP Streamable HTTP

## Alternative Host (If Cloudflare Workers Is Unavailable)
Run the integrated Express server (`npm run build && NODE_ENV=production npm start`) on any Node.js 20+ container host (Render/Fly/Railway) with `MCP_AUTH_TOKEN` set in the platform's secret variables.
