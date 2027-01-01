# Cloudflare Worker Production Deployment Checklist — HIWS Motion Studio

> **Important**: Never deploy publicly or provision live secrets without explicit approval. Never commit tokens, API keys, or webhook signing secrets to `mcp-server/wrangler.toml` or Git.

## 1. Verified Pre-Deployment Status
- **Standalone Worker / Stdio Tools**: **56** (15 Motion Studio tools across Phases 02–07 + 41 existing tools)
- **Integrated Express Tools**: **59** (+3 legacy compatibility aliases)
- **Resources / Prompts / Skills**: **17** resources · **11** prompts · **80** packaged skills
- **Worker Bundle**: `mcp-server/dist/worker.mjs` (`1.3mb`, **0 `node:` imports**)
- **Test Suite**: `npm test` (**111/111 PASS**), `npm run lint` (**0 errors**), `npm run build` (**PASS**)
- **Security Scan**: Zero hardcoded tokens, API keys, private keys, or `console.log` statements in `src/` and `mcp-server/src/`.

## 2. Provision Required Secrets (Manual Step)
Run once in an authenticated Wrangler shell **after** deciding to go live:

```bash
# Required: static Bearer token for Streamable HTTP /mcp requests
npx wrangler secret put MCP_AUTH_TOKEN --env production

# Optional (only when connecting an external Render Agent webhook)
npx wrangler secret put RENDER_WEBHOOK_SECRET --env production
```

## 3. Deploy Cloudflare Worker
```bash
npm run worker:build
npm run worker:deploy
```

## 4. Post-Deployment Smoke Verification
Replace `<WORKER_URL>` with the deployed URL (`https://islamic-video-anime-mcp.anikahmed1298.workers.dev`):

```bash
# 1. Health check (expect HTTP 200, "status": "ok", "authRequired": true)
curl -sS <WORKER_URL>/health

# 2. Discovery metadata (expect 56 standalone tools, 17 resources, 11 prompts)
curl -sS <WORKER_URL>/api/mcp/info | head -c 500

# 3. Unauthenticated MCP request MUST fail closed (expect HTTP 401 + WWW-Authenticate)
curl -i -sS -X POST <WORKER_URL>/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'

# 4. Authenticated MCP tools/list (use your provisioned token in shell env, never hardcode)
curl -sS -X POST <WORKER_URL>/mcp \
  -H "Authorization: Bearer $MCP_AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}'
```

## 5. External Render Agent Safety Checklist (Optional)
- Only execute allowlisted operations (`ALLOWLISTED_RENDER_OPERATIONS`) with `shell: false`.
- Always pass `--disable-autoexec` to headless Blender commands.
- Sign outbound callbacks with HMAC-SHA256 + timestamp (`±300s` replay guard) + unique delivery ID.
- Report `COMPLETED` only after uploading real rendered bytes (`size_bytes > 0`) and a verified 64-hex `checksum_sha256`.
- Keep Islamic visual safeguards and period-separation QC gates enabled (`run_production_qc_gate`).
