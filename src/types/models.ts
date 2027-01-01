/**
 * Core domain types for Historical Islamic World Studio (HIWS).
 * Browser IndexedDB is the authoritative store for personal user-created data.
 */

export type NavSection =
  | 'dashboard'
  | 'motion-studio'
  | 'skills'
  | 'knowledge'
  | 'timeline'
  | 'cities'
  | 'characters'
  | 'visual-studio'
  | 'scene-builder'
  | 'cinema-audio'
  | 'scenes'
  | 'cinematography'
  | 'audio'
  | 'prompts'
  | 'memory-system'
  | 'memory'
  | 'mcp'
  | 'workflows'
  | 'settings';

export const HISTORICAL_PERIODS = [
  'Pre-Islamic Arabia',
  "Prophet Muhammad's ﷺ Era",
  'Rashidun Caliphate',
  'Umayyad Caliphate',
  'Abbasid Caliphate',
  'Islamic Golden Age',
  'Al-Andalus',
  'Medieval Islamic Civilization',
] as const;

export type HistoricalPeriodName = (typeof HISTORICAL_PERIODS)[number];

export const KNOWLEDGE_CATEGORIES = [
  'Political History',
  'Religious History',
  'Social Structure',
  'Culture',
  'Architecture',
  'Clothing',
  'Food',
  'Trade',
  'Education',
  'Science',
  'Geography',
  'Daily Life',
] as const;

export type KnowledgeCategory = (typeof KNOWLEDGE_CATEGORIES)[number];

export const EVIDENCE_TYPES = [
  'Primary Source',
  'Quranic Source',
  'Authenticated Hadith',
  'Historical Chronicle',
  'Archaeological Evidence',
  'Academic Research',
  'Secondary Source',
  'Scholarly Interpretation',
  'Unverified',
  'Artistic Reconstruction',
] as const;

export type EvidenceType = (typeof EVIDENCE_TYPES)[number];

export const CONFIDENCE_LEVELS = ['High', 'Medium', 'Low', 'Disputed'] as const;
export type ConfidenceLevel = (typeof CONFIDENCE_LEVELS)[number];

export const CHARACTER_CATEGORIES = [
  'Merchant',
  'Farmer',
  'Craftsman',
  'Scholar',
  'Teacher',
  'Student',
  'Traveler',
  'Household Member',
  'Artisan',
  'Administrator',
] as const;

export type CharacterCategory = (typeof CHARACTER_CATEGORIES)[number];

export const COSTUME_CATEGORIES = [
  'Robes',
  'Cloaks',
  'Headwear',
  'Sandals',
  'Belts',
  'Bags',
  'Fabric Types',
  'Traditional Accessories',
  'Regional Variations',
] as const;

export type CostumeCategory = (typeof COSTUME_CATEGORIES)[number];

export const SCENE_TEMPLATE_TYPES = [
  '2.5D Parallax',
  'Photorealistic 3D',
  'Historical City',
  'Marketplace',
  'Desert Caravan',
  'Traditional House',
  'Educational Gathering',
  'Workshop',
  'Agricultural Scene',
  'Historical Documentary',
] as const;

export type SceneTemplateType = (typeof SCENE_TEMPLATE_TYPES)[number];

export const CAMERA_PRESETS = [
  'Establishing Shot',
  'Wide Shot',
  'Medium Shot',
  'Close-up',
  'Tracking Shot',
  'Aerial Shot',
  'POV',
  'Dolly',
  'Crane',
  'Static Camera',
] as const;

export const LIGHTING_PRESETS = [
  'Sunrise',
  'Golden Hour',
  'Sunset',
  'Moonlight',
  'Oil Lamp',
  'Firelight',
  'Interior Natural Light',
  'Volumetric Lighting',
  'Dust Atmosphere',
] as const;

export const AUDIO_CATEGORIES = [
  'Background Score Plan',
  'Ambient Soundscape',
  'Foley',
  'Natural Environment',
  'Dialogue',
  'Narration',
  'Voiceover',
  'Audio Layering',
  'Music Balance',
] as const;

export const EDITING_CATEGORIES = [
  'Scene Ordering',
  'Clip Duration',
  'Transition',
  'Subtitle',
  'Color Grading',
  'Sound Synchronization',
  'Final Export Instructions',
] as const;

export const MEMORY_CATEGORIES = [
  'Historical Period',
  'City',
  'Characters',
  'Costumes',
  'Environments',
  'Scenes',
  'Props',
  'Camera Style',
  'Lighting Style',
  'Audio Identity',
  'Story Continuity',
] as const;

export type MemoryCategory = (typeof MEMORY_CATEGORIES)[number];

export const SKILL_STATUSES = ['draft', 'active', 'disabled'] as const;
export type SkillStatus = (typeof SKILL_STATUSES)[number];

export interface SkillSections {
  roleAndExpertise: string;
  primaryObjective: string;
  requiredInputs: string;
  stepByStepWorkflow: string;
  rulesAndConstraints: string;
  researchRequirements: string;
  outputFormat: string;
  qualityChecklist: string;
  failureHandling: string;
}

export interface SkillCategoryRecord {
  id: string;
  name: string;
  description: string;
  isCustom: boolean;
  orderIndex: number;
  createdAt: string;
}

export interface SkillDependencyRecord {
  id: string;
  skillId: string;
  dependsOnSkillId: string;
  note?: string;
  createdAt: string;
}

export interface SkillTestRunRecord {
  id: string;
  skillId: string;
  skillVersion: string;
  sampleInput: string;
  inputValues?: Record<string, string>;
  missingFields: string[];
  warnings: string[];
  generatedPackage: string;
  createdAt: string;
}

export interface SkillRecord {
  id: string;
  name: string;
  description: string;
  version: string;
  tags: string[];
  markdownContent: string;
  enabled: boolean;
  /** Phase 2: references skillCategories.id (defaults during v2 migration). */
  categoryId?: string;
  /** Phase 2: explicit Draft / Active / Disabled lifecycle status. Kept synced with enabled === (status === 'active'). */
  status?: SkillStatus;
  /** Phase 2: structured authoring sections synchronized with SKILL.md body. */
  sections?: SkillSections;
  createdAt: string;
  updatedAt: string;
}

export interface SkillVersionRecord {
  id: string;
  skillId: string;
  version: string;
  name: string;
  description: string;
  tags: string[];
  markdownContent: string;
  savedAt: string;
  changeNote: string;
  categoryId?: string;
  status?: SkillStatus;
  sections?: SkillSections;
}

export interface PeriodRecord {
  id: string;
  name: HistoricalPeriodName | string;
  dateRange: string;
  orderIndex: number;
  summary: string;
  architecturalGuardrails: string;
  clothingGuardrails: string;
  notes: string;
  updatedAt: string;
}

export interface CityProfileRecord {
  id: string;
  name: string;
  slug: string;
  period: string;
  geography: string;
  architecture: string;
  urbanLayout: string;
  socialActivities: string;
  markets: string;
  transportation: string;
  clothing: string;
  food: string;
  knownSources: string;
  visualReconstructionNotes: string;
  confidenceLevel: ConfidenceLevel;
  updatedAt: string;
}

export interface HistoricalSourceRecord {
  id: string;
  title: string;
  period: string;
  category: KnowledgeCategory;
  region: string;
  description: string;
  sources: string[];
  evidenceType: EvidenceType;
  confidenceLevel: ConfidenceLevel;
  historicalNotes: string;
  reconstructionNotes: string;
  /** Phase 3 optional bibliographic metadata (never fabricated). */
  authorOrCompiler?: string;
  sourceType?: HistoricalSourceType;
  publicationInfo?: string;
  originalLanguage?: string;
  publicationDate?: string;
  pageOrChapter?: string;
  url?: string;
  citation?: string;
  reliabilityAssessment?: string;
  createdAt: string;
  updatedAt: string;
}

export const HISTORICAL_SOURCE_TYPES = [
  'Primary historical sources',
  'Archaeological evidence',
  'Manuscripts',
  'Inscriptions',
  'Academic books',
  'Peer-reviewed research',
  'Encyclopedias',
  'Classical chronicles',
  "Qur'an",
  'Hadith collections',
  'Tafsir',
  'Fiqh references',
] as const;

export type HistoricalSourceType = (typeof HISTORICAL_SOURCE_TYPES)[number];

export const CLAIM_VERIFICATION_STATUSES = [
  'Supported',
  'Strongly Supported',
  'Disputed',
  'Weakly Supported',
  'Unverified',
  'Refuted',
  'Unknown',
] as const;

export type ClaimVerificationStatus = (typeof CLAIM_VERIFICATION_STATUSES)[number];

export const CLAIM_EPISTEMIC_TYPES = [
  'Established historical fact',
  'Scholarly interpretation',
  'Traditional narrative',
  'Religious report',
  'Speculation',
  'Artistic reconstruction',
] as const;

export type ClaimEpistemicType = (typeof CLAIM_EPISTEMIC_TYPES)[number];

export const CLAIM_CATEGORIES = [
  'Political',
  'Religious',
  'Social & Cultural',
  'Architecture & Urbanism',
  'Geography',
  'Biography',
  'Science & Scholarship',
  'Trade & Economy',
  'Military',
  'Chronology',
  'Other',
] as const;

export type ClaimCategory = (typeof CLAIM_CATEGORIES)[number];

export const ISLAMIC_REPORT_CATEGORIES = [
  'Quranic text',
  'Authentic Sunnah',
  'Hadith with disputed grading',
  'Weak narration',
  'Historical report',
  'Scholarly opinion',
  'Ijma claim',
  'Qiyas and Ijtihad',
] as const;

export type IslamicReportCategory = (typeof ISLAMIC_REPORT_CATEGORIES)[number];

export const RELATIONSHIP_ENTITY_TYPES = [
  'period',
  'event',
  'figure',
  'location',
  'source',
  'claim',
  'islamic',
] as const;

export type RelationshipEntityType = (typeof RELATIONSHIP_ENTITY_TYPES)[number];

export const RELATIONSHIP_TYPES = [
  'occurred_in',
  'participated_in',
  'located_in',
  'supported_by',
  'contradicted_by',
  'caused',
  'related_to',
  'contemporary_with',
  'studied_under',
  'referenced_in',
] as const;

export type RelationshipType = (typeof RELATIONSHIP_TYPES)[number];

export interface HistoricalPeriodRecord {
  id: string;
  name: string;
  alternativeNames: string[];
  startDate: string;
  endDate: string;
  region: string;
  historicalContext: string;
  politicalContext: string;
  culturalContext: string;
  majorEvents: string[];
  importantFigures: string[];
  references: string[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface HistoricalEventRecord {
  id: string;
  title: string;
  dateText: string;
  endDateText?: string;
  locationId?: string;
  locationName?: string;
  periodId?: string;
  periodName?: string;
  description: string;
  participants: string[];
  causes: string;
  consequences: string;
  relatedEventIds: string[];
  claimIds: string[];
  sourceIds: string[];
  confidenceLevel: ConfidenceLevel;
  uncertaintyNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface HistoricalFigureRecord {
  id: string;
  name: string;
  alternativeNames: string[];
  birthDate: string;
  deathDate: string;
  historicalRole: string;
  periodId?: string;
  periodName?: string;
  locations: string[];
  biography: string;
  knownActivities: string;
  relationshipsText: string;
  references: string[];
  confidenceLevel: ConfidenceLevel;
  uncertaintyNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface HistoricalClaimRecord {
  id: string;
  statement: string;
  category: ClaimCategory;
  relatedPeriodId?: string;
  relatedEventId?: string;
  relatedFigureId?: string;
  relatedLocationId?: string;
  supportingSourceIds: string[];
  contradictingSourceIds: string[];
  evidenceSummary: string;
  verificationStatus: ClaimVerificationStatus;
  epistemicType: ClaimEpistemicType;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface HistoricalLocationRecord {
  id: string;
  historicalName: string;
  modernName: string;
  region: string;
  periodId?: string;
  periodName?: string;
  /** Optional coordinates — never fabricate values. */
  latitude?: number;
  longitude?: number;
  politicalControl: string;
  relatedEvents: string[];
  description: string;
  sourceIds: string[];
  confidenceLevel: ConfidenceLevel;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface HistoricalRelationshipRecord {
  id: string;
  sourceType: RelationshipEntityType;
  sourceId: string;
  relationType: RelationshipType;
  targetType: RelationshipEntityType;
  targetId: string;
  note?: string;
  createdAt: string;
}

export interface IslamicReferenceRecord {
  id: string;
  title: string;
  reportCategory: IslamicReportCategory;
  verificationStatus: ClaimVerificationStatus;
  /** Qur'an fields (optional) */
  surahName?: string;
  surahNumber?: number;
  ayahRange?: string;
  /** Hadith fields (optional — never fabricate numbers or grades) */
  hadithCollection?: string;
  hadithNumber?: string;
  narrator?: string;
  arabicText?: string;
  translation?: string;
  grading?: string;
  gradingScholar?: string;
  /** Explanatory and disagreement notes */
  explanation: string;
  tafsirReference: string;
  scholarlyDisagreement: string;
  sourceIds: string[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClaimRecord {
  id: string;
  sourceId?: string;
  statement: string;
  period: string;
  evidenceType: EvidenceType;
  confidenceLevel: ConfidenceLevel;
  notes: string;
  updatedAt: string;
}

export interface CharacterProfileRecord {
  id: string;
  name: string;
  category: CharacterCategory;
  period: string;
  region: string;
  occupation: string;
  ageRange: string;
  clothing: string;
  appearanceDescription: string;
  props: string;
  bodyLanguage: string;
  referenceNotes: string;
  historicalConfidence: ConfidenceLevel;
  updatedAt: string;
}

export interface EnvironmentProfileRecord {
  id: string;
  name: string;
  period: string;
  cityOrRegion: string;
  environmentType: string;
  materials: string;
  lightingNotes: string;
  soundscapeNotes: string;
  reconstructionNotes: string;
  confidenceLevel: ConfidenceLevel;
  updatedAt: string;
}

export interface SceneTemplateRecord {
  id: string;
  title: string;
  sceneType: SceneTemplateType;
  period: string;
  location: string;
  environment: string;
  characters: string;
  activities: string;
  props: string;
  camera: string;
  lighting: string;
  animation: string;
  audio: string;
  visualStyle: string;
  duration: string;
  historicalStatus: EvidenceType;
  notes: string;
  updatedAt: string;
}

export type TemplateKind = 'camera' | 'lighting' | 'audio' | 'editing' | 'prompt' | 'costume';

export interface ReusableTemplateRecord {
  id: string;
  kind: TemplateKind;
  category: string;
  name: string;
  period: string;
  description: string;
  body: string;
  tags: string[];
  updatedAt: string;
}

export interface MemoryVersionSnapshot {
  version: number;
  title: string;
  content: string;
  savedAt: string;
  note: string;
}

export interface ProjectMemoryAssetRecord {
  id: string;
  assetKind: 'memory';
  category: MemoryCategory;
  title: string;
  content: string;
  period: string;
  version: number;
  history: MemoryVersionSnapshot[];
  createdAt: string;
  updatedAt: string;
}

export interface StudioSettingRecord {
  key: string;
  value: string;
  updatedAt: string;
}

/* =========================================================================
 * Phase 4: Historical Visual Production Studio
 * ========================================================================= */

export const VISUAL_EVIDENCE_LEVELS = [
  'Directly documented',
  'Supported by multiple sources',
  'Reasonable reconstruction',
  'Artistic interpretation',
  'Unknown',
] as const;
export type VisualEvidenceLevel = (typeof VISUAL_EVIDENCE_LEVELS)[number];

export const CHARACTER_HISTORICAL_STATUSES = [
  'Historical figure (documented)',
  'Historical archetype (composite)',
  'Fictional character',
  'Anonymous background role',
] as const;
export type CharacterHistoricalStatus = (typeof CHARACTER_HISTORICAL_STATUSES)[number];

export const COSTUME_VARIATION_TYPES = [
  'Daily life',
  'Formal occasions',
  'Travel',
  'Military context',
  'Work',
  'Seasonal clothing',
] as const;
export type CostumeVariationType = (typeof COSTUME_VARIATION_TYPES)[number];

export const ARCHITECTURE_BUILDING_TYPES = [
  'Residential buildings',
  'Palaces',
  'Mosques',
  'Markets',
  'Schools',
  'Fortifications',
  'Roads',
  'Farms',
  'Public spaces',
  'Workshops',
] as const;
export type ArchitectureBuildingType = (typeof ARCHITECTURE_BUILDING_TYPES)[number];

export const VISUAL_ENVIRONMENT_KINDS = [
  'City',
  'Village',
  'Desert',
  'Oasis',
  'Mountain',
  'Farmland',
  'Coast',
  'Interior',
  'Battlefield environment',
] as const;
export type VisualEnvironmentKind = (typeof VISUAL_ENVIRONMENT_KINDS)[number];

export const VISUAL_PROMPT_TYPES = [
  'Character concept art',
  'Character turnaround',
  'Costume visualization',
  'Architecture reconstruction',
  'City environment',
  'Interior environment',
  'Landscape',
  'Historical street',
  '2.5D scene',
  'Realistic 3D environment',
] as const;
export type VisualPromptType = (typeof VISUAL_PROMPT_TYPES)[number];

export const VISUAL_PROFILE_TARGETS = [
  'character',
  'costume',
  'architecture',
  'environment',
] as const;
export type VisualProfileTarget = (typeof VISUAL_PROFILE_TARGETS)[number];

export interface VisualEntityLinks {
  periodId?: string;
  locationId?: string;
  sourceIds: string[];
  claimIds: string[];
  relatedCharacterIds: string[];
  relatedEnvironmentIds: string[];
  costumeIds?: string[];
}

export interface VisualCharacterProfileRecord {
  id: string;
  characterCode: string;
  name: string;
  historicalStatus: CharacterHistoricalStatus;
  portraitEvidenceNote?: string;
  periodId?: string;
  periodLabel: string;
  region: string;
  ageRange: string;
  role: string;
  personality: string;
  background: string;
  /** Physical design */
  generalAppearance: string;
  facialStructure: string;
  hairAndBeard: string;
  bodyProportions: string;
  distinguishingFeatures: string;
  posture: string;
  expressions: string;
  /** Visual consistency */
  frontView: string;
  sideView: string;
  backView: string;
  fullBody: string;
  closeUp: string;
  colorPalette: string;
  accessories: string;
  referenceImageUrls: string[];
  evidenceLevel: VisualEvidenceLevel;
  uncertaintyNotes: string;
  links: VisualEntityLinks;
  completedSpec: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CostumeVariationEntry {
  context: CostumeVariationType;
  description: string;
}

export interface CostumeProfileRecord {
  id: string;
  name: string;
  periodId?: string;
  periodLabel: string;
  region: string;
  socialContext: string;
  material: string;
  fabric: string;
  color: string;
  garmentLayers: string;
  headwear: string;
  footwear: string;
  accessories: string;
  constructionDetails: string;
  supportingEvidence: string;
  uncertaintyNotes: string;
  variations: CostumeVariationEntry[];
  evidenceLevel: VisualEvidenceLevel;
  links: VisualEntityLinks;
  completedSpec: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ArchitectureProfileRecord {
  id: string;
  name: string;
  buildingType: ArchitectureBuildingType;
  periodId?: string;
  periodLabel: string;
  region: string;
  materials: string;
  structuralFeatures: string;
  roofDesign: string;
  doorsAndWindows: string;
  interiorLayout: string;
  decorativeElements: string;
  lighting: string;
  historicalEvidence: string;
  reconstructionNotes: string;
  evidenceLevel: VisualEvidenceLevel;
  links: VisualEntityLinks;
  completedSpec: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VisualEnvironmentProfileRecord {
  id: string;
  name: string;
  environmentKind: VisualEnvironmentKind;
  periodId?: string;
  periodLabel: string;
  geography: string;
  climate: string;
  terrain: string;
  vegetation: string;
  waterSources: string;
  settlementDensity: string;
  streets: string;
  buildings: string;
  marketActivities: string;
  dailyLife: string;
  timeOfDay: string;
  weather: string;
  atmosphere: string;
  evidenceLevel: VisualEvidenceLevel;
  uncertaintyNotes: string;
  links: VisualEntityLinks;
  completedSpec: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VisualStylePresetRecord {
  id: string;
  name: string;
  description: string;
  artDirection: string;
  renderingGuidance: string;
  cameraBias: string;
  lightingBias: string;
  negativeConstraints: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VisualReferenceRecord {
  id: string;
  title: string;
  targetType: VisualProfileTarget;
  targetId?: string;
  description: string;
  referenceUrl?: string;
  sourceCitation: string;
  evidenceLevel: VisualEvidenceLevel;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface CharacterConsistencySheetRecord {
  id: string;
  characterId: string;
  title: string;
  identitySummary: string;
  appearanceRules: string;
  clothingRules: string;
  colorPalette: string;
  personality: string;
  voiceDescription: string;
  expressions: string;
  movementCharacteristics: string;
  continuityRules: string;
  reusableAcrossScenes: string[];
  updatedAt: string;
  createdAt: string;
}

export interface VisualPromptSections {
  subject: string;
  historicalContext: string;
  physicalDetails: string;
  materials: string;
  lighting: string;
  camera: string;
  composition: string;
  artDirection: string;
  environment: string;
  qualityRequirements: string;
  negativeConstraints: string;
}

export interface VisualPromptTemplateRecord {
  id: string;
  title: string;
  promptType: VisualPromptType;
  visualStyleId?: string;
  visualStyleName: string;
  evidenceLevel: VisualEvidenceLevel;
  characterId?: string;
  costumeId?: string;
  architectureId?: string;
  environmentId?: string;
  sections: VisualPromptSections;
  editedFinalPrompt: string;
  safeguardNotice?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BackupBundle {
  format: 'hiws-backup';
  schemaVersion: number;
  exportedAt: string;
  data: {
    skills: SkillRecord[];
    skillVersions: SkillVersionRecord[];
    skillCategories?: SkillCategoryRecord[];
    skillDependencies?: SkillDependencyRecord[];
    skillTestRuns?: SkillTestRunRecord[];
    periods: PeriodRecord[];
    cities: CityProfileRecord[];
    historicalSources: HistoricalSourceRecord[];
    claims: ClaimRecord[];
    historicalPeriods?: HistoricalPeriodRecord[];
    historicalEvents?: HistoricalEventRecord[];
    historicalFigures?: HistoricalFigureRecord[];
    historicalClaims?: HistoricalClaimRecord[];
    historicalLocations?: HistoricalLocationRecord[];
    historicalRelationships?: HistoricalRelationshipRecord[];
    islamicReferences?: IslamicReferenceRecord[];
    characterProfiles?: VisualCharacterProfileRecord[];
    costumeProfiles?: CostumeProfileRecord[];
    architectureProfiles?: ArchitectureProfileRecord[];
    environmentProfiles?: VisualEnvironmentProfileRecord[];
    visualStyles?: VisualStylePresetRecord[];
    visualReferences?: VisualReferenceRecord[];
    characterConsistencySheets?: CharacterConsistencySheetRecord[];
    visualPromptTemplates?: VisualPromptTemplateRecord[];
    productionProjects?: ProductionProjectRecord[];
    scripts?: ScriptRecord[];
    productionScenes?: ProductionSceneRecord[];
    shots?: ShotRecord[];
    storyboardPanels?: StoryboardPanelRecord[];
    dialogueTracks?: AudioTrackRecord[];
    narrationTracks?: AudioTrackRecord[];
    sceneContinuity?: SceneContinuityRecord[];
    productionExports?: ProductionExportRecord[];
    cameraPlans?: CameraPlanRecord[];
    lensPresets?: LensPresetRecord[];
    lightingPlans?: LightingPlanRecord[];
    cinematicLooks?: CinematicLookRecord[];
    audioPlans?: AudioPlanRecord[];
    soundLibrary?: SoundLibraryAssetRecord[];
    voiceProfiles?: VoiceProfileRecord[];
    musicDirections?: MusicDirectionRecord[];
    audioMixPlans?: AudioMixPlanRecord[];
    projectMemory?: ProjectMemoryEntryRecord[];
    characterBibles?: CharacterBibleRecord[];
    environmentBibles?: EnvironmentBibleRecord[];
    continuityRules?: ContinuityRuleRecord[];
    continuityWarnings?: ContinuityWarningRecord[];
    productionDecisions?: ProductionDecisionRecord[];
    memoryVersions?: MemoryVersionRecord[];
    memoryRelationships?: MemoryRelationshipRecord[];
    contextPackages?: ContextPackageRecord[];
    workflows?: WorkflowRecord[];
    workflowVersions?: WorkflowVersionRecord[];
    workflowSteps?: WorkflowStepRecord[];
    workflowRuns?: WorkflowRunRecord[];
    workflowStepResults?: WorkflowStepResultRecord[];
    aiProviderConfigs?: AiProviderConfigRecord[];
    integrationRegistry?: IntegrationRegistryRecord[];
    executionApprovals?: ExecutionApprovalRecord[];
    characters: CharacterProfileRecord[];
    environments: EnvironmentProfileRecord[];
    scenes: SceneTemplateRecord[];
    templates: ReusableTemplateRecord[];
    assets: ProjectMemoryAssetRecord[];
    settings: StudioSettingRecord[];
  };
}

/* =========================================================================
 * Phase 5: Scene Builder & Storyboard Engine
 * ========================================================================= */

export const PROJECT_CATEGORIES = [
  'Historical documentary',
  'Islamic history',
  'Educational video',
  'Historical storytelling',
  '2D animation',
  '2.5D animation',
  '3D animation',
  'Short film',
  'Social media reel',
  'Explainer video',
] as const;
export type ProductionProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export const PROJECT_STATUSES = [
  'Concept',
  'Scripting',
  'Breakdown',
  'Storyboarding',
  'Pre-Production Ready',
  'Archived',
] as const;
export type ProductionProjectStatus = (typeof PROJECT_STATUSES)[number];

export const ASPECT_RATIOS = ['16:9', '9:16', '1:1', '4:3', '2.39:1'] as const;
export type AspectRatio = (typeof ASPECT_RATIOS)[number];

export const SHOT_TYPES = [
  'Extreme wide shot',
  'Wide shot',
  'Full shot',
  'Medium shot',
  'Medium close-up',
  'Close-up',
  'Extreme close-up',
  'Over-the-shoulder',
  'Point of view',
  'Establishing shot',
  'Insert shot',
] as const;
export type ShotType = (typeof SHOT_TYPES)[number];

export const CAMERA_MOVEMENTS = [
  'Static',
  'Pan',
  'Tilt',
  'Dolly in',
  'Dolly out',
  'Tracking',
  'Crane',
  'Orbit',
  'Handheld',
  'Zoom',
] as const;
export type CameraMovement = (typeof CAMERA_MOVEMENTS)[number];

export const CINEMATIC_PROMPT_TYPES = [
  'Individual image frame',
  '2.5D animation shot',
  '3D animation shot',
  'Cinematic environment shot',
  'Character action shot',
  'Establishing shot',
  'Transition shot',
] as const;
export type CinematicPromptType = (typeof CINEMATIC_PROMPT_TYPES)[number];

export const AUDIO_TRACK_TYPES = [
  'Narrator',
  'Character dialogue',
  'Background announcements',
  'Ambient sound',
  'Sound effects',
  'Music',
] as const;
export type AudioTrackType = (typeof AUDIO_TRACK_TYPES)[number];

export const CONTINUITY_STATUSES = ['ok', 'warning', 'overridden'] as const;
export type ContinuityStatus = (typeof CONTINUITY_STATUSES)[number];

export interface ProductionProjectRecord {
  id: string;
  title: string;
  description: string;
  category: ProductionProjectCategory;
  historicalPeriod: string;
  region: string;
  language: string;
  targetAudience: string;
  visualStyle: string;
  aspectRatio: AspectRatio;
  targetDurationSec: number;
  frameRate: string;
  resolutionTarget: string;
  status: ProductionProjectStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ScriptChapter {
  id: string;
  title: string;
  narration: string;
  dialogue: string;
  sceneDescriptions: string;
}

export interface ScriptAnalysisReview {
  characters: string[];
  locations: string[];
  historicalEvents: string[];
  narrationLines: string[];
  dialogueLines: string[];
  transitions: string[];
  estimatedSceneCount: number;
  estimatedDurationSec: number;
  analyzedAt: string;
}

export interface ScriptRecord {
  id: string;
  projectId: string;
  title: string;
  originalContent: string;
  sourceFormat: 'manual' | 'markdown' | 'txt';
  chapters: ScriptChapter[];
  analysisReview?: ScriptAnalysisReview;
  createdAt: string;
  updatedAt: string;
}

export interface SceneLinkedSnapshots {
  characterUpdatedAt: Record<string, string>;
  costumeUpdatedAt: Record<string, string>;
  architectureUpdatedAt: Record<string, string>;
  environmentUpdatedAt: Record<string, string>;
  knowledgeUpdatedAt: Record<string, string>;
}

export interface ProductionSceneRecord {
  id: string;
  projectId: string;
  sceneCode: string;
  sceneNumber: number;
  title: string;
  description: string;
  period: string;
  location: string;
  timeOfDay: string;
  weather: string;
  lightingSummary: string;
  charactersText: string;
  environmentText: string;
  action: string;
  dialogue: string;
  narration: string;
  soundEffects: string;
  musicDirection: string;
  props: string;
  transitionNote: string;
  estimatedDurationSec: number;
  continuityNotes: string;
  /** Cross-module links (Phase 3 & Phase 4) */
  linkedCharacterIds: string[];
  linkedCostumeIds: string[];
  linkedArchitectureIds: string[];
  linkedEnvironmentIds: string[];
  linkedKnowledgeSourceIds: string[];
  linkedSnapshots: SceneLinkedSnapshots;
  createdAt: string;
  updatedAt: string;
}

export interface ShotRecord {
  id: string;
  projectId: string;
  sceneId: string;
  shotCode: string;
  shotNumber: number;
  shotType: ShotType;
  cameraAngle: string;
  cameraMovement: CameraMovement;
  lensSuggestion: string;
  subject: string;
  action: string;
  composition: string;
  lighting: string;
  durationSec: number;
  transition: string;
  dialogueOrNarration: string;
  audioCues: string;
  visualPrompt: string;
  promptType?: CinematicPromptType;
  createdAt: string;
  updatedAt: string;
}

export interface StoryboardPanelRecord {
  id: string;
  projectId: string;
  sceneId: string;
  shotId?: string;
  panelOrder: number;
  sceneNumberLabel: string;
  shotNumberLabel: string;
  frameDescription: string;
  composition: string;
  characterPosition: string;
  cameraAngle: string;
  movementNotes: string;
  lighting: string;
  dialogue: string;
  durationSec: number;
  createdAt: string;
  updatedAt: string;
}

export interface AudioTrackRecord {
  id: string;
  projectId: string;
  sceneId?: string;
  trackType: AudioTrackType;
  speaker: string;
  text: string;
  language: string;
  deliveryStyle: string;
  emotion: string;
  estimatedDurationSec: number;
  subtitleText: string;
  isDramatized: boolean;
  attributionNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface SceneContinuityRecord {
  id: string;
  projectId: string;
  sceneId: string;
  characterAppearance: string;
  costumeState: string;
  characterLocation: string;
  propsState: string;
  environmentState: string;
  weatherState: string;
  timeOfDayState: string;
  lightingState: string;
  previousSceneEnding: string;
  nextSceneBeginning: string;
  warningOverrides: Record<string, string>;
  status: ContinuityStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ProductionExportRecord {
  id: string;
  projectId: string;
  exportType:
    | 'project-json'
    | 'scene-breakdown-md'
    | 'shot-list-csv'
    | 'storyboard-doc'
    | 'scene-prompt-md'
    | 'references-md'
    | 'complete-package-md';
  filename: string;
  summary: string;
  exportedAt: string;
}

export interface DashboardCounts {
  totalSkills: number;
  enabledSkills: number;
  historicalReferences: number;
  sceneTemplates: number;
  characterProfiles: number;
  environmentProfiles: number;
  cityProfiles: number;
  memoryRecords: number;
}

/* =========================================================================
 * Phase 6: Cinematography & Audio Production Engine
 * ========================================================================= */

export const CAMERA_ANGLES = [
  'Eye-level',
  'Low angle',
  'High angle',
  "Bird's-eye",
  "Worm's-eye",
  'Dutch angle',
  'Overhead',
  'POV',
] as const;
export type CameraAngleOption = (typeof CAMERA_ANGLES)[number];

export const LIGHTING_TYPES = [
  'Natural daylight',
  'Golden hour',
  'Blue hour',
  'Moonlight',
  'Candlelight',
  'Oil lamp',
  'Firelight',
  'Window light',
  'Diffused light',
  'Hard light',
  'Backlight',
  'Rim light',
  'Volumetric light',
] as const;
export type LightingType = (typeof LIGHTING_TYPES)[number];

export const CINEMATIC_LOOK_NAMES = [
  'Historical documentary',
  'Warm desert realism',
  'Ancient city atmosphere',
  'Dramatic interior',
  'Natural daylight realism',
  'Nighttime historical drama',
  'Moody archival reconstruction',
  'Stylized 3D animation',
] as const;

export const AUDIO_PLAN_TYPES = [
  'Dialogue',
  'Narration',
  'Ambient sound',
  'Foley',
  'Sound effects',
  'Music',
  'Silence',
] as const;
export type AudioPlanType = (typeof AUDIO_PLAN_TYPES)[number];

export const SOUND_LIBRARY_CATEGORIES = [
  'Desert ambience',
  'Wind',
  'Water',
  'Birds',
  'Market ambience',
  'Footsteps',
  'Animals',
  'Household sounds',
  'Workshop sounds',
  'Crowd ambience',
  'Historical atmosphere',
  'Nature ambience',
] as const;
export type SoundLibraryCategory = (typeof SOUND_LIBRARY_CATEGORIES)[number];

export const CINEMA_AUDIO_PROMPT_TYPES = [
  'Cinematic camera shot',
  'Lighting setup',
  'Character movement',
  'Environmental movement',
  'Soundscape',
  'Voice direction',
  'Music direction',
  'Complete audiovisual scene',
] as const;
export type CinemaAudioPromptType = (typeof CINEMA_AUDIO_PROMPT_TYPES)[number];

export const VOLUME_PRIORITIES = ['Primary', 'Secondary', 'Subtle bed', 'Background', 'Mute / Silence'] as const;
export type VolumePriority = (typeof VOLUME_PRIORITIES)[number];

export interface CameraPlanRecord {
  id: string;
  projectId: string;
  sceneId: string;
  shotId?: string;
  title: string;
  lensPresetId?: string;
  cameraPosition: string;
  cameraHeight: string;
  cameraDistance: string;
  cameraAngle: CameraAngleOption;
  shotSize: ShotType;
  cameraMovement: CameraMovement;
  subjectMovement: string;
  cameraDirection: string;
  focusPoint: string;
  depthOfField: string;
  composition: string;
  frameRate: string;
  shutterStyle: string;
  aspectRatio: AspectRatio;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface LensPresetRecord {
  id: string;
  name: string;
  focalLengthMm: number;
  fieldOfView: string;
  distortion: string;
  depthOfFieldBehavior: string;
  suggestedUseCases: string;
  isBuiltIn: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LightingPlanRecord {
  id: string;
  projectId: string;
  sceneId: string;
  shotId?: string;
  title: string;
  lightingType: LightingType;
  lookPresetId?: string;
  keyLight: string;
  fillLight: string;
  backlight: string;
  lightDirection: string;
  lightIntensity: string;
  colorTemperature: string;
  shadowCharacteristics: string;
  ambientLight: string;
  atmosphere: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface CinematicLookRecord {
  id: string;
  name: string;
  description: string;
  paletteBias: string;
  contrastStyle: string;
  grainOrTexture: string;
  lightingGuidance: string;
  cameraGuidance: string;
  isBuiltIn: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AudioPlanRecord {
  id: string;
  projectId: string;
  sceneId: string;
  shotId?: string;
  trackName: string;
  type: AudioPlanType;
  description: string;
  sceneReference: string;
  startPositionSec: number;
  durationSec: number;
  volumePriority: VolumePriority;
  spatialPosition: string;
  transition: string;
  mixingNotes: string;
  soundAssetId?: string;
  voiceProfileId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SoundLibraryAssetRecord {
  id: string;
  name: string;
  category: SoundLibraryCategory;
  description: string;
  assetReference: string;
  licenseNote: string;
  historicalPeriodNote: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface VoiceProfileRecord {
  id: string;
  projectId: string;
  voiceIdentity: string;
  language: string;
  accent: string;
  ageImpression: string;
  pitch: string;
  tone: string;
  speakingPace: string;
  emotionalDelivery: string;
  pronunciationNotes: string;
  continuitySceneIds: string[];
  isDramatized: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MusicDirectionRecord {
  id: string;
  projectId: string;
  sceneId?: string;
  title: string;
  mood: string;
  tempo: string;
  instrumentation: string;
  intensity: string;
  culturalContext: string;
  sceneTiming: string;
  transition: string;
  silenceIntervals: string;
  historicalPeriodLabel: string;
  isArtisticInterpretation: boolean;
  historicalNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface AudioMixPlanRecord {
  id: string;
  projectId: string;
  sceneId?: string;
  title: string;
  dialoguePriority: string;
  narrationPriority: string;
  ambienceLevel: string;
  sfxLevel: string;
  musicLevel: string;
  fadeInSec: number;
  fadeOutSec: number;
  crossfadeNotes: string;
  duckingNotes: string;
  spatialNotes: string;
  editableSpecText: string;
  createdAt: string;
  updatedAt: string;
}

/* =========================================================================
 * Phase 7: Project Memory & Continuity System
 * ========================================================================= */

export const PROJECT_MEMORY_CATEGORIES = [
  'Project Identity',
  'Historical Memory',
  'Character Memory',
  'Environment Memory',
  'Production Memory',
  'Decision Memory',
] as const;
export type ProjectMemoryCategory = (typeof PROJECT_MEMORY_CATEGORIES)[number];

export const CONTINUITY_RULE_LEVELS = [
  'Mandatory',
  'Preferred',
  'Optional',
  'Prohibited',
] as const;
export type ContinuityRuleLevel = (typeof CONTINUITY_RULE_LEVELS)[number];

export const WARNING_RESOLUTION_STATUSES = ['unresolved', 'approved', 'dismissed'] as const;
export type WarningResolutionStatus = (typeof WARNING_RESOLUTION_STATUSES)[number];

export const DECISION_STATUSES = ['Draft', 'Active', 'Approved', 'Superseded'] as const;
export type DecisionStatus = (typeof DECISION_STATUSES)[number];

export const GRAPH_ENTITY_TYPES = [
  'project',
  'period',
  'event',
  'source',
  'claim',
  'character',
  'costume',
  'environment',
  'scene',
  'shot',
  'audio',
  'decision',
] as const;
export type GraphEntityType = (typeof GRAPH_ENTITY_TYPES)[number];

export const CONTEXT_PACKAGE_FORMATS = ['markdown', 'json', 'txt'] as const;
export type ContextPackageFormat = (typeof CONTEXT_PACKAGE_FORMATS)[number];

export interface ProjectMemoryEntryRecord {
  id: string;
  projectId: string;
  category: ProjectMemoryCategory;
  title: string;
  content: string;
  sourceReferences: string;
  uncertaintyNotes: string;
  relatedSceneId?: string;
  relatedCharacterId?: string;
  tags: string[];
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface CharacterBibleRecord {
  id: string;
  projectId: string;
  stableCharacterId: string;
  name: string;
  appearance: string;
  ageRange: string;
  costumeRules: string;
  colorPalette: string;
  personality: string;
  voice: string;
  expressions: string;
  movement: string;
  props: string;
  visualReferences: string;
  forbiddenChanges: string;
  approvedVariations: string;
  sceneIds: string[];
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface EnvironmentBibleRecord {
  id: string;
  projectId: string;
  stableEnvironmentId: string;
  location: string;
  historicalPeriod: string;
  architecture: string;
  geography: string;
  weather: string;
  lighting: string;
  materials: string;
  colors: string;
  backgroundElements: string;
  continuityRules: string;
  linkedSceneIds: string[];
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface ContinuityRuleRecord {
  id: string;
  projectId: string;
  title: string;
  level: ContinuityRuleLevel;
  scope: 'project' | 'character' | 'environment' | 'historical' | 'audio' | 'visual';
  description: string;
  checkKeywords: string[];
  suggestedCorrection: string;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ContinuityWarningRecord {
  id: string;
  projectId: string;
  sceneId?: string;
  relatedMemoryId?: string;
  category: string;
  warning: string;
  conflictDescription: string;
  suggestedCorrection: string;
  status: WarningResolutionStatus;
  resolutionNote: string;
  fingerprint: string;
  detectedAt: string;
  updatedAt: string;
}

export interface ProductionDecisionRecord {
  id: string;
  projectId: string;
  decision: string;
  reason: string;
  decisionDate: string;
  relatedSceneId?: string;
  relatedCharacterId?: string;
  relatedSourceId?: string;
  status: DecisionStatus;
  supersededById?: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface MemoryVersionRecord {
  id: string;
  projectId: string;
  entityType: 'memory' | 'characterBible' | 'environmentBible' | 'decision';
  entityId: string;
  version: number;
  title: string;
  contentSnapshot: string;
  changeNote: string;
  savedAt: string;
}

export interface MemoryRelationshipRecord {
  id: string;
  projectId: string;
  sourceType: GraphEntityType;
  sourceId: string;
  sourceLabel: string;
  relationLabel: string;
  targetType: GraphEntityType;
  targetId: string;
  targetLabel: string;
  createdAt: string;
}

export interface ContextPackageRecord {
  id: string;
  projectId: string;
  title: string;
  format: ContextPackageFormat;
  includedSections: string[];
  recordCount: number;
  contentPreview: string;
  createdAt: string;
}

/* =========================================================================
 * Phase 10: AI Workflow Orchestration & External Tool Integration
 * ========================================================================= */

export const WORKFLOW_CATEGORIES = [
  'Documentary Production',
  'Character Production',
  'Environment & City',
  '3D Animated Video',
  'Islamic Verification',
  'Custom Pipeline',
] as const;
export type WorkflowCategory = (typeof WORKFLOW_CATEGORIES)[number];

export const WORKFLOW_STATUSES = ['draft', 'active', 'disabled'] as const;
export type WorkflowStatus = (typeof WORKFLOW_STATUSES)[number];

export const WORKFLOW_STEP_TYPES = ['research', 'visual', 'production', 'quality', 'export'] as const;
export type WorkflowStepType = (typeof WORKFLOW_STEP_TYPES)[number];

export const WORKFLOW_STEP_SUBTYPES = [
  // Research
  'Historical research',
  'Source verification',
  'Claim validation',
  'Timeline creation',
  // Visual
  'Character design',
  'Costume design',
  'Architecture design',
  'Environment design',
  // Production
  'Script analysis',
  'Scene breakdown',
  'Shot planning',
  'Storyboard specification',
  'Camera planning',
  'Lighting planning',
  'Audio planning',
  // Quality
  'Historical QA',
  'Islamic source verification',
  'Anachronism detection',
  'Character continuity',
  'Environment continuity',
  // Export
  'Markdown',
  'JSON',
  'CSV',
  'Production package',
] as const;
export type WorkflowStepSubtype = (typeof WORKFLOW_STEP_SUBTYPES)[number];

export const WORKFLOW_STEP_SUBTYPE_GROUPS: Record<WorkflowStepType, readonly WorkflowStepSubtype[]> = {
  research: ['Historical research', 'Source verification', 'Claim validation', 'Timeline creation'],
  visual: ['Character design', 'Costume design', 'Architecture design', 'Environment design'],
  production: [
    'Script analysis',
    'Scene breakdown',
    'Shot planning',
    'Storyboard specification',
    'Camera planning',
    'Lighting planning',
    'Audio planning',
  ],
  quality: [
    'Historical QA',
    'Islamic source verification',
    'Anachronism detection',
    'Character continuity',
    'Environment continuity',
  ],
  export: ['Markdown', 'JSON', 'CSV', 'Production package'],
};

export const APPROVAL_GATE_TYPES = [
  'none',
  'disputed_claims',
  'fictionalized_dialogue',
  'uncertain_visual',
  'external_provider_send',
  'final_export',
] as const;
export type ApprovalGateType = (typeof APPROVAL_GATE_TYPES)[number];

export const WORKFLOW_ERROR_POLICIES = ['pause', 'fail', 'manual_retry'] as const;
export type WorkflowErrorPolicy = (typeof WORKFLOW_ERROR_POLICIES)[number];

export const WORKFLOW_RUN_STATUSES = [
  'pending',
  'running',
  'waiting_approval',
  'paused',
  'completed',
  'failed',
  'cancelled',
] as const;
export type WorkflowRunStatus = (typeof WORKFLOW_RUN_STATUSES)[number];

export const WORKFLOW_STEP_RUN_STATUSES = [
  'pending',
  'running',
  'waiting_approval',
  'completed',
  'failed',
  'skipped',
  'rejected',
] as const;
export type WorkflowStepRunStatus = (typeof WORKFLOW_STEP_RUN_STATUSES)[number];

export const AI_PROVIDER_IDS = ['local-rule-based', 'gemini', 'claude', 'openai-compatible'] as const;
export type AiProviderId = (typeof AI_PROVIDER_IDS)[number];

export const PROVIDER_CONNECTION_STATUSES = [
  'local_ready',
  'not_configured',
  'configured_untested',
  'connected',
  'error',
] as const;
export type ProviderConnectionStatus = (typeof PROVIDER_CONNECTION_STATUSES)[number];

export const INTEGRATION_CATEGORIES = [
  'Image Generation',
  'Video Generation',
  'Voice Generation',
  'Audio Tools',
  'File Storage',
  'Research Sources',
  'Editing Applications',
] as const;
export type IntegrationCategory = (typeof INTEGRATION_CATEGORIES)[number];

export const INTEGRATION_STATUSES = ['planned', 'not_connected', 'configured_untested', 'connected', 'disabled'] as const;
export type IntegrationStatus = (typeof INTEGRATION_STATUSES)[number];

export interface WorkflowInputField {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'number' | 'select';
  required: boolean;
  defaultValue?: string;
  placeholder?: string;
  options?: string[];
}

export interface WorkflowRecord {
  id: string;
  name: string;
  description: string;
  category: WorkflowCategory;
  inputSchema: WorkflowInputField[];
  outputSchemaSummary: string;
  validationRules: string[];
  errorHandling: WorkflowErrorPolicy;
  version: number;
  status: WorkflowStatus;
  isBuiltIn: boolean;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowVersionRecord {
  id: string;
  workflowId: string;
  version: number;
  name: string;
  snapshotJson: string;
  changeNote: string;
  savedAt: string;
}

export interface WorkflowStepRecord {
  id: string;
  workflowId: string;
  stepKey: string;
  orderIndex: number;
  name: string;
  description: string;
  stepType: WorkflowStepType;
  subtype: WorkflowStepSubtype;
  dependencies: string[];
  requiredInputs: string[];
  outputFormat: 'structured' | 'markdown' | 'json' | 'csv';
  promptTemplate: string;
  approvalGate: ApprovalGateType;
  approvalPrompt?: string;
  allowExternalAi: boolean;
  isOptional: boolean;
}

export interface WorkflowRunRecord {
  id: string;
  workflowId: string;
  workflowName: string;
  workflowVersion: number;
  executionMode: 'local-rule-based' | 'external-ai';
  providerId: AiProviderId;
  providerModel: string;
  status: WorkflowRunStatus;
  inputs: Record<string, string>;
  currentStepKey?: string;
  errorMessage?: string;
  exportReferences: string[];
  startedAt: string;
  endedAt?: string;
  updatedAt: string;
}

export interface WorkflowStepResultRecord {
  id: string;
  runId: string;
  workflowId: string;
  stepKey: string;
  stepName: string;
  stepType: WorkflowStepType;
  subtype: WorkflowStepSubtype;
  executionMode: 'local-rule-based' | 'external-ai';
  providerId: AiProviderId;
  providerModel: string;
  status: WorkflowStepRunStatus;
  attempts: number;
  inputSnapshotJson: string;
  outputSummary: string;
  outputPayloadJson: string;
  warnings: string[];
  errorMessage?: string;
  startedAt?: string;
  endedAt?: string;
  durationMs: number;
}

export interface AiProviderConfigRecord {
  id: AiProviderId;
  providerName: string;
  displayLabel: string;
  connectionStatus: ProviderConnectionStatus;
  modelName: string;
  endpointUrl: string;
  envVarName: string;
  apiKeyStatus: 'not_required' | 'missing' | 'configured_server_env';
  keyStoragePolicy: 'none' | 'server_env_only';
  requestFormat: string;
  responseFormat: string;
  errorHandlingNotes: string;
  rateLimitNotes: string;
  enabled: boolean;
  isFreeLocal: boolean;
  lastTestedAt?: string;
  lastTestMessage?: string;
  updatedAt: string;
}

export interface IntegrationRegistryRecord {
  id: string;
  name: string;
  category: IntegrationCategory;
  purpose: string;
  provider: string;
  supportedOperations: string[];
  authType: 'None' | 'API Key (BYOK)' | 'OAuth 2.0' | 'Bearer Token' | 'Local Export';
  requiredPermissions: string[];
  connectionStatus: IntegrationStatus;
  documentationUrl: string;
  knownLimitations: string[];
  isBuiltIn: boolean;
  updatedAt: string;
}

export interface ExecutionApprovalRecord {
  id: string;
  runId: string;
  workflowId: string;
  stepKey: string;
  stepName: string;
  gateType: ApprovalGateType;
  decision: 'approved' | 'rejected';
  reviewerNote: string;
  providerExposed?: string;
  decidedAt: string;
}
