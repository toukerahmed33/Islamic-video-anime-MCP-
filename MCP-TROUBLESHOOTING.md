# HIWS MCP Troubleshooting Guide

| Symptom | Likely Cause | Fix |
| :--- | :--- | :--- |
| `HTTP 401 Unauthorized` | Missing or mismatched `Authorization: Bearer <token>` | Enter the exact `MCP_AUTH_TOKEN` configured on the server; confirm `Bearer ` prefix (Claude adds it automatically in *Authorization: Bearer* mode). |
| `HTTP 403 Forbidden` | Browser `Origin` header not in `MCP_ALLOWED_ORIGINS` | Add the exact hostname (no wildcard `*`, no trailing slash) to `MCP_ALLOWED_ORIGINS` and redeploy. Non-browser clients like Claude cloud omit `Origin`. |
| `HTTP 413 Payload Too Large` | Request exceeds `512 KiB` cap | Trim supplied project context before calling tools. |
| `HTTP 400 Parse Error` | Invalid JSON request body | Check syntax in the JSON-RPC Protocol Explorer or client config. |
| `HTTP 429 Too Many Requests` | Rate limit reached (`120 req/min` on Express) | Wait for `Retry-After` seconds before retrying. |
| `Unreachable` / TLS error in Claude | Server is `localhost`, private IP, or self-signed cert | Claude connects from Anthropic's cloud; deploy to public HTTPS (Cloudflare Workers `*.workers.dev`). |
| `HTTP 503 exceededCpu` on Worker | Extremely large input exceeded `10 ms` free CPU cap | Shorten input scripts/arrays or batch tool calls. |
| OAuth login screen demanded | Connector profile expects OAuth 2.1 DCR | Switch connector auth setting to **API Key / Authorization: Bearer**, or place an OAuth gateway in front of the Worker. |
| Browser data missing in tool results | Remote MCP cannot read browser IndexedDB | Export JSON from **MCP Server → Local Data Exchange** and supply context explicitly. |
