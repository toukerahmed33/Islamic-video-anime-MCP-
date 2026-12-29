import type { SkillCategoryRecord } from '../types/models';

const CATEGORY_SEED_TIMESTAMP = '2026-12-26T12:00:00.000Z';

/**
 * The 13 predefined HIWS Phase 2 Skill Categories (A–M).
 * Preserved across migrations; users may add custom categories alongside these.
 */
export const PREDEFINED_SKILL_CATEGORIES: SkillCategoryRecord[] = [
  {
    id: 'historical-research',
    name: 'Historical Research',
    description: 'Primary and secondary source gathering, period scoping, and historiography workflows.',
    isCustom: false,
    orderIndex: 1,
    createdAt: CATEGORY_SEED_TIMESTAMP,
  },
  {
    id: 'islamic-source-verification',
    name: 'Islamic Source Verification',
    description: 'Distinguishing Quranic, hadith, chronicle, archaeological, and interpretive evidence.',
    isCustom: false,
    orderIndex: 2,
    createdAt: CATEGORY_SEED_TIMESTAMP,
  },
  {
    id: 'historical-geography',
    name: 'Historical Geography',
    description: 'Topography, river/canal basins, trade corridors, oasis ecology, and climate contexts.',
    isCustom: false,
    orderIndex: 3,
    createdAt: CATEGORY_SEED_TIMESTAMP,
  },
  {
    id: 'cultural-reconstruction',
    name: 'Cultural Reconstruction',
    description: 'Everyday social norms, crafts, markets, hospitality, foodways, and civic institutions.',
    isCustom: false,
    orderIndex: 4,
    createdAt: CATEGORY_SEED_TIMESTAMP,
  },
  {
    id: 'architecture-design',
    name: 'Architecture Design',
    description: 'Period-specific masonry, arch profiles, courtyards, street layouts, and ornament guardrails.',
    isCustom: false,
    orderIndex: 5,
    createdAt: CATEGORY_SEED_TIMESTAMP,
  },
  {
    id: 'character-design',
    name: 'Character Design',
    description: 'Respectful anonymous historical archetypes, occupations, age ranges, and body language.',
    isCustom: false,
    orderIndex: 6,
    createdAt: CATEGORY_SEED_TIMESTAMP,
  },
  {
    id: 'costume-design',
    name: 'Costume Design',
    description: 'Weaves, natural dyes, regional drapery, headwear, belts, and footwear by century and class.',
    isCustom: false,
    orderIndex: 7,
    createdAt: CATEGORY_SEED_TIMESTAMP,
  },
  {
    id: 'visual-production-25d-3d',
    name: '2.5D / 3D Visual Production',
    description: 'Layered parallax composition, depth planes, atmospheric drift, and 3D scene planning specs.',
    isCustom: false,
    orderIndex: 8,
    createdAt: CATEGORY_SEED_TIMESTAMP,
  },
  {
    id: 'cinematography',
    name: 'Cinematography',
    description: 'Lens choices, camera movement, framing discipline, and historical lighting plans.',
    isCustom: false,
    orderIndex: 9,
    createdAt: CATEGORY_SEED_TIMESTAMP,
  },
  {
    id: 'historical-storytelling',
    name: 'Historical Storytelling',
    description: 'Documentary narrative arcs, pacing, respectful framing, and factual narration drafting.',
    isCustom: false,
    orderIndex: 10,
    createdAt: CATEGORY_SEED_TIMESTAMP,
  },
  {
    id: 'audio-production',
    name: 'Audio Production',
    description: 'Ambient soundscapes, foley beds, voiceover clarity, and restrained acoustic mix specs.',
    isCustom: false,
    orderIndex: 11,
    createdAt: CATEGORY_SEED_TIMESTAMP,
  },
  {
    id: 'video-editing',
    name: 'Video Editing',
    description: 'Shot sequencing, hold durations, transitions, subtitle formatting, and color grade plans.',
    isCustom: false,
    orderIndex: 12,
    createdAt: CATEGORY_SEED_TIMESTAMP,
  },
  {
    id: 'historical-quality-control',
    name: 'Historical Quality Control',
    description: 'Anachronism audits, source citation checks, and respectful representation QA reviews.',
    isCustom: false,
    orderIndex: 13,
    createdAt: CATEGORY_SEED_TIMESTAMP,
  },
];
