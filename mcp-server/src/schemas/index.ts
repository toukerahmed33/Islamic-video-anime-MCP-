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
  query: z.string().trim().max(120).optional().describe('Optional keyword search'),
};

export const selectSkillsForScriptInput = {
  script_or_prompt: z.string().trim().min(5).max(20_000).describe('User script, premise, or prompt in English or Bengali'),
  target_format: z
    .enum(['auto', 'vertical-9x16', 'documentary', 'city-reconstruction', 'character-design', 'verification-only'])
    .default('auto'),
  target_duration_sec: z.number().int().min(10).max(7_200).optional().describe('Target video duration in seconds'),
  max_skills: z.number().int().min(1).max(8).default(6),
};

export const buildVideoProductionPackInput = {
  script_or_prompt: z.string().trim().min(5).max(20_000).describe('User script, premise, or prompt in English or Bengali'),
  title: z.string().trim().max(160).optional(),
  period: z.string().trim().max(140).optional(),
  style_mode: z.enum(['Stylized Folklore', 'Strict Period-Locked']).default('Stylized Folklore'),
  target_format: z
    .enum(['auto', 'vertical-9x16', 'documentary', 'city-reconstruction', 'character-design', 'verification-only'])
    .default('auto'),
  target_duration_sec: z.number().int().min(10).max(7_200).default(120),
  skill_ids: z.array(z.string().trim().min(2).max(100)).max(8).optional().describe('Optional explicit skill IDs; omit for automatic selection'),
};
