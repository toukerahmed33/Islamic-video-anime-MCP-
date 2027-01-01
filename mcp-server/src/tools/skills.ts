/**
 * Auto Skill Router & Full-Instruction Delivery MCP Tools (5 planning tools).
 *
 * - list_skills: Lightweight 50-skill index with fetchInstructionsHint
 * - get_skill: Fetch FULL executable instructions (SKILL.md or structured JSON)
 *              for 1..8 skills across ALL 50 skills (core, documentary, MovieLook)
 * - build_movielook_pack: Compose 1 scene skill + camera + smooth-motion +
 *              color-post (+ sound) into 10 executable Three.js terms + Bangla reel script
 * - select_skills_for_script: Auto-route across ALL 50 skills in DAG order
 * - build_video_production_pack: Assemble full instruction pack across ALL 50 skills
 *
 * Zero MP4 rendering claims; pure stateless Cloudflare Workers compatible.
 */
import type { McpServer } from '@modelcontextprotocol/server';
import {
  buildMovielookPackInput,
  buildVideoProductionPackInput,
  getSkillInput,
  listSkillsInput,
  selectSkillsForScriptInput,
} from '../schemas/index';
import { DOCUMENTARY_SKILLS } from '../utils/documentarySkills';
import { MOVIELOOK_SKILLS } from '../utils/movielookSkills';
import { PACKAGED_SKILLS } from '../utils/packagedSkills';
import { PACKAGED_WORKFLOWS } from '../utils/packagedWorkflows';
import {
  SAFEGUARD_RULES,
  STORAGE_BOUNDARY_NOTICE,
  checkIslamicAndHistoricalSafeguards,
  formatToolError,
  formatToolJson,
  sanitizeText,
} from '../utils/safeguards';
import {
  buildMovielookScenePack,
  getAllUnifiedSkills,
  resolveUnifiedSkills,
  selectSkillsAcrossAll50,
} from '../utils/skillRegistry';

export function registerSkillTools(server: McpServer): void {
  // 1. list_skills (lightweight index for all 50 skills + explicit instruction hint)
  server.registerTool(
    'list_skills',
    {
      description:
        'List metadata/descriptions for all 50 built-in packaged HIWS skills (10 core + 19 documentary + 21 MovieLook). IMPORTANT: this tool returns summaries ONLY — always call get_skill, build_movielook_pack, or build_video_production_pack to read FULL executable instructions before generating code or scripts.',
      inputSchema: listSkillsInput,
    },
    async ({ category_id, status, scope, query }) => {
      const cat = (category_id ?? '').trim().toLowerCase();
      const q = (query ?? '').trim().toLowerCase();

      const all = getAllUnifiedSkills().map((s) => ({
        id: s.id,
        name: s.name,
        categoryId: s.categoryId,
        scope: s.scope,
        version: s.version,
        status: s.status,
        tags: s.tags,
        dependencies: s.dependencies,
        description: s.description,
      }));

      const matches = all.filter((s) => {
        if (scope !== 'all' && s.scope !== scope) return false;
        if (status !== 'all' && s.status !== status) return false;
        if (cat && !s.categoryId.toLowerCase().includes(cat)) return false;
        if (
          q &&
          !s.id.toLowerCase().includes(q) &&
          !s.name.toLowerCase().includes(q) &&
          !s.description.toLowerCase().includes(q) &&
          !s.tags.some((t) => t.toLowerCase().includes(q))
        ) {
          return false;
        }
        return true;
      });

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        fetchInstructionsHint:
          'This index contains short descriptions ONLY. Call get_skill(skill_ids: [...], format: "markdown" | "json") to load full step-by-step instructions, code recipes, shader defaults, and Bangla narrations. For Three.js 10-term scenes, call build_movielook_pack.',
        coreCount: PACKAGED_SKILLS.length,
        documentaryCount: DOCUMENTARY_SKILLS.length,
        movielookCount: MOVIELOOK_SKILLS.length,
        count: matches.length,
        skills: matches,
      });
    }
  );

  // 2. get_skill (NEW — fetch FULL instructions across all 50 skills)
  server.registerTool(
    'get_skill',
    {
      description:
        'Retrieve the FULL executable instructions (NOT just descriptions) for 1 to 8 skills across ALL 50 HIWS skills (10 core, 19 documentary, 21 MovieLook). Returns complete SKILL.md markdown or structured JSON with Three.js/GLSL code recipes, defaultParams, toggle checks, playbooks, anti-patterns, Bengali examples, and Islamic safeguards.',
      inputSchema: getSkillInput,
    },
    async ({ skill_ids, format, include_dependencies }) => {
      const resolved = resolveUnifiedSkills(skill_ids, include_dependencies);
      if (resolved.unknown.length > 0 && resolved.ordered.length === 0) {
        const details = resolved.unknown
          .map((u) => `"${sanitizeText(u.id, 60)}" (did you mean: ${u.suggestions.join(', ') || 'call list_skills'}?)`)
          .join('; ');
        return formatToolError(`Unknown skill_ids: ${details}`);
      }

      if (format === 'markdown') {
        return formatToolJson({
          storageBoundary: STORAGE_BOUNDARY_NOTICE,
          format: 'markdown',
          count: resolved.ordered.length,
          dependencyIdsAdded: resolved.dependencyIdsAdded,
          unknownSkillIds: resolved.unknown,
          disabledSkillIds: resolved.disabled,
          skills: resolved.ordered.map((s, idx) => ({
            executionOrder: idx + 1,
            id: s.id,
            name: s.name,
            scope: s.scope,
            version: s.version,
            dependencies: s.dependencies,
            fullInstructionsMarkdown: s.markdown,
          })),
        });
      }

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        format: 'json',
        count: resolved.ordered.length,
        dependencyIdsAdded: resolved.dependencyIdsAdded,
        unknownSkillIds: resolved.unknown,
        disabledSkillIds: resolved.disabled,
        skills: resolved.ordered.map((s, idx) => ({
          executionOrder: idx + 1,
          ...s.structured,
        })),
      });
    }
  );

  // 3. build_movielook_pack (NEW — unified 10-term executable Three.js + Bangla reel pack)
  server.registerTool(
    'build_movielook_pack',
    {
      description:
        'Compose a complete, executable MovieLook 10-term Three.js production pack for any scene: automatically pairs 1 scene skill + movielook-camera + movielook-smooth-motion + movielook-color-post (+ optional movielook-sound). Includes pinned Three.js v0.170.0 single-HTML skeleton, GLSL/code recipes, defaultParams, before/after toggle checks, Islamic oil-lamp safeguard swaps, 4 copy-ready prompts, and automatic language-matched reel script (single language or bilingual/multilingual).',
      inputSchema: buildMovielookPackInput,
    },
    async ({ scene, scene_skill, duration_sec, aspect_ratio, include_sound, historical_islamic, cta_keyword, output_language }) => {
      const pack = buildMovielookScenePack({
        scene: sanitizeText(scene, 4_000),
        sceneSkillId: scene_skill,
        durationSec: duration_sec,
        aspectRatio: aspect_ratio,
        includeSound: include_sound,
        historicalIslamic: historical_islamic,
        ctaKeyword: cta_keyword,
        outputLanguage: output_language,
      });

      if (pack.blocked) {
        return formatToolError(
          `Blocked by Islamic representation safeguards: ${pack.blockReason} Never depict Prophet Muhammad ﷺ visually.`
        );
      }

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...pack,
        assistantOutputInstruction: pack.outputLanguagePolicy.assistantDirective,
      });
    }
  );

  // 4. select_skills_for_script (upgraded across ALL 50 skills)
  server.registerTool(
    'select_skills_for_script',
    {
      description:
        'Analyze a script/prompt in any language (single, bilingual, or multilingual) and automatically select the most effective skills across ALL 50 HIWS skills (10 core + 19 documentary + 21 MovieLook) in topological prerequisite order, with workflow recommendation, outputLanguagePolicy, and Islamic safeguard checks.',
      inputSchema: selectSkillsForScriptInput,
    },
    async ({ script_or_prompt, target_format, target_duration_sec, max_skills, output_language }) => {
      const routing = selectSkillsAcrossAll50({
        scriptOrPrompt: sanitizeText(script_or_prompt, 20_000),
        targetFormat: target_format,
        targetDurationSec: target_duration_sec,
        maxSkills: max_skills,
        outputLanguage: output_language,
      });

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        honestScopeNotice:
          'Auto Skill Router selects HIWS planning instructions only. It does NOT render MP4 video files directly.',
        fetchFullInstructionsHint:
          'Call build_video_production_pack or get_skill with the selected skill IDs to receive FULL executable instructions before coding or writing.',
        ...routing,
        assistantOutputInstruction: routing.outputLanguagePolicy.assistantDirective,
        nextRecommendedTool: routing.detectedFormat === 'movielook-reel' ? 'build_movielook_pack' : 'build_video_production_pack',
      });
    }
  );

  // 5. build_video_production_pack (upgraded to return FULL instructions across ALL 50 skills)
  server.registerTool(
    'build_video_production_pack',
    {
      description:
        'Assemble an ordered FULL-instruction pack from ANY of the 50 HIWS skills (10 core + 19 documentary + 21 MovieLook) — including code recipes, playbooks, anti-patterns, Bengali examples, workflow steps, and Android AI video checklist. Blocks prohibited sacred depictions.',
      inputSchema: buildVideoProductionPackInput,
    },
    async ({ script_or_prompt, title, period, style_mode, target_format, target_duration_sec, skill_ids, output_language }) => {
      const cleanScript = sanitizeText(script_or_prompt, 20_000);
      const safeguardCheck = checkIslamicAndHistoricalSafeguards(cleanScript);

      if (safeguardCheck.blocked) {
        return formatToolError(
          `Blocked by Islamic representation safeguards: ${safeguardCheck.blockReason ?? 'Prohibited depiction or fabricated quotation detected.'} Never depict Prophet Muhammad ﷺ or compose invented quotes attributed to him.`
        );
      }

      const routing = selectSkillsAcrossAll50({
        scriptOrPrompt: cleanScript,
        targetFormat: target_format,
        targetDurationSec: target_duration_sec,
        outputLanguage: output_language,
      });

      const requestedIds = skill_ids && skill_ids.length > 0 ? skill_ids : routing.selectedSkills.map((s) => s.id);
      const resolved = resolveUnifiedSkills(requestedIds, true);

      if (resolved.unknown.length > 0) {
        return formatToolError(
          `Unknown skill_ids: ${resolved.unknown
            .map((u) => `${sanitizeText(u.id, 60)} (suggestions: ${u.suggestions.join(', ') || 'call list_skills'})`)
            .join('; ')}`
        );
      }
      if (resolved.disabled.length > 0) {
        return formatToolError(
          `Disabled skill_ids cannot be executed: ${resolved.disabled.join(', ')}. Use active skills only.`
        );
      }

      const workflow =
        PACKAGED_WORKFLOWS.find((w) => w.id === routing.recommendedWorkflowId) ?? PACKAGED_WORKFLOWS[0];

      const skillInstructions = resolved.ordered.map((skill, index) => ({
        executionOrder: index + 1,
        id: skill.id,
        name: skill.name,
        scope: skill.scope,
        categoryId: skill.categoryId,
        version: skill.version,
        dependencies: skill.dependencies,
        fullInstructionsMarkdown: skill.markdown,
        ...(skill.scope === 'core' ? { sections: (skill.structured as { sections?: unknown }).sections } : {}),
      }));

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        honestScopeNotice:
          'Pre-production instruction package only. HIWS and Cloudflare Workers MCP do NOT render MP4 videos directly. Follow the Android I2V + CapCut checklist (or Claude Three.js preview + screen record for MovieLook) to produce the final video.',
        projectBrief: {
          title: title ? sanitizeText(title, 160) : 'Untitled HIWS Production',
          period: period ? sanitizeText(period, 140) : 'Confirm single historical period before locking visuals',
          styleMode: style_mode,
          detectedFormat: routing.detectedFormat,
          targetDurationSec: target_duration_sec,
          signalsDetected: routing.signalsDetected,
          scriptExcerpt: cleanScript.slice(0, 1200),
        },
        safeguardCheck,
        mandatoryRules: SAFEGUARD_RULES,
        recommendedWorkflow: {
          id: workflow.id,
          name: workflow.name,
          steps: workflow.steps,
        },
        outputLanguagePolicy: routing.outputLanguagePolicy,
        orderedSkillPack: skillInstructions,
        androidExecutionChecklist: [
          '1. Complete Step 1 Verification Gate first — never fabricate hadith gradings, Qur\'an citations, or ijma.',
          '2. Generate 1 Master Anchor reference image per character/set (front view, solid neutral backdrop, 9:16).',
          '3. Animate 3–5s clips using Image-to-Video (Kling AI / Dreamina / Vidu / PixVerse) using the Wardrobe Rule: describe action & camera ONLY.',
          '4. Generate separated narrator & character voice tracks (ElevenLabs / Gemini TTS / CapCut TTS) and collect SFX cues.',
          '5. Assemble in CapCut Android: trim AI drift frames, add 0.3–0.5s silence before punchlines, apply unified color grade, add bold word-by-word captions, and export 1080x1920 at 30fps.',
        ],
        assistantOutputInstruction:
          `Follow orderedSkillPack.fullInstructionsMarkdown strictly in executionOrder. Do NOT improvise past the recipes, parameters, Wardrobe Rule, or safeguards provided above. ${routing.outputLanguagePolicy.assistantDirective}`,
      });
    }
  );
}
