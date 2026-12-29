import type { McpServer } from '@modelcontextprotocol/server';
import {
  generate3dScenePromptInput,
  generateAudioPlanInput,
  generateCameraPlanInput,
  generateSceneBreakdownInput,
  runHistoricalQaInput,
} from '../schemas/index';
import { PACKAGED_CAMERA_TEMPLATES } from '../utils/packagedData';
import {
  STORAGE_BOUNDARY_NOTICE,
  checkIslamicAndHistoricalSafeguards,
  formatToolError,
  formatToolJson,
  sanitizeText,
} from '../utils/safeguards';

export function registerProductionTools(server: McpServer): void {
  // 8. generate_scene_breakdown
  server.registerTool(
    'generate_scene_breakdown',
    {
      description:
        'Transform a script or historical narrative into a structured planning scene list with character assignments, estimated durations, and historical warnings (rule-based, no external LLM calls).',
      inputSchema: generateSceneBreakdownInput,
    },
    async ({ script_or_narrative, project_context, target_duration_sec, visual_style }) => {
      const cleanScript = sanitizeText(script_or_narrative, 25_000);
      const safeguard = checkIslamicAndHistoricalSafeguards(`${cleanScript}\n${project_context ?? ''}`);
      if (safeguard.blocked) {
        return formatToolError(safeguard.blockReason ?? 'Blocked by HIWS safeguard.');
      }

      const rawBlocks = cleanScript
        .split(/\n{2,}|(?=^#{1,3}\s+)/m)
        .map((s) => s.trim())
        .filter((s) => s.length >= 10)
        .slice(0, 20);

      const blocks = rawBlocks.length > 0 ? rawBlocks : [cleanScript];
      const perSceneSec = Math.max(4, Math.round(target_duration_sec / blocks.length));

      const scenes = blocks.map((block, idx) => {
        const speakerMatches = Array.from(block.matchAll(/^([A-Z][A-Za-z ]{2,28}):/gm)).map((m) => m[1].trim());
        const uniqueChars = Array.from(new Set(speakerMatches));
        const localCheck = checkIslamicAndHistoricalSafeguards(block);
        return {
          sceneNumber: idx + 1,
          sceneCode: `SC-${String(idx + 1).padStart(2, '0')}`,
          description: block.slice(0, 800),
          characterAssignments: uniqueChars.length > 0 ? uniqueChars : ['Anonymous period archetype / narrator'],
          estimatedDurationSec: perSceneSec,
          visualStyle: visual_style,
          historicalWarnings: localCheck.warnings,
        };
      });

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        classification: 'Planning outline (rule-based; no video rendering performed)',
        targetDurationSec: target_duration_sec,
        estimatedTotalSec: scenes.reduce((acc, s) => acc + s.estimatedDurationSec, 0),
        visualStyle: visual_style,
        sceneCount: scenes.length,
        scenes,
        overallWarnings: [
          ...safeguard.warnings,
          'Mark dramatized spoken dialogue clearly as reconstruction.',
        ],
      });
    }
  );

  // 9. generate_3d_scene_prompt
  server.registerTool(
    'generate_3d_scene_prompt',
    {
      description:
        'Generate a structured 3D/2.5D scene prompt planning specification with lighting, composition, movement, continuity constraints, and negative instructions.',
      inputSchema: generate3dScenePromptInput,
    },
    async ({ scene_description, character_profiles, environment_profile, visual_style, camera_instructions, context }) => {
      const combined = `${scene_description}\n${character_profiles ?? ''}\n${environment_profile ?? ''}\n${camera_instructions ?? ''}`;
      const safeguard = checkIslamicAndHistoricalSafeguards(combined);
      if (safeguard.blocked) {
        return formatToolError(safeguard.blockReason ?? 'Blocked by HIWS Islamic Visual Safeguard.');
      }

      const lighting =
        'Soft natural skylight bounce paired with warm directional key light (or practical oil lamp at dusk/night). Avoid neon or artificial LED hues.';
      const composition =
        'Layered foreground/midground/background depth with clear sightlines, grounded human scale, and uncluttered framing.';
      const movement = camera_instructions
        ? sanitizeText(camera_instructions, 800)
        : 'Measured slow dolly-in or restrained lateral parallax drift suitable for documentary pacing.';
      const continuityConstraints = [
        context?.characterBible ? `Character Bible: ${sanitizeText(context.characterBible, 500)}` : 'Keep character costumes, palette, and props consistent across adjacent shots.',
        context?.environmentBible ? `Environment Bible: ${sanitizeText(context.environmentBible, 500)}` : 'Lock masonry, ground materials, weather, and light direction across connected cuts.',
        ...(context?.continuityRules ?? []),
      ];
      const negativeInstructions = [
        'No modern objects (smartphones, plastics, asphalt, power lines, wristwatches, neon signage).',
        'No mixing distinct Islamic architectural centuries or regional motifs.',
        'No visual depiction of Prophet Muhammad ﷺ; never invent physical appearance details or fictional quotations.',
      ];

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        note: 'Prompt engineering specification only — no 3D model or video rendering is performed.',
        prompt: [
          `[SCENE] ${sanitizeText(scene_description, 1_500)}`,
          `[CHARACTERS] ${sanitizeText(character_profiles ?? 'Anonymous historically dressed figures', 1_000)}`,
          `[ENVIRONMENT] ${sanitizeText(environment_profile ?? 'Period-locked architecture and terrain', 1_000)}`,
          `[STYLE] ${sanitizeText(visual_style, 300)}`,
          `[LIGHTING] ${lighting}`,
          `[COMPOSITION] ${composition}`,
          `[MOVEMENT] ${movement}`,
          `[NEGATIVE] ${negativeInstructions.join(' ')}`,
        ].join('\n'),
        lighting,
        composition,
        movement,
        continuityConstraints,
        negativeInstructions,
        warnings: safeguard.warnings,
      });
    }
  );

  // 10. generate_camera_plan
  server.registerTool(
    'generate_camera_plan',
    {
      description:
        'Create a cinematography camera plan (angle, shot size, movement, lens suggestion, composition, lighting notes) for a historical scene.',
      inputSchema: generateCameraPlanInput,
    },
    async ({ scene_description, shot_type, visual_objective, camera_preferences }) => {
      const lensHint =
        shot_type === 'Extreme wide shot' || shot_type === 'Establishing shot'
          ? PACKAGED_CAMERA_TEMPLATES[1] // 24mm
          : shot_type === 'Close-up' || shot_type === 'Insert shot'
            ? PACKAGED_CAMERA_TEMPLATES[4] // 85mm
            : shot_type === 'Wide shot'
              ? PACKAGED_CAMERA_TEMPLATES[2] // 35mm
              : PACKAGED_CAMERA_TEMPLATES[3]; // 50mm

      const movement =
        shot_type === 'Insert shot'
          ? 'Static locked plate'
          : shot_type === 'Establishing shot'
            ? 'Slow lateral tracking or gentle crane reveal'
            : 'Restrained dolly-in or calm observational hold';

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        note: 'Planning specification only — does not claim a physical camera or live shoot.',
        cameraAngle: shot_type === 'Establishing shot' ? 'Slight high angle or Eye-level' : 'Eye-level',
        shotSize: shot_type,
        cameraMovement: movement,
        lensSuggestion: `${lensHint.name} (${lensHint.focalLengthMm}mm) — ${lensHint.useCase}`,
        composition: `Frame to serve objective: "${sanitizeText(visual_objective, 500)}". Keep primary subject clean in midground with period environmental context.`,
        lightingNotes: `Motivated natural light appropriate to: ${sanitizeText(scene_description, 400)}. Maintain directional shadow consistency.`,
        preferencesApplied: sanitizeText(camera_preferences ?? 'Standard documentary restraint (16:9 @ 24fps)', 400),
      });
    }
  );

  // 11. generate_audio_plan
  server.registerTool(
    'generate_audio_plan',
    {
      description:
        'Create a structured audio production plan (dialogue, narration, ambient bed, foley, music direction, mixing notes). Does not synthesize voice or mix audio.',
      inputSchema: generateAudioPlanInput,
    },
    async ({ scene_description, dialogue, environment, audio_preferences }) => {
      const safeguard = checkIslamicAndHistoricalSafeguards(`${scene_description}\n${dialogue ?? ''}`);
      if (safeguard.blocked) {
        return formatToolError(safeguard.blockReason ?? 'Blocked by HIWS safeguard.');
      }

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        note: 'Audio planning specification only — no audio synthesis, composition, or mixing is performed.',
        dialoguePlan: dialogue
          ? `Center-panned foreground voice; explicitly mark as dramatized reconstruction if non-verbatim. Draft lines length: ${dialogue.length} chars.`
          : 'No spoken character dialogue specified.',
        narrationPlan: 'Calm, clear, unhurried documentary narrator occupying primary priority (-3 to -6 dB relative reference).',
        ambientSound: `Continuous natural bed anchored to environment "${sanitizeText(environment, 300)}" (e.g., wind, distant water, muted courtyard air; no modern traffic or electrical hum).`,
        foley: `Tactile period props and movement matching: "${sanitizeText(scene_description, 300)}" (cloth rustle, footsteps on packed earth/stone, wooden/ceramic handling).`,
        musicDirection: 'Optional restrained modal acoustic bed labeled clearly as artistic interpretation, with intentional silence intervals during key narration.',
        mixingNotes: sanitizeText(audio_preferences ?? 'Voice clarity first; duck ambience & music subtly under narration; clean crossfades between cuts.', 500),
        warnings: safeguard.warnings,
      });
    }
  );

  // 12. run_historical_qa
  server.registerTool(
    'run_historical_qa',
    {
      description:
        'Audit scenes, historical claims, and character/environment profiles for anachronisms, unsupported claims, religious sensitivity risks, and continuity warnings.',
      inputSchema: runHistoricalQaInput,
    },
    async ({ project_context, scene_descriptions, historical_claims, character_profiles, environment_profiles, context }) => {
      const historicalConsistencyWarnings: string[] = [];
      const unsupportedClaims: string[] = [];
      const anachronismWarnings: string[] = [];
      const religiousSensitivityWarnings: string[] = [];
      const visualContinuityWarnings: string[] = [];
      const recommendedCorrections: string[] = [];

      const allText = [
        project_context ?? '',
        ...scene_descriptions,
        ...(historical_claims ?? []),
        ...(character_profiles ?? []),
        ...(environment_profiles ?? []),
        context?.projectOverview ?? '',
        context?.characterBible ?? '',
        context?.environmentBible ?? '',
      ].join('\n');

      const sg = checkIslamicAndHistoricalSafeguards(allText);
      if (sg.blocked) {
        religiousSensitivityWarnings.push(sg.blockReason ?? 'Prohibited visual depiction/quote request detected.');
        recommendedCorrections.push('Remove visual depiction or fabricated quote references to Prophet Muhammad ﷺ immediately.');
      }

      for (const w of sg.warnings) {
        if (w.toLowerCase().includes('anachronism')) {
          anachronismWarnings.push(w);
          recommendedCorrections.push('Replace modern terms/objects with period-verified materials and tools.');
        } else if (w.toLowerCase().includes('prophet') || w.toLowerCase().includes('hadith') || w.toLowerCase().includes('ijma')) {
          religiousSensitivityWarnings.push(w);
        } else {
          historicalConsistencyWarnings.push(w);
        }
      }

      // Flag scenes combining incompatible period labels
      const lower = allText.toLowerCase();
      if (lower.includes('hijaz') && lower.includes('ottoman')) {
        historicalConsistencyWarnings.push('Mixed period/region indicator: 7th-century Hijaz and Ottoman architecture appear in the same context.');
        recommendedCorrections.push('Separate scenes into distinct period profiles so Ottoman domes/minarets do not bleed into early Hijazi scenes.');
      }
      if (lower.includes('cordoba') && lower.includes('alhambra')) {
        historicalConsistencyWarnings.push('Mixed Andalusi centuries: 10th-c. Cordoba and 14th-c. Nasrid Granada appear together.');
        recommendedCorrections.push('Lock each scene explicitly to either Caliphal Cordoba (10th c.) or Nasrid Granada (14th c.).');
      }

      // Check claims lacking citation markers
      for (const cl of historical_claims ?? []) {
        if (!/\(|\bsource\b|\bcited\b|\bchronicle\b|\bal-/i.test(cl)) {
          unsupportedClaims.push(`Claim lacks visible source reference: "${cl.slice(0, 140)}"`);
        }
      }
      if (unsupportedClaims.length > 0) {
        recommendedCorrections.push('Attach verifiable primary/academic citations or label these statements as Unverified / Interpretation.');
      }

      // Continuity check across scene descriptions
      if (scene_descriptions.length >= 2 && (character_profiles?.length ?? 0) === 0 && !context?.characterBible) {
        visualContinuityWarnings.push('Multiple scenes supplied without a Character Bible or character profile constraints.');
        recommendedCorrections.push('Include a reusable Character Bible to keep costumes, palette, and proportions consistent across scenes.');
      }
      if (scene_descriptions.length >= 2 && (environment_profiles?.length ?? 0) === 0 && !context?.environmentBible) {
        visualContinuityWarnings.push('Multiple scenes supplied without an Environment Bible.');
        recommendedCorrections.push('Include an Environment Bible specifying architecture, materials, and key light direction.');
      }

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        scenesAudited: scene_descriptions.length,
        claimsAudited: (historical_claims ?? []).length,
        historicalConsistencyWarnings,
        unsupportedClaims,
        anachronismWarnings,
        religiousSensitivityWarnings,
        visualContinuityWarnings,
        recommendedCorrections,
        overallStatus:
          religiousSensitivityWarnings.length > 0 && sg.blocked
            ? 'BLOCKED'
            : anachronismWarnings.length > 0 || historicalConsistencyWarnings.length > 0 || unsupportedClaims.length > 0
              ? 'NEEDS REVIEW'
              : 'PASS WITH REMINDERS',
      });
    }
  );
}
