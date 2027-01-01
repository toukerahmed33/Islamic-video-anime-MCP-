/**
 * HIWS Motion Studio — Phase 02 Core Production Intelligence Engine.
 *
 * Pure deterministic TypeScript with ZERO `node:*` imports.
 * Shared seamlessly by Cloudflare Workers, Node.js Express, stdio, and the React SPA.
 *
 * Reuses existing HIWS engines without duplicating logic:
 * - scriptIntelligence.ts  (parsing, story structure, historical claims)
 * - documentaryProduction.ts (character/environment bibles, camera/lighting/audio)
 * - languagePolicy.ts      (universal automatic single/bilingual/multilingual matching)
 * - safeguards.ts          (Islamic visual safeguards & Prophet Muhammad ﷺ hard blocks)
 *
 * Honesty invariant: this engine produces structured planning blueprints only.
 * It NEVER pretends a prompt or storyboard is a rendered video.
 */
import type {
  ApprovalState,
  AudioAsset,
  Character,
  Environment,
  HistoricalEvidenceTier,
  IslamicSafeguardSummary,
  MusicPolicy,
  OutputFormat,
  ProductionMode,
  Project,
  Scene,
  Shot,
  ShotAudioCue,
} from '../../../src/types/motionStudio';
import {
  createCharacterBible,
  createEnvironmentBible,
  type CharacterBibleEntry,
  type EnvironmentBibleEntry,
} from './documentaryProduction';
import { resolveLanguagePolicy, type LanguagePolicyResult } from './languagePolicy';
import { checkIslamicAndHistoricalSafeguards, sanitizeText } from './safeguards';
import {
  analyzeDocumentaryScript,
  buildStoryStructure,
  countWords,
  extractHistoricalClaims,
  splitParagraphs,
  type ClaimClassification,
  type ExtractedHistoricalClaim,
} from './scriptIntelligence';

export const MOTION_STUDIO_SCHEMA_VERSION = 2;

export const RESOLUTION_BY_FORMAT: Record<OutputFormat, { width: number; height: number; aspectNote: string }> = {
  '16:9': { width: 1920, height: 1080, aspectNote: 'Widescreen documentary / YouTube / landscape podcast frame' },
  '9:16': { width: 1080, height: 1920, aspectNote: 'Vertical reel / Shorts / mobile-first safe-zone framing' },
  '1:1': { width: 1080, height: 1080, aspectNote: 'Square social feed balanced central framing' },
};

export const HONEST_PLANNING_NOTICE =
  'Planning blueprint only — prompts, storyboards, and timelines are NOT rendered video, audio, or image files.';

export interface ProductionScriptAnalysis {
  schema_version: number;
  honest_notice: string;
  main_topic: string;
  target_audience: string;
  narrative_purpose: string;
  production_mode: ProductionMode;
  recommended_production_mode: ProductionMode;
  output_format: OutputFormat;
  detected_period: string;
  detected_region: string;
  story_structure: {
    framework: 'classic-3-act' | 'investigative' | 'chronological' | 'thematic';
    act_count: number;
    estimated_total_duration_sec: number;
    acts: Array<{
      act_id: string;
      title: string;
      purpose: string;
      duration_sec: number;
      emotional_target: string;
      intensity_score: number;
    }>;
  };
  key_events: string[];
  characters: string[];
  locations: string[];
  historical_claims: ExtractedHistoricalClaim[];
  emotional_progression: string[];
  visual_opportunities: string[];
  audio_requirements: {
    voice_first_priority: boolean;
    tracks_needed: string[];
    music_policy: MusicPolicy;
    ambience_notes: string[];
    estimated_narration_wpm: number;
  };
  estimated_production_complexity: {
    tier: 'Low' | 'Moderate' | 'High' | 'Feature';
    score_1_to_10: number;
    estimated_scene_count: number;
    estimated_shot_range: string;
    rationale: string;
  };
  language_policy: LanguagePolicyResult;
  safeguards: IslamicSafeguardSummary;
  blocked: boolean;
  block_reason?: string;
}

export interface AdaptiveShotSequenceResult {
  schema_version: number;
  honest_notice: string;
  production_mode: ProductionMode;
  output_format: OutputFormat;
  scene_count: number;
  total_shot_count: number;
  shots_per_scene: number[];
  estimated_total_duration_sec: number;
  adaptive_planning_note: string;
  shots: Shot[];
  safeguards: IslamicSafeguardSummary;
  blocked: boolean;
  block_reason?: string;
}

export interface StoryboardPanel {
  panel_id: string;
  scene_id: string;
  scene_title: string;
  act_label: string;
  shot: Shot;
  approval_state: ApprovalState;
  reviewer_note: string;
  editable_fields: string[];
}

export interface DocumentaryStoryboardResult {
  schema_version: number;
  honest_notice: string;
  title: string;
  production_mode: ProductionMode;
  output_format: OutputFormat;
  resolution: { width: number; height: number };
  total_scenes: number;
  total_panels: number;
  estimated_total_duration_sec: number;
  approval_summary: Record<ApprovalState, number>;
  scenes: Array<{
    scene_id: string;
    title: string;
    act_label: string;
    duration_sec: number;
    shot_count: number;
    approval_state: ApprovalState;
  }>;
  panels: StoryboardPanel[];
  language_policy: LanguagePolicyResult;
  safeguards: IslamicSafeguardSummary;
  blocked: boolean;
  block_reason?: string;
}

export interface ProductionTimelineEntry {
  entry_id: string;
  scene_id: string;
  shot_id: string;
  track: 'video' | 'b_roll' | 'voice' | 'ambience' | 'foley' | 'music' | 'captions';
  start_sec: number;
  end_sec: number;
  duration_sec: number;
  start_timecode: string;
  end_timecode: string;
  production_mode: ProductionMode;
  label: string;
  transition_out: string;
  notes: string;
}

export interface ProductionTimelineResult {
  schema_version: number;
  honest_notice: string;
  production_mode: ProductionMode;
  output_format: OutputFormat;
  fps: 24 | 25 | 30 | 60;
  resolution: { width: number; height: number };
  total_duration_sec: number;
  total_timecode: string;
  track_summary: Record<string, number>;
  entries: ProductionTimelineEntry[];
  color_and_audio_mastering: {
    target_lufs: number;
    true_peak_dbtp: number;
    color_space: string;
    subtitle_burn_safe_zone: string;
  };
  blocked: boolean;
  block_reason?: string;
}

export interface ProductionBlueprintResult {
  schema_version: number;
  honest_notice: string;
  project: Project;
  analysis: ProductionScriptAnalysis;
  scenes: Scene[];
  shots: Shot[];
  characters: Character[];
  environments: Environment[];
  audio_assets: AudioAsset[];
  storyboard: DocumentaryStoryboardResult;
  timeline: ProductionTimelineResult;
  character_bible_legacy: CharacterBibleEntry[];
  environment_bible_legacy: EnvironmentBibleEntry[];
  blocked: boolean;
  block_reason?: string;
}

/* ── Internal Helpers ── */

function nowIso(): string {
  return new Date().toISOString();
}

function slugifyId(value: string, fallback: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return cleaned || fallback;
}

function formatTimecode(totalSec: number, fps: number): string {
  const clamped = Math.max(0, totalSec);
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = Math.floor(clamped % 60);
  const frames = Math.floor((clamped - Math.floor(clamped)) * fps);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
}

function mapEvidenceTier(classification: ClaimClassification): HistoricalEvidenceTier {
  switch (classification) {
    case 'Verified Fact':
      return 'primary_source';
    case 'Scholarly Interpretation':
      return 'scholarly_interpretation';
    case 'Disputed Report':
      return 'disputed';
    case 'Artistic Reconstruction':
    default:
      return 'artistic_reconstruction';
  }
}

function mapLegacyModeToMotionMode(mode: '2.5d-parallax' | 'realistic-3d' | 'hybrid', script: string): ProductionMode {
  if (/\b(podcast|interview|host|guest|conversation|panel|talk show|পডকাস্ট|সাক্ষাৎকার)\b/i.test(script)) {
    return 'podcast';
  }
  if (mode === '2.5d-parallax') return '2.5d';
  if (mode === 'realistic-3d') return '3d';
  return 'hybrid';
}

function buildSafeguardSummary(
  sg: ReturnType<typeof checkIslamicAndHistoricalSafeguards>,
  extraWarnings: string[] = []
): IslamicSafeguardSummary {
  const blockers = sg.blocked ? [sg.blockReason ?? 'Blocked by HIWS Islamic Visual Safeguard.'] : [];
  return {
    prophetDepictionBlocked: sg.blocked,
    artisticReconstructionLabeled: true,
    dramatizedDialogueLabeled: true,
    warnings: Array.from(new Set([...sg.warnings, ...extraWarnings])),
    blockers,
  };
}

/**
 * Computes an adaptive shot count for a given scene segment.
 * NEVER returns a hardcoded fixed number for every scene — responds directly to
 * word density, clause/sentence cadence, action verbs, and production mode.
 */
function computeAdaptiveShotCount(segment: string, mode: ProductionMode): number {
  const words = countWords(segment);
  const clauses = segment
    .split(/[.!?।;\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0).length;
  const actionCues = (
    segment.match(
      /\b(walk|enter|open|turn|look|gather|ride|march|sail|write|light|whisper|speak|debate|arrive|depart|reveal|cross|zoom|pan|cutaway|বলা|হাঁটা|প্রবেশ|আলো|দেখা|যাত্রা)\b/gi
    ) ?? []
  ).length;
  const visualShifts = (
    segment.match(/\b(meanwhile|suddenly|later|outside|inside|dawn|dusk|night|courtyard|market|library|map|desk|রাত|সকাল|মসজিদ|বাজার|দরবার)\b/gi) ?? []
  ).length;

  const baseScore = Math.max(1, Math.round(words / 26)) + Math.min(3, Math.floor(clauses / 2)) + Math.min(2, actionCues) + Math.min(2, visualShifts);

  if (mode === 'podcast') {
    // Podcasts favor calmer longer holds with deliberate cutaway inserts
    return Math.max(1, Math.min(5, Math.ceil(baseScore * 0.55)));
  }
  if (mode === '2.5d') {
    return Math.max(2, Math.min(6, Math.ceil(baseScore * 0.75)));
  }
  return Math.max(2, Math.min(8, baseScore));
}

function buildCameraPreset(mode: ProductionMode, shotIndex: number, totalShots: number, outputFormat: OutputFormat) {
  const ratioNote =
    outputFormat === '9:16'
      ? 'vertical centered subject with headroom for captions'
      : outputFormat === '1:1'
        ? 'balanced square central framing'
        : 'rule-of-thirds widescreen framing';

  if (mode === 'podcast') {
    const presets = [
      { angle: 'Eye-level two-shot', move: 'Locked studio tripod', lens: '35mm spherical, f/4', comp: `Balanced studio host/guest framing (${ratioNote})`, lighting: 'Soft 4800K key with warm 3200K practical back rim' },
      { angle: 'Eye-level medium close-up (Speaker A)', move: 'Subtle 2% push-in', lens: '50mm prime, f/2.8', comp: `Lead-room toward conversation partner (${ratioNote})`, lighting: 'Controlled softbox key, clean eye-light catch' },
      { angle: 'Eye-level medium close-up (Speaker B)', move: 'Locked tripod with gentle breathe', lens: '50mm prime, f/2.8', comp: `Reversed 180-degree matched axis (${ratioNote})`, lighting: 'Matched Kelvin ratio to Speaker A' },
      { angle: 'Overhead archival cutaway', move: 'Slow vertical drift (2.5D card)', lens: '50mm macro flat-field', comp: `Centered manuscript/map insert (${ratioNote})`, lighting: 'Even warm archival top-fill, soft vignette' },
    ];
    return presets[shotIndex % presets.length];
  }

  if (shotIndex === 0) {
    return {
      angle: mode === '2.5d' ? 'Wide elevated establishing' : 'Wide low-horizon establishing',
      move: mode === '2.5d' ? 'Gentle lateral parallax drift (foreground 1.25x, midground 1.0x, sky 0.35x)' : 'Slow motorized dolly-in on smooth arc track',
      lens: outputFormat === '9:16' ? '28mm cinema prime, f/5.6' : '24mm anamorphic cinema prime, f/5.6',
      comp: `Deep architectural leading lines and clear silhouette (${ratioNote})`,
      lighting: 'Motivated golden-hour / oil-lamp directional key with atmospheric dust haze',
    };
  }
  if (shotIndex === totalShots - 1 && totalShots >= 3) {
    return {
      angle: 'Reflective high-angle pull-back',
      move: mode === '2.5d' ? 'Slow Z-zoom out across layered plates' : 'Gentle crane rise & pull-back',
      lens: '40mm prime, f/4',
      comp: `Closing negative space for narration cadence and dissolve (${ratioNote})`,
      lighting: 'Descending twilight contrast, warm practical window glow',
    };
  }
  const midPresets = [
    { angle: 'Eye-level medium shot', move: mode === '2.5d' ? 'Subtle pan with depth-sorted dust particles' : 'Balanced Steadicam tracking follow', lens: '50mm prime, f/2.8', comp: `Subject framed cleanly with foreground occlusion (${ratioNote})`, lighting: 'Natural window side-key (4200K) vs warm oil-lamp fill (2400K)' },
    { angle: 'Tight insert close-up', move: 'Micro focus-rack (foreground detail to background)', lens: '85mm macro-capable prime, f/2.0', comp: `Tactile surface texture anchor (${ratioNote})`, lighting: 'Raking directional key revealing stone, paper, or brass grain' },
    { angle: 'Over-the-shoulder perspective', move: mode === '2.5d' ? 'Soft parallax reveal past foreground edge' : 'Slow lateral slider reveal', lens: '35mm prime, f/2.8', comp: `Foreground depth framing maintaining 180-degree screen axis (${ratioNote})`, lighting: 'Backlit rim light separating silhouette from sunlit courtyard' },
  ];
  return midPresets[shotIndex % midPresets.length];
}

function buildTransitionForShot(mode: ProductionMode, shotIndex: number, totalShots: number): string {
  if (shotIndex === totalShots - 1) return '0.8s L-cut dissolve into next scene';
  if (mode === 'podcast') return shotIndex === 0 ? 'Clean cut on opening phrase' : 'Hard cut motivated by speaker cadence';
  return shotIndex % 2 === 0 ? 'Motivated J-cut audio lead into straight cut' : 'Smooth motion-matched cut';
}

function extractVisualOpportunities(script: string, mode: ProductionMode, period: string, locations: string[]): string[] {
  const opps: string[] = [];
  if (locations.length > 0) {
    opps.push(`Establishing reconstruction of ${locations.slice(0, 3).join(', ')} locked to ${period}.`);
  }
  if (mode === 'podcast' || mode === 'hybrid') {
    opps.push('Archival manuscript, historical map, and animated timeline cutaways synced to spoken explanations.');
  }
  if (mode === '2.5d' || mode === 'hybrid') {
    opps.push('Depth-separated parallax plates (foreground arch/foliage, midground figures, sunlit atmospheric backdrop).');
  }
  if (mode === '3d' || mode === 'hybrid') {
    opps.push('Photorealistic masonry weathering, volumetric courtyard shafts, oil-lamp flicker, and subtle crowd life.');
  }
  if (/\b(book|library|scroll|ink|write|map|astrolabe|বই|গ্রন্থাগার|পাণ্ডুলিপি|মানচিত্র)\b/i.test(script)) {
    opps.push('Macro tactile inserts: calligraphy reed pen, parchment fiber, brass astrolabe, and warm dust motes.');
  }
  if (/\b(market|caravan|trade|port|sea|river|বাজার|কাফেলা|বন্দর|নদী)\b/i.test(script)) {
    opps.push('Atmospheric crowd and trade choreography with historically attested textiles and timber craft.');
  }
  if (opps.length === 0) {
    opps.push(`Period-locked establishing vistas and quiet architectural light studies (${period}).`);
  }
  return opps;
}

function estimateComplexity(input: {
  wordCount: number;
  sceneCount: number;
  totalShots: number;
  mode: ProductionMode;
  claimsCount: number;
}): ProductionScriptAnalysis['estimated_production_complexity'] {
  const modeWeight = input.mode === '3d' ? 3 : input.mode === 'hybrid' ? 2.5 : input.mode === '2.5d' ? 1.5 : 1;
  const rawScore = 1 + modeWeight + Math.min(3, input.sceneCount * 0.45) + Math.min(2, input.totalShots * 0.08) + Math.min(1, input.claimsCount * 0.1);
  const score = Math.max(1, Math.min(10, Math.round(rawScore)));
  const tier = score <= 3 ? 'Low' : score <= 6 ? 'Moderate' : score <= 8 ? 'High' : 'Feature';
  const lowShot = Math.max(1, input.totalShots - Math.max(1, Math.floor(input.sceneCount / 2)));
  const highShot = input.totalShots + Math.max(2, input.sceneCount);
  return {
    tier,
    score_1_to_10: score,
    estimated_scene_count: input.sceneCount,
    estimated_shot_range: `${lowShot}–${highShot} adaptive shots`,
    rationale: `Derived from ${input.wordCount} words across ${input.sceneCount} scenes in ${input.mode} mode with ${input.claimsCount} historical claim(s) to verify.`,
  };
}

function buildNegativePrompt(mode: ProductionMode, period: string): string {
  const common =
    'modern skyscrapers, asphalt, electric LED lights, plastic, neon signs, smartphones, wristwatches, polyester clothing, watermarks, text overlays, distorted anatomy, blurry low-res textures, depiction of Prophet Muhammad ﷺ';
  if (mode === 'podcast') {
    return `${common}, distracting strobe lights, shaky handheld camera, clipped microphone distortion, oversaturated teal-orange grading`;
  }
  return `${common}, mixed-century architecture outside ${period}, glossy CGI plastic skin, floating ungrounded props`;
}

function ensureSafeSceneSegments(script: string): string[] {
  const paragraphs = splitParagraphs(sanitizeText(script, 25_000));
  if (paragraphs.length === 1 && countWords(paragraphs[0]) > 75) {
    const sentences = paragraphs[0].split(/(?<=[.!?।])\s+/).filter(Boolean);
    const chunks: string[] = [];
    for (let i = 0; i < sentences.length; i += 3) {
      chunks.push(sentences.slice(i, i + 3).join(' '));
    }
    return chunks.length > 0 ? chunks : paragraphs;
  }
  return paragraphs.slice(0, 24);
}

/* ── Public Phase 02 Core Engine Functions ── */

export interface AnalyzeProductionScriptOptions {
  script: string;
  targetAudience?: string;
  productionMode?: ProductionMode | 'auto';
  outputFormat?: OutputFormat;
  musicPolicy?: MusicPolicy;
  outputLanguage?: string;
  suppliedSources?: string[];
  targetDurationSec?: number;
}

export function analyzeProductionScript(options: AnalyzeProductionScriptOptions): ProductionScriptAnalysis {
  const cleanScript = sanitizeText(options.script, 25_000);
  const langPolicy = resolveLanguagePolicy(cleanScript, undefined, options.outputLanguage);
  const outputFormat: OutputFormat = options.outputFormat ?? '16:9';
  const docAnalysis = analyzeDocumentaryScript({
    script: cleanScript,
    targetAudience: options.targetAudience,
    aspectRatio: outputFormat,
  });

  const resolvedMode: ProductionMode =
    options.productionMode && options.productionMode !== 'auto'
      ? options.productionMode
      : mapLegacyModeToMotionMode(docAnalysis.recommendedProductionMode, cleanScript);

  const recommendedMode = mapLegacyModeToMotionMode(docAnalysis.recommendedProductionMode, cleanScript);
  const story = buildStoryStructure({
    script: cleanScript,
    targetDurationSec: options.targetDurationSec,
  });
  const claimsResult = extractHistoricalClaims({
    script: cleanScript,
    suppliedSources: options.suppliedSources,
  });

  const segments = ensureSafeSceneSegments(cleanScript);
  const estimatedShots = segments.reduce((sum, seg) => sum + computeAdaptiveShotCount(seg, resolvedMode), 0);
  const musicPolicy: MusicPolicy = options.musicPolicy ?? 'minimal_acoustic';
  const tracksNeeded =
    resolvedMode === 'podcast'
      ? ['podcast_host', 'podcast_guest', 'ambience', 'captions', ...(musicPolicy === 'no_music' ? [] : ['music'])]
      : ['narration', 'ambience', 'foley', 'captions', ...(musicPolicy === 'no_music' ? [] : ['music'])];

  const safeguards = buildSafeguardSummary(docAnalysis.safeguardCheck, docAnalysis.verificationWarnings);

  return {
    schema_version: MOTION_STUDIO_SCHEMA_VERSION,
    honest_notice: HONEST_PLANNING_NOTICE,
    main_topic: docAnalysis.subjectSummary,
    target_audience: docAnalysis.audienceProfile,
    narrative_purpose: docAnalysis.narrativePurpose,
    production_mode: resolvedMode,
    recommended_production_mode: recommendedMode,
    output_format: outputFormat,
    detected_period: docAnalysis.detectedPeriod,
    detected_region: docAnalysis.detectedRegion,
    story_structure: {
      framework: story.framework,
      act_count: story.actCount,
      estimated_total_duration_sec: story.totalEstimatedDurationSec,
      acts: story.acts.map((act) => ({
        act_id: act.actId,
        title: act.title,
        purpose: act.narrativePurpose,
        duration_sec: act.durationSec,
        emotional_target: act.emotionalTarget,
        intensity_score: act.intensityScore,
      })),
    },
    key_events: story.acts.flatMap((a) => a.keyEvents).slice(0, 12),
    characters: docAnalysis.detectedCharacters,
    locations: docAnalysis.detectedLocations,
    historical_claims: claimsResult.claims,
    emotional_progression: docAnalysis.emotionalContext,
    visual_opportunities: extractVisualOpportunities(
      cleanScript,
      resolvedMode,
      docAnalysis.detectedPeriod,
      docAnalysis.detectedLocations
    ),
    audio_requirements: {
      voice_first_priority: true,
      tracks_needed: tracksNeeded,
      music_policy: musicPolicy,
      ambience_notes:
        resolvedMode === 'podcast'
          ? ['Clean treated room tone (-60 dBFS floor)', 'Subtle archival bed beneath cutaways']
          : ['Period-plausible courtyard/bazaar/desert bed', 'Spot foley synced to footsteps, parchment, and oil-lamp hiss'],
      estimated_narration_wpm: langPolicy.targetWpm,
    },
    estimated_production_complexity: estimateComplexity({
      wordCount: docAnalysis.wordCount,
      sceneCount: segments.length,
      totalShots: estimatedShots,
      mode: resolvedMode,
      claimsCount: claimsResult.totalClaims,
    }),
    language_policy: langPolicy,
    safeguards,
    blocked: docAnalysis.safeguardCheck.blocked,
    block_reason: docAnalysis.safeguardCheck.blockReason,
  };
}

export interface GenerateShotSequenceOptions {
  script: string;
  productionMode?: ProductionMode;
  outputFormat?: OutputFormat;
  period?: string;
  environmentIds?: string[];
  characterIds?: string[];
  targetDurationSec?: number;
  outputLanguage?: string;
}

export function generateShotSequence(options: GenerateShotSequenceOptions): AdaptiveShotSequenceResult {
  const cleanScript = sanitizeText(options.script, 25_000);
  const sg = checkIslamicAndHistoricalSafeguards(cleanScript);
  const mode: ProductionMode = options.productionMode ?? 'hybrid';
  const format: OutputFormat = options.outputFormat ?? '16:9';
  const period = sanitizeText(options.period ?? 'Period to verify from historical brief', 140);

  if (sg.blocked) {
    return {
      schema_version: MOTION_STUDIO_SCHEMA_VERSION,
      honest_notice: HONEST_PLANNING_NOTICE,
      production_mode: mode,
      output_format: format,
      scene_count: 0,
      total_shot_count: 0,
      shots_per_scene: [],
      estimated_total_duration_sec: 0,
      adaptive_planning_note: 'Blocked before shot generation by HIWS Islamic Visual Safeguard.',
      shots: [],
      safeguards: buildSafeguardSummary(sg),
      blocked: true,
      block_reason: sg.blockReason,
    };
  }

  const segments = ensureSafeSceneSegments(cleanScript);
  const langPolicy = resolveLanguagePolicy(cleanScript, undefined, options.outputLanguage);
  const wpm = Math.max(95, langPolicy.targetWpm);
  const rawSceneDurations = segments.map((seg) => Math.max(6, Math.round((countWords(seg) / wpm) * 60 + 2)));
  const rawTotal = rawSceneDurations.reduce((a, b) => a + b, 0) || 1;
  const scale = options.targetDurationSec ? options.targetDurationSec / rawTotal : 1;

  const envIds = options.environmentIds && options.environmentIds.length > 0 ? options.environmentIds : ['ENV-01'];
  const charIds = options.characterIds ?? ['CHAR-01'];
  const allShots: Shot[] = [];
  const shotsPerScene: number[] = [];

  segments.forEach((seg, sIdx) => {
    const sceneId = `SC-${String(sIdx + 1).padStart(2, '0')}`;
    const envId = envIds[sIdx % envIds.length];
    const shotCount = computeAdaptiveShotCount(seg, mode);
    shotsPerScene.push(shotCount);
    const sceneDuration = Math.max(4, Math.round(rawSceneDurations[sIdx] * scale));
    const sentences = seg.split(/(?<=[.!?।])\s+/).filter(Boolean);

    let remaining = sceneDuration;
    for (let j = 0; j < shotCount; j++) {
      const weight = j === 0 ? 1.25 : j === shotCount - 1 ? 1.15 : 0.9;
      const defaultDur = Math.max(2, Math.round((sceneDuration / shotCount) * weight));
      const duration = j === shotCount - 1 ? Math.max(2, remaining) : Math.min(Math.max(2, remaining - (shotCount - j - 1) * 2), defaultDur);
      remaining = Math.max(0, remaining - duration);

      const cam = buildCameraPreset(mode, j, shotCount, format);
      const excerpt = sanitizeText(sentences[j % Math.max(1, sentences.length)] ?? seg, 220);
      const shotId = `${sceneId}-SH-${String(j + 1).padStart(2, '0')}`;
      const purpose =
        j === 0
          ? 'Establish setting, mood, and historical context.'
          : j === shotCount - 1 && shotCount >= 3
            ? 'Settle emotional beat and bridge transition.'
            : 'Advance narrative detail and maintain visual rhythm.';

      const audioCues: ShotAudioCue[] = [
        {
          cue_id: `${shotId}-AUD-1`,
          type: mode === 'podcast' ? 'dialogue' : 'narration',
          start_offset_sec: 0,
          duration_sec: duration,
          description: excerpt.slice(0, 120),
          jl_cut: j === 0 ? 'j_cut' : j === shotCount - 1 ? 'l_cut' : 'none',
        },
        {
          cue_id: `${shotId}-AUD-2`,
          type: 'ambience',
          start_offset_sec: 0,
          duration_sec: duration,
          description: mode === 'podcast' ? 'Clean quiet studio room tone' : 'Period-appropriate subtle environmental bed',
          jl_cut: 'none',
        },
      ];

      const promptModeLead =
        mode === 'podcast'
          ? 'Photorealistic documentary podcast studio frame'
          : mode === '2.5d'
            ? 'Cinematic 2.5D layered historical illustration plate'
            : mode === '3d'
              ? 'Photorealistic cinematic 3D historical render (Cycles aesthetic)'
              : 'Photorealistic hybrid cinematic historical frame';

      allShots.push({
        shot_id: shotId,
        scene_id: sceneId,
        duration,
        narrative_purpose: purpose,
        visual_description: `${excerpt} (${mode.toUpperCase()} staging, ${format})`,
        subject: mode === 'podcast' && j % 3 !== 0 ? 'Host / guest speaker framing' : `Historical focal subject anchored to ${period}`,
        character_ids: charIds.slice(0, mode === 'podcast' ? 2 : 1),
        environment_id: envId,
        camera_angle: cam.angle,
        camera_movement: cam.move,
        composition: cam.comp,
        lens_guidance: cam.lens,
        lighting: cam.lighting,
        motion_instructions:
          mode === '2.5d'
            ? 'Apply layered parallax drift without distorting faces or fabrics; subtle ambient dust/smoke loop.'
            : mode === 'podcast'
              ? 'Natural calm speaking posture, subtle eye blinks, clean lip-sync clarity; no erratic cuts.'
              : 'Grounded physical weight, natural cloth/air secondary motion, smooth damped camera easing.',
        audio_cues: audioCues,
        transition: buildTransitionForShot(mode, j, shotCount),
        generation_prompt: `${promptModeLead}, ${period}, ${cam.angle}, ${cam.lens}, ${cam.lighting}, ${cam.comp}, depicting: ${excerpt}. Authentic historical materials, artistic reconstruction labeled.`,
        negative_prompt: buildNegativePrompt(mode, period),
        continuity_requirements: [
          `Lock costume palette and props across ${sceneId}`,
          `Maintain 180-degree screen axis and consistent lighting temperature (${cam.lighting.split(',')[0]})`,
          `Enforce period purity: ${period}`,
        ],
        order_index: allShots.length,
        production_mode: mode,
        output_format: format,
        execution_state: 'prompt_only',
        approval_state: 'draft',
      });
    }
  });

  const totalDuration = allShots.reduce((sum, sh) => sum + sh.duration, 0);

  return {
    schema_version: MOTION_STUDIO_SCHEMA_VERSION,
    honest_notice: HONEST_PLANNING_NOTICE,
    production_mode: mode,
    output_format: format,
    scene_count: segments.length,
    total_shot_count: allShots.length,
    shots_per_scene: shotsPerScene,
    estimated_total_duration_sec: totalDuration,
    adaptive_planning_note: `Variable shot counts per scene: [${shotsPerScene.join(', ')}] derived from narrative density and ${mode} pacing.`,
    shots: allShots,
    safeguards: buildSafeguardSummary(sg),
    blocked: false,
  };
}

export interface CreateDocumentaryStoryboardOptions {
  title?: string;
  script: string;
  productionMode?: ProductionMode;
  outputFormat?: OutputFormat;
  period?: string;
  targetDurationSec?: number;
  outputLanguage?: string;
}

export function createDocumentaryStoryboard(
  options: CreateDocumentaryStoryboardOptions
): DocumentaryStoryboardResult {
  const cleanScript = sanitizeText(options.script, 25_000);
  const mode: ProductionMode = options.productionMode ?? 'hybrid';
  const format: OutputFormat = options.outputFormat ?? '16:9';
  const res = RESOLUTION_BY_FORMAT[format];
  const langPolicy = resolveLanguagePolicy(cleanScript, undefined, options.outputLanguage);
  const shotSeq = generateShotSequence({
    script: cleanScript,
    productionMode: mode,
    outputFormat: format,
    period: options.period,
    targetDurationSec: options.targetDurationSec,
    outputLanguage: options.outputLanguage,
  });

  if (shotSeq.blocked) {
    return {
      schema_version: MOTION_STUDIO_SCHEMA_VERSION,
      honest_notice: HONEST_PLANNING_NOTICE,
      title: sanitizeText(options.title ?? 'Untitled HIWS Storyboard', 140),
      production_mode: mode,
      output_format: format,
      resolution: { width: res.width, height: res.height },
      total_scenes: 0,
      total_panels: 0,
      estimated_total_duration_sec: 0,
      approval_summary: { draft: 0, needs_review: 0, approved: 0, rejected: 0 },
      scenes: [],
      panels: [],
      language_policy: langPolicy,
      safeguards: shotSeq.safeguards,
      blocked: true,
      block_reason: shotSeq.block_reason,
    };
  }

  const segments = ensureSafeSceneSegments(cleanScript);
  const scenesMap = new Map<string, Shot[]>();
  for (const shot of shotSeq.shots) {
    const arr = scenesMap.get(shot.scene_id) ?? [];
    arr.push(shot);
    scenesMap.set(shot.scene_id, arr);
  }

  const scenesSummary = Array.from(scenesMap.entries()).map(([sceneId, shots], idx) => {
    const seg = segments[idx] ?? '';
    const titleSnippet = seg.split(/[.!?।\n]/)[0]?.trim().slice(0, 68) || `Scene ${idx + 1}`;
    const actLabel = idx === 0 ? 'Act I — Setup' : idx === scenesMap.size - 1 && scenesMap.size >= 3 ? 'Act III — Resolution' : 'Act II — Development';
    return {
      scene_id: sceneId,
      title: titleSnippet,
      act_label: actLabel,
      duration_sec: shots.reduce((s, sh) => s + sh.duration, 0),
      shot_count: shots.length,
      approval_state: 'draft' as ApprovalState,
    };
  });

  const sceneLookup = new Map(scenesSummary.map((s) => [s.scene_id, s]));
  const panels: StoryboardPanel[] = shotSeq.shots.map((shot, idx) => {
    const sc = sceneLookup.get(shot.scene_id);
    return {
      panel_id: `PNL-${String(idx + 1).padStart(3, '0')}`,
      scene_id: shot.scene_id,
      scene_title: sc?.title ?? shot.scene_id,
      act_label: sc?.act_label ?? 'Act I',
      shot,
      approval_state: 'draft',
      reviewer_note: '',
      editable_fields: [
        'duration',
        'narrative_purpose',
        'visual_description',
        'camera_angle',
        'camera_movement',
        'lighting',
        'generation_prompt',
        'negative_prompt',
      ],
    };
  });

  return {
    schema_version: MOTION_STUDIO_SCHEMA_VERSION,
    honest_notice: HONEST_PLANNING_NOTICE,
    title: sanitizeText(options.title ?? 'HIWS Motion Studio Storyboard', 140),
    production_mode: mode,
    output_format: format,
    resolution: { width: res.width, height: res.height },
    total_scenes: scenesSummary.length,
    total_panels: panels.length,
    estimated_total_duration_sec: shotSeq.estimated_total_duration_sec,
    approval_summary: {
      draft: panels.length,
      needs_review: 0,
      approved: 0,
      rejected: 0,
    },
    scenes: scenesSummary,
    panels,
    language_policy: langPolicy,
    safeguards: shotSeq.safeguards,
    blocked: false,
  };
}

export interface GenerateProductionTimelineOptions {
  shots: Shot[];
  productionMode?: ProductionMode;
  outputFormat?: OutputFormat;
  fps?: 24 | 25 | 30 | 60;
  musicPolicy?: MusicPolicy;
}

export function generateProductionTimeline(
  options: GenerateProductionTimelineOptions
): ProductionTimelineResult {
  const mode: ProductionMode = options.productionMode ?? 'hybrid';
  const format: OutputFormat = options.outputFormat ?? '16:9';
  const fps: 24 | 25 | 30 | 60 = options.fps ?? (mode === 'podcast' ? 30 : 24);
  const res = RESOLUTION_BY_FORMAT[format];
  const musicPolicy: MusicPolicy = options.musicPolicy ?? 'minimal_acoustic';

  const entries: ProductionTimelineEntry[] = [];
  const trackSummary: Record<string, number> = {};
  const addEntry = (e: ProductionTimelineEntry) => {
    entries.push(e);
    trackSummary[e.track] = (trackSummary[e.track] ?? 0) + 1;
  };

  let cursor = 0;
  options.shots.forEach((sh, idx) => {
    const start = cursor;
    const end = cursor + Math.max(1, sh.duration);
    const startTc = formatTimecode(start, fps);
    const endTc = formatTimecode(end, fps);

    addEntry({
      entry_id: `TL-V-${idx + 1}`,
      scene_id: sh.scene_id,
      shot_id: sh.shot_id,
      track: 'video',
      start_sec: start,
      end_sec: end,
      duration_sec: end - start,
      start_timecode: startTc,
      end_timecode: endTc,
      production_mode: sh.production_mode ?? mode,
      label: `${sh.shot_id} · ${sh.camera_angle}`,
      transition_out: sh.transition,
      notes: sh.motion_instructions,
    });

    addEntry({
      entry_id: `TL-A-${idx + 1}`,
      scene_id: sh.scene_id,
      shot_id: sh.shot_id,
      track: 'voice',
      start_sec: start,
      end_sec: end,
      duration_sec: end - start,
      start_timecode: startTc,
      end_timecode: endTc,
      production_mode: sh.production_mode ?? mode,
      label: mode === 'podcast' ? `Dialogue (${sh.shot_id})` : `Narration (${sh.shot_id})`,
      transition_out: 'J/L audio blend',
      notes: sh.audio_cues[0]?.description ?? '',
    });

    addEntry({
      entry_id: `TL-SUB-${idx + 1}`,
      scene_id: sh.scene_id,
      shot_id: sh.shot_id,
      track: 'captions',
      start_sec: start,
      end_sec: end,
      duration_sec: end - start,
      start_timecode: startTc,
      end_timecode: endTc,
      production_mode: sh.production_mode ?? mode,
      label: `Subtitle cue (${sh.shot_id})`,
      transition_out: 'Cut',
      notes: format === '9:16' ? 'Keep captions above bottom 20% UI zone' : 'Lower safe title margin',
    });

    cursor = end;
  });

  if (cursor > 0) {
    addEntry({
      entry_id: 'TL-AMB-1',
      scene_id: 'ALL',
      shot_id: 'ALL',
      track: 'ambience',
      start_sec: 0,
      end_sec: cursor,
      duration_sec: cursor,
      start_timecode: formatTimecode(0, fps),
      end_timecode: formatTimecode(cursor, fps),
      production_mode: mode,
      label: mode === 'podcast' ? 'Studio room tone bed' : 'Historical ambient bed',
      transition_out: '1.2s fade out',
      notes: 'Keep -24 dB below primary voice peak',
    });

    if (musicPolicy !== 'no_music') {
      addEntry({
        entry_id: 'TL-MUS-1',
        scene_id: 'ALL',
        shot_id: 'ALL',
        track: 'music',
        start_sec: 0,
        end_sec: cursor,
        duration_sec: cursor,
        start_timecode: formatTimecode(0, fps),
        end_timecode: formatTimecode(cursor, fps),
        production_mode: mode,
        label: `Music policy: ${musicPolicy}`,
        transition_out: '1.5s fade out',
        notes: 'Duck smoothly under speech (-18 to -24 dB)',
      });
    }
  }

  return {
    schema_version: MOTION_STUDIO_SCHEMA_VERSION,
    honest_notice: HONEST_PLANNING_NOTICE,
    production_mode: mode,
    output_format: format,
    fps,
    resolution: { width: res.width, height: res.height },
    total_duration_sec: cursor,
    total_timecode: formatTimecode(cursor, fps),
    track_summary: trackSummary,
    entries,
    color_and_audio_mastering: {
      target_lufs: mode === 'podcast' ? -16 : -14,
      true_peak_dbtp: -1.0,
      color_space: 'Rec.709 delivery (ACEScg grading recommended for 3D)',
      subtitle_burn_safe_zone:
        format === '9:16'
          ? 'Center-lower safe band (22% above bottom edge)'
          : 'Standard bottom 10% broadcast title-safe margin',
    },
    blocked: false,
  };
}

export interface GenerateProductionBlueprintOptions {
  title?: string;
  script: string;
  targetAudience?: string;
  productionMode?: ProductionMode | 'auto';
  outputFormat?: OutputFormat;
  period?: string;
  region?: string;
  musicPolicy?: MusicPolicy;
  fps?: 24 | 25 | 30 | 60;
  targetDurationSec?: number;
  outputLanguage?: string;
  suppliedSources?: string[];
}

export function generateProductionBlueprint(
  options: GenerateProductionBlueprintOptions
): ProductionBlueprintResult {
  const analysis = analyzeProductionScript({
    script: options.script,
    targetAudience: options.targetAudience,
    productionMode: options.productionMode,
    outputFormat: options.outputFormat,
    musicPolicy: options.musicPolicy,
    outputLanguage: options.outputLanguage,
    suppliedSources: options.suppliedSources,
    targetDurationSec: options.targetDurationSec,
  });

  const mode = analysis.production_mode;
  const format = analysis.output_format;
  const fps: 24 | 25 | 30 | 60 = options.fps ?? (mode === 'podcast' ? 30 : 24);
  const res = RESOLUTION_BY_FORMAT[format];
  const period = sanitizeText(options.period ?? analysis.detected_period, 140);
  const region = sanitizeText(options.region ?? analysis.detected_region, 140);
  const title = sanitizeText(options.title ?? analysis.main_topic.slice(0, 72) ?? 'Untitled Production', 140);
  const timestamp = nowIso();
  const projectId = `PRJ-${slugifyId(title, 'hiws')}`;

  if (analysis.blocked) {
    const emptyProject: Project = {
      project_id: projectId,
      title,
      description: 'Blocked by HIWS Islamic Visual Safeguard.',
      production_mode: mode,
      output_format: format,
      fps,
      resolution: { width: res.width, height: res.height },
      historical_period_id: period,
      region,
      target_audience: analysis.target_audience,
      narrative_purpose: analysis.narrative_purpose,
      estimated_duration_sec: 0,
      language: {
        primaryLanguage: analysis.language_policy.primaryLanguage,
        outputLanguages: analysis.language_policy.outputLanguages,
        multilingualMode: analysis.language_policy.mode !== 'single',
      },
      music_policy: options.musicPolicy ?? 'minimal_acoustic',
      character_ids: [],
      environment_ids: [],
      scene_ids: [],
      approval_state: 'rejected',
      safeguards: analysis.safeguards,
      render_readiness: 'planning',
      schema_version: MOTION_STUDIO_SCHEMA_VERSION,
      created_at: timestamp,
      updated_at: timestamp,
    };

    const emptySb = createDocumentaryStoryboard({
      title,
      script: options.script,
      productionMode: mode,
      outputFormat: format,
      period,
    });

    return {
      schema_version: MOTION_STUDIO_SCHEMA_VERSION,
      honest_notice: HONEST_PLANNING_NOTICE,
      project: emptyProject,
      analysis,
      scenes: [],
      shots: [],
      characters: [],
      environments: [],
      audio_assets: [],
      storyboard: emptySb,
      timeline: generateProductionTimeline({ shots: [], productionMode: mode, outputFormat: format, fps }),
      character_bible_legacy: [],
      environment_bible_legacy: [],
      blocked: true,
      block_reason: analysis.block_reason,
    };
  }

  // Reuse existing HIWS Character & Environment Bible builders
  const charInputs = (analysis.characters.length > 0 ? analysis.characters : mode === 'podcast' ? ['Podcast Host', 'Historical Guest'] : ['Narrator / Historical Witness']).map((name) => ({
    nameOrRole: name,
    period,
    roleContext: mode === 'podcast' ? 'Video podcast speaker' : 'Historical documentary role',
  }));
  const charBible = createCharacterBible({
    characters: charInputs,
    period,
    aspectRatio: format,
  });

  const envInputs = (analysis.locations.length > 0 ? analysis.locations : [mode === 'podcast' ? 'Treated Documentary Podcast Studio' : `${region} Courtyard`]).map((loc) => ({
    name: loc,
    weather: mode === 'podcast' ? 'Controlled indoor studio' : 'Clear golden-hour light',
  }));
  const envBible = createEnvironmentBible({
    locations: envInputs,
    period,
    region,
  });

  const characters: Character[] = charBible.characters.map((c, idx) => ({
    character_id: c.character_id,
    project_id: projectId,
    name: c.name_or_role,
    role:
      mode === 'podcast'
        ? idx === 0
          ? 'host'
          : 'guest'
        : 'historical_archetype',
    is_anonymous_archetype: c.is_anonymous_archetype,
    visual_depiction_allowed: c.safeguard_status === 'SAFE',
    appearance_summary: c.silhouette_and_proportions,
    age_range: 'Adult (verify for specific era)',
    costume_rules: [c.wardrobe_lock],
    color_palette: c.color_palette_hex,
    props: c.signature_props,
    speaking_style: mode === 'podcast' ? 'Calm conversational documentary clarity' : 'Measured reflective narration',
    expression_notes: c.facial_expression_range.join(', '),
    movement_notes: c.body_language_notes,
    forbidden_changes: c.continuity_rules,
    approved_variations: [],
    reference_asset_ids: [],
    evidence_tier: 'artistic_reconstruction',
    created_at: timestamp,
    updated_at: timestamp,
  }));

  const environments: Environment[] = envBible.environments.map((e) => ({
    environment_id: e.location_id,
    project_id: projectId,
    name: e.name,
    location_label: `${e.name}, ${e.region}`,
    historical_period: e.period,
    region: e.region,
    architecture_notes: [e.architecture_and_materials],
    geography_notes: e.geography_and_terrain,
    materials: [e.architecture_and_materials],
    color_palette: ['#C8B598', '#3B4A5E', '#8B6914'],
    default_lighting: e.day_night_states[0] ?? 'Golden hour natural key',
    weather_states: e.weather_continuity_rules,
    time_of_day_variants: e.day_night_states,
    background_elements: e.ambient_props,
    forbidden_anachronisms: e.negative_constraints,
    continuity_rules: e.weather_continuity_rules,
    symbolic_safe_alternative: e.symbolic_storytelling_option,
    reference_asset_ids: [],
    evidence_tier:
      e.evidence_status === 'Archaeological Evidence'
        ? 'primary_source'
        : e.evidence_status === 'Scholarly Interpretation'
          ? 'scholarly_interpretation'
          : 'artistic_reconstruction',
    created_at: timestamp,
    updated_at: timestamp,
  }));

  const shotSeq = generateShotSequence({
    script: options.script,
    productionMode: mode,
    outputFormat: format,
    period,
    environmentIds: environments.map((e) => e.environment_id),
    characterIds: characters.map((c) => c.character_id),
    targetDurationSec: options.targetDurationSec,
    outputLanguage: options.outputLanguage,
  });

  const storyboard = createDocumentaryStoryboard({
    title,
    script: options.script,
    productionMode: mode,
    outputFormat: format,
    period,
    targetDurationSec: options.targetDurationSec,
    outputLanguage: options.outputLanguage,
  });

  const shotsByScene = new Map<string, Shot[]>();
  for (const shot of shotSeq.shots) {
    const arr = shotsByScene.get(shot.scene_id) ?? [];
    arr.push(shot);
    shotsByScene.set(shot.scene_id, arr);
  }

  const audioAssets: AudioAsset[] = [];
  const scenes: Scene[] = storyboard.scenes.map((scSummary, idx) => {
    const sceneShots = shotsByScene.get(scSummary.scene_id) ?? [];
    const envId = environments[idx % Math.max(1, environments.length)]?.environment_id ?? 'ENV-01';
    const voiceAssetId = `AUD-${scSummary.scene_id}-VO`;
    const evidenceTier: HistoricalEvidenceTier = analysis.historical_claims[idx]
      ? mapEvidenceTier(analysis.historical_claims[idx].classification)
      : 'artistic_reconstruction';

    audioAssets.push({
      audio_asset_id: voiceAssetId,
      project_id: projectId,
      scene_id: scSummary.scene_id,
      character_id: characters[0]?.character_id,
      track_type: mode === 'podcast' ? 'podcast_host' : 'narration',
      language: analysis.language_policy.primaryLanguage,
      script_text: sceneShots.map((s) => s.audio_cues[0]?.description ?? '').join(' ').trim(),
      duration_sec: scSummary.duration_sec,
      sample_rate_hz: 48000,
      channels: mode === 'podcast' ? 1 : 2,
      target_lufs: mode === 'podcast' ? -16 : -14,
      true_peak_dbtp: -1.0,
      segments: [],
      execution_state: 'spec_only',
      evidence_label: 'paraphrase',
      created_at: timestamp,
      updated_at: timestamp,
    });

    return {
      scene_id: scSummary.scene_id,
      project_id: projectId,
      order_index: idx,
      act_label: scSummary.act_label,
      title: scSummary.title,
      summary: sceneShots[0]?.visual_description ?? scSummary.title,
      production_mode: mode,
      duration_sec: scSummary.duration_sec,
      emotional_tone: analysis.emotional_progression[idx % Math.max(1, analysis.emotional_progression.length)] ?? 'Reflective',
      historical_period_lock: period,
      evidence_tier: evidenceTier,
      environment_id: envId,
      character_ids: characters.slice(0, mode === 'podcast' ? 2 : 1).map((c) => c.character_id),
      shot_ids: sceneShots.map((sh) => sh.shot_id),
      audio_asset_ids: [voiceAssetId],
      parallax_layers:
        mode === '2.5d' || mode === 'hybrid'
          ? [
              { layer_id: `${scSummary.scene_id}-L1`, depth_plane: 'foreground', z_depth_normalized: 0.15, motion_factor: 1.25, description: 'Soft foreground arch / framing element' },
              { layer_id: `${scSummary.scene_id}-L2`, depth_plane: 'midground', z_depth_normalized: 0.5, motion_factor: 1.0, description: 'Primary subject & focal action plane' },
              { layer_id: `${scSummary.scene_id}-L3`, depth_plane: 'background', z_depth_normalized: 0.9, motion_factor: 0.35, description: 'Sky, horizon & distant architecture' },
            ]
          : undefined,
      scene_3d:
        mode === '3d' || mode === 'hybrid'
          ? {
              engine_target: 'blender_cycles',
              lighting_kelvin_key: 4200,
              lighting_kelvin_fill: 2400,
              volumetrics_enabled: true,
              camera_rig_type: 'dolly',
              crowd_density: 'sparse',
            }
          : undefined,
      podcast_segment:
        mode === 'podcast'
          ? {
              speaker_id: characters[idx % Math.max(1, characters.length)]?.character_id ?? 'CHAR-01',
              segment_type: idx === 0 ? 'intro' : idx === storyboard.scenes.length - 1 ? 'outro' : 'dialogue',
              cutaway_shot_ids: sceneShots.filter((_, sIdx) => sIdx > 0).map((s) => s.shot_id),
              b_roll_mode: '2.5d_card',
              chapter_title: scSummary.title,
            }
          : undefined,
      continuity_notes: sceneShots[0]?.continuity_requirements ?? [],
      safeguards: analysis.safeguards,
      approval_state: 'draft',
      created_at: timestamp,
      updated_at: timestamp,
    };
  });

  const timeline = generateProductionTimeline({
    shots: shotSeq.shots,
    productionMode: mode,
    outputFormat: format,
    fps,
    musicPolicy: options.musicPolicy ?? 'minimal_acoustic',
  });

  const project: Project = {
    project_id: projectId,
    title,
    description: analysis.main_topic,
    production_mode: mode,
    output_format: format,
    fps,
    resolution: { width: res.width, height: res.height },
    historical_period_id: period,
    region,
    target_audience: analysis.target_audience,
    narrative_purpose: analysis.narrative_purpose,
    estimated_duration_sec: timeline.total_duration_sec,
    language: {
      primaryLanguage: analysis.language_policy.primaryLanguage,
      outputLanguages: analysis.language_policy.outputLanguages,
      multilingualMode: analysis.language_policy.mode !== 'single',
    },
    music_policy: options.musicPolicy ?? 'minimal_acoustic',
    podcast_config:
      mode === 'podcast'
        ? {
            showTitle: title,
            hostSpeakerIds: characters.slice(0, 1).map((c) => c.character_id),
            guestSpeakerIds: characters.slice(1).map((c) => c.character_id),
            enableDynamicFraming: true,
            enableWaveformVisualizer: true,
            enableChapterMarkers: true,
            enableSubtitles: true,
            targetLoudnessLufs: -16,
          }
        : undefined,
    character_ids: characters.map((c) => c.character_id),
    environment_ids: environments.map((e) => e.environment_id),
    scene_ids: scenes.map((s) => s.scene_id),
    approval_state: 'draft',
    safeguards: analysis.safeguards,
    render_readiness: 'planning',
    schema_version: MOTION_STUDIO_SCHEMA_VERSION,
    created_at: timestamp,
    updated_at: timestamp,
  };

  return {
    schema_version: MOTION_STUDIO_SCHEMA_VERSION,
    honest_notice: HONEST_PLANNING_NOTICE,
    project,
    analysis,
    scenes,
    shots: shotSeq.shots,
    characters,
    environments,
    audio_assets: audioAssets,
    storyboard,
    timeline,
    character_bible_legacy: charBible.characters,
    environment_bible_legacy: envBible.environments,
    blocked: false,
  };
}
