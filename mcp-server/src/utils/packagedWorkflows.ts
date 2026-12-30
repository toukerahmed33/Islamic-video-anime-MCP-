/**
 * Packaged workflow definitions & deterministic validator/runner for HIWS MCP Server.
 * Zero `node:*` imports so Cloudflare Workers bundles remain cleanly portable.
 *
 * NOTE: Does NOT access browser IndexedDB. Custom workflows stored in browser
 * IndexedDB must be explicitly supplied by the user when calling `validate_workflow`.
 */
import { checkIslamicAndHistoricalSafeguards, sanitizeText } from './safeguards';

export interface PackagedWorkflowStep {
  stepKey: string;
  orderIndex: number;
  name: string;
  stepType: 'research' | 'visual' | 'production' | 'quality' | 'export';
  subtype: string;
  dependencies: string[];
  requiredInputs: string[];
  approvalGate: string;
  outputFormat: 'structured' | 'markdown' | 'json' | 'csv';
}

export interface PackagedWorkflow {
  id: string;
  name: string;
  category: string;
  version: number;
  description: string;
  requiredInputs: string[];
  steps: PackagedWorkflowStep[];
}

export const PACKAGED_WORKFLOWS: PackagedWorkflow[] = [
  {
    id: 'wf-historical-documentary',
    name: 'Historical Documentary',
    category: 'Documentary Production',
    version: 1,
    description: '11-step documentary pipeline from research planning and source verification to camera/audio, historical QA, and export.',
    requiredInputs: ['topic', 'period', 'region', 'target_duration_sec'],
    steps: [
      { stepKey: 'research_plan', orderIndex: 0, name: 'Research Planning', stepType: 'research', subtype: 'Historical research', dependencies: [], requiredInputs: ['topic', 'period', 'region'], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'claim_org', orderIndex: 1, name: 'Historical Claim Organization', stepType: 'research', subtype: 'Claim validation', dependencies: ['research_plan'], requiredInputs: ['topic'], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'source_verify', orderIndex: 2, name: 'Source Verification', stepType: 'research', subtype: 'Source verification', dependencies: ['claim_org'], requiredInputs: ['period'], approvalGate: 'disputed_claims', outputFormat: 'structured' },
      { stepKey: 'timeline', orderIndex: 3, name: 'Historical Timeline', stepType: 'research', subtype: 'Timeline creation', dependencies: ['source_verify'], requiredInputs: ['period'], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'script_structure', orderIndex: 4, name: 'Script Structure', stepType: 'production', subtype: 'Script analysis', dependencies: ['timeline'], requiredInputs: ['topic', 'target_duration_sec'], approvalGate: 'none', outputFormat: 'markdown' },
      { stepKey: 'scene_breakdown', orderIndex: 5, name: 'Scene Breakdown', stepType: 'production', subtype: 'Scene breakdown', dependencies: ['script_structure'], requiredInputs: ['target_duration_sec'], approvalGate: 'fictionalized_dialogue', outputFormat: 'structured' },
      { stepKey: 'visual_plan', orderIndex: 6, name: 'Visual Production Plan', stepType: 'visual', subtype: 'Environment design', dependencies: ['scene_breakdown'], requiredInputs: ['period', 'region'], approvalGate: 'uncertain_visual', outputFormat: 'structured' },
      { stepKey: 'camera_plan', orderIndex: 7, name: 'Camera Plan', stepType: 'production', subtype: 'Camera planning', dependencies: ['visual_plan'], requiredInputs: [], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'audio_plan', orderIndex: 8, name: 'Audio Plan', stepType: 'production', subtype: 'Audio planning', dependencies: ['scene_breakdown'], requiredInputs: [], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'historical_qa', orderIndex: 9, name: 'Historical QA', stepType: 'quality', subtype: 'Historical QA', dependencies: ['camera_plan', 'audio_plan'], requiredInputs: [], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'export', orderIndex: 10, name: 'Export Production Package', stepType: 'export', subtype: 'Production package', dependencies: ['historical_qa'], requiredInputs: [], approvalGate: 'final_export', outputFormat: 'markdown' },
    ],
  },
  {
    id: 'wf-character-production',
    name: 'Historical Character Production',
    category: 'Character Production',
    version: 1,
    description: '7-step character archetype workflow covering context, evidence, costume, consistency sheet, prompt, and historical QA.',
    requiredInputs: ['character_role', 'period', 'region'],
    steps: [
      { stepKey: 'hist_context', orderIndex: 0, name: 'Historical Context', stepType: 'research', subtype: 'Historical research', dependencies: [], requiredInputs: ['character_role', 'period', 'region'], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'evidence_review', orderIndex: 1, name: 'Evidence Review', stepType: 'research', subtype: 'Source verification', dependencies: ['hist_context'], requiredInputs: [], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'character_profile', orderIndex: 2, name: 'Character Profile', stepType: 'visual', subtype: 'Character design', dependencies: ['evidence_review'], requiredInputs: ['character_role'], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'costume_spec', orderIndex: 3, name: 'Costume Specification', stepType: 'visual', subtype: 'Costume design', dependencies: ['character_profile'], requiredInputs: ['period', 'region'], approvalGate: 'uncertain_visual', outputFormat: 'structured' },
      { stepKey: 'consistency_sheet', orderIndex: 4, name: 'Character Consistency Sheet', stepType: 'quality', subtype: 'Character continuity', dependencies: ['costume_spec'], requiredInputs: [], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'visual_prompt', orderIndex: 5, name: 'Visual Prompt Generation', stepType: 'visual', subtype: 'Character design', dependencies: ['consistency_sheet'], requiredInputs: [], approvalGate: 'none', outputFormat: 'markdown' },
      { stepKey: 'historical_qa', orderIndex: 6, name: 'Historical QA', stepType: 'quality', subtype: 'Historical QA', dependencies: ['visual_prompt'], requiredInputs: [], approvalGate: 'final_export', outputFormat: 'structured' },
    ],
  },
  {
    id: 'wf-city-reconstruction',
    name: 'Historical City Reconstruction',
    category: 'Environment & City',
    version: 1,
    description: '7-step urban reconstruction pipeline with century lock, geography, architecture, street design, and anachronism QA.',
    requiredInputs: ['city', 'period', 'geography'],
    steps: [
      { stepKey: 'period_scope', orderIndex: 0, name: 'Historical Period', stepType: 'research', subtype: 'Timeline creation', dependencies: [], requiredInputs: ['city', 'period'], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'geo_context', orderIndex: 1, name: 'Geographic Context', stepType: 'research', subtype: 'Historical research', dependencies: ['period_scope'], requiredInputs: ['geography'], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'evidence_audit', orderIndex: 2, name: 'Available Evidence', stepType: 'research', subtype: 'Source verification', dependencies: ['geo_context'], requiredInputs: [], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'arch_analysis', orderIndex: 3, name: 'Architecture Analysis', stepType: 'visual', subtype: 'Architecture design', dependencies: ['evidence_audit'], requiredInputs: ['city', 'period'], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'street_design', orderIndex: 4, name: 'Street and Environment Design', stepType: 'visual', subtype: 'Environment design', dependencies: ['arch_analysis'], requiredInputs: ['geography'], approvalGate: 'uncertain_visual', outputFormat: 'structured' },
      { stepKey: 'recon_spec', orderIndex: 5, name: 'Visual Reconstruction Specification', stepType: 'visual', subtype: 'Environment design', dependencies: ['street_design'], requiredInputs: [], approvalGate: 'none', outputFormat: 'markdown' },
      { stepKey: 'anachronism_qa', orderIndex: 6, name: 'Anachronism QA', stepType: 'quality', subtype: 'Anachronism detection', dependencies: ['recon_spec'], requiredInputs: [], approvalGate: 'final_export', outputFormat: 'structured' },
    ],
  },
  {
    id: 'wf-3d-educational-video',
    name: '3D Animated Educational Video',
    category: '3D Animated Video',
    version: 1,
    description: '11-step pre-production workflow from script analysis and bibles to storyboard, camera, lighting, audio, continuity QA, and export.',
    requiredInputs: ['title', 'period', 'script', 'target_duration_sec'],
    steps: [
      { stepKey: 'script_input', orderIndex: 0, name: 'Script Input', stepType: 'production', subtype: 'Script analysis', dependencies: [], requiredInputs: ['title', 'script'], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'script_analysis', orderIndex: 1, name: 'Script Analysis', stepType: 'production', subtype: 'Script analysis', dependencies: ['script_input'], requiredInputs: ['script', 'target_duration_sec'], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'scene_breakdown', orderIndex: 2, name: 'Scene Breakdown', stepType: 'production', subtype: 'Scene breakdown', dependencies: ['script_analysis'], requiredInputs: ['target_duration_sec'], approvalGate: 'fictionalized_dialogue', outputFormat: 'structured' },
      { stepKey: 'char_bible', orderIndex: 3, name: 'Character Bible', stepType: 'quality', subtype: 'Character continuity', dependencies: ['scene_breakdown'], requiredInputs: [], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'env_bible', orderIndex: 4, name: 'Environment Bible', stepType: 'quality', subtype: 'Environment continuity', dependencies: ['scene_breakdown'], requiredInputs: ['period'], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'storyboard', orderIndex: 5, name: 'Storyboard Planning', stepType: 'production', subtype: 'Storyboard specification', dependencies: ['char_bible', 'env_bible'], requiredInputs: [], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'camera', orderIndex: 6, name: 'Camera Planning', stepType: 'production', subtype: 'Camera planning', dependencies: ['storyboard'], requiredInputs: [], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'lighting', orderIndex: 7, name: 'Lighting Planning', stepType: 'production', subtype: 'Lighting planning', dependencies: ['storyboard'], requiredInputs: [], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'audio', orderIndex: 8, name: 'Dialogue and Audio Planning', stepType: 'production', subtype: 'Audio planning', dependencies: ['scene_breakdown'], requiredInputs: [], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'continuity_qa', orderIndex: 9, name: 'Continuity QA', stepType: 'quality', subtype: 'Historical QA', dependencies: ['camera', 'lighting', 'audio'], requiredInputs: [], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'export', orderIndex: 10, name: 'Export Production Package', stepType: 'export', subtype: 'Production package', dependencies: ['continuity_qa'], requiredInputs: [], approvalGate: 'final_export', outputFormat: 'markdown' },
    ],
  },
  {
    id: 'wf-islamic-verification',
    name: 'Islamic History Verification',
    category: 'Islamic Verification',
    version: 1,
    description: '8-step evidence review separating Qur\'an, hadith, grading caution, historical sources, and scholarly disagreement without fabricating ijma or authenticity.',
    requiredInputs: ['claim', 'period'],
    steps: [
      { stepKey: 'claim_collect', orderIndex: 0, name: 'Claim Collection', stepType: 'research', subtype: 'Claim validation', dependencies: [], requiredInputs: ['claim', 'period'], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'quran_check', orderIndex: 1, name: "Qur'an Reference Check", stepType: 'quality', subtype: 'Islamic source verification', dependencies: ['claim_collect'], requiredInputs: [], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'hadith_org', orderIndex: 2, name: 'Hadith Reference Organization', stepType: 'quality', subtype: 'Islamic source verification', dependencies: ['claim_collect'], requiredInputs: [], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'hadith_grading', orderIndex: 3, name: 'Hadith Grading Review', stepType: 'quality', subtype: 'Islamic source verification', dependencies: ['hadith_org'], requiredInputs: [], approvalGate: 'disputed_claims', outputFormat: 'structured' },
      { stepKey: 'source_compare', orderIndex: 4, name: 'Historical Source Comparison', stepType: 'research', subtype: 'Source verification', dependencies: ['quran_check', 'hadith_grading'], requiredInputs: [], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'disagreement', orderIndex: 5, name: 'Scholarly Disagreement Identification', stepType: 'quality', subtype: 'Islamic source verification', dependencies: ['source_compare'], requiredInputs: [], approvalGate: 'disputed_claims', outputFormat: 'structured' },
      { stepKey: 'evidence_summary', orderIndex: 6, name: 'Evidence Summary', stepType: 'research', subtype: 'Source verification', dependencies: ['disagreement'], requiredInputs: [], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'final_report', orderIndex: 7, name: 'Final Verification Report', stepType: 'export', subtype: 'Markdown', dependencies: ['evidence_summary'], requiredInputs: [], approvalGate: 'final_export', outputFormat: 'markdown' },
    ],
  },
  {
    id: 'wf-vertical-islamic-story',
    name: 'Vertical Islamic Story Short (9:16)',
    category: '3D Animated Video',
    version: 1,
    description: 'Android-first 7-step pre-production workflow for 60–150s stylized 3D Islamic story shorts with verification gate, hook script, Character Bibles, pacing, captions, and Wardrobe-Rule I2V prompts.',
    requiredInputs: ['title', 'period', 'style_mode', 'target_duration_sec', 'story_premise'],
    steps: [
      { stepKey: 'verification_gate', orderIndex: 0, name: 'Story Verification Gate', stepType: 'quality', subtype: 'Islamic source verification', dependencies: [], requiredInputs: ['story_premise', 'period', 'style_mode'], approvalGate: 'disputed_claims', outputFormat: 'structured' },
      { stepKey: 'hook_script', orderIndex: 1, name: 'Hook & Script Beat Sheet', stepType: 'production', subtype: 'Script analysis', dependencies: ['verification_gate'], requiredInputs: ['title', 'target_duration_sec', 'story_premise'], approvalGate: 'fictionalized_dialogue', outputFormat: 'markdown' },
      { stepKey: 'character_bibles', orderIndex: 2, name: 'Character Evolution & Env Bibles', stepType: 'visual', subtype: 'Character design', dependencies: ['hook_script'], requiredInputs: ['period', 'style_mode'], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'shots_transitions', orderIndex: 3, name: 'Shot List, Transitions & Pacing', stepType: 'production', subtype: 'Shot planning', dependencies: ['character_bibles'], requiredInputs: ['target_duration_sec'], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'audio_captions', orderIndex: 4, name: 'Audio, Comedy Beats & Captions', stepType: 'production', subtype: 'Audio planning', dependencies: ['shots_transitions'], requiredInputs: [], approvalGate: 'none', outputFormat: 'structured' },
      { stepKey: 'prompt_package', orderIndex: 5, name: 'Visual & I2V Prompt Package', stepType: 'visual', subtype: 'Storyboard specification', dependencies: ['audio_captions'], requiredInputs: [], approvalGate: 'uncertain_visual', outputFormat: 'markdown' },
      { stepKey: 'final_qa_export', orderIndex: 6, name: 'Final Historical & Respectful QA Export', stepType: 'export', subtype: 'Production package', dependencies: ['prompt_package'], requiredInputs: [], approvalGate: 'final_export', outputFormat: 'markdown' },
    ],
  },
  {
    id: 'wf-advanced-documentary-pipeline',
    name: 'Advanced Documentary Animation Pipeline (11 Stages)',
    category: 'Documentary Production',
    version: 1,
    description: 'Script-driven 11-stage cinematic documentary workflow supporting manual approval gates or automatic progression across script intelligence, historical claims, bibles, dynamic scenes/shots, cinematography, audio, QA, and multi-format export.',
    requiredInputs: ['script', 'title', 'aspect_ratio', 'production_mode'],
    steps: [
      { stepKey: 'stage_1_parse', orderIndex: 0, name: 'Stage 1: Parse the script', stepType: 'production', subtype: 'Script intelligence', dependencies: [], requiredInputs: ['script'], approvalGate: 'none', outputFormat: 'json' },
      { stepKey: 'stage_2_structure', orderIndex: 1, name: 'Stage 2: Narrative structure and key events', stepType: 'production', subtype: 'Documentary story architect', dependencies: ['stage_1_parse'], requiredInputs: ['script'], approvalGate: 'none', outputFormat: 'json' },
      { stepKey: 'stage_3_claims', orderIndex: 2, name: 'Stage 3: Historical claims and evidence', stepType: 'research', subtype: 'Historical research verification', dependencies: ['stage_2_structure'], requiredInputs: ['script'], approvalGate: 'disputed_claims', outputFormat: 'json' },
      { stepKey: 'stage_4_world_chars', orderIndex: 3, name: 'Stage 4: Characters, locations and environments', stepType: 'visual', subtype: 'Character & Environment Bibles', dependencies: ['stage_3_claims'], requiredInputs: ['script'], approvalGate: 'uncertain_visual', outputFormat: 'json' },
      { stepKey: 'stage_5_visual_strategy', orderIndex: 4, name: 'Stage 5: Visual storytelling strategy', stepType: 'visual', subtype: 'Cinematic composition', dependencies: ['stage_4_world_chars'], requiredInputs: ['production_mode'], approvalGate: 'none', outputFormat: 'json' },
      { stepKey: 'stage_6_scenes_shots', orderIndex: 5, name: 'Stage 6: Divide script into scenes and shots', stepType: 'production', subtype: 'Variable scene & shot breakdown', dependencies: ['stage_5_visual_strategy'], requiredInputs: ['script'], approvalGate: 'fictionalized_dialogue', outputFormat: 'json' },
      { stepKey: 'stage_7_camera_light_anim', orderIndex: 6, name: 'Stage 7: Camera, lighting and animation instructions', stepType: 'production', subtype: 'Cinematography & animation', dependencies: ['stage_6_scenes_shots'], requiredInputs: [], approvalGate: 'none', outputFormat: 'json' },
      { stepKey: 'stage_8_audio', orderIndex: 7, name: 'Stage 8: Narration, dialogue and sound plans', stepType: 'production', subtype: 'Voice, soundscape & music', dependencies: ['stage_6_scenes_shots'], requiredInputs: [], approvalGate: 'none', outputFormat: 'json' },
      { stepKey: 'stage_9_prompts', orderIndex: 8, name: 'Stage 9: Image and video generation prompts', stepType: 'visual', subtype: 'Storyboard prompts', dependencies: ['stage_7_camera_light_anim', 'stage_8_audio'], requiredInputs: [], approvalGate: 'uncertain_visual', outputFormat: 'markdown' },
      { stepKey: 'stage_10_qa', orderIndex: 9, name: 'Stage 10: Continuity and historical quality checks', stepType: 'quality', subtype: 'Documentary quality control', dependencies: ['stage_9_prompts'], requiredInputs: [], approvalGate: 'disputed_claims', outputFormat: 'json' },
      { stepKey: 'stage_11_export', orderIndex: 10, name: 'Stage 11: Final production package export', stepType: 'export', subtype: 'Multi-format validated export', dependencies: ['stage_10_qa'], requiredInputs: [], approvalGate: 'final_export', outputFormat: 'json' },
    ],
  },
];

export function validatePackagedWorkflowSteps(steps: Array<{ stepKey: string; dependencies: string[]; orderIndex?: number }>) {
  const errors: string[] = [];
  const stepKeys = new Set<string>();

  for (const s of steps) {
    if (stepKeys.has(s.stepKey)) {
      errors.push(`Duplicate stepKey "${s.stepKey}".`);
    }
    stepKeys.add(s.stepKey);
  }

  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();
  for (const s of steps) {
    inDegree.set(s.stepKey, 0);
    adj.set(s.stepKey, []);
  }

  for (const s of steps) {
    for (const dep of s.dependencies) {
      if (dep === s.stepKey) {
        errors.push(`Self-dependency on step "${s.stepKey}".`);
        continue;
      }
      if (!stepKeys.has(dep)) {
        errors.push(`Step "${s.stepKey}" depends on unknown step "${dep}".`);
        continue;
      }
      adj.get(dep)!.push(s.stepKey);
      inDegree.set(s.stepKey, (inDegree.get(s.stepKey) ?? 0) + 1);
    }
  }

  const queue = Array.from(stepKeys).filter((k) => (inDegree.get(k) ?? 0) === 0);
  const ordered: string[] = [];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    ordered.push(cur);
    for (const n of adj.get(cur) ?? []) {
      const next = (inDegree.get(n) ?? 0) - 1;
      inDegree.set(n, next);
      if (next === 0) queue.push(n);
    }
  }

  const cycleNodes = Array.from(stepKeys).filter((k) => !ordered.includes(k));
  if (cycleNodes.length > 0) {
    errors.push(`Circular dependency detected involving: ${cycleNodes.join(', ')}.`);
  }

  return {
    valid: errors.length === 0,
    errors,
    orderedStepKeys: ordered,
    cycleNodes,
  };
}

export function runPackagedLocalWorkflow(
  workflow: PackagedWorkflow,
  rawInputs: Record<string, string>
): {
  ok: boolean;
  error?: string;
  runId: string;
  executionMode: 'local-rule-based';
  workflowId: string;
  workflowName: string;
  status: 'completed' | 'waiting_approval';
  pendingApprovalSteps: string[];
  orderedSteps: Array<{
    stepKey: string;
    name: string;
    stepType: string;
    status: string;
    approvalGate: string;
    summary: string;
    warnings: string[];
  }>;
  overallWarnings: string[];
} {
  const safeInputs: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawInputs)) {
    safeInputs[sanitizeText(k, 80)] = sanitizeText(v, 5_000);
  }

  const safeguard = checkIslamicAndHistoricalSafeguards(Object.values(safeInputs).join('\n'));
  if (safeguard.blocked) {
    return {
      ok: false,
      error: safeguard.blockReason ?? 'Blocked by HIWS safeguard.',
      runId: '',
      executionMode: 'local-rule-based',
      workflowId: workflow.id,
      workflowName: workflow.name,
      status: 'waiting_approval',
      pendingApprovalSteps: [],
      orderedSteps: [],
      overallWarnings: safeguard.warnings,
    };
  }

  const graph = validatePackagedWorkflowSteps(workflow.steps);
  if (!graph.valid) {
    return {
      ok: false,
      error: graph.errors.join(' '),
      runId: '',
      executionMode: 'local-rule-based',
      workflowId: workflow.id,
      workflowName: workflow.name,
      status: 'waiting_approval',
      pendingApprovalSteps: [],
      orderedSteps: [],
      overallWarnings: safeguard.warnings,
    };
  }

  const stepMap = new Map(workflow.steps.map((s) => [s.stepKey, s]));
  const pendingApprovalSteps = workflow.steps
    .filter((s) => s.approvalGate !== 'none')
    .map((s) => `${s.stepKey} (${s.approvalGate})`);

  const orderedSteps = graph.orderedStepKeys.map((key) => {
    const step = stepMap.get(key)!;
    const isGate = step.approvalGate !== 'none';
    return {
      stepKey: step.stepKey,
      name: step.name,
      stepType: step.stepType,
      status: isGate ? 'requires_human_review' : 'completed_local',
      approvalGate: step.approvalGate,
      summary: `Executed locally via deterministic rule-based template for ${step.subtype}.`,
      warnings: isGate
        ? [`Human approval gate (${step.approvalGate}) flagged — review before finalizing.`]
        : [],
    };
  });

  return {
    ok: true,
    runId: `mcp-wf-run-${Date.now()}`,
    executionMode: 'local-rule-based',
    workflowId: workflow.id,
    workflowName: workflow.name,
    status: pendingApprovalSteps.length > 0 ? 'waiting_approval' : 'completed',
    pendingApprovalSteps,
    orderedSteps,
    overallWarnings: [
      ...safeguard.warnings,
      'Local rule-based execution only — no external LLM, web search, or video rendering occurred.',
    ],
  };
}
