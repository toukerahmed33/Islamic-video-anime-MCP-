import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { z } from 'zod';
import {
  COMBINED_MCP_TOOL_CATALOG,
  HIWS_AUTH_MODE_LABEL,
  HIWS_MCP_SDK_LABEL,
  HIWS_MCP_SERVER_INFO,
  MAX_MCP_REQUEST_BYTES,
  MCP_PROMPT_CATALOG,
  MCP_RESOURCE_CATALOG,
  normalizeOriginHostname,
  registerLegacyCompatTools,
} from './src/mcp/server';
import { handleMcpFetchRequest } from './mcp-server/src/index';
import { STORAGE_BOUNDARY_NOTICE } from './mcp-server/src/utils/safeguards';

const PORT = Number(process.env.PORT ?? 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const MCP_RATE_LIMIT_WINDOW_MS = 60_000;
const MCP_RATE_LIMIT_MAX_REQUESTS = 120;

const AI_RATE_LIMIT_MAX_REQUESTS = 30;
const MAX_RATE_LIMIT_BUCKETS = 5_000;
const UPSTREAM_FETCH_TIMEOUT_MS = 25_000;

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const mcpRateLimitBuckets = new Map<string, RateLimitBucket>();
const aiRateLimitBuckets = new Map<string, RateLimitBucket>();

function pruneRateLimitBuckets(buckets: Map<string, RateLimitBucket>, now: number): void {
  if (buckets.size < MAX_RATE_LIMIT_BUCKETS) return;
  for (const [key, entry] of buckets) {
    if (now >= entry.resetAt) buckets.delete(key);
  }
  if (buckets.size >= MAX_RATE_LIMIT_BUCKETS) {
    const oldestKey = buckets.keys().next().value;
    if (oldestKey !== undefined) buckets.delete(oldestKey);
  }
}

function checkRateLimit(
  buckets: Map<string, RateLimitBucket>,
  clientKey: string,
  maxRequests: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const existing = buckets.get(clientKey);
  if (!existing || now >= existing.resetAt) {
    pruneRateLimitBuckets(buckets, now);
    buckets.set(clientKey, { count: 1, resetAt: now + MCP_RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function mcpRateLimitMiddleware(req: Request, res: Response, next: NextFunction): void {
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const result = checkRateLimit(mcpRateLimitBuckets, key, MCP_RATE_LIMIT_MAX_REQUESTS);
  if (!result.allowed) {
    res.setHeader('Retry-After', String(result.retryAfterSec));
    res.status(429).json({
      jsonrpc: '2.0',
      error: {
        code: -32002,
        message: 'Too many MCP requests. Please retry shortly.',
      },
      id: null,
    });
    return;
  }
  next();
}

function aiRateLimitMiddleware(req: Request, res: Response, next: NextFunction): void {
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const result = checkRateLimit(aiRateLimitBuckets, key, AI_RATE_LIMIT_MAX_REQUESTS);
  if (!result.allowed) {
    res.setHeader('Retry-After', String(result.retryAfterSec));
    res.status(429).json({
      ok: false,
      error: 'Too many AI execution requests. Please wait before retrying.',
    });
    return;
  }
  next();
}

/**
 * Reads an incoming Node request body safely up to maxBytes to prevent oversized
 * chunked payloads from exhausting memory before MCP processing.
 */
function readBodyWithLimit(req: Request, maxBytes: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let settled = false;

    req.on('data', (chunk: Buffer) => {
      if (settled) return;
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        settled = true;
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.resume();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      resolve(Buffer.concat(chunks));
    });

    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Baseline non-framing security headers (iframe preview compatible)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  // Non-secret health check matching the Cloudflare Worker /health contract
  app.get('/api/mcp/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'hiws-mcp-server',
      version: HIWS_MCP_SERVER_INFO.version,
      environment: process.env.NODE_ENV ?? 'development',
      runtime: 'node-express',
      authRequired: Boolean(process.env.MCP_AUTH_TOKEN?.trim()),
    });
  });

  // Non-secret discovery endpoint describing Phase 8/9 MCP capabilities
  app.get('/api/mcp/info', (_req: Request, res: Response) => {
    res.json({
      server: HIWS_MCP_SERVER_INFO,
      sdk: HIWS_MCP_SDK_LABEL,
      transport: 'Streamable HTTP (stateless)',
      endpoint: '/mcp',
      healthEndpoint: '/api/mcp/health',
      stdioAdapter: 'npm run mcp:stdio',
      environment: process.env.NODE_ENV ?? 'development',
      authRequired: Boolean(process.env.MCP_AUTH_TOKEN?.trim()),
      authMode: HIWS_AUTH_MODE_LABEL,
      maxRequestBytes: MAX_MCP_REQUEST_BYTES,
      originProtectionEnabled: true,
      dataBoundary: STORAGE_BOUNDARY_NOTICE,
      note: 'Integrated Express endpoint serves 12 Phase 8 + 7 workflow + 5 Auto Skill Router/Delivery + 16 Documentary Engine + 3 legacy compatibility tools (43 total).',
      tools: COMBINED_MCP_TOOL_CATALOG,
      resources: MCP_RESOURCE_CATALOG,
      prompts: MCP_PROMPT_CATALOG,
    });
  });

  // Safe non-secret status endpoint describing optional server-side BYOK AI providers
  app.get('/api/ai/providers', (_req: Request, res: Response) => {
    const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
    const hasClaude = Boolean(process.env.ANTHROPIC_API_KEY?.trim());
    const hasOpenAi = Boolean(process.env.OPENAI_COMPAT_API_KEY?.trim());
    res.json({
      providers: [
        {
          id: 'local-rule-based',
          apiKeyStatus: 'not_required',
          connectionStatus: 'local_ready',
          envVarName: 'None',
        },
        {
          id: 'gemini',
          apiKeyStatus: hasGemini ? 'configured_server_env' : 'missing',
          connectionStatus: hasGemini ? 'configured_untested' : 'not_configured',
          envVarName: 'GEMINI_API_KEY',
        },
        {
          id: 'claude',
          apiKeyStatus: hasClaude ? 'configured_server_env' : 'missing',
          connectionStatus: hasClaude ? 'configured_untested' : 'not_configured',
          envVarName: 'ANTHROPIC_API_KEY',
        },
        {
          id: 'openai-compatible',
          apiKeyStatus: hasOpenAi ? 'configured_server_env' : 'missing',
          connectionStatus: hasOpenAi ? 'configured_untested' : 'not_configured',
          envVarName: 'OPENAI_COMPAT_API_KEY',
        },
      ],
      securityNotice: 'API keys are read strictly from server environment variables and never returned to the browser.',
    });
  });

  const aiExecuteSchema = z.object({
    providerId: z.enum(['gemini', 'claude', 'openai-compatible']),
    modelName: z
      .string()
      .trim()
      .min(2)
      .max(120)
      .regex(/^[a-zA-Z0-9._:/-]+$/, 'Model name contains unsupported characters.')
      .refine((v) => !v.includes('..'), 'Model name cannot contain path traversal segments.'),
    workflowId: z.string().trim().min(2).max(120),
    stepKey: z.string().trim().min(2).max(80),
    stepName: z.string().trim().min(2).max(140),
    promptText: z.string().trim().min(2).max(12_000),
    approvedInput: z.record(z.string().max(80), z.string().max(10_000)).default({}),
    userApproved: z.literal(true),
  });

  function isSafeExternalHttpsUrl(rawUrl: string): boolean {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'https:') return false;
      if (parsed.username || parsed.password) return false;
      const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
      if (!host || !host.includes('.')) return false;
      if (
        host === 'localhost' ||
        host.endsWith('.localhost') ||
        host.endsWith('.local') ||
        host.endsWith('.internal') ||
        host.startsWith('fc') ||
        host.startsWith('fd') ||
        host.startsWith('fe80') ||
        host.startsWith('::ffff:') ||
        host === '::1' ||
        host === '0.0.0.0' ||
        host === '127.0.0.1' ||
        /^0\./.test(host) ||
        /^10\./.test(host) ||
        /^127\./.test(host) ||
        /^192\.168\./.test(host) ||
        /^169\.254\./.test(host) ||
        /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(host) ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(host)
      ) {
        return false;
      }
      // Reject decimal/hex integer IP literal forms
      if (/^(?:0x[0-9a-f]+|\d+)$/i.test(host)) return false;
      return true;
    } catch {
      return false;
    }
  }

  function isSameOriginRequest(req: Request): boolean {
    const origin = req.headers.origin;
    if (!origin) return true;
    try {
      const parsed = new URL(origin);
      const reqHost = (req.hostname ?? '').toLowerCase();
      return parsed.hostname.toLowerCase() === reqHost;
    } catch {
      return false;
    }
  }

  async function fetchWithTimeout(
    url: string,
    init: RequestInit,
    timeoutMs = UPSTREAM_FETCH_TIMEOUT_MS
  ): Promise<globalThis.Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  // Optional BYOK server-side execution route (never fakes AI responses; requires explicit approval)
  app.post(
    '/api/ai/execute',
    aiRateLimitMiddleware,
    express.json({ limit: '256kb' }),
    async (req: Request, res: Response) => {
      if (!isSameOriginRequest(req)) {
        res.status(403).json({
          ok: false,
          error: 'Cross-origin requests to /api/ai/execute are not permitted.',
        });
        return;
      }

      const parsed = aiExecuteSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          ok: false,
          error: 'Invalid request or missing explicit userApproved=true confirmation.',
          details: parsed.error.issues.slice(0, 4).map((i) => i.message),
        });
        return;
      }

    const { providerId, modelName, stepName, promptText, approvedInput } = parsed.data;
    const composedPrompt = [
      `HIWS Historical Pre-Production Step: ${stepName}`,
      'Important: Never depict Prophet Muhammad ﷺ, never fabricate citations/hadith gradings/ijma, and mark artistic reconstructions clearly.',
      '',
      `Task: ${promptText}`,
      '',
      `Approved Input JSON: ${JSON.stringify(approvedInput)}`,
    ].join('\n');

    try {
      if (providerId === 'gemini') {
        const key = process.env.GEMINI_API_KEY?.trim();
        if (!key) {
          res.status(503).json({ ok: false, error: 'GEMINI_API_KEY is not configured in the server environment. Use Local Rule-Based Mode instead.' });
          return;
        }
        const upstream = await fetchWithTimeout(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': key,
            },
            body: JSON.stringify({
              contents: [{ parts: [{ text: composedPrompt }] }],
            }),
          }
        );
        if (!upstream.ok) {
          res.status(upstream.status).json({
            ok: false,
            error: `Gemini upstream returned HTTP ${upstream.status}. Check key permissions and quota.`,
          });
          return;
        }
        const data = (await upstream.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('\n').trim() ?? '';
        res.json({
          ok: true,
          provider: 'gemini',
          model: modelName,
          summary: `Gemini (${modelName}) responded with ${text.length} characters (review before saving).`,
          text,
          warnings: ['External AI output requires human verification before accepting as historical fact.'],
        });
        return;
      }

      if (providerId === 'claude') {
        const key = process.env.ANTHROPIC_API_KEY?.trim();
        if (!key) {
          res.status(503).json({ ok: false, error: 'ANTHROPIC_API_KEY is not configured in the server environment. Use Local Rule-Based Mode instead.' });
          return;
        }
        const upstream = await fetchWithTimeout('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': key,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model: modelName,
            max_tokens: 1500,
            messages: [{ role: 'user', content: composedPrompt }],
          }),
        });
        if (!upstream.ok) {
          res.status(upstream.status).json({
            ok: false,
            error: `Anthropic upstream returned HTTP ${upstream.status}. Check API key and rate limits.`,
          });
          return;
        }
        const data = (await upstream.json()) as { content?: Array<{ text?: string }> };
        const text = data.content?.map((c) => c.text ?? '').join('\n').trim() ?? '';
        res.json({
          ok: true,
          provider: 'claude',
          model: modelName,
          summary: `Claude (${modelName}) responded with ${text.length} characters (review before saving).`,
          text,
          warnings: ['External AI output requires human verification before accepting as historical fact.'],
        });
        return;
      }

      // openai-compatible
      const key = process.env.OPENAI_COMPAT_API_KEY?.trim();
      const baseUrl = process.env.OPENAI_COMPAT_BASE_URL?.trim() || 'https://api.openai.com/v1/chat/completions';
      if (!key) {
        res.status(503).json({ ok: false, error: 'OPENAI_COMPAT_API_KEY is not configured in the server environment. Use Local Rule-Based Mode instead.' });
        return;
      }
      if (!isSafeExternalHttpsUrl(baseUrl)) {
        res.status(400).json({ ok: false, error: 'OPENAI_COMPAT_BASE_URL must be a public HTTPS URL (no loopback/private hosts).' });
        return;
      }
      const upstream = await fetchWithTimeout(baseUrl, {
        method: 'POST',
        redirect: 'error',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: modelName,
          messages: [{ role: 'user', content: composedPrompt }],
        }),
      });
      if (!upstream.ok) {
        res.status(upstream.status).json({
          ok: false,
          error: `OpenAI-compatible upstream returned HTTP ${upstream.status}.`,
        });
        return;
      }
      const data = (await upstream.json()) as { choices?: Array<{ message?: { content?: string } }> };
      const text = data.choices?.[0]?.message?.content?.trim() ?? '';
      res.json({
        ok: true,
        provider: 'openai-compatible',
        model: modelName,
        summary: `OpenAI-compatible endpoint (${modelName}) responded with ${text.length} characters.`,
        text,
        warnings: ['External AI output requires human verification before accepting as historical fact.'],
      });
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      res.status(isTimeout ? 504 : 502).json({
        ok: false,
        error: isTimeout
          ? 'Upstream AI provider timed out. No fake output was generated.'
          : 'Unable to complete upstream AI request. No fake output was generated.',
      });
    }
  });

  // Unified stateless Streamable HTTP handler sharing exact security controls with Cloudflare Workers
  app.all('/mcp', mcpRateLimitMiddleware, async (req: Request, res: Response) => {
    try {
      const protocol = req.protocol === 'https' ? 'https' : 'http';
      const host = req.get('host') ?? `localhost:${PORT}`;
      const fullUrl = `${protocol}://${host}${req.originalUrl}`;

      const headers = new Headers();
      const skipHeaders = new Set(['transfer-encoding', 'connection', 'keep-alive', 'content-length']);
      for (const [key, val] of Object.entries(req.headers)) {
        if (val === undefined || skipHeaders.has(key.toLowerCase())) continue;
        if (Array.isArray(val)) {
          val.forEach((v) => headers.append(key, v));
        } else {
          headers.set(key, val);
        }
      }

      let bodyBuffer: Buffer | undefined;
      if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS' && req.method !== 'DELETE') {
        try {
          bodyBuffer = await readBodyWithLimit(req, MAX_MCP_REQUEST_BYTES);
        } catch (err) {
          if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
            res.status(413).json({
              jsonrpc: '2.0',
              error: {
                code: -32003,
                message: `Payload too large. Maximum allowed MCP request size is ${MAX_MCP_REQUEST_BYTES} bytes.`,
              },
              id: null,
            });
            return;
          }
          throw err;
        }
      }

      const fetchRequest = new Request(fullUrl, {
        method: req.method,
        headers,
        body: bodyBuffer && bodyBuffer.length > 0 ? new Uint8Array(bodyBuffer) : undefined,
      });

      // Allow the resolved Express hostname in same-origin browser preview environments
      const extraAllowed = [
        process.env.MCP_ALLOWED_ORIGINS ?? '',
        normalizeOriginHostname(req.hostname ?? '') ?? '',
      ]
        .filter(Boolean)
        .join(',');

      const fetchResponse = await handleMcpFetchRequest(
        fetchRequest,
        {
          MCP_AUTH_TOKEN: process.env.MCP_AUTH_TOKEN,
          MCP_ALLOWED_ORIGINS: extraAllowed,
          APP_URL: process.env.APP_URL,
        },
        { registerExtraTools: registerLegacyCompatTools }
      );

      res.status(fetchResponse.status);
      fetchResponse.headers.forEach((value, key) => {
        res.setHeader(key, value);
      });

      const responseBytes = Buffer.from(await fetchResponse.arrayBuffer());
      res.end(responseBytes);
    } catch (err) {
      console.error('HIWS MCP endpoint error:', err instanceof Error ? err.message : String(err));
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: '2.0',
          error: {
            code: -32603,
            message: 'Internal MCP server error.',
          },
          id: null,
        });
      }
    }
  });

  // Structured fallback for unknown /api/* routes
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const bindHost = process.env.HOST ?? '0.0.0.0';
  app.listen(PORT, bindHost, () => {
    console.log(`Historical Islamic World Studio running at http://localhost:${PORT} (MCP endpoint: POST /mcp)`);
    if (IS_PROD && !process.env.MCP_AUTH_TOKEN?.trim()) {
      console.warn(
        'HIWS Security Notice: MCP_AUTH_TOKEN is unset in production. Set MCP_AUTH_TOKEN before exposing /mcp externally.'
      );
    }
  });
}

startServer().catch((err) => {
  console.error('Failed to start HIWS server:', err);
  process.exit(1);
});
