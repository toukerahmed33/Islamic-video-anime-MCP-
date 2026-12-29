/**
 * Cloudflare Workers deployment target for the HIWS standalone MCP server.
 *
 * Zero Node.js filesystem dependencies; stateless Streamable HTTP via
 * `@modelcontextprotocol/server` v2.6.0.
 *
 * IMPORTANT: Do NOT deploy publicly without explicit user approval.
 * Set MCP_AUTH_TOKEN via `npx wrangler secret put MCP_AUTH_TOKEN` (never hardcode it).
 */
import {
  HIWS_MCP_SERVER_INFO,
  buildAllowedHosts,
  buildMcpInfoPayload,
  corsHeadersForOrigin,
  handleMcpFetchRequest,
  type HiwsMcpEnv,
} from './index';

function baseHeaders(origin: string | null, allowedHosts: string[]): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    ...corsHeadersForOrigin(origin, allowedHosts),
  };
}

export default {
  async fetch(request: Request, env: HiwsMcpEnv): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get('origin');
    const allowedHosts = buildAllowedHosts(url, env);
    const headers = baseHeaders(origin, allowedHosts);

    if (request.method === 'OPTIONS' && (url.pathname === '/health' || url.pathname === '/api/mcp/info')) {
      return new Response(null, { status: 204, headers });
    }

    if (url.pathname === '/' && request.method === 'GET') {
      return new Response(
        JSON.stringify({
          service: HIWS_MCP_SERVER_INFO.name,
          version: HIWS_MCP_SERVER_INFO.version,
          transport: 'Streamable HTTP (stateless)',
          endpoints: {
            mcp: '/mcp',
            health: '/health',
            discovery: '/api/mcp/info',
          },
          authRequired: Boolean(env.MCP_AUTH_TOKEN?.trim()),
        }),
        { status: 200, headers }
      );
    }

    if (url.pathname === '/health' && request.method === 'GET') {
      return new Response(
        JSON.stringify({
          status: 'ok',
          service: 'hiws-mcp-server',
          version: HIWS_MCP_SERVER_INFO.version,
          environment: env.ENVIRONMENT ?? 'development',
          runtime: 'cloudflare-workers-compatible',
          authRequired: Boolean(env.MCP_AUTH_TOKEN?.trim()),
        }),
        { status: 200, headers }
      );
    }

    if (url.pathname === '/api/mcp/info' && request.method === 'GET') {
      return new Response(JSON.stringify(buildMcpInfoPayload(env, false), null, 2), {
        status: 200,
        headers,
      });
    }

    if (url.pathname === '/mcp') {
      return handleMcpFetchRequest(request, env);
    }

    return new Response(
      JSON.stringify({
        error: 'Not found. Use POST /mcp for MCP Streamable HTTP, GET /health, or GET /api/mcp/info.',
      }),
      { status: 404, headers }
    );
  },
};
