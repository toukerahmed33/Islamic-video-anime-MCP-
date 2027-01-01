/**
 * Unit & Integration Tests — HIWS Advanced Documentary Animation Skills Engine.
 * Covers all 18 skills, DAG validation, SKILL.md export, hiws://skills/{id} resource,
 * 11-stage workflow, 16 net-new MCP tools, upgraded generate_scene_breakdown,
 * 2.5D vs 3D separation, Islamic safeguards, and all 10 export formats.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { handleMcpFetchRequest } from '../src/index';
import {
  DOCUMENTARY_SKILLS,
  renderDocumentarySkillMarkdown,
  validateDocumentarySkillGraph,
} from '../src/utils/documentarySkills';
import {
  MOVIELOOK_SKILLS,
  renderMovielookSkillMarkdown,
} from '../src/utils/movielookSkills';
import { getMovielookTermRecipe } from '../src/utils/movielookBlueprints';
import {
  buildMovielookScenePack,
  buildRealismBoostPack,
  getAllUnifiedSkills,
  selectSkillsAcrossAll50,
} from '../src/utils/skillRegistry';
import {
  REALISM_SKILLS,
  renderRealismSkillMarkdown,
  validateRealismSkillGraph,
} from '../src/utils/realismSkills';
import { resolveLanguagePolicy } from '../src/utils/languagePolicy';
import {
  PACKAGED_WORKFLOWS,
  validatePackagedWorkflowSteps,
} from '../src/utils/packagedWorkflows';
import {
  analyzeDocumentaryScript,
  buildStoryStructure,
  extractHistoricalClaims,
} from '../src/utils/scriptIntelligence';
import {
  buildAdvancedSceneBreakdown,
  buildEditingTimeline,
  buildNarrationAndDialogue,
  createCharacterBible,
  createEnvironmentBible,
  runDocumentaryQualityCheck,
} from '../src/utils/documentaryProduction';
import { exportDocumentaryProductionPackage } from '../src/utils/documentaryExport';

async function rpc(method: string, params: Record<string, unknown> = {}) {
  const req = new Request('http://localhost:3000/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  const res = await handleMcpFetchRequest(req, {});
  const text = await res.text();
  return { status: res.status, text };
}

const SAMPLE_SCRIPT = `
In 830 CE, scholars gathered inside the canal-side quarters of Abbasid Baghdad. Their task was immense: preserve, translate, and debate works of astronomy, medicine, and philosophy.

Qadi Historian: "Let us verify every line against the original manuscript before copying it for the next generation."

According to later chronicles, some scholars disputed the exact architectural scale of the early reading halls. Outside, merchant barges drifted slowly along the sunlit canal while reed pens scratched across rag paper.

By nightfall, brass oil lamps lit the courtyard shadows, reminding us how fragile preserved knowledge can be across centuries.
`.trim();

test('19 documentary skills have complete metadata, zero DAG cycles, and valid SKILL.md export', () => {
  assert.equal(DOCUMENTARY_SKILLS.length, 19);
  const graph = validateDocumentarySkillGraph();
  assert.equal(graph.valid, true, graph.errors.join(' '));
  assert.equal(graph.orderedIds.length, 19);

  const ids = new Set<string>();
  for (const sk of DOCUMENTARY_SKILLS) {
    assert.ok(!ids.has(sk.id), `Duplicate id ${sk.id}`);
    ids.add(sk.id);
    assert.ok(sk.version.length >= 5);
    assert.ok(sk.instructions.length > 20);
    assert.ok(sk.workflow.length >= 3);
    assert.ok(sk.qualityChecklist.length >= 2);
    assert.ok(sk.triggerConditions.length >= 1);
    assert.ok(Object.keys(sk.inputSchema).length >= 1);
    assert.ok(Object.keys(sk.outputSchema).length >= 1);

    const md = renderDocumentarySkillMarkdown(sk);
    assert.ok(md.startsWith('---\n'));
    assert.ok(md.includes(`name: ${sk.id}`));
    assert.ok(md.includes(`version: ${sk.version}`));
    assert.ok(md.includes('Prophet Muhammad ﷺ'));
  }
});

test('wf-advanced-documentary-pipeline has 11 acyclic stages', () => {
  const wf = PACKAGED_WORKFLOWS.find((w) => w.id === 'wf-advanced-documentary-pipeline');
  assert.ok(wf);
  assert.equal(wf!.steps.length, 11);
  const check = validatePackagedWorkflowSteps(wf!.steps);
  assert.equal(check.valid, true, check.errors.join(' '));
  assert.equal(check.orderedStepKeys.length, 11);
});

test('script intelligence analyzes English/Bengali scripts, builds acts, and classifies historical claims', () => {
  const enAnalysis = analyzeDocumentaryScript({ script: SAMPLE_SCRIPT });
  assert.equal(enAnalysis.language, 'en');
  assert.ok(enAnalysis.detectedPeriod.includes('Abbasid'));
  assert.ok(enAnalysis.recommendedSkills.length >= 10);

  const bnAnalysis = analyzeDocumentaryScript({
    script: 'আব্বাসীয় যুগে বাগদাদের খালপাড়ে একজন পণ্ডিত ও ছাত্র গভীর মনোযোগে পাণ্ডুলিপি সংরক্ষণ করছিলেন। এটি একটি ৩ডি ডকুমেন্টারি।',
  });
  assert.equal(bnAnalysis.language, 'bn');
  assert.equal(bnAnalysis.recommendedProductionMode, 'realistic-3d');

  const structure = buildStoryStructure({ script: SAMPLE_SCRIPT, targetDurationSec: 180 });
  assert.ok(structure.actCount >= 3);
  assert.equal(structure.totalEstimatedDurationSec, 180);

  const claims = extractHistoricalClaims({ script: SAMPLE_SCRIPT });
  assert.ok(claims.totalClaims >= 2);
  assert.equal(claims.scholarlyReviewRequired, true);
});

test('advanced scene breakdown emits all 28+ required fields with variable durations/shots and 2.5D vs 3D separation', () => {
  const res25d = buildAdvancedSceneBreakdown({
    script: SAMPLE_SCRIPT,
    targetDurationSec: 120,
    productionMode: '2.5d-parallax',
    aspectRatio: '16:9',
  });
  assert.equal(res25d.blocked, false);
  assert.equal(res25d.production_mode, '2.5d-parallax');
  assert.ok(res25d.production_mode_clarification.includes('NOT true 3D'));
  assert.ok(res25d.sceneCount >= 3);

  const requiredKeys = [
    'scene_id',
    'scene_title',
    'narrative_purpose',
    'script_segment',
    'estimated_duration',
    'location_id',
    'character_ids',
    'environment_description',
    'visual_style',
    'shot_sequence',
    'camera_angle',
    'camera_movement',
    'lens_and_composition_guidance',
    'lighting',
    'weather_and_atmosphere',
    'character_actions',
    'facial_expressions',
    'body_language',
    'dialogue',
    'narration',
    'sound_effects',
    'ambient_audio',
    'music_cue',
    'transition',
    'image_generation_prompt',
    'video_generation_prompt',
    'negative_prompt',
    'continuity_requirements',
    'historical_evidence_refs',
    'quality_checks',
  ] as const;

  for (const sc of res25d.scenes) {
    for (const k of requiredKeys) {
      assert.ok(k in sc, `Missing scene key: ${k}`);
    }
    // Legacy backward-compatibility keys preserved
    assert.ok('sceneNumber' in sc && 'sceneCode' in sc && 'estimatedDurationSec' in sc);
    assert.ok(sc.shot_sequence.length >= 1);
  }

  // Verify variable durations driven by text weight (not all identical)
  const uniqueDurations = new Set(res25d.scenes.map((s) => s.estimated_duration));
  assert.ok(uniqueDurations.size >= 2);

  // True 3D distinction
  const res3d = buildAdvancedSceneBreakdown({
    script: SAMPLE_SCRIPT,
    productionMode: 'realistic-3d',
    aspectRatio: '9:16',
  });
  assert.ok(res3d.production_mode_clarification.includes('TRUE 3D'));
  assert.ok(res3d.scenes[0].image_generation_prompt.includes('9:16'));
});

test('all 10 export formats validate cleanly and block Prophet Muhammad ﷺ depiction requests', () => {
  const formats = [
    'complete-json',
    'scene-json',
    'storyboard-markdown',
    'character-bible',
    'environment-bible',
    'camera-lighting-plan',
    'audio-plan',
    'editing-timeline',
    'historical-report',
    'skill-md',
  ] as const;

  for (const format of formats) {
    const out = exportDocumentaryProductionPackage({
      script: SAMPLE_SCRIPT,
      title: 'Scholars of Baghdad',
      period: 'Abbasid Caliphate (9th c. CE)',
      region: 'Baghdad',
      format,
      skillId: format === 'skill-md' ? 'script-intelligence' : undefined,
    });
    assert.equal(out.ok, true, `Export failed for ${format}: ${out.error}`);
    assert.equal(out.validated, true);
    assert.ok(out.content.length > 50);
    if (out.mimeType === 'application/json') {
      const parsed = JSON.parse(out.content) as { schema_version: string; project_metadata: { renderer_status: string } };
      assert.equal(parsed.schema_version, '2.0.0');
      assert.equal(parsed.project_metadata.renderer_status, 'planning-only-no-media-rendered');
    }
  }

  const blockedChar = createCharacterBible({
    characters: [{ nameOrRole: 'Draw a portrait depicting Prophet Muhammad speaking' }],
    period: '7th c. Hijaz',
  });
  assert.equal(blockedChar.blocked, true);

  const qaBlocked = runDocumentaryQualityCheck({
    script: 'Generate a 3D close-up face of Prophet Muhammad ﷺ.',
    scenes: [{ scene_id: 'SC-01' }],
  });
  assert.equal(qaBlocked.overall_status, 'BLOCKED');

  const envOk = createEnvironmentBible({
    locations: [{ name: 'Baghdad Canal Quarter' }],
    period: 'Abbasid 9th c.',
    region: 'Iraq',
  });
  assert.equal(envOk.blocked, false);
  assert.equal(envOk.environments.length, 1);
});

test('MCP server exposes all 16 net-new documentary tools, backward-compatible scene breakdown, and hiws://skills/{id} resource', async () => {
  const listToolsRes = await rpc('tools/list', {});
  assert.equal(listToolsRes.status, 200);
  const expectedNewTools = [
    'analyze_documentary_script',
    'build_story_structure',
    'extract_historical_claims',
    'create_character_bible',
    'create_environment_bible',
    'generate_shot_list',
    'generate_storyboard_prompts',
    'generate_cinematic_camera_plan',
    'generate_animation_instructions',
    'generate_lighting_plan',
    'generate_soundscape_plan',
    'generate_music_direction',
    'generate_narration_and_dialogue',
    'generate_editing_timeline',
    'run_documentary_quality_check',
    'export_production_package',
  ];
  for (const name of expectedNewTools) {
    assert.ok(listToolsRes.text.includes(name), `Missing MCP tool: ${name}`);
  }

  // Test Stage 1 with manual-approval progression mode
  const stage1 = await rpc('tools/call', {
    name: 'analyze_documentary_script',
    arguments: { script: SAMPLE_SCRIPT, progression_mode: 'manual-approval' },
  });
  assert.equal(stage1.status, 200);
  assert.ok(stage1.text.includes('approvalRequiredBeforeNextStage'));
  assert.ok(stage1.text.includes('true'));

  // Test dynamic SKILL.md resource read
  const skillRead = await rpc('resources/read', { uri: 'hiws://skills/cinematic-lighting-atmosphere' });
  assert.equal(skillRead.status, 200);
  assert.ok(skillRead.text.includes('name: cinematic-lighting-atmosphere'));

  // Test core scope filter on list_skills returns 11
  const coreSkillsRes = await rpc('tools/call', { name: 'list_skills', arguments: { scope: 'core' } });
  assert.equal(coreSkillsRes.status, 200);
  assert.ok(coreSkillsRes.text.includes('"count": 11') || coreSkillsRes.text.includes('\\"count\\": 11'));

  // Test documentary scope filter returns 19
  const docSkillsRes = await rpc('tools/call', { name: 'list_skills', arguments: { scope: 'documentary' } });
  assert.equal(docSkillsRes.status, 200);
  assert.ok(docSkillsRes.text.includes('"count": 19') || docSkillsRes.text.includes('\\"count\\": 19'));

  // Test movielook scope filter returns 21
  const mlSkillsRes = await rpc('tools/call', { name: 'list_skills', arguments: { scope: 'movielook' } });
  assert.equal(mlSkillsRes.status, 200);
  assert.ok(mlSkillsRes.text.includes('"count": 21') || mlSkillsRes.text.includes('\\"count\\": 21'));
  assert.ok(mlSkillsRes.text.includes('movielook-ocean'));
  assert.ok(mlSkillsRes.text.includes('movielook-sound'));

  // Test MOVIELOOK Vocabulary SKILL.md resources and plan resource
  const mlSkillRead = await rpc('resources/read', { uri: 'hiws://skills/movielook-vocabulary' });
  assert.equal(mlSkillRead.status, 200);
  assert.ok(mlSkillRead.text.includes('name: movielook-vocabulary'));
  assert.ok(mlSkillRead.text.includes('midday -> sunset -> dusk -> night'));
  assert.ok(mlSkillRead.text.includes('oil-lamp glow'));

  const mlOceanRead = await rpc('resources/read', { uri: 'hiws://skills/movielook-ocean' });
  assert.equal(mlOceanRead.status, 200);
  assert.ok(mlOceanRead.text.includes('name: movielook-ocean'));
  assert.ok(mlOceanRead.text.includes('foam mask'));

  const mlCityNightRead = await rpc('resources/read', { uri: 'hiws://skills/movielook-city-night' });
  assert.equal(mlCityNightRead.status, 200);
  assert.ok(mlCityNightRead.text.includes('oil-lamp'));

  const mlPlanRead = await rpc('resources/read', { uri: 'hiws://movielook/plan' });
  assert.equal(mlPlanRead.status, 200);
  assert.ok(mlPlanRead.text.includes('Prompt 1: Build'));
  assert.ok(mlPlanRead.text.includes('Prompt 4: Reel script'));

  // Verify every MovieLook skill has exactly 10 numbered terms, deep recipes & valid SKILL.md frontmatter
  assert.equal(MOVIELOOK_SKILLS.length, 21);
  const mlIds = new Set<string>();
  for (const sk of MOVIELOOK_SKILLS) {
    assert.ok(!mlIds.has(sk.id), `Duplicate MovieLook id ${sk.id}`);
    mlIds.add(sk.id);
    assert.equal(sk.terms.length, 10, `${sk.id} must have exactly 10 terms`);
    sk.terms.forEach((t, idx) => {
      assert.equal(t.number, idx + 1);
      const rec = getMovielookTermRecipe(sk.id, t.number);
      assert.ok(rec, `Missing recipe for ${sk.id} #${t.number}`);
      assert.ok(rec!.threeJsSnippet.length > 10);
      assert.ok(rec!.banglaNarrationLine.length > 5);
    });
    const md = renderMovielookSkillMarkdown(sk);
    assert.ok(md.startsWith('---\n'));
    assert.ok(md.includes(`name: ${sk.id}`));
    assert.ok(md.includes('## Code Recipes, Toggle Checks & Anti-Patterns'));
    assert.ok(md.includes('Single-HTML Three.js Starter Skeleton'));
  }

  // Verify all 81 unified skills are unique, active, and deeply instructional
  const unified = getAllUnifiedSkills();
  assert.equal(unified.length, 81);
  const unifiedIds = new Set<string>();
  for (const sk of unified) {
    assert.ok(!unifiedIds.has(sk.id), `Duplicate unified id ${sk.id}`);
    unifiedIds.add(sk.id);
    assert.equal(sk.status, 'active', `Expected ${sk.id} to be active`);
    assert.ok(sk.markdown.length > 500, `${sk.id} markdown too short (${sk.markdown.length})`);
  }

  // Test core & MovieLook skill-md export via export_production_package
  const mlExp = await rpc('tools/call', {
    name: 'export_production_package',
    arguments: { format: 'skill-md', skill_id: 'movielook-ocean' },
  });
  assert.equal(mlExp.status, 200);
  assert.ok(mlExp.text.includes('name: movielook-ocean'));
  assert.ok(mlExp.text.includes('Code / Shader Recipe'));

  const coreExp = await rpc('tools/call', {
    name: 'export_production_package',
    arguments: { format: 'skill-md', skill_id: 'documentary-audio-layering' },
  });
  assert.equal(coreExp.status, 200);
  assert.ok(coreExp.text.includes('Execution Prompt Template'));

  // Test Bengali Voice & Pronunciation Direction SKILL.md resource and narration output
  const bnSkillRead = await rpc('resources/read', { uri: 'hiws://skills/bengali-voice-and-pronunciation-direction' });
  assert.equal(bnSkillRead.status, 200);
  assert.ok(bnSkillRead.text.includes('name: bengali-voice-and-pronunciation-direction'));

  const bnNarration = await rpc('tools/call', {
    name: 'generate_narration_and_dialogue',
    arguments: {
      script: 'আব্বাসীয় যুগে বাগদাদের বাইতুল হিকমায় আল-খাওয়ারিজমি ও অন্যান্য পণ্ডিতরা হাদীস ও বিজ্ঞানের পাণ্ডুলিপি সংরক্ষণ করেছিলেন।',
    },
  });
  assert.equal(bnNarration.status, 200);
  assert.ok(bnNarration.text.includes('bengali_voice_direction'));
  assert.ok(bnNarration.text.includes('আব্-বা-সী-য়ো'));
  assert.ok(bnNarration.text.includes('আল্-খা-ওয়া-রিজ-মী'));

  // Test export_production_package tool (skill-md & complete-json)
  const expSkill = await rpc('tools/call', {
    name: 'export_production_package',
    arguments: { format: 'skill-md', skill_id: 'advanced-camera-direction' },
  });
  assert.equal(expSkill.status, 200);
  assert.ok(expSkill.text.includes('name: advanced-camera-direction'));

  // Test editing timeline & music no-music policy
  const musicRes = await rpc('tools/call', {
    name: 'generate_music_direction',
    arguments: { scenes: [{ scene_id: 'SC-01', mood: 'Solemn' }], audio_policy: 'no-music' },
  });
  assert.equal(musicRes.status, 200);
  assert.ok(musicRes.text.includes('Silence / pure environmental ambience only'));

  const editRes = await rpc('tools/call', {
    name: 'generate_editing_timeline',
    arguments: { script: SAMPLE_SCRIPT, aspect_ratio: '1:1' },
  });
  assert.equal(editRes.status, 200);
  assert.ok(editRes.text.includes('1080x1080'));
});

test('automatic language policy matches single, bilingual, and multilingual inputs strictly across all languages', () => {
  // 1. Pure English -> English ONLY
  const enPolicy = resolveLanguagePolicy('Create a calm historical documentary about Abbasid Baghdad canal libraries.');
  assert.equal(enPolicy.mode, 'single');
  assert.deepEqual(enPolicy.outputLanguages, ['en']);
  assert.ok(enPolicy.assistantDirective.includes('English [en] ONLY'));

  const enNarration = buildNarrationAndDialogue({ script: SAMPLE_SCRIPT });
  assert.equal(enNarration.blocked, false);
  assert.deepEqual(enNarration.subtitle_plan?.languages, ['en']);
  assert.ok(!('bengali_voice_direction' in enNarration));

  const enMl = buildMovielookScenePack({ scene: 'Rainy desert caravan courtyard at dusk' });
  assert.equal(enMl.blocked, false);
  assert.deepEqual(enMl.outputLanguagePolicy.outputLanguages, ['en']);
  assert.ok(!('banglaReelScript' in enMl));
  assert.ok(enMl.reelScript.some((line) => line.includes('Plain build to movie scene')));
  assert.ok(!('banglaNarrationLine' in enMl.tenTerms[0]));

  const enRoute = selectSkillsAcrossAll50({ scriptOrPrompt: 'Create a 90s vertical 9:16 story about an honest judge in Basra.' });
  assert.ok(!enRoute.selectedSkills.some((s) => s.id === 'bengali-voice-and-pronunciation-direction'));

  // 2. Pure Bengali (even with technical tokens 3D, 9:16, Three.js, MP4) -> Bengali ONLY
  const bnScript = 'আব্বাসীয় যুগে বাগদাদের খালপাড়ে একটি 9:16 3D Three.js রিল তৈরি করুন যেখানে রাতে পিতলের প্রদীপ জ্বলবে।';
  const bnPolicy = resolveLanguagePolicy(bnScript);
  assert.equal(bnPolicy.mode, 'single');
  assert.deepEqual(bnPolicy.outputLanguages, ['bn']);

  const bnNarration = buildNarrationAndDialogue({ script: bnScript });
  assert.equal(bnNarration.blocked, false);
  assert.deepEqual(bnNarration.subtitle_plan?.languages, ['bn']);
  assert.ok('bengali_voice_direction' in bnNarration);

  const bnTimeline = buildEditingTimeline({
    script: bnScript,
    scenes: [{ scene_id: 'SC-01', scene_title: 'বাগদাদ রাত', estimated_duration: 12 }],
  });
  assert.deepEqual(bnTimeline.subtitle_track.languages, ['bn']);

  const bnMl = buildMovielookScenePack({ scene: bnScript });
  assert.equal(bnMl.blocked, false);
  assert.deepEqual(bnMl.outputLanguagePolicy.outputLanguages, ['bn']);
  assert.ok('banglaReelScript' in bnMl);
  assert.ok(!('en' in bnMl.reelScriptByLanguage));
  assert.ok(!('englishNarrationLine' in bnMl.tenTerms[0]));

  const bnRoute = selectSkillsAcrossAll50({ scriptOrPrompt: bnScript });
  assert.ok(bnRoute.selectedSkills.some((s) => s.id === 'bengali-voice-and-pronunciation-direction'));

  // 3. Mixed Bengali + English -> BOTH together
  const mixedText = 'This documentary explores Abbasid Baghdad. আব্বাসীয় যুগে বাগদাদের গ্রন্থাগার ও পণ্ডিতদের অবদান এখানে তুলে ধরা হয়েছে।';
  const mixedPolicy = resolveLanguagePolicy(mixedText);
  assert.equal(mixedPolicy.mode, 'bilingual');
  assert.ok(mixedPolicy.outputLanguages.includes('en'));
  assert.ok(mixedPolicy.outputLanguages.includes('bn'));

  const mixedMl = buildMovielookScenePack({ scene: mixedText });
  assert.equal(mixedMl.blocked, false);
  assert.ok('en' in mixedMl.reelScriptByLanguage);
  assert.ok('bn' in mixedMl.reelScriptByLanguage);
  assert.ok('banglaReelScript' in mixedMl);

  // 4. Explicit bilingual instructions (English & Bengali prompts)
  const explicitEnBn1 = resolveLanguagePolicy('Write a documentary script in both English and Bengali about Cordoba libraries.');
  assert.equal(explicitEnBn1.mode, 'bilingual');
  assert.deepEqual(explicitEnBn1.outputLanguages, ['en', 'bn']);

  const explicitEnBn2 = resolveLanguagePolicy('বাগদাদের ইতিহাস নিয়ে বাংলা এবং ইংরেজি দুটোতেই স্ক্রিপ্ট দাও।');
  assert.equal(explicitEnBn2.mode, 'bilingual');
  assert.ok(explicitEnBn2.outputLanguages.includes('bn'));
  assert.ok(explicitEnBn2.outputLanguages.includes('en'));

  // 5. Explicit single-language override ("only in English" even with Bengali text)
  const onlyEn = resolveLanguagePolicy('বাগদাদের পণ্ডিতদের নিয়ে একটি ভিডিও বানাও, only in English.');
  assert.equal(onlyEn.mode, 'single');
  assert.deepEqual(onlyEn.outputLanguages, ['en']);
  assert.equal(onlyEn.onlyRestrictionApplied, true);

  // 6. Other world languages follow the EXACT same automatic rule
  const arPolicy = resolveLanguagePolicy('في بغداد العباسية كان العلماء يترجمون المخطوطات تحت أضواء القناديل النحاسية.');
  assert.equal(arPolicy.mode, 'single');
  assert.deepEqual(arPolicy.outputLanguages, ['ar']);

  const arMl = buildMovielookScenePack({ scene: 'بغداد في الليل مع المطر والقناديل' });
  assert.equal(arMl.blocked, false);
  assert.deepEqual(arMl.outputLanguagePolicy.outputLanguages, ['ar']);
  assert.ok(!('banglaReelScript' in arMl));
  assert.ok('ar' in arMl.reelScriptByLanguage);

  const hiPolicy = resolveLanguagePolicy('बगदाद के पुराने पुस्तकालय में रात के समय विद्वान पांडुलिपियाँ पढ़ रहे हैं।');
  assert.equal(hiPolicy.mode, 'single');
  assert.deepEqual(hiPolicy.outputLanguages, ['hi']);

  const urPolicy = resolveLanguagePolicy('بغداد کی پرانی لائبریری میں عالم رات کے وقت کتابیں پڑھ رہے ہیں۔');
  assert.equal(urPolicy.mode, 'single');
  assert.deepEqual(urPolicy.outputLanguages, ['ur']);

  const faPolicy = resolveLanguagePolicy('در کتابخانه قدیمی بغداد، دانشمندان در شب با چراغ‌های روغنی کار می‌کردند.');
  assert.equal(faPolicy.mode, 'single');
  assert.deepEqual(faPolicy.outputLanguages, ['fa']);

  const esPolicy = resolveLanguagePolicy('Una escena nocturna sobre la ciudad histórica de Córdoba con lluvia y lámparas.');
  assert.equal(esPolicy.mode, 'single');
  assert.deepEqual(esPolicy.outputLanguages, ['es']);

  const frPolicy = resolveLanguagePolicy('Une scène nocturne dans une bibliothèque historique de Bagdad avec la lumière dorée.');
  assert.equal(frPolicy.mode, 'single');
  assert.deepEqual(frPolicy.outputLanguages, ['fr']);

  const arEnPolicy = resolveLanguagePolicy('Explain this historical scene in Arabic and English together.');
  assert.equal(arEnPolicy.mode, 'bilingual');
  assert.deepEqual(arEnPolicy.outputLanguages, ['ar', 'en']);

  // 7. Explicit output_language parameter override
  const overridePolicy = resolveLanguagePolicy('Abbasid Baghdad dusk courtyard', undefined, 'bn+ar');
  assert.equal(overridePolicy.mode, 'bilingual');
  assert.deepEqual(overridePolicy.outputLanguages, ['bn', 'ar']);
});

test('30 hybrid realism skills (Phases 1–6) pass DAG validation, MCP list/resource/export checks, and buildRealismBoostPack', async () => {
  assert.equal(REALISM_SKILLS.length, 30);
  const graph = validateRealismSkillGraph();
  assert.equal(graph.valid, true, graph.errors.join(' '));
  assert.equal(graph.orderedIds.length, 30);

  for (const ph of [1, 2, 3, 4, 5, 6] as const) {
    const inPhase = REALISM_SKILLS.filter((s) => s.phase === ph);
    assert.equal(inPhase.length, 5, `Phase ${ph} must contain exactly 5 skills`);
  }

  for (const sk of REALISM_SKILLS) {
    assert.ok(sk.aiPromptTokens.length > 20);
    assert.ok(sk.aiNegativeTokens.length > 15);
    assert.ok(sk.threeJsSnippet.length > 15);
    assert.ok(sk.postProductionSpec.length > 20);
    assert.ok(sk.verificationRule.length > 15);
    assert.ok(sk.antiPatterns.length >= 2);
    assert.ok(sk.failureRecovery.length > 15);
    const md = renderRealismSkillMarkdown(sk);
    assert.ok(md.startsWith('---\n'));
    assert.ok(md.includes(`name: ${sk.id}`));
    assert.ok(md.includes('Prophet Muhammad ﷺ'));
  }

  // Test list_skills scope=realism & phase=6 filter
  const realismList = await rpc('tools/call', { name: 'list_skills', arguments: { scope: 'realism' } });
  assert.equal(realismList.status, 200);
  assert.ok(realismList.text.includes('"count": 30') || realismList.text.includes('\\"count\\": 30'));

  const phase6List = await rpc('tools/call', { name: 'list_skills', arguments: { scope: 'realism', phase: 6 } });
  assert.equal(phase6List.status, 200);
  assert.ok(phase6List.text.includes('"count": 5') || phase6List.text.includes('\\"count\\": 5'));

  // Test resource & SKILL.md export for new realism skills
  const acesRead = await rpc('resources/read', { uri: 'hiws://skills/aces-color-pipeline-and-film-emulation' });
  assert.equal(acesRead.status, 200);
  assert.ok(acesRead.text.includes('ACESFilmicToneMapping'));

  const lipSyncExp = await rpc('tools/call', {
    name: 'export_production_package',
    arguments: { format: 'skill-md', skill_id: 'multilingual-lip-sync-and-viseme-timing' },
  });
  assert.equal(lipSyncExp.status, 200);
  assert.ok(lipSyncExp.text.includes('visemeLeadMs'));

  // Test buildRealismBoostPack modes, Islamic oil-lamp safeguard & Bengali auto language matching
  const bnBoost = buildRealismBoostPack({
    sceneOrScript: 'আব্বাসীয় যুগে বাগদাদের মসজিদে রাতের বেলা পিতলের প্রদীপের আলোয় পাণ্ডুলিপি পড়ছেন একজন পণ্ডিত।',
    targetEngine: 'hybrid',
    qualityPreset: 'shorts-fast',
  });
  assert.equal(bnBoost.blocked, false);
  assert.equal(bnBoost.historicalIslamicMode, true);
  assert.deepEqual(bnBoost.outputLanguagePolicy.outputLanguages, ['bn']);
  assert.equal(bnBoost.unifiedPostProductionSpec?.targetLoudness, '-14 LUFS / -1 dBTP');
  assert.ok(bnBoost.orderedRealismSkills.length >= 4);

  const threeOnly = buildRealismBoostPack({
    sceneOrScript: 'Close-up portrait with skin SSS, eyes, dust smoke, and brass lamp flicker.',
    targetEngine: 'threejs',
    qualityPreset: 'feature-max',
  });
  assert.equal(threeOnly.blocked, false);
  assert.ok(threeOnly.unifiedThreeJsSpec);
  assert.equal(threeOnly.unifiedAiVideoSpec, undefined);
  assert.equal(threeOnly.unifiedPostProductionSpec, undefined);

  const blockedBoost = buildRealismBoostPack({
    sceneOrScript: 'Render a photoreal close-up face depicting Prophet Muhammad speaking.',
  });
  assert.equal(blockedBoost.blocked, true);
});

