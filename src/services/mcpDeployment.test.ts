import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONTEXT_EXCHANGE_FORMAT,
  PHASE8_TOOL_TEST_PRESETS,
  RESOURCE_PROMPT_EDGE_PRESETS,
  buildContextExchangeBundle,
  deriveHealthUrl,
  extractJsonRpcPayload,
  parseContextExchangeJson,
  validateEndpointUrl,
} from './mcpDeployment';

test('PHASE8_TOOL_TEST_PRESETS covers all 12 required Phase 8 tools', () => {
  const names = PHASE8_TOOL_TEST_PRESETS.map((p) => p.id);
  const expected = [
    'get_period_profile',
    'get_city_profile',
    'verify_historical_claim',
    'search_knowledge_library',
    'get_historical_timeline',
    'create_character_profile',
    'create_environment_profile',
    'generate_scene_breakdown',
    'generate_3d_scene_prompt',
    'generate_camera_plan',
    'generate_audio_plan',
    'run_historical_qa',
  ];
  assert.equal(names.length, 12);
  for (const name of expected) {
    assert.ok(names.includes(name), `Missing preset for ${name}`);
  }
  assert.ok(RESOURCE_PROMPT_EDGE_PRESETS.some((p) => p.expectError));
});

test('deriveHealthUrl maps Express /mcp and Cloudflare Worker URLs accurately', () => {
  assert.equal(deriveHealthUrl('/mcp'), '/api/mcp/health');
  assert.equal(deriveHealthUrl('https://hiws-mcp.example.workers.dev/mcp'), 'https://hiws-mcp.example.workers.dev/health');
  assert.equal(deriveHealthUrl('https://hiws.example.com/api/mcp/'), 'https://hiws.example.com/api/health');
});

test('validateEndpointUrl accepts relative /mcp and http(s) URLs while rejecting unsafe schemes', () => {
  assert.equal(validateEndpointUrl('/mcp'), null);
  assert.equal(validateEndpointUrl('https://hiws-mcp.example.workers.dev/mcp'), null);
  assert.ok(validateEndpointUrl(''));
  assert.ok(validateEndpointUrl('javascript:alert(1)'));
  assert.ok(validateEndpointUrl('not-a-url'));
});

test('extractJsonRpcPayload parses both JSON and SSE text/event-stream responses', () => {
  const json = extractJsonRpcPayload('{"jsonrpc":"2.0","id":1,"result":{"ok":true}}', 'application/json');
  assert.deepEqual(json, { jsonrpc: '2.0', id: 1, result: { ok: true } });

  const sse = extractJsonRpcPayload(
    'event: message\ndata: {"jsonrpc":"2.0","id":2,"result":{"tools":[]}}\n\n',
    'text/event-stream'
  );
  assert.deepEqual(sse, { jsonrpc: '2.0', id: 2, result: { tools: [] } });
});

test('buildContextExchangeBundle and parseContextExchangeJson round-trip safely and reject invalid JSON', () => {
  const bundle = buildContextExchangeBundle({
    project: {
      id: 'proj-1',
      title: 'Test Documentary',
      description: 'Description',
      category: 'Historical documentary',
      historicalPeriod: 'Abbasid Caliphate',
      region: 'Iraq',
      language: 'English',
      targetAudience: 'General',
      visualStyle: '2.5D',
      aspectRatio: '16:9',
      targetDurationSec: 120,
      frameRate: '24 fps',
      resolutionTarget: '1080p',
      status: 'Concept',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
    selection: {
      projectContext: true,
      characterBibles: true,
      environmentBibles: true,
      historicalReferences: true,
      continuityRules: true,
    },
    characterBibles: [
      {
        id: 'cb-1',
        projectId: 'proj-1',
        stableCharacterId: 'CHAR-1',
        name: 'Copyist',
        appearance: 'Mature scribe',
        ageRange: '40s',
        costumeRules: 'Linen tunic',
        colorPalette: 'Sand, muted indigo',
        personality: 'Quiet, careful',
        voice: 'Calm',
        expressions: 'Focused',
        movement: 'Measured',
        props: 'Reed pen',
        visualReferences: '',
        forbiddenChanges: 'No eyeglasses',
        approvedVariations: '',
        sceneIds: [],
        version: 1,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    environmentBibles: [],
    historicalReferences: [],
    continuityRules: [
      {
        id: 'cr-1',
        projectId: 'proj-1',
        title: 'No plastics',
        level: 'Prohibited',
        scope: 'project',
        description: 'Exclude modern plastics',
        checkKeywords: ['plastic'],
        suggestedCorrection: 'Use ceramic',
        enabled: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ],
  });

  assert.equal(bundle.format, CONTEXT_EXCHANGE_FORMAT);
  const parsed = parseContextExchangeJson(JSON.stringify(bundle));
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.counts.projectContext, 1);
    assert.equal(parsed.counts.characterBibles, 1);
    assert.equal(parsed.counts.continuityRules, 1);
  }

  assert.equal(parseContextExchangeJson('{bad json').ok, false);
  assert.equal(parseContextExchangeJson('{"format":"wrong"}').ok, false);
});
