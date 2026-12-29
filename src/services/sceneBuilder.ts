/**
 * Pure, unit-testable domain helpers for Phase 5:
 * Scene Builder & Storyboard Engine.
 *
 * Strictly a local pre-production planning engine:
 * - Script analysis is 100% deterministic & rule-based (NO fake AI claims).
 * - Never fabricates historical quotations or renders videos/images.
 * - Enforces Islamic historical visual safeguards via checkIslamicVisualSafeguard.
 */

import type {
  ArchitectureProfileRecord,
  AudioTrackRecord,
  CharacterConsistencySheetRecord,
  CinematicPromptType,
  CostumeProfileRecord,
  HistoricalSourceRecord,
  ProductionProjectRecord,
  ProductionSceneRecord,
  SceneContinuityRecord,
  ScriptAnalysisReview,
  ShotRecord,
  StoryboardPanelRecord,
  VisualCharacterProfileRecord,
  VisualEnvironmentProfileRecord,
} from '../types/models';
import { checkIslamicVisualSafeguard, type SafeguardCheckResult } from './visualProduction';
import { buildSafeCsv } from './historicalResearch';

const TRANSITION_RE = /\b(CUT TO|FADE IN|FADE OUT|DISSOLVE TO|SMASH CUT|MATCH CUT|EXT\.|INT\.|CHAPTER\s+\d+|SCENE\s+\d+|\[TRANSITION[^\]]*\])/i;
const EVENT_RE = /\b(?:(?:Battle of|Treaty of|Founding of|Migration to|Siege of|Conquest of|Fall of|Construction of|Opening of|Council of)\s+[A-Z][\w'-]*(?:\s+[A-Z][\w'-]*){0,3}|Translation Movement|Hijrah(?:\s+to\s+[A-Z][\w'-]*)?)/g;

function estimateSpokenSeconds(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (words === 0) return 0;
  // Measured documentary narration pace (~130 words per minute ≈ 2.17 wps)
  return Math.max(1, Math.round(words / 2.17));
}

/**
 * Rule-based deterministic script analyzer (zero LLM / AI calls).
 * Extracts candidate characters, locations, historical events, narration,
 * dialogue, transitions, estimated scene count, and estimated duration.
 */
export function analyzeScriptRuleBased(rawText: string): {
  analysis: ScriptAnalysisReview;
  warnings: string[];
  safeguard: SafeguardCheckResult;
} {
  const text = rawText.trim();
  const lines = text.split(/\r?\n/);

  const characters = new Set<string>();
  const locations = new Set<string>();
  const historicalEvents = new Set<string>();
  const narrationLines: string[] = [];
  const dialogueLines: string[] = [];
  const transitions: string[] = [];
  let explicitSceneHeaders = 0;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Scene headings (e.g. INT. KARKH COURTYARD - DAY, ## Scene 1: ..., SCENE 1)
    if (/^(?:#{1,3}\s*(?:scene|chapter)\b|(?:INT|EXT|INT\.?\/EXT)\.?\s+|SCENE\s+\d+)/i.test(line)) {
      explicitSceneHeaders += 1;
      const cleanedLoc = line
        .replace(/^#{1,3}\s*/g, '')
        .replace(/^(?:INT|EXT|INT\.?\/EXT)\.?\s*/i, '')
        .replace(/\s*[-–—]\s*(?:DAY|NIGHT|DAWN|DUSK|MORNING|AFTERNOON|EVENING|SUNSET|SUNRISE).*$/i, '')
        .trim();
      if (cleanedLoc.length >= 2 && cleanedLoc.length <= 120) {
        locations.add(cleanedLoc);
      }
      if (TRANSITION_RE.test(line)) transitions.push(line);
      continue;
    }

    if (TRANSITION_RE.test(line)) {
      transitions.push(line);
    }

    // Narration cues
    if (/^(?:NARRATOR|NARRATION|VO|VOICEOVER)\s*:/i.test(line)) {
      narrationLines.push(line.replace(/^(?:NARRATOR|NARRATION|VO|VOICEOVER)\s*:\s*/i, '').trim());
      continue;
    }

    // Character dialogue cues: e.g. COPYIST: ... or Merchant (calm): ...
    const dialogueMatch = line.match(/^([A-Z][A-Za-z0-9\s.'-]{1,32}?)(?:\s*\([^)]{1,32}\))?\s*:\s*(.+)$/);
    if (dialogueMatch) {
      const speaker = dialogueMatch[1].trim();
      const spoken = dialogueMatch[2].trim();
      if (!/^(?:NOTE|SFX|SOUND|MUSIC|LOCATION|TIME|WEATHER|CAMERA|PERIOD|TRANSITION)$/i.test(speaker)) {
        characters.add(speaker);
        dialogueLines.push(`${speaker}: ${spoken}`);
        continue;
      }
    }

    // Plain narrative paragraph defaults to narration
    if (line.length > 24 && !line.startsWith('[')) {
      narrationLines.push(line);
    }
  }

  for (const match of text.matchAll(EVENT_RE)) {
    historicalEvents.add(match[0].trim());
  }

  const estimatedSceneCount =
    explicitSceneHeaders > 0
      ? explicitSceneHeaders
      : Math.max(text ? 1 : 0, Math.ceil((narrationLines.length + dialogueLines.length) / 4));

  const spokenText = [...narrationLines, ...dialogueLines].join(' ');
  const estimatedDurationSec = estimateSpokenSeconds(spokenText) + Math.max(0, estimatedSceneCount - 1) * 3;

  const warnings: string[] = [];
  if (!text) {
    warnings.push('Script is empty — paste or import Markdown/TXT text to run rule-based analysis.');
  } else {
    warnings.push('Rule-based analysis only (no AI model connected). Review and correct extracted items manually.');
  }
  if (explicitSceneHeaders === 0 && text.length > 0) {
    warnings.push('No explicit scene headers (INT./EXT./SCENE/## Scene) found — scene count was estimated from paragraph length.');
  }

  const safeguard = checkIslamicVisualSafeguard(text);
  if (safeguard.blocked) {
    warnings.unshift(safeguard.message);
  }

  return {
    analysis: {
      characters: [...characters],
      locations: [...locations],
      historicalEvents: [...historicalEvents],
      narrationLines,
      dialogueLines,
      transitions,
      estimatedSceneCount,
      estimatedDurationSec,
      analyzedAt: new Date().toISOString(),
    },
    warnings,
    safeguard,
  };
}

export interface ProjectDurationSummary {
  sceneTotals: Record<string, { shotSumSec: number; effectiveSec: number; shotCount: number; mismatch: boolean }>;
  totalEstimatedSec: number;
  totalShotSec: number;
  warnings: string[];
}

/**
 * Calculates scene and project durations dynamically from actual shot durations
 * (falling back to the scene's manual estimate only when a scene has zero shots).
 */
export function computeProjectDurations(
  scenes: ProductionSceneRecord[],
  shots: ShotRecord[],
  targetDurationSec: number
): ProjectDurationSummary {
  const sceneTotals: ProjectDurationSummary['sceneTotals'] = {};
  const warnings: string[] = [];
  let totalEstimatedSec = 0;
  let totalShotSec = 0;

  for (const scene of scenes) {
    const scShots = shots.filter((sh) => sh.sceneId === scene.id);
    const shotSumSec = scShots.reduce((acc, s) => acc + Math.max(0, s.durationSec), 0);
    const zeroShots = scShots.filter((s) => s.durationSec <= 0);
    if (zeroShots.length > 0) {
      warnings.push(`Scene ${scene.sceneNumber} ("${scene.title}") has ${zeroShots.length} shot(s) with 0s duration.`);
    }
    const effectiveSec = scShots.length > 0 ? shotSumSec : Math.max(0, scene.estimatedDurationSec);
    const mismatch = scShots.length > 0 && scene.estimatedDurationSec > 0 && Math.abs(shotSumSec - scene.estimatedDurationSec) > 5;
    if (mismatch) {
      warnings.push(
        `Scene ${scene.sceneNumber} manual estimate (${scene.estimatedDurationSec}s) differs from sum of shots (${shotSumSec}s).`
      );
    }
    if (effectiveSec <= 0) {
      warnings.push(`Scene ${scene.sceneNumber} ("${scene.title}") has 0s duration.`);
    }
    sceneTotals[scene.id] = { shotSumSec, effectiveSec, shotCount: scShots.length, mismatch };
    totalEstimatedSec += effectiveSec;
    totalShotSec += shotSumSec;
  }

  if (targetDurationSec > 0 && totalEstimatedSec > 0) {
    const diff = totalEstimatedSec - targetDurationSec;
    if (Math.abs(diff) > Math.max(15, targetDurationSec * 0.15)) {
      warnings.push(
        diff > 0
          ? `Project total (${formatDurationMmSs(totalEstimatedSec)}) exceeds target duration (${formatDurationMmSs(targetDurationSec)}) by ${formatDurationMmSs(diff)}.`
          : `Project total (${formatDurationMmSs(totalEstimatedSec)}) is under target duration (${formatDurationMmSs(targetDurationSec)}) by ${formatDurationMmSs(Math.abs(diff))}.`
      );
    }
  }

  return { sceneTotals, totalEstimatedSec, totalShotSec, warnings };
}

export function formatDurationMmSs(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export interface ContinuityWarningItem {
  id: string;
  sceneId: string;
  sceneNumber: number;
  category: 'costume' | 'character' | 'environment' | 'timeline' | 'lighting' | 'linked-update';
  message: string;
  overrideNote?: string;
}

/**
 * Rule-based continuity checker across ordered scenes, shots, and linked Phase 3/4 profiles.
 * Never silently overwrites user specs — surfaces explicit warnings & update notices.
 */
export function evaluateSceneContinuity(input: {
  projectPeriod: string;
  scenes: ProductionSceneRecord[];
  shots: ShotRecord[];
  continuityRecords: SceneContinuityRecord[];
  characters: VisualCharacterProfileRecord[];
  costumes: CostumeProfileRecord[];
  architecture: ArchitectureProfileRecord[];
  environments: VisualEnvironmentProfileRecord[];
  sources: HistoricalSourceRecord[];
}): ContinuityWarningItem[] {
  const sorted = [...input.scenes].sort((a, b) => a.sceneNumber - b.sceneNumber);
  const bySceneCont = new Map(input.continuityRecords.map((c) => [c.sceneId, c]));
  const charMap = new Map(input.characters.map((c) => [c.id, c]));
  const costMap = new Map(input.costumes.map((c) => [c.id, c]));
  const archMap = new Map(input.architecture.map((a) => [a.id, a]));
  const envMap = new Map(input.environments.map((e) => [e.id, e]));
  const srcMap = new Map(input.sources.map((s) => [s.id, s]));

  const warnings: ContinuityWarningItem[] = [];

  const pushWarning = (
    scene: ProductionSceneRecord,
    id: string,
    category: ContinuityWarningItem['category'],
    message: string
  ) => {
    const rec = bySceneCont.get(scene.id);
    const overrideNote = rec?.warningOverrides?.[id]?.trim() || undefined;
    warnings.push({ id, sceneId: scene.id, sceneNumber: scene.sceneNumber, category, message, overrideNote });
  };

  for (let i = 0; i < sorted.length; i++) {
    const sc = sorted[i];
    const cont = bySceneCont.get(sc.id);
    const scShots = input.shots.filter((sh) => sh.sceneId === sc.id);

    // 1. Timeline / historical period consistency vs project
    if (
      input.projectPeriod.trim() &&
      sc.period.trim() &&
      sc.period.trim().toLowerCase() !== input.projectPeriod.trim().toLowerCase() &&
      !sc.transitionNote.trim()
    ) {
      pushWarning(
        sc,
        `${sc.id}-period-mismatch`,
        'timeline',
        `Scene ${sc.sceneNumber} period ("${sc.period}") differs from project period ("${input.projectPeriod}") without a transition note.`
      );
    }

    // 2. Character appears in shot subject without being assigned to the scene
    const assignedText = `${sc.charactersText} ${sc.linkedCharacterIds.map((id) => charMap.get(id)?.name ?? '').join(' ')}`.toLowerCase();
    for (const ch of input.characters) {
      const chName = ch.name.toLowerCase();
      if (!chName) continue;
      const inShot = scShots.some((sh) => sh.subject.toLowerCase().includes(chName) || sh.dialogueOrNarration.toLowerCase().includes(chName));
      if (inShot && !assignedText.includes(chName)) {
        pushWarning(
          sc,
          `${sc.id}-unassigned-${ch.id}`,
          'character',
          `Character "${ch.name}" appears in a shot inside Scene ${sc.sceneNumber} without being assigned to the scene.`
        );
      }
    }

    // 3. Cross-scene transitions: costume, environment, time of day, weather
    if (i > 0) {
      const prev = sorted[i - 1];
      const prevCont = bySceneCont.get(prev.id);
      const hasTransition = Boolean(sc.transitionNote.trim() || prevCont?.nextSceneBeginning.trim() || cont?.previousSceneEnding.trim());

      const prevCostume = (prevCont?.costumeState || prev.linkedCostumeIds.join(',')).trim();
      const curCostume = (cont?.costumeState || sc.linkedCostumeIds.join(',')).trim();
      if (prevCostume && curCostume && prevCostume !== curCostume && !hasTransition) {
        pushWarning(
          sc,
          `${sc.id}-costume-jump`,
          'costume',
          `Scene ${sc.sceneNumber} costume state changed from Scene ${prev.sceneNumber} without a transition/continuity note.`
        );
      }

      const prevEnv = (prev.location || prev.environmentText).trim().toLowerCase();
      const curEnv = (sc.location || sc.environmentText).trim().toLowerCase();
      if (prevEnv && curEnv && prevEnv !== curEnv && !hasTransition) {
        pushWarning(
          sc,
          `${sc.id}-env-jump`,
          'environment',
          `Environment changed from "${prev.location || 'previous'}" to "${sc.location || 'current'}" without a transition note.`
        );
      }

      if (prev.timeOfDay.trim() && sc.timeOfDay.trim() && prev.timeOfDay.trim().toLowerCase() !== sc.timeOfDay.trim().toLowerCase() && !hasTransition) {
        pushWarning(
          sc,
          `${sc.id}-time-jump`,
          'lighting',
          `Time of day shifted from "${prev.timeOfDay}" to "${sc.timeOfDay}" without a transition note.`
        );
      }
    }

    // 4. Detect updates in linked Phase 3 / Phase 4 profiles (never silently overwrite!)
    const snap = sc.linkedSnapshots;
    for (const id of sc.linkedCharacterIds) {
      const ch = charMap.get(id);
      if (ch && snap.characterUpdatedAt[id] && ch.updatedAt > snap.characterUpdatedAt[id]) {
        pushWarning(sc, `${sc.id}-upd-char-${id}`, 'linked-update', `Linked Character "${ch.name}" was updated after linking. Review before refreshing snapshot.`);
      }
    }
    for (const id of sc.linkedCostumeIds) {
      const co = costMap.get(id);
      if (co && snap.costumeUpdatedAt[id] && co.updatedAt > snap.costumeUpdatedAt[id]) {
        pushWarning(sc, `${sc.id}-upd-cost-${id}`, 'linked-update', `Linked Costume "${co.name}" was updated after linking. Review before refreshing snapshot.`);
      }
    }
    for (const id of sc.linkedArchitectureIds) {
      const ar = archMap.get(id);
      if (ar && snap.architectureUpdatedAt[id] && ar.updatedAt > snap.architectureUpdatedAt[id]) {
        pushWarning(sc, `${sc.id}-upd-arch-${id}`, 'linked-update', `Linked Architecture "${ar.name}" was updated after linking.`);
      }
    }
    for (const id of sc.linkedEnvironmentIds) {
      const ev = envMap.get(id);
      if (ev && snap.environmentUpdatedAt[id] && ev.updatedAt > snap.environmentUpdatedAt[id]) {
        pushWarning(sc, `${sc.id}-upd-env-${id}`, 'linked-update', `Linked Environment "${ev.name}" was updated after linking.`);
      }
    }
    for (const id of sc.linkedKnowledgeSourceIds) {
      const sr = srcMap.get(id);
      if (sr && snap.knowledgeUpdatedAt[id] && sr.updatedAt > snap.knowledgeUpdatedAt[id]) {
        pushWarning(sc, `${sc.id}-upd-src-${id}`, 'linked-update', `Linked Historical Source "${sr.title}" was updated after linking.`);
      }
    }
  }

  return warnings;
}

export interface CinematicPromptInput {
  promptType: CinematicPromptType;
  project: ProductionProjectRecord;
  scene: ProductionSceneRecord;
  shot?: ShotRecord;
  characters?: VisualCharacterProfileRecord[];
  sheets?: CharacterConsistencySheetRecord[];
  costumes?: CostumeProfileRecord[];
  environments?: VisualEnvironmentProfileRecord[];
  continuity?: SceneContinuityRecord;
}

export interface CinematicPromptSections {
  historicalContext: string;
  characterIdentity: string;
  costume: string;
  environment: string;
  action: string;
  camera: string;
  lens: string;
  lighting: string;
  composition: string;
  motion: string;
  visualStyle: string;
  continuityConstraints: string;
  negativeInstructions: string;
}

export function buildCinematicScenePrompt(input: CinematicPromptInput): {
  sections: CinematicPromptSections;
  compiledText: string;
  safeguard: SafeguardCheckResult;
} {
  const { promptType, project, scene, shot, characters = [], sheets = [], costumes = [], environments = [], continuity } = input;

  const historicalContext = `Project: ${project.title} (${project.category}). Era: ${scene.period || project.historicalPeriod}. Region: ${project.region || 'Unspecified'}. Location: ${scene.location || 'Unspecified'}. Prompt Type: ${promptType}. Aspect Ratio: ${project.aspectRatio}.`;

  const charParts = characters.map((c) => {
    const sh = sheets.find((s) => s.characterId === c.id);
    return `${c.name} (${c.characterCode}, ${c.role}): ${sh?.appearanceRules || c.generalAppearance}. Palette: ${sh?.colorPalette || c.colorPalette}.`;
  });
  const characterIdentity = charParts.length > 0 ? charParts.join(' ') : scene.charactersText || 'No named characters assigned (environmental or anonymous background framing).';

  const costumeParts = costumes.map((co) => `${co.name}: ${co.material}, ${co.fabric}, ${co.color}, ${co.garmentLayers}, ${co.headwear}, ${co.footwear}.`);
  const costume = costumeParts.length > 0 ? costumeParts.join(' ') : continuity?.costumeState || 'Period-authentic matte natural garments (linen, wool, cotton, stitched leather).';

  const envParts = environments.map((e) => `${e.name} (${e.environmentKind}, ${e.geography}): ${e.streets} ${e.buildings} ${e.atmosphere}`);
  const environment = envParts.length > 0 ? envParts.join(' ') : `${scene.location}. ${scene.environmentText}`.trim() || 'Period-authentic historical setting.';

  const action = shot?.action || scene.action || 'Contemplative measured historical movement appropriate to documentary storytelling.';
  const camera = shot ? `${shot.shotType}, ${shot.cameraAngle || 'Eye-level'} angle, ${shot.cameraMovement} movement.` : 'Balanced documentary establishing framing, eye-level perspective.';
  const lens = shot?.lensSuggestion || (promptType === 'Establishing shot' ? '24mm wide architectural lens' : '35–50mm natural documentary lens');
  const lighting = [shot?.lighting, scene.lightingSummary, scene.timeOfDay, scene.weather].filter(Boolean).join('; ') || 'Natural period daylight or warm oil-lamp glow.';
  const composition = shot?.composition || 'Clear foreground-midground-background separation with respectful human scale and breathing room.';
  const motion =
    promptType === '2.5D animation shot'
      ? 'Gentle multi-layer parallax drift (slow sky/horizon, steady midground architecture, subtle ambient cloth/dust motion).'
      : promptType === '3D animation shot'
        ? `Smooth ${shot?.cameraMovement || 'slow dolly'} camera glide with physically plausible ambient motion.`
        : shot?.cameraMovement && shot.cameraMovement !== 'Static'
          ? `Controlled ${shot.cameraMovement.toLowerCase()} camera movement.`
          : 'Subtle natural atmospheric motion; locked frame.';

  const visualStyle = `${project.visualStyle || 'Historical documentary realism'} (rendering style only — distinct from historical evidence classification). Target: ${project.resolutionTarget || '4K'} @ ${project.frameRate || '24 fps'}.`;

  const continuityConstraints = [
    continuity?.characterAppearance && `Appearance: ${continuity.characterAppearance}`,
    continuity?.propsState && `Props: ${continuity.propsState}`,
    continuity?.previousSceneEnding && `From previous scene: ${continuity.previousSceneEnding}`,
    scene.continuityNotes,
  ]
    .filter(Boolean)
    .join(' ') || 'Maintain consistent wardrobe, props, palette, lighting direction, and character proportions from adjacent shots.';

  const negativeInstructions = [
    'No visual depiction of Prophet Muhammad ﷺ.',
    'No fabricated historical quotations or inscriptions.',
    'No modern buildings, vehicles, asphalt, power lines, plastic, zippers, denim, sunglasses, LED/neon lighting, or synthetic glossy surfaces.',
    'No anachronistic mixing of centuries or dynasties.',
  ].join(' ');

  const sections: CinematicPromptSections = {
    historicalContext,
    characterIdentity,
    costume,
    environment,
    action,
    camera,
    lens,
    lighting,
    composition,
    motion,
    visualStyle,
    continuityConstraints,
    negativeInstructions,
  };

  const compiledText = [
    `### Historical Context\n${sections.historicalContext}`,
    `### Character Identity\n${sections.characterIdentity}`,
    `### Costume\n${sections.costume}`,
    `### Environment\n${sections.environment}`,
    `### Action\n${sections.action}`,
    `### Camera\n${sections.camera}`,
    `### Lens\n${sections.lens}`,
    `### Lighting\n${sections.lighting}`,
    `### Composition\n${sections.composition}`,
    `### Motion\n${sections.motion}`,
    `### Visual Style\n${sections.visualStyle}`,
    `### Continuity Constraints\n${sections.continuityConstraints}`,
    `### Negative Instructions\n${sections.negativeInstructions}`,
  ].join('\n\n');

  const safeguard = checkIslamicVisualSafeguard(`${characterIdentity} ${action} ${scene.title} ${scene.dialogue} ${scene.narration}`);

  return { sections, compiledText, safeguard };
}

/* ========================= Exporters ========================= */

export function exportSceneBreakdownMarkdown(
  project: ProductionProjectRecord,
  scenes: ProductionSceneRecord[],
  shots: ShotRecord[]
): string {
  const sorted = [...scenes].sort((a, b) => a.sceneNumber - b.sceneNumber);
  const lines = [
    `# Scene Breakdown: ${project.title}`,
    '',
    `- **Category**: ${project.category}`,
    `- **Period**: ${project.historicalPeriod}`,
    `- **Region**: ${project.region}`,
    `- **Aspect Ratio**: ${project.aspectRatio} | **FPS**: ${project.frameRate} | **Target**: ${project.resolutionTarget}`,
    `- **Status**: ${project.status}`,
    '',
    '> Pre-production planning document only — no video or animation has been rendered.',
    '',
  ];
  for (const sc of sorted) {
    const scShots = shots.filter((s) => s.sceneId === sc.id).sort((a, b) => a.shotNumber - b.shotNumber);
    const totalShot = scShots.reduce((a, b) => a + b.durationSec, 0);
    lines.push(
      `## Scene ${sc.sceneNumber}: ${sc.title} (\`${sc.sceneCode}\`)`,
      `- **Location / Time / Weather**: ${sc.location || '—'} · ${sc.timeOfDay || '—'} · ${sc.weather || '—'}`,
      `- **Duration**: ${scShots.length > 0 ? totalShot : sc.estimatedDurationSec}s (${scShots.length} shots)`,
      `- **Characters**: ${sc.charactersText || '—'}`,
      `- **Action**: ${sc.action || '—'}`,
      `- **Dialogue**: ${sc.dialogue || '—'}`,
      `- **Narration**: ${sc.narration || '—'}`,
      `- **Audio / Music**: ${sc.soundEffects || '—'} | ${sc.musicDirection || '—'}`,
      `- **Continuity Notes**: ${sc.continuityNotes || '—'}`,
      ''
    );
  }
  return lines.join('\n');
}

export function exportShotListCsv(
  scenes: ProductionSceneRecord[],
  shots: ShotRecord[]
): string {
  const sceneMap = new Map(scenes.map((s) => [s.id, s]));
  const headers = [
    'Scene #',
    'Scene Title',
    'Shot #',
    'Shot Code',
    'Shot Type',
    'Camera Angle',
    'Movement',
    'Lens',
    'Subject',
    'Duration (s)',
    'Transition',
    'Lighting',
    'Audio Cues',
  ];
  const rows = [...shots]
    .sort((a, b) => {
      const sa = sceneMap.get(a.sceneId)?.sceneNumber ?? 999;
      const sb = sceneMap.get(b.sceneId)?.sceneNumber ?? 999;
      return sa !== sb ? sa - sb : a.shotNumber - b.shotNumber;
    })
    .map((sh) => {
      const sc = sceneMap.get(sh.sceneId);
      return [
        String(sc?.sceneNumber ?? ''),
        sc?.title ?? '',
        String(sh.shotNumber),
        sh.shotCode,
        sh.shotType,
        sh.cameraAngle,
        sh.cameraMovement,
        sh.lensSuggestion,
        sh.subject,
        String(sh.durationSec),
        sh.transition,
        sh.lighting,
        sh.audioCues,
      ];
    });
  return buildSafeCsv(headers, rows);
}

export function exportStoryboardMarkdown(
  project: ProductionProjectRecord,
  panels: StoryboardPanelRecord[]
): string {
  const sorted = [...panels].sort((a, b) => a.panelOrder - b.panelOrder);
  const lines = [
    `# Storyboard Document: ${project.title}`,
    '',
    '> Editable storyboard text specifications & frame placeholders — no images generated in-app.',
    '',
  ];
  for (const p of sorted) {
    lines.push(
      `## Panel ${p.panelOrder} — Scene ${p.sceneNumberLabel} / Shot ${p.shotNumberLabel} (${p.durationSec}s)`,
      `- **Frame Description**: ${p.frameDescription || '—'}`,
      `- **Composition**: ${p.composition || '—'}`,
      `- **Character Position**: ${p.characterPosition || '—'}`,
      `- **Camera Angle**: ${p.cameraAngle || '—'}`,
      `- **Movement Notes**: ${p.movementNotes || '—'}`,
      `- **Lighting**: ${p.lighting || '—'}`,
      `- **Dialogue / Cue**: ${p.dialogue || '—'}`,
      ''
    );
  }
  return lines.join('\n');
}

export function exportCompleteProductionPackageMarkdown(pkg: {
  project: ProductionProjectRecord;
  scenes: ProductionSceneRecord[];
  shots: ShotRecord[];
  panels: StoryboardPanelRecord[];
  tracks: AudioTrackRecord[];
  continuityWarnings: ContinuityWarningItem[];
}): string {
  const dur = computeProjectDurations(pkg.scenes, pkg.shots, pkg.project.targetDurationSec);
  return [
    `# Complete Production Package: ${pkg.project.title}`,
    '',
    `> Exported: ${new Date().toISOString()}`,
    `> Pre-production package only — NO video, audio, or images have been rendered.`,
    `> Total Estimated Duration: ${formatDurationMmSs(dur.totalEstimatedSec)} (${dur.totalEstimatedSec}s)`,
    '',
    exportSceneBreakdownMarkdown(pkg.project, pkg.scenes, pkg.shots),
    '---',
    '',
    exportStoryboardMarkdown(pkg.project, pkg.panels),
    '---',
    '',
    `## Audio, Dialogue & Narration Tracks (${pkg.tracks.length})`,
    ...pkg.tracks.map(
      (t) =>
        `- **[${t.trackType}] ${t.speaker || 'Cue'}** (${t.estimatedDurationSec}s${t.isDramatized ? ', Dramatized/Reconstructed' : ''}): ${t.text}`
    ),
    '',
    `## Continuity Status (${pkg.continuityWarnings.length} notes/warnings)`,
    ...(pkg.continuityWarnings.length === 0
      ? ['- No active continuity warnings.']
      : pkg.continuityWarnings.map(
          (w) =>
            `- [${w.overrideNote ? 'OVERRIDDEN' : w.category.toUpperCase()}] Scene ${w.sceneNumber}: ${w.message}${w.overrideNote ? ` (Override: ${w.overrideNote})` : ''}`
        )),
  ].join('\n');
}

export function snapshotForScene(
  ids: {
    characters: string[];
    costumes: string[];
    architecture: string[];
    environments: string[];
    sources: string[];
  },
  catalogs: {
    characters: VisualCharacterProfileRecord[];
    costumes: CostumeProfileRecord[];
    architecture: ArchitectureProfileRecord[];
    environments: VisualEnvironmentProfileRecord[];
    sources: HistoricalSourceRecord[];
  }
) {
  const mapUpdated = <T extends { id: string; updatedAt: string }>(arr: T[], sel: string[]) => {
    const out: Record<string, string> = {};
    for (const id of sel) {
      const hit = arr.find((x) => x.id === id);
      if (hit) out[id] = hit.updatedAt;
    }
    return out;
  };
  return {
    characterUpdatedAt: mapUpdated(catalogs.characters, ids.characters),
    costumeUpdatedAt: mapUpdated(catalogs.costumes, ids.costumes),
    architectureUpdatedAt: mapUpdated(catalogs.architecture, ids.architecture),
    environmentUpdatedAt: mapUpdated(catalogs.environments, ids.environments),
    knowledgeUpdatedAt: mapUpdated(catalogs.sources, ids.sources),
  };
}
