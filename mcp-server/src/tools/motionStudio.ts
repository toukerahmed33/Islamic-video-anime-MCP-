/**
 * HIWS Motion Studio — Phase 02 Core Production Intelligence (5 tools),
 * Phase 03 Podcast Production Engine (2 tools),
 * Phase 04 2.5D & Realistic 3D Animation Specs (2 tools),
 * Phase 05 Rendering Orchestration (4 tools),
 * Phase 06 Post Production & Delivery Pipeline (1 tool), and
 * Phase 07 End-to-End Quality Control Gates (1 tool).
 *
 * Pure stateless/bounded, deterministic, Zod 4 validated, Cloudflare Workers compatible.
 * Never executes shell commands or claims a prompt/queued job/manifest is rendered media.
 */
import type { McpServer } from '@modelcontextprotocol/server';
import type { Shot } from '../../../src/types/motionStudio';
import {
  analyzeProductionScriptInput,
  assemblePostProductionPackageInput,
  buildParallaxLayerPlanInput,
  cancelRenderJobInput,
  createDocumentaryStoryboardInput,
  createPodcastEpisodePlanInput,
  createRenderJobInput,
  generateBlenderSceneSpecInput,
  generatePodcastVisualLayoutInput,
  generateProductionBlueprintInput,
  generateProductionTimelineInput,
  generateShotSequenceInput,
  getRenderJobStatusInput,
  buildAdaptiveCharacterSpecInput,
  listRenderAdaptersInput,
  runProductionQcGateInput,
} from '../schemas/index';
import {
  buildParallaxLayerPlan,
  generateBlenderSceneSpec,
} from '../utils/animationSpecs';
import {
  buildAdaptiveCharacterSpec,
} from '../utils/characterBuilder';
import {
  createPodcastEpisodePlan,
  generatePodcastVisualLayout,
} from '../utils/podcastProduction';
import {
  assemblePostProductionPackage,
} from '../utils/postProduction';
import {
  runProductionQcGate,
} from '../utils/qualityControl';
import {
  analyzeProductionScript,
  createDocumentaryStoryboard,
  generateProductionBlueprint,
  generateProductionTimeline,
  generateShotSequence,
} from '../utils/productionIntelligence';
import {
  RENDER_HONEST_NOTICE,
  cancelRenderJobById,
  createOrReuseRenderJob,
  getRenderJobById,
  listDefaultRenderAdapters,
} from '../utils/renderOrchestration';
import {
  STORAGE_BOUNDARY_NOTICE,
  formatToolError,
  formatToolJson,
} from '../utils/safeguards';

export function registerMotionStudioTools(server: McpServer): void {
  server.registerTool(
    'analyze_production_script',
    {
      description:
        'Phase 02 Core Production Intelligence: analyze a script across podcast, 2.5d, 3d, or hybrid modes and 16:9/9:16/1:1 formats. Extracts main topic, target audience, narrative purpose, story structure, key events, characters, locations, historical claims, emotional progression, visual opportunities, audio requirements, complexity estimate, and safeguards.',
      inputSchema: analyzeProductionScriptInput,
    },
    async ({
      script,
      target_audience,
      production_mode,
      output_format,
      music_policy,
      output_language,
      supplied_sources,
      target_duration_sec,
    }) => {
      const result = analyzeProductionScript({
        script,
        targetAudience: target_audience,
        productionMode: production_mode,
        outputFormat: output_format,
        musicPolicy: music_policy,
        outputLanguage: output_language,
        suppliedSources: supplied_sources,
        targetDurationSec: target_duration_sec,
      });

      if (result.blocked) {
        return formatToolError(result.block_reason ?? 'Blocked by HIWS Islamic Visual Safeguard.');
      }

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...result,
      });
    }
  );

  server.registerTool(
    'generate_shot_sequence',
    {
      description:
        'Phase 02 Adaptive Shot Sequencer: generate variable shot counts per scene (never hardcoded uniform counts) with all 19 canonical Shot fields including camera, lens, lighting, motion, audio cues, transitions, prompts, negatives, and continuity rules.',
      inputSchema: generateShotSequenceInput,
    },
    async ({
      script,
      production_mode,
      output_format,
      period,
      environment_ids,
      character_ids,
      target_duration_sec,
      output_language,
    }) => {
      const result = generateShotSequence({
        script,
        productionMode: production_mode,
        outputFormat: output_format,
        period,
        environmentIds: environment_ids,
        characterIds: character_ids,
        targetDurationSec: target_duration_sec,
        outputLanguage: output_language,
      });

      if (result.blocked) {
        return formatToolError(result.block_reason ?? 'Blocked by HIWS Islamic Visual Safeguard.');
      }

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...result,
      });
    }
  );

  server.registerTool(
    'create_documentary_storyboard',
    {
      description:
        'Phase 02 Editable Storyboard Builder: produce a structured storyboard with draft approval states, scene summaries, aspect-ratio resolution locks (16:9, 9:16, 1:1), and editable panel fields.',
      inputSchema: createDocumentaryStoryboardInput,
    },
    async ({
      title,
      script,
      production_mode,
      output_format,
      period,
      target_duration_sec,
      output_language,
    }) => {
      const result = createDocumentaryStoryboard({
        title,
        script,
        productionMode: production_mode,
        outputFormat: output_format,
        period,
        targetDurationSec: target_duration_sec,
        outputLanguage: output_language,
      });

      if (result.blocked) {
        return formatToolError(result.block_reason ?? 'Blocked by HIWS Islamic Visual Safeguard.');
      }

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...result,
      });
    }
  );

  server.registerTool(
    'generate_production_blueprint',
    {
      description:
        'Phase 02 Full Production Blueprint: generate a unified typed Project blueprint uniting script analysis, scenes, adaptive 19-field shots, character & environment bibles, audio asset specs, storyboard, and mode-aware timeline across podcast, 2.5d, 3d, or hybrid modes.',
      inputSchema: generateProductionBlueprintInput,
    },
    async ({
      title,
      script,
      target_audience,
      production_mode,
      output_format,
      period,
      region,
      music_policy,
      fps,
      target_duration_sec,
      output_language,
      supplied_sources,
    }) => {
      const result = generateProductionBlueprint({
        title,
        script,
        targetAudience: target_audience,
        productionMode: production_mode,
        outputFormat: output_format,
        period,
        region,
        musicPolicy: music_policy,
        fps,
        targetDurationSec: target_duration_sec,
        outputLanguage: output_language,
        suppliedSources: supplied_sources,
      });

      if (result.blocked) {
        return formatToolError(result.block_reason ?? 'Blocked by HIWS Islamic Visual Safeguard.');
      }

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...result,
      });
    }
  );

  server.registerTool(
    'generate_production_timeline',
    {
      description:
        'Phase 02 Mode-Aware Production Timeline: generate a contiguous timecoded timeline (video, voice, captions, ambience, music tracks) supporting 16:9, 9:16, and 1:1 formats and podcast/2.5d/3d/hybrid modes with loudness & subtitle safe-zone targets.',
      inputSchema: generateProductionTimelineInput,
    },
    async ({ script, production_mode, output_format, fps, music_policy, target_duration_sec, period, shots }) => {
      let resolvedShots: Shot[] = [];

      if (shots && shots.length > 0) {
        resolvedShots = shots.map((s, idx) => ({
          shot_id: s.shot_id,
          scene_id: s.scene_id,
          duration: s.duration,
          narrative_purpose: '',
          visual_description: '',
          subject: '',
          character_ids: [],
          environment_id: 'ENV-01',
          camera_angle: s.camera_angle,
          camera_movement: '',
          composition: '',
          lens_guidance: '',
          lighting: '',
          motion_instructions: s.motion_instructions,
          audio_cues: [
            {
              cue_id: `${s.shot_id}-AUD-1`,
              type: production_mode === 'podcast' ? 'dialogue' : 'narration',
              start_offset_sec: 0,
              duration_sec: s.duration,
              description: s.audio_description ?? '',
            },
          ],
          transition: s.transition,
          generation_prompt: '',
          negative_prompt: '',
          continuity_requirements: [],
          order_index: idx,
          production_mode,
          output_format,
          execution_state: 'prompt_only',
        }));
      } else if (script) {
        const seq = generateShotSequence({
          script,
          productionMode: production_mode,
          outputFormat: output_format,
          targetDurationSec: target_duration_sec,
          period,
        });
        if (seq.blocked) {
          return formatToolError(seq.block_reason ?? 'Blocked by HIWS Islamic Visual Safeguard.');
        }
        resolvedShots = seq.shots;
      } else {
        return formatToolError('Provide either `shots` or `script` to build a production timeline.');
      }

      const timeline = generateProductionTimeline({
        shots: resolvedShots,
        productionMode: production_mode,
        outputFormat: output_format,
        fps,
        musicPolicy: music_policy,
      });

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...timeline,
      });
    }
  );

  server.registerTool(
    'create_podcast_episode_plan',
    {
      description:
        'Phase 03 Podcast Production Engine: parse multi-language dialogue scripts (EN/BN/AR speaker prefixes) into speaker profiles with 180-degree eye-line locks, dynamic camera switching, B-roll cutaways (2.5d_card/archival_map/3d_insert), subtitle cues, chapter markers, and -16 LUFS mastering specs (spec_only; never renders audio or video).',
      inputSchema: createPodcastEpisodePlanInput,
    },
    async ({
      title,
      episode_number,
      script,
      host_name,
      guest_names,
      historical_period,
      output_format,
      fps,
      music_policy,
      output_language,
    }) => {
      const result = createPodcastEpisodePlan({
        title,
        episodeNumber: episode_number,
        script,
        hostName: host_name,
        guestNames: guest_names,
        historicalPeriod: historical_period,
        outputFormat: output_format,
        fps,
        musicPolicy: music_policy,
        outputLanguage: output_language,
      });

      if (result.blocked) {
        return formatToolError(result.block_reason ?? 'Blocked by HIWS Islamic Visual Safeguard.');
      }

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...result,
      });
    }
  );

  server.registerTool(
    'generate_podcast_visual_layout',
    {
      description:
        'Phase 03 Podcast Visual Layout Planner: produce safe-zone geometry, layout archetype (side_by_side_desk/split_vertical_stack/centered_solo_frame), Kelvin lighting plan, camera rig specs, waveform visualizer spec, lower-third card, and RTL-aware subtitle safe band across 16:9, 9:16, and 1:1 formats (spec_only).',
      inputSchema: generatePodcastVisualLayoutInput,
    },
    async ({
      output_format,
      speaker_count,
      enable_waveform,
      waveform_style,
      enable_lower_thirds,
      language_hint,
    }) => {
      const result = generatePodcastVisualLayout({
        outputFormat: output_format,
        speakerCount: speaker_count,
        enableWaveform: enable_waveform,
        waveformStyle: waveform_style,
        enableLowerThirds: enable_lower_thirds,
        languageHint: language_hint,
      });

      if (result.blocked) {
        return formatToolError(result.block_reason ?? 'Blocked by HIWS Islamic Visual Safeguard.');
      }

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...result,
      });
    }
  );

  server.registerTool(
    'build_parallax_layer_plan',
    {
      description:
        'Phase 04 2.5D Parallax Motion Planner: produce depth-sorted foreground, midground, background, and atmosphere layers with parallax speed ratios, masking/occlusion rules, static-image separation workflow (never assumes flat images contain layers), lighting integration, and Wardrobe-Rule I2V motion prompts (spec_only).',
      inputSchema: buildParallaxLayerPlanInput,
    },
    async ({
      scene_title,
      script,
      historical_period,
      output_format,
      duration_sec,
      fps,
      camera_motion,
      output_language,
    }) => {
      const result = buildParallaxLayerPlan({
        sceneTitle: scene_title,
        script,
        historicalPeriod: historical_period,
        outputFormat: output_format,
        durationSec: duration_sec,
        fps,
        cameraMotion: camera_motion,
        outputLanguage: output_language,
      });

      if (result.blocked) {
        return formatToolError(result.block_reason ?? 'Blocked by HIWS Islamic Visual Safeguard.');
      }

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...result,
      });
    }
  );

  server.registerTool(
    'generate_blender_scene_spec',
    {
      description:
        'Phase 04 Realistic 3D Scene Manifest: generate a validated Blender Cycles/Eevee scene specification for BlenderRenderAdapter with Kelvin lighting locks, PBR weathering materials, camera rig & 180-degree shutter physics, crowd choreography, MovieLook & Realism skill bindings, explicit 2.5D vs true 3D separation, and --disable-autoexec safety flag (spec_only).',
      inputSchema: generateBlenderSceneSpecInput,
    },
    async ({
      scene_title,
      script,
      historical_period,
      output_format,
      engine,
      duration_sec,
      fps,
      crowd_density,
      camera_rig_type,
      output_mode,
      samples,
      output_language,
    }) => {
      const result = generateBlenderSceneSpec({
        sceneTitle: scene_title,
        script,
        historicalPeriod: historical_period,
        outputFormat: output_format,
        engine,
        durationSec: duration_sec,
        fps,
        crowdDensity: crowd_density,
        cameraRigType: camera_rig_type,
        outputMode: output_mode,
        samples,
        outputLanguage: output_language,
      });

      if (result.blocked) {
        return formatToolError(result.block_reason ?? 'Blocked by HIWS Islamic Visual Safeguard.');
      }

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...result,
      });
    }
  );

  server.registerTool(
    'create_render_job',
    {
      description:
        'Phase 05 Render Orchestration: validate and enqueue an allowlisted RenderJob with idempotency key deduplication, SSRF-safe HTTPS callback checks, Islamic visual safeguard hard blocks, and paid-adapter approval gates. Control Plane NEVER executes Blender/FFmpeg or claims queued jobs are rendered videos.',
      inputSchema: createRenderJobInput,
    },
    async ({
      project_id,
      scene_id,
      shot_id,
      operation,
      output_format,
      idempotency_key,
      payload,
      input_asset_ids,
      webhook_callback_url,
      user_approved_paid_adapter,
      max_attempts,
      backoff_ms,
      timeout_ms,
    }) => {
      const result = createOrReuseRenderJob({
        project_id,
        scene_id,
        shot_id,
        operation,
        output_format,
        idempotency_key,
        payload,
        input_asset_ids,
        webhook_callback_url,
        user_approved_paid_adapter,
        max_attempts,
        backoff_ms,
        timeout_ms,
      });

      if (!result.ok) {
        return formatToolError(`[${result.error_code}] ${result.error_message}`);
      }

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...result,
      });
    }
  );

  server.registerTool(
    'get_render_job_status',
    {
      description:
        'Phase 05 Render Orchestration: retrieve RenderJob status, progress, attempt count, idempotency key, and verified OutputAsset IDs (never fabricates rendered bytes).',
      inputSchema: getRenderJobStatusInput,
    },
    async ({ job_id }) => {
      const job = getRenderJobById(job_id);
      if (!job) {
        return formatToolError(`Render job "${job_id}" not found in current Control Plane session store.`);
      }
      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        honest_notice: RENDER_HONEST_NOTICE,
        job,
      });
    }
  );

  server.registerTool(
    'cancel_render_job',
    {
      description:
        'Phase 05 Render Orchestration: safely cancel a non-terminal queued or active RenderJob.',
      inputSchema: cancelRenderJobInput,
    },
    async ({ job_id, reason }) => {
      const res = cancelRenderJobById(job_id, reason);
      if (!res.ok) {
        return formatToolError(res.reason ?? 'Unable to cancel render job.');
      }
      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        honest_notice: RENDER_HONEST_NOTICE,
        job: res.job,
      });
    }
  );

  server.registerTool(
    'list_render_adapters',
    {
      description:
        'Phase 05 Render Orchestration: list registered external Render Adapters (Blender, FFmpeg, optional AI image/video, TTS, Whisper), capabilities, paid-API requirements, and honest health status with zero secrets exposed.',
      inputSchema: listRenderAdaptersInput,
    },
    async ({ include_paid_only }) => {
      const adapters = listDefaultRenderAdapters().filter((a) =>
        include_paid_only ? a.capabilities.requires_paid_api : true
      );
      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        honest_notice: RENDER_HONEST_NOTICE,
        total: adapters.length,
        adapters,
      });
    }
  );

  server.registerTool(
    'assemble_post_production_package',
    {
      description:
        'Phase 06 Post Production & Delivery Pipeline: generate ordered allowlisted FFmpeg RenderJob steps (concat, -14/-16 LUFS loudnorm, mux, subtitle burn-in, waveform, thumbnail, H.264 transcode) across 16:9, 9:16, and 1:1 formats. Strictly rejects missing or non-rendered upstream assets unless preview_spec_only: true.',
      inputSchema: assemblePostProductionPackageInput,
    },
    async (args) => {
      const result = assemblePostProductionPackage(args);
      if (!result.ok) {
        return formatToolError(`[${result.error_code}] ${result.error_message}`);
      }
      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...result,
      });
    }
  );

  server.registerTool(
    'run_production_qc_gate',
    {
      description:
        'Phase 07 End-to-End Quality Control Gate: execute automated pre-render (VALIDATING) or post-render (QUALITY_CHECK) gates covering Islamic visual safeguards, historical anachronisms, period separation, character/environment continuity, audio LUFS & true-peak clipping, subtitle sync, and SHA-256 media integrity. Hard blocks prevent unsafe or broken assets from advancing to COMPLETED.',
      inputSchema: runProductionQcGateInput,
    },
    async (args) => {
      const result = runProductionQcGate(args);
      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...result,
      });
    }
  );

  server.registerTool(
    'build_adaptive_character_spec',
    {
      description:
        'Adaptive Character Architect: build a flexible, polishable historical character across 7 life stages (child, teen, young_adult, adult, middle_aged, elderly, very_elderly) with locked Master Anchor DNA, 3-tier polish passes, and 4 synchronized hybrid output packs (AI turnaround + Wardrobe-Rule I2V, 2.5D cutouts, Three.js LOD/material recipe, Blender rig/PBR with --disable-autoexec). Blocks prophetic depictions.',
      inputSchema: buildAdaptiveCharacterSpecInput,
    },
    async (args) => {
      const result = buildAdaptiveCharacterSpec(args);
      if (!result.ok) {
        return formatToolError(`[${result.error_code}] ${result.error_message}`);
      }
      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        ...result,
      });
    }
  );
}




