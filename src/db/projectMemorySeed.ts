/**
 * Honest starter Project Memory & Continuity records for Phase 7,
 * linked directly to Phase 5's `proj-karkh-paper-story`, `pscn-karkh-01/02`,
 * and Phase 4's anonymous Abbasid Baghdad Copyist archetype.
 */

import type {
  CharacterBibleRecord,
  ContinuityRuleRecord,
  EnvironmentBibleRecord,
  MemoryRelationshipRecord,
  MemoryVersionRecord,
  ProductionDecisionRecord,
  ProjectMemoryEntryRecord,
} from '../types/models';

const TS = '2026-12-27T09:00:00.000Z';

export const SEED_PROJECT_MEMORY: ProjectMemoryEntryRecord[] = [
  {
    id: 'pmem-karkh-identity',
    projectId: 'proj-karkh-paper-story',
    category: 'Project Identity',
    title: 'Core Documentary Scope & Tone',
    content: 'Short 2.5D educational documentary centered on rag-paper workshops along the Karkh canal in Abbasid Baghdad. Calm scholarly pacing without sensationalized drama.',
    sourceReferences: 'proj-karkh-paper-story',
    uncertaintyNotes: 'Daily spoken exchanges are dramatized educational reconstructions.',
    tags: ['identity', 'scope', 'tone'],
    version: 1,
    createdAt: TS,
    updatedAt: TS,
  },
  {
    id: 'pmem-karkh-history',
    projectId: 'proj-karkh-paper-story',
    category: 'Historical Memory',
    title: 'Abbasid Rag-Paper Spread in Iraq',
    content: 'Documented expansion of rag-paper production and bookmen markets (suq al-warraqin) supported manuscript copying and scholarly circulation across early Abbasid Baghdad.',
    sourceReferences: 'src-paper-transmission-golden-age',
    uncertaintyNotes: 'Exact street layouts of individual 9th-century workshops are reconstructed from comparative archaeological and literary sources.',
    relatedSceneId: 'pscn-karkh-01',
    tags: ['abbasid', 'paper', 'baghdad'],
    version: 1,
    createdAt: TS,
    updatedAt: TS,
  },
  {
    id: 'pmem-karkh-prod',
    projectId: 'proj-karkh-paper-story',
    category: 'Production Memory',
    title: 'Visual Grammar & Audio Discipline',
    content: '16:9 @ 24fps, 2.5D illustrated depth with natural golden/courtyard bounce light. Voices dead-center foreground; music restrained modal oud underscore with explicit silence beats.',
    sourceReferences: 'mix-karkh-master',
    uncertaintyNotes: 'Musical instrumentation is marked as artistic interpretation.',
    tags: ['camera', 'audio', 'style'],
    version: 1,
    createdAt: TS,
    updatedAt: TS,
  },
];

export const SEED_CHARACTER_BIBLES: CharacterBibleRecord[] = [
  {
    id: 'cb-abbasid-copyist',
    projectId: 'proj-karkh-paper-story',
    stableCharacterId: 'CHAR-ABBASID-WARRAQ-01',
    name: 'Anonymous Baghdad Copyist (Warraq)',
    appearance: 'Middle-aged anonymous craftsperson archetype; calm focused posture, weathered ink-stained fingers, trimmed natural beard.',
    ageRange: '38–48',
    costumeRules: 'Matte unbleached linen inner tunic, muted wool outer robe, neatly wrapped off-white linen turban, leather satchel at left hip.',
    colorPalette: 'Unbleached ivory, warm taupe wool, dark walnut leather, restrained indigo trim.',
    personality: 'Patient, meticulous, understated pride in craft.',
    voice: 'Gentle mid-register adult voice; unhurried pace; marked dramatized when speaking lines.',
    expressions: 'Subtle concentration, gentle reassurance; avoid exaggerated cartoon expressions.',
    movement: 'Measured hand gestures; carefully shields dry rag paper from dust drafts.',
    props: 'Reed pens, brass inkwell, burnished wooden desk board, leather satchel.',
    visualReferences: 'vchar-abbasid-scribe, vcost-abbasid-scholar',
    forbiddenChanges: 'neon colors, modern wristwatch, sunglasses, plastic pen, glossy synthetic fabric',
    approvedVariations: 'Outer robe may be folded beside desk inside shaded workshop.',
    sceneIds: ['pscn-karkh-02'],
    version: 1,
    createdAt: TS,
    updatedAt: TS,
  },
];

export const SEED_ENVIRONMENT_BIBLES: EnvironmentBibleRecord[] = [
  {
    id: 'eb-karkh-canal',
    projectId: 'proj-karkh-paper-story',
    stableEnvironmentId: 'ENV-BAGHDAD-KARKH-01',
    location: 'Karkh Canal-Side Bookmen Quarter',
    historicalPeriod: 'Abbasid Caliphate',
    architecture: 'Low-rise baked mud-brick arcades, flat timber-beam roofs, recessed arched shop fronts, woven linen shade awnings.',
    geography: 'Narrow packed-earth embankment lane alongside calm Tigris side canal with date palms.',
    weather: 'Clear dry late-afternoon sky with fine warm dust haze.',
    lighting: 'Warm late-afternoon golden hour cross-light from camera-left against cool recessed arcade shade.',
    materials: 'Kiln-baked brick, lime plaster, raw cedar beams, woven reed baskets, linen awnings.',
    colors: 'Baked ochre, pale sand, muted cedar brown, shaded slate teal.',
    backgroundElements: 'Wooden skiff moored at quay, stacked rag-paper bundles, distant anonymous porters.',
    continuityRules: 'Keep warm key light on camera-left matching Scene 2 courtyard entrance; never show modern asphalt, electric poles, or glass curtain walls.',
    linkedSceneIds: ['pscn-karkh-01', 'pscn-karkh-02'],
    version: 1,
    createdAt: TS,
    updatedAt: TS,
  },
];

export const SEED_CONTINUITY_RULES: ContinuityRuleRecord[] = [
  {
    id: 'rule-no-modern-objects',
    projectId: 'proj-karkh-paper-story',
    title: 'No modern objects in historical scenes',
    level: 'Prohibited',
    scope: 'historical',
    description: 'Block anachronistic contemporary items such as smartphones, plastic bottles, cars, neon signage, or asphalt roads.',
    checkKeywords: ['smartphone', 'plastic', 'neon', 'wristwatch', 'asphalt', 'automobile', 'car engine'],
    suggestedCorrection: 'Replace with historically attested Abbasid materials (clay, reed, linen, wood, packed earth).',
    enabled: true,
    createdAt: TS,
    updatedAt: TS,
  },
  {
    id: 'rule-copyist-costume',
    projectId: 'proj-karkh-paper-story',
    title: 'Copyist maintains approved matte linen costume',
    level: 'Mandatory',
    scope: 'character',
    description: 'Anonymous Baghdad Copyist must retain matte unbleached linen tunic and turban across connected scenes.',
    checkKeywords: [],
    suggestedCorrection: 'Cross-check Character Bible CHAR-ABBASID-WARRAQ-01 before approving costume edits.',
    enabled: true,
    createdAt: TS,
    updatedAt: TS,
  },
  {
    id: 'rule-disclose-uncertainty',
    projectId: 'proj-karkh-paper-story',
    title: 'Disclose historical uncertainty & dramatization',
    level: 'Preferred',
    scope: 'historical',
    description: 'Clearly separate documented historical context from reconstructed dialogue and artistic music choices.',
    checkKeywords: [],
    suggestedCorrection: 'Attach source references and uncertainty notes to exported AI context packages.',
    enabled: true,
    createdAt: TS,
    updatedAt: TS,
  },
];

export const SEED_PRODUCTION_DECISIONS: ProductionDecisionRecord[] = [
  {
    id: 'dec-karkh-anon-cast',
    projectId: 'proj-karkh-paper-story',
    decision: 'Use anonymous artisan archetypes instead of named celebrity portraits',
    reason: 'Preserves historical humility and avoids fabricating physical details for insufficiently documented individuals.',
    decisionDate: '2026-12-27',
    relatedSceneId: 'pscn-karkh-02',
    relatedCharacterId: 'cb-abbasid-copyist',
    status: 'Approved',
    version: 1,
    createdAt: TS,
    updatedAt: TS,
  },
];

export const SEED_MEMORY_VERSIONS: MemoryVersionRecord[] = [
  {
    id: 'mver-pmem-karkh-identity-v1',
    projectId: 'proj-karkh-paper-story',
    entityType: 'memory',
    entityId: 'pmem-karkh-identity',
    version: 1,
    title: 'Core Documentary Scope & Tone',
    contentSnapshot: 'Short 2.5D educational documentary centered on rag-paper workshops along the Karkh canal in Abbasid Baghdad. Calm scholarly pacing without sensationalized drama.',
    changeNote: 'Initial approved project identity baseline.',
    savedAt: TS,
  },
];

export const SEED_MEMORY_RELATIONSHIPS: MemoryRelationshipRecord[] = [
  {
    id: 'mrel-dec-char',
    projectId: 'proj-karkh-paper-story',
    sourceType: 'decision',
    sourceId: 'dec-karkh-anon-cast',
    sourceLabel: 'Anonymous artisan archetypes',
    relationLabel: 'governs',
    targetType: 'character',
    targetId: 'cb-abbasid-copyist',
    targetLabel: 'Anonymous Baghdad Copyist (Warraq)',
    createdAt: TS,
  },
];
