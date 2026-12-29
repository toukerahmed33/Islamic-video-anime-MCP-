/**
 * Pure, unit-testable helpers for Phase 9:
 * MCP Deployment, Live Connection/Tool Testing, and Manual Context Exchange.
 *
 * Strictly preserves the storage boundary:
 * - Browser IndexedDB is NEVER automatically accessible to the remote MCP server.
 * - Context exchange requires explicit user export/import actions.
 * - Never fabricates deployed URLs or Connected statuses.
 */
import { z } from 'zod';
import type {
  CharacterBibleRecord,
  ContinuityRuleRecord,
  EnvironmentBibleRecord,
  HistoricalSourceRecord,
  ProductionProjectRecord,
} from '../types/models';

export const CONTEXT_EXCHANGE_FORMAT = 'hiws-context-exchange-v1';

export const STORAGE_BOUNDARY_DISCLOSURE =
  'Browser IndexedDB data is local-only and is NOT automatically uploaded or accessible to the remote MCP server. Export/import packages manually when sharing context with Claude or other AI clients.';

export interface McpTestPreset {
  id: string;
  label: string;
  group: 'Historical Knowledge' | 'Visual Planning' | 'Production & QA' | 'Resources & Prompts' | 'Negative / Edge';
  method: 'tools/call' | 'resources/list' | 'resources/read' | 'prompts/list' | 'prompts/get';
  expectError?: boolean;
  payload: Record<string, unknown>;
}

export const PHASE8_TOOL_TEST_PRESETS: McpTestPreset[] = [
  {
    id: 'get_period_profile',
    label: 'get_period_profile',
    group: 'Historical Knowledge',
    method: 'tools/call',
    payload: {
      jsonrpc: '2.0',
      id: 101,
      method: 'tools/call',
      params: { name: 'get_period_profile', arguments: { period_id: 'abbasid-caliphate' } },
    },
  },
  {
    id: 'get_city_profile',
    label: 'get_city_profile',
    group: 'Historical Knowledge',
    method: 'tools/call',
    payload: {
      jsonrpc: '2.0',
      id: 102,
      method: 'tools/call',
      params: { name: 'get_city_profile', arguments: { city_id: 'cordoba-10c' } },
    },
  },
  {
    id: 'verify_historical_claim',
    label: 'verify_historical_claim',
    group: 'Historical Knowledge',
    method: 'tools/call',
    payload: {
      jsonrpc: '2.0',
      id: 103,
      method: 'tools/call',
      params: {
        name: 'verify_historical_claim',
        arguments: { claim: 'Early Baghdad had concentric brick walls with four cardinal gates.' },
      },
    },
  },
  {
    id: 'search_knowledge_library',
    label: 'search_knowledge_library',
    group: 'Historical Knowledge',
    method: 'tools/call',
    payload: {
      jsonrpc: '2.0',
      id: 104,
      method: 'tools/call',
      params: { name: 'search_knowledge_library', arguments: { query: 'Cordoba', category: 'all', limit: 5 } },
    },
  },
  {
    id: 'get_historical_timeline',
    label: 'get_historical_timeline',
    group: 'Historical Knowledge',
    method: 'tools/call',
    payload: {
      jsonrpc: '2.0',
      id: 105,
      method: 'tools/call',
      params: { name: 'get_historical_timeline', arguments: { period: 'abbasid-caliphate' } },
    },
  },
  {
    id: 'create_character_profile',
    label: 'create_character_profile',
    group: 'Visual Planning',
    method: 'tools/call',
    payload: {
      jsonrpc: '2.0',
      id: 106,
      method: 'tools/call',
      params: {
        name: 'create_character_profile',
        arguments: {
          character_details: 'Anonymous 10th-century bookbinder in Cordoba',
          historical_context: 'Al-Andalus, 10th century CE',
          costume_details: 'Undyed linen tunic, muted wool cloak, leather sandals',
        },
      },
    },
  },
  {
    id: 'create_environment_profile',
    label: 'create_environment_profile',
    group: 'Visual Planning',
    method: 'tools/call',
    payload: {
      jsonrpc: '2.0',
      id: 107,
      method: 'tools/call',
      params: {
        name: 'create_environment_profile',
        arguments: {
          location: 'Baghdad canal-side courtyard',
          period: 'Abbasid Caliphate',
          geography: 'Flat alluvial Tigris plain',
          architecture: 'Kiln-fired brick arches with gypsum plaster',
        },
      },
    },
  },
  {
    id: 'generate_scene_breakdown',
    label: 'generate_scene_breakdown',
    group: 'Production & QA',
    method: 'tools/call',
    payload: {
      jsonrpc: '2.0',
      id: 108,
      method: 'tools/call',
      params: {
        name: 'generate_scene_breakdown',
        arguments: {
          script_or_narrative: 'NARRATOR: Morning dust settles along the brick lane.\n\nSCHOLAR: Pass the parchment folio.',
          target_duration_sec: 40,
          visual_style: '2.5D illustrated documentary',
        },
      },
    },
  },
  {
    id: 'generate_3d_scene_prompt',
    label: 'generate_3d_scene_prompt',
    group: 'Production & QA',
    method: 'tools/call',
    payload: {
      jsonrpc: '2.0',
      id: 109,
      method: 'tools/call',
      params: {
        name: 'generate_3d_scene_prompt',
        arguments: {
          scene_description: 'Quiet scriptorium courtyard with skylight bounce and wooden writing desks',
          visual_style: 'Historical photorealistic planning plate',
        },
      },
    },
  },
  {
    id: 'generate_camera_plan',
    label: 'generate_camera_plan',
    group: 'Production & QA',
    method: 'tools/call',
    payload: {
      jsonrpc: '2.0',
      id: 110,
      method: 'tools/call',
      params: {
        name: 'generate_camera_plan',
        arguments: {
          scene_description: 'Wide view across the stone canal bridge at dusk',
          shot_type: 'Establishing shot',
          visual_objective: 'Orient viewer to city scale and water access',
        },
      },
    },
  },
  {
    id: 'generate_audio_plan',
    label: 'generate_audio_plan',
    group: 'Production & QA',
    method: 'tools/call',
    payload: {
      jsonrpc: '2.0',
      id: 111,
      method: 'tools/call',
      params: {
        name: 'generate_audio_plan',
        arguments: {
          scene_description: 'Copyist turning paper folios near a shaded courtyard fountain',
          environment: 'Quiet stone courtyard',
        },
      },
    },
  },
  {
    id: 'run_historical_qa',
    label: 'run_historical_qa',
    group: 'Production & QA',
    method: 'tools/call',
    payload: {
      jsonrpc: '2.0',
      id: 112,
      method: 'tools/call',
      params: {
        name: 'run_historical_qa',
        arguments: {
          project_context: '7th-century Hijaz market',
          scene_descriptions: ['Wide shot showing Ottoman domes and electric wires in the Hijaz valley.'],
          historical_claims: ['Everyone wore emerald silk daily.'],
        },
      },
    },
  },
];

export const RESOURCE_PROMPT_EDGE_PRESETS: McpTestPreset[] = [
  {
    id: 'resources_list',
    label: 'resources/list',
    group: 'Resources & Prompts',
    method: 'resources/list',
    payload: { jsonrpc: '2.0', id: 201, method: 'resources/list', params: {} },
  },
  {
    id: 'resources_read_safeguards',
    label: 'resources/read (safeguards)',
    group: 'Resources & Prompts',
    method: 'resources/read',
    payload: {
      jsonrpc: '2.0',
      id: 202,
      method: 'resources/read',
      params: { uri: 'hiws://quality/islamic-visual-safeguards' },
    },
  },
  {
    id: 'prompts_list',
    label: 'prompts/list',
    group: 'Resources & Prompts',
    method: 'prompts/list',
    payload: { jsonrpc: '2.0', id: 203, method: 'prompts/list', params: {} },
  },
  {
    id: 'prompts_get_documentary',
    label: 'prompts/get (documentary)',
    group: 'Resources & Prompts',
    method: 'prompts/get',
    payload: {
      jsonrpc: '2.0',
      id: 204,
      method: 'prompts/get',
      params: {
        name: 'historical-documentary',
        arguments: { topic: 'House of Wisdom', period: 'Abbasid Caliphate', duration: '6 minutes' },
      },
    },
  },
  {
    id: 'edge_invalid_args',
    label: 'Invalid args (expect error)',
    group: 'Negative / Edge',
    method: 'tools/call',
    expectError: true,
    payload: {
      jsonrpc: '2.0',
      id: 301,
      method: 'tools/call',
      params: { name: 'verify_historical_claim', arguments: { claim: 'hi' } },
    },
  },
  {
    id: 'edge_unknown_tool',
    label: 'Unknown tool (expect error)',
    group: 'Negative / Edge',
    method: 'tools/call',
    expectError: true,
    payload: {
      jsonrpc: '2.0',
      id: 302,
      method: 'tools/call',
      params: { name: 'non_existent_hiws_tool', arguments: {} },
    },
  },
];

export function extractJsonRpcPayload(rawText: string, contentType: string): unknown {
  if (contentType.includes('text/event-stream')) {
    const dataLine = rawText
      .split(/\r?\n/)
      .find((line) => line.startsWith('data:') && line.slice(5).trim().startsWith('{'));
    if (dataLine) {
      return JSON.parse(dataLine.slice(5).trim());
    }
  }
  return JSON.parse(rawText);
}

/**
 * Derives the expected health-check URL matching either the integrated Express
 * server (`/mcp` -> `/api/mcp/health`) or a standalone Cloudflare Worker
 * (`https://host/mcp` -> `https://host/health`).
 */
export function deriveHealthUrl(endpointUrl: string): string {
  const trimmed = endpointUrl.trim();
  if (trimmed === '/mcp' || trimmed === '/mcp/') {
    return '/api/mcp/health';
  }
  try {
    const parsed = new URL(trimmed);
    const cleanedPath = parsed.pathname.replace(/\/mcp\/?$/, '');
    parsed.pathname = `${cleanedPath}/health`;
    parsed.search = '';
    return parsed.toString();
  } catch {
    return '/api/mcp/health';
  }
}

export function validateEndpointUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return 'Endpoint URL cannot be empty.';
  if (trimmed.startsWith('/')) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return 'Endpoint URL must start with /, http://, or https://.';
    }
    return null;
  } catch {
    return 'Enter a valid relative path (/mcp) or full HTTP(S) URL.';
  }
}

export interface ContextExchangeSelection {
  projectContext: boolean;
  characterBibles: boolean;
  environmentBibles: boolean;
  historicalReferences: boolean;
  continuityRules: boolean;
}

const characterBibleItemSchema = z.object({
  id: z.string().min(1).max(120),
  projectId: z.string().min(1).max(120),
  stableCharacterId: z.string().min(1).max(120),
  name: z.string().min(1).max(200),
  appearance: z.string().max(4000).default(''),
  costumeRules: z.string().max(4000).default(''),
  voice: z.string().max(2000).default(''),
  forbiddenChanges: z.string().max(4000).default(''),
  approvedVariations: z.string().max(4000).default(''),
});

const environmentBibleItemSchema = z.object({
  id: z.string().min(1).max(120),
  projectId: z.string().min(1).max(120),
  stableEnvironmentId: z.string().min(1).max(120),
  location: z.string().min(1).max(200),
  historicalPeriod: z.string().max(200).default(''),
  architecture: z.string().max(4000).default(''),
  lighting: z.string().max(2000).default(''),
  materials: z.string().max(2000).default(''),
  continuityRules: z.string().max(4000).default(''),
});

const historicalRefItemSchema = z.object({
  id: z.string().min(1).max(120),
  title: z.string().min(1).max(300),
  period: z.string().max(200).default(''),
  category: z.string().max(120).default('General'),
  evidenceType: z.string().max(120).default('Secondary Scholarship'),
  confidenceLevel: z.string().max(60).default('Medium'),
  description: z.string().max(4000).default(''),
});

const continuityRuleItemSchema = z.object({
  id: z.string().min(1).max(120),
  projectId: z.string().min(1).max(120),
  title: z.string().min(1).max(240),
  level: z.enum(['Mandatory', 'Preferred', 'Optional', 'Prohibited']),
  scope: z.string().max(120).default('Global'),
  description: z.string().max(4000).default(''),
  checkKeywords: z.array(z.string().max(120)).max(50).default([]),
  suggestedCorrection: z.string().max(2000).default(''),
  enabled: z.boolean().default(true),
});

export const contextExchangeBundleSchema = z.object({
  format: z.literal(CONTEXT_EXCHANGE_FORMAT),
  exportedAt: z.string().min(1),
  storageBoundary: z.string().min(1),
  projectContext: z
    .object({
      id: z.string().min(1).max(120),
      title: z.string().min(1).max(300),
      historicalPeriod: z.string().max(200),
      region: z.string().max(200),
      visualStyle: z.string().max(300),
      description: z.string().max(5000),
    })
    .optional(),
  characterBibles: z.array(characterBibleItemSchema).max(200).optional(),
  environmentBibles: z.array(environmentBibleItemSchema).max(200).optional(),
  historicalReferences: z.array(historicalRefItemSchema).max(300).optional(),
  continuityRules: z.array(continuityRuleItemSchema).max(200).optional(),
});

export type ContextExchangeBundle = z.infer<typeof contextExchangeBundleSchema>;

export function buildContextExchangeBundle(params: {
  project: ProductionProjectRecord;
  selection: ContextExchangeSelection;
  characterBibles: CharacterBibleRecord[];
  environmentBibles: EnvironmentBibleRecord[];
  historicalReferences: HistoricalSourceRecord[];
  continuityRules: ContinuityRuleRecord[];
}): ContextExchangeBundle {
  const { project, selection, characterBibles, environmentBibles, historicalReferences, continuityRules } = params;
  const bundle: ContextExchangeBundle = {
    format: CONTEXT_EXCHANGE_FORMAT,
    exportedAt: new Date().toISOString(),
    storageBoundary: STORAGE_BOUNDARY_DISCLOSURE,
  };

  if (selection.projectContext) {
    bundle.projectContext = {
      id: project.id,
      title: project.title,
      historicalPeriod: project.historicalPeriod,
      region: project.region,
      visualStyle: project.visualStyle,
      description: project.description,
    };
  }
  if (selection.characterBibles) {
    bundle.characterBibles = characterBibles.map((c) => ({
      id: c.id,
      projectId: c.projectId,
      stableCharacterId: c.stableCharacterId,
      name: c.name,
      appearance: c.appearance,
      costumeRules: c.costumeRules,
      voice: c.voice,
      forbiddenChanges: c.forbiddenChanges,
      approvedVariations: c.approvedVariations,
    }));
  }
  if (selection.environmentBibles) {
    bundle.environmentBibles = environmentBibles.map((e) => ({
      id: e.id,
      projectId: e.projectId,
      stableEnvironmentId: e.stableEnvironmentId,
      location: e.location,
      historicalPeriod: e.historicalPeriod,
      architecture: e.architecture,
      lighting: e.lighting,
      materials: e.materials,
      continuityRules: e.continuityRules,
    }));
  }
  if (selection.historicalReferences) {
    bundle.historicalReferences = historicalReferences.map((r) => ({
      id: r.id,
      title: r.title,
      period: r.period,
      category: r.category,
      evidenceType: r.evidenceType,
      confidenceLevel: r.confidenceLevel,
      description: r.description,
    }));
  }
  if (selection.continuityRules) {
    bundle.continuityRules = continuityRules.map((r) => ({
      id: r.id,
      projectId: r.projectId,
      title: r.title,
      level: r.level,
      scope: r.scope,
      description: r.description,
      checkKeywords: r.checkKeywords,
      suggestedCorrection: r.suggestedCorrection,
      enabled: r.enabled,
    }));
  }

  return bundle;
}

export function parseContextExchangeJson(rawText: string):
  | { ok: true; bundle: ContextExchangeBundle; counts: Record<string, number> }
  | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax. Paste or select a valid exported JSON context package.' };
  }

  const result = contextExchangeBundleSchema.safeParse(parsed);
  if (!result.success) {
    const first = result.error.issues[0];
    return {
      ok: false,
      error: `Schema validation failed (${first?.path.join('.') || 'root'}): ${first?.message ?? 'Invalid bundle format.'}`,
    };
  }

  const b = result.data;
  return {
    ok: true,
    bundle: b,
    counts: {
      projectContext: b.projectContext ? 1 : 0,
      characterBibles: b.characterBibles?.length ?? 0,
      environmentBibles: b.environmentBibles?.length ?? 0,
      historicalReferences: b.historicalReferences?.length ?? 0,
      continuityRules: b.continuityRules?.length ?? 0,
    },
  };
}

export const DEPLOYMENT_REPORT_FACTS = {
  hostingProvider: 'Cloudflare Workers (primary free-tier target; prepared, NOT deployed yet)',
  alternativeProvider: 'Self-hosted Node.js / Express container (Render/Fly/Railway free-tier subject to provider limits)',
  deploymentUrl: 'Not deployed publicly yet (requires explicit user approval & Wrangler auth)',
  deploymentStatus: 'Prepared — Pending User Deployment',
  freeTierLimits: [
    '100,000 requests / day (resets 00:00 UTC)',
    '10 ms active CPU time per request (network I/O wait does not count)',
    '128 MB memory limit per isolate · 50 subrequests per request',
    '3 MB compressed Worker script size limit (HIWS minified bundle ~171 KiB gzipped)',
  ],
  claudeCompatibilitySummary: [
    'Claude Custom Connectors support remote HTTPS MCP endpoints via Anthropic cloud (syncing across web, desktop, and Android).',
    'Free plan allows 1 custom connector; Pro and Max plans allow unlimited custom connectors; Team/Enterprise managed by org owners.',
    'Auth supports OAuth 2.1 (CIMD/DCR) or API Key / Authorization: Bearer header. HIWS currently implements static Bearer token only (NOT OAuth 2.1 DCR).',
  ],
} as const;
