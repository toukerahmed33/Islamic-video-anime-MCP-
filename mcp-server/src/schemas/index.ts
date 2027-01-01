/**
 * Strict Zod 4 input schemas for all HIWS MCP tools and explicitly supplied
 * user project context packages. No arbitrary code execution or HTML/URL trust.
 */
import { z } from 'zod';

/**
 * Optional project context exported manually by the user from HIWS IndexedDB.
 * Processed statelessly; the server never assumes direct browser storage access.
 */
export const projectContextSchema = z
  .object({
    projectOverview: z.string().max(4_000).optional(),
    characterBible: z.string().max(8_000).optional(),
    environmentBible: z.string().max(8_000).optional(),
    historicalClaims: z.array(z.string().max(1_000)).max(50).optional(),
    sceneDescriptions: z.array(z.string().max(2_000)).max(50).optional(),
    continuityRules: z.array(z.string().max(1_000)).max(50).optional(),
    productionPreferences: z.string().max(2_000).optional(),
  })
  .strict();

export type SuppliedProjectContext = z.infer<typeof projectContextSchema>;

export const getPeriodProfileInput = {
  period_id: z.string().trim().min(2).max(80).optional().describe('Period ID slug, e.g. abbasid-caliphate'),
  period_name: z.string().trim().min(2).max(120).optional().describe('Period name, e.g. Al-Andalus'),
};

export const getCityProfileInput = {
  city_id: z.string().trim().min(2).max(80).optional().describe('City slug, e.g. cordoba-10c, baghdad-early-abbasid'),
  city_name: z.string().trim().min(2).max(100).optional().describe('City name, e.g. Baghdad, Cairo, Damascus'),
  identifier: z.string().trim().min(2).max(80).optional().describe('Legacy alias for city_id or city_name'),
  historical_period: z.string().trim().max(120).optional().describe('Optional period disambiguation'),
};

export const verifyHistoricalClaimInput = {
  claim: z.string().trim().min(5).max(2_000).describe('Historical claim statement to evaluate against supplied evidence only'),
  supporting_sources: z.array(z.string().trim().min(2).max(500)).max(20).optional().describe('Explicitly provided supporting references'),
  contradicting_sources: z.array(z.string().trim().min(2).max(500)).max(20).optional().describe('Explicitly provided contradicting references'),
  context: projectContextSchema.optional(),
};

export const searchKnowledgeLibraryInput = {
  query: z.string().trim().min(1).max(200).describe('Keyword query against built-in packaged knowledge or supplied context'),
  category: z.enum(['all', 'periods', 'cities', 'timeline', 'architecture', 'culture', 'skills', 'templates']).default('all'),
  period: z.string().trim().max(120).optional(),
  limit: z.number().int().min(1).max(30).default(10),
  context: projectContextSchema.optional(),
};

export const getHistoricalTimelineInput = {
  period: z.string().trim().min(2).max(120).describe('Historical period name or ID slug'),
  region: z.string().trim().max(120).optional(),
  start_date: z.number().int().min(-5000).max(2100).optional().describe('Optional CE/BCE integer start year (negative = BCE)'),
  end_date: z.number().int().min(-5000).max(2100).optional().describe('Optional CE/BCE integer end year (negative = BCE)'),
};

export const createCharacterProfileInput = {
  character_details: z.string().trim().min(5).max(2_000),
  historical_context: z.string().trim().min(3).max(1_000),
  appearance_constraints: z.string().trim().max(1_500).optional(),
  costume_details: z.string().trim().min(3).max(1_500),
  reference_data: z.string().trim().max(2_000).optional(),
  context: projectContextSchema.optional(),
};

export const createEnvironmentProfileInput = {
  location: z.string().trim().min(2).max(200),
  period: z.string().trim().min(2).max(140),
  geography: z.string().trim().min(3).max(1_500),
  architecture: z.string().trim().min(3).max(2_000),
  environment_details: z.string().trim().max(2_000).optional(),
  evidence_references: z.string().trim().max(1_500).optional(),
  context: projectContextSchema.optional(),
};

export const generateSceneBreakdownInput = {
  script_or_narrative: z.string().trim().min(10).max(25_000),
  project_context: z.string().trim().max(3_000).optional(),
  target_duration_sec: z.number().int().min(5).max(7_200).default(60),
  visual_style: z.string().trim().min(2).max(200).default('2.5D illustrated historical realism'),
  production_mode: z.enum(['2.5d-parallax', 'realistic-3d', 'hybrid']).optional().describe('Explicitly distinguish 2.5D parallax from true 3D production'),
  aspect_ratio: z.enum(['16:9', '9:16', '1:1']).optional(),
  period: z.string().trim().max(140).optional(),
  character_bible_ids: z.array(z.string().trim().max(60)).max(20).optional(),
  environment_bible_ids: z.array(z.string().trim().max(60)).max(20).optional(),
  context: projectContextSchema.optional(),
};

export const generate3dScenePromptInput = {
  scene_description: z.string().trim().min(10).max(4_000),
  character_profiles: z.string().trim().max(4_000).optional(),
  environment_profile: z.string().trim().max(4_000).optional(),
  visual_style: z.string().trim().min(2).max(300).default('Photorealistic historical 3D planning plate'),
  camera_instructions: z.string().trim().max(1_500).optional(),
  context: projectContextSchema.optional(),
};

export const generateCameraPlanInput = {
  scene_description: z.string().trim().min(10).max(3_000),
  shot_type: z.enum([
    'Extreme wide shot',
    'Wide shot',
    'Full shot',
    'Medium shot',
    'Medium close-up',
    'Close-up',
    'Extreme close-up',
    'Over-the-shoulder',
    'Point of view',
    'Establishing shot',
    'Insert shot',
  ]).default('Establishing shot'),
  visual_objective: z.string().trim().min(3).max(1_000),
  camera_preferences: z.string().trim().max(1_000).optional(),
};

export const generateAudioPlanInput = {
  scene_description: z.string().trim().min(10).max(3_000),
  dialogue: z.string().trim().max(4_000).optional(),
  environment: z.string().trim().min(2).max(1_000),
  audio_preferences: z.string().trim().max(1_000).optional(),
};

export const runHistoricalQaInput = {
  project_context: z.string().trim().max(4_000).optional(),
  scene_descriptions: z.array(z.string().trim().min(2).max(3_000)).min(1).max(30),
  historical_claims: z.array(z.string().trim().max(1_000)).max(30).optional(),
  character_profiles: z.array(z.string().trim().max(2_000)).max(20).optional(),
  environment_profiles: z.array(z.string().trim().max(2_000)).max(20).optional(),
  context: projectContextSchema.optional(),
};

/* Phase 10: Workflow Orchestration MCP Tool Schemas */

export const listWorkflowsInput = {
  category: z.string().trim().max(80).optional().describe('Optional category filter'),
  query: z.string().trim().max(120).optional().describe('Optional keyword search'),
};

export const getWorkflowDetailsInput = {
  workflow_id: z.string().trim().min(2).max(120).describe('Packaged workflow ID, e.g. wf-historical-documentary'),
};

export const validateWorkflowInput = {
  workflow_name: z.string().trim().min(2).max(160).describe('Workflow name to validate'),
  steps: z
    .array(
      z.object({
        stepKey: z.string().trim().min(2).max(80),
        dependencies: z.array(z.string().trim().min(1).max(80)).max(40).default([]),
      })
    )
    .min(1)
    .max(50),
};

export const prepareWorkflowExecutionInput = {
  workflow_id: z.string().trim().min(2).max(120),
  inputs: z.record(z.string().max(80), z.string().max(5_000)).default({}),
  context: projectContextSchema.optional(),
};

export const executeLocalWorkflowInput = {
  workflow_id: z.string().trim().min(2).max(120),
  inputs: z.record(z.string().max(80), z.string().max(5_000)).default({}),
};

export const getWorkflowRunStatusInput = {
  run_id: z.string().trim().min(2).max(140),
  supplied_run_snapshot: z
    .object({
      workflowId: z.string().max(120),
      status: z.string().max(40),
      executionMode: z.enum(['local-rule-based', 'external-ai']),
      completedSteps: z.number().int().min(0).max(200),
      totalSteps: z.number().int().min(0).max(200),
      pendingApprovals: z.array(z.string().max(160)).max(50).default([]),
    })
    .optional(),
};

export const exportWorkflowResultInput = {
  workflow_id: z.string().trim().min(2).max(120),
  format: z.enum(['markdown', 'json', 'csv']).default('markdown'),
  inputs: z.record(z.string().max(80), z.string().max(5_000)).default({}),
};

/* Auto Skill Router MCP Tool Schemas */

export const listSkillsInput = {
  category_id: z.string().trim().max(80).optional().describe('Optional skill category filter'),
  status: z.enum(['all', 'active', 'disabled']).default('all'),
  scope: z
    .enum(['all', 'core', 'documentary', 'movielook', 'realism'])
    .default('all')
    .describe('Filter between 10 core, 19 documentary, 21 MovieLook, 30 advanced realism, or all 80 skills'),
  phase: z
    .number()
    .int()
    .min(1)
    .max(6)
    .optional()
    .describe('Optional phase filter (1–6) for the 30 advanced realism skills'),
  query: z.string().trim().max(120).optional().describe('Optional keyword search'),
};

export const getSkillInput = {
  skill_ids: z
    .array(z.string().trim().min(2).max(100))
    .min(1)
    .max(8)
    .describe('One or more skill IDs from any scope (10 core, 19 documentary, 21 MovieLook, or 30 realism) to fetch FULL instructions'),
  format: z.enum(['markdown', 'json']).default('markdown').describe('Return full SKILL.md markdown or structured JSON with recipes/playbooks'),
  include_dependencies: z.boolean().default(true).describe('Automatically include prerequisite dependency skills in topological order'),
};

const outputLanguageSchema = z
  .string()
  .trim()
  .max(60)
  .default('auto')
  .describe(
    'Output language mode: "auto" (match input language(s) strictly — single language returns only that language, bilingual/mixed returns all together), or explicit ISO code(s) like "en", "bn", "ar", "hi", "en+bn", "ar,en"'
  );

export const buildMovielookPackInput = {
  scene: z.string().trim().min(3).max(4_000).describe('Scene description in any language (e.g. English, Bengali, Arabic, Hindi, or mixed bilingual)'),
  scene_skill: z.string().trim().min(2).max(80).optional().describe('Optional explicit MovieLook scene skill ID (e.g. movielook-ocean, movielook-desert, movielook-cozy-interior)'),
  duration_sec: z.number().int().min(20).max(120).default(40),
  aspect_ratio: z.enum(['9:16', '16:9', '1:1']).default('9:16'),
  include_sound: z.boolean().default(true).describe('Include movielook-sound WebAudio ambient bed recipe as step 10/10'),
  historical_islamic: z.boolean().optional().describe('Force brass oil-lamp glow swaps instead of neon/cyberpunk terms'),
  cta_keyword: z.string().trim().max(40).optional().describe('ALL CAPS comment keyword for reel script CTA'),
  output_language: outputLanguageSchema,
};

export const selectSkillsForScriptInput = {
  script_or_prompt: z.string().trim().min(5).max(20_000).describe('User script, premise, or prompt in any language or mixed languages'),
  target_format: z
    .enum(['auto', 'vertical-9x16', 'documentary', 'city-reconstruction', 'character-design', 'verification-only', 'movielook-reel'])
    .default('auto'),
  target_duration_sec: z.number().int().min(10).max(7_200).optional().describe('Target video duration in seconds'),
  max_skills: z.number().int().min(1).max(12).default(6),
  output_language: outputLanguageSchema,
};

export const buildVideoProductionPackInput = {
  script_or_prompt: z.string().trim().min(5).max(20_000).describe('User script, premise, or prompt in any language or mixed languages'),
  title: z.string().trim().max(160).optional(),
  period: z.string().trim().max(140).optional(),
  style_mode: z.enum(['Stylized Folklore', 'Strict Period-Locked']).default('Stylized Folklore'),
  target_format: z
    .enum(['auto', 'vertical-9x16', 'documentary', 'city-reconstruction', 'character-design', 'verification-only', 'movielook-reel'])
    .default('auto'),
  target_duration_sec: z.number().int().min(10).max(7_200).default(120),
  skill_ids: z.array(z.string().trim().min(2).max(100)).max(12).optional().describe('Optional explicit skill IDs from ANY of the 80 skills; omit for automatic selection'),
  output_language: outputLanguageSchema,
};

export const buildRealismBoostPackInput = {
  scene_or_script: z
    .string()
    .trim()
    .min(5)
    .max(12_000)
    .describe('Scene description, shot list, or script in any language (single, bilingual, or multilingual)'),
  target_engine: z
    .enum(['hybrid', 'ai-video', 'threejs', 'post-production'])
    .default('hybrid')
    .describe('Deliverable target: hybrid (all 3), ai-video (Veo/Kling/Runway), threejs (live 3D/GLSL/WebAudio), or post-production (CapCut/DaVinci/audio)'),
  quality_preset: z
    .enum(['shorts-fast', 'documentary-cinema', 'feature-max'])
    .default('documentary-cinema')
    .describe('Balances depth and speed: shorts-fast (5 skills), documentary-cinema (8 skills), feature-max (10 skills)'),
  phases: z
    .array(z.number().int().min(1).max(6))
    .max(6)
    .optional()
    .describe('Optional filter to specific realism phases (1=Skin/Materials, 2=Physics/Smoke, 3=Camera/Continuity, 4=LipSync/Acting, 5=Islamic Arch/Crowds, 6=Audio/ACES/QA)'),
  max_skills: z.number().int().min(3).max(12).optional(),
  historical_islamic: z.boolean().optional().describe('Force historical Islamic oil-lamp swaps & era-purity safeguards'),
  output_language: outputLanguageSchema,
};

/* Advanced Documentary Animation Skills Engine (16 Net-New Tool Schemas) */

const progressionModeSchema = z.enum(['manual-approval', 'auto']).default('auto');
const productionModeSchema = z.enum(['2.5d-parallax', 'realistic-3d', 'hybrid']);
const aspectRatioSchema = z.enum(['16:9', '9:16', '1:1']);

export const analyzeDocumentaryScriptInput = {
  script: z.string().trim().min(10).max(25_000),
  target_audience: z.string().trim().max(200).optional(),
  preferred_style: z.enum(['auto', '2.5d-parallax', 'realistic-3d', 'hybrid']).default('auto'),
  aspect_ratio: aspectRatioSchema.optional(),
  progression_mode: progressionModeSchema,
};

export const buildStoryStructureInput = {
  script: z.string().trim().min(10).max(25_000),
  target_duration_sec: z.number().int().min(15).max(7_200).optional(),
  narrative_framework: z.enum(['classic-3-act', 'investigative', 'chronological', 'thematic']).optional(),
  progression_mode: progressionModeSchema,
};

export const extractHistoricalClaimsInput = {
  script: z.string().trim().min(10).max(25_000),
  supplied_sources: z.array(z.string().trim().min(2).max(500)).max(30).optional(),
  progression_mode: progressionModeSchema,
};

export const createCharacterBibleInput = {
  characters: z
    .array(
      z.object({
        nameOrRole: z.string().trim().min(2).max(120),
        period: z.string().trim().max(140).optional(),
        roleContext: z.string().trim().max(300).optional(),
        appearanceNotes: z.string().trim().max(500).optional(),
        costumeNotes: z.string().trim().max(500).optional(),
      })
    )
    .min(1)
    .max(20),
  period: z.string().trim().min(2).max(140),
  style_mode: z.string().trim().max(120).optional(),
  aspect_ratio: aspectRatioSchema.default('16:9'),
};

export const createEnvironmentBibleInput = {
  locations: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(140),
        geography: z.string().trim().max(500).optional(),
        architecture: z.string().trim().max(600).optional(),
        weather: z.string().trim().max(200).optional(),
        evidenceNotes: z.string().trim().max(500).optional(),
      })
    )
    .min(1)
    .max(20),
  period: z.string().trim().min(2).max(140),
  region: z.string().trim().min(2).max(140),
};

export const generateShotListInput = {
  script: z.string().trim().min(10).max(25_000),
  target_duration_sec: z.number().int().min(10).max(7_200).optional(),
  production_mode: productionModeSchema.optional(),
  aspect_ratio: aspectRatioSchema.optional(),
  period: z.string().trim().max(140).optional(),
};

export const generateStoryboardPromptsInput = {
  script: z.string().trim().min(10).max(25_000),
  target_duration_sec: z.number().int().min(10).max(7_200).optional(),
  visual_style: z.string().trim().max(200).optional(),
  production_mode: productionModeSchema.optional(),
  aspect_ratio: aspectRatioSchema.optional(),
  period: z.string().trim().max(140).optional(),
};

export const generateCinematicCameraPlanInput = {
  scene_description: z.string().trim().min(5).max(3_000),
  shot_type: z.string().trim().max(100).optional(),
  production_mode: productionModeSchema.optional(),
  aspect_ratio: aspectRatioSchema.optional(),
  emotional_goal: z.string().trim().max(400).optional(),
};

export const generateAnimationInstructionsInput = {
  scene_description: z.string().trim().min(5).max(3_000),
  emotion: z.string().trim().max(200).optional(),
  crowd_density: z.enum(['none', 'sparse', 'moderate', 'bustling']).default('sparse'),
  production_mode: productionModeSchema.optional(),
};

export const generateLightingPlanInput = {
  location: z.string().trim().min(2).max(200),
  time_of_day: z.string().trim().max(100).optional(),
  weather: z.string().trim().max(160).optional(),
  mood: z.string().trim().max(160).optional(),
  production_mode: productionModeSchema.optional(),
};

export const generateSoundscapePlanInput = {
  environment: z.string().trim().min(2).max(200),
  scene_actions: z.array(z.string().trim().max(180)).max(20).optional(),
  weather: z.string().trim().max(160).optional(),
};

export const generateMusicDirectionInput = {
  scenes: z
    .array(
      z.object({
        scene_id: z.string().trim().min(2).max(40),
        mood: z.string().trim().max(140).optional(),
      })
    )
    .min(1)
    .max(30),
  audio_policy: z.enum(['minimal-acoustic', 'vocal-only', 'ambient-drone', 'no-music']).default('minimal-acoustic'),
};

export const generateNarrationAndDialogueInput = {
  script: z.string().trim().min(10).max(25_000),
  languages: z.array(z.string().trim().min(2).max(16)).max(10).optional(),
  output_language: outputLanguageSchema,
  tone: z.string().trim().max(200).optional(),
};

export const generateEditingTimelineInput = {
  script: z.string().trim().min(10).max(25_000).optional(),
  scenes: z
    .array(
      z.object({
        scene_id: z.string().trim().min(2).max(40),
        scene_title: z.string().trim().max(200),
        estimated_duration: z.number().min(1).max(3_600),
        transition: z.string().trim().max(200).optional(),
        shot_sequence: z
          .array(
            z.object({
              shot_id: z.string().trim().min(2).max(60),
              estimated_duration_sec: z.number().min(1).max(600),
              shot_type: z.string().trim().max(120),
              transition_out: z.string().trim().max(200).optional(),
            })
          )
          .max(20)
          .optional(),
      })
    )
    .max(40)
    .optional(),
  target_duration_sec: z.number().int().min(10).max(7_200).optional(),
  languages: z.array(z.string().trim().min(2).max(16)).max(10).optional(),
  output_language: outputLanguageSchema,
  aspect_ratio: aspectRatioSchema.default('16:9'),
  frame_rate: z.union([z.literal(24), z.literal(25), z.literal(30)]).optional(),
};

export const runDocumentaryQualityCheckInput = {
  script: z.string().trim().max(25_000).optional(),
  scenes: z
    .array(
      z.object({
        scene_id: z.string().trim().min(2).max(40),
        script_segment: z.string().max(3_000).optional(),
        environment_description: z.string().max(2_000).optional(),
        historical_evidence_refs: z.array(z.string().max(500)).max(20).optional(),
        image_generation_prompt: z.string().max(3_000).optional(),
        production_mode: z.string().max(60).optional(),
      })
    )
    .min(1)
    .max(40),
  claims: z
    .array(
      z.object({
        claimId: z.string().max(40).optional(),
        statement: z.string().max(1_000),
        classification: z.string().max(80).optional(),
        sourceMarkerPresent: z.boolean().optional(),
      })
    )
    .max(40)
    .optional(),
  has_character_bible: z.boolean().optional(),
  has_environment_bible: z.boolean().optional(),
};

export const exportProductionPackageInput = {
  script: z.string().trim().max(25_000).optional(),
  title: z.string().trim().max(160).optional(),
  period: z.string().trim().max(140).optional(),
  region: z.string().trim().max(140).optional(),
  target_duration_sec: z.number().int().min(10).max(7_200).optional(),
  production_mode: productionModeSchema.optional(),
  aspect_ratio: aspectRatioSchema.optional(),
  audio_policy: z.enum(['minimal-acoustic', 'vocal-only', 'ambient-drone', 'no-music']).optional(),
  format: z
    .enum([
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
    ])
    .default('complete-json'),
  scene_id: z.string().trim().max(40).optional(),
  skill_id: z.string().trim().max(100).optional(),
};

/* HIWS Motion Studio — Phase 02 Core Production Intelligence (5 Net-New Tool Schemas) */

const motionStudioModeSchema = z.enum(['podcast', '2.5d', '3d', 'hybrid']);
const motionStudioMusicPolicySchema = z.enum([
  'no_music',
  'vocal_only_nasheed',
  'minimal_acoustic',
  'ambient_drone',
]);

export const analyzeProductionScriptInput = {
  script: z.string().trim().min(10).max(25_000),
  target_audience: z.string().trim().max(200).optional(),
  production_mode: z.enum(['auto', 'podcast', '2.5d', '3d', 'hybrid']).default('auto'),
  output_format: aspectRatioSchema.default('16:9'),
  music_policy: motionStudioMusicPolicySchema.optional(),
  output_language: outputLanguageSchema,
  supplied_sources: z.array(z.string().trim().min(2).max(500)).max(30).optional(),
  target_duration_sec: z.number().int().min(15).max(7_200).optional(),
};

export const generateShotSequenceInput = {
  script: z.string().trim().min(10).max(25_000),
  production_mode: motionStudioModeSchema.default('hybrid'),
  output_format: aspectRatioSchema.default('16:9'),
  period: z.string().trim().max(140).optional(),
  environment_ids: z.array(z.string().trim().min(2).max(60)).max(20).optional(),
  character_ids: z.array(z.string().trim().min(2).max(60)).max(20).optional(),
  target_duration_sec: z.number().int().min(10).max(7_200).optional(),
  output_language: outputLanguageSchema,
};

export const createDocumentaryStoryboardInput = {
  title: z.string().trim().max(140).optional(),
  script: z.string().trim().min(10).max(25_000),
  production_mode: motionStudioModeSchema.default('hybrid'),
  output_format: aspectRatioSchema.default('16:9'),
  period: z.string().trim().max(140).optional(),
  target_duration_sec: z.number().int().min(10).max(7_200).optional(),
  output_language: outputLanguageSchema,
};

export const generateProductionBlueprintInput = {
  title: z.string().trim().max(140).optional(),
  script: z.string().trim().min(10).max(25_000),
  target_audience: z.string().trim().max(200).optional(),
  production_mode: z.enum(['auto', 'podcast', '2.5d', '3d', 'hybrid']).default('auto'),
  output_format: aspectRatioSchema.default('16:9'),
  period: z.string().trim().max(140).optional(),
  region: z.string().trim().max(140).optional(),
  music_policy: motionStudioMusicPolicySchema.optional(),
  fps: z.union([z.literal(24), z.literal(25), z.literal(30), z.literal(60)]).optional(),
  target_duration_sec: z.number().int().min(10).max(7_200).optional(),
  output_language: outputLanguageSchema,
  supplied_sources: z.array(z.string().trim().min(2).max(500)).max(30).optional(),
};

export const generateProductionTimelineInput = {
  script: z.string().trim().min(10).max(25_000).optional(),
  production_mode: motionStudioModeSchema.default('hybrid'),
  output_format: aspectRatioSchema.default('16:9'),
  fps: z.union([z.literal(24), z.literal(25), z.literal(30), z.literal(60)]).optional(),
  music_policy: motionStudioMusicPolicySchema.optional(),
  target_duration_sec: z.number().int().min(10).max(7_200).optional(),
  period: z.string().trim().max(140).optional(),
  shots: z
    .array(
      z.object({
        shot_id: z.string().trim().min(2).max(80),
        scene_id: z.string().trim().min(2).max(80),
        duration: z.number().min(1).max(600),
        camera_angle: z.string().trim().max(200).default('Medium shot'),
        motion_instructions: z.string().trim().max(400).default(''),
        transition: z.string().trim().max(200).default('Cut'),
        audio_description: z.string().trim().max(400).optional(),
      })
    )
    .max(120)
    .optional(),
};

/* HIWS Motion Studio — Phase 03 Podcast Production Engine (2 Net-New Tool Schemas) */

export const createPodcastEpisodePlanInput = {
  title: z.string().trim().max(140).optional(),
  episode_number: z.number().int().min(1).max(10_000).optional(),
  script: z.string().trim().min(10).max(25_000),
  host_name: z.string().trim().max(80).optional(),
  guest_names: z.array(z.string().trim().min(1).max(80)).max(3).optional(),
  historical_period: z.string().trim().max(140).optional(),
  output_format: aspectRatioSchema.default('16:9'),
  fps: z.union([z.literal(24), z.literal(25), z.literal(30), z.literal(60)]).optional(),
  music_policy: motionStudioMusicPolicySchema.optional(),
  output_language: outputLanguageSchema,
};

export const generatePodcastVisualLayoutInput = {
  output_format: aspectRatioSchema.default('16:9'),
  speaker_count: z.number().int().min(1).max(4).default(2),
  enable_waveform: z.boolean().default(true),
  waveform_style: z.enum(['minimal_bars', 'subtle_line', 'centered_mirror']).default('minimal_bars'),
  enable_lower_thirds: z.boolean().default(true),
  language_hint: z.string().trim().max(400).optional(),
};

/* HIWS Motion Studio — Phase 04 2.5D & Realistic 3D Animation Specs (2 Net-New Tool Schemas) */

export const buildParallaxLayerPlanInput = {
  scene_title: z.string().trim().max(140).optional(),
  script: z.string().trim().min(10).max(25_000),
  historical_period: z.string().trim().max(140).optional(),
  output_format: aspectRatioSchema.default('16:9'),
  duration_sec: z.number().min(3).max(60).optional(),
  fps: z.union([z.literal(24), z.literal(25), z.literal(30), z.literal(60)]).optional(),
  camera_motion: z
    .enum(['push_in', 'pull_out', 'pan_left', 'pan_right', 'crane_drift', 'dolly_zoom_subtle'])
    .default('push_in'),
  output_language: outputLanguageSchema,
};

export const generateBlenderSceneSpecInput = {
  scene_title: z.string().trim().max(140).optional(),
  script: z.string().trim().min(10).max(25_000),
  historical_period: z.string().trim().max(140).optional(),
  output_format: aspectRatioSchema.default('16:9'),
  engine: z.enum(['CYCLES', 'EEVEE_NEXT']).default('CYCLES'),
  duration_sec: z.number().min(2).max(120).optional(),
  fps: z.union([z.literal(24), z.literal(25), z.literal(30), z.literal(60)]).optional(),
  crowd_density: z.enum(['none', 'sparse', 'moderate', 'dense']).optional(),
  camera_rig_type: z
    .enum(['free', 'dolly', 'crane', 'orbit', 'handheld_subtle', 'locked_tripod'])
    .optional(),
  output_mode: z.enum(['still_png', 'sequence_exr', 'video_mp4']).default('video_mp4'),
  samples: z.number().int().min(16).max(512).optional(),
  output_language: outputLanguageSchema,
};

/* HIWS Motion Studio — Phase 05 Rendering Orchestration (4 Net-New Tool Schemas) */

export const createRenderJobInput = {
  project_id: z.string().trim().min(2).max(80).optional(),
  scene_id: z.string().trim().min(2).max(80).optional(),
  shot_id: z.string().trim().min(2).max(80).optional(),
  operation: z.string().trim().min(3).max(80),
  output_format: aspectRatioSchema.default('16:9'),
  idempotency_key: z.string().trim().min(3).max(120).optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
  input_asset_ids: z.array(z.string().trim().min(2).max(80)).max(32).optional(),
  webhook_callback_url: z.string().trim().max(500).optional(),
  user_approved_paid_adapter: z.boolean().default(false),
  max_attempts: z.number().int().min(1).max(5).optional(),
  backoff_ms: z.number().int().min(500).max(60_000).optional(),
  timeout_ms: z.number().int().min(10_000).max(3_600_000).optional(),
};

export const getRenderJobStatusInput = {
  job_id: z.string().trim().min(3).max(80),
};

export const cancelRenderJobInput = {
  job_id: z.string().trim().min(3).max(80),
  reason: z.string().trim().max(120).optional(),
};

export const listRenderAdaptersInput = {
  include_paid_only: z.boolean().optional(),
};

/* HIWS Motion Studio — Phase 06 Post Production & Delivery Pipeline (1 Net-New Tool Schema) */

export const assemblePostProductionPackageInput = {
  project_id: z.string().trim().min(2).max(80).optional(),
  title: z.string().trim().max(140).optional(),
  upstream_assets: z
    .array(
      z.object({
        asset_id: z.string().trim().min(2).max(100),
        kind: z.enum(['video_clip', 'mixed_audio_master', 'voice_track', 'subtitle_track']),
        execution_state: z.enum([
          'prompt_only',
          'spec_only',
          'queued_for_render',
          'rendered',
          'verified_master',
          'failed',
        ]),
        duration_sec: z.number().min(0.1).max(7_200).optional(),
        checksum_sha256: z.string().trim().max(64).optional(),
        size_bytes: z.number().int().min(0).optional(),
      })
    )
    .max(200),
  delivery_formats: z.array(aspectRatioSchema).min(1).max(3).optional(),
  target_lufs: z.union([z.literal(-14), z.literal(-16)]).default(-16),
  fps: z.union([z.literal(24), z.literal(25), z.literal(30), z.literal(60)]).optional(),
  burn_subtitles: z.boolean().default(false),
  extract_waveform: z.boolean().default(false),
  generate_thumbnail: z.boolean().default(true),
  rtl_subtitles: z.boolean().default(false),
  preview_spec_only: z.boolean().default(false),
};

/* HIWS Motion Studio — Phase 07 End-to-End Quality Control Gates (1 Net-New Tool Schema) */

export const runProductionQcGateInput = {
  project_id: z.string().trim().min(2).max(80).optional(),
  title: z.string().trim().max(140).optional(),
  stage: z.enum(['VALIDATING', 'QUALITY_CHECK']).default('VALIDATING'),
  period: z.string().trim().max(120).optional(),
  script: z.string().trim().max(12_000).optional(),
  dialogue: z.string().trim().max(8_000).optional(),
  artistic_reconstruction_labeled: z.boolean().default(true),
  dramatized_dialogue_labeled: z.boolean().default(true),
  known_character_ids: z.array(z.string().trim().min(1).max(80)).max(200).optional(),
  known_environment_ids: z.array(z.string().trim().min(1).max(80)).max(200).optional(),
  shots: z
    .array(
      z.object({
        shot_id: z.string().trim().min(1).max(80),
        scene_id: z.string().trim().min(1).max(80).optional(),
        duration_sec: z.number(),
        character_ids: z.array(z.string().trim().min(1).max(80)).max(50).optional(),
        environment_id: z.string().trim().min(1).max(80).optional(),
        visual_description: z.string().max(1_500).optional(),
        generation_prompt: z.string().max(2_000).optional(),
      })
    )
    .max(300)
    .optional(),
  assets: z
    .array(
      z.object({
        asset_id: z.string().trim().min(1).max(120),
        kind: z.enum(['video_clip', 'mixed_audio_master', 'voice_track', 'subtitle_track', 'final_master']),
        execution_state: z.enum([
          'prompt_only',
          'spec_only',
          'queued_for_render',
          'rendered',
          'verified_master',
          'failed',
        ]),
        size_bytes: z.number().int().min(0).optional(),
        checksum_sha256: z.string().trim().max(128).optional(),
      })
    )
    .max(300)
    .optional(),
  audio_metrics: z
    .object({
      target_lufs: z.union([z.literal(-14), z.literal(-16)]).optional(),
      integrated_lufs: z.number().min(-70).max(10).optional(),
      true_peak_dbtp: z.number().min(-70).max(20).optional(),
    })
    .optional(),
  subtitle_cues: z
    .array(
      z.object({
        cue_id: z.string().trim().min(1).max(60),
        start_sec: z.number().min(0),
        end_sec: z.number().min(0),
        text: z.string().max(500),
      })
    )
    .max(500)
    .optional(),
  expected_duration_sec: z.number().min(0.1).max(14_400).optional(),
};

/* Adaptive Character Architect (1 Net-New Tool Schema) */

export const buildAdaptiveCharacterSpecInput = {
  name: z.string().trim().min(1).max(80).optional(),
  script: z.string().trim().max(12_000).optional(),
  age_stage: z
    .enum(['child', 'teen', 'young_adult', 'adult', 'middle_aged', 'elderly', 'very_elderly'])
    .default('adult'),
  build_type: z.enum(['slender', 'average', 'broad', 'sturdy']).optional(),
  role_archetype: z
    .enum(['commoner', 'artisan', 'scholar', 'merchant', 'official', 'traveler', 'custom'])
    .optional(),
  style_preset: z
    .enum(['photorealistic_documentary', 'stylized_3d', 'painterly_25d'])
    .optional(),
  polish_tier: z.enum(['draft', 'refined', 'hero_cinema']).optional(),
  enabled_polish_passes: z
    .array(
      z.enum([
        'skin_pores_wrinkles',
        'eye_moisture_catchlight',
        'cloth_weave_wear',
        'natural_asymmetry',
        'historical_weathering',
        'hand_beard_detail',
      ])
    )
    .max(6)
    .optional(),
  historical_period: z.string().trim().max(100).optional(),
  region: z.string().trim().max(100).optional(),
  skin_tone: z.string().trim().max(80).optional(),
  eye_color: z.string().trim().max(60).optional(),
  distinctive_traits: z.string().trim().max(160).optional(),
  custom_costume_note: z.string().trim().max(160).optional(),
  output_format: aspectRatioSchema.optional(),
  output_language: outputLanguageSchema,
  existing_anchor_id: z.string().trim().max(80).optional(),
};





