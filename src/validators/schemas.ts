import { z } from 'zod';
import {
  ARCHITECTURE_BUILDING_TYPES,
  CHARACTER_CATEGORIES,
  CHARACTER_HISTORICAL_STATUSES,
  CLAIM_CATEGORIES,
  CLAIM_EPISTEMIC_TYPES,
  CLAIM_VERIFICATION_STATUSES,
  CONFIDENCE_LEVELS,
  COSTUME_VARIATION_TYPES,
  EVIDENCE_TYPES,
  HISTORICAL_SOURCE_TYPES,
  ISLAMIC_REPORT_CATEGORIES,
  KNOWLEDGE_CATEGORIES,
  MEMORY_CATEGORIES,
  RELATIONSHIP_ENTITY_TYPES,
  RELATIONSHIP_TYPES,
  SCENE_TEMPLATE_TYPES,
  VISUAL_ENVIRONMENT_KINDS,
  VISUAL_EVIDENCE_LEVELS,
  VISUAL_PROFILE_TARGETS,
  VISUAL_PROMPT_TYPES,
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
  ASPECT_RATIOS,
  SHOT_TYPES,
  CAMERA_MOVEMENTS,
  CINEMATIC_PROMPT_TYPES,
  AUDIO_TRACK_TYPES,
  CONTINUITY_STATUSES,
  CAMERA_ANGLES,
  LIGHTING_TYPES,
  AUDIO_PLAN_TYPES,
  SOUND_LIBRARY_CATEGORIES,
  VOLUME_PRIORITIES,
  PROJECT_MEMORY_CATEGORIES,
  CONTINUITY_RULE_LEVELS,
  WARNING_RESOLUTION_STATUSES,
  DECISION_STATUSES,
  GRAPH_ENTITY_TYPES,
  CONTEXT_PACKAGE_FORMATS,
  WORKFLOW_CATEGORIES,
  WORKFLOW_STATUSES,
  WORKFLOW_STEP_TYPES,
  WORKFLOW_STEP_SUBTYPES,
  APPROVAL_GATE_TYPES,
  WORKFLOW_ERROR_POLICIES,
  WORKFLOW_RUN_STATUSES,
  WORKFLOW_STEP_RUN_STATUSES,
  AI_PROVIDER_IDS,
  PROVIDER_CONNECTION_STATUSES,
  INTEGRATION_CATEGORIES,
  INTEGRATION_STATUSES,
} from '../types/models';

export const safeHttpUrlSchema = z
  .string()
  .trim()
  .max(1000, 'URL must be 1000 characters or fewer')
  .refine((val) => {
    if (!val) return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }, 'URL must start with http:// or https://');

export const skillIdSchema = z
  .string()
  .trim()
  .min(2, 'Skill ID must be at least 2 characters')
  .max(64, 'Skill ID must be 64 characters or fewer')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and hyphens only (e.g. abbasid-city-research)');

export const semverSchema = z
  .string()
  .trim()
  .regex(/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/, 'Version must follow semantic versioning (e.g. 1.0.0)');

export const skillStatusSchema = z.enum(['draft', 'active', 'disabled']);

export const skillSectionsSchema = z.object({
  roleAndExpertise: z.string().max(20_000),
  primaryObjective: z.string().max(20_000),
  requiredInputs: z.string().max(20_000),
  stepByStepWorkflow: z.string().max(40_000),
  rulesAndConstraints: z.string().max(20_000),
  researchRequirements: z.string().max(20_000),
  outputFormat: z.string().max(20_000),
  qualityChecklist: z.string().max(20_000),
  failureHandling: z.string().max(20_000),
});

export const skillCategorySchema = z.object({
  id: skillIdSchema,
  name: z.string().trim().min(2).max(100),
  description: z.string().max(500),
  isCustom: z.boolean(),
  orderIndex: z.number().int().min(0),
  createdAt: z.string().min(1),
});

export const skillDependencySchema = z.object({
  id: z.string().trim().min(3).max(140),
  skillId: skillIdSchema,
  dependsOnSkillId: skillIdSchema,
  note: z.string().max(300).optional(),
  createdAt: z.string().min(1),
});

export const skillTestRunSchema = z.object({
  id: z.string().trim().min(2).max(120),
  skillId: skillIdSchema,
  skillVersion: semverSchema,
  sampleInput: z.string().max(20_000),
  inputValues: z.record(z.string(), z.string()).optional(),
  missingFields: z.array(z.string()),
  warnings: z.array(z.string()),
  generatedPackage: z.string().max(200_000),
  createdAt: z.string().min(1),
});

export const skillFrontmatterSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Frontmatter "name" is required')
    .max(64, 'Frontmatter "name" must be 64 characters or fewer')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Agent Skills frontmatter "name" must be kebab-case'),
  description: z
    .string()
    .trim()
    .min(10, 'Frontmatter "description" must be at least 10 characters')
    .max(1024, 'Frontmatter "description" must be 1024 characters or fewer'),
  version: semverSchema.optional(),
  category: z.string().trim().min(2).max(64).optional(),
  status: skillStatusSchema.optional(),
  tags: z.array(z.string().trim().min(1).max(32)).max(12).optional(),
  license: z.string().trim().max(64).optional(),
  compatibility: z.string().trim().max(500).optional(),
});

export const skillRecordSchema = z.object({
  id: skillIdSchema,
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(5).max(1024),
  version: semverSchema,
  tags: z.array(z.string().trim().min(1).max(32)).max(12),
  markdownContent: z.string().min(1, 'Markdown content cannot be empty').max(200_000),
  enabled: z.boolean(),
  categoryId: z.string().trim().min(2).max(64).optional(),
  status: skillStatusSchema.optional(),
  sections: skillSectionsSchema.optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const historicalSourceSchema = z.object({
  id: z.string().trim().min(2).max(80),
  title: z.string().trim().min(3, 'Title is required').max(200),
  period: z.string().trim().min(2, 'Period is required').max(120),
  category: z.enum(KNOWLEDGE_CATEGORIES),
  region: z.string().trim().min(2, 'Region is required').max(120),
  description: z.string().trim().min(10, 'Description should be at least 10 characters').max(5000),
  sources: z.array(z.string().trim().min(1).max(300)).min(1, 'Provide at least one source or mark as "None cited yet"'),
  evidenceType: z.enum(EVIDENCE_TYPES),
  confidenceLevel: z.enum(CONFIDENCE_LEVELS),
  historicalNotes: z.string().max(5000),
  reconstructionNotes: z.string().max(5000),
  authorOrCompiler: z.string().trim().max(240).optional(),
  sourceType: z.enum(HISTORICAL_SOURCE_TYPES).optional(),
  publicationInfo: z.string().trim().max(500).optional(),
  originalLanguage: z.string().trim().max(100).optional(),
  publicationDate: z.string().trim().max(80).optional(),
  pageOrChapter: z.string().trim().max(120).optional(),
  url: safeHttpUrlSchema.optional(),
  citation: z.string().trim().max(1000).optional(),
  reliabilityAssessment: z.string().trim().max(2000).optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const historicalPeriodSchema = z.object({
  id: z.string().trim().min(2).max(100),
  name: z.string().trim().min(2, 'Period name is required').max(160),
  alternativeNames: z.array(z.string().trim().min(1).max(120)).max(20),
  startDate: z.string().trim().min(1, 'Start date is required (approximate allowed)').max(80),
  endDate: z.string().trim().min(1, 'End date is required (approximate allowed)').max(80),
  region: z.string().trim().min(2, 'Region is required').max(160),
  historicalContext: z.string().max(5000),
  politicalContext: z.string().max(5000),
  culturalContext: z.string().max(5000),
  majorEvents: z.array(z.string().trim().min(1).max(200)).max(60),
  importantFigures: z.array(z.string().trim().min(1).max(200)).max(60),
  references: z.array(z.string().trim().min(1).max(400)).max(60),
  notes: z.string().max(5000),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const historicalEventSchema = z.object({
  id: z.string().trim().min(2).max(100),
  title: z.string().trim().min(2, 'Event title is required').max(200),
  dateText: z.string().trim().min(1, 'Date or approximate date range is required').max(100),
  endDateText: z.string().trim().max(100).optional(),
  locationId: z.string().trim().max(100).optional(),
  locationName: z.string().trim().max(160).optional(),
  periodId: z.string().trim().max(100).optional(),
  periodName: z.string().trim().max(160).optional(),
  description: z.string().max(6000),
  participants: z.array(z.string().trim().min(1).max(160)).max(60),
  causes: z.string().max(4000),
  consequences: z.string().max(4000),
  relatedEventIds: z.array(z.string().trim().min(1).max(100)).max(60),
  claimIds: z.array(z.string().trim().min(1).max(100)).max(60),
  sourceIds: z.array(z.string().trim().min(1).max(100)).max(60),
  confidenceLevel: z.enum(CONFIDENCE_LEVELS),
  uncertaintyNotes: z.string().max(3000).optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const historicalFigureSchema = z.object({
  id: z.string().trim().min(2).max(100),
  name: z.string().trim().min(2, 'Figure name is required').max(180),
  alternativeNames: z.array(z.string().trim().min(1).max(140)).max(25),
  birthDate: z.string().trim().max(80),
  deathDate: z.string().trim().max(80),
  historicalRole: z.string().trim().min(2, 'Historical role is required').max(180),
  periodId: z.string().trim().max(100).optional(),
  periodName: z.string().trim().max(160).optional(),
  locations: z.array(z.string().trim().min(1).max(160)).max(40),
  biography: z.string().max(8000),
  knownActivities: z.string().max(4000),
  relationshipsText: z.string().max(4000),
  references: z.array(z.string().trim().min(1).max(400)).max(60),
  confidenceLevel: z.enum(CONFIDENCE_LEVELS),
  uncertaintyNotes: z.string().max(4000),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const historicalClaimSchema = z.object({
  id: z.string().trim().min(2).max(100),
  statement: z.string().trim().min(5, 'Claim statement must be at least 5 characters').max(3000),
  category: z.enum(CLAIM_CATEGORIES),
  relatedPeriodId: z.string().trim().max(100).optional(),
  relatedEventId: z.string().trim().max(100).optional(),
  relatedFigureId: z.string().trim().max(100).optional(),
  relatedLocationId: z.string().trim().max(100).optional(),
  supportingSourceIds: z.array(z.string().trim().min(1).max(100)).max(60),
  contradictingSourceIds: z.array(z.string().trim().min(1).max(100)).max(60),
  evidenceSummary: z.string().max(5000),
  verificationStatus: z.enum(CLAIM_VERIFICATION_STATUSES),
  epistemicType: z.enum(CLAIM_EPISTEMIC_TYPES),
  notes: z.string().max(4000),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const historicalLocationSchema = z.object({
  id: z.string().trim().min(2).max(100),
  historicalName: z.string().trim().min(2, 'Historical name is required').max(160),
  modernName: z.string().trim().max(160),
  region: z.string().trim().min(2, 'Region is required').max(160),
  periodId: z.string().trim().max(100).optional(),
  periodName: z.string().trim().max(160).optional(),
  latitude: z.number().min(-90, 'Latitude must be between -90 and 90').max(90, 'Latitude must be between -90 and 90').optional(),
  longitude: z.number().min(-180, 'Longitude must be between -180 and 180').max(180, 'Longitude must be between -180 and 180').optional(),
  politicalControl: z.string().max(1000),
  relatedEvents: z.array(z.string().trim().min(1).max(200)).max(60),
  description: z.string().max(5000),
  sourceIds: z.array(z.string().trim().min(1).max(100)).max(60),
  confidenceLevel: z.enum(CONFIDENCE_LEVELS),
  notes: z.string().max(4000),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const historicalRelationshipSchema = z.object({
  id: z.string().trim().min(3).max(220),
  sourceType: z.enum(RELATIONSHIP_ENTITY_TYPES),
  sourceId: z.string().trim().min(2).max(100),
  relationType: z.enum(RELATIONSHIP_TYPES),
  targetType: z.enum(RELATIONSHIP_ENTITY_TYPES),
  targetId: z.string().trim().min(2).max(100),
  note: z.string().max(500).optional(),
  createdAt: z.string().min(1),
});

export const islamicReferenceSchema = z.object({
  id: z.string().trim().min(2).max(100),
  title: z.string().trim().min(2, 'Title is required').max(200),
  reportCategory: z.enum(ISLAMIC_REPORT_CATEGORIES),
  verificationStatus: z.enum(CLAIM_VERIFICATION_STATUSES),
  surahName: z.string().trim().max(120).optional(),
  surahNumber: z.number().int().min(1).max(114).optional(),
  ayahRange: z.string().trim().max(60).optional(),
  hadithCollection: z.string().trim().max(160).optional(),
  hadithNumber: z.string().trim().max(80).optional(),
  narrator: z.string().trim().max(240).optional(),
  arabicText: z.string().max(8000).optional(),
  translation: z.string().max(8000).optional(),
  grading: z.string().trim().max(160).optional(),
  gradingScholar: z.string().trim().max(200).optional(),
  explanation: z.string().max(6000),
  tafsirReference: z.string().max(4000),
  scholarlyDisagreement: z.string().max(4000),
  sourceIds: z.array(z.string().trim().min(1).max(100)).max(60),
  notes: z.string().max(4000),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const periodRecordSchema = z.object({
  id: z.string().trim().min(2).max(80),
  name: z.string().trim().min(2).max(120),
  dateRange: z.string().trim().min(2).max(80),
  orderIndex: z.number().int().min(0),
  summary: z.string().max(4000),
  architecturalGuardrails: z.string().max(4000),
  clothingGuardrails: z.string().max(4000),
  notes: z.string().max(4000),
  updatedAt: z.string().min(1),
});

export const cityProfileSchema = z.object({
  id: z.string().trim().min(2).max(80),
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(80),
  period: z.string().trim().min(2).max(120),
  geography: z.string().max(2000),
  architecture: z.string().max(2000),
  urbanLayout: z.string().max(2000),
  socialActivities: z.string().max(2000),
  markets: z.string().max(2000),
  transportation: z.string().max(2000),
  clothing: z.string().max(2000),
  food: z.string().max(2000),
  knownSources: z.string().max(2000),
  visualReconstructionNotes: z.string().max(2000),
  confidenceLevel: z.enum(CONFIDENCE_LEVELS),
  updatedAt: z.string().min(1),
});

export const claimRecordSchema = z.object({
  id: z.string().trim().min(2).max(80),
  sourceId: z.string().optional(),
  statement: z.string().trim().min(5).max(2000),
  period: z.string().trim().min(2).max(120),
  evidenceType: z.enum(EVIDENCE_TYPES),
  confidenceLevel: z.enum(CONFIDENCE_LEVELS),
  notes: z.string().max(2000),
  updatedAt: z.string().min(1),
});

export const characterProfileSchema = z.object({
  id: z.string().trim().min(2).max(80),
  name: z.string().trim().min(2).max(140),
  category: z.enum(CHARACTER_CATEGORIES),
  period: z.string().trim().min(2).max(120),
  region: z.string().trim().min(2).max(120),
  occupation: z.string().max(200),
  ageRange: z.string().max(80),
  clothing: z.string().max(2000),
  appearanceDescription: z.string().max(2000),
  props: z.string().max(1000),
  bodyLanguage: z.string().max(1000),
  referenceNotes: z.string().max(2000),
  historicalConfidence: z.enum(CONFIDENCE_LEVELS),
  updatedAt: z.string().min(1),
});

export const environmentProfileSchema = z.object({
  id: z.string().trim().min(2).max(80),
  name: z.string().trim().min(2).max(140),
  period: z.string().trim().min(2).max(120),
  cityOrRegion: z.string().max(140),
  environmentType: z.string().max(140),
  materials: z.string().max(1500),
  lightingNotes: z.string().max(1500),
  soundscapeNotes: z.string().max(1500),
  reconstructionNotes: z.string().max(2000),
  confidenceLevel: z.enum(CONFIDENCE_LEVELS),
  updatedAt: z.string().min(1),
});

export const sceneTemplateSchema = z.object({
  id: z.string().trim().min(2).max(80),
  title: z.string().trim().min(2).max(180),
  sceneType: z.enum(SCENE_TEMPLATE_TYPES),
  period: z.string().trim().min(2).max(120),
  location: z.string().max(200),
  environment: z.string().max(2000),
  characters: z.string().max(1500),
  activities: z.string().max(1500),
  props: z.string().max(1500),
  camera: z.string().max(1000),
  lighting: z.string().max(1000),
  animation: z.string().max(1000),
  audio: z.string().max(1000),
  visualStyle: z.string().max(1000),
  duration: z.string().max(80),
  historicalStatus: z.enum(EVIDENCE_TYPES),
  notes: z.string().max(2000),
  updatedAt: z.string().min(1),
});

export const reusableTemplateSchema = z.object({
  id: z.string().trim().min(2).max(80),
  kind: z.enum(['camera', 'lighting', 'audio', 'editing', 'prompt', 'costume']),
  category: z.string().trim().min(2).max(120),
  name: z.string().trim().min(2).max(160),
  period: z.string().max(120),
  description: z.string().max(1000),
  body: z.string().max(10000),
  tags: z.array(z.string().trim().min(1).max(32)).max(12),
  updatedAt: z.string().min(1),
});

export const memoryAssetSchema = z.object({
  id: z.string().trim().min(2).max(80),
  assetKind: z.literal('memory'),
  category: z.enum(MEMORY_CATEGORIES),
  title: z.string().trim().min(2).max(160),
  content: z.string().max(10000),
  period: z.string().max(120),
  version: z.number().int().min(1),
  history: z.array(
    z.object({
      version: z.number().int().min(1),
      title: z.string(),
      content: z.string(),
      savedAt: z.string(),
      note: z.string(),
    })
  ),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const skillVersionSchema = z.object({
  id: z.string().trim().min(2).max(120),
  skillId: z.string().trim().min(2).max(64),
  version: semverSchema,
  name: z.string().trim().min(1).max(120),
  description: z.string().max(1024),
  tags: z.array(z.string().max(32)),
  markdownContent: z.string().max(200_000),
  savedAt: z.string().min(1),
  changeNote: z.string().max(300),
  categoryId: z.string().trim().min(2).max(64).optional(),
  status: skillStatusSchema.optional(),
  sections: skillSectionsSchema.optional(),
});

export const settingRecordSchema = z.object({
  key: z.string().trim().min(1).max(80),
  value: z.string().max(4000),
  updatedAt: z.string().min(1),
});

/* =========================================================================
 * Phase 4: Historical Visual Production Studio schemas
 * ========================================================================= */

export const visualEntityLinksSchema = z.object({
  periodId: z.string().trim().max(100).optional(),
  locationId: z.string().trim().max(100).optional(),
  sourceIds: z.array(z.string().trim().min(1).max(100)).max(60),
  claimIds: z.array(z.string().trim().min(1).max(100)).max(60),
  relatedCharacterIds: z.array(z.string().trim().min(1).max(100)).max(60),
  relatedEnvironmentIds: z.array(z.string().trim().min(1).max(100)).max(60),
  costumeIds: z.array(z.string().trim().min(1).max(100)).max(40).optional(),
});

export const visualCharacterProfileSchema = z.object({
  id: z.string().trim().min(2).max(100),
  characterCode: z.string().trim().min(2, 'Character ID is required').max(60),
  name: z.string().trim().min(2, 'Character name is required').max(160),
  historicalStatus: z.enum(CHARACTER_HISTORICAL_STATUSES),
  portraitEvidenceNote: z.string().max(1500).optional(),
  periodId: z.string().trim().max(100).optional(),
  periodLabel: z.string().trim().min(2, 'Historical period is required').max(160),
  region: z.string().trim().min(2, 'Region is required').max(160),
  ageRange: z.string().max(80),
  role: z.string().trim().min(2, 'Character role is required').max(160),
  personality: z.string().max(2000),
  background: z.string().max(4000),
  generalAppearance: z.string().max(2000),
  facialStructure: z.string().max(1500),
  hairAndBeard: z.string().max(1500),
  bodyProportions: z.string().max(1500),
  distinguishingFeatures: z.string().max(1500),
  posture: z.string().max(1500),
  expressions: z.string().max(1500),
  frontView: z.string().max(2000),
  sideView: z.string().max(2000),
  backView: z.string().max(2000),
  fullBody: z.string().max(2000),
  closeUp: z.string().max(2000),
  colorPalette: z.string().max(1000),
  accessories: z.string().max(1500),
  referenceImageUrls: z.array(safeHttpUrlSchema).max(12),
  evidenceLevel: z.enum(VISUAL_EVIDENCE_LEVELS),
  uncertaintyNotes: z.string().max(3000),
  links: visualEntityLinksSchema,
  completedSpec: z.boolean(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const costumeProfileSchema = z.object({
  id: z.string().trim().min(2).max(100),
  name: z.string().trim().min(2, 'Costume name is required').max(160),
  periodId: z.string().trim().max(100).optional(),
  periodLabel: z.string().trim().min(2, 'Period is required').max(160),
  region: z.string().trim().min(2, 'Region is required').max(160),
  socialContext: z.string().max(500),
  material: z.string().max(1000),
  fabric: z.string().max(1000),
  color: z.string().max(1000),
  garmentLayers: z.string().max(2000),
  headwear: z.string().max(1000),
  footwear: z.string().max(1000),
  accessories: z.string().max(1000),
  constructionDetails: z.string().max(2000),
  supportingEvidence: z.string().max(3000),
  uncertaintyNotes: z.string().max(3000),
  variations: z.array(
    z.object({
      context: z.enum(COSTUME_VARIATION_TYPES),
      description: z.string().max(2000),
    })
  ),
  evidenceLevel: z.enum(VISUAL_EVIDENCE_LEVELS),
  links: visualEntityLinksSchema,
  completedSpec: z.boolean(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const architectureProfileSchema = z.object({
  id: z.string().trim().min(2).max(100),
  name: z.string().trim().min(2, 'Architecture name is required').max(160),
  buildingType: z.enum(ARCHITECTURE_BUILDING_TYPES),
  periodId: z.string().trim().max(100).optional(),
  periodLabel: z.string().trim().min(2, 'Period is required').max(160),
  region: z.string().trim().min(2, 'Region is required').max(160),
  materials: z.string().max(2000),
  structuralFeatures: z.string().max(2000),
  roofDesign: z.string().max(1500),
  doorsAndWindows: z.string().max(1500),
  interiorLayout: z.string().max(2000),
  decorativeElements: z.string().max(2000),
  lighting: z.string().max(1500),
  historicalEvidence: z.string().max(3000),
  reconstructionNotes: z.string().max(3000),
  evidenceLevel: z.enum(VISUAL_EVIDENCE_LEVELS),
  links: visualEntityLinksSchema,
  completedSpec: z.boolean(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const visualEnvironmentProfileSchema = z.object({
  id: z.string().trim().min(2).max(100),
  name: z.string().trim().min(2, 'Environment name is required').max(160),
  environmentKind: z.enum(VISUAL_ENVIRONMENT_KINDS),
  periodId: z.string().trim().max(100).optional(),
  periodLabel: z.string().trim().min(2, 'Period is required').max(160),
  geography: z.string().max(1500),
  climate: z.string().max(800),
  terrain: z.string().max(1500),
  vegetation: z.string().max(1200),
  waterSources: z.string().max(1200),
  settlementDensity: z.string().max(800),
  streets: z.string().max(1500),
  buildings: z.string().max(1500),
  marketActivities: z.string().max(1500),
  dailyLife: z.string().max(1500),
  timeOfDay: z.string().max(400),
  weather: z.string().max(400),
  atmosphere: z.string().max(1500),
  evidenceLevel: z.enum(VISUAL_EVIDENCE_LEVELS),
  uncertaintyNotes: z.string().max(3000),
  links: visualEntityLinksSchema,
  completedSpec: z.boolean(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const visualStylePresetSchema = z.object({
  id: z.string().trim().min(2).max(100),
  name: z.string().trim().min(2, 'Style name is required').max(140),
  description: z.string().max(1500),
  artDirection: z.string().max(2500),
  renderingGuidance: z.string().max(2500),
  cameraBias: z.string().max(1200),
  lightingBias: z.string().max(1200),
  negativeConstraints: z.string().max(2000),
  isDefault: z.boolean(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const visualReferenceSchema = z.object({
  id: z.string().trim().min(2).max(100),
  title: z.string().trim().min(2, 'Reference title is required').max(180),
  targetType: z.enum(VISUAL_PROFILE_TARGETS),
  targetId: z.string().trim().max(100).optional(),
  description: z.string().max(3000),
  referenceUrl: safeHttpUrlSchema.optional(),
  sourceCitation: z.string().max(1000),
  evidenceLevel: z.enum(VISUAL_EVIDENCE_LEVELS),
  notes: z.string().max(2000),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const characterConsistencySheetSchema = z.object({
  id: z.string().trim().min(2).max(100),
  characterId: z.string().trim().min(2).max(100),
  title: z.string().trim().min(2).max(180),
  identitySummary: z.string().max(3000),
  appearanceRules: z.string().max(3000),
  clothingRules: z.string().max(3000),
  colorPalette: z.string().max(1500),
  personality: z.string().max(2000),
  voiceDescription: z.string().max(2000),
  expressions: z.string().max(2000),
  movementCharacteristics: z.string().max(2000),
  continuityRules: z.string().max(3000),
  reusableAcrossScenes: z.array(z.string().trim().min(1).max(180)).max(60),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const visualPromptSectionsSchema = z.object({
  subject: z.string().max(4000),
  historicalContext: z.string().max(4000),
  physicalDetails: z.string().max(4000),
  materials: z.string().max(4000),
  lighting: z.string().max(3000),
  camera: z.string().max(3000),
  composition: z.string().max(3000),
  artDirection: z.string().max(4000),
  environment: z.string().max(4000),
  qualityRequirements: z.string().max(3000),
  negativeConstraints: z.string().max(4000),
});

export const visualPromptTemplateSchema = z.object({
  id: z.string().trim().min(2).max(100),
  title: z.string().trim().min(2, 'Prompt title is required').max(180),
  promptType: z.enum(VISUAL_PROMPT_TYPES),
  visualStyleId: z.string().trim().max(100).optional(),
  visualStyleName: z.string().max(140),
  evidenceLevel: z.enum(VISUAL_EVIDENCE_LEVELS),
  characterId: z.string().trim().max(100).optional(),
  costumeId: z.string().trim().max(100).optional(),
  architectureId: z.string().trim().max(100).optional(),
  environmentId: z.string().trim().max(100).optional(),
  sections: visualPromptSectionsSchema,
  editedFinalPrompt: z.string().max(40_000),
  safeguardNotice: z.string().max(1500).optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const productionProjectSchema = z.object({
  id: z.string().trim().min(2).max(100),
  title: z.string().trim().min(2, 'Project title is required').max(180),
  description: z.string().max(4000),
  category: z.enum(PROJECT_CATEGORIES),
  historicalPeriod: z.string().trim().min(1, 'Historical period is required').max(140),
  region: z.string().max(180),
  language: z.string().max(80),
  targetAudience: z.string().max(240),
  visualStyle: z.string().max(200),
  aspectRatio: z.enum(ASPECT_RATIOS),
  targetDurationSec: z.number().finite().min(0).max(86_400),
  frameRate: z.string().max(40),
  resolutionTarget: z.string().max(80),
  status: z.enum(PROJECT_STATUSES),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const scriptChapterSchema = z.object({
  id: z.string().trim().min(1).max(100),
  title: z.string().trim().min(1).max(200),
  narration: z.string().max(20_000),
  dialogue: z.string().max(20_000),
  sceneDescriptions: z.string().max(20_000),
});

export const scriptAnalysisReviewSchema = z.object({
  characters: z.array(z.string().max(160)).max(200),
  locations: z.array(z.string().max(200)).max(200),
  historicalEvents: z.array(z.string().max(240)).max(200),
  narrationLines: z.array(z.string().max(1000)).max(500),
  dialogueLines: z.array(z.string().max(1000)).max(500),
  transitions: z.array(z.string().max(240)).max(200),
  estimatedSceneCount: z.number().int().min(0).max(1000),
  estimatedDurationSec: z.number().finite().min(0).max(86_400),
  analyzedAt: z.string().min(1),
});

export const scriptRecordSchema = z.object({
  id: z.string().trim().min(2).max(100),
  projectId: z.string().trim().min(2).max(100),
  title: z.string().trim().min(2, 'Script title is required').max(180),
  originalContent: z.string().max(200_000),
  sourceFormat: z.enum(['manual', 'markdown', 'txt']),
  chapters: z.array(scriptChapterSchema).max(200),
  analysisReview: scriptAnalysisReviewSchema.optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const sceneLinkedSnapshotsSchema = z.object({
  characterUpdatedAt: z.record(z.string(), z.string()),
  costumeUpdatedAt: z.record(z.string(), z.string()),
  architectureUpdatedAt: z.record(z.string(), z.string()),
  environmentUpdatedAt: z.record(z.string(), z.string()),
  knowledgeUpdatedAt: z.record(z.string(), z.string()),
});

export const productionSceneSchema = z.object({
  id: z.string().trim().min(2).max(100),
  projectId: z.string().trim().min(2).max(100),
  sceneCode: z.string().trim().min(1).max(40),
  sceneNumber: z.number().int().min(1).max(10_000),
  title: z.string().trim().min(2, 'Scene title is required').max(180),
  description: z.string().max(5000),
  period: z.string().max(160),
  location: z.string().max(200),
  timeOfDay: z.string().max(120),
  weather: z.string().max(120),
  lightingSummary: z.string().max(600),
  charactersText: z.string().max(1500),
  environmentText: z.string().max(2000),
  action: z.string().max(4000),
  dialogue: z.string().max(8000),
  narration: z.string().max(8000),
  soundEffects: z.string().max(1500),
  musicDirection: z.string().max(1500),
  props: z.string().max(1500),
  transitionNote: z.string().max(1000),
  estimatedDurationSec: z.number().finite().min(0).max(36_000),
  continuityNotes: z.string().max(3000),
  linkedCharacterIds: z.array(z.string().max(100)).max(80),
  linkedCostumeIds: z.array(z.string().max(100)).max(80),
  linkedArchitectureIds: z.array(z.string().max(100)).max(80),
  linkedEnvironmentIds: z.array(z.string().max(100)).max(80),
  linkedKnowledgeSourceIds: z.array(z.string().max(100)).max(80),
  linkedSnapshots: sceneLinkedSnapshotsSchema,
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const shotRecordSchema = z.object({
  id: z.string().trim().min(2).max(100),
  projectId: z.string().trim().min(2).max(100),
  sceneId: z.string().trim().min(2).max(100),
  shotCode: z.string().trim().min(1).max(40),
  shotNumber: z.number().int().min(1).max(10_000),
  shotType: z.enum(SHOT_TYPES),
  cameraAngle: z.string().max(200),
  cameraMovement: z.enum(CAMERA_MOVEMENTS),
  lensSuggestion: z.string().max(140),
  subject: z.string().max(800),
  action: z.string().max(2000),
  composition: z.string().max(1500),
  lighting: z.string().max(1000),
  durationSec: z.number().finite().min(0).max(3600),
  transition: z.string().max(240),
  dialogueOrNarration: z.string().max(3000),
  audioCues: z.string().max(1500),
  visualPrompt: z.string().max(20_000),
  promptType: z.enum(CINEMATIC_PROMPT_TYPES).optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const storyboardPanelSchema = z.object({
  id: z.string().trim().min(2).max(100),
  projectId: z.string().trim().min(2).max(100),
  sceneId: z.string().trim().min(2).max(100),
  shotId: z.string().trim().max(100).optional(),
  panelOrder: z.number().int().min(1).max(10_000),
  sceneNumberLabel: z.string().max(40),
  shotNumberLabel: z.string().max(40),
  frameDescription: z.string().max(3000),
  composition: z.string().max(1500),
  characterPosition: z.string().max(800),
  cameraAngle: z.string().max(240),
  movementNotes: z.string().max(600),
  lighting: z.string().max(600),
  dialogue: z.string().max(2000),
  durationSec: z.number().finite().min(0).max(3600),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const audioTrackSchema = z.object({
  id: z.string().trim().min(2).max(100),
  projectId: z.string().trim().min(2).max(100),
  sceneId: z.string().trim().max(100).optional(),
  trackType: z.enum(AUDIO_TRACK_TYPES),
  speaker: z.string().max(140),
  text: z.string().max(10_000),
  language: z.string().max(80),
  deliveryStyle: z.string().max(240),
  emotion: z.string().max(180),
  estimatedDurationSec: z.number().finite().min(0).max(3600),
  subtitleText: z.string().max(5000),
  isDramatized: z.boolean(),
  attributionNote: z.string().max(1000),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const sceneContinuitySchema = z.object({
  id: z.string().trim().min(2).max(100),
  projectId: z.string().trim().min(2).max(100),
  sceneId: z.string().trim().min(2).max(100),
  characterAppearance: z.string().max(2000),
  costumeState: z.string().max(2000),
  characterLocation: z.string().max(1000),
  propsState: z.string().max(1500),
  environmentState: z.string().max(1500),
  weatherState: z.string().max(600),
  timeOfDayState: z.string().max(400),
  lightingState: z.string().max(800),
  previousSceneEnding: z.string().max(1500),
  nextSceneBeginning: z.string().max(1500),
  warningOverrides: z.record(z.string(), z.string()),
  status: z.enum(CONTINUITY_STATUSES),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const productionExportSchema = z.object({
  id: z.string().trim().min(2).max(100),
  projectId: z.string().trim().min(2).max(100),
  exportType: z.enum([
    'project-json',
    'scene-breakdown-md',
    'shot-list-csv',
    'storyboard-doc',
    'scene-prompt-md',
    'references-md',
    'complete-package-md',
  ]),
  filename: z.string().max(240),
  summary: z.string().max(1000),
  exportedAt: z.string().min(1),
});

export const safeAssetRefSchema = z
  .string()
  .trim()
  .max(1000)
  .refine((val) => {
    if (!val) return true;
    const lower = val.toLowerCase();
    if (/^(?:javascript|data|vbscript):/.test(lower)) return false;
    if (lower.includes('://')) {
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    }
    return true;
  }, 'Asset reference must be a local label/path or an http(s):// URL');

export const cameraPlanSchema = z.object({
  id: z.string().trim().min(2).max(100),
  projectId: z.string().trim().min(2).max(100),
  sceneId: z.string().trim().min(2).max(100),
  shotId: z.string().trim().max(100).optional(),
  title: z.string().trim().min(2, 'Camera plan title is required').max(180),
  lensPresetId: z.string().trim().max(100).optional(),
  cameraPosition: z.string().max(400),
  cameraHeight: z.string().max(240),
  cameraDistance: z.string().max(240),
  cameraAngle: z.enum(CAMERA_ANGLES),
  shotSize: z.enum(SHOT_TYPES),
  cameraMovement: z.enum(CAMERA_MOVEMENTS),
  subjectMovement: z.string().max(600),
  cameraDirection: z.string().max(400),
  focusPoint: z.string().max(400),
  depthOfField: z.string().max(400),
  composition: z.string().max(1200),
  frameRate: z.string().max(60),
  shutterStyle: z.string().max(160),
  aspectRatio: z.enum(ASPECT_RATIOS),
  notes: z.string().max(2000),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const lensPresetSchema = z.object({
  id: z.string().trim().min(2).max(100),
  name: z.string().trim().min(2, 'Lens preset name is required').max(140),
  focalLengthMm: z.number().finite().min(4).max(1200),
  fieldOfView: z.string().max(500),
  distortion: z.string().max(500),
  depthOfFieldBehavior: z.string().max(500),
  suggestedUseCases: z.string().max(1000),
  isBuiltIn: z.boolean(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const lightingPlanSchema = z.object({
  id: z.string().trim().min(2).max(100),
  projectId: z.string().trim().min(2).max(100),
  sceneId: z.string().trim().min(2).max(100),
  shotId: z.string().trim().max(100).optional(),
  title: z.string().trim().min(2, 'Lighting plan title is required').max(180),
  lightingType: z.enum(LIGHTING_TYPES),
  lookPresetId: z.string().trim().max(100).optional(),
  keyLight: z.string().max(500),
  fillLight: z.string().max(500),
  backlight: z.string().max(500),
  lightDirection: z.string().max(400),
  lightIntensity: z.string().max(300),
  colorTemperature: z.string().max(200),
  shadowCharacteristics: z.string().max(500),
  ambientLight: z.string().max(500),
  atmosphere: z.string().max(600),
  notes: z.string().max(2000),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const cinematicLookSchema = z.object({
  id: z.string().trim().min(2).max(100),
  name: z.string().trim().min(2, 'Look name is required').max(140),
  description: z.string().max(1000),
  paletteBias: z.string().max(500),
  contrastStyle: z.string().max(400),
  grainOrTexture: z.string().max(400),
  lightingGuidance: z.string().max(800),
  cameraGuidance: z.string().max(800),
  isBuiltIn: z.boolean(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const audioPlanSchema = z.object({
  id: z.string().trim().min(2).max(100),
  projectId: z.string().trim().min(2).max(100),
  sceneId: z.string().trim().min(2).max(100),
  shotId: z.string().trim().max(100).optional(),
  trackName: z.string().trim().min(2, 'Track name is required').max(160),
  type: z.enum(AUDIO_PLAN_TYPES),
  description: z.string().max(1500),
  sceneReference: z.string().max(200),
  startPositionSec: z.number().finite().min(0).max(86_400),
  durationSec: z.number().finite().min(0).max(86_400),
  volumePriority: z.enum(VOLUME_PRIORITIES),
  spatialPosition: z.string().max(240),
  transition: z.string().max(240),
  mixingNotes: z.string().max(1200),
  soundAssetId: z.string().trim().max(100).optional(),
  voiceProfileId: z.string().trim().max(100).optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const soundLibraryAssetSchema = z.object({
  id: z.string().trim().min(2).max(100),
  name: z.string().trim().min(2, 'Sound asset name is required').max(160),
  category: z.enum(SOUND_LIBRARY_CATEGORIES),
  description: z.string().max(1200),
  assetReference: safeAssetRefSchema,
  licenseNote: z.string().max(500),
  historicalPeriodNote: z.string().max(600),
  tags: z.array(z.string().trim().min(1).max(60)).max(30),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const voiceProfileSchema = z.object({
  id: z.string().trim().min(2).max(100),
  projectId: z.string().trim().min(2).max(100),
  voiceIdentity: z.string().trim().min(2, 'Voice identity is required').max(160),
  language: z.string().max(100),
  accent: z.string().max(140),
  ageImpression: z.string().max(100),
  pitch: z.string().max(140),
  tone: z.string().max(200),
  speakingPace: z.string().max(140),
  emotionalDelivery: z.string().max(300),
  pronunciationNotes: z.string().max(1000),
  continuitySceneIds: z.array(z.string().max(100)).max(200),
  isDramatized: z.boolean(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const musicDirectionSchema = z.object({
  id: z.string().trim().min(2).max(100),
  projectId: z.string().trim().min(2).max(100),
  sceneId: z.string().trim().max(100).optional(),
  title: z.string().trim().min(2, 'Music direction title is required').max(160),
  mood: z.string().max(300),
  tempo: z.string().max(140),
  instrumentation: z.string().max(800),
  intensity: z.string().max(200),
  culturalContext: z.string().max(600),
  sceneTiming: z.string().max(300),
  transition: z.string().max(300),
  silenceIntervals: z.string().max(400),
  historicalPeriodLabel: z.string().max(160),
  isArtisticInterpretation: z.boolean(),
  historicalNotes: z.string().max(1200),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const audioMixPlanSchema = z.object({
  id: z.string().trim().min(2).max(100),
  projectId: z.string().trim().min(2).max(100),
  sceneId: z.string().trim().max(100).optional(),
  title: z.string().trim().min(2, 'Mix plan title is required').max(160),
  dialoguePriority: z.string().max(300),
  narrationPriority: z.string().max(300),
  ambienceLevel: z.string().max(200),
  sfxLevel: z.string().max(200),
  musicLevel: z.string().max(200),
  fadeInSec: z.number().finite().min(0).max(600),
  fadeOutSec: z.number().finite().min(0).max(600),
  crossfadeNotes: z.string().max(1000),
  duckingNotes: z.string().max(1000),
  spatialNotes: z.string().max(1000),
  editableSpecText: z.string().max(20_000),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const projectMemoryEntrySchema = z.object({
  id: z.string().trim().min(2).max(100),
  projectId: z.string().trim().min(2).max(100),
  category: z.enum(PROJECT_MEMORY_CATEGORIES),
  title: z.string().trim().min(2, 'Memory title is required').max(200),
  content: z.string().max(30_000),
  sourceReferences: z.string().max(4000),
  uncertaintyNotes: z.string().max(3000),
  relatedSceneId: z.string().trim().max(100).optional(),
  relatedCharacterId: z.string().trim().max(100).optional(),
  tags: z.array(z.string().trim().min(1).max(60)).max(40),
  version: z.number().int().min(1).max(100_000),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const characterBibleSchema = z.object({
  id: z.string().trim().min(2).max(100),
  projectId: z.string().trim().min(2).max(100),
  stableCharacterId: z.string().trim().min(2, 'Stable character ID is required').max(100),
  name: z.string().trim().min(2, 'Character name is required').max(160),
  appearance: z.string().max(3000),
  ageRange: z.string().max(100),
  costumeRules: z.string().max(3000),
  colorPalette: z.string().max(1000),
  personality: z.string().max(2000),
  voice: z.string().max(2000),
  expressions: z.string().max(2000),
  movement: z.string().max(2000),
  props: z.string().max(2000),
  visualReferences: z.string().max(3000),
  forbiddenChanges: z.string().max(3000),
  approvedVariations: z.string().max(3000),
  sceneIds: z.array(z.string().max(100)).max(300),
  version: z.number().int().min(1).max(100_000),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const environmentBibleSchema = z.object({
  id: z.string().trim().min(2).max(100),
  projectId: z.string().trim().min(2).max(100),
  stableEnvironmentId: z.string().trim().min(2, 'Stable environment ID is required').max(100),
  location: z.string().trim().min(2, 'Location is required').max(200),
  historicalPeriod: z.string().max(160),
  architecture: z.string().max(3000),
  geography: z.string().max(2000),
  weather: z.string().max(800),
  lighting: z.string().max(1500),
  materials: z.string().max(2000),
  colors: z.string().max(1000),
  backgroundElements: z.string().max(2000),
  continuityRules: z.string().max(3000),
  linkedSceneIds: z.array(z.string().max(100)).max(300),
  version: z.number().int().min(1).max(100_000),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const continuityRuleSchema = z.object({
  id: z.string().trim().min(2).max(100),
  projectId: z.string().trim().min(2).max(100),
  title: z.string().trim().min(2, 'Rule title is required').max(200),
  level: z.enum(CONTINUITY_RULE_LEVELS),
  scope: z.enum(['project', 'character', 'environment', 'historical', 'audio', 'visual']),
  description: z.string().max(2000),
  checkKeywords: z.array(z.string().trim().min(1).max(80)).max(40),
  suggestedCorrection: z.string().max(1500),
  enabled: z.boolean(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const continuityWarningSchema = z.object({
  id: z.string().trim().min(2).max(160),
  projectId: z.string().trim().min(2).max(100),
  sceneId: z.string().trim().max(100).optional(),
  relatedMemoryId: z.string().trim().max(100).optional(),
  category: z.string().max(100),
  warning: z.string().max(400),
  conflictDescription: z.string().max(2000),
  suggestedCorrection: z.string().max(1500),
  status: z.enum(WARNING_RESOLUTION_STATUSES),
  resolutionNote: z.string().max(1000),
  fingerprint: z.string().max(240),
  detectedAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const productionDecisionSchema = z.object({
  id: z.string().trim().min(2).max(100),
  projectId: z.string().trim().min(2).max(100),
  decision: z.string().trim().min(2, 'Decision is required').max(1000),
  reason: z.string().max(3000),
  decisionDate: z.string().min(1).max(40),
  relatedSceneId: z.string().trim().max(100).optional(),
  relatedCharacterId: z.string().trim().max(100).optional(),
  relatedSourceId: z.string().trim().max(100).optional(),
  status: z.enum(DECISION_STATUSES),
  supersededById: z.string().trim().max(100).optional(),
  version: z.number().int().min(1).max(100_000),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const memoryVersionSchema = z.object({
  id: z.string().trim().min(2).max(140),
  projectId: z.string().trim().min(2).max(100),
  entityType: z.enum(['memory', 'characterBible', 'environmentBible', 'decision']),
  entityId: z.string().trim().min(2).max(100),
  version: z.number().int().min(1).max(100_000),
  title: z.string().max(220),
  contentSnapshot: z.string().max(60_000),
  changeNote: z.string().max(1000),
  savedAt: z.string().min(1),
});

export const memoryRelationshipSchema = z.object({
  id: z.string().trim().min(2).max(160),
  projectId: z.string().trim().min(2).max(100),
  sourceType: z.enum(GRAPH_ENTITY_TYPES),
  sourceId: z.string().trim().min(1).max(120),
  sourceLabel: z.string().max(200),
  relationLabel: z.string().max(100),
  targetType: z.enum(GRAPH_ENTITY_TYPES),
  targetId: z.string().trim().min(1).max(120),
  targetLabel: z.string().max(200),
  createdAt: z.string().min(1),
});

export const contextPackageSchema = z.object({
  id: z.string().trim().min(2).max(120),
  projectId: z.string().trim().min(2).max(100),
  title: z.string().trim().min(2).max(200),
  format: z.enum(CONTEXT_PACKAGE_FORMATS),
  includedSections: z.array(z.string().max(120)).max(40),
  recordCount: z.number().int().min(0).max(100_000),
  contentPreview: z.string().max(100_000),
  createdAt: z.string().min(1),
});

export const workflowInputFieldSchema = z.object({
  key: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(100),
  type: z.enum(['text', 'textarea', 'number', 'select']),
  required: z.boolean(),
  defaultValue: z.string().max(1000).optional(),
  placeholder: z.string().max(300).optional(),
  options: z.array(z.string().max(120)).max(30).optional(),
});

export const workflowRecordSchema = z.object({
  id: z.string().trim().min(2).max(120),
  name: z.string().trim().min(2, 'Workflow name is required').max(160),
  description: z.string().max(2000),
  category: z.enum(WORKFLOW_CATEGORIES),
  inputSchema: z.array(workflowInputFieldSchema).max(30),
  outputSchemaSummary: z.string().max(2000),
  validationRules: z.array(z.string().max(400)).max(30),
  errorHandling: z.enum(WORKFLOW_ERROR_POLICIES),
  version: z.number().int().min(1).max(100_000),
  status: z.enum(WORKFLOW_STATUSES),
  isBuiltIn: z.boolean(),
  tags: z.array(z.string().trim().min(1).max(60)).max(30),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const workflowVersionSchema = z.object({
  id: z.string().trim().min(2).max(160),
  workflowId: z.string().trim().min(2).max(120),
  version: z.number().int().min(1).max(100_000),
  name: z.string().max(160),
  snapshotJson: z.string().max(200_000),
  changeNote: z.string().max(600),
  savedAt: z.string().min(1),
});

export const workflowStepSchema = z.object({
  id: z.string().trim().min(2).max(140),
  workflowId: z.string().trim().min(2).max(120),
  stepKey: z.string().trim().min(2).max(80),
  orderIndex: z.number().int().min(0).max(500),
  name: z.string().trim().min(2, 'Step name is required').max(140),
  description: z.string().max(1500),
  stepType: z.enum(WORKFLOW_STEP_TYPES),
  subtype: z.enum(WORKFLOW_STEP_SUBTYPES),
  dependencies: z.array(z.string().trim().min(1).max(80)).max(40),
  requiredInputs: z.array(z.string().trim().min(1).max(80)).max(20),
  outputFormat: z.enum(['structured', 'markdown', 'json', 'csv']),
  promptTemplate: z.string().max(8000),
  approvalGate: z.enum(APPROVAL_GATE_TYPES),
  approvalPrompt: z.string().max(600).optional(),
  allowExternalAi: z.boolean(),
  isOptional: z.boolean(),
});

export const workflowRunSchema = z.object({
  id: z.string().trim().min(2).max(140),
  workflowId: z.string().trim().min(2).max(120),
  workflowName: z.string().max(160),
  workflowVersion: z.number().int().min(1),
  executionMode: z.enum(['local-rule-based', 'external-ai']),
  providerId: z.enum(AI_PROVIDER_IDS),
  providerModel: z.string().max(120),
  status: z.enum(WORKFLOW_RUN_STATUSES),
  inputs: z.record(z.string(), z.string().max(30_000)),
  currentStepKey: z.string().max(80).optional(),
  errorMessage: z.string().max(2000).optional(),
  exportReferences: z.array(z.string().max(300)).max(40),
  startedAt: z.string().min(1),
  endedAt: z.string().optional(),
  updatedAt: z.string().min(1),
});

export const workflowStepResultSchema = z.object({
  id: z.string().trim().min(2).max(180),
  runId: z.string().trim().min(2).max(140),
  workflowId: z.string().trim().min(2).max(120),
  stepKey: z.string().trim().min(2).max(80),
  stepName: z.string().max(140),
  stepType: z.enum(WORKFLOW_STEP_TYPES),
  subtype: z.enum(WORKFLOW_STEP_SUBTYPES),
  executionMode: z.enum(['local-rule-based', 'external-ai']),
  providerId: z.enum(AI_PROVIDER_IDS),
  providerModel: z.string().max(120),
  status: z.enum(WORKFLOW_STEP_RUN_STATUSES),
  attempts: z.number().int().min(0).max(50),
  inputSnapshotJson: z.string().max(60_000),
  outputSummary: z.string().max(2000),
  outputPayloadJson: z.string().max(120_000),
  warnings: z.array(z.string().max(500)).max(40),
  errorMessage: z.string().max(2000).optional(),
  startedAt: z.string().optional(),
  endedAt: z.string().optional(),
  durationMs: z.number().finite().min(0),
});

export const aiProviderConfigSchema = z.object({
  id: z.enum(AI_PROVIDER_IDS),
  providerName: z.string().trim().min(2).max(80),
  displayLabel: z.string().trim().min(2).max(120),
  connectionStatus: z.enum(PROVIDER_CONNECTION_STATUSES),
  modelName: z.string().max(120),
  endpointUrl: safeHttpUrlSchema,
  envVarName: z.string().max(80),
  apiKeyStatus: z.enum(['not_required', 'missing', 'configured_server_env']),
  keyStoragePolicy: z.enum(['none', 'server_env_only']),
  requestFormat: z.string().max(300),
  responseFormat: z.string().max(300),
  errorHandlingNotes: z.string().max(600),
  rateLimitNotes: z.string().max(600),
  enabled: z.boolean(),
  isFreeLocal: z.boolean(),
  lastTestedAt: z.string().optional(),
  lastTestMessage: z.string().max(600).optional(),
  updatedAt: z.string().min(1),
});

export const integrationRegistrySchema = z.object({
  id: z.string().trim().min(2).max(120),
  name: z.string().trim().min(2, 'Integration name is required').max(140),
  category: z.enum(INTEGRATION_CATEGORIES),
  purpose: z.string().max(600),
  provider: z.string().max(120),
  supportedOperations: z.array(z.string().max(100)).max(25),
  authType: z.enum(['None', 'API Key (BYOK)', 'OAuth 2.0', 'Bearer Token', 'Local Export']),
  requiredPermissions: z.array(z.string().max(120)).max(20),
  connectionStatus: z.enum(INTEGRATION_STATUSES),
  documentationUrl: safeHttpUrlSchema,
  knownLimitations: z.array(z.string().max(300)).max(20),
  isBuiltIn: z.boolean(),
  updatedAt: z.string().min(1),
});

export const executionApprovalSchema = z.object({
  id: z.string().trim().min(2).max(160),
  runId: z.string().trim().min(2).max(140),
  workflowId: z.string().trim().min(2).max(120),
  stepKey: z.string().trim().min(2).max(80),
  stepName: z.string().max(140),
  gateType: z.enum(APPROVAL_GATE_TYPES),
  decision: z.enum(['approved', 'rejected']),
  reviewerNote: z.string().max(1000),
  providerExposed: z.string().max(140).optional(),
  decidedAt: z.string().min(1),
});

export const backupBundleSchema = z.object({
  format: z.literal('hiws-backup'),
  schemaVersion: z.number().int().min(1),
  exportedAt: z.string().min(1),
  data: z.object({
    skills: z.array(skillRecordSchema),
    skillVersions: z.array(skillVersionSchema),
    skillCategories: z.array(skillCategorySchema).optional(),
    skillDependencies: z.array(skillDependencySchema).optional(),
    skillTestRuns: z.array(skillTestRunSchema).optional(),
    periods: z.array(periodRecordSchema),
    cities: z.array(cityProfileSchema),
    historicalSources: z.array(historicalSourceSchema),
    claims: z.array(claimRecordSchema),
    historicalPeriods: z.array(historicalPeriodSchema).optional(),
    historicalEvents: z.array(historicalEventSchema).optional(),
    historicalFigures: z.array(historicalFigureSchema).optional(),
    historicalClaims: z.array(historicalClaimSchema).optional(),
    historicalLocations: z.array(historicalLocationSchema).optional(),
    historicalRelationships: z.array(historicalRelationshipSchema).optional(),
    islamicReferences: z.array(islamicReferenceSchema).optional(),
    characterProfiles: z.array(visualCharacterProfileSchema).optional(),
    costumeProfiles: z.array(costumeProfileSchema).optional(),
    architectureProfiles: z.array(architectureProfileSchema).optional(),
    environmentProfiles: z.array(visualEnvironmentProfileSchema).optional(),
    visualStyles: z.array(visualStylePresetSchema).optional(),
    visualReferences: z.array(visualReferenceSchema).optional(),
    characterConsistencySheets: z.array(characterConsistencySheetSchema).optional(),
    visualPromptTemplates: z.array(visualPromptTemplateSchema).optional(),
    productionProjects: z.array(productionProjectSchema).optional(),
    scripts: z.array(scriptRecordSchema).optional(),
    productionScenes: z.array(productionSceneSchema).optional(),
    shots: z.array(shotRecordSchema).optional(),
    storyboardPanels: z.array(storyboardPanelSchema).optional(),
    dialogueTracks: z.array(audioTrackSchema).optional(),
    narrationTracks: z.array(audioTrackSchema).optional(),
    sceneContinuity: z.array(sceneContinuitySchema).optional(),
    productionExports: z.array(productionExportSchema).optional(),
    cameraPlans: z.array(cameraPlanSchema).optional(),
    lensPresets: z.array(lensPresetSchema).optional(),
    lightingPlans: z.array(lightingPlanSchema).optional(),
    cinematicLooks: z.array(cinematicLookSchema).optional(),
    audioPlans: z.array(audioPlanSchema).optional(),
    soundLibrary: z.array(soundLibraryAssetSchema).optional(),
    voiceProfiles: z.array(voiceProfileSchema).optional(),
    musicDirections: z.array(musicDirectionSchema).optional(),
    audioMixPlans: z.array(audioMixPlanSchema).optional(),
    projectMemory: z.array(projectMemoryEntrySchema).optional(),
    characterBibles: z.array(characterBibleSchema).optional(),
    environmentBibles: z.array(environmentBibleSchema).optional(),
    continuityRules: z.array(continuityRuleSchema).optional(),
    continuityWarnings: z.array(continuityWarningSchema).optional(),
    productionDecisions: z.array(productionDecisionSchema).optional(),
    memoryVersions: z.array(memoryVersionSchema).optional(),
    memoryRelationships: z.array(memoryRelationshipSchema).optional(),
    contextPackages: z.array(contextPackageSchema).optional(),
    workflows: z.array(workflowRecordSchema).optional(),
    workflowVersions: z.array(workflowVersionSchema).optional(),
    workflowSteps: z.array(workflowStepSchema).optional(),
    workflowRuns: z.array(workflowRunSchema).optional(),
    workflowStepResults: z.array(workflowStepResultSchema).optional(),
    aiProviderConfigs: z.array(aiProviderConfigSchema).optional(),
    integrationRegistry: z.array(integrationRegistrySchema).optional(),
    executionApprovals: z.array(executionApprovalSchema).optional(),
    characters: z.array(characterProfileSchema),
    environments: z.array(environmentProfileSchema),
    scenes: z.array(sceneTemplateSchema),
    templates: z.array(reusableTemplateSchema),
    assets: z.array(memoryAssetSchema),
    settings: z.array(settingRecordSchema),
  }),
});

export const phase7MemoryExportSchema = z.object({
  format: z.literal('hiws-project-memory-v7'),
  exportedAt: z.string().min(1),
  projectId: z.string().optional(),
  projectMemory: z.array(projectMemoryEntrySchema).default([]),
  characterBibles: z.array(characterBibleSchema).default([]),
  environmentBibles: z.array(environmentBibleSchema).default([]),
  continuityRules: z.array(continuityRuleSchema).default([]),
  productionDecisions: z.array(productionDecisionSchema).default([]),
});

export const memoryExportSchema = z.object({
  format: z.literal('hiws-project-memory'),
  exportedAt: z.string().min(1),
  records: z.array(memoryAssetSchema),
});

export const workflowExportBundleSchema = z.object({
  format: z.literal('hiws-workflow-bundle'),
  schemaVersion: z.number().int().min(1).default(1),
  exportedAt: z.string().min(1),
  workflow: workflowRecordSchema,
  steps: z.array(workflowStepSchema).min(1),
});
