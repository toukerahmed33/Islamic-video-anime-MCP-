# HIWS MCP Client Setup & Android Testing Guide

## 1. Streamable HTTP Configuration (Remote HTTPS)
Use placeholder values only — never commit real tokens:

```json
{
  "mcpServers": {
    "hiws": {
      "url": "https://<YOUR_DEPLOYED_HOST>/mcp",
      "transport": "streamable-http",
      "headers": {
        "Authorization": "Bearer <YOUR_MCP_AUTH_TOKEN>"
      }
    }
  }
}
```

> **Note on OAuth 2.1 Clients**: Some hosted remote connector UIs require OAuth 2.1 DCR instead of a static Bearer token. For those clients, place an OAuth-compliant gateway in front of this server (or use a client supporting custom `Authorization: Bearer` headers).

## 2. Local stdio Configuration (Desktop Clients)
```json
{
  "mcpServers": {
    "hiws": {
      "command": "npm",
      "args": ["run", "mcp:stdio"]
    }
  }
}
```

## 3. Deploying Standalone to Cloudflare Workers (Manual Only)
Do **not** deploy publicly until you explicitly choose a host and configure secrets:
1. Copy `mcp-server/wrangler.toml.example` to `mcp-server/wrangler.toml`.
2. Set your secret token securely (never in `wrangler.toml`):
   `npx wrangler secret put MCP_AUTH_TOKEN`
3. Optional: configure `MCP_ALLOWED_ORIGINS` (comma-separated bare hostnames, no wildcards).
4. Deploy when ready: `npx wrangler deploy -c mcp-server/wrangler.toml`.

## 4. Android Manual Testing Checklist
1. Open the HIWS Web App on your Android browser and navigate to **MCP Server** from the drawer menu.
2. Verify layout has **zero horizontal overflow** (all tabs, snippets, and code boxes fit or scroll cleanly internally).
3. Keep the default Endpoint URL (`/mcp`) or enter your deployed HTTPS Worker URL (and optional Bearer token — kept in memory only).
4. Tap **Test Connection** — confirm it sends a live `initialize` + `tools/list` request and updates status from `Not Tested` to `Connected (HTTP 200)` with version `2.0.0`, tool count, and latency in ms.
5. Open the **Live JSON-RPC Protocol Explorer**, tap **`verify_historical_claim`**, tap **Send Request**, and confirm it returns `Insufficient Evidence` (never fabricates sources).
6. Tap **`resources/read (safeguards)`** and confirm it returns the Prophet Muhammad ﷺ visual protection policy.
7. For external Android MCP apps/HTTP testers, send a POST to `<YOUR_HTTPS_URL>/mcp` with `Accept: application/json, text/event-stream`, `Content-Type: application/json`, and `Authorization: Bearer <YOUR_MCP_AUTH_TOKEN>`.
