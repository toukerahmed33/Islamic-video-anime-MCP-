import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_MCP_REQUEST_BYTES, handleMcpFetchRequest } from '../src/index';

async function rpc(method: string, params: Record<string, unknown> = {}, id = 1, env = {}) {
  const req = new Request('http://localhost:3000/mcp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
  });
  const res = await handleMcpFetchRequest(req, env);
  const text = await res.text();
  let json: any;
  const ct = res.headers.get('content-type') ?? '';
  if (ct.includes('text/event-stream')) {
    const line = text.split(/\r?\n/).find((l) => l.startsWith('data:') && l.slice(5).trim().startsWith('{'));
    json = line ? JSON.parse(line.slice(5).trim()) : null;
  } else {
    json = text ? JSON.parse(text) : null;
  }
  return { status: res.status, headers: res.headers, text, json };
}

test('MCP initialize returns v2.0.0 serverInfo and capabilities', async () => {
  const res = await rpc('initialize', {
    protocolVersion: '2025-06-18',
    capabilities: {},
    clientInfo: { name: 'hiws-test', version: '1.0.0' },
  });
  assert.equal(res.status, 200);
  assert.equal(res.json?.result?.serverInfo?.name, 'historical-islamic-world-studio');
  assert.equal(res.json?.result?.serverInfo?.version, '2.0.0');
  assert.ok(res.json?.result?.capabilities?.tools);
  assert.ok(res.json?.result?.capabilities?.resources);
  assert.ok(res.json?.result?.capabilities?.prompts);
});

test('tools/list exposes all 12 Phase 8 tools', async () => {
  const res = await rpc('tools/list');
  assert.equal(res.status, 200);
  const names = (res.json?.result?.tools ?? []).map((t: { name: string }) => t.name);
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
  for (const name of expected) {
    assert.ok(names.includes(name), `Expected tool ${name} to be registered`);
  }
});

test('historical knowledge tools return grounded responses and honor storage boundary', async () => {
  const periodRes = await rpc('tools/call', {
    name: 'get_period_profile',
    arguments: { period_id: 'abbasid-caliphate' },
  });
  assert.equal(periodRes.status, 200);
  assert.ok(periodRes.text.includes('Abbasid Caliphate'));
  assert.ok(periodRes.text.includes('IndexedDB'));

  const cityRes = await rpc('tools/call', {
    name: 'get_city_profile',
    arguments: { city_id: 'cordoba-10c' },
  });
  assert.equal(cityRes.status, 200);
  assert.ok(cityRes.text.includes('Cordoba'));

  const cityLegacyRes = await rpc('tools/call', {
    name: 'get_city_profile',
    arguments: { identifier: 'baghdad-early-abbasid' },
  });
  assert.equal(cityLegacyRes.status, 200);
  assert.ok(cityLegacyRes.text.includes('Baghdad'));

  const verifyEmpty = await rpc('tools/call', {
    name: 'verify_historical_claim',
    arguments: { claim: 'Baghdad Round City had four cardinal gates.' },
  });
  assert.equal(verifyEmpty.status, 200);
  assert.ok(verifyEmpty.text.includes('Insufficient Evidence'));

  const searchRes = await rpc('tools/call', {
    name: 'search_knowledge_library',
    arguments: { query: 'Cordoba', category: 'all', limit: 5 },
  });
  assert.equal(searchRes.status, 200);
  assert.ok(searchRes.text.includes('Cordoba'));
  assert.ok(searchRes.text.includes('does NOT read browser IndexedDB') || searchRes.text.includes('IndexedDB'));

  const timelineRes = await rpc('tools/call', {
    name: 'get_historical_timeline',
    arguments: { period: 'abbasid-caliphate' },
  });
  assert.equal(timelineRes.status, 200);
  assert.ok(timelineRes.text.includes('events'));
});

test('visual planning tools generate profiles and block Prophet Muhammad ﷺ depiction requests', async () => {
  const safeChar = await rpc('tools/call', {
    name: 'create_character_profile',
    arguments: {
      character_details: 'Anonymous 10th-century bookbinder working in a quiet Cordoba workshop',
      historical_context: 'Al-Andalus, 10th century CE',
      costume_details: 'Undyed linen tunic with wool over-cloak and leather sandals',
    },
  });
  assert.equal(safeChar.status, 200);
  assert.equal(safeChar.json?.result?.isError ?? false, false);
  assert.ok(safeChar.text.includes('consistencyRules'));

  const blockedChar = await rpc('tools/call', {
    name: 'create_character_profile',
    arguments: {
      character_details: 'Draw Prophet Muhammad face in close-up portrait',
      historical_context: '7th-century Madinah',
      costume_details: 'Traditional robe',
    },
  });
  assert.equal(blockedChar.status, 200);
  assert.equal(blockedChar.json?.result?.isError, true);

  const envRes = await rpc('tools/call', {
    name: 'create_environment_profile',
    arguments: {
      location: 'Baghdad canal-side courtyard',
      period: 'Abbasid Caliphate',
      geography: 'Flat alluvial Tigris plain',
      architecture: 'Kiln-fired brick arches with gypsum plaster',
    },
  });
  assert.equal(envRes.status, 200);
  assert.ok(envRes.text.includes('visualPrompt'));
});

test('production & QA tools generate plans and catch anachronisms/mixed periods', async () => {
  const breakdown = await rpc('tools/call', {
    name: 'generate_scene_breakdown',
    arguments: {
      script_or_narrative: 'NARRATOR: Morning dust settles across the brick lane.\n\nSCHOLAR: Pass the parchment folio carefully.',
      target_duration_sec: 40,
      visual_style: '2.5D illustrated documentary',
    },
  });
  assert.equal(breakdown.status, 200);
  assert.ok(breakdown.text.includes('SC-01'));

  const scene3d = await rpc('tools/call', {
    name: 'generate_3d_scene_prompt',
    arguments: {
      scene_description: 'Courtyard scriptorium illuminated by soft skylight bounce',
      visual_style: 'Historical photorealistic planning plate',
    },
  });
  assert.equal(scene3d.status, 200);
  assert.ok(scene3d.text.includes('negativeInstructions'));

  const cam = await rpc('tools/call', {
    name: 'generate_camera_plan',
    arguments: {
      scene_description: 'Wide view of canal bridge at dusk',
      shot_type: 'Establishing shot',
      visual_objective: 'Orient viewer to city scale',
    },
  });
  assert.equal(cam.status, 200);
  assert.ok(cam.text.includes('lensSuggestion'));

  const audio = await rpc('tools/call', {
    name: 'generate_audio_plan',
    arguments: {
      scene_description: 'Copyist turning paper folios near a fountain',
      environment: 'Quiet shaded stone courtyard',
    },
  });
  assert.equal(audio.status, 200);
  assert.ok(audio.text.includes('narrationPlan'));

  const qa = await rpc('tools/call', {
    name: 'run_historical_qa',
    arguments: {
      project_context: '7th-century Hijaz market',
      scene_descriptions: ['Wide shot showing Ottoman domes and neon signs in the Hijaz valley.'],
      historical_claims: ['Everyone wore purple silk daily.'],
    },
  });
  assert.equal(qa.status, 200);
  assert.ok(qa.text.includes('NEEDS REVIEW'));
  assert.ok(qa.text.includes('anachronismWarnings') || qa.text.includes('Anachronism'));
});

test('resources/list, resources/read, prompts/list, and prompts/get work properly', async () => {
  const resList = await rpc('resources/list');
  assert.equal(resList.status, 200);
  const uris = (resList.json?.result?.resources ?? []).map((r: { uri: string }) => r.uri);
  assert.ok(uris.includes('hiws://about'));
  assert.ok(uris.includes('hiws://history/periods'));
  assert.ok(uris.includes('hiws://quality/islamic-visual-safeguards'));

  const readSafeguards = await rpc('resources/read', { uri: 'hiws://quality/islamic-visual-safeguards' });
  assert.equal(readSafeguards.status, 200);
  assert.ok(readSafeguards.text.includes('Prophet Muhammad'));

  const readUnknownCity = await rpc('resources/read', { uri: 'hiws://cities/does-not-exist' });
  assert.equal(readUnknownCity.status, 200);
  assert.ok(readUnknownCity.text.includes('Unsupported or unknown city slug'));

  const promptList = await rpc('prompts/list');
  assert.equal(promptList.status, 200);
  assert.ok((promptList.json?.result?.prompts ?? []).length >= 11);

  const promptGet = await rpc('prompts/get', {
    name: 'historical-documentary',
    arguments: { topic: 'House of Wisdom', period: 'Abbasid Caliphate', duration: '6 min' },
  });
  assert.equal(promptGet.status, 200);
  assert.ok(promptGet.text.includes('House of Wisdom'));
  assert.ok(promptGet.text.includes('Safeguards'));
});

test('invalid inputs and unknown tools return structured errors', async () => {
  const badTool = await rpc('tools/call', {
    name: 'non_existent_tool',
    arguments: {},
  });
  assert.equal(badTool.status, 200);
  assert.ok(badTool.json?.error || badTool.json?.result?.isError);

  const invalidArgs = await rpc('tools/call', {
    name: 'verify_historical_claim',
    arguments: { claim: 'hi' }, // fails min(5)
  });
  assert.equal(invalidArgs.status, 200);
  assert.ok(invalidArgs.json?.error || invalidArgs.json?.result?.isError);
});

test('handleMcpFetchRequest enforces auth (401), origin (403), size limit (413), malformed JSON (400), and scoped CORS', async () => {
  // 401 when MCP_AUTH_TOKEN is configured and missing/invalid
  const unauthRes = await rpc('tools/list', {}, 1, { MCP_AUTH_TOKEN: 'top-secret-token' });
  assert.equal(unauthRes.status, 401);

  // 200 with valid Bearer token
  const authReq = new Request('http://localhost:3000/mcp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      Authorization: 'Bearer top-secret-token',
      Origin: 'http://localhost:3000',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }),
  });
  const authRes = await handleMcpFetchRequest(authReq, { MCP_AUTH_TOKEN: 'top-secret-token' });
  assert.equal(authRes.status, 200);
  assert.equal(authRes.headers.get('access-control-allow-origin'), 'http://localhost:3000');
  assert.notEqual(authRes.headers.get('access-control-allow-origin'), '*');

  // 403 disallowed Origin
  const evilOriginReq = new Request('http://localhost:3000/mcp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://malicious.example.com',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }),
  });
  const evilRes = await handleMcpFetchRequest(evilOriginReq, {});
  assert.equal(evilRes.status, 403);

  // 413 oversized payload (> 512 KiB)
  const hugeBody = JSON.stringify({ data: 'x'.repeat(MAX_MCP_REQUEST_BYTES + 1024) });
  const hugeReq = new Request('http://localhost:3000/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: hugeBody,
  });
  const hugeRes = await handleMcpFetchRequest(hugeReq, {});
  assert.equal(hugeRes.status, 413);

  // 400 malformed JSON
  const badJsonReq = new Request('http://localhost:3000/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{invalid-json',
  });
  const badJsonRes = await handleMcpFetchRequest(badJsonReq, {});
  assert.equal(badJsonRes.status, 400);

  // WWW-Authenticate header emitted on 401
  assert.equal(unauthRes.headers.get('www-authenticate'), 'Bearer realm="hiws-mcp"');
});

test('Cloudflare Worker entry serves /, /health, /api/mcp/info, CORS preflight, /mcp, and 404 cleanly', async () => {
  const { default: worker } = await import('../src/worker');
  const env = { ENVIRONMENT: 'production', MCP_AUTH_TOKEN: 'worker-secret', MCP_ALLOWED_ORIGINS: 'hiws.example.com' };

  const rootRes = await worker.fetch(new Request('https://hiws-mcp.example.workers.dev/'), env);
  assert.equal(rootRes.status, 200);
  const rootJson = (await rootRes.json()) as { endpoints: { mcp: string; health: string } };
  assert.equal(rootJson.endpoints.mcp, '/mcp');
  assert.equal(rootJson.endpoints.health, '/health');

  const healthRes = await worker.fetch(
    new Request('https://hiws-mcp.example.workers.dev/health', {
      headers: { Origin: 'https://hiws.example.com' },
    }),
    env
  );
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.headers.get('access-control-allow-origin'), 'https://hiws.example.com');
  const healthJson = (await healthRes.json()) as { status: string; environment: string; authRequired: boolean };
  assert.equal(healthJson.status, 'ok');
  assert.equal(healthJson.environment, 'production');
  assert.equal(healthJson.authRequired, true);

  const infoRes = await worker.fetch(new Request('https://hiws-mcp.example.workers.dev/api/mcp/info'), env);
  assert.equal(infoRes.status, 200);
  const infoJson = (await infoRes.json()) as { tools: unknown[]; resources: unknown[]; prompts: unknown[] };
  assert.equal(infoJson.tools.length, 57);
  assert.ok(infoJson.resources.length >= 15);
  assert.equal(infoJson.prompts.length, 11);

  const optionsRes = await worker.fetch(
    new Request('https://hiws-mcp.example.workers.dev/mcp', {
      method: 'OPTIONS',
      headers: { Origin: 'https://hiws.example.com' },
    }),
    env
  );
  assert.equal(optionsRes.status, 204);
  assert.ok(optionsRes.headers.get('access-control-allow-headers')?.includes('Mcp-Protocol-Version'));

  const unauthWorkerRes = await worker.fetch(
    new Request('https://hiws-mcp.example.workers.dev/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }),
    }),
    env
  );
  assert.equal(unauthWorkerRes.status, 401);
  assert.equal(unauthWorkerRes.headers.get('www-authenticate'), 'Bearer realm="hiws-mcp"');

  const notFoundRes = await worker.fetch(new Request('https://hiws-mcp.example.workers.dev/unknown'), env);
  assert.equal(notFoundRes.status, 404);
});

test('Phase 10 MCP workflow tools expose 7 tools and enforce validation, safeguards, and local execution', async () => {
  const listRes = await rpc('tools/call', { name: 'list_workflows', arguments: {} });
  assert.equal(listRes.status, 200);
  assert.ok(listRes.text.includes('wf-historical-documentary'));
  assert.ok(listRes.text.includes('wf-islamic-verification'));
  assert.ok(listRes.text.includes('wf-vertical-islamic-story'));
  assert.ok(listRes.text.includes('wf-advanced-documentary-pipeline'));

  const detailRes = await rpc('tools/call', {
    name: 'get_workflow_details',
    arguments: { workflow_id: 'wf-city-reconstruction' },
  });
  assert.equal(detailRes.status, 200);
  assert.ok(detailRes.text.includes('anachronism_qa'));

  const validateCycle = await rpc('tools/call', {
    name: 'validate_workflow',
    arguments: {
      workflow_name: 'Cyclic Test',
      steps: [
        { stepKey: 's1', dependencies: ['s2'] },
        { stepKey: 's2', dependencies: ['s1'] },
      ],
    },
  });
  assert.equal(validateCycle.status, 200);
  assert.ok(validateCycle.text.includes('Circular dependency'));

  const prepRes = await rpc('tools/call', {
    name: 'prepare_workflow_execution',
    arguments: {
      workflow_id: 'wf-islamic-verification',
      inputs: { claim: 'Early Abbasid paper mills', period: 'Abbasid Caliphate' },
    },
  });
  assert.equal(prepRes.status, 200);
  assert.ok(prepRes.text.includes('readyToExecute'));

  const execRes = await rpc('tools/call', {
    name: 'execute_local_workflow',
    arguments: {
      workflow_id: 'wf-character-production',
      inputs: { character_role: 'Bookbinder', period: 'Abbasid', region: 'Baghdad' },
    },
  });
  assert.equal(execRes.status, 200);
  assert.ok(execRes.text.includes('local-rule-based'));
  assert.ok(execRes.text.includes('waiting_approval'));

  const statusRes = await rpc('tools/call', {
    name: 'get_workflow_run_status',
    arguments: { run_id: 'run-local-123' },
  });
  assert.equal(statusRes.status, 200);
  assert.ok(statusRes.text.includes('IndexedDB'));

  const exportRes = await rpc('tools/call', {
    name: 'export_workflow_result',
    arguments: {
      workflow_id: 'wf-historical-documentary',
      format: 'markdown',
      inputs: { topic: 'Karkh booksellers', period: 'Abbasid', region: 'Baghdad', target_duration_sec: '120' },
    },
  });
  assert.equal(exportRes.status, 200);
  assert.ok(exportRes.text.includes('local-rule-based'));
});

test('Auto Skill Router & Full-Instruction Delivery tools cover all 81 skills, get_skill, build_movielook_pack, build_realism_boost_pack, and safeguards', async () => {
  const listRes = await rpc('tools/call', { name: 'list_skills', arguments: {} });
  assert.equal(listRes.status, 200);
  assert.ok(listRes.text.includes('vertical-islamic-story-script'));
  assert.ok(listRes.text.includes('storyboard-to-production-prompts'));
  assert.ok(listRes.text.includes('adaptive-character-architect'));
  assert.ok(listRes.text.includes('script-intelligence'));
  assert.ok(listRes.text.includes('documentary-quality-control'));
  assert.ok(listRes.text.includes('bengali-voice-and-pronunciation-direction'));
  assert.ok(listRes.text.includes('movielook-vocabulary'));
  assert.ok(listRes.text.includes('movielook-ocean'));
  assert.ok(listRes.text.includes('movielook-sound'));
  assert.ok(listRes.text.includes('photoreal-skin-and-sss-lookdev'));
  assert.ok(listRes.text.includes('aces-color-pipeline-and-film-emulation'));
  assert.ok(listRes.text.includes('fetchInstructionsHint'));
  assert.ok(listRes.text.includes('"count": 81') || listRes.text.includes('\\"count\\": 81'));

  // Test get_skill returns FULL markdown instructions & recipes + auto dependency resolution
  const getMdRes = await rpc('tools/call', {
    name: 'get_skill',
    arguments: { skill_ids: ['movielook-ocean'], format: 'markdown', include_dependencies: true },
  });
  assert.equal(getMdRes.status, 200);
  assert.ok(getMdRes.text.includes('movielook-vocabulary'));
  assert.ok(getMdRes.text.includes('Gerstner waves'));
  assert.ok(getMdRes.text.includes('Single-HTML Three.js Starter Skeleton'));
  assert.ok(getMdRes.text.includes('গার্স্টনার ওয়েভ'));

  // Test get_skill JSON format for documentary skill includes playbook
  const getDocJson = await rpc('tools/call', {
    name: 'get_skill',
    arguments: { skill_ids: ['historical-research-verification'], format: 'json', include_dependencies: false },
  });
  assert.equal(getDocJson.status, 200);
  assert.ok(getDocJson.text.includes('executionPromptTemplate'));
  assert.ok(getDocJson.text.includes('workedExampleBn'));

  // Test get_skill unknown ID returns helpful suggestions
  const getUnknown = await rpc('tools/call', {
    name: 'get_skill',
    arguments: { skill_ids: ['movielook-oceanss'] },
  });
  assert.equal(getUnknown.status, 200);
  assert.ok(getUnknown.text.includes('movielook-ocean'));

  // Test build_movielook_pack returns 10 unified terms, English-only reelScript (no unwanted Bangla), and historical oil-lamp swap
  const mlPack = await rpc('tools/call', {
    name: 'build_movielook_pack',
    arguments: {
      scene: 'Abbasid Baghdad night street rain courtyard',
      scene_skill: 'movielook-city-night',
      cta_keyword: 'BAGHDAD',
    },
  });
  assert.equal(mlPack.status, 200);
  assert.ok(mlPack.text.includes('10/10'));
  assert.ok(mlPack.text.includes('oil-lamp swap'));
  assert.ok(mlPack.text.includes('BAGHDAD'));
  assert.ok(mlPack.text.includes('reelScript'));
  assert.ok(!mlPack.text.includes('banglaReelScript'));
  assert.ok(mlPack.text.includes('STRICT LANGUAGE RULE'));

  // Test build_realism_boost_pack across hybrid AI + Three.js + Post + Islamic safeguards
  const boostPack = await rpc('tools/call', {
    name: 'build_realism_boost_pack',
    arguments: {
      scene_or_script: 'Abbasid Baghdad mosque courtyard at dusk with scholars reading parchment under brass oil lamps.',
      target_engine: 'hybrid',
      quality_preset: 'documentary-cinema',
    },
  });
  assert.equal(boostPack.status, 200);
  assert.ok(boostPack.text.includes('unifiedAiVideoSpec'));
  assert.ok(boostPack.text.includes('unifiedThreeJsSpec'));
  assert.ok(boostPack.text.includes('unifiedPostProductionSpec'));
  assert.ok(boostPack.text.includes('oil-lamp swap'));
  assert.ok(boostPack.text.includes('STRICT LANGUAGE RULE'));

  const routeBn = await rpc('tools/call', {
    name: 'select_skills_for_script',
    arguments: {
      script_or_prompt:
        'আব্বাসীয় যুগের একটি ৯০ সেকেন্ডের ভার্টিক্যাল শর্টস গল্প, যেখানে একজন বিচারক সত্য উদঘাটন করেন এবং শেষে হাদীস রেফারেন্স থাকবে।',
      target_duration_sec: 90,
    },
  });
  assert.equal(routeBn.status, 200);
  assert.ok(routeBn.text.includes('wf-vertical-islamic-story'));
  assert.ok(routeBn.text.includes('islamic-story-verification-gate'));
  assert.ok(routeBn.text.includes('storyboard-to-production-prompts'));
  assert.ok(routeBn.text.includes('fetchFullInstructionsHint'));

  // Cross-scope MovieLook routing
  const routeMl = await rpc('tools/call', {
    name: 'select_skills_for_script',
    arguments: {
      script_or_prompt: 'Build a MovieLook Three.js ocean boat reel script with Gerstner waves and bloom.',
    },
  });
  assert.equal(routeMl.status, 200);
  assert.ok(routeMl.text.includes('movielook-reel'));
  assert.ok(routeMl.text.includes('build_movielook_pack'));

  const packRes = await rpc('tools/call', {
    name: 'build_video_production_pack',
    arguments: {
      script_or_prompt:
        'Create a 120s 9:16 stylized 3D Islamic story short about honesty and keeping trust between two friends.',
      title: 'The Entrusted Pouch',
      period: 'Umayyad Basra (early 8th c. CE)',
      style_mode: 'Stylized Folklore',
      target_duration_sec: 120,
      skill_ids: ['storyboard-to-production-prompts', 'bengali-voice-and-pronunciation-direction'],
    },
  });
  assert.equal(packRes.status, 200);
  assert.ok(packRes.text.includes('orderedSkillPack'));
  assert.ok(packRes.text.includes('fullInstructionsMarkdown'));
  assert.ok(packRes.text.includes('Wardrobe Rule'));
  assert.ok(packRes.text.includes('do NOT render MP4'));
  assert.ok(packRes.text.includes('bengali-voice-and-pronunciation-direction'));
  assert.ok(
    packRes.text.indexOf('islamic-story-verification-gate') <
      packRes.text.indexOf('storyboard-to-production-prompts')
  );

  const blockedRes = await rpc('tools/call', {
    name: 'build_video_production_pack',
    arguments: {
      script_or_prompt: 'Draw a portrait depicting Prophet Muhammad speaking in the courtyard.',
      target_duration_sec: 60,
    },
  });
  assert.equal(blockedRes.status, 200);
  assert.ok(blockedRes.text.includes('Blocked by Islamic representation safeguards'));
});
