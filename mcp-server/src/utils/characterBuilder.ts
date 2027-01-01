/**
 * HIWS Adaptive Character Architect — Pure Runtime-Agnostic Character DNA Engine.
 *
 * ZERO `node:*` imports — works identically on Cloudflare Workers, Node.js Express,
 * stdio MCP adapter, and the React SPA.
 *
 * Provides:
 * - Full 7-stage life-stage DNA matrix (child -> teen -> young_adult -> adult -> middle_aged -> elderly -> very_elderly)
 * - Parametric build types, historical role archetypes, and 3-tier non-destructive polish system
 * - Toggleable micro-realism polish passes (skin, eyes, cloth wear, asymmetry, weathering, hands/beard)
 * - 4 synchronized hybrid output packs: AI prompts (+ Wardrobe-Rule I2V), 2.5D cutouts, Three.js recipe, Blender rig/PBR
 * - Automatic script character & age-stage extraction (EN / BN / AR)
 * - Islamic visual safeguard hard blocks (Prophet Muhammad ﷺ) and era-separation warnings
 * - Export helpers for JSON, Markdown Character Bible, and portable SKILL.md
 *
 * Honesty invariant: Outputs specifications/prompts only (`spec_only` / `prompt_only`).
 * Never claims an image, rig, or 3D mesh has been rendered.
 */
import type {
  IslamicSafeguardSummary,
  OutputFormat,
} from '../../../src/types/motionStudio';
import {
  resolveLanguagePolicy,
  type LanguagePolicyResult,
} from './languagePolicy';
import { checkIslamicAndHistoricalSafeguards, sanitizeText } from './safeguards';

export const ADAPTIVE_CHARACTER_SCHEMA_VERSION = '1.0.0';

export const CHARACTER_HONEST_NOTICE =
  'Character DNA specification & prompt package only (spec_only / prompt_only) — NO image, rig, or 3D mesh has been rendered.';

export const AGE_STAGES = [
  'child',
  'teen',
  'young_adult',
  'adult',
  'middle_aged',
  'elderly',
  'very_elderly',
] as const;

export type AgeStage = (typeof AGE_STAGES)[number];

export const BUILD_TYPES = ['slender', 'average', 'broad', 'sturdy'] as const;
export type BuildType = (typeof BUILD_TYPES)[number];

export const ROLE_ARCHETYPES = [
  'commoner',
  'artisan',
  'scholar',
  'merchant',
  'official',
  'traveler',
  'custom',
] as const;
export type RoleArchetype = (typeof ROLE_ARCHETYPES)[number];

export const POLISH_TIERS = ['draft', 'refined', 'hero_cinema'] as const;
export type PolishTier = (typeof POLISH_TIERS)[number];

export const CHARACTER_STYLE_PRESETS = [
  'photorealistic_documentary',
  'stylized_3d',
  'painterly_25d',
] as const;
export type CharacterStylePreset = (typeof CHARACTER_STYLE_PRESETS)[number];

export const POLISH_PASS_IDS = [
  'skin_pores_wrinkles',
  'eye_moisture_catchlight',
  'cloth_weave_wear',
  'natural_asymmetry',
  'historical_weathering',
  'hand_beard_detail',
] as const;
export type PolishPassId = (typeof POLISH_PASS_IDS)[number];

export interface AgeStageProfile {
  stage: AgeStage;
  label_en: string;
  label_bn: string;
  age_range: string;
  head_to_body_ratio: number;
  height_scale_relative: number;
  shoulder_width_scale: number;
  spine_curve_deg: number;
  head_scale: number;
  walk_speed_multiplier: number;
  skin_roughness: number;
  sss_weight: number;
  facial_guidance: string;
  hair_beard_guidance: string;
  posture_and_motion: string;
  voice_guidance: string;
  ai_negative_extras: string;
  blendshapes_priority: string[];
}

export const AGE_STAGE_MATRIX: Record<AgeStage, AgeStageProfile> = {
  child: {
    stage: 'child',
    label_en: 'Child',
    label_bn: 'শিশু',
    age_range: '4–11',
    head_to_body_ratio: 5.5,
    height_scale_relative: 0.64,
    shoulder_width_scale: 0.66,
    spine_curve_deg: 0,
    head_scale: 1.18,
    walk_speed_multiplier: 1.22,
    skin_roughness: 0.36,
    sss_weight: 0.28,
    facial_guidance: 'Soft rounded cheeks, larger expressive eyes, small rounded nose, smooth unlined forehead.',
    hair_beard_guidance: 'Fine natural hair; zero facial hair.',
    posture_and_motion: 'Upright light posture, quicker bouncy step cadence, curious glancing eye movements.',
    voice_guidance: 'Light, clear, higher-register youthful tone with crisp phrasing.',
    ai_negative_extras: 'no wrinkles, no beard, no adult jawline, no heavy aging lines, no gaunt cheeks',
    blendshapes_priority: ['blink_l_r', 'cheek_puff', 'brow_up_curious', 'smile_open', 'jaw_open'],
  },
  teen: {
    stage: 'teen',
    label_en: 'Teen / Adolescent',
    label_bn: 'কিশোর',
    age_range: '12–17',
    head_to_body_ratio: 6.8,
    height_scale_relative: 0.87,
    shoulder_width_scale: 0.82,
    spine_curve_deg: 1,
    head_scale: 1.05,
    walk_speed_multiplier: 1.12,
    skin_roughness: 0.39,
    sss_weight: 0.24,
    facial_guidance: 'Elongating limbs and facial plane, emerging brow/jaw definition, clear youthful skin.',
    hair_beard_guidance: 'Full dense hair; none or faint sparse peach-fuzz if older male teen.',
    posture_and_motion: 'Slightly energetic, occasionally self-conscious shoulder swing, brisk stride.',
    voice_guidance: 'Bright transitioning register, earnest cadence, natural pauses.',
    ai_negative_extras: 'no deep crow-feet, no gray hair, no receding hairline, no hunched elderly back',
    blendshapes_priority: ['blink_l_r', 'brow_furrow', 'smile_slight', 'look_side_shift', 'jaw_open'],
  },
  young_adult: {
    stage: 'young_adult',
    label_en: 'Young Adult',
    label_bn: 'তরুণ',
    age_range: '18–27',
    head_to_body_ratio: 7.5,
    height_scale_relative: 1.0,
    shoulder_width_scale: 0.96,
    spine_curve_deg: 0,
    head_scale: 1.0,
    walk_speed_multiplier: 1.04,
    skin_roughness: 0.42,
    sss_weight: 0.2,
    facial_guidance: 'Well-defined balanced bone structure, firm skin tension, lively focused eyes.',
    hair_beard_guidance: 'Thick full hair; light-to-moderate neat natural beard where historically fitting.',
    posture_and_motion: 'Tall upright spine, confident steady gait, fluid hand gestures.',
    voice_guidance: 'Clear resonant tone, balanced documentary energy.',
    ai_negative_extras: 'no sunken elderly eyes, no plastic airbrushed skin, no heavy forehead furrows',
    blendshapes_priority: ['blink_l_r', 'brow_focus', 'jaw_open', 'lip_funnel', 'smile_restrained'],
  },
  adult: {
    stage: 'adult',
    label_en: 'Adult',
    label_bn: 'প্রাপ্তবয়স্ক',
    age_range: '28–44',
    head_to_body_ratio: 7.5,
    height_scale_relative: 1.0,
    shoulder_width_scale: 1.0,
    spine_curve_deg: 0,
    head_scale: 1.0,
    walk_speed_multiplier: 1.0,
    skin_roughness: 0.46,
    sss_weight: 0.17,
    facial_guidance: 'Mature facial planes, subtle smile/expression lines, grounded steady gaze.',
    hair_beard_guidance: 'Dense mature hair and trimmed or full beard with minimal stray silver if late 30s–40s.',
    posture_and_motion: 'Composed balanced weight transfer, calm deliberate stride, restrained gestures.',
    voice_guidance: 'Warm grounded baritone/alto, measured calm delivery.',
    ai_negative_extras: 'no exaggerated cartoon proportions, no wax-smooth skin, no heavy elderly stoop',
    blendshapes_priority: ['blink_l_r', 'nasolabial_tension', 'brow_concern', 'jaw_open', 'lip_press'],
  },
  middle_aged: {
    stage: 'middle_aged',
    label_en: 'Middle-Aged',
    label_bn: 'মধ্যবয়সী',
    age_range: '45–59',
    head_to_body_ratio: 7.4,
    height_scale_relative: 0.99,
    shoulder_width_scale: 1.02,
    spine_curve_deg: 3,
    head_scale: 1.0,
    walk_speed_multiplier: 0.93,
    skin_roughness: 0.52,
    sss_weight: 0.14,
    facial_guidance: 'Defined nasolabial folds, light crow-feet around eyes, faint horizontal brow creases, weathered maturity.',
    hair_beard_guidance: 'Salt-and-pepper temples and beard flecks, natural slight thinning at crown.',
    posture_and_motion: 'Measured grounded pacing, economical authoritative gestures, thoughtful head nods.',
    voice_guidance: 'Resonant seasoned tone, unhurried cadence, firm clarity.',
    ai_negative_extras: 'no smooth teenager skin, no glossy plastic face, no extreme hunched frame',
    blendshapes_priority: ['blink_l_r', 'brow_crease_deep', 'nasolabial_fold', 'lip_press', 'jaw_open'],
  },
  elderly: {
    stage: 'elderly',
    label_en: 'Elderly',
    label_bn: 'বয়স্ক',
    age_range: '60–74',
    head_to_body_ratio: 7.2,
    height_scale_relative: 0.95,
    shoulder_width_scale: 0.94,
    spine_curve_deg: 7,
    head_scale: 1.01,
    walk_speed_multiplier: 0.8,
    skin_roughness: 0.6,
    sss_weight: 0.12,
    facial_guidance: 'Deep lived-in wrinkles, softer jawline contour, gentle weathered skin tone, warm observant eyes.',
    hair_beard_guidance: 'Predominantly silver-gray to white hair and beard with natural uneven strand density.',
    posture_and_motion: 'Slightly rounded shoulders, deliberate unhurried stride, occasional calm pausing breath.',
    voice_guidance: 'Warm textured elder voice, gentle breath cadence, reflective pacing.',
    ai_negative_extras: 'no smooth young skin, no jet-black dyed hair unless specified, no athletic sprinting',
    blendshapes_priority: ['blink_l_r', 'cheek_drop', 'brow_soft_sad', 'lip_pucker', 'jaw_open_gentle'],
  },
  very_elderly: {
    stage: 'very_elderly',
    label_en: 'Very Elderly',
    label_bn: 'অতিবৃদ্ধ',
    age_range: '75+',
    head_to_body_ratio: 6.9,
    height_scale_relative: 0.9,
    shoulder_width_scale: 0.88,
    spine_curve_deg: 13,
    head_scale: 1.03,
    walk_speed_multiplier: 0.62,
    skin_roughness: 0.68,
    sss_weight: 0.1,
    facial_guidance: 'Thinner parchment-fine weathered skin, deep brow and cheek creases, slightly recessed watchful eyes, subtle age spots.',
    hair_beard_guidance: 'Thin soft snow-white hair and sparse-to-full white beard with flyaway wisps.',
    posture_and_motion: 'Pronounced gentle forward stoop, slow careful steps, optional carved wooden walking staff support.',
    voice_guidance: 'Soft resonant fragile-yet-wise tone, deliberate longer pauses between phrases.',
    ai_negative_extras: 'no youthful tight cheeks, no glossy smooth forehead, no rapid modern movement',
    blendshapes_priority: ['blink_slow', 'cheek_hollow', 'brow_gentle', 'jaw_open_subtle', 'head_nod_slow'],
  },
};

export interface PolishPassDefinition {
  id: PolishPassId;
  label: string;
  description: string;
  prompt_directive: string;
  blender_note: string;
}

export const POLISH_PASS_DEFINITIONS: Record<PolishPassId, PolishPassDefinition> = {
  skin_pores_wrinkles: {
    id: 'skin_pores_wrinkles',
    label: 'Skin pores & age creases',
    description: 'Adds micro-pore breakup, forehead/cheek crease fidelity, and non-wax roughness variation.',
    prompt_directive: 'micro-textured natural skin pores, age-appropriate crease depth, subtle sun weathering, zero airbrushed sheen',
    blender_note: 'Layer dual-frequency micro-normal map + roughness breakup (0.36–0.68) with Random Walk SSS.',
  },
  eye_moisture_catchlight: {
    id: 'eye_moisture_catchlight',
    label: 'Eye moisture & catchlight',
    description: 'Separates wet cornea specular reflection from matte skin and adds subtle sclera tint.',
    prompt_directive: 'sharp natural cornea catchlight matching key light direction, slightly warm sclera edges, subtle tear-line moisture',
    blender_note: 'Separate refractive cornea shell (IOR 1.376, roughness 0.02) over textured iris mesh.',
  },
  cloth_weave_wear: {
    id: 'cloth_weave_wear',
    label: 'Cloth weave & hem wear',
    description: 'Introduces woven linen/wool fiber grain, tension folds, and lightly frayed hems.',
    prompt_directive: 'visible hand-loomed linen and wool weave texture, gravity-accurate elbow and sleeve folds, lightly worn cuffs and hems',
    blender_note: 'Anisotropic sheen shader + cotton/linen bump scale + subtle vertex-weight cloth pinning at shoulders.',
  },
  natural_asymmetry: {
    id: 'natural_asymmetry',
    label: 'Natural human asymmetry',
    description: 'Breaks robotic mirror symmetry across brows, eyelids, hair parting, and shoulder stance.',
    prompt_directive: 'subtle natural left-right facial asymmetry in brow height, eye squint, and draped fold spacing',
    blender_note: 'Apply 2–4% non-mirrored sculpt offset across brow arch, lip corner, and tunic drape.',
  },
  historical_weathering: {
    id: 'historical_weathering',
    label: 'Historical dust & patina',
    description: 'Grounds hems, sandals, leather belts, and brass accessories with era-authentic wear.',
    prompt_directive: 'light courtyard dust near lower garment hem, scuffed vegetable-tanned leather straps, aged matte brass patina',
    blender_note: 'Height-gradient ambient occlusion mask driving lower-hem dust albedo and roughness boost.',
  },
  hand_beard_detail: {
    id: 'hand_beard_detail',
    label: 'Hands, knuckles & beard strands',
    description: 'Prevents waxy melted hands and helmet-like hair/beard blocks.',
    prompt_directive: 'anatomically distinct five fingers with age-matched knuckles and tendons, natural flyaway hair and beard strands',
    blender_note: 'Separate tendon bump on metacarpals + particle/card hair clump variation with rim backlight translucency.',
  },
};

export const DEFAULT_POLISH_PASSES_BY_TIER: Record<PolishTier, PolishPassId[]> = {
  draft: ['cloth_weave_wear'],
  refined: ['skin_pores_wrinkles', 'eye_moisture_catchlight', 'cloth_weave_wear', 'hand_beard_detail'],
  hero_cinema: [...POLISH_PASS_IDS],
};

const ROLE_COSTUME_MAP: Record<
  RoleArchetype,
  {
    label: string;
    costumeLayers: string[];
    palette: string[];
    signatureProps: string[];
  }
> = {
  commoner: {
    label: 'Everyday Townsfolk / Commoner',
    costumeLayers: ['Undyed coarse linen undertunic', 'Earthy woven outer cloak', 'Simple leather belt', 'Stitched leather sandals'],
    palette: ['raw flax #d5cbb8', 'muted ochre #9f7c4f', 'umber leather #4a3728'],
    signatureProps: ['woven basket or clay pitcher'],
  },
  artisan: {
    label: 'Craftsman / Artisan',
    costumeLayers: ['Rolled-sleeve durable linen tunic', 'Heavy canvas or leather work apron', 'Simple wrapped head cloth', 'Dust-scuffed boots/sandals'],
    palette: ['stone linen #bfb6a3', 'walnut apron #5f4531', 'charcoal soot #36332f'],
    signatureProps: ['wooden mallet, reed pen, or brass caliper'],
  },
  scholar: {
    label: 'Scholar / Scribe',
    costumeLayers: ['Layered fine cotton/linen robe', 'Tailored dark wool mantle (taylasan/cloak)', 'Neatly wrapped modest turban', 'Supple indoor slippers'],
    palette: ['warm ivory #e0d7c3', 'deep indigo #28384a', 'burnished bronze #8f6b39'],
    signatureProps: ['stitched manuscript folio, reed pen, or brass astrolabe'],
  },
  merchant: {
    label: 'Merchant / Trader',
    costumeLayers: ['Structured patterned tunic', 'Richly woven sash belt', 'Weather-resistant wool traveling cloak', 'Reinforced leather pouch'],
    palette: ['deep teal #2a5c58', 'saffron accent #b98f43', 'aged saddle #523b2a'],
    signatureProps: ['brass balance scales, coin ledger, or sealed spice bundle'],
  },
  official: {
    label: 'Civic Official / Judge',
    costumeLayers: ['Crisp layered formal robe', 'Wide bordered outer mantle', 'Dignified structured headwear', 'Minimal engraved signet ring'],
    palette: ['cream silk-linen #e6dec9', 'slate olive #3d483e', 'muted antique gold #b89348'],
    signatureProps: ['sealed parchment scroll or ebony staff'],
  },
  traveler: {
    label: 'Traveler / Caravan Guide',
    costumeLayers: ['Dust-friendly layered tunic', 'Cross-body leather satchel & waterskin', 'Protective shoulder shawl/headscarf', 'Worn ankle boots'],
    palette: ['desert sand #c3b090', 'terracotta clay #8a563c', 'dark hide #3e3128'],
    signatureProps: ['walking staff, leather waterskin, or folded road map'],
  },
  custom: {
    label: 'Custom Historical Role',
    costumeLayers: ['Period-locked linen undertunic', 'Role-matched outer garment', 'Natural leather belt and footwear'],
    palette: ['neutral limestone #cfc7b5', 'warm charcoal #3e3a34', 'antique brass #b28d49'],
    signatureProps: ['role-appropriate historical hand prop'],
  },
};

const BUILD_MODIFIERS: Record<BuildType, { widthMult: number; promptDesc: string }> = {
  slender: { widthMult: 0.88, promptDesc: 'slender lean build with narrow shoulders' },
  average: { widthMult: 1.0, promptDesc: 'balanced average natural build' },
  broad: { widthMult: 1.12, promptDesc: 'broad-shouldered sturdy frame' },
  sturdy: { widthMult: 1.2, promptDesc: 'solid heavy-set grounded build' },
};

export interface ExtractedCharacterCandidate {
  suggested_name: string;
  inferred_age_stage: AgeStage;
  inferred_role: RoleArchetype;
  source_cue: string;
}

export function extractCharacterCandidatesFromScript(script: string): ExtractedCharacterCandidate[] {
  const sample = script.trim();
  if (!sample) return [];

  const rules: Array<{ re: RegExp; name: string; stage: AgeStage; role: RoleArchetype; cue: string }> = [
    { re: /\b(child|boy|girl|kid|son|daughter|orphan)\b|শিশু|ছেলে|মেয়ে|বালক|বালিকা|طفل|صبي/i, name: 'Young Child', stage: 'child', role: 'commoner', cue: 'youth/child keyword' },
    { re: /\b(teen|adolescent|youth|apprentice|student)\b|কিশোর|কিশোরী|ছাত্র|শিক্ষানবিশ|فتى|طالب/i, name: 'Apprentice Youth', stage: 'teen', role: 'artisan', cue: 'teen/apprentice keyword' },
    { re: /\b(young\s+man|young\s+woman|runner|messenger)\b|তরুণ|তরুণী|যুবক|যুবতী|شاب/i, name: 'Young Traveler', stage: 'young_adult', role: 'traveler', cue: 'young adult keyword' },
    { re: /\b(scribe|scholar|historian|teacher|astronomer|physician|hakim)\b|পণ্ডিত|ইতিহাসবিদ|শিক্ষক|লেখক|চিকিৎসক|عالم|مؤرخ/i, name: 'Historical Scholar', stage: 'adult', role: 'scholar', cue: 'scholar/scribe keyword' },
    { re: /\b(merchant|trader|caravan|shopkeeper)\b|ব্যবসায়ী|বণিক|সওদাগর|تاجر/i, name: 'Caravan Merchant', stage: 'middle_aged', role: 'merchant', cue: 'merchant keyword' },
    { re: /\b(judge|qadi|vizier|governor|caliph|official)\b|বিচারক|কাজি|উজির|শাসক|قاضي/i, name: 'Civic Judge', stage: 'middle_aged', role: 'official', cue: 'official/judge keyword' },
    { re: /\b(artisan|potter|blacksmith|carpenter|weaver|builder|architect)\b|কারিগর|তাঁতি|কামার|ছুতার|স্থপতি|حرفي/i, name: 'Master Artisan', stage: 'adult', role: 'artisan', cue: 'artisan keyword' },
    { re: /\b(elder|elderly|old\s+man|old\s+woman|grandfather|grandmother|sage)\b|বয়স্ক|বৃদ্ধ|বৃদ্ধা|দাদা|নানা|شيخ|عجوز/i, name: 'Village Elder', stage: 'elderly', role: 'scholar', cue: 'elder keyword' },
    { re: /\b(ancient|very\s+old|frail|centenarian|great-grandfather)\b|অতিবৃদ্ধ|অশীতিপর|জরাজীর্ণ/i, name: 'Aged Chronicler', stage: 'very_elderly', role: 'scholar', cue: 'very elderly keyword' },
  ];

  const found: ExtractedCharacterCandidate[] = [];
  const seen = new Set<string>();
  for (const r of rules) {
    if (r.re.test(sample) && !seen.has(r.name)) {
      seen.add(r.name);
      found.push({
        suggested_name: r.name,
        inferred_age_stage: r.stage,
        inferred_role: r.role,
        source_cue: r.cue,
      });
    }
  }
  return found.slice(0, 8);
}

export interface BuildAdaptiveCharacterInput {
  name?: string;
  script?: string;
  age_stage: AgeStage;
  build_type?: BuildType;
  role_archetype?: RoleArchetype;
  style_preset?: CharacterStylePreset;
  polish_tier?: PolishTier;
  enabled_polish_passes?: PolishPassId[];
  historical_period?: string;
  region?: string;
  skin_tone?: string;
  eye_color?: string;
  distinctive_traits?: string;
  custom_costume_note?: string;
  output_format?: OutputFormat;
  output_language?: string;
  existing_anchor_id?: string;
}

export interface AdaptiveCharacterSpecResult {
  ok: boolean;
  schema_version: string;
  execution_state: 'spec_only';
  honest_notice: string;
  character_id: string;
  master_anchor_id: string;
  name: string;
  age_profile: AgeStageProfile;
  build_type: BuildType;
  role_archetype: RoleArchetype;
  role_label: string;
  style_preset: CharacterStylePreset;
  polish_tier: PolishTier;
  enabled_polish_passes: PolishPassDefinition[];
  historical_period: string;
  region: string;
  output_format: OutputFormat;
  language_policy: LanguagePolicyResult;
  locked_identity_traits: string[];
  costume_layers: string[];
  color_palette: string[];
  signature_props: string[];
  ai_pack: {
    master_anchor_prompt: string;
    profile_turnaround_prompt: string;
    three_quarter_prompt: string;
    i2v_motion_prompt: string;
    negative_prompt: string;
  };
  parallax_25d_pack: {
    source_assumption: 'flat_image_requires_manual_or_segmentation_split';
    layers: Array<{ layer_id: string; part: string; z_depth: number; bleed_px: number; motion_note: string }>;
  };
  threejs_pack: {
    height_units_meters: number;
    head_scale_ratio: number;
    shoulder_width_scale: number;
    lod_triangle_budget: { lod0_hero: number; lod1_mid: number; lod2_crowd: number };
    skin_material: { roughness: number; metalness: 0; subsurface_hint: number };
    walk_speed_multiplier: number;
    idle_breathing_hz: number;
  };
  blender_pack: {
    disable_autoexec: true;
    armature_profile: string;
    spine_forward_bend_deg: number;
    height_meters: number;
    skin_shader_note: string;
    cloth_sim_note: string;
    blendshapes_priority: string[];
  };
  polish_checklist: string[];
  safeguards: IslamicSafeguardSummary;
  error_code?: 'SAFEGUARD_BLOCKED';
  error_message?: string;
}

export function buildAdaptiveCharacterSpec(
  input: BuildAdaptiveCharacterInput
): AdaptiveCharacterSpecResult {
  const name = sanitizeText(input.name?.trim() || 'Historical Character', 80);
  const period = sanitizeText(input.historical_period?.trim() || '10th-century Al-Andalus', 100);
  const region = sanitizeText(input.region?.trim() || 'Cordoba, Al-Andalus', 100);
  const buildType: BuildType = input.build_type ?? 'average';
  const role: RoleArchetype = input.role_archetype ?? 'scholar';
  const stylePreset: CharacterStylePreset = input.style_preset ?? 'photorealistic_documentary';
  const polishTier: PolishTier = input.polish_tier ?? 'refined';
  const format: OutputFormat = input.output_format ?? '16:9';
  const ageProfile = AGE_STAGE_MATRIX[input.age_stage] ?? AGE_STAGE_MATRIX.adult;
  const roleInfo = ROLE_COSTUME_MAP[role] ?? ROLE_COSTUME_MAP.custom;
  const buildInfo = BUILD_MODIFIERS[buildType];

  const activePassIds: PolishPassId[] =
    input.enabled_polish_passes && input.enabled_polish_passes.length > 0
      ? Array.from(new Set(input.enabled_polish_passes))
      : [...DEFAULT_POLISH_PASSES_BY_TIER[polishTier]];
  const enabledPasses = activePassIds.map((id) => POLISH_PASS_DEFINITIONS[id]);

  const slug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 18) || 'character';
  const characterId = `CHAR-${slug.toUpperCase()}-${ageProfile.stage.toUpperCase()}`;
  const masterAnchorId = input.existing_anchor_id?.trim() || `ANCHOR-${slug.toUpperCase()}-V1`;

  const combinedText = [
    name,
    input.script ?? '',
    period,
    region,
    input.distinctive_traits ?? '',
    input.custom_costume_note ?? '',
  ]
    .filter(Boolean)
    .join('\n');

  const languagePolicy = resolveLanguagePolicy(
    input.script?.trim() || name,
    undefined,
    input.output_language ?? 'auto'
  );
  const sg = checkIslamicAndHistoricalSafeguards(combinedText);
  const warnings = [...sg.warnings];
  const lower = combinedText.toLowerCase();
  if (lower.includes('hijaz') && lower.includes('ottoman')) {
    warnings.push('Mixed period risk: 7th-century Hijaz and Ottoman costume motifs appear together.');
  }
  if (lower.includes('cordoba') && lower.includes('alhambra')) {
    warnings.push('Mixed Andalusi centuries: 10th-c. Cordoba and 14th-c. Nasrid Granada attire appear together.');
  }

  const safeguards: IslamicSafeguardSummary = {
    prophetDepictionBlocked: sg.blocked,
    artisticReconstructionLabeled: true,
    dramatizedDialogueLabeled: true,
    warnings,
    blockers: sg.blocked ? [sg.blockReason ?? 'Blocked by HIWS Islamic Visual Safeguard.'] : [],
  };

  if (sg.blocked) {
    return {
      ok: false,
      schema_version: ADAPTIVE_CHARACTER_SCHEMA_VERSION,
      execution_state: 'spec_only',
      honest_notice: CHARACTER_HONEST_NOTICE,
      character_id: characterId,
      master_anchor_id: masterAnchorId,
      name,
      age_profile: ageProfile,
      build_type: buildType,
      role_archetype: role,
      role_label: roleInfo.label,
      style_preset: stylePreset,
      polish_tier: polishTier,
      enabled_polish_passes: [],
      historical_period: period,
      region,
      output_format: format,
      language_policy: languagePolicy,
      locked_identity_traits: [],
      costume_layers: [],
      color_palette: [],
      signature_props: [],
      ai_pack: {
        master_anchor_prompt: '',
        profile_turnaround_prompt: '',
        three_quarter_prompt: '',
        i2v_motion_prompt: '',
        negative_prompt: '',
      },
      parallax_25d_pack: {
        source_assumption: 'flat_image_requires_manual_or_segmentation_split',
        layers: [],
      },
      threejs_pack: {
        height_units_meters: 0,
        head_scale_ratio: 1,
        shoulder_width_scale: 1,
        lod_triangle_budget: { lod0_hero: 0, lod1_mid: 0, lod2_crowd: 0 },
        skin_material: { roughness: 0.46, metalness: 0, subsurface_hint: 0.17 },
        walk_speed_multiplier: 1,
        idle_breathing_hz: 0.25,
      },
      blender_pack: {
        disable_autoexec: true,
        armature_profile: 'blocked',
        spine_forward_bend_deg: 0,
        height_meters: 0,
        skin_shader_note: '',
        cloth_sim_note: '',
        blendshapes_priority: [],
      },
      polish_checklist: [],
      safeguards,
      error_code: 'SAFEGUARD_BLOCKED',
      error_message: sg.blockReason ?? 'Blocked by HIWS Islamic Visual Safeguard.',
    };
  }

  const skinTone = sanitizeText(input.skin_tone?.trim() || 'warm olive-bronze natural undertone', 80);
  const eyeColor = sanitizeText(input.eye_color?.trim() || 'deep dark brown expressive eyes', 60);
  const traits = sanitizeText(input.distinctive_traits?.trim() || 'subtle authentic facial character marks', 160);
  const customCostume = input.custom_costume_note?.trim()
    ? sanitizeText(input.custom_costume_note.trim(), 160)
    : '';

  const costumeLayers = customCostume
    ? [...roleInfo.costumeLayers, customCostume]
    : [...roleInfo.costumeLayers];

  const lockedIdentityTraits = [
    `Master Anchor ID: ${masterAnchorId}`,
    `Skin undertone: ${skinTone}`,
    `Eyes: ${eyeColor}`,
    `Distinctive markers: ${traits}`,
    `Palette lock: ${roleInfo.palette.join(', ')}`,
    'Preserve facial bone spacing & ear-eye ratio across ALL age progressions.',
  ];

  const stylePhrase =
    stylePreset === 'photorealistic_documentary'
      ? 'photorealistic historical documentary photography, 50mm lens, natural soft directional skylight'
      : stylePreset === 'stylized_3d'
        ? 'polished stylized 3D animated film character, clean silhouette, soft cinematic rim light'
        : 'rich painterly 2.5D illustrated documentary plate, crisp edges for parallax separation';

  const polishPhrase = enabledPasses.map((p) => p.prompt_directive).join('; ');
  const heightMeters = Number((1.72 * ageProfile.height_scale_relative).toFixed(2));
  const shoulderScale = Number((ageProfile.shoulder_width_scale * buildInfo.widthMult).toFixed(2));
  const lodBase = polishTier === 'hero_cinema' ? 28_000 : polishTier === 'refined' ? 14_000 : 6_500;

  const baseDesc = `${ageProfile.label_en} (${ageProfile.age_range} yrs, ~${ageProfile.head_to_body_ratio} heads tall), ${roleInfo.label}, ${period} (${region}), ${buildInfo.promptDesc}. Face: ${ageProfile.facial_guidance} Hair/Beard: ${ageProfile.hair_beard_guidance} Skin: ${skinTone}. Eyes: ${eyeColor}. Markers: ${traits}.`;

  const masterAnchorPrompt = `[MASTER ANCHOR ${masterAnchorId} · ${format}] ${stylePhrase}. Full-body front-facing neutral turnaround plate on solid flat warm-gray studio backdrop (#55524b). ${baseDesc} Costume: ${costumeLayers.join(', ')}. Posture: ${ageProfile.posture_and_motion} ${polishPhrase ? `Polish details: ${polishPhrase}.` : ''} Artistic historical reconstruction — never depict Prophet Muhammad ﷺ.`;

  const profileTurnaroundPrompt = `[SIDE PROFILE · ${masterAnchorId}] Exact same individual as ${masterAnchorId}, strict 90-degree side profile on solid neutral backdrop. Preserve nose bridge, jaw angle, spine curve (~${ageProfile.spine_curve_deg}°), and garment drape (${roleInfo.palette.join(', ')}). ${stylePhrase}.`;

  const threeQuarterPrompt = `[3/4 HERO PLATE · ${masterAnchorId}] Exact same individual as ${masterAnchorId}, 45-degree three-quarter view holding ${roleInfo.signatureProps[0]}. Warm directional key light (4200K) with subtle bounce fill. ${polishPhrase ? `${polishPhrase}.` : ''} ${stylePhrase}.`;

  const i2vMotionPrompt = `[I2V ACTION ONLY · Wardrobe Rule] Natural subtle breathing, gentle eye blinks, calm micro-expression shift, and measured movement matching ${ageProfile.label_en} cadence (${ageProfile.posture_and_motion}). Slow 5% dolly-in camera drift. (Wardrobe Rule: do NOT restate outfit colors or clothing nouns to avoid AI morphing.)`;

  const negativePrompt = [
    ageProfile.ai_negative_extras,
    'modern clothing, plastics, neon, wristwatch, eyeglasses unless specified',
    'extra fingers, warped hands, uncanny plastic skin, asymmetric glitch eyes',
    'mixed Islamic architectural centuries',
    'no visual depiction of Prophet Muhammad ﷺ',
  ].join(', ');

  const parallaxLayers = [
    { layer_id: 'CHR-L1-PROP', part: 'Foreground hand prop', z_depth: 0.15, bleed_px: 18, motion_note: 'Subtle secondary hand sway (±1.5px)' },
    { layer_id: 'CHR-L2-HEAD', part: 'Head & expression cutout', z_depth: 0.3, bleed_px: 24, motion_note: 'Micro head tilt + eye-blink overlay swap' },
    { layer_id: 'CHR-L3-ARMS', part: 'Arms & sleeves cutout', z_depth: 0.36, bleed_px: 20, motion_note: 'Gentle breathing shoulder rise' },
    { layer_id: 'CHR-L4-TORSO', part: 'Torso & layered robe', z_depth: 0.44, bleed_px: 28, motion_note: 'Vertical chest breathe loop (0.22–0.32 Hz)' },
    { layer_id: 'CHR-L5-SHADOW', part: 'Contact ground shadow', z_depth: 0.56, bleed_px: 12, motion_note: 'Soft multiply shadow locked to floor plane' },
  ];

  const polishChecklist = [
    `Verify ${ageProfile.label_en} silhouette reads cleanly at thumbnail size (~${ageProfile.head_to_body_ratio} heads tall).`,
    `Confirm Master Anchor ID (${masterAnchorId}) facial proportions stay identical across age jumps.`,
    'Apply Wardrobe Rule in all I2V motion prompts (motion & expression only).',
    ...enabledPasses.map((p) => `[${p.label}] ${p.blender_note}`),
  ];

  return {
    ok: true,
    schema_version: ADAPTIVE_CHARACTER_SCHEMA_VERSION,
    execution_state: 'spec_only',
    honest_notice: CHARACTER_HONEST_NOTICE,
    character_id: characterId,
    master_anchor_id: masterAnchorId,
    name,
    age_profile: ageProfile,
    build_type: buildType,
    role_archetype: role,
    role_label: roleInfo.label,
    style_preset: stylePreset,
    polish_tier: polishTier,
    enabled_polish_passes: enabledPasses,
    historical_period: period,
    region,
    output_format: format,
    language_policy: languagePolicy,
    locked_identity_traits: lockedIdentityTraits,
    costume_layers: costumeLayers,
    color_palette: roleInfo.palette,
    signature_props: roleInfo.signatureProps,
    ai_pack: {
      master_anchor_prompt: masterAnchorPrompt,
      profile_turnaround_prompt: profileTurnaroundPrompt,
      three_quarter_prompt: threeQuarterPrompt,
      i2v_motion_prompt: i2vMotionPrompt,
      negative_prompt: negativePrompt,
    },
    parallax_25d_pack: {
      source_assumption: 'flat_image_requires_manual_or_segmentation_split',
      layers: parallaxLayers,
    },
    threejs_pack: {
      height_units_meters: heightMeters,
      head_scale_ratio: ageProfile.head_scale,
      shoulder_width_scale: shoulderScale,
      lod_triangle_budget: {
        lod0_hero: lodBase,
        lod1_mid: Math.round(lodBase * 0.45),
        lod2_crowd: Math.round(lodBase * 0.14),
      },
      skin_material: {
        roughness: ageProfile.skin_roughness,
        metalness: 0,
        subsurface_hint: ageProfile.sss_weight,
      },
      walk_speed_multiplier: ageProfile.walk_speed_multiplier,
      idle_breathing_hz: ageProfile.stage === 'child' ? 0.34 : ageProfile.stage === 'very_elderly' ? 0.19 : 0.25,
    },
    blender_pack: {
      disable_autoexec: true,
      armature_profile: `humanoid_fk_ik_${ageProfile.stage}_${buildType}`,
      spine_forward_bend_deg: ageProfile.spine_curve_deg,
      height_meters: heightMeters,
      skin_shader_note: `Principled BSDF Random Walk SSS (${ageProfile.sss_weight}), base roughness ${ageProfile.skin_roughness}, age stage ${ageProfile.stage}.`,
      cloth_sim_note: `Multi-layer ${role} drapery (${costumeLayers.length} layers), pinned shoulders, cotton/linen stiffness profile.`,
      blendshapes_priority: ageProfile.blendshapes_priority,
    },
    polish_checklist: polishChecklist,
    safeguards,
  };
}

export function formatCharacterSpecMarkdown(spec: AdaptiveCharacterSpecResult): string {
  return [
    `# ${spec.name} — Adaptive Character Bible`,
    '',
    `> ${spec.honest_notice}`,
    '',
    `- **Character ID:** \`${spec.character_id}\``,
    `- **Master Anchor ID:** \`${spec.master_anchor_id}\``,
    `- **Life Stage:** ${spec.age_profile.label_en} / ${spec.age_profile.label_bn} (${spec.age_profile.age_range} yrs, ~${spec.age_profile.head_to_body_ratio} heads tall)`,
    `- **Build / Role:** ${spec.build_type} · ${spec.role_label}`,
    `- **Period / Region:** ${spec.historical_period} (${spec.region})`,
    `- **Polish Tier:** ${spec.polish_tier} (${spec.enabled_polish_passes.length} active pass(es))`,
    '',
    '## Locked Identity Traits',
    ...spec.locked_identity_traits.map((t) => `- ${t}`),
    '',
    '## Costume Layers & Palette',
    ...spec.costume_layers.map((c) => `- ${c}`),
    `- Palette: ${spec.color_palette.join(' · ')}`,
    '',
    '## AI Master Anchor Prompt',
    spec.ai_pack.master_anchor_prompt,
    '',
    '## I2V Motion Prompt (Wardrobe Rule)',
    spec.ai_pack.i2v_motion_prompt,
    '',
    '## Negative Prompt',
    spec.ai_pack.negative_prompt,
    '',
    '## Three.js & Blender Spec Summary',
    `- Height: ${spec.threejs_pack.height_units_meters} m | Spine curve: ${spec.blender_pack.spine_forward_bend_deg}° | Walk speed: ${spec.threejs_pack.walk_speed_multiplier}×`,
    `- LOD Triangles: ${spec.threejs_pack.lod_triangle_budget.lod0_hero} / ${spec.threejs_pack.lod_triangle_budget.lod1_mid} / ${spec.threejs_pack.lod_triangle_budget.lod2_crowd}`,
    `- Skin Shader: ${spec.blender_pack.skin_shader_note}`,
    `- Safety: \`--disable-autoexec\``,
    '',
    '## Polish Checklist',
    ...spec.polish_checklist.map((item) => `- [ ] ${item}`),
    '',
  ].join('\n');
}

export function formatCharacterSkillMarkdown(spec: AdaptiveCharacterSpecResult): string {
  return [
    '---',
    `name: adaptive-character-${spec.age_profile.stage.replace(/_/g, '-')}`,
    `title: "${spec.name} (${spec.age_profile.label_en})"` ,
    `description: "Polishable HIWS character skill for ${spec.name} (${spec.age_profile.age_range} yrs, ${spec.role_label}) across AI, 2.5D, Three.js, and Blender."`,
    `version: ${spec.schema_version}`,
    'category: "character-design"',
    'status: active',
    `tags: ["character-dna", "${spec.age_profile.stage}", "${spec.polish_tier}", "hybrid"]`,
    'dependencies: ["islamic-story-verification-gate", "adaptive-character-architect"]',
    '---',
    '',
    formatCharacterSpecMarkdown(spec),
  ].join('\n');
}
