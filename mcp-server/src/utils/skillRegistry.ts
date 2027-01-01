/**
 * Unified 50-Skill Registry, Resolver, Renderer & Multi-Scope Auto-Router.
 *
 * Bridges all 3 HIWS skill collections into one consistent instructional API:
 * - Core Studio Skills (10)
 * - Advanced Documentary Animation Skills (19)
 * - MovieLook Vocabulary Skills (21)
 *
 * Zero `node:*` imports — 100% Cloudflare Workers compatible.
 */
import { CORE_SKILL_PLAYBOOKS } from './corePlaybooks';
import {
  getLanguageDisplayName,
  resolveLanguagePolicy,
} from './languagePolicy';
import {
  DOCUMENTARY_SKILLS,
  getEnrichedDocumentarySkill,
  renderDocumentarySkillMarkdown,
} from './documentarySkills';
import {
  MOVIELOOK_CORE_BLUEPRINT,
  getMovielookTermRecipe,
} from './movielookBlueprints';
import {
  MOVIELOOK_SHARED_RULES,
  MOVIELOOK_SHARED_WORKFLOW,
  MOVIELOOK_SKILLS,
  getEnrichedMovielookSkill,
} from './movielookSkills';
import { PACKAGED_SKILLS, type PackagedSkill } from './packagedSkills';
import {
  REALISM_PHASE_META,
  REALISM_SKILLS,
  renderRealismSkillMarkdown,
  type RealismPhase,
  type RealismTargetEngine,
} from './realismSkills';
import { checkIslamicAndHistoricalSafeguards } from './safeguards';

export type SkillScope = 'core' | 'documentary' | 'movielook' | 'realism';

export interface UnifiedSkillRecord {
  id: string;
  name: string;
  scope: SkillScope;
  phase?: RealismPhase;
  categoryId: string;
  version: string;
  status: 'active' | 'disabled';
  description: string;
  tags: string[];
  dependencies: string[];
  routingKeywords: string[];
  markdown: string;
  structured: Record<string, unknown>;
}

export function renderCoreSkillMarkdown(skill: PackagedSkill): string {
  const playbook = CORE_SKILL_PLAYBOOKS[skill.id];
  const lines: string[] = [
    '---',
    `name: ${skill.id}`,
    `title: "${skill.name}"`,
    `description: "${skill.description.replace(/"/g, '\\"')}"`,
    `version: ${skill.version}`,
    `category: "${skill.categoryId}"`,
    `status: ${skill.status}`,
    `tags: [${skill.tags.map((t) => `"${t}"`).join(', ')}]`,
    `dependencies: [${skill.dependencies.map((d) => `"${d}"`).join(', ')}]`,
    '---',
    '',
    `# ${skill.name}`,
    '',
    '## Role & Expertise',
    skill.sections.roleAndExpertise,
    '',
    '## Primary Objective',
    skill.sections.primaryObjective,
    '',
  ];

  if (playbook) {
    lines.push(
      '## Execution Prompt Template (Follow Directly)',
      playbook.executionPromptTemplate,
      '',
      '## Default Parameters & Guardrails',
      ...Object.entries(playbook.defaultParameters).map(([k, v]) => `- \`${k}\`: ${v}`),
      '',
    );
  }

  lines.push(
    '## Required Inputs',
    skill.sections.requiredInputs,
    '',
    '## Step-by-Step Workflow',
    skill.sections.stepByStepWorkflow,
    '',
    '## Rules & Constraints',
    skill.sections.rulesAndConstraints,
    '',
    '## Research Requirements',
    skill.sections.researchRequirements,
    '',
    '## Output Format',
    skill.sections.outputFormat,
    '',
    '## Quality Checklist',
    skill.sections.qualityChecklist,
    '',
  );

  if (playbook) {
    lines.push(
      '## Anti-Patterns (Never Do This)',
      ...playbook.antiPatterns.map((a) => `- ❌ ${a}`),
      '',
      '## BN Worked Example',
      playbook.workedExampleBn,
      '',
    );
  }

  lines.push(
    '## Failure Handling',
    skill.sections.failureHandling,
    '',
    '## Historical & Islamic Integrity Notice',
    '- Never visually depict Prophet Muhammad ﷺ and never fabricate hadith, Qur\'an citations, or consensus claims.',
    '- Pre-production planning specification only; does NOT render MP4 or MP3 directly.',
    '',
  );
  return lines.join('\n');
}

function renderMovielookMarkdownForRegistry(id: string): string {
  const skill = MOVIELOOK_SKILLS.find((s) => s.id === id)!;
  const enriched = getEnrichedMovielookSkill(skill);
  const lines: string[] = [
    '---',
    `name: ${skill.id}`,
    `description: "${skill.description.replace(/"/g, '\\"')}"`,
    `version: ${skill.version}`,
    `category: "${skill.group}"`,
    `tags: [${skill.tags.map((t) => `"${t}"`).join(', ')}]`,
    `dependencies: [${skill.dependencies.map((d) => `"${d}"`).join(', ')}]`,
    '---',
    '',
    `# ${skill.name}`,
    '',
    '## Core Rules (Hard Constraints)',
    ...MOVIELOOK_SHARED_RULES.map((r) => `- ${r}`),
    '',
    '## Execution Workflow',
    ...MOVIELOOK_SHARED_WORKFLOW.map((w, i) => `${i + 1}. ${w}`),
    '',
    '## 10 Technical Terms — Full Executable Blueprint',
    '| # | Term | Visible Change | Default Params | Bangla Reel Narration (≤9 words) |',
    '|---|---|---|---|---|',
    ...enriched.terms.map(
      (t) =>
        `| ${t.number}/10 | **${t.term}** | ${t.visibleChange} | \`${JSON.stringify(t.defaultParams)}\` | ${t.banglaNarrationLine} |`
    ),
    '',
    '## Code Recipes, Toggle Checks & Anti-Patterns',
    ...enriched.terms.flatMap((t) => [
      `### ${t.number}/10 — ${t.term}`,
      `- **Code / Shader Recipe:** \`${t.threeJsSnippet}\``,
      `- **Toggle Verification:** ${t.verificationRule}`,
      `- **Avoid:** ${t.avoidList}`,
      '',
    ]),
    '## Shared Timeline & Performance Budget',
    `- **Total Length:** ${MOVIELOOK_CORE_BLUEPRINT.timelineDefaults.totalDurationSec}s (${MOVIELOOK_CORE_BLUEPRINT.timelineDefaults.hookBlockoutSec} | ${MOVIELOOK_CORE_BLUEPRINT.timelineDefaults.stepIntervalSec} | ${MOVIELOOK_CORE_BLUEPRINT.timelineDefaults.payoffSec})`,
    `- **Mandatory Time Arc:** ${MOVIELOOK_CORE_BLUEPRINT.timelineDefaults.timeArc}`,
    ...MOVIELOOK_CORE_BLUEPRINT.performanceBudget.map((p) => `- ${p}`),
    '',
    '## Single-HTML Three.js Starter Skeleton (Pinned v0.170.0)',
    '```html',
    MOVIELOOK_CORE_BLUEPRINT.singleHtmlTemplate,
    '```',
  ];
  if (skill.hiwsNote) {
    lines.push('', '## HIWS Compatibility & Safeguard Note', `- ${skill.hiwsNote}`);
  }
  lines.push(
    '',
    '## Honest Scope & Islamic Safeguards',
    ...MOVIELOOK_CORE_BLUEPRINT.historicalIslamicSafeguards.map((s) => `- ${s}`),
    '- Pre-production code-animation instructions only — does NOT render MP4 files directly.',
    '',
  );
  return lines.join('\n');
}

export function getAllUnifiedSkills(): UnifiedSkillRecord[] {
  const core: UnifiedSkillRecord[] = PACKAGED_SKILLS.map((s) => ({
    id: s.id,
    name: s.name,
    scope: 'core',
    categoryId: s.categoryId,
    version: s.version,
    status: s.status,
    description: s.description,
    tags: s.tags,
    dependencies: s.dependencies,
    routingKeywords: s.routingKeywords,
    markdown: renderCoreSkillMarkdown(s),
    structured: {
      id: s.id,
      name: s.name,
      scope: 'core',
      categoryId: s.categoryId,
      version: s.version,
      status: s.status,
      dependencies: s.dependencies,
      sections: s.sections,
      playbook: CORE_SKILL_PLAYBOOKS[s.id] ?? null,
    },
  }));

  const doc: UnifiedSkillRecord[] = DOCUMENTARY_SKILLS.map((s) => ({
    id: s.id,
    name: s.name,
    scope: 'documentary',
    categoryId: s.group,
    version: s.version,
    status: 'active',
    description: s.description,
    tags: s.tags,
    dependencies: s.dependencies,
    routingKeywords: s.routingKeywords,
    markdown: renderDocumentarySkillMarkdown(s),
    structured: {
      ...getEnrichedDocumentarySkill(s),
      scope: 'documentary',
      status: 'active',
    },
  }));

  const ml: UnifiedSkillRecord[] = MOVIELOOK_SKILLS.map((s) => ({
    id: s.id,
    name: s.name,
    scope: 'movielook',
    categoryId: s.group,
    version: s.version,
    status: 'active',
    description: s.description,
    tags: s.tags,
    dependencies: s.dependencies,
    routingKeywords: s.routingKeywords,
    markdown: renderMovielookMarkdownForRegistry(s.id),
    structured: {
      ...getEnrichedMovielookSkill(s),
      scope: 'movielook',
      status: 'active',
    },
  }));

  const realism: UnifiedSkillRecord[] = REALISM_SKILLS.map((s) => ({
    id: s.id,
    name: s.name,
    scope: 'realism',
    phase: s.phase,
    categoryId: `realism-phase-${s.phase}`,
    version: s.version,
    status: 'active',
    description: s.description,
    tags: s.tags,
    dependencies: s.dependencies,
    routingKeywords: s.routingKeywords,
    markdown: renderRealismSkillMarkdown(s),
    structured: {
      ...s,
      scope: 'realism',
      phaseLabel: REALISM_PHASE_META[s.phase].label,
      status: 'active',
    },
  }));

  return [...core, ...doc, ...ml, ...realism];
}

export function getUnifiedSkill(id: string): UnifiedSkillRecord | undefined {
  const norm = id.trim().toLowerCase();
  return getAllUnifiedSkills().find((s) => s.id.toLowerCase() === norm);
}

export function suggestSimilarSkillIds(query: string, limit = 5): string[] {
  const q = query.trim().toLowerCase();
  const tokens = q.split(/[-_\s]+/).filter((t) => t.length >= 2);
  return getAllUnifiedSkills()
    .map((s) => {
      let score = 0;
      const hay = `${s.id} ${s.name} ${s.tags.join(' ')}`.toLowerCase();
      if (s.id.includes(q) || q.includes(s.id)) score += 10;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 3;
      }
      return { id: s.id, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.id);
}

export function resolveUnifiedSkills(
  requestedIds: string[],
  includeDependencies = true
): {
  ordered: UnifiedSkillRecord[];
  unknown: Array<{ id: string; suggestions: string[] }>;
  disabled: string[];
  dependencyIdsAdded: string[];
} {
  const all = getAllUnifiedSkills();
  const byId = new Map(all.map((s) => [s.id.toLowerCase(), s]));
  const unknown: Array<{ id: string; suggestions: string[] }> = [];
  const disabled: string[] = [];
  const requestedSet = new Set<string>();

  for (const rawId of requestedIds) {
    const norm = rawId.trim().toLowerCase();
    const skill = byId.get(norm);
    if (!skill) {
      unknown.push({ id: rawId, suggestions: suggestSimilarSkillIds(rawId) });
      continue;
    }
    if (skill.status !== 'active') {
      disabled.push(skill.id);
      continue;
    }
    requestedSet.add(skill.id);
  }

  const visited = new Set<string>();
  const visiting = new Set<string>();
  const ordered: UnifiedSkillRecord[] = [];
  const dependencyIdsAdded: string[] = [];

  const visit = (skillId: string) => {
    if (visited.has(skillId) || visiting.has(skillId)) return;
    const skill = byId.get(skillId.toLowerCase());
    if (!skill || skill.status !== 'active') return;
    visiting.add(skillId);
    if (includeDependencies) {
      for (const dep of skill.dependencies) {
        visit(dep);
      }
    }
    visiting.delete(skillId);
    visited.add(skillId);
    ordered.push(skill);
    if (!requestedSet.has(skill.id)) {
      dependencyIdsAdded.push(skill.id);
    }
  };

  for (const id of requestedSet) visit(id);
  return { ordered, unknown, disabled, dependencyIdsAdded };
}

export type UnifiedTargetFormat =
  | 'auto'
  | 'vertical-9x16'
  | 'documentary'
  | 'city-reconstruction'
  | 'character-design'
  | 'verification-only'
  | 'movielook-reel';

const MOVIELOOK_PATTERN =
  /\b(movielook|three\.?js|glsl|shader|plain build|movie scene|10 words|blockout|veo|kling|runway|reel script|gerstner|caustics|bloom|aces)\b|মুভিলুক|রিল স্ক্রিপ্ট|১০ শব্দ|শেডার/i;
const SHORT_VIDEO_PATTERN =
  /\b(short|shorts|reel|reels|tiktok|vertical|9:16|capcut|youtube short|i2v|dreamina|vidu|pixverse)\b|শর্টস|রিলস|টিকটক|ভার্টিক্যাল|ক্যাপকাট/i;
const DOC_PATTERN =
  /\b(documentary|2\.5d|parallax|long-form|narration|essay)\b|ডকুমেন্টারি|প্যারালাক্স/i;
const CITY_PATTERN =
  /\b(city|urban|baghdad|cordoba|cairo|damascus|granada|mosque|street|canal|basra|architecture)\b|শহর|বাগদাদ|আব্বাসীয়|বসরা|স্থাপত্য|খাল/i;
const CHAR_PATTERN =
  /\b(character|costume|robe|turban|archetype|portrait|outfit)\b|চরিত্র|পোশাক/i;
const VERIFY_PATTERN =
  /\b(hadith|quran|qur'an|isnad|ijma|verify|verification|authentic|bukhari|muslim|tafsir|source)\b|হাদীস|কোরআন|যাচাই|রেফারেন্স|ইজমা/i;
const STORY_PATTERN =
  /\b(story|tale|anecdote|script|scene|video|dialogue|moral|judge|qadi|thief|friend|trust)\b|গল্প|স্ক্রিপ্ট|ভিডিও|সংলাপ|বিচারক|কাজি|চোর|আমানত/i;

/**
 * Upgraded cross-scope Auto Skill Router covering ALL 50 HIWS skills
 * (10 core + 19 documentary + 21 MovieLook) in DAG prerequisite order.
 */
export function selectSkillsAcrossAll50(options: {
  scriptOrPrompt: string;
  targetFormat?: UnifiedTargetFormat;
  targetDurationSec?: number;
  maxSkills?: number;
  outputLanguage?: string;
}) {
  const all = getAllUnifiedSkills();
  const byId = new Map(all.map((s) => [s.id, s]));
  const text = options.scriptOrPrompt.toLowerCase();
  const safeguardCheck = checkIslamicAndHistoricalSafeguards(options.scriptOrPrompt);
  const outputLanguagePolicy = resolveLanguagePolicy(options.scriptOrPrompt, undefined, options.outputLanguage);

  const hasMovielook = MOVIELOOK_PATTERN.test(options.scriptOrPrompt);
  const hasShort = SHORT_VIDEO_PATTERN.test(options.scriptOrPrompt);
  const hasDoc = DOC_PATTERN.test(options.scriptOrPrompt);
  const hasCity = CITY_PATTERN.test(options.scriptOrPrompt);
  const hasChar = CHAR_PATTERN.test(options.scriptOrPrompt);
  const hasVerify = VERIFY_PATTERN.test(options.scriptOrPrompt);
  const hasStory = STORY_PATTERN.test(options.scriptOrPrompt);
  const hasBengali = outputLanguagePolicy.outputLanguages.includes('bn');
  const shortDuration = typeof options.targetDurationSec === 'number' && options.targetDurationSec <= 180;

  const signals: string[] = [];
  if (hasMovielook) signals.push('MovieLook / Three.js cinematic build');
  if (hasShort || shortDuration) signals.push('short-form vertical 9:16');
  if (hasDoc) signals.push('documentary / 2.5D');
  if (hasCity) signals.push('historical city / architecture');
  if (hasChar) signals.push('character / costume design');
  if (hasVerify) signals.push('Islamic source / hadith verification');
  if (hasStory) signals.push('narrative storytelling / video script');
  signals.push(`output language (${outputLanguagePolicy.mode}): ${outputLanguagePolicy.outputLanguages.join(' + ')}`);

  let detectedFormat: Exclude<UnifiedTargetFormat, 'auto'> = 'vertical-9x16';
  if (options.targetFormat && options.targetFormat !== 'auto') {
    detectedFormat = options.targetFormat;
  } else if (hasMovielook) {
    detectedFormat = 'movielook-reel';
  } else if (hasVerify && !hasStory && !hasShort && !hasDoc) {
    detectedFormat = 'verification-only';
  } else if (hasShort || (hasStory && !hasDoc) || shortDuration) {
    detectedFormat = 'vertical-9x16';
  } else if (hasCity && !hasDoc && !hasStory) {
    detectedFormat = 'city-reconstruction';
  } else if (hasChar && !hasDoc && !hasStory) {
    detectedFormat = 'character-design';
  } else {
    detectedFormat = 'documentary';
  }

  const workflowMap: Record<Exclude<UnifiedTargetFormat, 'auto'>, { id: string; name: string }> = {
    'movielook-reel': { id: 'wf-vertical-islamic-story', name: 'MovieLook Three.js & Reel Production' },
    'vertical-9x16': { id: 'wf-vertical-islamic-story', name: 'Vertical Islamic Story Short (9:16)' },
    documentary: { id: 'wf-advanced-documentary-pipeline', name: 'Advanced Documentary Pipeline (11 Stages)' },
    'city-reconstruction': { id: 'wf-city-reconstruction', name: 'Historical City Reconstruction' },
    'character-design': { id: 'wf-character-production', name: 'Historical Character Production' },
    'verification-only': { id: 'wf-islamic-verification', name: 'Islamic History Verification' },
  };

  const scores = new Map<string, { score: number; reasons: string[] }>();
  const addScore = (id: string, pts: number, reason: string) => {
    if (!byId.has(id)) return;
    const cur = scores.get(id) ?? { score: 0, reasons: [] };
    cur.score += pts;
    if (!cur.reasons.includes(reason)) cur.reasons.push(reason);
    scores.set(id, cur);
  };

  const excludedDisabledSkills: string[] = [];
  for (const skill of all) {
    if (skill.status !== 'active') {
      excludedDisabledSkills.push(skill.id);
      continue;
    }
    let hits = 0;
    const matched: string[] = [];
    for (const kw of skill.routingKeywords) {
      if (text.includes(kw.toLowerCase())) {
        hits += 1;
        if (matched.length < 4) matched.push(kw);
      }
    }
    if (hits > 0) {
      addScore(skill.id, Math.min(hits * 11, 48), `Matched keywords: ${matched.join(', ')}`);
    }
  }

  if (detectedFormat === 'movielook-reel') {
    addScore('movielook-vocabulary', 55, 'Master 10-term MovieLook structure');
    addScore('movielook-camera', 46, 'Cinematic camera choreography');
    addScore('movielook-smooth-motion', 44, 'Delta-time easing and seamless loop');
    addScore('movielook-color-post', 42, 'ACES tone mapping, bloom & grading');
    if (hasBengali) addScore('bengali-voice-and-pronunciation-direction', 38, 'Bengali reel voiceover timing');
  } else if (detectedFormat === 'vertical-9x16') {
    addScore('islamic-story-verification-gate', 52, 'Mandatory pre-script verification gate');
    addScore('vertical-islamic-story-script', 46, 'Core 60–150s retention beat sheet');
    addScore('stylized-3d-character-evolution', 35, 'Consistent Master Anchor planning');
    addScore('adaptive-character-architect', 40, '7-stage adaptive & polishable character DNA');
    addScore('visual-metaphor-and-transitions', 32, 'Time-of-day color cues & transitions');
    addScore('shorts-camera-and-kinetic-captions', 38, '9:16 safe zones & kinetic captions');
    addScore('storyboard-to-production-prompts', 40, 'Wardrobe-Rule I2V production cards');
    addScore('documentary-audio-layering', 30, 'Voice-first ambient & foley balance');
    if (hasBengali) addScore('bengali-voice-and-pronunciation-direction', 37, 'Natural Bengali TTS pacing & pauses');
  } else if (detectedFormat === 'documentary') {
    addScore('script-intelligence', 54, 'Stage 1 documentary script parsing');
    addScore('documentary-story-architect', 46, 'Organic multi-act documentary arc');
    addScore('historical-research-verification', 45, 'Claim classification & source check');
    addScore('historical-world-builder', 42, 'Period-locked Environment Bible');
    addScore('cinematic-lighting-atmosphere', 38, 'Motivated historical lighting');
    addScore('storyboard-and-shot-planner', 36, 'Variable shots & prompt cards');
    if (hasBengali) addScore('bengali-voice-and-pronunciation-direction', 40, 'Bengali narration & pronunciation guide');
  } else if (detectedFormat === 'city-reconstruction') {
    addScore('historical-period-guardrails', 50, 'Strict century lock for architecture');
    addScore('abbasid-urban-research', 45, 'Urban plan & waterway research');
    addScore('historical-world-builder', 44, 'Full Environment Bible spec');
    addScore('scene-25d-parallax-spec', 34, 'Layered architectural establishing shots');
  } else if (detectedFormat === 'character-design') {
    addScore('islamic-story-verification-gate', 48, 'Sacred depiction guardrail');
    addScore('historical-period-guardrails', 42, 'Attested textile accuracy check');
    addScore('adaptive-character-architect', 54, 'Parametric 7-stage & polishable hybrid Character DNA');
    addScore('stylized-3d-character-evolution', 48, 'Silhouette-first Master Anchor');
    addScore('character-continuity-engine', 44, 'Reusable Character Bible locks');
  } else if (detectedFormat === 'verification-only') {
    addScore('islamic-story-verification-gate', 60, 'Primary Islamic source audit');
    addScore('historical-research-verification', 50, 'Atomic claim classification');
    addScore('historical-period-guardrails', 40, 'Era separation check');
  }

  const maxSkills = Math.max(1, Math.min(options.maxSkills ?? 6, 12));
  const topIds = Array.from(scores.entries())
    .sort((a, b) => b[1].score - a[1].score)
    .slice(0, maxSkills)
    .map(([id]) => id);

  const primarySet = new Set(topIds);
  const resolved = resolveUnifiedSkills(topIds, true);

  const selectedSkills = resolved.ordered.map((skill, idx) => {
    const scoreInfo = scores.get(skill.id);
    const includedAsPrerequisite = !primarySet.has(skill.id);
    return {
      id: skill.id,
      name: skill.name,
      scope: skill.scope,
      categoryId: skill.categoryId,
      score: scoreInfo?.score ?? 0,
      selectionReason: includedAsPrerequisite
        ? 'Automatically included as a required prerequisite dependency.'
        : (scoreInfo?.reasons.join('; ') ?? 'Matched studio routing rule.'),
      includedAsPrerequisite,
      executionOrder: idx + 1,
    };
  });

  return {
    detectedFormat,
    outputLanguagePolicy,
    recommendedWorkflowId: workflowMap[detectedFormat].id,
    recommendedWorkflowName: workflowMap[detectedFormat].name,
    selectedSkills,
    excludedDisabledSkills,
    safeguardCheck,
    signalsDetected: signals.length > 0 ? signals : ['default general storytelling'],
  };
}

/**
 * Picks the best scene skill and merges it with camera + smooth-motion +
 * color-post (+ optional sound) into exactly 10 unified executable terms.
 */
export function buildMovielookScenePack(options: {
  scene: string;
  sceneSkillId?: string;
  durationSec?: number;
  aspectRatio?: '9:16' | '16:9' | '1:1';
  includeSound?: boolean;
  historicalIslamic?: boolean;
  ctaKeyword?: string;
  outputLanguage?: string;
}) {
  const safeguardCheck = checkIslamicAndHistoricalSafeguards(options.scene);
  if (safeguardCheck.blocked) {
    return { blocked: true as const, blockReason: safeguardCheck.blockReason ?? 'Prohibited sacred depiction detected.' };
  }

  const outputLanguagePolicy = resolveLanguagePolicy(options.scene, undefined, options.outputLanguage);
  const includesBn = outputLanguagePolicy.outputLanguages.includes('bn');
  const includesEn = outputLanguagePolicy.outputLanguages.includes('en');

  const lower = options.scene.toLowerCase();
  const autoSceneSkill = (): string => {
    if (options.sceneSkillId) {
      const candidate = MOVIELOOK_SKILLS.find((s) => s.id.toLowerCase() === options.sceneSkillId!.trim().toLowerCase());
      if (candidate) return candidate.id;
    }
    const candidates = MOVIELOOK_SKILLS.filter(
      (s) =>
        s.id !== 'movielook-vocabulary' &&
        s.id !== 'movielook-camera' &&
        s.id !== 'movielook-smooth-motion' &&
        s.id !== 'movielook-color-post' &&
        s.id !== 'movielook-sound'
    );
    let bestId = 'movielook-desert';
    let bestHits = 0;
    for (const c of candidates) {
      const hits = c.routingKeywords.filter((kw) => lower.includes(kw.toLowerCase())).length;
      if (hits > bestHits) {
        bestHits = hits;
        bestId = c.id;
      }
    }
    return bestHits > 0 ? bestId : 'movielook-cozy-interior';
  };

  const sceneId = autoSceneSkill();
  const includeSound = options.includeSound ?? true;
  const durationSec = Math.max(20, Math.min(options.durationSec ?? 40, 120));
  const aspectRatio = options.aspectRatio ?? '9:16';
  const historicalIslamic =
    options.historicalIslamic ??
    /islamic|abbasid|baghdad|cordoba|damascus|cairo|mosque|madrasa|caliph|hijaz|caravan|মসজিদ|বাগদাদ|আব্বাসীয়|ইসলাম|بغداد|مسجد|أندلس/i.test(
      options.scene
    );
  const ctaKeyword = (options.ctaKeyword?.trim() || 'MOVIELOOK').toUpperCase();

  const buildEnglishNarrationLine = (termLabel: string, visibleChange: string): string => {
    const shortChange = visibleChange.replace(/\.+$/, '').trim();
    const firstPart = shortChange.split(/[.;]/)[0]?.trim() ?? shortChange;
    const words = firstPart.split(/\s+/).slice(0, 8).join(' ');
    return `${termLabel}. ${words}.`;
  };

  const pickTerms = (skillId: string, numbers: number[]) => {
    const sk = MOVIELOOK_SKILLS.find((s) => s.id === skillId)!;
    return numbers
      .map((num) => {
        const term = sk.terms.find((t) => t.number === num);
        const recipe = getMovielookTermRecipe(skillId, num);
        if (!term || !recipe) return null;
        const swapHistorical =
          historicalIslamic && /neon|cyberpunk|hologram|traffic|cyan and magenta/i.test(`${term.term} ${recipe.avoidList} ${term.buildHint}`);
        const termLabel = swapHistorical ? `${term.term} (historical oil-lamp swap)` : term.term;
        const englishLine = buildEnglishNarrationLine(termLabel, term.visibleChange);
        return {
          sourceSkill: skillId,
          term: termLabel,
          visibleChange: term.visibleChange,
          threeJsSnippet: recipe.threeJsSnippet,
          defaultParams: recipe.defaultParams,
          verificationRule: recipe.verificationRule,
          narrationLine:
            outputLanguagePolicy.primaryLanguage === 'bn'
              ? recipe.banglaNarrationLine
              : englishLine,
          ...(includesEn ? { englishNarrationLine: englishLine } : {}),
          ...(includesBn ? { banglaNarrationLine: recipe.banglaNarrationLine } : {}),
          avoidList: swapHistorical
            ? `${recipe.avoidList} Swap modern neon/tech to brass oil-lamp glow / geometric astrolabe.`
            : recipe.avoidList,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  };

  // Exactly 10 terms: 6 hero terms from scene skill + 1 camera + 1 smooth-motion + 1 color-post + 1 sound/grade
  const sceneTermNums = sceneId === 'movielook-city-night' ? [1, 3, 4, 7, 8, 9] : [1, 2, 4, 6, 7, 9];
  const combinedTerms = [
    ...pickTerms(sceneId, sceneTermNums),
    ...pickTerms('movielook-camera', [9]),
    ...pickTerms('movielook-smooth-motion', [10]),
    ...pickTerms('movielook-color-post', [2]),
    ...(includeSound ? pickTerms('movielook-sound', [1]) : pickTerms('movielook-color-post', [5])),
  ].map((entry, idx) => ({
    step: `${idx + 1}/10`,
    timeRangeSec: `${3 + idx * 3}–${6 + idx * 3}s`,
    ...entry,
  }));

  const usedSkillIds = [
    sceneId,
    'movielook-camera',
    'movielook-smooth-motion',
    'movielook-color-post',
    ...(includeSound ? ['movielook-sound'] : []),
  ];

  const englishReelLines = [
    `0–3s (Hook): "Plain build to movie scene — in 10 words." (Split-screen plain vs final)`,
    ...combinedTerms.map((t) => `${t.timeRangeSec} (${t.step} ${t.term}): "${buildEnglishNarrationLine(t.term, t.visibleChange)}"`),
    `33–${durationSec}s (Payoff & CTA): "Watch the full transformation — comment ${ctaKeyword} for the prompt."`,
  ];

  const banglaReelLines = includesBn
    ? [
        `0–3s (হুক): "সাধারণ ব্লকআউট থেকে সিনেমার দৃশ্য—মাত্র ১০টি শব্দে!" (Split-screen plain vs final)`,
        ...combinedTerms.map((t) => `${t.timeRangeSec} (${t.step} ${t.term}): "${t.banglaNarrationLine ?? ''}"`),
        `33–${durationSec}s (পেঅফ ও CTA): "এখন পুরো রূপান্তরটা দেখুন—প্রম্পট পেতে কমেন্ট করুন: ${ctaKeyword}"`,
      ]
    : undefined;

  const reelScriptByLanguage: Record<string, string[]> = {};
  for (const langCode of outputLanguagePolicy.outputLanguages) {
    if (langCode === 'bn' && banglaReelLines) {
      reelScriptByLanguage.bn = banglaReelLines;
    } else if (langCode === 'en') {
      reelScriptByLanguage.en = englishReelLines;
    } else {
      const langDisplay = getLanguageDisplayName(langCode);
      reelScriptByLanguage[langCode] = [
        `[WRITE THIS SECTION STRICTLY IN ${langDisplay.toUpperCase()} (${langCode}) ONLY — DO NOT LEAVE IN ENGLISH]`,
        `0–3s (Hook): Translate & deliver a crisp 1-sentence hook contrasting plain blockout vs final movie scene.`,
        ...combinedTerms.map(
          (t) => `${t.timeRangeSec} (${t.step} ${t.term}): Adapt visible change "${t.visibleChange}" into <= 9 crisp spoken words in ${langDisplay}.`
        ),
        `33–${durationSec}s (Payoff & CTA): Deliver payoff line ending with comment keyword: ${ctaKeyword}`,
      ];
    }
  }

  const reelScript =
    outputLanguagePolicy.outputLanguages.length === 1
      ? reelScriptByLanguage[outputLanguagePolicy.outputLanguages[0]]
      : outputLanguagePolicy.outputLanguages.flatMap((langCode) => [
          `=== ${getLanguageDisplayName(langCode)} [${langCode}] ===`,
          ...(reelScriptByLanguage[langCode] ?? []),
        ]);

  const activeLangNames = outputLanguagePolicy.outputLanguages.map(getLanguageDisplayName).join(' + ');

  return {
    blocked: false as const,
    honestScopeNotice:
      'Code-based Three.js animation blueprint only — does NOT render MP4 files directly. Run the single HTML file in Claude preview and screen-record if you need MP4.',
    scene: options.scene,
    aspectRatio,
    durationSec,
    historicalIslamicMode: historicalIslamic,
    outputLanguagePolicy,
    timeArc: MOVIELOOK_CORE_BLUEPRINT.timelineDefaults.timeArc,
    usedSkillIds,
    tenTerms: combinedTerms,
    coreBlueprint: MOVIELOOK_CORE_BLUEPRINT,
    reelScript,
    reelScriptByLanguage,
    ...(banglaReelLines ? { banglaReelScript: banglaReelLines } : {}),
    followUpPrompts: {
      buildPrompt: `Use ${usedSkillIds.join(', ')}. Scene: ${options.scene}. Length: ${durationSec}s. Format: ${aspectRatio}. Arc: midday -> sunset -> dusk -> night. Start from plain blockout, add one term every 3 seconds with a 0/10–10/10 counter, per-stage toggles, play/pause, replay. Single HTML file using pinned Three.js v0.170.0 and procedural assets only. ${outputLanguagePolicy.assistantDirective}`,
      smoothFixPrompt: `Motion feels stiff. Using movielook-smooth-motion, fix camera spline path, cubic easing between stages, clamped dt frame-rate independence, and periodic loop seam. Keep visuals identical.`,
      visibilityFixPrompt: `Stage [NUMBER] [TERM] is barely visible. Make its before/after toggle difference obvious using its defaultParams and verificationRule. Change nothing else.`,
      reelScriptPrompt: `Refine this ${durationSec}s reel script strictly in ${activeLangNames} (max 9 spoken words per step) ending with CTA comment keyword: ${ctaKeyword}. ${outputLanguagePolicy.assistantDirective}`,
    },
  };
}

export type RealismQualityPreset = 'shorts-fast' | 'documentary-cinema' | 'feature-max';

/** Alias highlighting full 81-skill coverage while keeping selectSkillsAcrossAll50 backward compatible. */
export const selectSkillsAcrossAll80 = selectSkillsAcrossAll50;

/**
 * Selects top non-redundant skills across the 30-skill hybrid Realism Suite (Phases 1–6)
 * and composes a unified AI Video + Three.js/GLSL/WebAudio + Post-Production upgrade pack.
 */
export function buildRealismBoostPack(options: {
  sceneOrScript: string;
  targetEngine?: RealismTargetEngine;
  qualityPreset?: RealismQualityPreset;
  phases?: RealismPhase[];
  maxSkills?: number;
  historicalIslamic?: boolean;
  outputLanguage?: string;
}) {
  const safeguardCheck = checkIslamicAndHistoricalSafeguards(options.sceneOrScript);
  if (safeguardCheck.blocked) {
    return {
      blocked: true as const,
      blockReason: safeguardCheck.blockReason ?? 'Prohibited sacred depiction detected.',
    };
  }

  const outputLanguagePolicy = resolveLanguagePolicy(options.sceneOrScript, undefined, options.outputLanguage);
  const targetEngine: RealismTargetEngine = options.targetEngine ?? 'hybrid';
  const qualityPreset: RealismQualityPreset = options.qualityPreset ?? 'documentary-cinema';
  const defaultCap = qualityPreset === 'shorts-fast' ? 5 : qualityPreset === 'feature-max' ? 10 : 8;
  const maxSkills = Math.max(3, Math.min(options.maxSkills ?? defaultCap, 12));

  const historicalIslamic =
    options.historicalIslamic ??
    /islamic|abbasid|baghdad|cordoba|damascus|cairo|mosque|madrasa|caliph|hijaz|caravan|মসজিদ|বাগদাদ|আব্বাসীয়|ইসলাম|بغداد|مسجد|أندلس/i.test(
      options.sceneOrScript
    );

  const lower = options.sceneOrScript.toLowerCase();
  const phaseFilter = options.phases && options.phases.length > 0 ? new Set(options.phases) : null;

  const candidates = REALISM_SKILLS.filter((s) => {
    if (phaseFilter && !phaseFilter.has(s.phase)) return false;
    if (targetEngine !== 'hybrid' && !s.targetEngines.includes(targetEngine)) return false;
    return true;
  });

  const scored = candidates.map((skill) => {
    let score = 0;
    const reasons: string[] = [];
    const matchedKeywords = skill.routingKeywords.filter((kw) => lower.includes(kw.toLowerCase()));
    if (matchedKeywords.length > 0) {
      score += Math.min(matchedKeywords.length * 18, 60);
      reasons.push(`Matched scene cues: ${matchedKeywords.slice(0, 4).join(', ')}`);
    }

    // Quality preset weighting
    if (qualityPreset === 'shorts-fast' && (skill.phase === 3 || skill.phase === 6 || skill.id === 'expressive-eyes-and-micro-gaze')) {
      score += 12;
    } else if (qualityPreset === 'documentary-cinema' && (skill.phase === 5 || skill.phase === 6 || skill.phase === 3)) {
      score += 10;
    } else if (qualityPreset === 'feature-max') {
      score += 8;
    }

    if (historicalIslamic && skill.phase === 5) {
      score += 22;
      reasons.push('Boosted for historical Islamic era authenticity');
    }

    // Ensure baseline high-impact picks even on short prompts
    if (
      skill.id === 'aces-color-pipeline-and-film-emulation' ||
      skill.id === 'physical-lens-and-cinema-optics' ||
      skill.id === 'era-purity-and-anachronism-forensics' ||
      skill.id === 'micro-surface-weathering-and-decals'
    ) {
      score += 14;
      if (reasons.length === 0) reasons.push('Core high-impact realism baseline');
    }

    return { skill, score, reasons };
  });

  // Phase diversity selection: pick top 1 from each available phase first, then fill by highest score
  const picked: typeof scored = [];
  const pickedIds = new Set<string>();
  const availablePhases = Array.from(new Set(scored.map((s) => s.skill.phase))).sort((a, b) => a - b);

  for (const ph of availablePhases) {
    if (picked.length >= maxSkills) break;
    const bestInPhase = scored
      .filter((item) => item.skill.phase === ph && !pickedIds.has(item.skill.id))
      .sort((a, b) => b.score - a.score)[0];
    if (bestInPhase && (bestInPhase.score >= 10 || picked.length < 3)) {
      picked.push(bestInPhase);
      pickedIds.add(bestInPhase.skill.id);
    }
  }

  for (const item of scored.sort((a, b) => b.score - a.score)) {
    if (picked.length >= maxSkills) break;
    if (!pickedIds.has(item.skill.id)) {
      picked.push(item);
      pickedIds.add(item.skill.id);
    }
  }

  // Resolve prerequisite ordering strictly within REALISM_SKILLS
  const byId = new Map(REALISM_SKILLS.map((s) => [s.id, s]));
  const reasonMap = new Map(picked.map((p) => [p.skill.id, p.reasons.join('; ') || 'Selected by realism optimizer']));
  const orderedIds: string[] = [];
  const visited = new Set<string>();
  const visiting = new Set<string>();

  const visit = (id: string) => {
    if (visited.has(id) || visiting.has(id) || !byId.has(id)) return;
    visiting.add(id);
    for (const dep of byId.get(id)!.dependencies) {
      visit(dep);
    }
    visiting.delete(id);
    visited.add(id);
    orderedIds.push(id);
  };

  for (const p of picked) visit(p.skill.id);

  const orderedSkills = orderedIds.map((id, idx) => {
    const sk = byId.get(id)!;
    const isDirect = pickedIds.has(id);
    return {
      executionOrder: idx + 1,
      id: sk.id,
      name: sk.name,
      phase: sk.phase,
      pillar: sk.pillar,
      includedAsPrerequisite: !isDirect,
      selectionReason: isDirect ? reasonMap.get(id) : 'Required prerequisite dependency for realism look.',
      targetEngines: sk.targetEngines,
      ...(targetEngine === 'hybrid' || targetEngine === 'ai-video'
        ? { aiPromptTokens: sk.aiPromptTokens, aiNegativeTokens: sk.aiNegativeTokens }
        : {}),
      ...(targetEngine === 'hybrid' || targetEngine === 'threejs'
        ? { threeJsSnippet: sk.threeJsSnippet, defaultParams: sk.defaultParams }
        : {}),
      ...(targetEngine === 'hybrid' || targetEngine === 'post-production'
        ? { postProductionSpec: sk.postProductionSpec }
        : {}),
      verificationRule: sk.verificationRule,
      antiPatterns: sk.antiPatterns,
      failureRecovery: sk.failureRecovery,
    };
  });

  const combinedPositiveTokens = orderedIds
    .map((id) => byId.get(id)!.aiPromptTokens)
    .join(', ');
  const combinedNegativeTokens = Array.from(
    new Set(
      orderedIds
        .flatMap((id) => byId.get(id)!.aiNegativeTokens.split(',').map((t) => t.trim()))
        .filter(Boolean)
    )
  ).join(', ');

  return {
    blocked: false as const,
    honestScopeNotice:
      'Hybrid realism pre-production & code blueprint only — does NOT render MP4/MP3 directly. Apply the AI tokens in Veo/Kling/Runway, code recipes in Three.js, and mastering specs in CapCut/DaVinci.',
    targetEngine,
    qualityPreset,
    historicalIslamicMode: historicalIslamic,
    outputLanguagePolicy,
    safeguardCheck,
    totalRealismSkillsAvailable: REALISM_SKILLS.length,
    selectedCount: orderedSkills.length,
    phaseCoverage: Array.from(new Set(orderedSkills.map((s) => s.phase))).sort((a, b) => a - b),
    ...(targetEngine === 'hybrid' || targetEngine === 'ai-video'
      ? {
          unifiedAiVideoSpec: {
            positivePromptModifiers: combinedPositiveTokens,
            negativePrompt: historicalIslamic
              ? `${combinedNegativeTokens}, neon strips, electric wires, modern wristwatch, Prophet Muhammad ﷺ visual depiction`
              : combinedNegativeTokens,
            wardrobeRuleReminder: 'For Image-to-Video (Kling/Veo/Runway), describe camera move and subject motion ONLY — do not re-describe clothing colors.',
          },
        }
      : {}),
    ...(targetEngine === 'hybrid' || targetEngine === 'threejs'
      ? {
          unifiedThreeJsSpec: {
            threeJsVersion: '0.170.0',
            toneMapping: 'THREE.ACESFilmicToneMapping',
            exposure: 0.96,
            pixelRatioCap: 2,
            snippetsBySkill: orderedSkills.map((s) => ({ id: s.id, snippet: byId.get(s.id)!.threeJsSnippet })),
          },
        }
      : {}),
    ...(targetEngine === 'hybrid' || targetEngine === 'post-production'
      ? {
          unifiedPostProductionSpec: {
            targetLoudness: qualityPreset === 'shorts-fast' ? '-14 LUFS / -1 dBTP' : qualityPreset === 'feature-max' ? '-24 LUFS / -1 dBTP' : '-16 LUFS / -1 dBTP',
            frameRate: qualityPreset === 'shorts-fast' ? '30 fps (1080x1920)' : '24 fps (1920x1080)',
            musicDuckDb: -14,
            colorPipeline: 'Balance exposure/WB per shot first -> apply single ACES/Filmic LUT at 40–70% + subtle 3–5% grain',
            lipSyncToleranceMs: 40,
            notesBySkill: orderedSkills.map((s) => ({ id: s.id, spec: byId.get(s.id)!.postProductionSpec })),
          },
        }
      : {}),
    orderedRealismSkills: orderedSkills,
    islamicSafeguardNotes: historicalIslamic
      ? [
          'Historical Islamic oil-lamp swap active: replace modern LED/neon cues with 1900K–2200K brass oil lamps and pierced geometric lantern gobos.',
          'Never visually depict Prophet Muhammad ﷺ and never fabricate hadith/Qur\'an citations or unreadable fake Arabic inscriptions.',
        ]
      : ['Never visually depict Prophet Muhammad ﷺ or fabricate historical quotes/citations.'],
    assistantOutputInstruction:
      `Apply orderedRealismSkills strictly in executionOrder across ${targetEngine} deliverables without using vague words like "realistic" or "4K". Follow every verificationRule and anti-pattern exclusion. ${outputLanguagePolicy.assistantDirective}`,
  };
}
