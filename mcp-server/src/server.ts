/**
 * HIWS MCP Server v2.0.0 — Unified factory & capability catalogs.
 *
 * Uses official @modelcontextprotocol/server v2.6.0 (runtime-agnostic for
 * Node.js Express, stdio, and Cloudflare Workers).
 */
import { McpServer } from '@modelcontextprotocol/server';
import { registerAllHiwsPrompts } from './prompts/index';
import { registerAllHiwsResources } from './resources/index';
import { registerDocumentaryTools } from './tools/documentary';
import { registerHistoricalTools } from './tools/historical';
import { registerProductionTools } from './tools/production';
import { registerSkillTools } from './tools/skills';
import { registerVisualTools } from './tools/visual';
import { registerWorkflowTools } from './tools/workflows';
import { STORAGE_BOUNDARY_NOTICE } from './utils/safeguards';

export const HIWS_MCP_SERVER_INFO = {
  name: 'historical-islamic-world-studio',
  version: '2.0.0',
} as const;

export const HIWS_MCP_SDK_LABEL = '@modelcontextprotocol/server v2.6.0';
export const HIWS_AUTH_MODE_LABEL = 'Static Bearer Token (MCP_AUTH_TOKEN) — NOT full OAuth 2.1';

export interface McpToolCatalogEntry {
  name: string;
  category:
    | 'Historical Knowledge'
    | 'Visual Planning'
    | 'Production & QA'
    | 'Workflow Orchestration'
    | 'Auto Skill Router'
    | 'Documentary Animation Engine'
    | 'Legacy Compatibility';
  description: string;
  classification: 'Built-in reference' | 'Rule-based planner' | 'Safeguard validator' | 'Legacy alias';
}

export interface McpResourceCatalogEntry {
  uri: string;
  name: string;
  category: 'System' | 'Historical Knowledge' | 'Production Templates' | 'Quality & Safeguards' | 'Legacy Compatibility' | 'Template';
  description: string;
  classification: 'Built-in reference' | 'Example template' | 'Policy charter' | 'Legacy alias' | 'Dynamic template';
}

export interface McpPromptCatalogEntry {
  name: string;
  category: 'Research' | 'Visual Design' | 'Production & Audio' | 'Quality Control';
  description: string;
}

export const PHASE8_TOOL_CATALOG: McpToolCatalogEntry[] = [
  {
    name: 'get_period_profile',
    category: 'Historical Knowledge',
    description: 'Retrieve a packaged period summary, date range, region, context, references, and uncertainty notes.',
    classification: 'Built-in reference',
  },
  {
    name: 'get_city_profile',
    category: 'Historical Knowledge',
    description: 'Retrieve a period-separated city profile (geography, architecture, culture, evidence). Supports legacy identifier alias.',
    classification: 'Built-in reference',
  },
  {
    name: 'verify_historical_claim',
    category: 'Historical Knowledge',
    description: 'Evaluate a historical claim strictly against supplied sources; never fabricates citations or live research.',
    classification: 'Safeguard validator',
  },
  {
    name: 'search_knowledge_library',
    category: 'Historical Knowledge',
    description: 'Search built-in packaged server knowledge and optional supplied user context (never accesses browser IndexedDB).',
    classification: 'Built-in reference',
  },
  {
    name: 'get_historical_timeline',
    category: 'Historical Knowledge',
    description: 'Return chronological packaged events with region/year filters while preserving approximate dates.',
    classification: 'Built-in reference',
  },
  {
    name: 'create_character_profile',
    category: 'Visual Planning',
    description: 'Generate a historical character design specification, consistency rules, and visual prompt with Islamic safeguards.',
    classification: 'Rule-based planner',
  },
  {
    name: 'create_environment_profile',
    category: 'Visual Planning',
    description: 'Generate a period-locked environment profile, accuracy notes, and visual prompt specification.',
    classification: 'Rule-based planner',
  },
  {
    name: 'generate_scene_breakdown',
    category: 'Production & QA',
    description: 'Transform a script or narrative into a rule-based planning scene list with durations and safeguard checks.',
    classification: 'Rule-based planner',
  },
  {
    name: 'generate_3d_scene_prompt',
    category: 'Production & QA',
    description: 'Produce a structured 3D/2.5D scene planning prompt (lighting, composition, movement, negatives).',
    classification: 'Rule-based planner',
  },
  {
    name: 'generate_camera_plan',
    category: 'Production & QA',
    description: 'Suggest camera angle, shot size, movement, lens focal length, composition, and lighting notes.',
    classification: 'Rule-based planner',
  },
  {
    name: 'generate_audio_plan',
    category: 'Production & QA',
    description: 'Create a voice-first audio production plan (dialogue, narration, ambient bed, foley, music direction).',
    classification: 'Rule-based planner',
  },
  {
    name: 'run_historical_qa',
    category: 'Production & QA',
    description: 'Audit scenes, claims, and profiles for anachronisms, mixed centuries, unsupported claims, and sensitivity risks.',
    classification: 'Safeguard validator',
  },
];

export const PHASE10_WORKFLOW_TOOL_CATALOG: McpToolCatalogEntry[] = [
  {
    name: 'list_workflows',
    category: 'Workflow Orchestration',
    description: 'List the 7 packaged HIWS orchestration workflows with step counts and approval gate summaries.',
    classification: 'Built-in reference',
  },
  {
    name: 'get_workflow_details',
    category: 'Workflow Orchestration',
    description: 'Retrieve the full ordered step graph, dependencies, and approval gates of a packaged workflow.',
    classification: 'Built-in reference',
  },
  {
    name: 'validate_workflow',
    category: 'Workflow Orchestration',
    description: 'Validate step keys, missing/self dependencies, and circular dependency cycles deterministically.',
    classification: 'Safeguard validator',
  },
  {
    name: 'prepare_workflow_execution',
    category: 'Workflow Orchestration',
    description: 'Validate required inputs, compute topological order, and list approval gates prior to running.',
    classification: 'Rule-based planner',
  },
  {
    name: 'execute_local_workflow',
    category: 'Workflow Orchestration',
    description: 'Execute a packaged workflow deterministically in local rule-based mode (no external LLM calls).',
    classification: 'Rule-based planner',
  },
  {
    name: 'get_workflow_run_status',
    category: 'Workflow Orchestration',
    description: 'Inspect a supplied workflow run snapshot (reminds callers IndexedDB runs remain local).',
    classification: 'Built-in reference',
  },
  {
    name: 'export_workflow_result',
    category: 'Workflow Orchestration',
    description: 'Export a deterministic local workflow run result as Markdown, JSON, or CSV.',
    classification: 'Rule-based planner',
  },
];

export const AUTO_SKILL_ROUTER_TOOL_CATALOG: McpToolCatalogEntry[] = [
  {
    name: 'list_skills',
    category: 'Auto Skill Router',
    description: 'Lightweight metadata index for all 50 HIWS skills (10 core + 19 documentary + 21 MovieLook). Always follow with get_skill, build_movielook_pack, or build_video_production_pack to read FULL instructions.',
    classification: 'Built-in reference',
  },
  {
    name: 'get_skill',
    category: 'Auto Skill Router',
    description: 'Fetch FULL executable instructions (SKILL.md or structured JSON) for 1–8 skills across all 50 skills, including Three.js/GLSL code recipes, defaultParams, playbooks, anti-patterns, and Bengali examples.',
    classification: 'Built-in reference',
  },
  {
    name: 'build_movielook_pack',
    category: 'Auto Skill Router',
    description: 'Build a unified 10-term MovieLook Three.js production pack (scene + camera + smooth-motion + color-post + optional sound) with HTML starter skeleton, shader recipes, oil-lamp safeguard swap, and automatic language-matched reel script.',
    classification: 'Rule-based planner',
  },
  {
    name: 'select_skills_for_script',
    category: 'Auto Skill Router',
    description: 'Automatically choose the best skills across ALL 50 HIWS skills in prerequisite DAG order for an English or Bengali script, prompt, or MovieLook build.',
    classification: 'Rule-based planner',
  },
  {
    name: 'build_video_production_pack',
    category: 'Auto Skill Router',
    description: 'Assemble an ordered FULL-instruction pack from ANY of the 50 HIWS skills with workflow steps, code recipes/playbooks, and Android AI video checklist.',
    classification: 'Rule-based planner',
  },
];

export const DOCUMENTARY_ENGINE_TOOL_CATALOG: McpToolCatalogEntry[] = [
  { name: 'analyze_documentary_script', category: 'Documentary Animation Engine', description: 'Stage 1: Parse script for subject, period, region, emotions, audience, 2.5D vs 3D mode, and safeguards.', classification: 'Rule-based planner' },
  { name: 'build_story_structure', category: 'Documentary Animation Engine', description: 'Stage 2: Build organic multi-act documentary arc, turning points, pacing curve, and silence intervals.', classification: 'Rule-based planner' },
  { name: 'extract_historical_claims', category: 'Documentary Animation Engine', description: 'Stage 3: Extract claims, classify evidence tiers, and flag disputed/unverified sources.', classification: 'Safeguard validator' },
  { name: 'create_character_bible', category: 'Documentary Animation Engine', description: 'Stage 4: Build Character Bible with locked palette, props, reference sheet specs, and sacred depiction blocks.', classification: 'Rule-based planner' },
  { name: 'create_environment_bible', category: 'Documentary Animation Engine', description: 'Stage 4: Build period-locked Environment Bible with lighting states, weather rules, and symbolic alternatives.', classification: 'Rule-based planner' },
  { name: 'generate_shot_list', category: 'Documentary Animation Engine', description: 'Stage 6: Generate variable shot sequences per scene with lenses, angles, DOF, and motivated transitions.', classification: 'Rule-based planner' },
  { name: 'generate_storyboard_prompts', category: 'Documentary Animation Engine', description: 'Stage 9: Generate image prompts, Wardrobe-Rule I2V video prompts, and negative prompts across 16:9/9:16/1:1.', classification: 'Rule-based planner' },
  { name: 'generate_cinematic_camera_plan', category: 'Documentary Animation Engine', description: 'Stage 7: Plan camera angle, focal length, DOF, movement, continuity axis, and explicit 2.5D vs true 3D notes.', classification: 'Rule-based planner' },
  { name: 'generate_animation_instructions', category: 'Documentary Animation Engine', description: 'Stage 7: Plan character acting, micro-expressions, crowd simulation, natural motion, and I2V motion rules.', classification: 'Rule-based planner' },
  { name: 'generate_lighting_plan', category: 'Documentary Animation Engine', description: 'Stage 7: Plan motivated lighting, Kelvin temperatures, volumetric shafts, atmosphere, and continuity locks.', classification: 'Rule-based planner' },
  { name: 'generate_soundscape_plan', category: 'Documentary Animation Engine', description: 'Stage 8: Plan period-plausible ambience, foley cues, J/L transitions, silence beats, and loudness headroom.', classification: 'Rule-based planner' },
  { name: 'generate_music_direction', category: 'Documentary Animation Engine', description: 'Stage 8: Plan scene-based music cues honoring minimal-acoustic, vocal-only, ambient-drone, or no-music policy.', classification: 'Rule-based planner' },
  { name: 'generate_narration_and_dialogue', category: 'Documentary Animation Engine', description: 'Stage 8: Direct narration cadence, dramatized dialogue labeling, pronunciation, and multilingual subtitles.', classification: 'Rule-based planner' },
  { name: 'generate_editing_timeline', category: 'Documentary Animation Engine', description: 'Stage 11: Generate contiguous timecoded EDL timeline, 4-track audio layout, LUT notes, and export specs.', classification: 'Rule-based planner' },
  { name: 'run_documentary_quality_check', category: 'Documentary Animation Engine', description: 'Stage 10: Score readiness and audit Islamic safeguards, anachronisms, mixed eras, and continuity.', classification: 'Safeguard validator' },
  { name: 'export_production_package', category: 'Documentary Animation Engine', description: 'Stage 11: Zod-validated export in 10 formats including JSON, Storyboard MD, Bibles, Reports, and SKILL.md.', classification: 'Rule-based planner' },
];

export const ALL_STANDALONE_TOOL_CATALOG: McpToolCatalogEntry[] = [
  ...PHASE8_TOOL_CATALOG,
  ...PHASE10_WORKFLOW_TOOL_CATALOG,
  ...AUTO_SKILL_ROUTER_TOOL_CATALOG,
  ...DOCUMENTARY_ENGINE_TOOL_CATALOG,
];

export const LEGACY_TOOL_CATALOG: McpToolCatalogEntry[] = [
  {
    name: 'list_historical_periods',
    category: 'Legacy Compatibility',
    description: 'Legacy v1 tool listing packaged historical periods with optional keyword filter.',
    classification: 'Legacy alias',
  },
  {
    name: 'validate_skill_frontmatter',
    category: 'Legacy Compatibility',
    description: 'Legacy v1 tool validating Agent Skills SKILL.md YAML frontmatter using Zod 4.',
    classification: 'Legacy alias',
  },
  {
    name: 'build_scene_spec_outline',
    category: 'Legacy Compatibility',
    description: 'Legacy v1 tool generating a structured documentary/2.5D scene specification outline.',
    classification: 'Legacy alias',
  },
];

export const MCP_RESOURCE_CATALOG: McpResourceCatalogEntry[] = [
  { uri: 'hiws://about', name: 'About HIWS MCP Server', category: 'System', description: 'Purpose, version, and local-storage boundary notice.', classification: 'Built-in reference' },
  { uri: 'hiws://skills/catalog', name: 'Skills Catalog', category: 'System', description: 'Built-in skill domains summary (custom skills stay in IndexedDB).', classification: 'Built-in reference' },
  { uri: 'hiws://history/periods', name: 'Historical Periods', category: 'Historical Knowledge', description: '8 core Islamic historical periods with separation guardrails.', classification: 'Built-in reference' },
  { uri: 'hiws://history/timelines', name: 'Historical Timelines', category: 'Historical Knowledge', description: 'Chronological milestones preserving approximate/uncertain dates.', classification: 'Built-in reference' },
  { uri: 'hiws://history/cities', name: 'Historical Cities', category: 'Historical Knowledge', description: '7 period-separated historical city reference profiles.', classification: 'Built-in reference' },
  { uri: 'hiws://history/architecture', name: 'Historical Architecture', category: 'Historical Knowledge', description: 'Century-locked materials, structural features, and guardrails.', classification: 'Built-in reference' },
  { uri: 'hiws://history/culture', name: 'Historical Culture', category: 'Historical Knowledge', description: 'Bookmen quarters, caravan trade, and waqf civic context.', classification: 'Built-in reference' },
  { uri: 'hiws://production/scene-templates', name: 'Scene Templates', category: 'Production Templates', description: 'Example 2.5D and documentary scene planning templates.', classification: 'Example template' },
  { uri: 'hiws://production/camera-templates', name: 'Camera & Lens Templates', category: 'Production Templates', description: 'Optical focal length planning presets (14mm–135mm).', classification: 'Example template' },
  { uri: 'hiws://production/audio-templates', name: 'Audio Planning Templates', category: 'Production Templates', description: 'Voice-first mixing priority and period foley guidance.', classification: 'Example template' },
  { uri: 'hiws://quality/historical-rules', name: 'Historical Integrity Rules', category: 'Quality & Safeguards', description: 'Source honesty, period separation, and uncertainty charter.', classification: 'Policy charter' },
  { uri: 'hiws://quality/islamic-visual-safeguards', name: 'Islamic Visual Safeguards', category: 'Quality & Safeguards', description: 'Strict safeguards including Prophet Muhammad ﷺ protections.', classification: 'Policy charter' },
  { uri: 'hiws://periods', name: 'Packaged Periods (Legacy)', category: 'Legacy Compatibility', description: 'Legacy alias for hiws://history/periods.', classification: 'Legacy alias' },
  { uri: 'hiws://guidelines/historical-integrity', name: 'Integrity Guidelines (Legacy)', category: 'Legacy Compatibility', description: 'Legacy alias for hiws://quality/historical-rules.', classification: 'Legacy alias' },
  { uri: 'hiws://movielook/plan', name: 'MovieLook Plan & 4 Prompts', category: 'Production Templates', description: 'Workflow plan, 20-skill overview, and 4 copy-ready prompts (Build, Smooth, Look, Bangla Reel Script).', classification: 'Example template' },
  { uri: 'hiws://cities/{slug}', name: 'City Profile Template', category: 'Template', description: 'Dynamic template resource returning a period city profile by slug.', classification: 'Dynamic template' },
  { uri: 'hiws://skills/{id}', name: 'Exportable SKILL.md Template', category: 'Template', description: 'Dynamic template resource returning any of the 50 packaged skills (10 core + 19 documentary + 21 MovieLook) as SKILL.md.', classification: 'Dynamic template' },
];

export const MCP_PROMPT_CATALOG: McpPromptCatalogEntry[] = [
  { name: 'historical-documentary', category: 'Research', description: 'Structure a disciplined historical documentary treatment locked to one period.' },
  { name: 'islamic-history-research', category: 'Research', description: 'Separate Quran, hadith, tafsir, sirah, chronicles, and academic interpretations.' },
  { name: 'historical-city-reconstruction', category: 'Research', description: 'Plan a period-accurate urban reconstruction with geography and evidence confidence.' },
  { name: 'historical-character-design', category: 'Visual Design', description: 'Create an anonymous historical archetype profile and consistency sheet.' },
  { name: 'historical-costume-design', category: 'Visual Design', description: 'Specify historically attested garments, fibers, dyes, and social variations.' },
  { name: 'architecture-reconstruction', category: 'Visual Design', description: 'Detail building typology, masonry, roofs, doors, lighting, and evidence status.' },
  { name: 'cinematic-3d-scene', category: 'Production & Audio', description: 'Draft a structured 3D scene planning prompt with lighting, camera, and negatives.' },
  { name: '2.5d-storyboard', category: 'Production & Audio', description: 'Organize foreground/midground/background parallax layers and shot progression.' },
  { name: 'documentary-narration', category: 'Production & Audio', description: 'Draft calm, source-honest voiceover narration with uncertainty signposting.' },
  { name: 'historical-soundscape', category: 'Production & Audio', description: 'Plan period-plausible ambience, foley, voice priority, and silence intervals.' },
  { name: 'historical-quality-check', category: 'Quality Control', description: 'Audit a draft script or scene list for anachronisms, unsupported claims, and sensitivity.' },
];

export interface CreateHiwsMcpServerOptions {
  /** Optional callback to attach runtime-specific legacy compatibility tools (e.g. Node Express). */
  registerExtraTools?: (server: McpServer) => void;
}

/**
 * Creates a fresh stateless McpServer instance per request (Streamable HTTP) or session (stdio).
 */
export function createHiwsMcpServer(options?: CreateHiwsMcpServerOptions): McpServer {
  const server = new McpServer(HIWS_MCP_SERVER_INFO, {
    capabilities: {
      tools: {},
      resources: {},
      prompts: {},
    },
    instructions: `${STORAGE_BOUNDARY_NOTICE} IMPORTANT: list_skills returns short descriptions ONLY. Before writing code, prompts, or scripts using any HIWS skill, ALWAYS call get_skill (for 1–8 specific skills), build_movielook_pack (for MovieLook Three.js 10-term scenes), or build_video_production_pack (for full multi-skill packs) to load FULL executable instructions. AUTOMATIC LANGUAGE POLICY (universal across ALL languages): If the user's script/prompt is in a single language (English, Bengali, Arabic, Hindi, Urdu, Persian, Spanish, French, etc.), respond, narrate, and write reel scripts strictly in THAT language ONLY — never add unrequested translations. If the user provides or explicitly requests two or more languages together (e.g. Bengali and English, Arabic and English), output ALL requested languages together cleanly separated under clear labels. Keep programming code, JSON keys, skill IDs, and Three.js/GLSL syntax in valid English. Always obey outputLanguagePolicy.assistantDirective when returned by a tool. Never depict Prophet Muhammad ﷺ, never fabricate citations/hadith gradings/ijma, and explicitly mark artistic reconstructions.`,
  });

  registerHistoricalTools(server);
  registerVisualTools(server);
  registerProductionTools(server);
  registerWorkflowTools(server);
  registerSkillTools(server);
  registerDocumentaryTools(server);
  registerAllHiwsResources(server);
  registerAllHiwsPrompts(server);

  if (options?.registerExtraTools) {
    options.registerExtraTools(server);
  }

  return server;
}
