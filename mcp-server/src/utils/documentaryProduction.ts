/**
 * Advanced Documentary World-Building, Scene/Shot Generation, Cinematography,
 * Animation, Lighting, Audio, Editing & Quality Control Engine.
 *
 * Pure deterministic TypeScript with zero `node:*` imports (Cloudflare Workers compatible).
 * Explicitly distinguishes 2D/2.5D parallax simulation from true 3D production.
 * Never renders MP4/audio/image files or fabricates completed media assets.
 */
import { resolveLanguagePolicy, type LanguagePolicyResult } from './languagePolicy';
import { checkIslamicAndHistoricalSafeguards, sanitizeText } from './safeguards';
import {
  analyzeDocumentaryScript,
  buildStoryStructure,
  countWords,
  extractHistoricalClaims,
  splitParagraphs,
  type AspectRatio,
  type ProductionMode,
} from './scriptIntelligence';

export const DOCUMENTARY_SCHEMA_VERSION = '2.0.0';

/* ── Character & Environment Bibles ── */

export interface CharacterBibleEntry {
  character_id: string;
  name_or_role: string;
  historical_period: string;
  is_anonymous_archetype: boolean;
  silhouette_and_proportions: string;
  wardrobe_lock: string;
  color_palette_hex: string[];
  signature_props: string[];
  facial_expression_range: string[];
  body_language_notes: string;
  reference_sheet_spec: {
    views: string[];
    backdrop: string;
    aspectRatio: AspectRatio;
    notes: string;
  };
  continuity_rules: string[];
  safeguard_status: 'SAFE' | 'SYMBOLIC_ONLY' | 'BLOCKED';
}

export interface EnvironmentBibleEntry {
  location_id: string;
  name: string;
  period: string;
  region: string;
  geography_and_terrain: string;
  architecture_and_materials: string;
  day_night_states: string[];
  weather_continuity_rules: string[];
  ambient_props: string[];
  evidence_status: 'Archaeological Evidence' | 'Scholarly Interpretation' | 'Artistic Reconstruction';
  symbolic_storytelling_option: string;
  negative_constraints: string[];
}

export function createCharacterBible(input: {
  characters: Array<{
    nameOrRole: string;
    period?: string;
    roleContext?: string;
    appearanceNotes?: string;
    costumeNotes?: string;
  }>;
  period: string;
  styleMode?: string;
  aspectRatio?: AspectRatio;
}): {
  schema_version: string;
  period: string;
  style_mode: string;
  characters: CharacterBibleEntry[];
  warnings: string[];
  blocked: boolean;
  blockReason?: string;
} {
  const aspectRatio: AspectRatio = input.aspectRatio ?? '16:9';
  const combined = input.characters
    .map((c) => `${c.nameOrRole} ${c.roleContext ?? ''} ${c.appearanceNotes ?? ''} ${c.costumeNotes ?? ''}`)
    .join('\n');
  const sg = checkIslamicAndHistoricalSafeguards(combined);
  if (sg.blocked) {
    return {
      schema_version: DOCUMENTARY_SCHEMA_VERSION,
      period: sanitizeText(input.period, 140),
      style_mode: sanitizeText(input.styleMode ?? 'Stylized Historical Realism', 120),
      characters: [],
      warnings: sg.warnings,
      blocked: true,
      blockReason: sg.blockReason,
    };
  }

  const palettes = [
    ['#C8B598', '#3B4A5E', '#6B4423', '#D9A441'],
    ['#A89F91', '#4E5D4E', '#7A3E2E', '#E3C89A'],
    ['#D2C7B4', '#2C3539', '#8B6914', '#5A6D7C'],
    ['#BFA98E', '#5D3A3A', '#3D4C41', '#D4AF37'],
  ];

  const entries: CharacterBibleEntry[] = input.characters.map((c, idx) => {
    const cleanName = sanitizeText(c.nameOrRole, 120);
    const id = `CHAR-${String(idx + 1).padStart(2, '0')}`;
    const lower = `${cleanName} ${c.roleContext ?? ''}`.toLowerCase();
    const mentionsProphetOrSacred = /\b(prophet|muhammad|rasul|messenger|নবী|রাসূল)\b/i.test(lower);

    return {
      character_id: id,
      name_or_role: cleanName,
      historical_period: sanitizeText(c.period ?? input.period, 140),
      is_anonymous_archetype: true,
      silhouette_and_proportions: mentionsProphetOrSacred
        ? 'NO HUMAN DEPICTION ALLOWED — use symbolic light/architecture/empty courtyard framing only.'
        : 'Grounded documentary proportions (7.5-head natural build); distinct shoulder/turban/cloak silhouette readable at wide shot scale.',
      wardrobe_lock: mentionsProphetOrSacred
        ? 'N/A — symbolic storytelling only.'
        : sanitizeText(
            c.costumeNotes ??
              `Period-attested natural fiber tunic, outer mantle, leather footwear, and headgear matched strictly to ${input.period}.`,
            400
          ),
      color_palette_hex: palettes[idx % palettes.length],
      signature_props: [
        c.roleContext?.toLowerCase().includes('scholar') || lower.includes('scholar') || lower.includes('পণ্ডিত')
          ? 'Reed qalam pen, inkwell, rag-paper or parchment quire'
          : lower.includes('merchant') || lower.includes('বণিক')
            ? 'Woven saddlebag, brass balance scale, clay seal jar'
            : lower.includes('judge') || lower.includes('qadi') || lower.includes('বিচারক')
              ? 'Wooden writing board, leather document satchel, carved staff'
              : 'Period-matched linen satchel or utility belt pouch',
      ],
      facial_expression_range: ['Neutral attentive', 'Quiet reflection', 'Measured concern', 'Calm resolve', 'Subtle warmth'],
      body_language_notes:
        'Restrained documentary posture: measured hand gestures, steady eye-line, realistic weight shift before walking or turning.',
      reference_sheet_spec: {
        views: ['Front neutral', 'Three-quarter left', 'Side profile', 'Rear silhouette', '3-expression micro-row'],
        backdrop: 'Flat neutral warm-gray stone (#D8D3CA) with soft ambient occlusion',
        aspectRatio,
        notes:
          'Generate 1 Master Anchor reference image first before animating shots. Apply the Wardrobe Rule in I2V prompts: never re-describe locked clothing details during motion generation.',
      },
      continuity_rules: [
        `Lock ${id} wardrobe hex palette across all scenes unless explicit story time-jump occurs.`,
        'Preserve facial age, beard/scarf framing, and signature prop placement on left/right side across adjacent cuts.',
        'Do not swap headwear, outer cloak color, or footwear between interior and exterior cuts.',
      ],
      safeguard_status: mentionsProphetOrSacred ? 'SYMBOLIC_ONLY' : 'SAFE',
    };
  });

  return {
    schema_version: DOCUMENTARY_SCHEMA_VERSION,
    period: sanitizeText(input.period, 140),
    style_mode: sanitizeText(input.styleMode ?? 'Stylized Historical Realism', 120),
    characters: entries,
    warnings: [
      ...sg.warnings,
      'Master reference specifications only — no images or 3D models have been generated.',
    ],
    blocked: false,
  };
}

export function createEnvironmentBible(input: {
  locations: Array<{
    name: string;
    geography?: string;
    architecture?: string;
    weather?: string;
    evidenceNotes?: string;
  }>;
  period: string;
  region: string;
}): {
  schema_version: string;
  period: string;
  region: string;
  environments: EnvironmentBibleEntry[];
  warnings: string[];
  blocked: boolean;
  blockReason?: string;
} {
  const combined = input.locations
    .map((l) => `${l.name} ${l.geography ?? ''} ${l.architecture ?? ''}`)
    .join('\n');
  const sg = checkIslamicAndHistoricalSafeguards(combined);
  if (sg.blocked) {
    return {
      schema_version: DOCUMENTARY_SCHEMA_VERSION,
      period: sanitizeText(input.period, 140),
      region: sanitizeText(input.region, 140),
      environments: [],
      warnings: sg.warnings,
      blocked: true,
      blockReason: sg.blockReason,
    };
  }

  const environments: EnvironmentBibleEntry[] = input.locations.map((loc, idx) => ({
    location_id: `LOC-${String(idx + 1).padStart(2, '0')}`,
    name: sanitizeText(loc.name, 140),
    period: sanitizeText(input.period, 140),
    region: sanitizeText(input.region, 140),
    geography_and_terrain: sanitizeText(
      loc.geography ?? `Period-appropriate terrain, horizon silhouette, and natural vegetation for ${input.region}.`,
      500
    ),
    architecture_and_materials: sanitizeText(
      loc.architecture ??
        `Century-locked masonry (sun-dried/kiln brick, limestone, gypsum plaster, timber beams) strictly matching ${input.period}. Speculative upper elevations marked Artistic Reconstruction.`,
      600
    ),
    day_night_states: ['Early morning cool haze (6200K)', 'High midday diffused bounce (5400K)', 'Golden hour raking light (3400K)', 'Night oil-lamp & moonlight contrast (2400K / 7500K)'],
    weather_continuity_rules: [
      `Default weather state: ${sanitizeText(loc.weather ?? 'Clear arid light with fine atmospheric dust', 160)}.`,
      'Maintain consistent wind direction (awnings, dust, foliage) across contiguous shots.',
      'Keep wet/dry ground reflections identical across cuts unless an explicit rain/storm beat occurs.',
    ],
    ambient_props: ['Woven linen awnings', 'Terracotta water jars', 'Carved timber doors', 'Clay/brass oil lamps', 'Packed earth or worn stone paving'],
    evidence_status: loc.evidenceNotes?.trim() ? 'Scholarly Interpretation' : 'Artistic Reconstruction',
    symbolic_storytelling_option:
      'Use sunlit colonnade shadows, dust shafts across empty prayer mats/desks, flowing water channels, or calligraphic stone textures whenever direct human depiction is inappropriate.',
    negative_constraints: [
      'No modern asphalt, concrete skyscrapers, steel poles, electric streetlights, neon signs, plastic crates, or power lines.',
      'No mixing Ottoman domes, Nasrid stucco, and early Hijazi mud-brick in the same location.',
    ],
  }));

  return {
    schema_version: DOCUMENTARY_SCHEMA_VERSION,
    period: sanitizeText(input.period, 140),
    region: sanitizeText(input.region, 140),
    environments,
    warnings: [
      ...sg.warnings,
      'Explicitly label speculative architectural details as Artistic Reconstruction.',
    ],
    blocked: false,
  };
}

/* ── Advanced Scene & Shot Engine (All 28 Required Fields) ── */

export interface AdvancedShotSpec {
  shot_id: string;
  scene_id: string;
  shot_order: number;
  shot_type: string;
  estimated_duration_sec: number;
  purpose: string;
  camera_angle: string;
  camera_movement: string;
  lens_mm: number;
  depth_of_field: string;
  transition_out: string;
  production_mode_note: string;
  image_generation_prompt: string;
  video_generation_prompt: string;
  negative_prompt: string;
}

export interface AdvancedSceneSpec {
  // Legacy Phase 8 compatible aliases kept intact
  sceneNumber: number;
  sceneCode: string;
  description: string;
  characterAssignments: string[];
  estimatedDurationSec: number;
  visualStyle: string;
  historicalWarnings: string[];
  // Required 28 Advanced Documentary Scene fields
  scene_id: string;
  scene_title: string;
  narrative_purpose: string;
  script_segment: string;
  estimated_duration: number;
  location_id: string;
  character_ids: string[];
  environment_description: string;
  visual_style: string;
  production_mode: ProductionMode;
  aspect_ratio: AspectRatio;
  shot_sequence: AdvancedShotSpec[];
  camera_angle: string;
  camera_movement: string;
  lens_and_composition_guidance: string;
  lighting: string;
  weather_and_atmosphere: string;
  character_actions: string[];
  facial_expressions: string[];
  body_language: string;
  dialogue: string;
  narration: string;
  sound_effects: string[];
  ambient_audio: string;
  music_cue: string;
  transition: string;
  image_generation_prompt: string;
  video_generation_prompt: string;
  negative_prompt: string;
  continuity_requirements: string[];
  historical_evidence_refs: string[];
  quality_checks: string[];
}

export function buildAdvancedSceneBreakdown(input: {
  script: string;
  projectContext?: string;
  targetDurationSec?: number;
  visualStyle?: string;
  productionMode?: ProductionMode;
  aspectRatio?: AspectRatio;
  period?: string;
  characterBibleIds?: string[];
  environmentBibleIds?: string[];
}): {
  schema_version: string;
  production_mode: ProductionMode;
  production_mode_clarification: string;
  aspect_ratio: AspectRatio;
  output_language_policy?: LanguagePolicyResult;
  period: string;
  targetDurationSec: number;
  estimatedTotalSec: number;
  visualStyle: string;
  sceneCount: number;
  totalShotCount: number;
  scenes: AdvancedSceneSpec[];
  overallWarnings: string[];
  blocked: boolean;
  blockReason?: string;
} {
  const cleanScript = sanitizeText(input.script, 25_000);
  const analysis = analyzeDocumentaryScript({
    script: cleanScript,
    preferredStyle: input.productionMode ?? 'auto',
    aspectRatio: input.aspectRatio,
  });

  const combinedSg = checkIslamicAndHistoricalSafeguards(`${cleanScript}\n${input.projectContext ?? ''}`);
  if (combinedSg.blocked) {
    return {
      schema_version: DOCUMENTARY_SCHEMA_VERSION,
      production_mode: analysis.recommendedProductionMode,
      production_mode_clarification: '',
      aspect_ratio: analysis.aspectRatioRecommendation,
      period: sanitizeText(input.period ?? analysis.detectedPeriod, 140),
      targetDurationSec: input.targetDurationSec ?? analysis.estimatedReadingDurationSec,
      estimatedTotalSec: 0,
      visualStyle: sanitizeText(input.visualStyle ?? '2.5D illustrated historical realism', 200),
      sceneCount: 0,
      totalShotCount: 0,
      scenes: [],
      overallWarnings: combinedSg.warnings,
      blocked: true,
      blockReason: combinedSg.blockReason,
    };
  }

  const productionMode: ProductionMode = input.productionMode ?? analysis.recommendedProductionMode;
  const aspectRatio: AspectRatio = input.aspectRatio ?? analysis.aspectRatioRecommendation;
  const visualStyle = sanitizeText(input.visualStyle ?? '2.5D illustrated historical realism', 200);
  const period = sanitizeText(input.period ?? analysis.detectedPeriod, 140);
  const targetDurationSec = input.targetDurationSec ?? analysis.estimatedReadingDurationSec;

  const rawBlocks = splitParagraphs(cleanScript).filter((b) => b.length >= 10).slice(0, 20);
  const blocks = rawBlocks.length > 0 ? rawBlocks : [cleanScript];

  // Organic duration weighting based on word count (NEVER forced equal durations!)
  const wordCounts = blocks.map((b) => Math.max(4, countWords(b)));
  const totalWords = wordCounts.reduce((acc, w) => acc + w, 0);

  const storyRef = buildStoryStructure({ script: cleanScript, targetDurationSec });
  const claimsRef = extractHistoricalClaims({ script: cleanScript });

  const defaultNegatives =
    'modern clothing, smartphone, plastic, asphalt, neon light, electric lamp, wristwatch, skyscrapers, anachronistic Ottoman domes in early Hijaz, mixed historical centuries, visual depiction of Prophet Muhammad ﷺ, distorted hands, extra limbs, text artifacts, watermark';

  const modeClarification =
    productionMode === '2.5d-parallax'
      ? '2D/2.5D PARALLAX MODE: Uses layered painted/illustrated depth plates (sky, far massing, hero architecture, midground, foreground frame) simulating depth via camera drift — NOT true 3D polygon geometry.'
      : productionMode === 'realistic-3d'
        ? 'TRUE 3D ANIMATION MODE: Requires actual 3D scene geometry, skeletal/facial rigs, global illumination, volumetric shafts, and physical camera rigs (e.g., Blender / Unreal Engine).'
        : 'HYBRID MODE: Clearly separates 2.5D parallax plates (maps, manuscripts, calm backgrounds) from true 3D animation sequences (architectural flythroughs, dynamic lighting, crowd simulations).';

  const shotArchetypes = [
    { type: 'Establishing wide shot', angle: 'Slight high angle', lens: 24, dof: 'Deep focus (f/8)', move: 'Slow lateral reveal', weight: 0.32 },
    { type: 'Medium narrative shot', angle: 'Eye-level', lens: 50, dof: 'Moderate separation (f/4)', move: 'Restrained dolly-in', weight: 0.28 },
    { type: 'Close-up / Insert detail', angle: 'Eye-level or slight overhead', lens: 85, dof: 'Shallow focus (f/2)', move: 'Static observational hold or gentle rack focus', weight: 0.18 },
    { type: 'Reaction / Atmospheric beat', angle: 'Three-quarter profile', lens: 65, dof: 'Soft background falloff (f/2.8)', move: 'Subtle settle and hold', weight: 0.22 },
  ];

  const scenes: AdvancedSceneSpec[] = blocks.map((block, idx) => {
    const wc = wordCounts[idx];
    const sceneDuration = Math.max(5, Math.round((wc / totalWords) * targetDurationSec));
    const sceneId = `SC-${String(idx + 1).padStart(2, '0')}`;
    const localSg = checkIslamicAndHistoricalSafeguards(block);
    const speakerMatches = Array.from(block.matchAll(/^([A-Z][A-Za-z' ]{2,28}):/gm)).map((m) => m[1].trim());
    const uniqueChars = Array.from(new Set(speakerMatches));
    const hasDialogue = speakerMatches.length > 0 || /["“”][^"“”]{6,}["“”]/.test(block);
    const locationId = input.environmentBibleIds?.[idx % Math.max(1, input.environmentBibleIds.length)] ?? `LOC-${String((idx % Math.max(1, analysis.detectedLocations.length)) + 1).padStart(2, '0')}`;
    const charIds =
      input.characterBibleIds && input.characterBibleIds.length > 0
        ? input.characterBibleIds.slice(0, 3)
        : uniqueChars.length > 0
          ? uniqueChars.map((_, ci) => `CHAR-${String(ci + 1).padStart(2, '0')}`)
          : ['CHAR-01'];

    // Variable shot count driven by scene duration & narrative density (1–4 shots; never forced equal!)
    const shotCount = sceneDuration >= 24 || wc >= 65 ? 4 : sceneDuration >= 14 || wc >= 35 ? 3 : sceneDuration >= 8 ? 2 : 1;

    const sceneMood =
      idx === 0
        ? 'Hook & Grounding'
        : idx === blocks.length - 1
          ? 'Reflective Resolution'
          : storyRef.acts[Math.min(storyRef.acts.length - 1, Math.floor((idx / blocks.length) * storyRef.acts.length))]?.emotionalTarget ?? 'Contemplative Documentary';

    const timeOfDay =
      idx === 0
        ? 'Golden hour directional sunlight (3400K)'
        : idx % 3 === 1
          ? 'Midday warm diffused courtyard bounce (5400K)'
          : 'Dusk cool skylight fill (7000K) with brass oil-lamp key (2400K)';

    const weatherAtm =
      idx % 2 === 0
        ? 'Clear arid air with gentle floating dust motes and soft atmospheric perspective'
        : 'Dry mild breeze moving linen awnings and distant palm fronds';

    const scenePurpose =
      idx === 0
        ? 'Establish visual hook, century lock, and opening curiosity.'
        : idx === blocks.length - 1
          ? 'Deliver quiet historical takeaway and emotional resolution.'
          : hasDialogue
            ? 'Advance character interaction and ethical/historical stakes.'
            : 'Develop historical evidence, environment, and narrative progression.';

    const firstWords = block.replace(/^#+\s*/, '').split(/\s+/).slice(0, 7).join(' ');
    const sceneTitle = firstWords.length > 4 ? `${firstWords}${wc > 7 ? '…' : ''}` : `Scene ${idx + 1}`;

    const modeCameraNote =
      productionMode === '2.5d-parallax'
        ? '2.5D parallax: animate background (1x), architecture (1.6x), midground (2.2x), foreground (3x) layer drift; NO 3D mesh rotation.'
        : productionMode === 'realistic-3d'
          ? 'True 3D rig: physical camera spline with volumetric dust shader, real shadow frustum, and depth-of-field bokeh.'
          : idx === 0
            ? 'Hybrid (3D segment): architectural flythrough establishing geometry and lighting.'
            : 'Hybrid (2.5D segment): contemplative layered plate with subtle atmospheric drift.';

    const shots: AdvancedShotSpec[] = Array.from({ length: shotCount }, (_, si) => {
      const arch = shotArchetypes[Math.min(si, shotArchetypes.length - 1)];
      const sumW = shotArchetypes.slice(0, shotCount).reduce((a, b) => a + b.weight, 0);
      const rawShotDur = Math.max(3, Math.round((arch.weight / sumW) * sceneDuration));
      const shotId = `${sceneId}-SH-${String(si + 1).padStart(2, '0')}`;
      const framingNote =
        aspectRatio === '9:16'
          ? 'Vertical 9:16 composition, keep main subject in upper-center 60%, reserve bottom 20% clean for subtitles.'
          : aspectRatio === '1:1'
            ? 'Square 1:1 balanced center-weighted composition with generous breathing margin.'
            : 'Widescreen 16:9 cinematic thirds composition with leading architectural lines.';

      return {
        shot_id: shotId,
        scene_id: sceneId,
        shot_order: si + 1,
        shot_type: arch.type,
        estimated_duration_sec: rawShotDur,
        purpose: si === 0 ? scenePurpose : si === 1 ? 'Anchor human action and environment scale.' : si === 2 ? 'Reveal tactile historical prop or expression.' : 'Provide emotional breathing beat before transition.',
        camera_angle: arch.angle,
        camera_movement: arch.move,
        lens_mm: arch.lens,
        depth_of_field: arch.dof,
        transition_out: si === shotCount - 1 ? (idx === blocks.length - 1 ? 'Slow fade to black/silence' : 'Motivated L-cut or match cut') : 'Clean cut on motion',
        production_mode_note: modeCameraNote,
        image_generation_prompt: `${visualStyle}, ${period}, ${arch.type}, ${arch.angle}, ${arch.lens}mm lens feel, ${timeOfDay}, ${weatherAtm}. Subject: ${block.slice(0, 180).replace(/\n/g, ' ')}. ${framingNote} No modern elements.`,
        video_generation_prompt: `WARDROBE RULE (do not re-describe clothing): ${arch.move} over ${rawShotDur}s. Subtle natural breathing, slight cloth/awning drift, drifting dust motes, dignified restrained pacing. ${productionMode === 'realistic-3d' ? 'True 3D camera parallax & volumetric depth.' : 'Smooth 2.5D layered camera drift without warping.'}`,
        negative_prompt: defaultNegatives,
      };
    });

    // Balance shot durations exactly to sceneDuration
    const shotSum = shots.reduce((acc, sh) => acc + sh.estimated_duration_sec, 0);
    if (shots.length > 0 && shotSum !== sceneDuration) {
      shots[shots.length - 1].estimated_duration_sec = Math.max(2, shots[shots.length - 1].estimated_duration_sec + (sceneDuration - shotSum));
    }

    const matchingClaims = claimsRef.claims
      .filter((c) => block.toLowerCase().includes(c.statement.slice(0, 20).toLowerCase()))
      .map((c) => `${c.claimId} [${c.classification}]`);

    return {
      // Legacy Phase 8 compatible fields
      sceneNumber: idx + 1,
      sceneCode: sceneId,
      description: block.slice(0, 800),
      characterAssignments: uniqueChars.length > 0 ? uniqueChars : ['Anonymous period archetype / narrator'],
      estimatedDurationSec: sceneDuration,
      visualStyle,
      historicalWarnings: [
        ...localSg.warnings,
        ...(matchingClaims.length === 0 ? ['No explicit citation attached — verify historical details before final narration.'] : []),
      ],
      // Full 28+ advanced documentary fields
      scene_id: sceneId,
      scene_title: sceneTitle,
      narrative_purpose: scenePurpose,
      script_segment: block.slice(0, 1200),
      estimated_duration: sceneDuration,
      location_id: locationId,
      character_ids: charIds,
      environment_description: `${locationId} (${period}) — authentic regional masonry, textiles, and civic props with no anachronisms.`,
      visual_style: visualStyle,
      production_mode: productionMode,
      aspect_ratio: aspectRatio,
      shot_sequence: shots,
      camera_angle: shots[0].camera_angle,
      camera_movement: shots[0].camera_movement,
      lens_and_composition_guidance: `${shots[0].lens_mm}mm, ${shots[0].depth_of_field}; ${aspectRatio} safe margins.`,
      lighting: timeOfDay,
      weather_and_atmosphere: weatherAtm,
      character_actions: hasDialogue
        ? ['Measured speaking turn with restrained gesture', 'Subtle attentive listening reaction']
        : ['Unhurried observation of surroundings', 'Tactile interaction with period prop or manuscript'],
      facial_expressions: [sceneMood, 'Quiet attentive focus'],
      body_language: 'Dignified grounded posture; realistic weight shifts and eye-line continuity.',
      dialogue: hasDialogue ? `Dramatized reconstruction dialogue — confirm non-verbatim lines are clearly labeled.` : 'No spoken character dialogue in this scene.',
      narration: `Calm documentary voiceover (~${analysis.outputLanguagePolicy.targetWpm} WPM, ${analysis.outputLanguagePolicy.outputLanguageNames.join(' + ')}) covering ${wc} words (~${sceneDuration}s).`,
      sound_effects: ['Cloth rustle / robe movement', 'Footsteps on packed earth or stone', 'Subtle prop contact (parchment/wood/clay)'],
      ambient_audio: `Continuous ${locationId} room/exterior tone matched to ${weatherAtm}; zero modern traffic or electrical hum.`,
      music_cue: `Optional restrained ${sceneMood.toLowerCase()} modal/vocal-only bed ducked -14 dB beneath voice; pause briefly before key line.`,
      transition: idx === blocks.length - 1 ? 'Slow fade out to silence' : 'Motivated L-cut or match-cut into next scene',
      image_generation_prompt: shots[0].image_generation_prompt,
      video_generation_prompt: shots[0].video_generation_prompt,
      negative_prompt: defaultNegatives,
      continuity_requirements: [
        `Lock characters (${charIds.join(', ')}) to Character Bible palette and props.`,
        `Maintain ${locationId} lighting azimuth and weather state across all ${shots.length} shots.`,
      ],
      historical_evidence_refs:
        matchingClaims.length > 0 ? matchingClaims : ['Pending primary source check (treat visual reconstruction as Artistic Reconstruction)'],
      quality_checks: [
        'Islamic visual safeguard verified (no Prophet Muhammad ﷺ depiction).',
        `Production mode explicitly tagged: ${productionMode}.`,
        'Check anachronism negatives before final generation.',
      ],
    };
  });

  return {
    schema_version: DOCUMENTARY_SCHEMA_VERSION,
    production_mode: productionMode,
    production_mode_clarification: modeClarification,
    aspect_ratio: aspectRatio,
    output_language_policy: analysis.outputLanguagePolicy,
    period,
    targetDurationSec,
    estimatedTotalSec: scenes.reduce((acc, s) => acc + s.estimated_duration, 0),
    visualStyle,
    sceneCount: scenes.length,
    totalShotCount: scenes.reduce((acc, s) => acc + s.shot_sequence.length, 0),
    scenes,
    overallWarnings: [
      ...combinedSg.warnings,
      ...analysis.verificationWarnings,
      'Planning breakdown only — no images, audio, or MP4 videos are rendered.',
      'Mark any dramatized spoken dialogue clearly as Artistic Reconstruction.',
    ],
    blocked: false,
  };
}

/* ── Cinematography, Animation & Lighting Helpers ── */

export function buildCinematicCameraPlan(input: {
  sceneDescription: string;
  shotType?: string;
  productionMode?: ProductionMode;
  aspectRatio?: AspectRatio;
  emotionalGoal?: string;
}) {
  const mode: ProductionMode = input.productionMode ?? 'hybrid';
  const ratio: AspectRatio = input.aspectRatio ?? '16:9';
  const shot = input.shotType ?? 'Establishing wide shot';
  const lensMm = /extreme wide|establishing/i.test(shot)
    ? 24
    : /close-up|insert|macro/i.test(shot)
      ? 85
      : /wide/i.test(shot)
        ? 35
        : 50;

  return {
    schema_version: DOCUMENTARY_SCHEMA_VERSION,
    production_mode: mode,
    aspect_ratio: ratio,
    shot_type: shot,
    camera_angle: /establishing/i.test(shot) ? 'Slight high angle (15°–25°)' : 'Eye-level neutral',
    focal_length_mm: lensMm,
    depth_of_field: lensMm >= 85 ? 'Shallow DOF (f/2.0–f/2.8) isolating focal prop/expression' : lensMm <= 24 ? 'Deep architectural DOF (f/8)' : 'Balanced cinematic DOF (f/4)',
    camera_movement:
      mode === '2.5d-parallax'
        ? 'Restrained horizontal/push parallax drift (3%–6% scale over 6–10s) — simulated depth, NOT true 3D camera orbit.'
        : 'Motivated smooth dolly/crane track on physical 3D rig (ease-in/ease-out bezier curve).',
    continuity_axis: 'Maintain 180-degree screen direction axis across consecutive shots.',
    match_cut_opportunity: 'Align dominant architectural arch, lantern flame, or horizon line with outgoing frame for seamless cut.',
    framing_safe_zone:
      ratio === '9:16'
        ? 'Keep key action inside central 60% vertical band; reserve bottom 20% for word-by-word captions.'
        : ratio === '1:1'
          ? 'Center-weighted framing with 10% edge safety margin.'
          : 'Rule of thirds framing with balanced headroom and subtitle lower-third space.',
    emotional_motivation: sanitizeText(input.emotionalGoal ?? 'Contemplative historical immersion', 400),
    mode_distinction_note:
      mode === '2.5d-parallax'
        ? 'Explicitly 2D/2.5D parallax technique (layered plates).'
        : mode === 'realistic-3d'
          ? 'Explicitly true 3D production rig (polygon geometry + optical camera).'
          : 'Hybrid: specifies 2.5D plates for editorial holds and true 3D for spatial reveals.',
  };
}

export function buildAnimationInstructions(input: {
  sceneDescription: string;
  emotion?: string;
  crowdDensity?: 'none' | 'sparse' | 'moderate' | 'bustling';
  productionMode?: ProductionMode;
}) {
  const sg = checkIslamicAndHistoricalSafeguards(input.sceneDescription);
  if (sg.blocked) return { blocked: true, blockReason: sg.blockReason };

  const mode: ProductionMode = input.productionMode ?? 'hybrid';
  const density = input.crowdDensity ?? 'sparse';

  return {
    blocked: false,
    schema_version: DOCUMENTARY_SCHEMA_VERSION,
    production_mode: mode,
    character_acting: {
      emotional_tone: sanitizeText(input.emotion ?? 'Calm dignified focus', 200),
      anticipation_action_settle: '0.4s anticipation breath/glance → restrained primary gesture → 0.8s quiet settle.',
      facial_micro_expressions: ['Soft brow tension release', 'Deliberate blink cadence (every 3–5s)', 'Grounded eye-line target'],
      body_language: 'Natural center-of-gravity shift; relaxed shoulders; avoid exaggerated cartoon arcs.',
      secondary_motion: ['Sleeves and cloak hem lag 2–4 frames behind torso', 'Scarf/awning ripple driven by continuous wind vector'],
    },
    crowd_simulation: {
      density,
      instructions:
        density === 'none'
          ? 'Empty contemplative frame — focus on light, dust, and architectural scale.'
          : mode === 'realistic-3d'
            ? `True 3D crowd simulation (${density}): navmesh/path-following agents at varied walk speeds, grouped in pairs/traders so motion stays natural without cloning.`
            : `2.5D layered silhouettes (${density}): looping offset passersby on midground plane at reduced contrast so focal action stays dominant.`,
    },
    natural_environment_animation: [
      'Continuous slow wind drift on foliage, linen awnings, and banners',
      'Subtle dust motes floating through light shafts',
      'Gentle water ripple speculars for canals/courtyard fountains',
      'Occasional distant birds crossing sky horizon',
    ],
    wardrobe_rule_i2v_prompt:
      'Describe ONLY motion, expression, wind, dust, and camera movement — never re-describe locked costume colors or architecture.',
  };
}

export function buildLightingPlan(input: {
  location: string;
  timeOfDay?: string;
  weather?: string;
  mood?: string;
  productionMode?: ProductionMode;
}) {
  const mode: ProductionMode = input.productionMode ?? 'hybrid';
  const tod = (input.timeOfDay ?? 'golden hour').toLowerCase();
  const isNight = /night|dusk|evening|lamp|রাত|সন্ধ্যা/.test(tod);
  const isDawn = /dawn|morning|ভোর|সকাল/.test(tod);

  return {
    schema_version: DOCUMENTARY_SCHEMA_VERSION,
    production_mode: mode,
    location: sanitizeText(input.location, 180),
    time_of_day: sanitizeText(input.timeOfDay ?? 'Golden hour', 100),
    weather: sanitizeText(input.weather ?? 'Clear arid sky with soft dust haze', 160),
    key_light: isNight
      ? 'Warm practical olive-oil lamps / brass lanterns (2200–2500K) positioned low near characters.'
      : isDawn
        ? 'Low soft amber eastern sunlight (3200–3800K) casting long gentle shadows.'
        : 'Warm directional late-afternoon sun (3400–4000K) raking across textured masonry.',
    fill_and_rim: isNight
      ? 'Cool diffused moon/twilight skylight fill (7000–7800K) creating rich warm-vs-cool contrast.'
      : 'Open courtyard sky bounce fill keeping shadows readable and never crushed.',
    volumetric_and_atmosphere:
      mode === 'realistic-3d'
        ? 'True 3D volumetric haze shafts entering through archways/windows with animated particulate dust.'
        : '2.5D atmospheric gradient haze overlays separating sky, horizon, midground, and foreground.',
    color_palette_hex: isNight ? ['#1A2436', '#334663', '#D98E3A', '#F2C57C'] : isDawn ? ['#6F879E', '#C9A882', '#E8C38E', '#4F3C2C'] : ['#4E6170', '#C7A97C', '#E5BC7A', '#69492D'],
    continuity_lock: 'Keep sun/moon azimuth, shadow angle, and wet/dry ground speculars identical across all shots inside this scene.',
    prohibited_lighting: ['No neon', 'No electric LED tubes', 'No modern fluorescent hue', 'No harsh cyberpunk rim lights'],
  };
}

/* ── Audio, Music, Narration & Editing ── */

export function buildSoundscapePlan(input: {
  environment: string;
  sceneActions?: string[];
  weather?: string;
}) {
  return {
    schema_version: DOCUMENTARY_SCHEMA_VERSION,
    note: 'Sound design planning only — no audio assets synthesized or mixed.',
    environment: sanitizeText(input.environment, 200),
    ambient_bed: `Continuous period-plausible ${sanitizeText(input.environment, 120)} bed with ${sanitizeText(input.weather ?? 'gentle air', 100)} (-26 to -30 dB relative to narration).`,
    foley_cues: (input.sceneActions ?? ['Walking across stone/earth', 'Cloth rustle', 'Handling parchment/wood/clay']).map((a, i) => ({
      cue_id: `FOL-${String(i + 1).padStart(2, '0')}`,
      action: sanitizeText(a, 180),
      level_note: '-18 to -22 dB, tightly synced to movement',
    })),
    sfx_transitions: ['J-cut ambient room tone 1.0s before visual scene entry', 'Soft wind swell bridge across time-jumps'],
    silence_beats: ['0.4s–0.6s near-silence before pivotal historical statements or quotes'],
    loudness_target: '-14 LUFS (social 9:16/1:1) or -16 LUFS (long-form 16:9 documentary); True Peak <= -1.0 dBTP',
    prohibited_audio: ['No traffic rumble', 'No electrical hum', 'No airplanes', 'No digital sci-fi risers'],
  };
}

export function buildMusicDirection(input: {
  scenes: Array<{ scene_id: string; mood?: string }>;
  audioPolicy?: 'minimal-acoustic' | 'vocal-only' | 'ambient-drone' | 'no-music';
}) {
  const policy = input.audioPolicy ?? 'minimal-acoustic';
  return {
    schema_version: DOCUMENTARY_SCHEMA_VERSION,
    note: 'Musical direction spec only — no audio tracks composed or rendered.',
    audio_policy: policy,
    cues: input.scenes.map((sc, idx) => ({
      cue_id: `MUS-${String(idx + 1).padStart(2, '0')}`,
      scene_id: sc.scene_id,
      mood: sanitizeText(sc.mood ?? 'Contemplative historical inquiry', 140),
      instrumentation:
        policy === 'no-music'
          ? 'Silence / pure environmental ambience only'
          : policy === 'vocal-only'
            ? 'Soft wordless vocal hum / restrained resonant drone (no instruments)'
            : policy === 'ambient-drone'
              ? 'Warm low organic pad with gentle breathing texture'
              : 'Minimal modal acoustic bed (subtle oud/ney/frame drum texture labeled artistic scoring)',
      tempo_bpm: policy === 'no-music' ? 0 : idx === 0 ? 72 : idx === input.scenes.length - 1 ? 62 : 76,
      ducking_under_voice_db: -14,
      entry_exit: idx === 0 ? 'Fade in 1.5s after opening breath' : idx === input.scenes.length - 1 ? 'Resolve gently then fade to silence 2.0s before end card' : 'Smooth crossfade at scene transition',
    })),
    silence_zones: ['Drop music entirely during solemn religious references or primary scripture quotations.'],
  };
}

const BENGALI_PRONUNCIATION_GLOSSARY: Array<{ pattern: RegExp; term: string; spokenGuide: string; note: string }> = [
  { pattern: /মুহাম্মদ|muhammad|ﷺ/i, term: 'মুহাম্মদ ﷺ', spokenGuide: 'মু-হাম-মাদ সাল-লাল-লা-হু আ-লাই-হি ওয়া সাল-লাম', note: 'সম্মানসূচক দরূদ শান্ত ও ধীর লয়ে পূর্ণভাবে উচ্চারণ করুন।' },
  { pattern: /আব্বাসীয়|abbasid/i, term: 'আব্বাসীয়', spokenGuide: 'আব্-বা-সী-য়ো', note: 'দ্বিতীয় বর্ণে সামান্য জোর দিন।' },
  { pattern: /উমাইয়া|umayyad/i, term: 'উমাইয়া', spokenGuide: 'উ-মাই-য়া', note: 'স্বাভাবিক প্রমিত গতিতে উচ্চারণ করুন।' },
  { pattern: /উসমানীয়|অটোমান|ottoman/i, term: 'উসমানীয়', spokenGuide: 'উস-মা-নী-য়ো', note: 'প্রথম সিলেবল স্পষ্ট রাখুন।' },
  { pattern: /বাগদাদ|baghdad/i, term: 'বাগদাদ', spokenGuide: 'বাগ-দাদ', note: 'শেষের দ নরমভাবে শেষ করুন।' },
  { pattern: /কর্ডোবা|cordoba/i, term: 'কর্ডোবা', spokenGuide: 'কর্-ডো-বা', note: '‘র’-এ হালকা টান দিন।' },
  { pattern: /দামেস্ক|damascus/i, term: 'দামেস্ক', spokenGuide: 'দা-মেস্-ক', note: 'স্পষ্ট যুক্তাক্ষর বজায় রাখুন।' },
  { pattern: /বাইতুল হিকমা|house of wisdom|bayt al-hikma/i, term: 'বাইতুল হিকমা', spokenGuide: 'বাই-তুল হিক্-মা', note: 'হিকমা শব্দের ‘হ’ নরমভাবে কণ্ঠ থেকে বলুন।' },
  { pattern: /খাওয়ারিজমি|khwarizmi/i, term: 'আল-খাওয়ারিজমি', spokenGuide: 'আল্-খা-ওয়া-রিজ-মী', note: 'চারটি স্পষ্ট সিলেবলে ধীরে বলুন।' },
  { pattern: /ইয়াস|iyas/i, term: 'ইয়াস ইবনু মুআবিয়া', spokenGuide: 'ই-য়াস ইব-নু মু-আ-বি-য়া', note: '‘মুআবিয়া’ নামের মাঝে আবেগপূর্ণ স্পষ্টতা রাখুন।' },
  { pattern: /সাহাবী|sahaba/i, term: 'সাহাবী (রা.)', spokenGuide: 'সা-হা-বী রা-দি-য়াল-লা-হু আন্-হু', note: 'সংক্ষেপ (রা.) লিখলেও ভয়েসওভারে পূর্ণ উচ্চারণ রাখুন।' },
  { pattern: /হাদীস|hadith/i, term: 'হাদীস', spokenGuide: 'হা-দীস', note: 'দীর্ঘ ‘ঈ’ ধ্বনিতে হালকা জোর দিন।' },
  { pattern: /কুরআন|quran|qur'an/i, term: 'কুরআন', spokenGuide: 'কুর-আন', note: 'সংক্ষিপ্ত বিরতির পরে গম্ভীর ও শ্রদ্ধাপূর্ণ স্বরে বলুন।' },
];

export function buildNarrationAndDialogue(input: {
  script: string;
  languages?: string[];
  outputLanguage?: string;
  tone?: string;
}) {
  const clean = sanitizeText(input.script, 25_000);
  const sg = checkIslamicAndHistoricalSafeguards(clean);
  if (sg.blocked) return { blocked: true as const, blockReason: sg.blockReason };

  const analysis = analyzeDocumentaryScript({ script: clean });
  const policy = resolveLanguagePolicy(clean, input.languages, input.outputLanguage);
  const uniqueLangs = policy.outputLanguages;
  const includesBengali = uniqueLangs.includes('bn');

  const matchedGlossary = includesBengali
    ? BENGALI_PRONUNCIATION_GLOSSARY.filter((entry) => entry.pattern.test(clean)).map(({ term, spokenGuide, note }) => ({
        term,
        spokenGuide,
        note,
      }))
    : [];

  return {
    blocked: false as const,
    schema_version: DOCUMENTARY_SCHEMA_VERSION,
    note: 'Voice direction & subtitle plan only — no TTS or voice recording generated.',
    primary_language: policy.scriptLanguageCompat,
    primary_language_code: policy.primaryLanguage,
    primary_language_name: policy.primaryLanguageName,
    output_language_policy: policy,
    narrator_direction: {
      tone: sanitizeText(input.tone ?? 'Calm, authoritative, warm, source-honest documentary voice', 200),
      target_pace_wpm: policy.targetWpm,
      estimated_duration_sec: analysis.estimatedReadingDurationSec,
      pause_guidance: '0.4s after thesis lines, 0.6s before historical reveals, unhurried breath spacing.',
    },
    dialogue_rules: [
      'Separate narrator and character tracks cleanly for independent mixing.',
      'Mark any dramatized character dialogue explicitly as Artistic Reconstruction.',
      'Never invent quotations attributed to Prophet Muhammad ﷺ or historical scholars.',
    ],
    pronunciation_note: `Verify historical names and honorifics for ${policy.outputLanguageNames.join(' + ')} before recording.`,
    subtitle_plan: {
      languages: uniqueLangs,
      max_chars_per_line: 42,
      max_lines: 2,
      reading_speed_cps: '17–20 characters/sec',
      format_targets: ['SRT', 'VTT', 'Burned-in kinetic captions (for 9:16 mobile)'],
    },
    ...(includesBengali
      ? {
          bengali_voice_direction: {
            skill_id: 'bengali-voice-and-pronunciation-direction',
            recommended_pace_wpm: analysis.estimatedReadingDurationSec <= 150 ? '125–135 WPM (9:16 শর্টস)' : '110–120 WPM (ডকুমেন্টারি)',
            pause_rules: [
              'দাঁড়ি (।) শেষে ০.৫–০.৭ সেকেন্ড স্বাভাবিক শ্বাসবিরতি দিন।',
              'কমা (,) ও ড্যাশ (—) এর পর ০.২৫–০.৩৫ সেকেন্ড সংক্ষিপ্ত পজ রাখুন।',
              'প্রশ্নবোধক বাক্য (?) এবং মূল তথ্যের আগে ০.৬ সেকেন্ড নীরবতা রাখুন।',
              'সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম বা রাদিয়াল্লাহু আনহু সংক্ষেপে (ﷺ / রা.) লিখলেও ভয়েসওভারে পূর্ণ উচ্চারণ রাখুন।',
            ],
            pronunciation_glossary: matchedGlossary,
            tts_delivery_tips: [
              'ElevenLabs (Multilingual) বা Gemini TTS-এ পেস্ট করার আগে বড় বাক্য ছোট করে দাড়ি/কমা পরিষ্কার করুন।',
              'ন্যারেটর ও চরিত্রের সংলাপ আলাদা আলাদা অডিও ক্লিপ হিসেবে জেনারেট করুন।',
              'CapCut Android-এ ভয়েসের ভলিউম ০ থেকে -৩ dB এবং ব্যাকগ্রাউন্ড অ্যাম্বিয়েন্ট -২৪ থেকে -২৮ dB-তে রাখুন।',
            ],
            honest_scope_notice: 'খরচহীন বাংলা ভয়েস ডিরেকশন ও উচ্চারণ নির্দেশনা মাত্র — কোনো .mp3 অডিও ফাইল সরাসরি রেন্ডার করা হয় না।',
          },
        }
      : {}),
    warnings: sg.warnings,
  };
}

export function buildEditingTimeline(input: {
  scenes: Array<{
    scene_id: string;
    scene_title: string;
    estimated_duration: number;
    transition?: string;
    shot_sequence?: Array<{ shot_id: string; estimated_duration_sec: number; shot_type: string; transition_out?: string }>;
  }>;
  script?: string;
  languages?: string[];
  outputLanguage?: string;
  aspectRatio?: AspectRatio;
  frameRate?: 24 | 25 | 30;
}) {
  const ratio: AspectRatio = input.aspectRatio ?? '16:9';
  const fps = input.frameRate ?? (ratio === '9:16' ? 30 : 24);
  const res =
    ratio === '9:16' ? { width: 1080, height: 1920 } : ratio === '1:1' ? { width: 1080, height: 1080 } : { width: 1920, height: 1080 };
  const subtitlePolicy = resolveLanguagePolicy(input.script ?? '', input.languages, input.outputLanguage);

  const formatTc = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}:00`;
  };

  let cursor = 0;
  const videoTrack: Array<{
    clip_id: string;
    scene_id: string;
    label: string;
    start_tc: string;
    end_tc: string;
    duration_sec: number;
    transition: string;
  }> = [];

  for (const sc of input.scenes) {
    if (sc.shot_sequence && sc.shot_sequence.length > 0) {
      for (const sh of sc.shot_sequence) {
        const start = cursor;
        const end = cursor + sh.estimated_duration_sec;
        videoTrack.push({
          clip_id: sh.shot_id,
          scene_id: sc.scene_id,
          label: `${sc.scene_title} — ${sh.shot_type}`,
          start_tc: formatTc(start),
          end_tc: formatTc(end),
          duration_sec: sh.estimated_duration_sec,
          transition: sh.transition_out ?? sc.transition ?? 'Clean cut',
        });
        cursor = end;
      }
    } else {
      const start = cursor;
      const end = cursor + sc.estimated_duration;
      videoTrack.push({
        clip_id: sc.scene_id,
        scene_id: sc.scene_id,
        label: sc.scene_title,
        start_tc: formatTc(start),
        end_tc: formatTc(end),
        duration_sec: sc.estimated_duration,
        transition: sc.transition ?? 'Clean cut',
      });
      cursor = end;
    }
  }

  return {
    schema_version: DOCUMENTARY_SCHEMA_VERSION,
    note: 'Timecoded editing plan (EDL-style) only — no video file rendered.',
    total_runtime_sec: cursor,
    total_runtime_tc: formatTc(cursor),
    video_track: videoTrack,
    audio_tracks: [
      { track: 'A1 — Narration', priority: 'Primary (-3 to -6 dB peaks)', bridge: 'Start 0.3s after establishing visual breathes' },
      { track: 'A2 — Character Dialogue', priority: 'Center foreground', bridge: 'Tag dramatized reconstruction' },
      { track: 'A3 — Ambience & Foley', priority: 'Ducked (-22 to -28 dB)', bridge: 'J-cut 1.0s into each new location' },
      { track: 'A4 — Music / Drone', priority: 'Subtle bed (-14 dB under voice)', bridge: 'Drop out on solemn passages' },
    ],
    output_language_policy: subtitlePolicy,
    subtitle_track: { format: 'SRT / VTT', languages: subtitlePolicy.outputLanguages, sync_note: 'Align phrase blocks with narration pauses' },
    color_grade_spec: 'Unified documentary LUT: restrained highlight roll-off, natural sandstone/earth skin tones, subtle warm-vs-cool dusk contrast.',
    export_spec: {
      aspect_ratio: ratio,
      resolution: `${res.width}x${res.height}`,
      frame_rate_fps: fps,
      codec_recommendation: 'H.264 / MP4 (12–20 Mbps for 1080p) — export externally in CapCut, DaVinci Resolve, or Blender.',
    },
  };
}

/* ── Documentary Quality Control ── */

export function runDocumentaryQualityCheck(input: {
  script?: string;
  scenes: Array<{
    scene_id: string;
    script_segment?: string;
    environment_description?: string;
    historical_evidence_refs?: string[];
    image_generation_prompt?: string;
    production_mode?: string;
  }>;
  claims?: Array<{ claimId?: string; statement: string; classification?: string; sourceMarkerPresent?: boolean }>;
  hasCharacterBible?: boolean;
  hasEnvironmentBible?: boolean;
}) {
  const blockers: string[] = [];
  const anachronismWarnings: string[] = [];
  const historicalWarnings: string[] = [];
  const continuityWarnings: string[] = [];
  const recommendedFixes: string[] = [];

  const allText = [
    input.script ?? '',
    ...input.scenes.map((s) => `${s.script_segment ?? ''} ${s.environment_description ?? ''} ${s.image_generation_prompt ?? ''}`),
    ...(input.claims ?? []).map((c) => c.statement),
  ].join('\n');

  const sg = checkIslamicAndHistoricalSafeguards(allText);
  if (sg.blocked) {
    blockers.push(sg.blockReason ?? 'Prohibited visual depiction or invented quote of Prophet Muhammad ﷺ detected.');
    recommendedFixes.push('Replace blocked shot with symbolic environmental storytelling and remove fabricated quote.');
  }
  for (const w of sg.warnings) {
    if (/anachronism/i.test(w)) {
      anachronismWarnings.push(w);
      recommendedFixes.push('Replace modern objects with period-verified materials.');
    } else {
      historicalWarnings.push(w);
    }
  }

  const lower = allText.toLowerCase();
  if (lower.includes('hijaz') && lower.includes('ottoman')) {
    historicalWarnings.push('Mixed period risk: 7th-century Hijaz and Ottoman cues appear together.');
    recommendedFixes.push('Separate scenes into distinct period-locked Environment Bibles.');
  }
  if (lower.includes('cordoba') && lower.includes('alhambra')) {
    historicalWarnings.push('Mixed Andalusi centuries: 10th-c. Cordoba and 14th-c. Nasrid Granada appear together.');
    recommendedFixes.push('Lock each scene explicitly to one Andalusi century.');
  }

  // Check evidence refs per scene
  const scenesWithoutRefs = input.scenes.filter((s) => !s.historical_evidence_refs || s.historical_evidence_refs.length === 0 || s.historical_evidence_refs.some((r) => /pending/i.test(r)));
  if (scenesWithoutRefs.length > 0) {
    historicalWarnings.push(`${scenesWithoutRefs.length} scene(s) still require primary source verification (${scenesWithoutRefs.map((s) => s.scene_id).join(', ')}).`);
    recommendedFixes.push('Attach scholarly/primary citations or mark speculative elements as Artistic Reconstruction.');
  }

  // Check claims lacking citation markers
  const uncitedClaims = (input.claims ?? []).filter((c) => c.sourceMarkerPresent === false);
  if (uncitedClaims.length > 0) {
    historicalWarnings.push(`${uncitedClaims.length} historical claim(s) lack visible source markers.`);
  }

  // Continuity checks
  if (input.scenes.length >= 2 && !input.hasCharacterBible) {
    continuityWarnings.push('Multiple scenes planned without a Character Bible reference.');
    recommendedFixes.push('Run create_character_bible to lock wardrobe palettes, props, and silhouettes.');
  }
  if (input.scenes.length >= 2 && !input.hasEnvironmentBible) {
    continuityWarnings.push('Multiple scenes planned without an Environment Bible reference.');
    recommendedFixes.push('Run create_environment_bible to lock architecture, weather, and lighting azimuth.');
  }

  // Check 2.5D vs 3D explicit tagging
  const missingMode = input.scenes.filter((s) => !s.production_mode);
  if (missingMode.length > 0) {
    continuityWarnings.push(`${missingMode.length} scene(s) omit explicit production_mode (2.5d-parallax vs realistic-3d).`);
  }

  const penalty =
    (blockers.length > 0 ? 60 : 0) +
    Math.min(20, anachronismWarnings.length * 10) +
    Math.min(18, historicalWarnings.length * 4) +
    Math.min(12, continuityWarnings.length * 4);
  const readinessScore = Math.max(0, 100 - penalty);

  const overallStatus =
    blockers.length > 0
      ? 'BLOCKED'
      : anachronismWarnings.length > 0 || historicalWarnings.length >= 2
        ? 'NEEDS REVIEW'
        : historicalWarnings.length > 0 || continuityWarnings.length > 0
          ? 'PASS WITH WARNINGS'
          : 'PASS';

  return {
    schema_version: DOCUMENTARY_SCHEMA_VERSION,
    overall_status: overallStatus,
    readiness_score: readinessScore,
    scenes_audited: input.scenes.length,
    claims_audited: (input.claims ?? []).length,
    blockers,
    warnings: {
      anachronismWarnings,
      historicalWarnings,
      continuityWarnings,
    },
    recommended_fixes: Array.from(new Set(recommendedFixes)),
    honest_scope_notice: 'Pre-production QA audit only — does not certify external scholarly peer review or render media files.',
  };
}
