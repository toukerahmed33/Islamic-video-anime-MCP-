import { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Play,
  RefreshCw,
  ShieldAlert,
  Wifi,
  XCircle,
} from 'lucide-react';
import type { McpInfoPayload } from '../hooks/useStudioData';
import { ManualContextExchangePanel } from '../components/mcp/ManualContextExchangePanel';
import {
  DEPLOYMENT_REPORT_FACTS,
  PHASE8_TOOL_TEST_PRESETS,
  RESOURCE_PROMPT_EDGE_PRESETS,
  deriveHealthUrl,
  extractJsonRpcPayload,
  validateEndpointUrl,
  type McpTestPreset,
} from '../services/mcpDeployment';

interface McpServerPageProps {
  mcpInfo: McpInfoPayload | null;
  mcpError: string | null;
  onRefreshInfo: () => Promise<void>;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

type MainTab = 'overview' | 'tester' | 'exchange' | 'claude';
type CatalogTab = 'tools' | 'resources' | 'prompts';
type SnippetTab = 'http' | 'stdio' | 'curl';

interface ConnectionTestResult {
  state: 'untested' | 'testing' | 'connected' | 'error';
  reachable?: boolean;
  healthStatus?: string;
  httpStatus?: number;
  latencyMs?: number;
  protocolVersion?: string;
  serverName?: string;
  serverVersion?: string;
  toolCount?: number;
  resourceCount?: number;
  promptCount?: number;
  lastSuccessAt?: string;
  detail?: string;
}

interface PresetRunResult {
  state: 'pass' | 'fail' | 'expected-error';
  httpStatus?: number;
  latencyMs: number;
  summary: string;
  rawOutput: string;
}

export function McpServerPage({ mcpInfo, mcpError, onRefreshInfo, notify }: McpServerPageProps) {
  const [mainTab, setMainTab] = useState<MainTab>('overview');
  const [endpointUrl, setEndpointUrl] = useState('/mcp');
  // Held strictly in React memory — NEVER written to localStorage or sessionStorage
  const [bearerToken, setBearerToken] = useState('');
  const [connectionTest, setConnectionTest] = useState<ConnectionTestResult>({ state: 'untested' });
  const [catalogTab, setCatalogTab] = useState<CatalogTab>('tools');
  const [snippetTab, setSnippetTab] = useState<SnippetTab>('http');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Suite test results keyed by preset id
  const [suiteResults, setSuiteResults] = useState<Record<string, PresetRunResult>>({});
  const [runningSuite, setRunningSuite] = useState(false);

  // Live JSON-RPC Explorer
  const [requestJson, setRequestJson] = useState(
    JSON.stringify(PHASE8_TOOL_TEST_PRESETS[0].payload, null, 2)
  );
  const [responseText, setResponseText] = useState('');
  const [responseStatus, setResponseStatus] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const endpointError = validateEndpointUrl(endpointUrl);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      notify('success', 'Copied snippet to clipboard.');
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      notify('error', 'Clipboard copy failed. Select and copy manually.');
    }
  };

  const clientSnippets = useMemo(() => {
    const placeholderUrl =
      endpointUrl.startsWith('http://') || endpointUrl.startsWith('https://')
        ? endpointUrl
        : 'https://<YOUR_WORKER_SUBDOMAIN>.workers.dev/mcp';

    return {
      http: JSON.stringify(
        {
          mcpServers: {
            hiws: {
              url: placeholderUrl,
              transport: 'streamable-http',
              headers: {
                Authorization: 'Bearer <YOUR_MCP_AUTH_TOKEN>',
              },
            },
          },
        },
        null,
        2
      ),
      stdio: JSON.stringify(
        {
          mcpServers: {
            hiws: {
              command: 'npm',
              args: ['run', 'mcp:stdio'],
            },
          },
        },
        null,
        2
      ),
      curl: `curl -X POST "${placeholderUrl}" \\\n  -H "Content-Type: application/json" \\\n  -H "Accept: application/json, text/event-stream" \\\n  -H "Authorization: Bearer <YOUR_MCP_AUTH_TOKEN>" \\\n  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'`,
    };
  }, [endpointUrl]);

  const buildHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
    };
    if (bearerToken.trim()) {
      headers.Authorization = `Bearer ${bearerToken.trim()}`;
    }
    return headers;
  };

  const runLiveConnectionTest = async () => {
    if (endpointError) {
      setConnectionTest({ state: 'error', reachable: false, detail: endpointError });
      notify('error', endpointError);
      return;
    }

    setConnectionTest({ state: 'testing' });
    const started = performance.now();
    let reachable = false;
    let healthStatus = 'Unknown';

    // 1. Probe health endpoint first (non-secret)
    try {
      const healthRes = await fetch(deriveHealthUrl(endpointUrl));
      if (healthRes.ok) {
        reachable = true;
        const h = (await healthRes.json()) as { status?: string; runtime?: string };
        healthStatus = `${h.status ?? 'ok'}${h.runtime ? ` (${h.runtime})` : ''}`;
      } else {
        healthStatus = `HTTP ${healthRes.status}`;
      }
    } catch {
      healthStatus = 'Unreachable';
    }

    // 2. Real MCP JSON-RPC initialize + list calls
    try {
      const headers = buildHeaders();
      const initRes = await fetch(endpointUrl.trim(), {
        method: 'POST',
        headers,
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'initialize',
          params: {
            protocolVersion: '2025-06-18',
            capabilities: {},
            clientInfo: { name: 'hiws-connection-tester', version: '2.0.0' },
          },
        }),
      });
      reachable = true;
      const initText = await initRes.text();

      if (!initRes.ok) {
        setConnectionTest({
          state: 'error',
          reachable,
          healthStatus,
          httpStatus: initRes.status,
          latencyMs: Math.round(performance.now() - started),
          detail: `HTTP ${initRes.status}: ${initText.slice(0, 180)}`,
        });
        notify('error', `MCP test failed with HTTP ${initRes.status}.`);
        return;
      }

      const initJson = extractJsonRpcPayload(initText, initRes.headers.get('content-type') ?? '') as {
        result?: { protocolVersion?: string; serverInfo?: { name?: string; version?: string } };
        error?: { message?: string };
      };

      if (initJson.error) {
        setConnectionTest({
          state: 'error',
          reachable,
          healthStatus,
          httpStatus: initRes.status,
          latencyMs: Math.round(performance.now() - started),
          detail: initJson.error.message ?? 'MCP initialize returned JSON-RPC error.',
        });
        notify('error', 'MCP initialize returned an error.');
        return;
      }

      const listCall = async (method: string, id: number): Promise<number | undefined> => {
        const res = await fetch(endpointUrl.trim(), {
          method: 'POST',
          headers,
          body: JSON.stringify({ jsonrpc: '2.0', id, method, params: {} }),
        });
        if (!res.ok) return undefined;
        const txt = await res.text();
        const data = extractJsonRpcPayload(txt, res.headers.get('content-type') ?? '') as {
          result?: { tools?: unknown[]; resources?: unknown[]; prompts?: unknown[] };
        };
        if (method === 'tools/list') return Array.isArray(data.result?.tools) ? data.result.tools.length : undefined;
        if (method === 'resources/list') return Array.isArray(data.result?.resources) ? data.result.resources.length : undefined;
        if (method === 'prompts/list') return Array.isArray(data.result?.prompts) ? data.result.prompts.length : undefined;
        return undefined;
      };

      const [toolCount, resourceCount, promptCount] = await Promise.all([
        listCall('tools/list', 2),
        listCall('resources/list', 3),
        listCall('prompts/list', 4),
      ]);

      const elapsed = Math.round(performance.now() - started);
      setConnectionTest({
        state: 'connected',
        reachable: true,
        healthStatus,
        httpStatus: initRes.status,
        latencyMs: elapsed,
        protocolVersion: initJson.result?.protocolVersion ?? 'unknown',
        serverName: initJson.result?.serverInfo?.name ?? 'historical-islamic-world-studio',
        serverVersion: initJson.result?.serverInfo?.version ?? 'unknown',
        toolCount,
        resourceCount,
        promptCount,
        lastSuccessAt: new Date().toLocaleTimeString(),
        detail: 'Live MCP initialize, tools/list, resources/list, and prompts/list succeeded.',
      });
      notify('success', `Connected to ${endpointUrl.trim()} (${elapsed} ms).`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error reaching MCP endpoint.';
      setConnectionTest({
        state: 'error',
        reachable,
        healthStatus,
        latencyMs: Math.round(performance.now() - started),
        detail: msg,
      });
      notify('error', msg);
    }
  };

  const executePreset = async (preset: McpTestPreset): Promise<PresetRunResult> => {
    const started = performance.now();
    try {
      const res = await fetch(endpointUrl.trim(), {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(preset.payload),
      });
      const rawText = await res.text();
      const ct = res.headers.get('content-type') ?? '';
      const latencyMs = Math.round(performance.now() - started);

      let parsed: any = null;
      try {
        parsed = extractJsonRpcPayload(rawText, ct);
      } catch {
        parsed = null;
      }

      const hasRpcError = Boolean(parsed?.error || parsed?.result?.isError);
      const formatted = parsed ? JSON.stringify(parsed, null, 2) : rawText;

      if (!res.ok) {
        return {
          state: 'fail',
          httpStatus: res.status,
          latencyMs,
          summary: `HTTP ${res.status} (${res.status === 401 ? 'Bearer token required' : 'Request rejected'})`,
          rawOutput: formatted,
        };
      }

      if (preset.expectError) {
        return {
          state: hasRpcError ? 'expected-error' : 'fail',
          httpStatus: res.status,
          latencyMs,
          summary: hasRpcError ? 'Properly returned structured error' : 'Expected error, got success',
          rawOutput: formatted,
        };
      }

      return {
        state: hasRpcError ? 'fail' : 'pass',
        httpStatus: res.status,
        latencyMs,
        summary: hasRpcError ? 'Tool returned error response' : 'OK (HTTP 200)',
        rawOutput: formatted,
      };
    } catch (err) {
      return {
        state: 'fail',
        latencyMs: Math.round(performance.now() - started),
        summary: err instanceof Error ? err.message : 'Network error',
        rawOutput: String(err),
      };
    }
  };

  const runSinglePreset = async (preset: McpTestPreset) => {
    if (endpointError) {
      notify('error', endpointError);
      return;
    }
    const result = await executePreset(preset);
    setSuiteResults((prev) => ({ ...prev, [preset.id]: result }));
    setRequestJson(JSON.stringify(preset.payload, null, 2));
    setResponseStatus(`HTTP ${result.httpStatus ?? 'ERR'} · ${result.latencyMs} ms`);
    setResponseText(result.rawOutput);
  };

  const runFullTestSuite = async () => {
    if (endpointError) {
      notify('error', endpointError);
      return;
    }
    setRunningSuite(true);
    const all = [...PHASE8_TOOL_TEST_PRESETS, ...RESOURCE_PROMPT_EDGE_PRESETS];
    const next: Record<string, PresetRunResult> = {};
    for (const preset of all) {
      next[preset.id] = await executePreset(preset);
      setSuiteResults({ ...next });
    }
    setRunningSuite(false);
    const passed = Object.values(next).filter((r) => r.state === 'pass' || r.state === 'expected-error').length;
    notify(passed === all.length ? 'success' : 'info', `Test suite completed: ${passed}/${all.length} checks passed.`);
  };

  const sendMcpRequest = async () => {
    if (endpointError) {
      notify('error', endpointError);
      return;
    }
    setRunning(true);
    setResponseStatus(null);
    try {
      const parsed = JSON.parse(requestJson);
      const res = await fetch(endpointUrl.trim(), {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(parsed),
      });
      const contentType = res.headers.get('content-type') ?? '';
      const rawText = await res.text();
      setResponseStatus(`HTTP ${res.status} · ${contentType || 'unknown content-type'}`);

      if (contentType.includes('application/json')) {
        try {
          setResponseText(JSON.stringify(JSON.parse(rawText), null, 2));
        } catch {
          setResponseText(rawText);
        }
      } else {
        setResponseText(rawText);
      }

      if (res.ok) notify('success', `Received HTTP ${res.status} from ${endpointUrl.trim()}.`);
      else notify('error', `MCP endpoint returned HTTP ${res.status}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Request failed';
      setResponseStatus(`Error: ${msg}`);
      setResponseText(msg);
      notify('error', msg);
    } finally {
      setRunning(false);
    }
  };

  const groupedTools = useMemo(() => {
    const map = new Map<string, McpInfoPayload['tools']>();
    for (const tool of mcpInfo?.tools ?? []) {
      const key = tool.category ?? 'General';
      map.set(key, [...(map.get(key) ?? []), tool]);
    }
    return Array.from(map.entries());
  }, [mcpInfo]);

  const groupedResources = useMemo(() => {
    const map = new Map<string, McpInfoPayload['resources']>();
    for (const res of mcpInfo?.resources ?? []) {
      const key = res.category ?? 'General';
      map.set(key, [...(map.get(key) ?? []), res]);
    }
    return Array.from(map.entries());
  }, [mcpInfo]);

  const groupedPrompts = useMemo(() => {
    const map = new Map<string, McpInfoPayload['prompts']>();
    for (const pr of mcpInfo?.prompts ?? []) {
      const key = pr.category ?? 'General';
      map.set(key, [...(map.get(key) ?? []), pr]);
    }
    return Array.from(map.entries());
  }, [mcpInfo]);

  const allPresets = [...PHASE8_TOOL_TEST_PRESETS, ...RESOURCE_PROMPT_EDGE_PRESETS];

  return (
    <div className="space-y-6 min-w-0">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-semibold text-sand-primary">MCP Server &amp; Deployment</h1>
          <p className="mt-1 text-sm text-sand-secondary">
            Phase 9 remote HTTPS preparation, live protocol tester, Claude setup guide, and manual local data exchange.
          </p>
        </div>
        <div className="flex flex-wrap sm:flex-nowrap shrink-0 gap-2">
          <button
            type="button"
            onClick={() => void onRefreshInfo()}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-sand-primary hover:bg-surface-hover"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Discovery
          </button>
          <button
            type="button"
            disabled={connectionTest.state === 'testing'}
            onClick={() => void runLiveConnectionTest()}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md bg-gold px-3.5 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover disabled:opacity-60"
          >
            <Wifi className="h-3.5 w-3.5" />
            {connectionTest.state === 'testing' ? 'Testing…' : 'Test Connection'}
          </button>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-border-subtle pb-3">
        {([
          ['overview', 'Overview & Tester'],
          ['tester', 'Tool & Protocol Suite'],
          ['exchange', 'Local Data Exchange'],
          ['claude', 'Claude & Hosting'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setMainTab(key)}
            className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
              mainTab === key
                ? 'border-gold bg-gold/15 text-gold'
                : 'border-border-subtle bg-surface text-sand-secondary hover:bg-surface-hover'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {mcpError && (
        <div className="rounded-md border border-danger/40 bg-danger-soft px-4 py-3 text-xs text-sand-primary break-words">
          Discovery endpoint error: {mcpError}
        </div>
      )}

      {/* Persistent Endpoint Configuration Bar (visible on Overview & Suite) */}
      {(mainTab === 'overview' || mainTab === 'tester') && (
        <section className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="space-y-1.5 min-w-0">
              <label htmlFor="mcp-endpoint-url" className="text-xs font-medium text-sand-secondary">
                Configured MCP Endpoint URL
              </label>
              <input
                id="mcp-endpoint-url"
                type="text"
                value={endpointUrl}
                onChange={(e) => {
                  setEndpointUrl(e.target.value);
                  setConnectionTest({ state: 'untested' });
                }}
                placeholder="/mcp or https://hiws-mcp.yourname.workers.dev/mcp"
                className="w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 font-mono text-xs text-sand-primary focus:border-gold focus:outline-none"
              />
              {endpointError && <p className="text-[11px] text-danger">{endpointError}</p>}
            </div>

            <div className="space-y-1.5 min-w-0">
              <label htmlFor="mcp-bearer" className="text-xs font-medium text-sand-secondary">
                Optional Bearer Token (In Memory Only)
              </label>
              <input
                id="mcp-bearer"
                type="password"
                value={bearerToken}
                onChange={(e) => setBearerToken(e.target.value)}
                placeholder="Never stored in localStorage"
                className="w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 font-mono text-xs text-sand-primary focus:border-gold focus:outline-none"
              />
            </div>
          </div>
        </section>
      )}

      {/* TAB 1: Overview & Connection Tester */}
      {mainTab === 'overview' && (
        <div className="space-y-6">
          {/* Connection Status Metrics */}
          <section className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-border-subtle bg-border-subtle sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-surface p-4 min-w-0">
              <div className="text-[11px] uppercase tracking-wider text-sand-muted">MCP Connection</div>
              <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium">
                {connectionTest.state === 'connected' ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-text" />
                    <span className="text-teal-text">Connected (HTTP {connectionTest.httpStatus})</span>
                  </>
                ) : connectionTest.state === 'error' ? (
                  <>
                    <XCircle className="h-4 w-4 shrink-0 text-danger" />
                    <span className="text-danger">Connection Failed</span>
                  </>
                ) : connectionTest.state === 'testing' ? (
                  <span className="text-gold">Testing initialize…</span>
                ) : (
                  <span className="text-sand-secondary">Not Tested</span>
                )}
              </div>
              <p className="mt-1 text-[11px] text-sand-muted break-words">
                {connectionTest.state === 'connected'
                  ? `v${connectionTest.serverVersion} · proto ${connectionTest.protocolVersion} · ${connectionTest.latencyMs} ms`
                  : connectionTest.state === 'error' && connectionTest.httpStatus
                    ? `HTTP ${connectionTest.httpStatus} · ${connectionTest.latencyMs ?? 0} ms`
                    : 'Run Test Connection to verify live handshake.'}
              </p>
            </div>

            <div className="bg-surface p-4 min-w-0">
              <div className="text-[11px] uppercase tracking-wider text-sand-muted">Reachability &amp; Health</div>
              <div className="mt-1.5 text-xs font-medium text-sand-primary">
                {connectionTest.healthStatus ?? 'Not Checked'}
              </div>
              <div className="mt-1 text-[11px] text-sand-muted font-mono break-all">
                {deriveHealthUrl(endpointUrl)}
              </div>
            </div>

            <div className="bg-surface p-4 min-w-0">
              <div className="text-[11px] uppercase tracking-wider text-sand-muted">Authentication Mode</div>
              <div className="mt-1.5 text-xs font-medium text-sand-primary">
                {mcpInfo?.authRequired ? 'Bearer Required (env set)' : 'Open on Localhost (env unset)'}
              </div>
              <div className="mt-1 text-[11px] text-sand-muted">Static token — not OAuth 2.1 DCR</div>
            </div>

            <div className="bg-surface p-4 min-w-0">
              <div className="text-[11px] uppercase tracking-wider text-sand-muted">Live Counts &amp; Last Test</div>
              <div className="mt-1.5 font-mono text-xs text-sand-primary">
                {connectionTest.state === 'connected'
                  ? `${connectionTest.toolCount ?? '—'}T / ${connectionTest.resourceCount ?? '—'}R / ${connectionTest.promptCount ?? '—'}P`
                  : `${mcpInfo?.tools.length ?? '—'}T / ${mcpInfo?.resources.length ?? '—'}R / ${mcpInfo?.prompts.length ?? '—'}P`}
              </div>
              <div className="mt-1 text-[11px] text-sand-muted">
                {connectionTest.lastSuccessAt ? `Last OK: ${connectionTest.lastSuccessAt}` : 'No successful test yet'}
              </div>
            </div>
          </section>

          {/* Honest Deployment Status Card */}
          <section className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-sand-primary">Public Deployment Status</h2>
              <span className="font-mono text-[11px] text-gold">{DEPLOYMENT_REPORT_FACTS.deploymentStatus}</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
              <div className="rounded-md border border-border-subtle bg-[#12120f] p-3">
                <div className="text-[11px] text-sand-muted">Primary Target</div>
                <div className="mt-1 text-sand-primary">{DEPLOYMENT_REPORT_FACTS.hostingProvider}</div>
              </div>
              <div className="rounded-md border border-border-subtle bg-[#12120f] p-3">
                <div className="text-[11px] text-sand-muted">Public URL</div>
                <div className="mt-1 text-sand-primary">{DEPLOYMENT_REPORT_FACTS.deploymentUrl}</div>
              </div>
            </div>
          </section>

          <div className="flex flex-col gap-2 rounded-md border border-gold/25 bg-gold/5 px-3.5 py-3 text-xs leading-relaxed text-sand-secondary sm:flex-row sm:items-start">
            <ShieldAlert className="h-4 w-4 shrink-0 text-gold mt-0.5" />
            <p>
              <strong className="text-sand-primary">Storage Boundary: </strong>
              Remote MCP serves <strong className="text-gold">built-in packaged knowledge only</strong> and explicitly supplied context. Use the <strong>Local Data Exchange</strong> tab to manually export/import IndexedDB project records.
            </p>
          </div>

          {/* Client Setup Snippets */}
          <section className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-sand-primary">Client Setup Snippets</h2>
                <p className="text-xs text-sand-muted">Placeholder configs without secrets. Replace with your HTTPS Worker URL and token.</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {([
                  ['http', 'Streamable HTTP'],
                  ['stdio', 'Local stdio'],
                  ['curl', 'curl Test'],
                ] as const).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSnippetTab(key)}
                    className={`rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
                      snippetTab === key
                        ? 'border-gold bg-gold/15 text-gold'
                        : 'border-border-strong bg-[#12120f] text-sand-secondary hover:bg-surface-hover'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="relative">
              <button
                type="button"
                onClick={() => void copyText(snippetTab, clientSnippets[snippetTab])}
                className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded border border-border-strong bg-surface px-2 py-1 text-[11px] font-medium text-sand-primary hover:bg-surface-hover"
              >
                {copiedId === snippetTab ? <Check className="h-3 w-3 text-teal-text" /> : <Copy className="h-3 w-3" />}
                {copiedId === snippetTab ? 'Copied' : 'Copy'}
              </button>
              <pre className="studio-scroll overflow-x-auto rounded-md border border-border-subtle bg-[#0d0d0b] p-3.5 pr-20 font-mono text-xs text-sand-secondary">
                {clientSnippets[snippetTab]}
              </pre>
            </div>
          </section>

          {/* Capability Catalog */}
          {mcpInfo && (
            <section className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-sand-primary">Capability Catalog</h2>
                  <p className="text-xs text-sand-muted">{mcpInfo.note}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {([
                    ['tools', `Tools (${mcpInfo.tools.length})`],
                    ['resources', `Resources (${mcpInfo.resources.length})`],
                    ['prompts', `Prompts (${mcpInfo.prompts.length})`],
                  ] as const).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCatalogTab(key)}
                      className={`rounded border px-3 py-1.5 text-xs font-medium ${
                        catalogTab === key
                          ? 'border-gold bg-gold/15 text-gold'
                          : 'border-border-strong bg-[#12120f] text-sand-secondary hover:bg-surface-hover'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {catalogTab === 'tools' && (
                <div className="space-y-4">
                  {groupedTools.map(([category, items]) => (
                    <div key={category} className="space-y-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-sand-muted">
                        {category} ({items.length})
                      </h3>
                      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                        {items.map((tool) => (
                          <div key={tool.name} className="rounded-md border border-border-subtle bg-[#12120f] p-3 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-1">
                              <span className="font-mono text-xs text-gold break-all">{tool.name}</span>
                              {tool.classification && <span className="text-[10px] text-sand-muted">{tool.classification}</span>}
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-sand-secondary">{tool.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {catalogTab === 'resources' && (
                <div className="space-y-4">
                  {groupedResources.map(([category, items]) => (
                    <div key={category} className="space-y-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-sand-muted">
                        {category} ({items.length})
                      </h3>
                      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                        {items.map((res) => (
                          <div key={res.uri} className="rounded-md border border-border-subtle bg-[#12120f] p-3 min-w-0">
                            <span className="font-mono text-xs text-teal-text break-all">{res.uri}</span>
                            <p className="mt-1 text-xs leading-relaxed text-sand-secondary">{res.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {catalogTab === 'prompts' && (
                <div className="space-y-4">
                  {groupedPrompts.map(([category, items]) => (
                    <div key={category} className="space-y-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-sand-muted">
                        {category} ({items.length})
                      </h3>
                      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                        {items.map((pr) => (
                          <div key={pr.name} className="rounded-md border border-border-subtle bg-[#12120f] p-3 min-w-0">
                            <div className="font-mono text-xs text-sand-primary break-all">{pr.name}</div>
                            <p className="mt-1 text-xs leading-relaxed text-sand-secondary">{pr.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* TAB 2: Interactive 12-Tool + Resource/Prompt/Error Suite & JSON-RPC Explorer */}
      {mainTab === 'tester' && (
        <div className="space-y-6">
          <section className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-sand-primary">Phase 8 Tool, Resource &amp; Prompt Test Suite</h2>
                <p className="text-xs text-sand-muted">
                  Executes real JSON-RPC 2.0 requests against <span className="font-mono break-all">{endpointUrl}</span>.
                </p>
              </div>
              <button
                type="button"
                disabled={runningSuite}
                onClick={() => void runFullTestSuite()}
                className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md bg-gold px-3.5 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover disabled:opacity-60 w-fit"
              >
                <Play className="h-3.5 w-3.5" />
                {runningSuite ? 'Running Suite…' : `Run All ${allPresets.length} Checks`}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {allPresets.map((preset) => {
                const res = suiteResults[preset.id];
                return (
                  <div key={preset.id} className="rounded-md border border-border-subtle bg-[#12120f] p-3 flex items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                      <div className="font-mono text-xs text-sand-primary break-all">{preset.label}</div>
                      <div className="mt-0.5 text-[11px] text-sand-muted truncate">
                        {res ? `${res.summary} · ${res.latencyMs} ms` : preset.group}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {res && (
                        <span
                          className={`text-[10px] font-mono uppercase ${
                            res.state === 'pass' || res.state === 'expected-error' ? 'text-teal-text' : 'text-danger'
                          }`}
                        >
                          {res.state === 'expected-error' ? 'OK ERR' : res.state}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => void runSinglePreset(preset)}
                        className="rounded border border-border-strong bg-surface px-2.5 py-1 text-[11px] font-medium text-sand-primary hover:bg-surface-hover"
                      >
                        Run
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-sand-primary">Live JSON-RPC Protocol Explorer</h2>
              <button
                type="button"
                disabled={running}
                onClick={() => void sendMcpRequest()}
                className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md bg-gold px-3.5 py-1.5 text-xs font-semibold text-[#14130f] hover:bg-gold-hover disabled:opacity-60"
              >
                <Play className="h-3 w-3" />
                {running ? 'Sending…' : 'Send Request'}
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <textarea
                aria-label="Request Payload"
                rows={12}
                value={requestJson}
                onChange={(e) => setRequestJson(e.target.value)}
                spellCheck={false}
                className="studio-scroll w-full rounded-md border border-border-subtle bg-[#0d0d0b] p-3 font-mono text-xs text-sand-primary focus:border-gold focus:outline-none"
              />
              <div className="space-y-1 min-w-0">
                {responseStatus && <div className="font-mono text-[11px] text-teal-text break-all">{responseStatus}</div>}
                <pre className="studio-scroll h-[260px] overflow-auto whitespace-pre-wrap break-words rounded-md border border-border-subtle bg-[#0d0d0b] p-3 font-mono text-xs text-sand-secondary">
                  {responseText || 'Click any Run button or "Send Request" to inspect the live response.'}
                </pre>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: Local Project Data Exchange */}
      {mainTab === 'exchange' && <ManualContextExchangePanel notify={notify} />}

      {/* TAB 4: Claude & Hosting Guide */}
      {mainTab === 'claude' && (
        <div className="space-y-5">
          <section className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-3">
            <h2 className="text-lg font-semibold text-sand-primary">Claude Remote Connector Compatibility</h2>
            <ul className="space-y-2 text-xs leading-relaxed text-sand-secondary list-disc pl-5">
              {DEPLOYMENT_REPORT_FACTS.claudeCompatibilitySummary.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <div className="rounded-md border border-border-subtle bg-[#12120f] p-3.5 text-xs space-y-1.5 text-sand-secondary">
              <div className="font-medium text-sand-primary">Connecting from Android (No PC Required After Deploy)</div>
              <ol className="list-decimal pl-5 space-y-1">
                <li>Deploy <span className="font-mono">mcp-server/src/worker.ts</span> to Cloudflare Workers over HTTPS.</li>
                <li>Open Claude (web or Android-synced account) → <strong>Customize → Connectors → Add custom connector</strong>.</li>
                <li>Paste your deployed HTTPS <span className="font-mono">/mcp</span> URL.</li>
                <li>Choose <strong>API key → Authorization: Bearer</strong> and paste your secret <span className="font-mono">MCP_AUTH_TOKEN</span>.</li>
                <li>Save, inspect discovered tools, and run a read-only test such as <span className="font-mono">get_period_profile</span>.</li>
              </ol>
            </div>
          </section>

          <section className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-3">
            <h2 className="text-lg font-semibold text-sand-primary">Cloudflare Workers Free-Tier Limits (Verified)</h2>
            <ul className="space-y-1.5 text-xs leading-relaxed text-sand-secondary list-disc pl-5">
              {DEPLOYMENT_REPORT_FACTS.freeTierLimits.map((limit) => (
                <li key={limit}>{limit}</li>
              ))}
            </ul>
            <p className="text-xs text-sand-muted">
              Alternative if needed: {DEPLOYMENT_REPORT_FACTS.alternativeProvider}. See <span className="font-mono">DEPLOYMENT-GUIDE.md</span>, <span className="font-mono">CLOUDFLARE-WORKERS.md</span>, <span className="font-mono">CLAUDE-CONNECTION.md</span>, <span className="font-mono">MCP-TROUBLESHOOTING.md</span>, and <span className="font-mono">SECURITY-DEPLOYMENT.md</span>.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
