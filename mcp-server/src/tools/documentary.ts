/**
 * Advanced Documentary Animation Skills Engine — 16 Net-New MCP Tools.
 * (Paired with the backward-compatibly upgraded `generate_scene_breakdown` = 17 tools total.)
 *
 * Pure stateless, deterministic, Zod 4 validated, Cloudflare Workers compatible.
 */
import type { McpServer } from '@modelcontextprotocol/server';
import {
  analyzeDocumentaryScriptInput,
  buildStoryStructureInput,
  createCharacterBibleInput,
  createEnvironmentBibleInput,
  exportProductionPackageInput,
  extractHistoricalClaimsInput,
  generateAnimationInstructionsInput,
  generateCinematicCameraPlanInput,
  generateEditingTimelineInput,
  generateLightingPlanInput,
  generateMusicDirectionInput,
  generateNarrationAndDialogueInput,
  generateShotListInput,
  generateSoundscapePlanInput,
  generateStoryboardPromptsInput,
  runDocumentaryQualityCheckInput,
} from '../schemas/index';
import { exportDocumentaryProductionPackage } from '../utils/documentaryExport';
import {
  buildAdvancedSceneBreakdown,
  buildAnimationInstructions,
  buildCinematicCameraPlan,
  buildEditingTimeline,
  buildLightingPlan,
  buildMusicDirection,
  buildNarrationAndDialogue,
  buildSoundscapePlan,
  createCharacterBible,
  createEnvironmentBible,
  runDocumentaryQualityCheck,
} from '../utils/documentaryProduction';
import {
  ELEVEN_STAGE_PIPELINE,
  analyzeDocumentaryScript,
  buildStoryStructure,
  extractHistoricalClaims,
} from '../utils/scriptIntelligence';
import {
  STORAGE_BOUNDARY_NOTICE,
  formatToolError,
  formatToolJson,
} from '../utils/safeguards';

export function registerDocumentaryTools(server: McpServer): void {
  /* ── Stage 1–3: Script Intelligence & Historical Claims (3 tools) ── */

  server.registerTool(
    'analyze_documentary_script',
    {
      description:
        'Stage 1 Script Intelligence: parse an English or Bengali documentary script before generating scenes. Detects subject, period, region, emotions, audience, narrative purpose, 2.5D vs 3D recommendation, and Islamic safeguard flags.',
      inputSchema: analyzeDocumentaryScriptInput,
    },
    async ({ script, target_audience, preferred_style, aspect_ratio, progression_mode }) => {
      const analysis = analyzeDocumentaryScript({
        script,
        targetAudience: target_audience,
        preferredStyle: preferred_style,
        aspectRatio: aspect_ratio,
      });

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        honestScopeNotice: 'Script analysis planning only — does NOT render video, audio, or images.',
        progressionMode: progression_mode,
        pipelineStages: ELEVEN_STAGE_PIPELINE,
        currentStage: ELEVEN_STAGE_PIPELINE[0],
        nextStage: ELEVEN_STAGE_PIPELINE[1],
        approvalRequiredBeforeNextStage: progression_mode === 'manual-approval',
        ...analysis,
      });
    }
  );

  server.registerTool(
    'build_story_structure',
    {
      description:
        'Stage 2 Documentary Story Architect: build an organic multi-act documentary arc with variable durations, key events, turning points, emotional journey, pacing curve, and silence intervals.',
      inputSchema: buildStoryStructureInput,
    },
    async ({ script, target_duration_sec, narrative_framework, progression_mode }) => {
      const structure = buildStoryStructure({
        script,
        targetDurationSec: target_duration_sec,
        narrativeFramework: narrative_framework,
      });

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        progressionMode: progression_mode,
        currentStage: ELEVEN_STAGE_PIPELINE[1],
        nextStage: ELEVEN_STAGE_PIPELINE[2],
        approvalRequiredBeforeNextStage: progression_mode === 'manual-approval',
        ...structure,
      });
    }
  );

  server.registerTool(
    'extract_historical_claims',
    {
      description:
        'Stage 3 Historical Research Verification: extract historical/religious claims from a script, classify each as Verified Fact / Scholarly Interpretation / Disputed Report / Artistic Reconstruction, and emit source verification warnings.',
      inputSchema: extractHistoricalClaimsInput,
    },
    async ({ script, supplied_sources, progression_mode }) => {
      const result = extractHistoricalClaims({
        script,
        suppliedSources: supplied_sources,
      });

      if (result.safeguardCheck.blocked) {
        return formatToolError(result.safeguardCheck.blockReason ?? 'Blocked by HIWS safeguard.');
      }

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        progressionMode: progression_mode,
        currentStage: ELEVEN_STAGE_PIPELINE[2],
        nextStage: ELEVEN_STAGE_PIPELINE[3],
        approvalRequiredBeforeNextStage: progression_mode === 'manual-approval' || result.scholarlyReviewRequired,
        ...result,
      });
    }
  );

  /* ── Stage 4: Character & Environment Bibles (2 tools) ── */

  server.registerTool(
    'create_character_bible',
    {
      description:
        'Create a reusable Character Bible with locked wardrobe palettes, props, silhouette notes, expression range, reference sheet specs, and continuity rules. Blocks any depiction of Prophet Muhammad ﷺ.',
      inputSchema: createCharacterBibleInput,
    },
    async ({ characters, period, style_mode, aspect_ratio }) => {
      const bible = createCharacterBible({
        characters,
        period,
        styleMode: style_mode,
        aspectRatio: aspect_ratio,
      });
      if (bible.blocked) {
        return formatToolError(bible.blockReason ?? 'Blocked by HIWS Islamic Visual Safeguard.');
      }
      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...bible,
      });
    }
  );

  server.registerTool(
    'create_environment_bible',
    {
      description:
        'Create a period-locked Environment Bible with geography, century-specific masonry/materials, day/night lighting states, weather continuity rules, symbolic alternatives, and anachronism negatives.',
      inputSchema: createEnvironmentBibleInput,
    },
    async ({ locations, period, region }) => {
      const bible = createEnvironmentBible({ locations, period, region });
      if (bible.blocked) {
        return formatToolError(bible.blockReason ?? 'Blocked by HIWS safeguard.');
      }
      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...bible,
      });
    }
  );

  /* ── Stage 5–9: Shot Lists, Storyboard Prompts, Camera, Animation, Lighting (5 tools) ── */

  server.registerTool(
    'generate_shot_list',
    {
      description:
        'Generate variable multi-shot sequences per scene with shot sizes, camera angles, lenses, DOF, transitions, and estimated durations driven by script density (never forced uniform).',
      inputSchema: generateShotListInput,
    },
    async ({ script, target_duration_sec, production_mode, aspect_ratio, period }) => {
      const breakdown = buildAdvancedSceneBreakdown({
        script,
        targetDurationSec: target_duration_sec,
        productionMode: production_mode,
        aspectRatio: aspect_ratio,
        period,
      });
      if (breakdown.blocked) {
        return formatToolError(breakdown.blockReason ?? 'Blocked by HIWS safeguard.');
      }
      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        schema_version: breakdown.schema_version,
        production_mode: breakdown.production_mode,
        production_mode_clarification: breakdown.production_mode_clarification,
        aspect_ratio: breakdown.aspect_ratio,
        scene_count: breakdown.sceneCount,
        total_shot_count: breakdown.totalShotCount,
        estimated_total_sec: breakdown.estimatedTotalSec,
        shots: breakdown.scenes.flatMap((s) => s.shot_sequence),
      });
    }
  );

  server.registerTool(
    'generate_storyboard_prompts',
    {
      description:
        'Generate copy-ready image generation prompts, Wardrobe-Rule video/I2V motion prompts, and strict negative prompts for every shot across 16:9, 9:16, or 1:1.',
      inputSchema: generateStoryboardPromptsInput,
    },
    async ({ script, target_duration_sec, visual_style, production_mode, aspect_ratio, period }) => {
      const breakdown = buildAdvancedSceneBreakdown({
        script,
        targetDurationSec: target_duration_sec,
        visualStyle: visual_style,
        productionMode: production_mode,
        aspectRatio: aspect_ratio,
        period,
      });
      if (breakdown.blocked) {
        return formatToolError(breakdown.blockReason ?? 'Blocked by HIWS Islamic Visual Safeguard.');
      }
      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        honestScopeNotice: 'Prompt specifications only — no images or videos have been rendered.',
        schema_version: breakdown.schema_version,
        production_mode: breakdown.production_mode,
        aspect_ratio: breakdown.aspect_ratio,
        storyboard_panels: breakdown.scenes.flatMap((s) =>
          s.shot_sequence.map((sh) => ({
            shot_id: sh.shot_id,
            scene_id: s.scene_id,
            scene_title: s.scene_title,
            duration_sec: sh.estimated_duration_sec,
            shot_type: sh.shot_type,
            image_generation_prompt: sh.image_generation_prompt,
            video_generation_prompt: sh.video_generation_prompt,
            negative_prompt: sh.negative_prompt,
            continuity_requirements: s.continuity_requirements,
            historical_evidence_refs: s.historical_evidence_refs,
          }))
        ),
      });
    }
  );

  server.registerTool(
    'generate_cinematic_camera_plan',
    {
      description:
        'Create a cinematic camera direction plan with angle, focal length, depth of field, motivated movement, 180° continuity axis, match-cut guidance, and explicit 2.5D vs true 3D distinction.',
      inputSchema: generateCinematicCameraPlanInput,
    },
    async ({ scene_description, shot_type, production_mode, aspect_ratio, emotional_goal }) => {
      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...buildCinematicCameraPlan({
          sceneDescription: scene_description,
          shotType: shot_type,
          productionMode: production_mode,
          aspectRatio: aspect_ratio,
          emotionalGoal: emotional_goal,
        }),
      });
    }
  );

  server.registerTool(
    'generate_animation_instructions',
    {
      description:
        'Generate documentary character acting beats, micro-expressions, body language, secondary cloth motion, crowd simulation specs, natural environmental motion, and Wardrobe-Rule I2V instructions.',
      inputSchema: generateAnimationInstructionsInput,
    },
    async ({ scene_description, emotion, crowd_density, production_mode }) => {
      const result = buildAnimationInstructions({
        sceneDescription: scene_description,
        emotion,
        crowdDensity: crowd_density,
        productionMode: production_mode,
      });
      if (result.blocked) {
        return formatToolError(result.blockReason ?? 'Blocked by HIWS safeguard.');
      }
      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...result,
      });
    }
  );

  server.registerTool(
    'generate_lighting_plan',
    {
      description:
        'Create a physically motivated historical lighting and atmosphere plan (key/fill/rim, practical lamps, volumetric shafts, atmospheric perspective, Kelvin palette, and weather/time continuity lock).',
      inputSchema: generateLightingPlanInput,
    },
    async ({ location, time_of_day, weather, mood, production_mode }) => {
      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...buildLightingPlan({
          location,
          timeOfDay: time_of_day,
          weather,
          mood,
          productionMode: production_mode,
        }),
      });
    }
  );

  /* ── Stage 8 & 11: Audio, Music, Narration, Editing (4 tools) ── */

  server.registerTool(
    'generate_soundscape_plan',
    {
      description:
        'Design period-plausible ambient audio beds, tactile foley cues, J/L audio transitions, silence beats, and loudness headroom without modern audio anachronisms.',
      inputSchema: generateSoundscapePlanInput,
    },
    async ({ environment, scene_actions, weather }) => {
      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...buildSoundscapePlan({
          environment,
          sceneActions: scene_actions,
          weather,
        }),
      });
    }
  );

  server.registerTool(
    'generate_music_direction',
    {
      description:
        'Create scene-based music cues, tempo, ducking levels, and solemn silence zones honoring user audio policy (minimal-acoustic, vocal-only, ambient-drone, or no-music).',
      inputSchema: generateMusicDirectionInput,
    },
    async ({ scenes, audio_policy }) => {
      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...buildMusicDirection({
          scenes,
          audioPolicy: audio_policy,
        }),
      });
    }
  );

  server.registerTool(
    'generate_narration_and_dialogue',
    {
      description:
        'Generate documentary narration pacing, voice tone direction, dramatized dialogue labeling rules, pronunciation cues, and multi-language subtitle planning (EN/BN/AR).',
      inputSchema: generateNarrationAndDialogueInput,
    },
    async ({ script, languages, output_language, tone }) => {
      const result = buildNarrationAndDialogue({ script, languages, outputLanguage: output_language, tone });
      if (result.blocked) {
        return formatToolError(result.blockReason ?? 'Blocked by HIWS safeguard.');
      }
      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...result,
        assistantOutputInstruction: result.output_language_policy?.assistantDirective,
      });
    }
  );

  server.registerTool(
    'generate_editing_timeline',
    {
      description:
        'Build a contiguous timecoded editing timeline (EDL-style plan) with shot durations, motivated transitions, 4-track audio layout, subtitle track, color grade spec, and 16:9 / 9:16 / 1:1 export settings.',
      inputSchema: generateEditingTimelineInput,
    },
    async ({ script, scenes, target_duration_sec, languages, output_language, aspect_ratio, frame_rate }) => {
      let targetScenes = scenes;
      if (!targetScenes || targetScenes.length === 0) {
        if (!script) {
          return formatToolError('Provide either "scenes" or "script" to generate an editing timeline.');
        }
        const breakdown = buildAdvancedSceneBreakdown({
          script,
          targetDurationSec: target_duration_sec,
          aspectRatio: aspect_ratio,
        });
        if (breakdown.blocked) {
          return formatToolError(breakdown.blockReason ?? 'Blocked by HIWS safeguard.');
        }
        targetScenes = breakdown.scenes;
      }

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...buildEditingTimeline({
          scenes: targetScenes,
          script,
          languages,
          outputLanguage: output_language,
          aspectRatio: aspect_ratio,
          frameRate: frame_rate,
        }),
      });
    }
  );

  /* ── Stage 10 & 11: Quality Control & Multi-Format Export (2 tools) ── */

  server.registerTool(
    'run_documentary_quality_check',
    {
      description:
        'Stage 10 Documentary Quality Control: audit scripts, scenes, historical claims, continuity Bibles, 2.5D/3D tags, anachronisms, and Islamic visual safeguards. Returns scored readiness report.',
      inputSchema: runDocumentaryQualityCheckInput,
    },
    async ({ script, scenes, claims, has_character_bible, has_environment_bible }) => {
      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...runDocumentaryQualityCheck({
          script,
          scenes,
          claims,
          hasCharacterBible: has_character_bible,
          hasEnvironmentBible: has_environment_bible,
        }),
      });
    }
  );

  server.registerTool(
    'export_production_package',
    {
      description:
        'Stage 11 Validated Exporter: export the complete documentary package as validated JSON, individual scene JSON, Storyboard Markdown, Character/Environment Bibles, Camera & Lighting Plan, Audio Plan, Editing Timeline, Historical Source Report, or exportable SKILL.md files.',
      inputSchema: exportProductionPackageInput,
    },
    async ({
      script,
      title,
      period,
      region,
      target_duration_sec,
      production_mode,
      aspect_ratio,
      audio_policy,
      format,
      scene_id,
      skill_id,
    }) => {
      if (format !== 'skill-md' && (!script || script.trim().length < 10)) {
        return formatToolError('Provide a documentary "script" (at least 10 characters) for this export format.');
      }

      const exported = exportDocumentaryProductionPackage({
        script: script ?? '',
        title,
        period,
        region,
        targetDurationSec: target_duration_sec,
        productionMode: production_mode,
        aspectRatio: aspect_ratio,
        audioPolicy: audio_policy,
        format,
        sceneId: scene_id,
        skillId: skill_id,
      });

      if (!exported.ok) {
        return formatToolError(exported.error ?? 'Failed to export production package.');
      }

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        honestScopeNotice: 'Validated pre-production planning export only — no rendered MP4/audio/image files are created.',
        format: exported.format,
        mimeType: exported.mimeType,
        schema_version: exported.schema_version,
        validated: exported.validated,
        content: exported.content,
      });
    }
  );
}
