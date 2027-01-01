/**
 * Runtime-agnostic Web Fetch handler for HIWS MCP Server (Streamable HTTP, stateless).
 *
 * Works identically on:
 * - Cloudflare Workers (`src/worker.ts`)
 * - Node.js 18+ Fetch tests (`tests/mcp.test.ts`)
 * - Integrated Express web server (`server.ts`)
 */
import { createMcpHandler } from '@modelcontextprotocol/server';
import {
  ALL_STANDALONE_TOOL_CATALOG,
  HIWS_AUTH_MODE_LABEL,
  HIWS_MCP_SDK_LABEL,
  HIWS_MCP_SERVER_INFO,
  MCP_PROMPT_CATALOG,
  MCP_RESOURCE_CATALOG,
  createHiwsMcpServer,
  type CreateHiwsMcpServerOptions,
} from './server';
import {
  MAX_MCP_REQUEST_BYTES,
  buildJsonRpcError,
  isOriginAllowed,
  normalizeOriginHostname,
  verifyBearerToken,
} from './security/auth';
import { STORAGE_BOUNDARY_NOTICE } from './utils/safeguards';

export interface HiwsMcpEnv {
  MCP_AUTH_TOKEN?: string;
  MCP_ALLOWED_ORIGINS?: string;
  APP_URL?: string;
  ENVIRONMENT?: string;
}

export function buildAllowedHosts(requestUrl: URL, env: HiwsMcpEnv): string[] {
  const hosts = new Set<string>(['localhost', '127.0.0.1', '[::1]', requestUrl.hostname.toLowerCase()]);

  if (env.MCP_ALLOWED_ORIGINS) {
    for (const raw of env.MCP_ALLOWED_ORIGINS.split(',')) {
      const normalized = normalizeOriginHostname(raw);
      if (normalized) hosts.add(normalized);
    }
  }
  if (env.APP_URL) {
    const normalizedApp = normalizeOriginHostname(env.APP_URL);
    if (normalizedApp) hosts.add(normalizedApp);
  }
  return Array.from(hosts);
}

export function corsHeadersForOrigin(origin: string | null, allowedHosts: string[]): Record<string, string> {
  if (!origin || !isOriginAllowed(origin, allowedHosts)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    Vary: 'Origin',
    'Access-Control-Allow-Methods': 'POST, GET, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization, Mcp-Session-Id, Mcp-Protocol-Version',
  };
}

/**
 * Returns non-secret discovery metadata for GET /api/mcp/info.
 */
export function buildMcpInfoPayload(env: HiwsMcpEnv, includeLegacyTools = false) {
  return {
    server: HIWS_MCP_SERVER_INFO,
    sdk: HIWS_MCP_SDK_LABEL,
    transport: 'Streamable HTTP (stateless)',
    endpoint: '/mcp',
    healthEndpoint: '/health',
    stdioAdapter: 'npm run mcp:stdio',
    environment: env.ENVIRONMENT ?? 'development',
    authRequired: Boolean(env.MCP_AUTH_TOKEN?.trim()),
    authMode: HIWS_AUTH_MODE_LABEL,
    maxRequestBytes: MAX_MCP_REQUEST_BYTES,
    originProtectionEnabled: true,
    dataBoundary: STORAGE_BOUNDARY_NOTICE,
    note: includeLegacyTools
      ? 'Includes 12 Phase 8 + 7 workflow + 6 Auto Skill Router/Delivery + 16 Documentary Engine + 5 Motion Studio Phase 02 + 2 Phase 03 + 2 Phase 04 + 4 Phase 05 + 1 Phase 06 + 1 Phase 07 + 1 Adaptive Character + 3 legacy compatibility tools (60 total).'
      : 'Core standalone server (57 tools: 12 Phase 8 + 7 workflow + 6 Auto Skill Router/Delivery + 16 Documentary Engine + 5 Motion Studio Phase 02 + 2 Phase 03 + 2 Phase 04 + 4 Phase 05 + 1 Phase 06 + 1 Phase 07 + 1 Adaptive Character, 15 static resources + 2 dynamic templates, 11 prompts).',
    tools: ALL_STANDALONE_TOOL_CATALOG,
    resources: MCP_RESOURCE_CATALOG,
    prompts: MCP_PROMPT_CATALOG,
  };
}

/**
 * Handles an incoming MCP Streamable HTTP request with Phase 8/9 security controls:
 * - Origin allowlist validation (never emits wildcard Access-Control-Allow-Origin)
 * - Optional timing-safe static Bearer token auth (MCP_AUTH_TOKEN) + WWW-Authenticate on 401
 * - Strict request payload size cap (512 KiB -> HTTP 413 JSON-RPC -32003)
 * - Malformed JSON rejection (HTTP 400 JSON-RPC -32700)
 * - Safe JSON error responses (no stack traces or secrets leaked)
 */
export async function handleMcpFetchRequest(
  request: Request,
  env: HiwsMcpEnv = {},
  options?: CreateHiwsMcpServerOptions
): Promise<Response> {
  const url = new URL(request.url);
  const origin = request.headers.get('origin');
  const allowedHosts = buildAllowedHosts(url, env);

  if (!isOriginAllowed(origin, allowedHosts)) {
    return buildJsonRpcError(-32000, 'Forbidden: Origin header is not allowed for this MCP endpoint.', 403);
  }

  const corsHeaders = corsHeadersForOrigin(origin, allowedHosts);

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...corsHeaders,
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
      },
    });
  }

  const auth = verifyBearerToken(request.headers.get('authorization'), env.MCP_AUTH_TOKEN);
  if (!auth.authorized) {
    return buildJsonRpcError(-32001, auth.reason ?? 'Unauthorized MCP request.', 401, {
      ...corsHeaders,
      'WWW-Authenticate': 'Bearer realm="hiws-mcp"',
    });
  }

  let forwardedRequest = request;

  if (request.method === 'POST') {
    const contentLengthRaw = request.headers.get('content-length');
    if (contentLengthRaw) {
      const parsedLen = Number(contentLengthRaw);
      if (Number.isFinite(parsedLen) && parsedLen > MAX_MCP_REQUEST_BYTES) {
        return buildJsonRpcError(
          -32003,
          `Payload too large. Maximum allowed MCP request size is ${MAX_MCP_REQUEST_BYTES} bytes.`,
          413,
          corsHeaders
        );
      }
    }

    const bodyText = await request.text();
    const byteLen = new TextEncoder().encode(bodyText).byteLength;
    if (byteLen > MAX_MCP_REQUEST_BYTES) {
      return buildJsonRpcError(
        -32003,
        `Payload too large. Maximum allowed MCP request size is ${MAX_MCP_REQUEST_BYTES} bytes.`,
        413,
        corsHeaders
      );
    }

    if (bodyText.trim().length > 0) {
      try {
        JSON.parse(bodyText);
      } catch {
        return buildJsonRpcError(-32700, 'Parse error: Request body is not valid JSON.', 400, corsHeaders);
      }
    }

    forwardedRequest = new Request(request.url, {
      method: request.method,
      headers: request.headers,
      body: bodyText,
    });
  }

  try {
    const mcpHandler = createMcpHandler(() => createHiwsMcpServer(options), {
      legacy: 'stateless',
    });
    const response = await mcpHandler.fetch(forwardedRequest);
    const mergedHeaders = new Headers(response.headers);
    mergedHeaders.set('X-Content-Type-Options', 'nosniff');
    mergedHeaders.set('Referrer-Policy', 'no-referrer');
    for (const [key, value] of Object.entries(corsHeaders)) {
      mergedHeaders.set(key, value);
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: mergedHeaders,
    });
  } catch {
    return buildJsonRpcError(-32603, 'Internal MCP server error.', 500, corsHeaders);
  }
}

export * from './server';
export * from './security/auth';
export { STORAGE_BOUNDARY_NOTICE, SAFEGUARD_RULES, checkIslamicAndHistoricalSafeguards } from './utils/safeguards';
