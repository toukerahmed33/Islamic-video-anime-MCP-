# Connecting HIWS Remote MCP to Claude (Android & Web)

Based on current official Claude **Custom Connectors** documentation:

## How Claude Connects (Important for Android Users)
- Claude connects to remote MCP servers **from Anthropic's cloud infrastructure**, not directly from your Android phone's local network.
- Your MCP server **must be publicly reachable over HTTPS (port 443)** with a valid TLS certificate.
- Custom connectors configured in your Claude account **sync automatically** across Claude Web, Desktop, and the **Claude Android app** — no local PC or `stdio` process is needed after deployment.

## Plan Requirements
- **Free**: Supports **1** custom remote MCP connector.
- **Pro / Max**: Supports **unlimited** custom connectors added directly by the user.
- **Team / Enterprise**: Added centrally by Organization Owners under *Organization settings → Connectors*.

## Authentication Compatibility (Honest Disclosure)
Claude custom connectors support:
1. **OAuth 2.1** (CIMD / Dynamic Client Registration / custom OAuth client)
2. **API Key / Static Bearer Header** (`Authorization: Bearer <token>`)
3. Public / no auth (not recommended for personal endpoints)

**HIWS Status**: HIWS implements **static Bearer token authentication (`MCP_AUTH_TOKEN`)** and returns `WWW-Authenticate: Bearer realm="hiws-mcp"` on HTTP `401`. It does **not** implement a full OAuth 2.1 Authorization Server / DCR.
- Choose **API Key** → **Authorization: Bearer** when connecting HIWS directly to Claude.
- If a specific connector UI requires OAuth 2.1 DCR, place an OAuth-compliant gateway (e.g., Cloudflare Access / Auth0 / OAuth proxy) in front of the Worker.

## Connection Steps
1. Deploy your HIWS Worker (see `CLOUDFLARE-WORKERS.md`) and copy the HTTPS endpoint:
   `https://<YOUR_SUBDOMAIN>.workers.dev/mcp`
2. Open Claude (Web or synced account on Android).
3. Go to **Customize → Connectors → + / Add custom connector**.
4. Enter a name (e.g., `HIWS Historical Studio`) and paste your HTTPS `/mcp` URL.
5. Under Authentication, select **API key**, paste your `MCP_AUTH_TOKEN` secret, and choose **Authorization: Bearer**.
6. Save and verify Claude lists the 12 tools (`get_period_profile`, `verify_historical_claim`, etc.).

## Testing & Disconnecting
- **Inspect tools**: Open the connector entry in **Customize → Connectors** to view discovered tools.
- **Test a tool**: Ask Claude to run `get_period_profile` with `period_id: "abbasid-caliphate"`, or `verify_historical_claim` with a claim and zero sources (verify it returns `Insufficient Evidence`).
- **Disconnect**: Return to **Customize → Connectors**, select `HIWS Historical Studio`, and click **Remove / Disconnect**. Rotate `MCP_AUTH_TOKEN` via `wrangler secret put` if you ever suspect exposure.

## Browser Data Boundary Reminder
Connecting Claude to HIWS MCP does **not** give Claude access to your browser IndexedDB. Use **MCP Server → Local Data Exchange** in HIWS to export selected project context manually when needed.
