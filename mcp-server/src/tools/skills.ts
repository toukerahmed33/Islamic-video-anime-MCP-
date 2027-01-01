/**
 * Auto Skill Router MCP Tools (3 non-destructive planning tools).
 *
 * Allows Claude (or any MCP client) to take a user prompt/script in English
 * or Bengali, automatically select the most effective packaged HIWS skills
 * in prerequisite DAG order, and assemble a complete production-planning pack
 * ready for Android AI video tools (Image Gen -> I2V -> ElevenLabs -> CapCut)
 * or Blender 3D — WITHOUT falsely claiming MP4 rendering occurred.
 */
import type { McpServer } from '@modelcontextprotocol/server';
import {
  buildVideoProductionPackInput,
  listSkillsInput,
  selectSkillsForScriptInput,
} from '../schemas/index';
import { DOCUMENTARY_SKILLS } from '../utils/documentarySkills';
import { MOVIELOOK_SKILLS } from '../utils/movielookSkills';
import { PACKAGED_SKILLS, selectSkillsForScript } from '../utils/packagedSkills';
import { PACKAGED_WORKFLOWS } from '../utils/packagedWorkflows';
import {
  SAFEGUARD_RULES,
  STORAGE_BOUNDARY_NOTICE,
  checkIslamicAndHistoricalSafeguards,
  formatToolError,
  formatToolJson,
  sanitizeText,
} from '../utils/safeguards';

export function registerSkillTools(server: McpServer): void {
  // 1. list_skills (unified 50 skills: 10 core + 19 documentary + 21 MovieLook)
  server.registerTool(
    'list_skills',
    {
      description:
        'List all 50 built-in packaged HIWS skills (10 core studio skills + 19 Advanced Documentary Animation skills + 21 MovieLook Vocabulary skills) with categories, tags, status, scope, and prerequisite dependencies.',
      inputSchema: listSkillsInput,
    },
    async ({ category_id, status, scope, query }) => {
      const cat = (category_id ?? '').trim().toLowerCase();
      const q = (query ?? '').trim().toLowerCase();

      const coreList = PACKAGED_SKILLS.map((s) => ({
        id: s.id,
        name: s.name,
        categoryId: s.categoryId,
        scope: 'core' as const,
        version: s.version,
        status: s.status,
        tags: s.tags,
        dependencies: s.dependencies,
        description: s.description,
      }));

      const docList = DOCUMENTARY_SKILLS.map((s) => ({
        id: s.id,
        name: s.name,
        categoryId: s.group,
        scope: 'documentary' as const,
        version: s.version,
        status: 'active' as const,
        tags: s.tags,
        dependencies: s.dependencies,
        description: s.description,
      }));

      const movielookList = MOVIELOOK_SKILLS.map((s) => ({
        id: s.id,
        name: s.name,
        categoryId: s.group,
        scope: 'movielook' as const,
        version: s.version,
        status: 'active' as const,
        tags: s.tags,
        dependencies: s.dependencies,
        description: s.description,
      }));

      const combined =
        scope === 'core'
          ? coreList
          : scope === 'documentary'
            ? docList
            : scope === 'movielook'
              ? movielookList
              : [...coreList, ...docList, ...movielookList];

      const matches = combined.filter((s) => {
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
        coreCount: coreList.length,
        documentaryCount: docList.length,
        movielookCount: movielookList.length,
        count: matches.length,
        skills: matches,
      });
    }
  );

  // 2. select_skills_for_script (Auto Skill Router)
  server.registerTool(
    'select_skills_for_script',
    {
      description:
        'Analyze an English or Bengali video prompt/script and automatically select the most effective packaged HIWS skills in topological prerequisite order, along with the recommended workflow and Islamic/historical safeguard check.',
      inputSchema: selectSkillsForScriptInput,
    },
    async ({ script_or_prompt, target_format, target_duration_sec, max_skills }) => {
      const routing = selectSkillsForScript({
        scriptOrPrompt: sanitizeText(script_or_prompt, 20_000),
        targetFormat: target_format,
        targetDurationSec: target_duration_sec,
        maxSkills: max_skills,
      });

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        honestScopeNotice:
          'Auto Skill Router selects HIWS planning instructions only. It does NOT render MP4 video files directly.',
        ...routing,
        nextRecommendedTool: 'build_video_production_pack',
      });
    }
  );

  // 3. build_video_production_pack
  server.registerTool(
    'build_video_production_pack',
    {
      description:
        'Assemble an ordered full 9-section SKILL.md instruction pack + matching workflow steps + Android AI video execution guide for a user script or prompt. Automatically runs select_skills_for_script when skill_ids is omitted. Blocks prohibited sacred depictions.',
      inputSchema: buildVideoProductionPackInput,
    },
    async ({ script_or_prompt, title, period, style_mode, target_format, target_duration_sec, skill_ids }) => {
      const cleanScript = sanitizeText(script_or_prompt, 20_000);
      const safeguardCheck = checkIslamicAndHistoricalSafeguards(cleanScript);

      if (safeguardCheck.blocked) {
        return formatToolError(
          `Blocked by Islamic representation safeguards: ${safeguardCheck.blockReason ?? 'Prohibited depiction or fabricated quotation detected.'} Never depict Prophet Muhammad ﷺ or compose invented quotes attributed to him.`
        );
      }

      const routing = selectSkillsForScript({
        scriptOrPrompt: cleanScript,
        targetFormat: target_format,
        targetDurationSec: target_duration_sec,
      });

      const byId = new Map(PACKAGED_SKILLS.map((s) => [s.id, s]));
      let orderedIds: string[];

      if (skill_ids && skill_ids.length > 0) {
        const invalidIds = skill_ids.filter((id) => !byId.has(id));
        if (invalidIds.length > 0) {
          return formatToolError(
            `Unknown skill_ids: ${invalidIds.map((id) => sanitizeText(id, 60)).join(', ')}. Call list_skills to inspect valid IDs.`
          );
        }
        const disabledIds = skill_ids.filter((id) => byId.get(id)?.status !== 'active');
        if (disabledIds.length > 0) {
          return formatToolError(
            `Disabled skill_ids cannot be executed: ${disabledIds.join(', ')}. Use active skills only.`
          );
        }
        // Keep topological prerequisite order
        const rerouted = selectSkillsForScript({
          scriptOrPrompt: cleanScript,
          targetFormat: target_format,
          targetDurationSec: target_duration_sec,
          maxSkills: 8,
        });
        const requested = new Set(skill_ids);
        const includedPrereqs = rerouted.selectedSkills
          .map((e) => e.id)
          .filter((id) => requested.has(id) || byId.get(id)!.dependencies.length === 0);
        // Deterministic prerequisite closure for explicitly requested IDs
        const closed = new Set<string>(skill_ids);
        for (const id of Array.from(closed)) {
          for (const dep of byId.get(id)?.dependencies ?? []) {
            if (byId.get(dep)?.status === 'active') closed.add(dep);
          }
        }
        orderedIds = [
          ...includedPrereqs.filter((id) => closed.has(id)),
          ...Array.from(closed).filter((id) => !includedPrereqs.includes(id)),
        ];
      } else {
        orderedIds = routing.selectedSkills.map((s) => s.id);
      }

      const workflow =
        PACKAGED_WORKFLOWS.find((w) => w.id === routing.recommendedWorkflowId) ?? PACKAGED_WORKFLOWS[0];

      const skillInstructions = orderedIds.map((id, index) => {
        const skill = byId.get(id)!;
        return {
          executionOrder: index + 1,
          id: skill.id,
          name: skill.name,
          categoryId: skill.categoryId,
          dependencies: skill.dependencies,
          sections: skill.sections,
        };
      });

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        honestScopeNotice:
          'Pre-production instruction package only. HIWS and Cloudflare Workers MCP do NOT render MP4 videos directly. Follow the Android I2V + CapCut checklist (or external Render Worker) to produce the final video.',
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
        orderedSkillPack: skillInstructions,
        androidExecutionChecklist: [
          '1. Complete Step 1 Verification Gate first — never fabricate hadith gradings, Qur\'an citations, or ijma.',
          '2. Generate 1 Master Anchor reference image per character/set (front view, solid neutral backdrop, 9:16).',
          '3. Animate 3–5s clips using Image-to-Video (Kling AI / Dreamina / Vidu / PixVerse) using the Wardrobe Rule: describe action & camera ONLY.',
          '4. Generate separated narrator & character voice tracks (ElevenLabs / CapCut TTS) and collect SFX cues.',
          '5. Assemble in CapCut Android: trim AI drift frames, add 0.3–0.5s silence before punchlines, apply unified color grade, add bold word-by-word captions, and export 1080x1920 at 30fps.',
        ],
        assistantOutputInstruction:
          'Using orderedSkillPack in executionOrder, generate the complete deliverable for the user in their preferred language: (1) Verification Gate Table, (2) Timestamped Beat Sheet, (3) Character & Environment Bibles, (4) Shot List + Transitions + Caption Spec, (5) Copy-ready Image & Wardrobe-Rule I2V Motion Prompts, and (6) Audio/SFX + CapCut Android Checklist.',
      });
    }
  );
}
