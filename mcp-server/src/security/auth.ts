/**
 * Runtime-agnostic security helpers for the HIWS MCP server.
 * Compatible with both Node.js Express AND Cloudflare Workers (no node:crypto dependency).
 *
 * NOTE ON AUTH COMPLIANCE:
 * This module implements personal-use static Bearer token verification (`MCP_AUTH_TOKEN`).
 * It is NOT a full OAuth 2.1 Dynamic Client Registration / authorization server.
 * For clients requiring OAuth (such as certain hosted remote connector UIs), place an
 * OAuth-compliant gateway in front of this server.
 */

export const MAX_MCP_REQUEST_BYTES = 512 * 1024; // 512 KiB

/**
 * Constant-time string comparison using UTF-8 byte XOR accumulator.
 * Safe in browsers, Node.js, and Cloudflare Workers isolates.
 */
function constantTimeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  const maxLen = Math.max(ab.length, bb.length);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

/**
 * Normalizes an allowlist entry from MCP_ALLOWED_ORIGINS into a lowercase bare hostname.
 * Rejects wildcards, non-http(s) schemes, and malformed values.
 */
export function normalizeOriginHostname(entry: string): string | null {
  const trimmed = entry.trim().toLowerCase();
  if (!trimmed || trimmed.includes('*')) {
    return null;
  }
  if (trimmed.includes('://')) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return null;
      }
      return parsed.hostname.toLowerCase();
    } catch {
      return null;
    }
  }
  if (trimmed.startsWith('[')) {
    const endBracket = trimmed.indexOf(']');
    return endBracket > 0 ? trimmed.slice(0, endBracket + 1) : null;
  }
  const beforeSlash = trimmed.split('/')[0].trim();
  const colonIndex = beforeSlash.indexOf(':');
  if (colonIndex !== -1) {
    const portPart = beforeSlash.slice(colonIndex + 1);
    if (!/^\d{1,5}$/.test(portPart)) {
      return null;
    }
    const hostPart = beforeSlash.slice(0, colonIndex).trim();
    return /^[a-z0-9.-]+$/.test(hostPart) ? hostPart : null;
  }
  return /^[a-z0-9.-]+$/.test(beforeSlash) ? beforeSlash : null;
}

/**
 * Validates HTTP Origin header against allowlisted hostnames.
 * Non-browser MCP clients omit Origin and are permitted (auth still applies when configured).
 */
export function isOriginAllowed(
  originHeader: string | null | undefined,
  allowedHostnames: string[]
): boolean {
  if (!originHeader) return true;
  try {
    const parsed = new URL(originHeader);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    const hostname = parsed.hostname.toLowerCase();
    return allowedHostnames.some((entry) => normalizeOriginHostname(entry) === hostname);
  } catch {
    return false;
  }
}

/**
 * Verifies Authorization: Bearer <token> when expectedToken is configured.
 * Never logs or echoes presented tokens or expected secrets.
 */
export function verifyBearerToken(
  authorizationHeader: string | null | undefined,
  expectedToken: string | undefined
): { authorized: boolean; reason?: string } {
  const expected = expectedToken?.trim() ?? '';
  if (!expected) {
    return { authorized: true };
  }
  if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
    return { authorized: false, reason: 'Missing Bearer token in Authorization header.' };
  }
  const presented = authorizationHeader.slice('Bearer '.length).trim();
  if (!presented || !constantTimeEqual(presented, expected)) {
    return { authorized: false, reason: 'Invalid Bearer token.' };
  }
  return { authorized: true };
}

export function buildJsonRpcError(
  code: number,
  message: string,
  status: number,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(
    JSON.stringify({
      jsonrpc: '2.0',
      error: { code, message },
      id: null,
    }),
    {
      status,
      headers: {
        'Content-Type': 'application/json',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        ...(extraHeaders ?? {}),
      },
    }
  );
}
