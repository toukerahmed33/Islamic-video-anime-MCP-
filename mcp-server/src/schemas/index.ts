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
  scope: z.enum(['all', 'core', 'documentary', 'movielook']).default('all').describe('Filter between 10 core, 19 documentary, 21 MovieLook, or all 50 skills'),
  query: z.string().trim().max(120).optional().describe('Optional keyword search'),
};

export const getSkillInput = {
  skill_ids: z
    .array(z.string().trim().min(2).max(100))
    .min(1)
    .max(8)
    .describe('One or more skill IDs from any scope (10 core, 19 documentary, or 21 MovieLook) to fetch FULL instructions'),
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
  skill_ids: z.array(z.string().trim().min(2).max(100)).max(12).optional().describe('Optional explicit skill IDs from ANY of the 50 skills; omit for automatic selection'),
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
