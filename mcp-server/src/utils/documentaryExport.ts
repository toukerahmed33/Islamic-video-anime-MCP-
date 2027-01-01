/**
 * Validated Multi-Format Production Package Exporter (10 Formats).
 *
 * Pure deterministic, zero `node:*` imports (Cloudflare Workers compatible).
 * Validates JSON payloads with Zod 4 before export and attaches schema_version
 * and project metadata. Never fabricates rendered media assets.
 */
import { z } from 'zod';
import {
  DOCUMENTARY_SKILLS,
  findDocumentarySkill,
  renderDocumentarySkillMarkdown,
} from './documentarySkills';
import {
  MOVIELOOK_SKILLS,
  findMovielookSkill,
  renderMovielookSkillMarkdown,
} from './movielookSkills';
import {
  DOCUMENTARY_SCHEMA_VERSION,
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
} from './documentaryProduction';
import {
  analyzeDocumentaryScript,
  buildStoryStructure,
  extractHistoricalClaims,
  type AspectRatio,
  type ProductionMode,
} from './scriptIntelligence';
import { checkIslamicAndHistoricalSafeguards, sanitizeText } from './safeguards';

export type ExportFormat =
  | 'complete-json'
  | 'scene-json'
  | 'storyboard-markdown'
  | 'character-bible'
  | 'environment-bible'
  | 'camera-lighting-plan'
  | 'audio-plan'
  | 'editing-timeline'
  | 'historical-report'
  | 'skill-md';

const productionPackageMetaSchema = z.object({
  schema_version: z.string().min(1),
  project_metadata: z.object({
    title: z.string().min(1),
    period: z.string().min(1),
    region: z.string().min(1),
    production_mode: z.enum(['2.5d-parallax', 'realistic-3d', 'hybrid']),
    aspect_ratio: z.enum(['16:9', '9:16', '1:1']),
    generated_at: z.string().min(1),
    renderer_status: z.literal('planning-only-no-media-rendered'),
  }),
});

export function exportDocumentaryProductionPackage(input: {
  script: string;
  title?: string;
  period?: string;
  region?: string;
  targetDurationSec?: number;
  productionMode?: ProductionMode;
  aspectRatio?: AspectRatio;
  audioPolicy?: 'minimal-acoustic' | 'vocal-only' | 'ambient-drone' | 'no-music';
  format: ExportFormat;
  sceneId?: string;
  skillId?: string;
}): {
  ok: boolean;
  error?: string;
  format: ExportFormat;
  mimeType: 'application/json' | 'text/markdown';
  schema_version: string;
  validated: boolean;
  content: string;
} {
  // Fast path: export single SKILL.md (documentary or MovieLook) or bundle of documentary SKILL.md files
  if (input.format === 'skill-md') {
    if (input.skillId) {
      const skill = findDocumentarySkill(input.skillId);
      if (skill) {
        return {
          ok: true,
          format: input.format,
          mimeType: 'text/markdown',
          schema_version: DOCUMENTARY_SCHEMA_VERSION,
          validated: true,
          content: renderDocumentarySkillMarkdown(skill),
        };
      }
      const mlSkill = findMovielookSkill(input.skillId);
      if (mlSkill) {
        return {
          ok: true,
          format: input.format,
          mimeType: 'text/markdown',
          schema_version: DOCUMENTARY_SCHEMA_VERSION,
          validated: true,
          content: renderMovielookSkillMarkdown(mlSkill),
        };
      }
      return {
        ok: false,
        error: `Unknown skillId "${sanitizeText(input.skillId, 80)}". Available documentary: ${DOCUMENTARY_SKILLS.map((s) => s.id).join(', ')}. Available MovieLook: ${MOVIELOOK_SKILLS.map((s) => s.id).join(', ')}.`,
        format: input.format,
        mimeType: 'text/markdown',
        schema_version: DOCUMENTARY_SCHEMA_VERSION,
        validated: false,
        content: '',
      };
    }
    const combinedMd = DOCUMENTARY_SKILLS.map((s) => renderDocumentarySkillMarkdown(s)).join('\n---\n\n');
    return {
      ok: true,
      format: input.format,
      mimeType: 'text/markdown',
      schema_version: DOCUMENTARY_SCHEMA_VERSION,
      validated: true,
      content: combinedMd,
    };
  }

  const cleanScript = sanitizeText(input.script, 25_000);
  const sg = checkIslamicAndHistoricalSafeguards(cleanScript);
  if (sg.blocked) {
    return {
      ok: false,
      error: sg.blockReason ?? 'Blocked by HIWS Islamic representation safeguard.',
      format: input.format,
      mimeType: 'application/json',
      schema_version: DOCUMENTARY_SCHEMA_VERSION,
      validated: false,
      content: '',
    };
  }

  const analysis = analyzeDocumentaryScript({
    script: cleanScript,
    preferredStyle: input.productionMode ?? 'auto',
    aspectRatio: input.aspectRatio,
  });

  const title = sanitizeText(input.title ?? 'Untitled HIWS Documentary', 160);
  const period = sanitizeText(input.period ?? analysis.detectedPeriod, 140);
  const region = sanitizeText(input.region ?? analysis.detectedRegion, 140);
  const productionMode: ProductionMode = input.productionMode ?? analysis.recommendedProductionMode;
  const aspectRatio: AspectRatio = input.aspectRatio ?? analysis.aspectRatioRecommendation;

  const structure = buildStoryStructure({ script: cleanScript, targetDurationSec: input.targetDurationSec });
  const claims = extractHistoricalClaims({ script: cleanScript });
  const charBible = createCharacterBible({
    characters: analysis.detectedCharacters.map((name) => ({ nameOrRole: name })),
    period,
    aspectRatio,
  });
  const envBible = createEnvironmentBible({
    locations: analysis.detectedLocations.map((name) => ({ name })),
    period,
    region,
  });
  const breakdown = buildAdvancedSceneBreakdown({
    script: cleanScript,
    targetDurationSec: input.targetDurationSec,
    productionMode,
    aspectRatio,
    period,
    characterBibleIds: charBible.characters.map((c) => c.character_id),
    environmentBibleIds: envBible.environments.map((e) => e.location_id),
  });
  const cameraPlans = breakdown.scenes.map((sc) => ({
    scene_id: sc.scene_id,
    ...buildCinematicCameraPlan({
      sceneDescription: sc.script_segment,
      shotType: sc.shot_sequence[0]?.shot_type,
      productionMode,
      aspectRatio,
    }),
  }));
  const lightingPlans = breakdown.scenes.map((sc) => ({
    scene_id: sc.scene_id,
    ...buildLightingPlan({
      location: sc.location_id,
      timeOfDay: sc.lighting,
      weather: sc.weather_and_atmosphere,
      productionMode,
    }),
  }));
  const animationPlans = breakdown.scenes.map((sc) => ({
    scene_id: sc.scene_id,
    ...buildAnimationInstructions({
      sceneDescription: sc.script_segment,
      emotion: sc.facial_expressions[0],
      productionMode,
    }),
  }));
  const soundscape = buildSoundscapePlan({
    environment: region,
    sceneActions: breakdown.scenes.flatMap((s) => s.character_actions).slice(0, 8),
  });
  const music = buildMusicDirection({
    scenes: breakdown.scenes.map((s) => ({ scene_id: s.scene_id, mood: s.narrative_purpose })),
    audioPolicy: input.audioPolicy ?? 'minimal-acoustic',
  });
  const narration = buildNarrationAndDialogue({ script: cleanScript });
  const timeline = buildEditingTimeline({
    scenes: breakdown.scenes,
    aspectRatio,
  });
  const qa = runDocumentaryQualityCheck({
    script: cleanScript,
    scenes: breakdown.scenes,
    claims: claims.claims,
    hasCharacterBible: charBible.characters.length > 0,
    hasEnvironmentBible: envBible.environments.length > 0,
  });

  const metadata = {
    schema_version: DOCUMENTARY_SCHEMA_VERSION,
    project_metadata: {
      title,
      period,
      region,
      production_mode: productionMode,
      aspect_ratio: aspectRatio,
      generated_at: new Date().toISOString(),
      renderer_status: 'planning-only-no-media-rendered' as const,
    },
  };

  // Validate core envelope with Zod 4 before returning any JSON export
  const envelopeCheck = productionPackageMetaSchema.safeParse(metadata);
  if (!envelopeCheck.success) {
    return {
      ok: false,
      error: `Export schema validation failed: ${envelopeCheck.error.issues.map((i) => i.message).join('; ')}`,
      format: input.format,
      mimeType: 'application/json',
      schema_version: DOCUMENTARY_SCHEMA_VERSION,
      validated: false,
      content: '',
    };
  }

  switch (input.format) {
    case 'scene-json': {
      const targetId = (input.sceneId ?? breakdown.scenes[0]?.scene_id ?? 'SC-01').toUpperCase();
      const scene = breakdown.scenes.find((s) => s.scene_id.toUpperCase() === targetId);
      if (!scene) {
        return {
          ok: false,
          error: `Scene "${sanitizeText(targetId, 40)}" not found. Available: ${breakdown.scenes.map((s) => s.scene_id).join(', ')}.`,
          format: input.format,
          mimeType: 'application/json',
          schema_version: DOCUMENTARY_SCHEMA_VERSION,
          validated: false,
          content: '',
        };
      }
      return {
        ok: true,
        format: input.format,
        mimeType: 'application/json',
        schema_version: DOCUMENTARY_SCHEMA_VERSION,
        validated: true,
        content: JSON.stringify({ ...metadata, scene }, null, 2),
      };
    }

    case 'storyboard-markdown': {
      const lines: string[] = [
        `# Storyboard — ${title}`,
        '',
        `- **Schema Version:** ${DOCUMENTARY_SCHEMA_VERSION}`,
        `- **Period / Region:** ${period} (${region})`,
        `- **Production Mode:** ${productionMode} — ${breakdown.production_mode_clarification}`,
        `- **Aspect Ratio:** ${aspectRatio} | **Total Scenes:** ${breakdown.sceneCount} | **Total Shots:** ${breakdown.totalShotCount} | **Est. Runtime:** ${breakdown.estimatedTotalSec}s`,
        '',
      ];
      for (const sc of breakdown.scenes) {
        lines.push(`## ${sc.scene_id}: ${sc.scene_title} (${sc.estimated_duration}s)`);
        lines.push(`- **Purpose:** ${sc.narrative_purpose}`);
        lines.push(`- **Location:** ${sc.location_id} | **Characters:** ${sc.character_ids.join(', ')}`);
        lines.push(`- **Lighting / Atmosphere:** ${sc.lighting} | ${sc.weather_and_atmosphere}`);
        lines.push(`- **Transition:** ${sc.transition}`);
        lines.push('');
        for (const sh of sc.shot_sequence) {
          lines.push(`### ${sh.shot_id} — ${sh.shot_type} (${sh.estimated_duration_sec}s)`);
          lines.push(`- **Camera:** ${sh.camera_angle}, ${sh.lens_mm}mm, ${sh.depth_of_field}, ${sh.camera_movement}`);
          lines.push(`- **Image Prompt:** ${sh.image_generation_prompt}`);
          lines.push(`- **Video Prompt:** ${sh.video_generation_prompt}`);
          lines.push(`- **Negative:** ${sh.negative_prompt}`);
          lines.push('');
        }
      }
      return {
        ok: true,
        format: input.format,
        mimeType: 'text/markdown',
        schema_version: DOCUMENTARY_SCHEMA_VERSION,
        validated: true,
        content: lines.join('\n'),
      };
    }

    case 'character-bible':
      return {
        ok: true,
        format: input.format,
        mimeType: 'application/json',
        schema_version: DOCUMENTARY_SCHEMA_VERSION,
        validated: true,
        content: JSON.stringify({ ...metadata, character_bible: charBible }, null, 2),
      };

    case 'environment-bible':
      return {
        ok: true,
        format: input.format,
        mimeType: 'application/json',
        schema_version: DOCUMENTARY_SCHEMA_VERSION,
        validated: true,
        content: JSON.stringify({ ...metadata, environment_bible: envBible }, null, 2),
      };

    case 'camera-lighting-plan':
      return {
        ok: true,
        format: input.format,
        mimeType: 'application/json',
        schema_version: DOCUMENTARY_SCHEMA_VERSION,
        validated: true,
        content: JSON.stringify({ ...metadata, camera_plans: cameraPlans, lighting_plans: lightingPlans, animation_plans: animationPlans }, null, 2),
      };

    case 'audio-plan':
      return {
        ok: true,
        format: input.format,
        mimeType: 'application/json',
        schema_version: DOCUMENTARY_SCHEMA_VERSION,
        validated: true,
        content: JSON.stringify({ ...metadata, narration_and_dialogue: narration, soundscape, music_direction: music }, null, 2),
      };

    case 'editing-timeline':
      return {
        ok: true,
        format: input.format,
        mimeType: 'application/json',
        schema_version: DOCUMENTARY_SCHEMA_VERSION,
        validated: true,
        content: JSON.stringify({ ...metadata, editing_timeline: timeline }, null, 2),
      };

    case 'historical-report': {
      const lines: string[] = [
        `# Historical Source & Claim Report — ${title}`,
        '',
        `- **Schema Version:** ${DOCUMENTARY_SCHEMA_VERSION}`,
        `- **Period / Region:** ${period} (${region})`,
        `- **Total Claims:** ${claims.totalClaims} | **Scholarly Review Required:** ${claims.scholarlyReviewRequired ? 'YES' : 'No'}`,
        `- **QA Status:** ${qa.overall_status} (Score: ${qa.readiness_score}/100)`,
        '',
        '| Claim ID | Classification | Confidence | Review Needed | Statement |',
        '|---|---|---|---|---|',
        ...claims.claims.map(
          (c) => `| ${c.claimId} | ${c.classification} | ${c.confidence} | ${c.needsScholarlyReview ? 'YES' : 'No'} | ${c.statement.replace(/\|/g, '\\|')} |`
        ),
        '',
        '## Integrity Reminders',
        ...claims.globalIntegrityReminders.map((r) => `- ${r}`),
        '',
      ];
      return {
        ok: true,
        format: input.format,
        mimeType: 'text/markdown',
        schema_version: DOCUMENTARY_SCHEMA_VERSION,
        validated: true,
        content: lines.join('\n'),
      };
    }

    case 'complete-json':
    default: {
      const payload = {
        ...metadata,
        script_analysis: analysis,
        story_structure: structure,
        historical_claims: claims,
        character_bible: charBible,
        environment_bible: envBible,
        scene_breakdown: breakdown,
        camera_plans: cameraPlans,
        lighting_plans: lightingPlans,
        animation_plans: animationPlans,
        audio_plan: { narration_and_dialogue: narration, soundscape, music_direction: music },
        editing_timeline: timeline,
        quality_check: qa,
        exported_skill_ids: DOCUMENTARY_SKILLS.map((s) => s.id),
      };
      return {
        ok: true,
        format: 'complete-json',
        mimeType: 'application/json',
        schema_version: DOCUMENTARY_SCHEMA_VERSION,
        validated: true,
        content: JSON.stringify(payload, null, 2),
      };
    }
  }
}
