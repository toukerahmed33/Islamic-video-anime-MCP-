/**
 * HIWS Motion Studio — Phase 04 2.5D Parallax & Realistic 3D Animation Specs Engine.
 *
 * Pure deterministic TypeScript with ZERO `node:*` imports.
 * Shared seamlessly by Cloudflare Workers, Node.js Express, stdio, and the React SPA.
 *
 * Produces:
 * 1. `buildParallaxLayerPlan` — 2.5D depth-sorted foreground/midground/background/atmosphere
 *    layer plans, depth map notes, parallax speed ratios, masking/occlusion requirements,
 *    static-image-to-layers separation workflow, and Wardrobe-Rule I2V motion prompts.
 * 2. `generateBlenderSceneSpec` — Validated `.blend` / Cycles / Eevee scene manifests for
 *    `BlenderRenderAdapter` with explicit 2.5D vs true 3D separation, Kelvin lighting locks,
 *    PBR weathering specs, camera rig & shutter physics, crowd choreography, MovieLook &
 *    Advanced Realism skill bindings, and `--disable-autoexec` security flags.
 *
 * Honesty invariants:
 * - Never claims an ordinary flat image automatically contains separate depth layers.
 * - Never claims a spec/manifest is a rendered frame or `.blend` binary (`spec_only`).
 * - Always hard-blocks visual depiction requests of Prophet Muhammad ﷺ.
 */
import type {
  AllowlistedRenderOperation,
  IslamicSafeguardSummary,
  OutputFormat,
  ParallaxLayerSpec,
  Scene3DSpec,
} from '../../../src/types/motionStudio';
import { resolveLanguagePolicy, type LanguagePolicyResult } from './languagePolicy';
import { RESOLUTION_BY_FORMAT } from './productionIntelligence';
import { checkIslamicAndHistoricalSafeguards, sanitizeText } from './safeguards';

export const ANIMATION_SPECS_SCHEMA_VERSION = '1.0.0';

export const ANIMATION_SPECS_HONEST_NOTICE =
  'Animation specification only — parallax layer plans and Blender Cycles/Eevee manifests are spec_only (NOT rendered video, separated PSD plates, or binary .blend files).';

export type ParallaxCameraMotion =
  | 'push_in'
  | 'pull_out'
  | 'pan_left'
  | 'pan_right'
  | 'crane_drift'
  | 'dolly_zoom_subtle';

export type BlenderEngineTarget = 'CYCLES' | 'EEVEE_NEXT';
export type CrowdDensityTier = 'none' | 'sparse' | 'moderate' | 'dense';

export interface DetailedParallaxLayer extends ParallaxLayerSpec {
  name: string;
  parallax_speed_ratio: number;
  blur_sigma_px: number;
  occlusion_rule: string;
  masking_requirement: string;
  motion_hint: string;
  execution_state: 'spec_only';
}

export interface ParallaxLayerPlanResult {
  schema_version: string;
  honest_notice: string;
  animation_mode: '2.5d_parallax';
  source_assumption: 'flat_image_requires_manual_or_segmentation_split';
  source_warning: string;
  scene_title: string;
  historical_period: string;
  output_format: OutputFormat;
  resolution: { width: number; height: number };
  duration_sec: number;
  fps: 24 | 25 | 30 | 60;
  camera_projection: {
    motion_type: ParallaxCameraMotion;
    focal_length_equiv_mm: number;
    fov_deg: number;
    travel_distance_pct: number;
    easing: 'ease_in_out_cubic' | 'linear_documentary' | 'gentle_decelerate';
    motion_blur_shutter_deg: number;
    pivot_xy_pct: [number, number];
  };
  layers: DetailedParallaxLayer[];
  separation_workflow: string[];
  lighting_and_shadow_integration: {
    key_direction: string;
    ambient_haze_hex: string;
    contact_shadow_rule: string;
    color_harmonization_note: string;
  };
  compositing_instructions: string[];
  i2v_motion_prompt: string;
  negative_prompt: string;
  language_policy: LanguagePolicyResult;
  safeguards: IslamicSafeguardSummary;
  blocked: boolean;
  block_reason?: string;
}

export interface BlenderMaterialSpec {
  material_id: string;
  surface: string;
  base_hex: string;
  roughness_range: [number, number];
  metallic: number;
  subsurface_weight: number;
  weathering_notes: string;
}

export interface BlenderSceneSpecResult {
  schema_version: string;
  honest_notice: string;
  animation_mode: '3d_cycles' | '3d_eevee';
  engine_target: BlenderEngineTarget;
  scene_title: string;
  historical_period: string;
  output_format: OutputFormat;
  resolution: { width: number; height: number };
  fps: 24 | 25 | 30 | 60;
  duration_sec: number;
  frame_start: number;
  frame_end: number;
  scene_3d: Scene3DSpec;
  render_settings: {
    engine: BlenderEngineTarget;
    samples: number;
    adaptive_sampling: boolean;
    denoiser: 'OPENIMAGEDENOISE' | 'OPTIX' | 'NONE';
    color_management: 'AgX' | 'ACEScg';
    exposure_ev: number;
    motion_blur_enabled: boolean;
    shutter_angle_deg: 180;
    output_mode: 'still_png' | 'sequence_exr' | 'video_mp4';
    allowlisted_operation: AllowlistedRenderOperation;
    disable_autoexec: true;
  };
  camera_rig: {
    rig_type: Scene3DSpec['camera_rig_type'];
    sensor_width_mm: number;
    focal_length_mm: number;
    f_stop: number;
    focus_distance_m: number;
    movement_note: string;
  };
  lighting_plan: {
    time_of_day: 'dawn' | 'daylight' | 'golden_hour' | 'dusk' | 'night_lantern';
    key_kelvin: number;
    fill_kelvin: number;
    rim_kelvin: number;
    sun_elevation_deg: number;
    sun_azimuth_deg: number;
    volumetric_scatter_density: number;
    practical_sources: string[];
  };
  materials: BlenderMaterialSpec[];
  crowd_spec: {
    density: CrowdDensityTier;
    estimated_agents: number;
    costume_palette_hex: string[];
    choreography_note: string;
    anachronism_guards: string[];
  };
  bound_skill_ids: {
    movielook: string[];
    realism: string[];
  };
  explicit_25d_vs_3d_note: string;
  language_policy: LanguagePolicyResult;
  safeguards: IslamicSafeguardSummary;
  blocked: boolean;
  block_reason?: string;
}

/* ── Internal Helpers ── */

function buildSafeguardSummary(
  sg: ReturnType<typeof checkIslamicAndHistoricalSafeguards>
): IslamicSafeguardSummary {
  return {
    prophetDepictionBlocked: sg.blocked,
    artisticReconstructionLabeled: true,
    dramatizedDialogueLabeled: true,
    warnings: sg.warnings,
    blockers: sg.blocked ? [sg.blockReason ?? 'Blocked by HIWS Islamic Visual Safeguard.'] : [],
  };
}

function detectTimeOfDay(
  text: string
): BlenderSceneSpecResult['lighting_plan']['time_of_day'] {
  if (/\b(night|midnight|stars|রাত|ليل)\b/i.test(text)) {
    return 'night_lantern';
  }
  if (/\b(dusk|sunset|twilight|evening|সন্ধ্যা|গোধূলি|غروب|مساء)\b/i.test(text)) {
    return 'dusk';
  }
  if (/\b(dawn|sunrise|early morning|ভোর|প্রভাত|فجر)\b/i.test(text)) {
    return 'dawn';
  }
  if (/\b(golden|afternoon|warm sun|বিকাল|অপরাহ্ণ)\b/i.test(text)) {
    return 'golden_hour';
  }
  if (/\b(lanterns?|torch(es)?|candles?|মশাল|প্রদীপ)\b/i.test(text)) {
    return 'night_lantern';
  }
  return 'daylight';
}

function getLightingByTime(
  tod: BlenderSceneSpecResult['lighting_plan']['time_of_day']
): Omit<BlenderSceneSpecResult['lighting_plan'], 'time_of_day'> {
  switch (tod) {
    case 'dawn':
      return {
        key_kelvin: 4200,
        fill_kelvin: 6800,
        rim_kelvin: 3400,
        sun_elevation_deg: 11,
        sun_azimuth_deg: 82,
        volumetric_scatter_density: 0.014,
        practical_sources: ['Low morning haze scattering through carved arches', 'Residual courtyard oil lamps fading'],
      };
    case 'golden_hour':
      return {
        key_kelvin: 3500,
        fill_kelvin: 6200,
        rim_kelvin: 3100,
        sun_elevation_deg: 18,
        sun_azimuth_deg: 245,
        volumetric_scatter_density: 0.012,
        practical_sources: ['Warm raking sunlight across limestone reliefs', 'Bounce fill off pale marble basin'],
      };
    case 'dusk':
      return {
        key_kelvin: 3200,
        fill_kelvin: 7800,
        rim_kelvin: 2600,
        sun_elevation_deg: 5,
        sun_azimuth_deg: 262,
        volumetric_scatter_density: 0.016,
        practical_sources: ['Pierced brass hanging lanterns (2200K flicker)', 'Cool cobalt twilight sky dome'],
      };
    case 'night_lantern':
      return {
        key_kelvin: 2200,
        fill_kelvin: 8400,
        rim_kelvin: 4800,
        sun_elevation_deg: -14,
        sun_azimuth_deg: 195,
        volumetric_scatter_density: 0.02,
        practical_sources: ['Hanging brass oil lanterns with inverse-square falloff', 'Subtle moonlight shaft along colonnade'],
      };
    default:
      return {
        key_kelvin: 5500,
        fill_kelvin: 7000,
        rim_kelvin: 4800,
        sun_elevation_deg: 44,
        sun_azimuth_deg: 155,
        volumetric_scatter_density: 0.006,
        practical_sources: ['Natural courtyard zenith bounce', 'Soft shaded arcade fill'],
      };
  }
}

function selectSceneMotifs(script: string) {
  const hasWater = /\b(waters?|basins?|fountains?|rivers?|seas?|oceans?|harbors?|নদী|পানি|সমুদ্র|ماء|نهر)\b/i.test(script);
  const hasDesert = /\b(deserts?|dunes?|caravans?|sands?|sahara|মরুভূমি|কাফেলা|صحراء)\b/i.test(script);
  const hasLibrary = /\b(librar(y|ies)|manuscripts?|scrolls?|scribes?|ink|books?|workshops?|গ্রন্থাগার|পাণ্ডুলিপি|مكتبة)\b/i.test(script);
  const hasMarket = /\b(markets?|bazaars?|crowds?|merchants?|trade|silk|spices?|বাজার|বাণিজ্য|سوق)\b/i.test(script);
  const hasMosqueOrArch = /\b(mosques?|arch(es)?|courtyards?|domes?|minarets?|pillars?|palaces?|মসজিদ|প্রাসাদ|স্থাপত্য|مسجد)\b/i.test(script);
  const hasFireOrLantern = /\b(lanterns?|lamps?|fires?|torch(es)?|candles?|incense|smoke|প্রদীপ|মশাল|ধূপ|نار)\b/i.test(script);

  return { hasWater, hasDesert, hasLibrary, hasMarket, hasMosqueOrArch, hasFireOrLantern };
}

function buildBoundSkills(script: string): { movielook: string[]; realism: string[] } {
  const m = selectSceneMotifs(script);
  const movielook = ['movielook-camera', 'movielook-smooth-motion', 'movielook-materials', 'movielook-color-post'];
  const realism = [
    'physical-lens-and-cinema-optics',
    'micro-surface-weathering-and-decals',
    'aces-color-pipeline-and-film-emulation',
    'era-purity-and-anachronism-forensics',
  ];

  if (m.hasMosqueOrArch) {
    realism.push('islamic-geometric-architecture-craft', 'ground-contact-ik-and-surface-interaction');
    movielook.push('movielook-village');
  }
  if (m.hasDesert) {
    movielook.push('movielook-desert', 'movielook-sky-weather');
    realism.push('cloth-robe-and-banner-physics');
  }
  if (m.hasWater) {
    movielook.push('movielook-ocean');
    realism.push('fluid-splash-foam-and-ripple-dynamics', 'optical-materials-and-caustics-lab');
  }
  if (m.hasLibrary) {
    movielook.push('movielook-cozy-interior');
    realism.push('period-props-manuscripts-and-workshop-detail');
  }
  if (m.hasMarket) {
    realism.push('authentic-historical-crowd-choreography', 'cloth-robe-and-banner-physics');
  }
  if (m.hasFireOrLantern) {
    movielook.push('movielook-fire', 'movielook-city-night');
    realism.push('historical-lighting-optics-and-flame-flicker', 'curl-smoke-steam-and-incense-volumetrics');
  }

  return {
    movielook: Array.from(new Set(movielook)),
    realism: Array.from(new Set(realism)),
  };
}

function buildMaterials(script: string): BlenderMaterialSpec[] {
  const m = selectSceneMotifs(script);
  const materials: BlenderMaterialSpec[] = [
    {
      material_id: 'MAT-LIMESTONE',
      surface: 'Carved warm limestone masonry',
      base_hex: '#c8b693',
      roughness_range: [0.68, 0.9],
      metallic: 0,
      subsurface_weight: 0.04,
      weathering_notes: 'Ambient-occlusion mortar dust, sun-bleached upper edges, subtle rising damp near plinth.',
    },
    {
      material_id: 'MAT-CEDAR',
      surface: 'Aged cedar woodwork & lattice mashrabiya',
      base_hex: '#5d422d',
      roughness_range: [0.52, 0.78],
      metallic: 0,
      subsurface_weight: 0,
      weathering_notes: 'Hand-planed anisotropic wood grain, darkened oil patina around hinges and handles.',
    },
    {
      material_id: 'MAT-BRASS',
      surface: 'Hand-hammered pierced brassware',
      base_hex: '#b08b46',
      roughness_range: [0.24, 0.56],
      metallic: 0.94,
      subsurface_weight: 0,
      weathering_notes: 'Warm oxidation inside engraved calligraphy bands, brushed highlights on rims.',
    },
  ];

  if (m.hasWater) {
    materials.push({
      material_id: 'MAT-MARBLE-WATER',
      surface: 'Polished pale marble basin + ripple water shader',
      base_hex: '#d9d3c5',
      roughness_range: [0.06, 0.28],
      metallic: 0,
      subsurface_weight: 0.14,
      weathering_notes: 'Thin mineral tide line at waterline; IOR 1.333 subtle caustic projection onto floor.',
    });
  }
  if (m.hasLibrary) {
    materials.push({
      material_id: 'MAT-PARCHMENT',
      surface: 'Hand-pressed rag paper & stitched leather binding',
      base_hex: '#dfd2b5',
      roughness_range: [0.76, 0.94],
      metallic: 0,
      subsurface_weight: 0.08,
      weathering_notes: 'Deckled edges, gentle page curl, matte iron-gall ink absorption without specular glare.',
    });
  }
  if (m.hasDesert) {
    materials.push({
      material_id: 'MAT-SAND',
      surface: 'Wind-rippled desert sand & packed clay track',
      base_hex: '#b89464',
      roughness_range: [0.84, 0.96],
      metallic: 0,
      subsurface_weight: 0.02,
      weathering_notes: 'Micro-quartz sparkle only under raking sun angle; hoof/foot depression normal decals.',
    });
  }

  return materials;
}

/* ── Public Phase 04 Functions ── */

export interface BuildParallaxLayerPlanOptions {
  sceneTitle?: string;
  script: string;
  historicalPeriod?: string;
  outputFormat?: OutputFormat;
  durationSec?: number;
  fps?: 24 | 25 | 30 | 60;
  cameraMotion?: ParallaxCameraMotion;
  outputLanguage?: string;
}

export function buildParallaxLayerPlan(
  options: BuildParallaxLayerPlanOptions
): ParallaxLayerPlanResult {
  const cleanScript = sanitizeText(options.script, 25_000);
  const sg = checkIslamicAndHistoricalSafeguards(cleanScript);
  const langPolicy = resolveLanguagePolicy(cleanScript, undefined, options.outputLanguage);
  const outputFormat: OutputFormat = options.outputFormat ?? '16:9';
  const res = RESOLUTION_BY_FORMAT[outputFormat];
  const fps: 24 | 25 | 30 | 60 = options.fps ?? 24;
  const durationSec = Math.max(3, Math.min(60, Math.round(options.durationSec ?? 8)));
  const cameraMotion: ParallaxCameraMotion = options.cameraMotion ?? 'push_in';
  const sceneTitle = sanitizeText(options.sceneTitle?.trim() || '2.5D Historical Reconstruction Plate', 140);
  const period = sanitizeText(options.historicalPeriod?.trim() || 'Period to verify from historical brief', 140);

  if (sg.blocked) {
    return {
      schema_version: ANIMATION_SPECS_SCHEMA_VERSION,
      honest_notice: ANIMATION_SPECS_HONEST_NOTICE,
      animation_mode: '2.5d_parallax',
      source_assumption: 'flat_image_requires_manual_or_segmentation_split',
      source_warning: 'Blocked before planning due to HIWS Islamic Visual Safeguard.',
      scene_title: sceneTitle,
      historical_period: period,
      output_format: outputFormat,
      resolution: { width: res.width, height: res.height },
      duration_sec: durationSec,
      fps,
      camera_projection: {
        motion_type: cameraMotion,
        focal_length_equiv_mm: 35,
        fov_deg: outputFormat === '9:16' ? 54 : 38,
        travel_distance_pct: 6,
        easing: 'ease_in_out_cubic',
        motion_blur_shutter_deg: 180,
        pivot_xy_pct: [50, 48],
      },
      layers: [],
      separation_workflow: [],
      lighting_and_shadow_integration: {
        key_direction: 'N/A',
        ambient_haze_hex: '#1c1b17',
        contact_shadow_rule: 'N/A',
        color_harmonization_note: 'N/A',
      },
      compositing_instructions: [],
      i2v_motion_prompt: '',
      negative_prompt: '',
      language_policy: langPolicy,
      safeguards: buildSafeguardSummary(sg),
      blocked: true,
      block_reason: sg.blockReason,
    };
  }

  const motifs = selectSceneMotifs(cleanScript);
  const tod = detectTimeOfDay(cleanScript);
  const light = getLightingByTime(tod);

  const layers: DetailedParallaxLayer[] = [
    {
      layer_id: 'LYR-01-FG',
      name: 'Foreground Framing Silhouette',
      depth_plane: 'foreground',
      z_depth_normalized: 0.12,
      motion_factor: 1.45,
      parallax_speed_ratio: 1.45,
      blur_sigma_px: 2.2,
      blend_mode: 'normal',
      description: motifs.hasMosqueOrArch
        ? 'Out-of-focus carved horseshoe arch edge or cedar mashrabiya corner framing the scene.'
        : 'Out-of-focus sandstone balustrade, brass lantern edge, or drapery silhouette framing the lens.',
      occlusion_rule: 'Passes in front of midground figures and architecture; soften edges with feathered matte.',
      masking_requirement: 'Clean alpha cutout with 2px inner choke and edge color decontamination.',
      motion_hint: 'Fastest lateral/scale parallax shift; subtle hanging lantern or foliage micro-sway (0.4 Hz).',
      execution_state: 'spec_only',
    },
    {
      layer_id: 'LYR-02-ATMOS-FG',
      name: 'Near Atmospheric Motes',
      depth_plane: 'atmosphere',
      z_depth_normalized: 0.28,
      motion_factor: 1.25,
      parallax_speed_ratio: 1.25,
      blur_sigma_px: 1.4,
      blend_mode: 'screen',
      description: motifs.hasFireOrLantern
        ? 'Warm floating dust motes and soft rising incense wisps catching practical lamp light.'
        : 'Sparse sunlit dust particles drifting across angled light shafts.',
      occlusion_rule: 'Additive/screen overlay above midground; clamp opacity <= 0.22 to prevent washout.',
      masking_requirement: 'Luminance-keyed particle alpha masked to lit corridor regions.',
      motion_hint: 'Slow upward curl drift at 6–12 px/sec with randomized gentle opacity breath.',
      execution_state: 'spec_only',
    },
    {
      layer_id: 'LYR-03-MID-SUBJECT',
      name: 'Primary Historical Subject Cutout',
      depth_plane: 'midground',
      z_depth_normalized: 0.48,
      motion_factor: 1.0,
      parallax_speed_ratio: 1.0,
      blur_sigma_px: 0,
      blend_mode: 'normal',
      description: motifs.hasLibrary
        ? 'Primary anonymous scholar/scribe at wooden desk with reed pen, parchment, and brass inkwell (sharp focal plane).'
        : 'Primary historical figure(s) or architectural hero element positioned on upper-third focal plane.',
      occlusion_rule: 'Anchors sharp focus plane; never intersect with unmasked background pillars.',
      masking_requirement: 'Manual rotoscope/segmentation matte around robes, turban folds, and props + inpainted background hole.',
      motion_hint: 'Minimal breathing/cloth sway only — Wardrobe Rule keeps face and costume design locked without warping.',
      execution_state: 'spec_only',
    },
    {
      layer_id: 'LYR-04-BG-ARCH',
      name: 'Architectural / Courtyard Backplate',
      depth_plane: 'background',
      z_depth_normalized: 0.74,
      motion_factor: 0.58,
      parallax_speed_ratio: 0.58,
      blur_sigma_px: 0.8,
      blend_mode: 'normal',
      description: motifs.hasWater
        ? 'Inpainted courtyard colonnade, carved stone walls, and marble water basin receiving reflected light.'
        : 'Inpainted period-accurate masonry arcade, alleyways, or landscape midground structures.',
      occlusion_rule: 'Must be cleanly inpainted behind LYR-03-MID-SUBJECT to avoid edge-stretch or ghost silhouettes.',
      masking_requirement: '15–20% over-scan canvas expansion outside final crop to prevent empty borders during camera move.',
      motion_hint: motifs.hasWater
        ? 'Gentle ripple displacement mask on water surface (amplitude 1.5px, 24 fps loop).'
        : 'Rigid perspective plane drift matching camera focal length.',
      execution_state: 'spec_only',
    },
    {
      layer_id: 'LYR-05-SKY',
      name: 'Far Horizon & Sky Dome',
      depth_plane: 'background',
      z_depth_normalized: 0.96,
      motion_factor: 0.22,
      parallax_speed_ratio: 0.22,
      blur_sigma_px: 1.8,
      blend_mode: 'normal',
      description: `${tod.replace('_', ' ')} sky gradient matching ${light.key_kelvin}K key / ${light.fill_kelvin}K fill ambient palette.`,
      occlusion_rule: 'Lowest z-layer behind all domes, minarets, palms, and distant ridges.',
      masking_requirement: 'Extended 120% horizontal plate for pan/crane drift clearance.',
      motion_hint: 'Subtle cloud drift (1.5–3 px/sec) and mild aerial perspective desaturation.',
      execution_state: 'spec_only',
    },
  ];

  const i2vMotionPrompt = [
    `Subtle 2.5D documentary ${cameraMotion.replace(/_/g, ' ')} over ${durationSec}s (${outputFormat}, ${period}).`,
    `Preserve exact costume, robe folds, and face stability (Wardrobe Rule: zero morphing, zero extra limbs).`,
    motifs.hasWater ? 'Gentle marble basin water ripples and soft caustic shimmer.' : '',
    motifs.hasFireOrLantern ? 'Soft warm candle/lantern flicker and sparse drifting dust motes.' : 'Calm natural light breathing and sparse drifting dust motes.',
    'Physically plausible camera inertia with 180-degree shutter motion blur. Artistic reconstruction labeled.',
  ]
    .filter(Boolean)
    .join(' ');

  return {
    schema_version: ANIMATION_SPECS_SCHEMA_VERSION,
    honest_notice: ANIMATION_SPECS_HONEST_NOTICE,
    animation_mode: '2.5d_parallax',
    source_assumption: 'flat_image_requires_manual_or_segmentation_split',
    source_warning:
      'An ordinary flat PNG/JPG image does NOT automatically contain separate depth layers. Manual masking/rotoscoping plus generative/clone inpainting of occluded backgrounds is required before assembling 2.5D parallax.',
    scene_title: sceneTitle,
    historical_period: period,
    output_format: outputFormat,
    resolution: { width: res.width, height: res.height },
    duration_sec: durationSec,
    fps,
    camera_projection: {
      motion_type: cameraMotion,
      focal_length_equiv_mm: cameraMotion === 'dolly_zoom_subtle' ? 50 : 35,
      fov_deg: outputFormat === '9:16' ? 54 : 38,
      travel_distance_pct: cameraMotion === 'push_in' || cameraMotion === 'pull_out' ? 7 : 9,
      easing: 'ease_in_out_cubic',
      motion_blur_shutter_deg: 180,
      pivot_xy_pct: [50, 48],
    },
    layers,
    separation_workflow: [
      '1. Start from a clean high-resolution master plate (minimum 1.25× target resolution for pan/push-in margin).',
      '2. Generate a grayscale depth-estimation pass (manual review required — fix hair, robes, arches, and water reflections).',
      '3. Cut separate RGBA PNG/EXR layers for foreground, midground subject, architecture backplate, and far sky.',
      '4. Inpaint/clone background regions hidden behind cut foreground and subject silhouettes to prevent ghost doubling.',
      '5. Re-project layers onto Z-depth cards inside After Effects / Blender / Three.js matching the parallax_speed_ratio values.',
      '6. Re-integrate contact shadows, subtle directional haze, 180° motion blur, and final unified film grain pass.',
    ],
    lighting_and_shadow_integration: {
      key_direction: `Sun/key azimuth ${light.sun_azimuth_deg}°, elevation ${light.sun_elevation_deg}° (${light.key_kelvin}K)`,
      ambient_haze_hex: tod === 'night_lantern' ? '#171d26' : tod === 'dusk' ? '#2c2530' : '#c8bca2',
      contact_shadow_rule: 'Retain soft multiplied ground contact shadow under every cutout anchor so subjects stay planted.',
      color_harmonization_note: `Match lifted black levels across all Z-planes; add subtle ${light.fill_kelvin}K atmospheric haze proportional to z_depth_normalized.`,
    },
    compositing_instructions: [
      'Keep LYR-03-MID-SUBJECT razor sharp at 0px blur while softening foreground (2.2px) and far sky (1.8px).',
      'Disable aggressive frame-interpolation warping around fine geometric latticework (mashrabiya) and calligraphy.',
      'Render final composite with subtle fine film grain so digital cutout edges blend seamlessly across planes.',
      'Verify zero black border gaps at frame 0 and final frame after camera drift.',
    ],
    i2v_motion_prompt: i2vMotionPrompt,
    negative_prompt:
      'modern clothing, smartphones, electric wires, plastic gloss, rubbery morphing limbs, melting architecture, duplicate ghost silhouettes, cartoonish cel shading, depiction of Prophet Muhammad ﷺ, harsh oversharpened halos, watermark, text overlay',
    language_policy: langPolicy,
    safeguards: buildSafeguardSummary(sg),
    blocked: false,
  };
}

export interface GenerateBlenderSceneSpecOptions {
  sceneTitle?: string;
  script: string;
  historicalPeriod?: string;
  outputFormat?: OutputFormat;
  engine?: BlenderEngineTarget;
  durationSec?: number;
  fps?: 24 | 25 | 30 | 60;
  crowdDensity?: CrowdDensityTier;
  cameraRigType?: Scene3DSpec['camera_rig_type'];
  outputMode?: 'still_png' | 'sequence_exr' | 'video_mp4';
  samples?: number;
  outputLanguage?: string;
}

export function generateBlenderSceneSpec(
  options: GenerateBlenderSceneSpecOptions
): BlenderSceneSpecResult {
  const cleanScript = sanitizeText(options.script, 25_000);
  const sg = checkIslamicAndHistoricalSafeguards(cleanScript);
  const langPolicy = resolveLanguagePolicy(cleanScript, undefined, options.outputLanguage);
  const outputFormat: OutputFormat = options.outputFormat ?? '16:9';
  const res = RESOLUTION_BY_FORMAT[outputFormat];
  const engine: BlenderEngineTarget = options.engine ?? 'CYCLES';
  const fps: 24 | 25 | 30 | 60 = options.fps ?? 24;
  const durationSec = Math.max(2, Math.min(120, Math.round(options.durationSec ?? 8)));
  const frameStart = 1;
  const frameEnd = frameStart + durationSec * fps - 1;
  const sceneTitle = sanitizeText(options.sceneTitle?.trim() || 'HIWS Historical 3D Scene', 140);
  const period = sanitizeText(options.historicalPeriod?.trim() || 'Period to verify from historical brief', 140);
  const tod = detectTimeOfDay(cleanScript);
  const light = getLightingByTime(tod);
  const motifs = selectSceneMotifs(cleanScript);
  const cameraRigType: Scene3DSpec['camera_rig_type'] = options.cameraRigType ?? 'dolly';
  const outputMode = options.outputMode ?? 'video_mp4';
  const crowdDensity: CrowdDensityTier =
    options.crowdDensity ?? (motifs.hasMarket ? 'moderate' : 'sparse');

  const allowlistedOperation: AllowlistedRenderOperation =
    outputMode === 'still_png'
      ? 'blender_render_still_png'
      : outputMode === 'sequence_exr'
        ? 'blender_render_sequence_exr'
        : engine === 'CYCLES'
          ? 'blender_render_cycles_mp4'
          : 'blender_render_eevee_mp4';

  const crowdCountMap: Record<CrowdDensityTier, number> = {
    none: 0,
    sparse: 6,
    moderate: 24,
    dense: 65,
  };

  const defaultSamples = engine === 'CYCLES' ? 128 : 64;
  const samples = Math.max(16, Math.min(512, Math.round(options.samples ?? defaultSamples)));

  const scene3d: Scene3DSpec = {
    engine_target: engine === 'CYCLES' ? 'blender_cycles' : 'blender_eevee',
    blend_template_id: `hiws-${period.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28) || 'historical'}-v1`,
    lighting_kelvin_key: light.key_kelvin,
    lighting_kelvin_fill: light.fill_kelvin,
    volumetrics_enabled: true,
    camera_rig_type: cameraRigType,
    crowd_density: crowdDensity,
  };

  return {
    schema_version: ANIMATION_SPECS_SCHEMA_VERSION,
    honest_notice: ANIMATION_SPECS_HONEST_NOTICE,
    animation_mode: engine === 'CYCLES' ? '3d_cycles' : '3d_eevee',
    engine_target: engine,
    scene_title: sceneTitle,
    historical_period: period,
    output_format: outputFormat,
    resolution: { width: res.width, height: res.height },
    fps,
    duration_sec: durationSec,
    frame_start: frameStart,
    frame_end: frameEnd,
    scene_3d: scene3d,
    render_settings: {
      engine,
      samples,
      adaptive_sampling: engine === 'CYCLES',
      denoiser: engine === 'CYCLES' ? 'OPENIMAGEDENOISE' : 'NONE',
      color_management: 'AgX',
      exposure_ev: tod === 'night_lantern' ? -0.35 : 0.0,
      motion_blur_enabled: true,
      shutter_angle_deg: 180,
      output_mode: outputMode,
      allowlisted_operation: allowlistedOperation,
      disable_autoexec: true,
    },
    camera_rig: {
      rig_type: cameraRigType,
      sensor_width_mm: 36,
      focal_length_mm: outputFormat === '9:16' ? 28 : 35,
      f_stop: 2.8,
      focus_distance_m: 6.5,
      movement_note:
        cameraRigType === 'dolly'
          ? 'Smooth 1.4m forward dolly on bezier track with subtle ease-in/out; zero handheld jitter.'
          : cameraRigType === 'crane'
            ? 'Measured slow pedestal rise clearing courtyard arches to reveal spatial geometry.'
            : 'Physically weighted documentary motion locked to real-world human eye height (1.6m).',
    },
    lighting_plan: {
      time_of_day: tod,
      ...light,
    },
    materials: buildMaterials(cleanScript),
    crowd_spec: {
      density: crowdDensity,
      estimated_agents: crowdCountMap[crowdDensity],
      costume_palette_hex: ['#e4dac4', '#4d6073', '#7a523e', '#5a6349', '#8f7d65'],
      choreography_note:
        crowdDensity === 'none'
          ? 'Empty architectural contemplation shot — emphasize light, shadow, dust motes, and stone texture.'
          : 'Staggered natural walking speeds (0.9–1.3 m/s), non-synchronized turns, grounded foot IK, modest draped period garments.',
      anachronism_guards: [
        'No modern shoes, zippers, sunglasses, plastics, electric streetlights, or asphalt roads.',
        'Keep garments strictly locked to the declared historical period and region.',
        'Never depict Prophet Muhammad ﷺ visually under any circumstance.',
      ],
    },
    bound_skill_ids: buildBoundSkills(cleanScript),
    explicit_25d_vs_3d_note:
      'True 3D geometry & physically based lighting specification (Cycles/Eevee). Distinct from 2.5D parallax flat-plate animation — requires genuine 3D meshes, UV-unwrapped PBR shaders, and an external Render Agent running Blender with --disable-autoexec.',
    language_policy: langPolicy,
    safeguards: buildSafeguardSummary(sg),
    blocked: sg.blocked,
    block_reason: sg.blockReason,
  };
}
