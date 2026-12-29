/**
 * Pure, unit-testable domain logic for Phase 6:
 * Cinematography & Audio Production Engine.
 *
 * Strictly a pre-production planning and prompt engineering module:
 * - Does NOT render footage, synthesize voices, compose music, or mix audio.
 * - Flags modern instrument anachronisms and missing scene/shot production data.
 * - Enforces Islamic visual safeguards (never depicts Prophet Muhammad ﷺ).
 */

import type {
  AudioMixPlanRecord,
  AudioPlanRecord,
  AudioPlanType,
  CameraPlanRecord,
  CinemaAudioPromptType,
  CinematicLookRecord,
  LensPresetRecord,
  LightingPlanRecord,
  MusicDirectionRecord,
  ProductionProjectRecord,
  ProductionSceneRecord,
  ShotRecord,
  SoundLibraryAssetRecord,
  VoiceProfileRecord,
} from '../types/models';
import { checkIslamicVisualSafeguard, type SafeguardCheckResult } from './visualProduction';

const MODERN_INSTRUMENT_PATTERNS = [
  'synthesizer',
  'synth pad',
  'electric guitar',
  'bass guitar',
  'drum kit',
  'drum machine',
  '808',
  'piano',
  'saxophone',
  'electronic beat',
  'cello section',
  'modern orchestra',
  'brass band',
];

export interface InstrumentAnachronismCheck {
  flagged: string[];
  message: string;
}

/**
 * Warns when modern instruments are specified for pre-modern historical eras.
 */
export function detectModernInstrumentAnachronism(
  instrumentation: string,
  historicalPeriodLabel: string,
  isArtisticInterpretation: boolean
): InstrumentAnachronismCheck {
  const lower = instrumentation.toLowerCase();
  const periodLower = historicalPeriodLabel.toLowerCase();
  const isModernEra = /\b(20th|21st|modern|contemporary|19\d{2}|20\d{2})\b/.test(periodLower);
  if (isModernEra) return { flagged: [], message: '' };

  const flagged = MODERN_INSTRUMENT_PATTERNS.filter((term) => lower.includes(term));
  if (flagged.length === 0) return { flagged: [], message: '' };

  const label = isArtisticInterpretation
    ? `Marked as artistic interpretation — note anachronistic instruments for "${historicalPeriodLabel}": ${flagged.join(', ')}.`
    : `Potential historical anachronism for "${historicalPeriodLabel}": ${flagged.join(', ')}. Mark as artistic interpretation or replace with period-attested options.`;
  return { flagged, message: label };
}

export interface AudioTimelineSummary {
  totalSpanSec: number;
  byTypeSec: Record<AudioPlanType, number>;
  silenceSec: number;
  overrunWarnings: string[];
}

export function computeAudioTimelineSummary(
  audioPlans: AudioPlanRecord[],
  sceneEffectiveDurations: Record<string, number>
): AudioTimelineSummary {
  const byTypeSec: Record<AudioPlanType, number> = {
    Dialogue: 0,
    Narration: 0,
    'Ambient sound': 0,
    Foley: 0,
    'Sound effects': 0,
    Music: 0,
    Silence: 0,
  };
  let totalSpanSec = 0;
  const overrunWarnings: string[] = [];

  for (const plan of audioPlans) {
    byTypeSec[plan.type] = (byTypeSec[plan.type] ?? 0) + plan.durationSec;
    const end = plan.startPositionSec + plan.durationSec;
    if (end > totalSpanSec) totalSpanSec = end;
    const sceneDur = sceneEffectiveDurations[plan.sceneId];
    if (typeof sceneDur === 'number' && sceneDur > 0 && end > sceneDur + 0.5) {
      overrunWarnings.push(
        `Track "${plan.trackName}" ends at ${end.toFixed(1)}s, exceeding ${plan.sceneReference || 'scene'} duration (${sceneDur}s).`
      );
    }
  }

  return {
    totalSpanSec,
    byTypeSec,
    silenceSec: byTypeSec.Silence,
    overrunWarnings,
  };
}

export interface CinemaAudioWarning {
  id: string;
  severity: 'warn' | 'info';
  scope: 'scene' | 'shot' | 'audio' | 'music' | 'mix';
  targetLabel: string;
  message: string;
}

export function getCinemaAudioIntegrationWarnings(params: {
  scenes: ProductionSceneRecord[];
  shots: ShotRecord[];
  cameraPlans: CameraPlanRecord[];
  lightingPlans: LightingPlanRecord[];
  audioPlans: AudioPlanRecord[];
  voiceProfiles: VoiceProfileRecord[];
  musicDirections: MusicDirectionRecord[];
  audioMixPlans: AudioMixPlanRecord[];
}): CinemaAudioWarning[] {
  const { scenes, shots, cameraPlans, lightingPlans, audioPlans, voiceProfiles, musicDirections, audioMixPlans } = params;
  const warnings: CinemaAudioWarning[] = [];

  for (const scene of scenes) {
    const scLabel = `Scene ${scene.sceneNumber} (${scene.sceneCode})`;
    const hasLighting = lightingPlans.some((l) => l.sceneId === scene.id);
    const hasAudio = audioPlans.some((a) => a.sceneId === scene.id);
    if (!hasLighting) {
      warnings.push({
        id: `missing-light-${scene.id}`,
        severity: 'warn',
        scope: 'scene',
        targetLabel: scLabel,
        message: 'No lighting setup assigned to this scene.',
      });
    }
    if (!hasAudio) {
      warnings.push({
        id: `missing-audio-${scene.id}`,
        severity: 'warn',
        scope: 'scene',
        targetLabel: scLabel,
        message: 'No audio plan tracks assigned to this scene.',
      });
    }
  }

  for (const shot of shots) {
    const hasCam = cameraPlans.some((c) => c.shotId === shot.id);
    if (!hasCam) {
      warnings.push({
        id: `missing-cam-${shot.id}`,
        severity: 'warn',
        scope: 'shot',
        targetLabel: `Shot ${shot.shotCode}`,
        message: 'Missing linked Camera Plan (position, lens, angle, DOF).',
      });
    }
  }

  const voiceIds = new Set(voiceProfiles.map((v) => v.id));
  for (const plan of audioPlans) {
    if ((plan.type === 'Dialogue' || plan.type === 'Narration') && (!plan.voiceProfileId || !voiceIds.has(plan.voiceProfileId))) {
      warnings.push({
        id: `missing-voice-${plan.id}`,
        severity: 'info',
        scope: 'audio',
        targetLabel: plan.trackName,
        message: `${plan.type} track is not linked to a Voice Profile for continuity.`,
      });
    }
  }

  for (const music of musicDirections) {
    const check = detectModernInstrumentAnachronism(
      music.instrumentation,
      music.historicalPeriodLabel,
      music.isArtisticInterpretation
    );
    if (check.flagged.length > 0 && !music.isArtisticInterpretation) {
      warnings.push({
        id: `anachronism-music-${music.id}`,
        severity: 'warn',
        scope: 'music',
        targetLabel: music.title,
        message: check.message,
      });
    }
  }

  if (scenes.length > 0 && audioMixPlans.length === 0) {
    warnings.push({
      id: 'missing-mix-plan',
      severity: 'info',
      scope: 'mix',
      targetLabel: 'Project Mix',
      message: 'No Audio Mixing Plan defined yet for level priority and ducking.',
    });
  }

  return warnings;
}

export function buildAudioMixSpecification(
  mix: AudioMixPlanRecord,
  audioPlans: AudioPlanRecord[],
  projectTitle: string
): string {
  const counts = audioPlans.reduce<Record<string, number>>((acc, p) => {
    acc[p.type] = (acc[p.type] ?? 0) + 1;
    return acc;
  }, {});
  const trackSummary = Object.entries(counts)
    .map(([k, v]) => `- ${k}: ${v} cue${v === 1 ? '' : 's'}`)
    .join('\n');

  return [
    `# Audio Mixing Specification — ${mix.title}`,
    `Project: ${projectTitle}`,
    `Note: Pre-production mixing guide only (no audio rendering/mixing performed in HIWS).`,
    '',
    '## Priority & Balance Targets',
    `- Dialogue Priority: ${mix.dialoguePriority || 'Lead clarity (-6 dBFS peak target)'}`,
    `- Narration Priority: ${mix.narrationPriority || 'Lead intelligible foreground (-6 to -8 dBFS)'}`,
    `- Ambience Bed Level: ${mix.ambienceLevel || 'Low warm bed (-24 to -30 dBFS)'}`,
    `- SFX / Foley Level: ${mix.sfxLevel || 'Natural accent (-14 to -20 dBFS)'}`,
    `- Music Level: ${mix.musicLevel || 'Restrained underscore (-22 to -28 dBFS beneath voice)'}`,
    '',
    '## Fades, Crossfades & Ducking',
    `- Fade In: ${mix.fadeInSec}s | Fade Out: ${mix.fadeOutSec}s`,
    `- Crossfade Notes: ${mix.crossfadeNotes || 'Smooth 1–2s ambience crossfades across scene transitions.'}`,
    `- Ducking Notes: ${mix.duckingNotes || 'Duck music and dense market ambience 4–6 dB during narration/dialogue.'}`,
    `- Stereo / Spatial Notes: ${mix.spatialNotes || 'Anchor narration/dialogue dead center; pan environment beds wide.'}`,
    '',
    '## Assigned Audio Cue Inventory',
    trackSummary || '- No audio cues assigned yet.',
  ].join('\n');
}

export interface CinemaAudioPromptContext {
  project: ProductionProjectRecord;
  scene: ProductionSceneRecord;
  shot?: ShotRecord;
  cameraPlan?: CameraPlanRecord;
  lensPreset?: LensPresetRecord;
  lightingPlan?: LightingPlanRecord;
  lookPreset?: CinematicLookRecord;
  audioPlans: AudioPlanRecord[];
  voiceProfiles: VoiceProfileRecord[];
  musicDirection?: MusicDirectionRecord;
  audioMixPlan?: AudioMixPlanRecord;
}

export function buildCinemaAudioPrompt(
  promptType: CinemaAudioPromptType,
  ctx: CinemaAudioPromptContext
): { prompt: string; safeguard: SafeguardCheckResult } {
  const { project, scene, shot, cameraPlan, lensPreset, lightingPlan, lookPreset, audioPlans, voiceProfiles, musicDirection, audioMixPlan } = ctx;

  const camBlock = cameraPlan
    ? [
        `Angle: ${cameraPlan.cameraAngle} | Shot Size: ${cameraPlan.shotSize} | Movement: ${cameraPlan.cameraMovement}`,
        `Position: ${cameraPlan.cameraPosition || 'Balanced vantage'} | Height: ${cameraPlan.cameraHeight || 'Eye height'} | Distance: ${cameraPlan.cameraDistance || 'Medium'}`,
        `Lens: ${lensPreset ? `${lensPreset.name} (${lensPreset.focalLengthMm}mm, ${lensPreset.depthOfFieldBehavior})` : shot?.lensSuggestion || '35mm documentary reference'}`,
        `Focus: ${cameraPlan.focusPoint || 'Primary historical subject'} | DOF: ${cameraPlan.depthOfField || 'Natural'} | Direction: ${cameraPlan.cameraDirection || 'Forward'}`,
        `Composition: ${cameraPlan.composition || shot?.composition || 'Grounded rule-of-thirds historical framing'}`,
        `Format: ${cameraPlan.aspectRatio} @ ${cameraPlan.frameRate} | Shutter: ${cameraPlan.shutterStyle || '180-degree natural motion blur'}`,
      ].join('\n')
    : `Angle: ${shot?.cameraAngle || 'Eye-level'} | Shot Size: ${shot?.shotType || 'Establishing shot'} | Movement: ${shot?.cameraMovement || 'Static'}\nLens: ${lensPreset ? `${lensPreset.name} (${lensPreset.focalLengthMm}mm)` : shot?.lensSuggestion || '35mm documentary reference'}`;

  const lightBlock = lightingPlan
    ? [
        `Type: ${lightingPlan.lightingType}${lookPreset ? ` | Look: ${lookPreset.name}` : ''}`,
        `Key: ${lightingPlan.keyLight || 'Motivated historical source'} | Fill: ${lightingPlan.fillLight || 'Soft bounced ambient'} | Backlight: ${lightingPlan.backlight || 'Subtle separation'}`,
        `Direction: ${lightingPlan.lightDirection || 'Side-lit'} | Intensity: ${lightingPlan.lightIntensity || 'Natural contrast'} | Color Temp: ${lightingPlan.colorTemperature || 'Warm historical daylight'}`,
        `Shadows: ${lightingPlan.shadowCharacteristics || 'Soft textured shadows'} | Ambient: ${lightingPlan.ambientLight || 'Environment bounce'} | Atmosphere: ${lightingPlan.atmosphere || 'Light dust haze'}`,
      ].join('\n')
    : `Lighting: ${shot?.lighting || scene.lightingSummary || 'Natural historically motivated daylight'}${lookPreset ? ` | Look: ${lookPreset.name}` : ''}`;

  const soundLines = audioPlans.length
    ? audioPlans.map((a) => `- [${a.type}] ${a.trackName} (${a.startPositionSec}s–${a.startPositionSec + a.durationSec}s, ${a.volumePriority}, ${a.spatialPosition}): ${a.description}`)
    : [`- Ambient bed: ${scene.soundEffects || 'Period-appropriate quiet environmental ambience'}`];

  const voiceLines = voiceProfiles.length
    ? voiceProfiles.map((v) => `- ${v.voiceIdentity} (${v.language}, ${v.accent}): ${v.tone}, ${v.speakingPace}, ${v.emotionalDelivery}. Pronunciation: ${v.pronunciationNotes || 'Verify Arabic/historical transliteration.'}${v.isDramatized ? ' [DRAMATIZED — not a verbatim quote]' : ''}`)
    : ['- Measured documentary voiceover; avoid fabricated historical quotes.'];

  const musicBlock = musicDirection
    ? [
        `Title: ${musicDirection.title} | Mood: ${musicDirection.mood} | Tempo: ${musicDirection.tempo} | Intensity: ${musicDirection.intensity}`,
        `Instrumentation: ${musicDirection.instrumentation} | Cultural Context: ${musicDirection.culturalContext}`,
        `Timing: ${musicDirection.sceneTiming} | Silence Intervals: ${musicDirection.silenceIntervals || 'Allow natural ambience breathing room'}`,
        `Historical Status: ${musicDirection.isArtisticInterpretation ? 'Marked as Artistic Interpretation' : 'Period-informed direction'} — ${musicDirection.historicalNotes || 'No unverified modern claims.'}`,
      ].join('\n')
    : `Music: ${scene.musicDirection || 'Minimal restrained underscore or silence during reflective beats.'}`;

  const header = `### Prompt Type: ${promptType}\nProject: ${project.title} | Era: ${project.historicalPeriod} | Scene ${scene.sceneNumber}: ${scene.title}${shot ? ` | Shot ${shot.shotCode}` : ''}\n`;
  const guardrails = [
    '### Historical & Islamic Visual Safeguards',
    '- No visual depiction of Prophet Muhammad ﷺ.',
    '- Do not invent the physical appearance or fictional quotes of Prophet Muhammad ﷺ.',
    '- Pre-production prompt specification only (no fake rendering or audio synthesis claimed).',
  ].join('\n');

  let body = '';
  switch (promptType) {
    case 'Cinematic camera shot':
      body = `### Camera Plan\n${camBlock}\n\n### Scene Context\nLocation: ${scene.location} | Time: ${scene.timeOfDay}\nAction: ${shot?.action || scene.action}`;
      break;
    case 'Lighting setup':
      body = `### Lighting & Look Specification\n${lightBlock}\n\n### Look Guidance\n${lookPreset ? `${lookPreset.description} | Palette: ${lookPreset.paletteBias} | Contrast: ${lookPreset.contrastStyle}` : 'Natural historical color grading with restrained saturation.'}`;
      break;
    case 'Character movement':
      body = `### Character Movement & Blocking\nSubjects: ${scene.charactersText || 'Anonymous period inhabitants'}\nSubject Movement: ${cameraPlan?.subjectMovement || shot?.action || scene.action}\nCamera Tracking: ${cameraPlan?.cameraMovement || shot?.cameraMovement || 'Static'} (${cameraPlan?.cameraDirection || 'Observational'})\nContinuity: ${scene.continuityNotes || 'Maintain posture and costume continuity.'}`;
      break;
    case 'Environmental movement':
      body = `### Environmental Movement\nEnvironment: ${scene.environmentText || scene.location}\nWeather & Atmosphere: ${scene.weather} | ${lightingPlan?.atmosphere || 'Subtle air motion'}\nNatural Motion: Drifting linen awnings, palm leaves or dust motes catching ${lightingPlan?.lightDirection || 'low side light'}, gentle canal/water surface motion as historically appropriate.`;
      break;
    case 'Soundscape':
      body = `### Soundscape Plan (No Audio Rendered)\n${soundLines.join('\n')}\n\n### Mix Notes\n${audioMixPlan ? `${audioMixPlan.spatialNotes} | Ducking: ${audioMixPlan.duckingNotes}` : 'Keep voice intelligible above ambient bed; honor silence beats.'}`;
      break;
    case 'Voice direction':
      body = `### Voice Direction Profiles (No Voice Synthesized)\n${voiceLines.join('\n')}\n\n### Script Context\n${shot?.dialogueOrNarration || scene.narration || scene.dialogue || 'Insert verified narration or marked dramatized line.'}`;
      break;
    case 'Music direction':
      body = `### Music Direction (No Music Composed/Rendered)\n${musicBlock}`;
      break;
    case 'Complete audiovisual scene':
      body = [
        `### Historical & Environmental Context`,
        `Era: ${scene.period || project.historicalPeriod} | Location: ${scene.location} | Time: ${scene.timeOfDay} | Weather: ${scene.weather}`,
        `Environment: ${scene.environmentText}`,
        '',
        '### Camera & Optical Plan',
        camBlock,
        '',
        '### Lighting & Look',
        lightBlock,
        '',
        '### Action & Movement',
        `Subject: ${shot?.subject || scene.charactersText} | Action: ${shot?.action || scene.action} | Subject Motion: ${cameraPlan?.subjectMovement || 'Measured historical pacing'}`,
        '',
        '### Soundscape',
        soundLines.join('\n'),
        '',
        '### Voice Direction',
        voiceLines.join('\n'),
        '',
        '### Music Direction',
        musicBlock,
        '',
        '### Mix Priority',
        audioMixPlan ? `${audioMixPlan.dialoguePriority} | ${audioMixPlan.narrationPriority} | Ambience: ${audioMixPlan.ambienceLevel} | Music: ${audioMixPlan.musicLevel}` : 'Voice foreground, warm quiet ambience bed, restrained music.',
      ].join('\n');
      break;
  }

  const prompt = `${header}\n${body}\n\n${guardrails}`;
  const safeguard = checkIslamicVisualSafeguard(prompt);
  return { prompt, safeguard };
}

export function exportCinemaAudioPackageMarkdown(params: {
  project: ProductionProjectRecord;
  scenes: ProductionSceneRecord[];
  cameraPlans: CameraPlanRecord[];
  lensPresets: LensPresetRecord[];
  lightingPlans: LightingPlanRecord[];
  cinematicLooks: CinematicLookRecord[];
  audioPlans: AudioPlanRecord[];
  soundLibrary: SoundLibraryAssetRecord[];
  voiceProfiles: VoiceProfileRecord[];
  musicDirections: MusicDirectionRecord[];
  audioMixPlans: AudioMixPlanRecord[];
}): string {
  const { project, cameraPlans, lensPresets, lightingPlans, cinematicLooks, audioPlans, soundLibrary, voiceProfiles, musicDirections, audioMixPlans } = params;
  return [
    `# HIWS Cinematography & Audio Production Package — ${project.title}`,
    `Period: ${project.historicalPeriod} | Region: ${project.region} | Format: ${project.aspectRatio} @ ${project.frameRate}`,
    `> Pre-production planning document only. HIWS does not render footage, synthesize voices, compose finished music, or mix audio.`,
    '',
    `## Camera Plans (${cameraPlans.length})`,
    ...cameraPlans.map((c) => `- **${c.title}** — ${c.shotSize}, ${c.cameraAngle}, ${c.cameraMovement}, ${c.aspectRatio} @ ${c.frameRate} | Focus: ${c.focusPoint}`),
    '',
    `## Lens & Optical Presets (${lensPresets.length})`,
    ...lensPresets.map((l) => `- **${l.name}** (${l.focalLengthMm}mm) — ${l.fieldOfView} | Use: ${l.suggestedUseCases}`),
    '',
    `## Lighting Plans (${lightingPlans.length})`,
    ...lightingPlans.map((l) => `- **${l.title}** — ${l.lightingType} | Key: ${l.keyLight} | Temp: ${l.colorTemperature} | Atmosphere: ${l.atmosphere}`),
    '',
    `## Cinematic Looks (${cinematicLooks.length})`,
    ...cinematicLooks.map((lk) => `- **${lk.name}** — ${lk.description} (Palette: ${lk.paletteBias})`),
    '',
    `## Audio Plans (${audioPlans.length})`,
    ...audioPlans.map((a) => `- [${a.type}] **${a.trackName}** (${a.startPositionSec}s + ${a.durationSec}s, ${a.volumePriority}, ${a.spatialPosition}) — ${a.description}`),
    '',
    `## Sound Library References (${soundLibrary.length})`,
    ...soundLibrary.map((s) => `- [${s.category}] **${s.name}** — Ref: ${s.assetReference || '(none)'} | ${s.description}`),
    '',
    `## Voice Profiles (${voiceProfiles.length})`,
    ...voiceProfiles.map((v) => `- **${v.voiceIdentity}** (${v.language}, ${v.accent}) — ${v.tone}, ${v.speakingPace}${v.isDramatized ? ' [Dramatized]' : ''}`),
    '',
    `## Music Directions (${musicDirections.length})`,
    ...musicDirections.map((m) => `- **${m.title}** — ${m.mood}, ${m.tempo} | Instruments: ${m.instrumentation}${m.isArtisticInterpretation ? ' [Artistic Interpretation]' : ''}`),
    '',
    `## Audio Mix Plans (${audioMixPlans.length})`,
    ...audioMixPlans.map((mx) => `### ${mx.title}\n${mx.editableSpecText || buildAudioMixSpecification(mx, audioPlans, project.title)}`),
  ].join('\n');
}
