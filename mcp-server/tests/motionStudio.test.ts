import test from 'node:test';
import assert from 'node:assert/strict';
import { createMcpHandler } from '@modelcontextprotocol/server';
import {
  ALL_STANDALONE_TOOL_CATALOG,
  createHiwsMcpServer,
} from '../src/server';
import {
  analyzeProductionScript,
  createDocumentaryStoryboard,
  generateProductionBlueprint,
  generateProductionTimeline,
  generateShotSequence,
} from '../src/utils/productionIntelligence';
import {
  createPodcastEpisodePlan,
  generatePodcastVisualLayout,
} from '../src/utils/podcastProduction';
import {
  buildParallaxLayerPlan,
  generateBlenderSceneSpec,
} from '../src/utils/animationSpecs';
import {
  cancelRenderJobById,
  clearRenderOrchestrationStoreForTests,
  createOrReuseRenderJob,
  signRenderWebhookPayload,
  transitionRenderJob,
  verifyRenderWebhookSignature,
} from '../src/utils/renderOrchestration';
import { assemblePostProductionPackage } from '../src/utils/postProduction';
import { runProductionQcGate } from '../src/utils/qualityControl';
import {
  AGE_STAGES,
  AGE_STAGE_MATRIX,
  DEFAULT_POLISH_PASSES_BY_TIER,
  buildAdaptiveCharacterSpec,
  extractCharacterCandidatesFromScript,
  formatCharacterSkillMarkdown,
  formatCharacterSpecMarkdown,
} from '../src/utils/characterBuilder';
import { selectSkillsAcrossAll50 } from '../src/utils/skillRegistry';

const SAMPLE_MULTI_SCENE_SCRIPT = `At dawn in 10th-century Cordoba, scholars walk across a sunlit limestone courtyard while water runs through a marble basin. A scribe unlocks the cedar door, gathers parchment sheets, and lights an oil lamp inside the study hall.

Brief silence falls.

Later that afternoon, the merchant caravan arrives at the bustling market near the river bridge, bringing silk, indigo dyes, bound manuscripts, brass astrolabes, and spice crates while crowds debate astronomy, medicine, and trade contracts until evening lanterns glow along the arched stone arcade and elders gather outside the library.`;

test('analyzeProductionScript extracts all Phase 02 fields, supports modes/formats, and enforces language policy', () => {
  const analysis = analyzeProductionScript({
    script: SAMPLE_MULTI_SCENE_SCRIPT,
    productionMode: 'podcast',
    outputFormat: '9:16',
    musicPolicy: 'no_music',
  });

  assert.equal(analysis.blocked, false);
  assert.equal(analysis.production_mode, 'podcast');
  assert.equal(analysis.output_format, '9:16');
  assert.ok(analysis.main_topic.length > 5);
  assert.ok(analysis.target_audience.length > 3);
  assert.ok(analysis.narrative_purpose.length > 3);
  assert.ok(analysis.story_structure.act_count >= 1);
  assert.ok(analysis.visual_opportunities.length >= 1);
  assert.equal(analysis.audio_requirements.music_policy, 'no_music');
  assert.equal(analysis.audio_requirements.tracks_needed.includes('music'), false);
  assert.equal(analysis.language_policy.primaryLanguage, 'en');
  assert.equal(analysis.language_policy.mode, 'single');

  const bnAnalysis = analyzeProductionScript({
    script: 'দশম শতাব্দীর কর্ডোবার গ্রন্থাগারে পণ্ডিতরা নীরবে পাণ্ডুলিপি অধ্যয়ন করছেন এবং একজন ইতিহাসবিদ প্রাচীন জ্যোতির্বিজ্ঞানের গল্প বলছেন।',
    productionMode: '2.5d',
    outputFormat: '1:1',
  });
  assert.equal(bnAnalysis.language_policy.primaryLanguage, 'bn');
  assert.equal(bnAnalysis.output_format, '1:1');
});

test('generateShotSequence creates variable shot counts per scene with all 19 canonical Shot fields', () => {
  const seq = generateShotSequence({
    script: SAMPLE_MULTI_SCENE_SCRIPT,
    productionMode: '3d',
    outputFormat: '16:9',
    period: '10th-century Al-Andalus',
  });

  assert.equal(seq.blocked, false);
  assert.equal(seq.scene_count, 3);
  // Adaptive: short pause scene MUST have fewer shots than dense caravan scene
  const uniqueCounts = new Set(seq.shots_per_scene);
  assert.ok(uniqueCounts.size >= 2, `Expected variable shot counts per scene, got ${JSON.stringify(seq.shots_per_scene)}`);

  const requiredFields = [
    'shot_id',
    'scene_id',
    'duration',
    'narrative_purpose',
    'visual_description',
    'subject',
    'character_ids',
    'environment_id',
    'camera_angle',
    'camera_movement',
    'composition',
    'lens_guidance',
    'lighting',
    'motion_instructions',
    'audio_cues',
    'transition',
    'generation_prompt',
    'negative_prompt',
    'continuity_requirements',
  ] as const;

  for (const shot of seq.shots) {
    for (const field of requiredFields) {
      assert.ok(field in shot && shot[field] !== undefined, `Missing field ${field} on ${shot.shot_id}`);
    }
    assert.equal(shot.execution_state, 'prompt_only');
    assert.ok(shot.duration >= 1);
  }
});

test('createDocumentaryStoryboard and generateProductionBlueprint preserve honest non-rendered states', () => {
  const sb = createDocumentaryStoryboard({
    title: 'Cordoba Test Storyboard',
    script: SAMPLE_MULTI_SCENE_SCRIPT,
    productionMode: 'hybrid',
    outputFormat: '9:16',
  });
  assert.equal(sb.blocked, false);
  assert.deepEqual(sb.resolution, { width: 1080, height: 1920 });
  assert.equal(sb.approval_summary.draft, sb.total_panels);
  assert.equal(sb.approval_summary.approved, 0);

  const bp = generateProductionBlueprint({
    title: 'Cordoba Blueprint',
    script: SAMPLE_MULTI_SCENE_SCRIPT,
    productionMode: '2.5d',
    outputFormat: '1:1',
  });
  assert.equal(bp.blocked, false);
  assert.equal(bp.project.render_readiness, 'planning');
  assert.deepEqual(bp.project.resolution, { width: 1080, height: 1080 });
  assert.ok(bp.audio_assets.every((a) => a.execution_state === 'spec_only'));
  assert.ok(bp.scenes.every((s) => Array.isArray(s.parallax_layers) && s.parallax_layers.length >= 2));

  const timeline = generateProductionTimeline({
    shots: bp.shots,
    productionMode: '2.5d',
    outputFormat: '1:1',
    fps: 24,
  });
  assert.equal(timeline.total_duration_sec, bp.shots.reduce((sum, s) => sum + s.duration, 0));
  const videoEntries = timeline.entries.filter((e) => e.track === 'video');
  assert.equal(videoEntries.length, bp.shots.length);
  for (let i = 1; i < videoEntries.length; i++) {
    assert.equal(videoEntries[i].start_sec, videoEntries[i - 1].end_sec);
  }
});

test('Phase 02 engine blocks visual depiction requests of Prophet Muhammad ﷺ', () => {
  const blockedAnalysis = analyzeProductionScript({
    script: 'Draw and render a close-up 3D portrait face of Prophet Muhammad ﷺ standing in a courtyard.',
    productionMode: '3d',
  });
  assert.equal(blockedAnalysis.blocked, true);
  assert.equal(blockedAnalysis.safeguards.prophetDepictionBlocked, true);

  const blockedShots = generateShotSequence({
    script: 'Generate a 3D face image of Prophet Muhammad ﷺ inside the mosque.',
  });
  assert.equal(blockedShots.blocked, true);
  assert.equal(blockedShots.shots.length, 0);
});

test('MCP server registers all Phase 02–07 + Adaptive Character Architect tools (57 standalone total) and responds over Fetch', async () => {
  assert.equal(ALL_STANDALONE_TOOL_CATALOG.length, 57);

  const handler = createMcpHandler(() => createHiwsMcpServer(), { legacy: 'stateless' });

  const listRes = await handler.fetch(
    new Request('http://localhost:3000/mcp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }),
    })
  );
  assert.equal(listRes.status, 200);
  const listText = await listRes.text();
  for (const name of [
    'analyze_production_script',
    'generate_shot_sequence',
    'create_documentary_storyboard',
    'generate_production_blueprint',
    'generate_production_timeline',
    'create_podcast_episode_plan',
    'generate_podcast_visual_layout',
    'build_parallax_layer_plan',
    'generate_blender_scene_spec',
    'create_render_job',
    'get_render_job_status',
    'cancel_render_job',
    'list_render_adapters',
    'assemble_post_production_package',
    'run_production_qc_gate',
    'build_adaptive_character_spec',
  ]) {
    assert.ok(listText.includes(name), `Expected MCP tools/list to include ${name}`);
  }

  const callRes = await handler.fetch(
    new Request('http://localhost:3000/mcp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/call',
        params: {
          name: 'generate_production_blueprint',
          arguments: {
            title: 'Podcast Smoke Test',
            script: SAMPLE_MULTI_SCENE_SCRIPT,
            production_mode: 'podcast',
            output_format: '9:16',
          },
        },
      }),
    })
  );
  assert.equal(callRes.status, 200);
  const body = await callRes.text();
  assert.ok(body.includes('planning'));
  assert.ok(body.includes('podcast'));
  assert.ok(body.includes('9:16'));

  const podcastCallRes = await handler.fetch(
    new Request('http://localhost:3000/mcp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'create_podcast_episode_plan',
          arguments: {
            title: 'Cordoba Podcast Ep 1',
            script: 'Host: Welcome to Cordoba in the 10th century.\nGuest: The library map shows trade routes across the river.\nHost: Thank you for joining this historical episode.',
            output_format: '9:16',
          },
        },
      }),
    })
  );
  assert.equal(podcastCallRes.status, 200);
  const podcastBody = await podcastCallRes.text();
  assert.ok(podcastBody.includes('SPK-HOST'));
  assert.ok(podcastBody.includes('spec_only'));
  assert.ok(podcastBody.includes('archival_map'));
});

test('createPodcastEpisodePlan parses EN/BN/AR speaker prefixes, emits chapters, B-roll, and mastering specs', () => {
  const enPlan = createPodcastEpisodePlan({
    title: 'House of Wisdom Dialogue',
    script: `Host: Welcome back to our documentary podcast on Baghdad.
Guest: Let us trace the river trade route map and surviving manuscript notes.
Host: How did scholars build the courtyard arch and dome acoustics?
Guest: The evening caravan brought paper and lanterns to the market.`,
    hostName: 'Tariq',
    guestNames: ['Dr. Nadia'],
    historicalPeriod: '9th-century Abbasid Baghdad',
    outputFormat: '9:16',
    musicPolicy: 'no_music',
  });

  assert.equal(enPlan.blocked, false);
  assert.equal(enPlan.speakers.length, 2);
  assert.equal(enPlan.speakers[0].name, 'Tariq');
  assert.equal(enPlan.speakers[1].name, 'Dr. Nadia');
  assert.equal(enPlan.audio_mastering_spec.integrated_lufs, -16);
  assert.equal(enPlan.audio_mastering_spec.music_duck_db, 0);
  assert.equal(enPlan.turns.length, 4);
  assert.equal(enPlan.turns[1].b_roll_mode, 'archival_map');
  assert.equal(enPlan.turns[2].b_roll_mode, '3d_insert');
  assert.ok(enPlan.chapter_markers.length >= 2);
  assert.ok(enPlan.youtube_chapters_text.startsWith('00:00'));
  assert.ok(enPlan.turns.every((t) => t.execution_state === 'spec_only'));

  const bnPlan = createPodcastEpisodePlan({
    script: `হোস্ট: আজ আমরা কর্ডোবার প্রাচীন গ্রন্থাগার নিয়ে কথা বলব।
অতিথি: মানচিত্র ও পাণ্ডুলিপি থেকে দেখা যায় বিজ্ঞানীরা কীভাবে জ্ঞান সংরক্ষণ করেছিলেন।`,
    outputFormat: '16:9',
  });
  assert.equal(bnPlan.blocked, false);
  assert.equal(bnPlan.language_policy.primaryLanguage, 'bn');
  assert.equal(bnPlan.turns.length, 2);
  assert.equal(bnPlan.turns[0].speaker_id, 'SPK-HOST');
  assert.equal(bnPlan.turns[1].speaker_id, 'SPK-GUEST-1');
});

test('generatePodcastVisualLayout adapts archetype, safe zones, RTL awareness, and blocks prophetic depiction', () => {
  const vertical = generatePodcastVisualLayout({
    outputFormat: '9:16',
    speakerCount: 2,
    waveformStyle: 'centered_mirror',
    languageHint: 'مقدمة تاريخية عن قرطبة',
  });
  assert.equal(vertical.blocked, false);
  assert.equal(vertical.layout_archetype, 'split_vertical_stack');
  assert.equal(vertical.speaker_zones.length, 2);
  assert.equal(vertical.subtitle_zone.rtl_aware, true);
  assert.equal(vertical.waveform_visualizer.style, 'centered_mirror');
  assert.equal(vertical.lighting_plan.key_kelvin, 4800);

  const soloSquare = generatePodcastVisualLayout({
    outputFormat: '1:1',
    speakerCount: 1,
  });
  assert.equal(soloSquare.layout_archetype, 'centered_solo_frame');
  assert.equal(soloSquare.speaker_zones.length, 1);

  const blocked = createPodcastEpisodePlan({
    script: 'Host: Please render a 3D face portrait of Prophet Muhammad ﷺ speaking to the audience.',
  });
  assert.equal(blocked.blocked, true);
  assert.equal(blocked.safeguards.prophetDepictionBlocked, true);
  assert.equal(blocked.turns.length, 0);
});

test('buildParallaxLayerPlan enforces flat-image honesty, ordered Z planes, and Wardrobe-Rule I2V prompts', () => {
  const plan = buildParallaxLayerPlan({
    sceneTitle: 'Cordoba Library Dawn',
    script: 'At dawn inside the quiet library courtyard, a scholar writes on parchment beside a marble water basin.',
    historicalPeriod: '10th-century Al-Andalus',
    outputFormat: '9:16',
    cameraMotion: 'crane_drift',
    durationSec: 10,
  });

  assert.equal(plan.blocked, false);
  assert.equal(plan.animation_mode, '2.5d_parallax');
  assert.equal(plan.source_assumption, 'flat_image_requires_manual_or_segmentation_split');
  assert.equal(plan.layers.length, 5);
  for (let i = 1; i < plan.layers.length; i++) {
    assert.ok(
      plan.layers[i].z_depth_normalized > plan.layers[i - 1].z_depth_normalized,
      'Expected strictly increasing z_depth_normalized order'
    );
    assert.ok(
      plan.layers[i].parallax_speed_ratio < plan.layers[i - 1].parallax_speed_ratio,
      'Expected decreasing parallax_speed_ratio from foreground to sky'
    );
  }
  assert.ok(plan.separation_workflow.length >= 5);
  assert.ok(plan.i2v_motion_prompt.includes('Wardrobe Rule'));
  assert.ok(plan.layers.every((l) => l.execution_state === 'spec_only'));
});

test('generateBlenderSceneSpec emits valid Cycles/Eevee manifests, skill bindings, --disable-autoexec, and blocks prophetic depiction', async () => {
  const cycles = generateBlenderSceneSpec({
    sceneTitle: 'Abbasid Dusk Market',
    script: 'At dusk in Baghdad, lanterns glow beside carved mosque arches and a bustling spice market near the river.',
    historicalPeriod: '9th-century Abbasid Baghdad',
    engine: 'CYCLES',
    outputFormat: '16:9',
    durationSec: 6,
    fps: 24,
  });

  assert.equal(cycles.blocked, false);
  assert.equal(cycles.animation_mode, '3d_cycles');
  assert.equal(cycles.render_settings.disable_autoexec, true);
  assert.equal(cycles.render_settings.allowlisted_operation, 'blender_render_cycles_mp4');
  assert.equal(cycles.frame_end, 144);
  assert.equal(cycles.lighting_plan.time_of_day, 'dusk');
  assert.ok(cycles.bound_skill_ids.realism.includes('islamic-geometric-architecture-craft'));
  assert.ok(cycles.bound_skill_ids.realism.includes('authentic-historical-crowd-choreography'));
  assert.ok(cycles.bound_skill_ids.movielook.includes('movielook-fire'));
  assert.ok(cycles.materials.length >= 4);

  const eevee = generateBlenderSceneSpec({
    script: 'A quiet dawn desert caravan crosses stone dunes.',
    engine: 'EEVEE_NEXT',
    outputMode: 'still_png',
  });
  assert.equal(eevee.animation_mode, '3d_eevee');
  assert.equal(eevee.render_settings.allowlisted_operation, 'blender_render_still_png');
  assert.equal(eevee.render_settings.disable_autoexec, true);

  const blocked = generateBlenderSceneSpec({
    script: 'Build a 3D Blender face mesh of Prophet Muhammad ﷺ in a courtyard.',
  });
  assert.equal(blocked.blocked, true);
  assert.equal(blocked.safeguards.prophetDepictionBlocked, true);

  const handler = createMcpHandler(() => createHiwsMcpServer(), { legacy: 'stateless' });
  const callRes = await handler.fetch(
    new Request('http://localhost:3000/mcp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: {
          name: 'generate_blender_scene_spec',
          arguments: {
            scene_title: 'Cordoba Arch Night',
            script: 'Night lanterns illuminate carved arches over a quiet marble basin.',
            engine: 'CYCLES',
            output_format: '16:9',
          },
        },
      }),
    })
  );
  assert.equal(callRes.status, 200);
  const text = await callRes.text();
  assert.ok(text.includes('disable_autoexec'));
  assert.ok(text.includes('islamic-geometric-architecture-craft'));
});

test('Phase 05 Render Orchestration enforces allowlist, SSRF guard, paid approval, idempotency, state machine, and safeguard blocks', () => {
  clearRenderOrchestrationStoreForTests();

  const badOp = createOrReuseRenderJob({ operation: 'rm_rf_shell' });
  assert.equal(badOp.ok, false);
  assert.equal(badOp.error_code, 'INVALID_OPERATION');

  const pathTrav = createOrReuseRenderJob({
    operation: 'blender_validate_blend_scene',
    payload: { blend_path: '../../etc/passwd' },
  });
  assert.equal(pathTrav.ok, false);
  assert.equal(pathTrav.error_code, 'INVALID_PAYLOAD');

  const ssrf = createOrReuseRenderJob({
    operation: 'blender_render_cycles_mp4',
    webhook_callback_url: 'https://169.254.169.254/latest/meta-data',
  });
  assert.equal(ssrf.ok, false);
  assert.equal(ssrf.error_code, 'SSRF_BLOCKED');

  const httpHook = createOrReuseRenderJob({
    operation: 'blender_render_cycles_mp4',
    webhook_callback_url: 'http://agent.example.com/hook',
  });
  assert.equal(httpHook.ok, false);
  assert.equal(httpHook.error_code, 'SSRF_BLOCKED');

  const unpaidAi = createOrReuseRenderJob({
    operation: 'ai_generate_i2v_clip',
    payload: { prompt: 'Slow dolly shot across sunlit courtyard arches.' },
  });
  assert.equal(unpaidAi.ok, false);
  assert.equal(unpaidAi.error_code, 'PAID_APPROVAL_REQUIRED');

  const blockedSacred = createOrReuseRenderJob({
    operation: 'blender_render_cycles_mp4',
    payload: { prompt: 'Render close-up face portrait of Prophet Muhammad ﷺ.' },
  });
  assert.equal(blockedSacred.ok, false);
  assert.equal(blockedSacred.error_code, 'SAFEGUARD_BLOCKED');

  const first = createOrReuseRenderJob({
    project_id: 'PROJ-1',
    operation: 'ffmpeg_loudnorm_lufs',
    idempotency_key: 'idem-ep01-loudnorm',
    payload: { target_lufs: -16 },
    webhook_callback_url: 'https://render.example.com/webhooks/hiws',
  });
  assert.equal(first.ok, true);
  assert.equal(first.deduplicated, false);
  assert.equal(first.job!.status, 'QUEUED');

  const dup = createOrReuseRenderJob({
    project_id: 'PROJ-1',
    operation: 'ffmpeg_loudnorm_lufs',
    idempotency_key: 'idem-ep01-loudnorm',
    payload: { target_lufs: -16 },
  });
  assert.equal(dup.ok, true);
  assert.equal(dup.deduplicated, true);
  assert.equal(dup.job!.job_id, first.job!.job_id);

  // State machine: block skipping directly to COMPLETED and block COMPLETED without verified bytes/SHA-256
  const illegalJump = transitionRenderJob(first.job!, 'COMPLETED');
  assert.equal(illegalJump.ok, false);

  const s1 = transitionRenderJob(first.job!, 'PROCESSING');
  assert.equal(s1.ok, true);
  const s2 = transitionRenderJob(s1.job!, 'RENDERING');
  assert.equal(s2.ok, true);
  const s3 = transitionRenderJob(s2.job!, 'QUALITY_CHECK');
  assert.equal(s3.ok, true);

  const fakeComplete = transitionRenderJob(s3.job!, 'COMPLETED', { verifiedOutputs: [] });
  assert.equal(fakeComplete.ok, false);

  const realComplete = transitionRenderJob(s3.job!, 'COMPLETED', {
    verifiedOutputs: [
      {
        asset_id: 'AST-01',
        project_id: 'PROJ-1',
        kind: 'mixed_audio_master',
        execution_state: 'verified_master',
        label: 'Master Mix',
        storage_provider: 'r2_private',
        checksum_sha256: 'a'.repeat(64),
        size_bytes: 204800,
        is_artistic_reconstruction: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ],
  });
  assert.equal(realComplete.ok, true);
  assert.equal(realComplete.job!.status, 'COMPLETED');

  // Cannot cancel completed job
  const badCancel = cancelRenderJobById(realComplete.job!.job_id);
  assert.equal(badCancel.ok, false);
});

test('Phase 05 HMAC-SHA256 webhook verifier enforces signature, ±300s replay guard, and delivery dedupe', async () => {
  clearRenderOrchestrationStoreForTests();
  const secret = 'test-signing-secret-0123456789';
  const nowSec = 1_700_000_000;
  const body = JSON.stringify({ event_id: 'evt-1', job_id: 'JOB-1', status: 'RENDERING' });
  const sig = await signRenderWebhookPayload(secret, nowSec, body);

  const ok = await verifyRenderWebhookSignature({
    secret,
    signatureHeader: sig,
    timestampHeader: String(nowSec),
    deliveryIdHeader: 'dlv-001',
    rawBody: body,
    nowEpochSec: nowSec + 30,
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.duplicate, false);

  const dup = await verifyRenderWebhookSignature({
    secret,
    signatureHeader: sig,
    timestampHeader: String(nowSec),
    deliveryIdHeader: 'dlv-001',
    rawBody: body,
    nowEpochSec: nowSec + 35,
  });
  assert.equal(dup.valid, true);
  assert.equal(dup.duplicate, true);

  const tampered = await verifyRenderWebhookSignature({
    secret,
    signatureHeader: sig,
    timestampHeader: String(nowSec),
    deliveryIdHeader: 'dlv-002',
    rawBody: body.replace('RENDERING', 'COMPLETED'),
    nowEpochSec: nowSec + 35,
  });
  assert.equal(tampered.valid, false);

  const stale = await verifyRenderWebhookSignature({
    secret,
    signatureHeader: sig,
    timestampHeader: String(nowSec),
    deliveryIdHeader: 'dlv-003',
    rawBody: body,
    nowEpochSec: nowSec + 301,
  });
  assert.equal(stale.valid, false);
});

test('Phase 06 assemblePostProductionPackage enforces upstream rendered-asset gate, path safety, safeguard blocks, and multi-aspect manifests', async () => {
  const validHash = 'b'.repeat(64);

  const blockedSacred = assemblePostProductionPackage({
    title: 'Close-up portrait face of Prophet Muhammad ﷺ',
    upstream_assets: [
      { asset_id: 'SHOT-01', kind: 'video_clip', execution_state: 'rendered', size_bytes: 1024, checksum_sha256: validHash },
    ],
  });
  assert.equal(blockedSacred.ok, false);
  assert.equal(blockedSacred.error_code, 'SAFEGUARD_BLOCKED');

  const badId = assemblePostProductionPackage({
    title: 'Cordoba Master',
    upstream_assets: [
      { asset_id: '../etc/passwd', kind: 'video_clip', execution_state: 'rendered', size_bytes: 1024, checksum_sha256: validHash },
    ],
  });
  assert.equal(badId.ok, false);
  assert.equal(badId.error_code, 'INVALID_ASSET_ID');

  const missingClips = assemblePostProductionPackage({
    title: 'Audio Only',
    upstream_assets: [
      { asset_id: 'AUD-01', kind: 'mixed_audio_master', execution_state: 'rendered', size_bytes: 2048, checksum_sha256: validHash },
    ],
  });
  assert.equal(missingClips.ok, false);
  assert.equal(missingClips.error_code, 'MISSING_UPSTREAM_ASSETS');

  const rejectedUnrendered = assemblePostProductionPackage({
    title: 'Cordoba Unrendered',
    upstream_assets: [
      { asset_id: 'SHOT-01', kind: 'video_clip', execution_state: 'prompt_only' },
      { asset_id: 'SHOT-02', kind: 'video_clip', execution_state: 'rendered', size_bytes: 0, checksum_sha256: validHash },
      { asset_id: 'SHOT-03', kind: 'video_clip', execution_state: 'rendered', size_bytes: 512, checksum_sha256: 'not-a-sha256' },
    ],
    preview_spec_only: false,
  });
  assert.equal(rejectedUnrendered.ok, false);
  assert.equal(rejectedUnrendered.error_code, 'UNRENDERED_UPSTREAM_ASSET');
  assert.deepEqual(rejectedUnrendered.upstream_summary.rejected_asset_ids, ['SHOT-01', 'SHOT-02', 'SHOT-03']);

  const previewSpec = assemblePostProductionPackage({
    title: 'Cordoba Preview',
    upstream_assets: [
      { asset_id: 'SHOT-01', kind: 'video_clip', execution_state: 'prompt_only' },
      { asset_id: 'AUD-01', kind: 'mixed_audio_master', execution_state: 'spec_only' },
    ],
    delivery_formats: ['16:9', '9:16'],
    target_lufs: -16,
    extract_waveform: true,
    preview_spec_only: true,
  });
  assert.equal(previewSpec.ok, true);
  assert.equal(previewSpec.preview_spec_only, true);
  assert.ok(previewSpec.assembly_steps.every((s) => s.execution_state === 'spec_only'));
  assert.ok(previewSpec.delivery_matrix.every((d) => d.execution_state === 'not_rendered'));

  const readyPackage = assemblePostProductionPackage({
    project_id: 'PROJ-CORD',
    title: 'Cordoba Verified Master',
    upstream_assets: [
      { asset_id: 'CLIP-01', kind: 'video_clip', execution_state: 'rendered', size_bytes: 409600, checksum_sha256: validHash },
      { asset_id: 'CLIP-02', kind: 'video_clip', execution_state: 'verified_master', size_bytes: 512000, checksum_sha256: validHash },
      { asset_id: 'AUD-MASTER', kind: 'mixed_audio_master', execution_state: 'verified_master', size_bytes: 128000, checksum_sha256: validHash },
      { asset_id: 'SUB-EN', kind: 'subtitle_track', execution_state: 'rendered', size_bytes: 4096, checksum_sha256: validHash },
    ],
    delivery_formats: ['16:9', '9:16', '1:1'],
    target_lufs: -14,
    burn_subtitles: true,
    extract_waveform: true,
    generate_thumbnail: true,
    preview_spec_only: false,
  });
  assert.equal(readyPackage.ok, true);
  assert.equal(readyPackage.target_lufs, -14);
  assert.equal(readyPackage.delivery_matrix.length, 3);
  assert.ok(readyPackage.assembly_steps.every((s) => s.execution_state === 'ready_for_agent'));
  const ops = readyPackage.assembly_steps.map((s) => s.operation);
  for (const expectedOp of [
    'ffmpeg_concat_clips',
    'ffmpeg_loudnorm_lufs',
    'ffmpeg_extract_waveform',
    'ffmpeg_mux_audio_video',
    'ffmpeg_burn_subtitles',
    'ffmpeg_transcode_h264',
    'ffmpeg_generate_thumbnail',
  ]) {
    assert.ok(ops.includes(expectedOp as (typeof ops)[number]), `Expected step operation ${expectedOp}`);
  }

  const handler = createMcpHandler(() => createHiwsMcpServer(), { legacy: 'stateless' });
  const mcpRes = await handler.fetch(
    new Request('http://localhost:3000/mcp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 5,
        method: 'tools/call',
        params: {
          name: 'assemble_post_production_package',
          arguments: {
            title: 'MCP Post Production Check',
            upstream_assets: [
              { asset_id: 'SHOT-01', kind: 'video_clip', execution_state: 'prompt_only' },
            ],
            delivery_formats: ['16:9', '1:1'],
            preview_spec_only: true,
          },
        },
      }),
    })
  );
  assert.equal(mcpRes.status, 200);
  const body = await mcpRes.text();
  assert.ok(body.includes('ffmpeg_concat_clips'));
  assert.ok(body.includes('ffmpeg_transcode_h264'));
  assert.ok(body.includes('not_rendered'));
});

test('Phase 07 runProductionQcGate enforces VALIDATING & QUALITY_CHECK hard blocks across safeguards, eras, continuity, LUFS, subtitles, and SHA-256 integrity', async () => {
  const validHash = 'c'.repeat(64);

  // Pre-render VALIDATING allows prompt_only assets cleanly when safe
  const validPre = runProductionQcGate({
    project_id: 'PROJ-QC',
    title: 'Cordoba Library Dawn',
    stage: 'VALIDATING',
    period: '10th-century Al-Andalus',
    script: 'At dawn in 10th-century Cordoba, scholars gather beside carved horseshoe arches.',
    known_character_ids: ['CHAR-01'],
    known_environment_ids: ['ENV-01'],
    shots: [
      { shot_id: 'SH-01', duration_sec: 5, character_ids: ['CHAR-01'], environment_id: 'ENV-01' },
    ],
    assets: [{ asset_id: 'SH-01', kind: 'video_clip', execution_state: 'prompt_only' }],
  });
  assert.equal(validPre.overall_status, 'PASS');
  assert.equal(validPre.can_advance_to_render, true);
  assert.equal(validPre.can_advance_to_completed, false);
  assert.equal(validPre.score_0_to_100, 100);

  // Prophetic depiction + path traversal + duplicate shot ID + dangling Bible ref hard-block
  const blockedPre = runProductionQcGate({
    stage: 'VALIDATING',
    title: 'Draw a 3D face portrait of Prophet Muhammad ﷺ',
    script: 'In 7th-century Hijaz near Ottoman domes with a smartphone on the floor.',
    known_character_ids: ['CHAR-01'],
    known_environment_ids: ['ENV-01'],
    shots: [
      { shot_id: 'SH-01', duration_sec: 4, character_ids: ['CHAR-MISSING'], environment_id: 'ENV-99' },
      { shot_id: 'SH-01', duration_sec: 0, character_ids: ['CHAR-01'], environment_id: 'ENV-01' },
    ],
    assets: [{ asset_id: '../evil.mp4', kind: 'video_clip', execution_state: 'prompt_only' }],
  });
  assert.equal(blockedPre.overall_status, 'BLOCKED');
  assert.equal(blockedPre.can_advance_to_render, false);
  assert.equal(blockedPre.safeguards.prophetDepictionBlocked, true);
  assert.ok(blockedPre.blocking_reasons.length >= 4);

  // Post-render QUALITY_CHECK blocks unrendered assets, clipping audio, and subtitle drift
  const blockedPost = runProductionQcGate({
    stage: 'QUALITY_CHECK',
    title: 'Post Render Failure Case',
    shots: [{ shot_id: 'SH-01', duration_sec: 6 }],
    assets: [{ asset_id: 'MASTER-01', kind: 'final_master', execution_state: 'prompt_only' }],
    audio_metrics: { target_lufs: -16, integrated_lufs: -11.0, true_peak_dbtp: 0.4 },
    subtitle_cues: [
      { cue_id: 'SUB-1', start_sec: 2, end_sec: 2, text: 'Zero length' },
      { cue_id: 'SUB-2', start_sec: 3, end_sec: 15, text: 'Way past end' },
    ],
    expected_duration_sec: 6,
  });
  assert.equal(blockedPost.overall_status, 'BLOCKED');
  assert.equal(blockedPost.can_advance_to_completed, false);
  assert.ok(blockedPost.checks.some((c) => c.label.includes('SHA-256') && c.status === 'fail'));
  assert.ok(blockedPost.checks.some((c) => c.label.includes('Clipping') && c.status === 'fail'));
  assert.ok(blockedPost.checks.some((c) => c.label.includes('Subtitle') && c.status === 'fail'));

  // Clean post-render QUALITY_CHECK passes and unlocks COMPLETED
  const passedPost = runProductionQcGate({
    stage: 'QUALITY_CHECK',
    title: 'Cordoba Verified Master',
    period: '10th-century Al-Andalus',
    known_character_ids: ['CHAR-01'],
    known_environment_ids: ['ENV-01'],
    shots: [{ shot_id: 'SH-01', duration_sec: 10, character_ids: ['CHAR-01'], environment_id: 'ENV-01' }],
    assets: [
      {
        asset_id: 'MASTER-01',
        kind: 'final_master',
        execution_state: 'verified_master',
        size_bytes: 2_048_000,
        checksum_sha256: validHash,
      },
    ],
    audio_metrics: { target_lufs: -16, integrated_lufs: -15.8, true_peak_dbtp: -1.3 },
    subtitle_cues: [{ cue_id: 'SUB-1', start_sec: 0.5, end_sec: 5.5, text: 'Welcome to Cordoba.' }],
    expected_duration_sec: 10,
  });
  assert.equal(passedPost.overall_status, 'PASS');
  assert.equal(passedPost.can_advance_to_completed, true);
  assert.equal(passedPost.score_0_to_100, 100);

  // MCP tools/call smoke test
  const handler = createMcpHandler(() => createHiwsMcpServer(), { legacy: 'stateless' });
  const mcpRes = await handler.fetch(
    new Request('http://localhost:3000/mcp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 6,
        method: 'tools/call',
        params: {
          name: 'run_production_qc_gate',
          arguments: {
            stage: 'QUALITY_CHECK',
            title: 'MCP Gate Check',
            assets: [{ asset_id: 'SHOT-01', kind: 'video_clip', execution_state: 'prompt_only' }],
          },
        },
      }),
    })
  );
  assert.equal(mcpRes.status, 200);
  const body = await mcpRes.text();
  assert.ok(body.includes('BLOCKED'));
  assert.ok(body.includes('can_advance_to_completed'));
});

test('Adaptive Character Architect covers 7 life stages, polish tiers, script extraction, continuity anchor, safeguards, router, and MCP tool', async () => {
  // 1. All 7 life stages present with distinct proportions
  assert.equal(AGE_STAGES.length, 7);
  assert.ok(AGE_STAGE_MATRIX.child.head_to_body_ratio < AGE_STAGE_MATRIX.adult.head_to_body_ratio);
  assert.ok(AGE_STAGE_MATRIX.child.height_scale_relative < AGE_STAGE_MATRIX.teen.height_scale_relative);
  assert.ok(AGE_STAGE_MATRIX.adult.spine_curve_deg < AGE_STAGE_MATRIX.elderly.spine_curve_deg);
  assert.ok(AGE_STAGE_MATRIX.elderly.spine_curve_deg < AGE_STAGE_MATRIX.very_elderly.spine_curve_deg);

  // 2. Polish tiers scale monotonically
  assert.ok(DEFAULT_POLISH_PASSES_BY_TIER.draft.length < DEFAULT_POLISH_PASSES_BY_TIER.refined.length);
  assert.ok(DEFAULT_POLISH_PASSES_BY_TIER.refined.length < DEFAULT_POLISH_PASSES_BY_TIER.hero_cinema.length);

  // 3. EN + BN script extraction
  const enCandidates = extractCharacterCandidatesFromScript(
    'A curious child walks beside an old grandfather and a wise scholar inside the merchant market.'
  );
  assert.ok(enCandidates.some((c) => c.inferred_age_stage === 'child'));
  assert.ok(enCandidates.some((c) => c.inferred_age_stage === 'elderly'));
  assert.ok(enCandidates.some((c) => c.inferred_role === 'scholar'));
  assert.ok(enCandidates.some((c) => c.inferred_role === 'merchant'));

  const bnCandidates = extractCharacterCandidatesFromScript(
    'একজন কিশোর শিক্ষানবিশ ও একজন অতিবৃদ্ধ পণ্ডিত কর্ডোবার গ্রন্থাগারে কথা বলছেন।'
  );
  assert.ok(bnCandidates.some((c) => c.inferred_age_stage === 'teen'));
  assert.ok(bnCandidates.some((c) => c.inferred_age_stage === 'very_elderly'));
  assert.ok(bnCandidates.some((c) => c.inferred_role === 'scholar'));

  // 4. Continuity Master Anchor lock across age progression + Wardrobe Rule + --disable-autoexec + era warning
  const childSpec = buildAdaptiveCharacterSpec({
    name: 'Zayd ibn Tariq',
    age_stage: 'child',
    build_type: 'slender',
    role_archetype: 'scholar',
    polish_tier: 'draft',
    historical_period: '10th-century Cordoba',
    region: 'Al-Andalus',
  });
  const elderSpec = buildAdaptiveCharacterSpec({
    name: 'Zayd ibn Tariq',
    age_stage: 'very_elderly',
    build_type: 'slender',
    role_archetype: 'scholar',
    polish_tier: 'hero_cinema',
    existing_anchor_id: childSpec.master_anchor_id,
    historical_period: '10th-century Cordoba near Alhambra',
    script: 'Mixed Hijaz and Ottoman details check.',
  });

  assert.equal(childSpec.ok, true);
  assert.equal(elderSpec.ok, true);
  assert.equal(elderSpec.execution_state, 'spec_only');
  assert.equal(elderSpec.master_anchor_id, childSpec.master_anchor_id);
  assert.ok(elderSpec.ai_pack.i2v_motion_prompt.includes('Wardrobe Rule'));
  assert.equal(elderSpec.blender_pack.disable_autoexec, true);
  assert.equal(elderSpec.parallax_25d_pack.source_assumption, 'flat_image_requires_manual_or_segmentation_split');
  assert.ok(elderSpec.threejs_pack.lod_triangle_budget.lod0_hero > childSpec.threejs_pack.lod_triangle_budget.lod0_hero);
  assert.ok(elderSpec.safeguards.warnings.some((w) => w.includes('Hijaz and Ottoman')));
  assert.ok(elderSpec.safeguards.warnings.some((w) => w.includes('Cordoba and 14th-c. Nasrid Granada')));

  // 5. Markdown & SKILL.md exporters
  const bibleMd = formatCharacterSpecMarkdown(elderSpec);
  assert.ok(bibleMd.includes('Adaptive Character Bible'));
  assert.ok(bibleMd.includes('--disable-autoexec'));
  const skillMd = formatCharacterSkillMarkdown(elderSpec);
  assert.ok(skillMd.startsWith('---\n'));
  assert.ok(skillMd.includes('name: adaptive-character-very-elderly'));
  assert.ok(skillMd.includes('category: "character-design"'));

  // 6. Hard block on visual depiction of Prophet Muhammad ﷺ
  const blocked = buildAdaptiveCharacterSpec({
    name: 'Sacred Figure',
    age_stage: 'adult',
    script: 'Draw and render a close-up face portrait of Prophet Muhammad ﷺ.',
  });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.error_code, 'SAFEGUARD_BLOCKED');
  assert.equal(blocked.safeguards.prophetDepictionBlocked, true);
  assert.equal(blocked.ai_pack.master_anchor_prompt, '');

  // 7. Auto Skill Router selects adaptive-character-architect
  const routed = selectSkillsAcrossAll50({
    scriptOrPrompt: 'Build a character design turnaround sheet for an elderly scholar and a young child.',
    maxSkills: 10,
  });
  assert.ok(
    routed.selectedSkills.some((s) => s.id === 'adaptive-character-architect'),
    `Expected adaptive-character-architect in routed skills: ${routed.selectedSkills.map((s) => s.id).join(', ')}`
  );

  // 8. MCP tools/call smoke test for build_adaptive_character_spec
  const handler = createMcpHandler(() => createHiwsMcpServer(), { legacy: 'stateless' });
  const mcpRes = await handler.fetch(
    new Request('http://localhost:3000/mcp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 7,
        method: 'tools/call',
        params: {
          name: 'build_adaptive_character_spec',
          arguments: {
            name: 'Hassan al-Katib',
            age_stage: 'elderly',
            build_type: 'average',
            role_archetype: 'scholar',
            polish_tier: 'hero_cinema',
          },
        },
      }),
    })
  );
  assert.equal(mcpRes.status, 200);
  const mcpText = await mcpRes.text();
  assert.ok(mcpText.includes('spec_only'));
  assert.ok(mcpText.includes('disable_autoexec'));
  assert.ok(mcpText.includes('Wardrobe Rule'));
});
