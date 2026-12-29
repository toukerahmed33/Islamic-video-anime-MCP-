import Dexie, { type Table } from 'dexie';
import type {
  ArchitectureProfileRecord,
  CharacterConsistencySheetRecord,
  CharacterProfileRecord,
  CityProfileRecord,
  ClaimRecord,
  CostumeProfileRecord,
  DashboardCounts,
  EnvironmentProfileRecord,
  HistoricalClaimRecord,
  HistoricalEventRecord,
  HistoricalFigureRecord,
  HistoricalLocationRecord,
  HistoricalPeriodRecord,
  HistoricalRelationshipRecord,
  HistoricalSourceRecord,
  IslamicReferenceRecord,
  PeriodRecord,
  ProjectMemoryAssetRecord,
  ReusableTemplateRecord,
  SceneTemplateRecord,
  SkillCategoryRecord,
  SkillDependencyRecord,
  SkillRecord,
  SkillTestRunRecord,
  SkillVersionRecord,
  StudioSettingRecord,
  VisualCharacterProfileRecord,
  VisualEnvironmentProfileRecord,
  VisualPromptTemplateRecord,
  VisualReferenceRecord,
  VisualStylePresetRecord,
  ProductionProjectRecord,
  ScriptRecord,
  ProductionSceneRecord,
  ShotRecord,
  StoryboardPanelRecord,
  AudioTrackRecord,
  SceneContinuityRecord,
  ProductionExportRecord,
  CameraPlanRecord,
  LensPresetRecord,
  LightingPlanRecord,
  CinematicLookRecord,
  AudioPlanRecord,
  SoundLibraryAssetRecord,
  VoiceProfileRecord,
  MusicDirectionRecord,
  AudioMixPlanRecord,
  ProjectMemoryEntryRecord,
  CharacterBibleRecord,
  EnvironmentBibleRecord,
  ContinuityRuleRecord,
  ContinuityWarningRecord,
  ProductionDecisionRecord,
  MemoryVersionRecord,
  MemoryRelationshipRecord,
  ContextPackageRecord,
  WorkflowRecord,
  WorkflowVersionRecord,
  WorkflowStepRecord,
  WorkflowRunRecord,
  WorkflowStepResultRecord,
  AiProviderConfigRecord,
  IntegrationRegistryRecord,
  ExecutionApprovalRecord,
} from '../types/models';
import {
  SEED_CHARACTERS,
  SEED_CITIES,
  SEED_CLAIMS,
  SEED_ENVIRONMENTS,
  SEED_HISTORICAL_SOURCES,
  SEED_MEMORY_ASSETS,
  SEED_PERIODS,
  SEED_SCENES,
  SEED_SETTINGS,
  SEED_SKILLS,
  SEED_SKILL_DEPENDENCIES,
  SEED_SKILL_VERSIONS,
  SEED_TEMPLATES,
} from './seedData';
import {
  mapCityToHistoricalLocation,
  mapLegacyClaimToHistoricalClaim,
  mapPeriodToHistoricalPeriod,
  SEED_HISTORICAL_CLAIMS,
  SEED_HISTORICAL_EVENTS,
  SEED_HISTORICAL_FIGURES,
  SEED_HISTORICAL_RELATIONSHIPS,
  SEED_ISLAMIC_REFERENCES,
} from './historicalSeed';
import {
  SEED_CHARACTER_SHEETS,
  SEED_VISUAL_ARCHITECTURE,
  SEED_VISUAL_CHARACTERS,
  SEED_VISUAL_COSTUMES,
  SEED_VISUAL_ENVIRONMENTS,
  SEED_VISUAL_PROMPTS,
  SEED_VISUAL_REFERENCES,
  SEED_VISUAL_STYLES,
} from './visualSeed';
import {
  SEED_DIALOGUE_TRACKS,
  SEED_NARRATION_TRACKS,
  SEED_PRODUCTION_PROJECTS,
  SEED_PRODUCTION_SCENES,
  SEED_SCENE_CONTINUITY,
  SEED_SCRIPTS,
  SEED_SHOTS,
  SEED_STORYBOARD_PANELS,
} from './sceneBuilderSeed';
import {
  SEED_AUDIO_MIX_PLANS,
  SEED_AUDIO_PLANS,
  SEED_CAMERA_PLANS,
  SEED_CINEMATIC_LOOKS,
  SEED_LENS_PRESETS,
  SEED_LIGHTING_PLANS,
  SEED_MUSIC_DIRECTIONS,
  SEED_SOUND_LIBRARY,
  SEED_VOICE_PROFILES,
} from './cinemaAudioSeed';
import {
  SEED_CHARACTER_BIBLES,
  SEED_CONTINUITY_RULES,
  SEED_ENVIRONMENT_BIBLES,
  SEED_MEMORY_RELATIONSHIPS,
  SEED_MEMORY_VERSIONS,
  SEED_PRODUCTION_DECISIONS,
  SEED_PROJECT_MEMORY,
} from './projectMemorySeed';
import {
  SEED_AI_PROVIDERS,
  SEED_INTEGRATIONS,
  SEED_WORKFLOWS,
  SEED_WORKFLOW_STEPS,
} from './workflowSeed';
import { PREDEFINED_SKILL_CATEGORIES } from './skillCategories';
import {
  getEffectiveSkillStatus,
  inferCategoryFromTags,
  parseSectionsFromMarkdown,
} from '../services/skillsEngine';

export const HIWS_DB_NAME = 'hiws-studio-db';
export const HIWS_SCHEMA_VERSION = 8;

export class HiwsDatabase extends Dexie {
  skills!: Table<SkillRecord, string>;
  skillVersions!: Table<SkillVersionRecord, string>;
  skillCategories!: Table<SkillCategoryRecord, string>;
  skillDependencies!: Table<SkillDependencyRecord, string>;
  skillTestRuns!: Table<SkillTestRunRecord, string>;
  periods!: Table<PeriodRecord, string>;
  cities!: Table<CityProfileRecord, string>;
  historicalSources!: Table<HistoricalSourceRecord, string>;
  claims!: Table<ClaimRecord, string>;
  historicalPeriods!: Table<HistoricalPeriodRecord, string>;
  historicalEvents!: Table<HistoricalEventRecord, string>;
  historicalFigures!: Table<HistoricalFigureRecord, string>;
  historicalClaims!: Table<HistoricalClaimRecord, string>;
  historicalLocations!: Table<HistoricalLocationRecord, string>;
  historicalRelationships!: Table<HistoricalRelationshipRecord, string>;
  islamicReferences!: Table<IslamicReferenceRecord, string>;
  characterProfiles!: Table<VisualCharacterProfileRecord, string>;
  costumeProfiles!: Table<CostumeProfileRecord, string>;
  architectureProfiles!: Table<ArchitectureProfileRecord, string>;
  environmentProfiles!: Table<VisualEnvironmentProfileRecord, string>;
  visualStyles!: Table<VisualStylePresetRecord, string>;
  visualReferences!: Table<VisualReferenceRecord, string>;
  characterConsistencySheets!: Table<CharacterConsistencySheetRecord, string>;
  visualPromptTemplates!: Table<VisualPromptTemplateRecord, string>;
  productionProjects!: Table<ProductionProjectRecord, string>;
  scripts!: Table<ScriptRecord, string>;
  productionScenes!: Table<ProductionSceneRecord, string>;
  shots!: Table<ShotRecord, string>;
  storyboardPanels!: Table<StoryboardPanelRecord, string>;
  dialogueTracks!: Table<AudioTrackRecord, string>;
  narrationTracks!: Table<AudioTrackRecord, string>;
  sceneContinuity!: Table<SceneContinuityRecord, string>;
  productionExports!: Table<ProductionExportRecord, string>;
  cameraPlans!: Table<CameraPlanRecord, string>;
  lensPresets!: Table<LensPresetRecord, string>;
  lightingPlans!: Table<LightingPlanRecord, string>;
  cinematicLooks!: Table<CinematicLookRecord, string>;
  audioPlans!: Table<AudioPlanRecord, string>;
  soundLibrary!: Table<SoundLibraryAssetRecord, string>;
  voiceProfiles!: Table<VoiceProfileRecord, string>;
  musicDirections!: Table<MusicDirectionRecord, string>;
  audioMixPlans!: Table<AudioMixPlanRecord, string>;
  projectMemory!: Table<ProjectMemoryEntryRecord, string>;
  characterBibles!: Table<CharacterBibleRecord, string>;
  environmentBibles!: Table<EnvironmentBibleRecord, string>;
  continuityRules!: Table<ContinuityRuleRecord, string>;
  continuityWarnings!: Table<ContinuityWarningRecord, string>;
  productionDecisions!: Table<ProductionDecisionRecord, string>;
  memoryVersions!: Table<MemoryVersionRecord, string>;
  memoryRelationships!: Table<MemoryRelationshipRecord, string>;
  contextPackages!: Table<ContextPackageRecord, string>;
  workflows!: Table<WorkflowRecord, string>;
  workflowVersions!: Table<WorkflowVersionRecord, string>;
  workflowSteps!: Table<WorkflowStepRecord, string>;
  workflowRuns!: Table<WorkflowRunRecord, string>;
  workflowStepResults!: Table<WorkflowStepResultRecord, string>;
  aiProviderConfigs!: Table<AiProviderConfigRecord, string>;
  integrationRegistry!: Table<IntegrationRegistryRecord, string>;
  executionApprovals!: Table<ExecutionApprovalRecord, string>;
  characters!: Table<CharacterProfileRecord, string>;
  environments!: Table<EnvironmentProfileRecord, string>;
  scenes!: Table<SceneTemplateRecord, string>;
  templates!: Table<ReusableTemplateRecord, string>;
  assets!: Table<ProjectMemoryAssetRecord, string>;
  settings!: Table<StudioSettingRecord, string>;

  constructor() {
    super(HIWS_DB_NAME);

    // Schema v1 — Initial local-first foundation with 12 tables (preserved for safe migration)
    this.version(1).stores({
      skills: 'id, name, enabled, version, updatedAt, *tags',
      skillVersions: 'id, skillId, version, savedAt',
      periods: 'id, name, orderIndex',
      cities: 'id, slug, name, period, confidenceLevel',
      historicalSources: 'id, title, period, category, evidenceType, confidenceLevel, updatedAt',
      claims: 'id, sourceId, period, evidenceType, confidenceLevel',
      characters: 'id, name, category, period, region, historicalConfidence',
      environments: 'id, name, period, cityOrRegion, confidenceLevel',
      scenes: 'id, title, sceneType, period, historicalStatus, updatedAt',
      templates: 'id, kind, category, name, period, *tags',
      assets: 'id, assetKind, category, title, period, updatedAt',
      settings: 'key',
    });

    // Schema v2 — Phase 2 Advanced Skills Engine migration (non-destructive)
    this.version(2)
      .stores({
        skills: 'id, name, categoryId, status, enabled, version, updatedAt, *tags',
        skillVersions: 'id, skillId, version, status, savedAt',
        skillCategories: 'id, name, isCustom, orderIndex',
        skillDependencies: 'id, skillId, dependsOnSkillId',
        skillTestRuns: 'id, skillId, skillVersion, createdAt',
        periods: 'id, name, orderIndex',
        cities: 'id, slug, name, period, confidenceLevel',
        historicalSources: 'id, title, period, category, evidenceType, confidenceLevel, updatedAt',
        claims: 'id, sourceId, period, evidenceType, confidenceLevel',
        characters: 'id, name, category, period, region, historicalConfidence',
        environments: 'id, name, period, cityOrRegion, confidenceLevel',
        scenes: 'id, title, sceneType, period, historicalStatus, updatedAt',
        templates: 'id, kind, category, name, period, *tags',
        assets: 'id, assetKind, category, title, period, updatedAt',
        settings: 'key',
      })
      .upgrade(async (tx) => {
        // 1. Seed predefined categories if absent (never overwrites user-customized entries)
        const catTable = tx.table<SkillCategoryRecord, string>('skillCategories');
        const existingCatIds = new Set((await catTable.toCollection().primaryKeys()) as string[]);
        const missingCats = PREDEFINED_SKILL_CATEGORIES.filter((c) => !existingCatIds.has(c.id));
        if (missingCats.length > 0) {
          await catTable.bulkPut(missingCats);
        }

        // 2. Backfill existing skills without destroying user content
        await tx
          .table<SkillRecord, string>('skills')
          .toCollection()
          .modify((skill) => {
            if (!skill.status) {
              skill.status = skill.enabled ? 'active' : 'disabled';
            }
            skill.enabled = skill.status === 'active';
            if (!skill.categoryId) {
              skill.categoryId = inferCategoryFromTags(skill.tags ?? []);
            }
            if (!skill.sections) {
              const body = skill.markdownContent.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
              skill.sections = parseSectionsFromMarkdown(body);
            }
          });

        // 3. Backfill version snapshots non-destructively
        await tx
          .table<SkillVersionRecord, string>('skillVersions')
          .toCollection()
          .modify((ver) => {
            if (!ver.categoryId) {
              ver.categoryId = inferCategoryFromTags(ver.tags ?? []);
            }
            if (!ver.status) {
              ver.status = 'active';
            }
          });
      });

    // Schema v3 — Phase 3 Historical Knowledge & Evidence Management (22 tables, non-destructive)
    this.version(3)
      .stores({
        skills: 'id, name, categoryId, status, enabled, version, updatedAt, *tags',
        skillVersions: 'id, skillId, version, status, savedAt',
        skillCategories: 'id, name, isCustom, orderIndex',
        skillDependencies: 'id, skillId, dependsOnSkillId',
        skillTestRuns: 'id, skillId, skillVersion, createdAt',
        periods: 'id, name, orderIndex',
        cities: 'id, slug, name, period, confidenceLevel',
        historicalSources: 'id, title, period, category, sourceType, evidenceType, confidenceLevel, updatedAt',
        claims: 'id, sourceId, period, evidenceType, confidenceLevel',
        historicalPeriods: 'id, name, region, startDate, endDate, updatedAt',
        historicalEvents: 'id, title, periodId, locationId, dateText, confidenceLevel, updatedAt',
        historicalFigures: 'id, name, periodId, historicalRole, confidenceLevel, updatedAt',
        historicalClaims: 'id, category, verificationStatus, epistemicType, relatedPeriodId, relatedEventId, relatedFigureId, relatedLocationId, updatedAt',
        historicalLocations: 'id, historicalName, modernName, region, periodId, updatedAt',
        historicalRelationships: 'id, sourceType, sourceId, relationType, targetType, targetId, createdAt',
        islamicReferences: 'id, reportCategory, verificationStatus, surahName, hadithCollection, updatedAt',
        characters: 'id, name, category, period, region, historicalConfidence',
        environments: 'id, name, period, cityOrRegion, confidenceLevel',
        scenes: 'id, title, sceneType, period, historicalStatus, updatedAt',
        templates: 'id, kind, category, name, period, *tags',
        assets: 'id, assetKind, category, title, period, updatedAt',
        settings: 'key',
      })
      .upgrade(async (tx) => {
        // Non-destructively backfill Phase 3 tables from existing Phase 1/2 records when empty
        const hpTable = tx.table<HistoricalPeriodRecord, string>('historicalPeriods');
        if ((await hpTable.count()) === 0) {
          const oldPeriods = await tx.table<PeriodRecord, string>('periods').toArray();
          if (oldPeriods.length > 0) {
            await hpTable.bulkPut(oldPeriods.map(mapPeriodToHistoricalPeriod));
          }
        }

        const hlTable = tx.table<HistoricalLocationRecord, string>('historicalLocations');
        if ((await hlTable.count()) === 0) {
          const oldCities = await tx.table<CityProfileRecord, string>('cities').toArray();
          if (oldCities.length > 0) {
            await hlTable.bulkPut(oldCities.map(mapCityToHistoricalLocation));
          }
        }

        const hcTable = tx.table<HistoricalClaimRecord, string>('historicalClaims');
        if ((await hcTable.count()) === 0) {
          const oldClaims = await tx.table<ClaimRecord, string>('claims').toArray();
          if (oldClaims.length > 0) {
            await hcTable.bulkPut(oldClaims.map(mapLegacyClaimToHistoricalClaim));
          }
        }
      });

    // Schema v4 — Phase 4 Historical Visual Production Studio (30 tables, non-destructive)
    this.version(4).stores({
      skills: 'id, name, categoryId, status, enabled, version, updatedAt, *tags',
      skillVersions: 'id, skillId, version, status, savedAt',
      skillCategories: 'id, name, isCustom, orderIndex',
      skillDependencies: 'id, skillId, dependsOnSkillId',
      skillTestRuns: 'id, skillId, skillVersion, createdAt',
      periods: 'id, name, orderIndex',
      cities: 'id, slug, name, period, confidenceLevel',
      historicalSources: 'id, title, period, category, sourceType, evidenceType, confidenceLevel, updatedAt',
      claims: 'id, sourceId, period, evidenceType, confidenceLevel',
      historicalPeriods: 'id, name, region, startDate, endDate, updatedAt',
      historicalEvents: 'id, title, periodId, locationId, dateText, confidenceLevel, updatedAt',
      historicalFigures: 'id, name, periodId, historicalRole, confidenceLevel, updatedAt',
      historicalClaims: 'id, category, verificationStatus, epistemicType, relatedPeriodId, relatedEventId, relatedFigureId, relatedLocationId, updatedAt',
      historicalLocations: 'id, historicalName, modernName, region, periodId, updatedAt',
      historicalRelationships: 'id, sourceType, sourceId, relationType, targetType, targetId, createdAt',
      islamicReferences: 'id, reportCategory, verificationStatus, surahName, hadithCollection, updatedAt',
      characterProfiles: 'id, name, historicalStatus, periodId, region, evidenceLevel, updatedAt',
      costumeProfiles: 'id, name, periodId, region, socialContext, evidenceLevel, updatedAt',
      architectureProfiles: 'id, name, buildingType, periodId, region, evidenceLevel, updatedAt',
      environmentProfiles: 'id, name, environmentKind, periodId, geography, evidenceLevel, updatedAt',
      visualStyles: 'id, name, isDefault, updatedAt',
      visualReferences: 'id, title, targetType, targetId, evidenceLevel, updatedAt',
      characterConsistencySheets: 'id, characterId, title, updatedAt',
      visualPromptTemplates: 'id, title, promptType, visualStyleId, evidenceLevel, updatedAt',
      characters: 'id, name, category, period, region, historicalConfidence',
      environments: 'id, name, period, cityOrRegion, confidenceLevel',
      scenes: 'id, title, sceneType, period, historicalStatus, updatedAt',
      templates: 'id, kind, category, name, period, *tags',
      assets: 'id, assetKind, category, title, period, updatedAt',
      settings: 'key',
    });

    // Schema v5 — Phase 5 Scene Builder & Storyboard Engine (39 tables, non-destructive)
    // Preserves Phase 1 `scenes` table (reusable Scene Templates) intact.
    this.version(5).stores({
      skills: 'id, name, categoryId, status, enabled, version, updatedAt, *tags',
      skillVersions: 'id, skillId, version, status, savedAt',
      skillCategories: 'id, name, isCustom, orderIndex',
      skillDependencies: 'id, skillId, dependsOnSkillId',
      skillTestRuns: 'id, skillId, skillVersion, createdAt',
      periods: 'id, name, orderIndex',
      cities: 'id, slug, name, period, confidenceLevel',
      historicalSources: 'id, title, period, category, sourceType, evidenceType, confidenceLevel, updatedAt',
      claims: 'id, sourceId, period, evidenceType, confidenceLevel',
      historicalPeriods: 'id, name, region, startDate, endDate, updatedAt',
      historicalEvents: 'id, title, periodId, locationId, dateText, confidenceLevel, updatedAt',
      historicalFigures: 'id, name, periodId, historicalRole, confidenceLevel, updatedAt',
      historicalClaims: 'id, category, verificationStatus, epistemicType, relatedPeriodId, relatedEventId, relatedFigureId, relatedLocationId, updatedAt',
      historicalLocations: 'id, historicalName, modernName, region, periodId, updatedAt',
      historicalRelationships: 'id, sourceType, sourceId, relationType, targetType, targetId, createdAt',
      islamicReferences: 'id, reportCategory, verificationStatus, surahName, hadithCollection, updatedAt',
      characterProfiles: 'id, name, historicalStatus, periodId, region, evidenceLevel, updatedAt',
      costumeProfiles: 'id, name, periodId, region, socialContext, evidenceLevel, updatedAt',
      architectureProfiles: 'id, name, buildingType, periodId, region, evidenceLevel, updatedAt',
      environmentProfiles: 'id, name, environmentKind, periodId, geography, evidenceLevel, updatedAt',
      visualStyles: 'id, name, isDefault, updatedAt',
      visualReferences: 'id, title, targetType, targetId, evidenceLevel, updatedAt',
      characterConsistencySheets: 'id, characterId, title, updatedAt',
      visualPromptTemplates: 'id, title, promptType, visualStyleId, evidenceLevel, updatedAt',
      productionProjects: 'id, title, category, status, historicalPeriod, updatedAt',
      scripts: 'id, projectId, title, updatedAt',
      productionScenes: 'id, projectId, sceneNumber, sceneCode, title, period, updatedAt',
      shots: 'id, projectId, sceneId, shotNumber, shotType, updatedAt',
      storyboardPanels: 'id, projectId, sceneId, shotId, panelOrder, updatedAt',
      dialogueTracks: 'id, projectId, sceneId, trackType, speaker, updatedAt',
      narrationTracks: 'id, projectId, sceneId, trackType, speaker, updatedAt',
      sceneContinuity: 'id, projectId, sceneId, status, updatedAt',
      productionExports: 'id, projectId, exportType, exportedAt',
      characters: 'id, name, category, period, region, historicalConfidence',
      environments: 'id, name, period, cityOrRegion, confidenceLevel',
      scenes: 'id, title, sceneType, period, historicalStatus, updatedAt',
      templates: 'id, kind, category, name, period, *tags',
      assets: 'id, assetKind, category, title, period, updatedAt',
      settings: 'key',
    });

    // Schema v6 — Phase 6 Cinematography & Audio Production Engine (48 tables, non-destructive)
    this.version(6).stores({
      skills: 'id, name, categoryId, status, enabled, version, updatedAt, *tags',
      skillVersions: 'id, skillId, version, status, savedAt',
      skillCategories: 'id, name, isCustom, orderIndex',
      skillDependencies: 'id, skillId, dependsOnSkillId',
      skillTestRuns: 'id, skillId, skillVersion, createdAt',
      periods: 'id, name, orderIndex',
      cities: 'id, slug, name, period, confidenceLevel',
      historicalSources: 'id, title, period, category, sourceType, evidenceType, confidenceLevel, updatedAt',
      claims: 'id, sourceId, period, evidenceType, confidenceLevel',
      historicalPeriods: 'id, name, region, startDate, endDate, updatedAt',
      historicalEvents: 'id, title, periodId, locationId, dateText, confidenceLevel, updatedAt',
      historicalFigures: 'id, name, periodId, historicalRole, confidenceLevel, updatedAt',
      historicalClaims: 'id, category, verificationStatus, epistemicType, relatedPeriodId, relatedEventId, relatedFigureId, relatedLocationId, updatedAt',
      historicalLocations: 'id, historicalName, modernName, region, periodId, updatedAt',
      historicalRelationships: 'id, sourceType, sourceId, relationType, targetType, targetId, createdAt',
      islamicReferences: 'id, reportCategory, verificationStatus, surahName, hadithCollection, updatedAt',
      characterProfiles: 'id, name, historicalStatus, periodId, region, evidenceLevel, updatedAt',
      costumeProfiles: 'id, name, periodId, region, socialContext, evidenceLevel, updatedAt',
      architectureProfiles: 'id, name, buildingType, periodId, region, evidenceLevel, updatedAt',
      environmentProfiles: 'id, name, environmentKind, periodId, geography, evidenceLevel, updatedAt',
      visualStyles: 'id, name, isDefault, updatedAt',
      visualReferences: 'id, title, targetType, targetId, evidenceLevel, updatedAt',
      characterConsistencySheets: 'id, characterId, title, updatedAt',
      visualPromptTemplates: 'id, title, promptType, visualStyleId, evidenceLevel, updatedAt',
      productionProjects: 'id, title, category, status, historicalPeriod, updatedAt',
      scripts: 'id, projectId, title, updatedAt',
      productionScenes: 'id, projectId, sceneNumber, sceneCode, title, period, updatedAt',
      shots: 'id, projectId, sceneId, shotNumber, shotType, updatedAt',
      storyboardPanels: 'id, projectId, sceneId, shotId, panelOrder, updatedAt',
      dialogueTracks: 'id, projectId, sceneId, trackType, speaker, updatedAt',
      narrationTracks: 'id, projectId, sceneId, trackType, speaker, updatedAt',
      sceneContinuity: 'id, projectId, sceneId, status, updatedAt',
      productionExports: 'id, projectId, exportType, exportedAt',
      cameraPlans: 'id, projectId, sceneId, shotId, lensPresetId, cameraAngle, cameraMovement, updatedAt',
      lensPresets: 'id, name, focalLengthMm, isBuiltIn, updatedAt',
      lightingPlans: 'id, projectId, sceneId, shotId, lightingType, lookPresetId, updatedAt',
      cinematicLooks: 'id, name, isBuiltIn, updatedAt',
      audioPlans: 'id, projectId, sceneId, shotId, type, volumePriority, updatedAt',
      soundLibrary: 'id, name, category, updatedAt',
      voiceProfiles: 'id, projectId, voiceIdentity, language, updatedAt',
      musicDirections: 'id, projectId, sceneId, title, isArtisticInterpretation, updatedAt',
      audioMixPlans: 'id, projectId, sceneId, title, updatedAt',
      characters: 'id, name, category, period, region, historicalConfidence',
      environments: 'id, name, period, cityOrRegion, confidenceLevel',
      scenes: 'id, title, sceneType, period, historicalStatus, updatedAt',
      templates: 'id, kind, category, name, period, *tags',
      assets: 'id, assetKind, category, title, period, updatedAt',
      settings: 'key',
    });

    // Schema v7 — Phase 7 Project Memory & Continuity System (57 tables, non-destructive)
    // Preserves Phase 1 `assets` table (Project Memory ledger) and all v1–v6 tables intact.
    this.version(7).stores({
      skills: 'id, name, categoryId, status, enabled, version, updatedAt, *tags',
      skillVersions: 'id, skillId, version, status, savedAt',
      skillCategories: 'id, name, isCustom, orderIndex',
      skillDependencies: 'id, skillId, dependsOnSkillId',
      skillTestRuns: 'id, skillId, skillVersion, createdAt',
      periods: 'id, name, orderIndex',
      cities: 'id, slug, name, period, confidenceLevel',
      historicalSources: 'id, title, period, category, sourceType, evidenceType, confidenceLevel, updatedAt',
      claims: 'id, sourceId, period, evidenceType, confidenceLevel',
      historicalPeriods: 'id, name, region, startDate, endDate, updatedAt',
      historicalEvents: 'id, title, periodId, locationId, dateText, confidenceLevel, updatedAt',
      historicalFigures: 'id, name, periodId, historicalRole, confidenceLevel, updatedAt',
      historicalClaims: 'id, category, verificationStatus, epistemicType, relatedPeriodId, relatedEventId, relatedFigureId, relatedLocationId, updatedAt',
      historicalLocations: 'id, historicalName, modernName, region, periodId, updatedAt',
      historicalRelationships: 'id, sourceType, sourceId, relationType, targetType, targetId, createdAt',
      islamicReferences: 'id, reportCategory, verificationStatus, surahName, hadithCollection, updatedAt',
      characterProfiles: 'id, name, historicalStatus, periodId, region, evidenceLevel, updatedAt',
      costumeProfiles: 'id, name, periodId, region, socialContext, evidenceLevel, updatedAt',
      architectureProfiles: 'id, name, buildingType, periodId, region, evidenceLevel, updatedAt',
      environmentProfiles: 'id, name, environmentKind, periodId, geography, evidenceLevel, updatedAt',
      visualStyles: 'id, name, isDefault, updatedAt',
      visualReferences: 'id, title, targetType, targetId, evidenceLevel, updatedAt',
      characterConsistencySheets: 'id, characterId, title, updatedAt',
      visualPromptTemplates: 'id, title, promptType, visualStyleId, evidenceLevel, updatedAt',
      productionProjects: 'id, title, category, status, historicalPeriod, updatedAt',
      scripts: 'id, projectId, title, updatedAt',
      productionScenes: 'id, projectId, sceneNumber, sceneCode, title, period, updatedAt',
      shots: 'id, projectId, sceneId, shotNumber, shotType, updatedAt',
      storyboardPanels: 'id, projectId, sceneId, shotId, panelOrder, updatedAt',
      dialogueTracks: 'id, projectId, sceneId, trackType, speaker, updatedAt',
      narrationTracks: 'id, projectId, sceneId, trackType, speaker, updatedAt',
      sceneContinuity: 'id, projectId, sceneId, status, updatedAt',
      productionExports: 'id, projectId, exportType, exportedAt',
      cameraPlans: 'id, projectId, sceneId, shotId, lensPresetId, cameraAngle, cameraMovement, updatedAt',
      lensPresets: 'id, name, focalLengthMm, isBuiltIn, updatedAt',
      lightingPlans: 'id, projectId, sceneId, shotId, lightingType, lookPresetId, updatedAt',
      cinematicLooks: 'id, name, isBuiltIn, updatedAt',
      audioPlans: 'id, projectId, sceneId, shotId, type, volumePriority, updatedAt',
      soundLibrary: 'id, name, category, updatedAt',
      voiceProfiles: 'id, projectId, voiceIdentity, language, updatedAt',
      musicDirections: 'id, projectId, sceneId, title, isArtisticInterpretation, updatedAt',
      audioMixPlans: 'id, projectId, sceneId, title, updatedAt',
      projectMemory: 'id, projectId, category, title, version, updatedAt, *tags',
      characterBibles: 'id, projectId, stableCharacterId, name, version, updatedAt',
      environmentBibles: 'id, projectId, stableEnvironmentId, location, historicalPeriod, version, updatedAt',
      continuityRules: 'id, projectId, level, scope, enabled, updatedAt',
      continuityWarnings: 'id, projectId, sceneId, status, fingerprint, detectedAt, updatedAt',
      productionDecisions: 'id, projectId, status, decisionDate, version, updatedAt',
      memoryVersions: 'id, projectId, entityType, entityId, version, savedAt',
      memoryRelationships: 'id, projectId, sourceType, sourceId, targetType, targetId, createdAt',
      contextPackages: 'id, projectId, format, createdAt',
      characters: 'id, name, category, period, region, historicalConfidence',
      environments: 'id, name, period, cityOrRegion, confidenceLevel',
      scenes: 'id, title, sceneType, period, historicalStatus, updatedAt',
      templates: 'id, kind, category, name, period, *tags',
      assets: 'id, assetKind, category, title, period, updatedAt',
      settings: 'key',
    });

    // Schema v8 — Phase 10 AI Workflow Orchestration & External Tool Integration (65 tables, non-destructive)
    // Never stores plaintext API keys in IndexedDB; preserves all v1–v7 tables intact.
    this.version(8).stores({
      skills: 'id, name, categoryId, status, enabled, version, updatedAt, *tags',
      skillVersions: 'id, skillId, version, status, savedAt',
      skillCategories: 'id, name, isCustom, orderIndex',
      skillDependencies: 'id, skillId, dependsOnSkillId',
      skillTestRuns: 'id, skillId, skillVersion, createdAt',
      periods: 'id, name, orderIndex',
      cities: 'id, slug, name, period, confidenceLevel',
      historicalSources: 'id, title, period, category, sourceType, evidenceType, confidenceLevel, updatedAt',
      claims: 'id, sourceId, period, evidenceType, confidenceLevel',
      historicalPeriods: 'id, name, region, startDate, endDate, updatedAt',
      historicalEvents: 'id, title, periodId, locationId, dateText, confidenceLevel, updatedAt',
      historicalFigures: 'id, name, periodId, historicalRole, confidenceLevel, updatedAt',
      historicalClaims: 'id, category, verificationStatus, epistemicType, relatedPeriodId, relatedEventId, relatedFigureId, relatedLocationId, updatedAt',
      historicalLocations: 'id, historicalName, modernName, region, periodId, updatedAt',
      historicalRelationships: 'id, sourceType, sourceId, relationType, targetType, targetId, createdAt',
      islamicReferences: 'id, reportCategory, verificationStatus, surahName, hadithCollection, updatedAt',
      characterProfiles: 'id, name, historicalStatus, periodId, region, evidenceLevel, updatedAt',
      costumeProfiles: 'id, name, periodId, region, socialContext, evidenceLevel, updatedAt',
      architectureProfiles: 'id, name, buildingType, periodId, region, evidenceLevel, updatedAt',
      environmentProfiles: 'id, name, environmentKind, periodId, geography, evidenceLevel, updatedAt',
      visualStyles: 'id, name, isDefault, updatedAt',
      visualReferences: 'id, title, targetType, targetId, evidenceLevel, updatedAt',
      characterConsistencySheets: 'id, characterId, title, updatedAt',
      visualPromptTemplates: 'id, title, promptType, visualStyleId, evidenceLevel, updatedAt',
      productionProjects: 'id, title, category, status, historicalPeriod, updatedAt',
      scripts: 'id, projectId, title, updatedAt',
      productionScenes: 'id, projectId, sceneNumber, sceneCode, title, period, updatedAt',
      shots: 'id, projectId, sceneId, shotNumber, shotType, updatedAt',
      storyboardPanels: 'id, projectId, sceneId, shotId, panelOrder, updatedAt',
      dialogueTracks: 'id, projectId, sceneId, trackType, speaker, updatedAt',
      narrationTracks: 'id, projectId, sceneId, trackType, speaker, updatedAt',
      sceneContinuity: 'id, projectId, sceneId, status, updatedAt',
      productionExports: 'id, projectId, exportType, exportedAt',
      cameraPlans: 'id, projectId, sceneId, shotId, lensPresetId, cameraAngle, cameraMovement, updatedAt',
      lensPresets: 'id, name, focalLengthMm, isBuiltIn, updatedAt',
      lightingPlans: 'id, projectId, sceneId, shotId, lightingType, lookPresetId, updatedAt',
      cinematicLooks: 'id, name, isBuiltIn, updatedAt',
      audioPlans: 'id, projectId, sceneId, shotId, type, volumePriority, updatedAt',
      soundLibrary: 'id, name, category, updatedAt',
      voiceProfiles: 'id, projectId, voiceIdentity, language, updatedAt',
      musicDirections: 'id, projectId, sceneId, title, isArtisticInterpretation, updatedAt',
      audioMixPlans: 'id, projectId, sceneId, title, updatedAt',
      projectMemory: 'id, projectId, category, title, version, updatedAt, *tags',
      characterBibles: 'id, projectId, stableCharacterId, name, version, updatedAt',
      environmentBibles: 'id, projectId, stableEnvironmentId, location, historicalPeriod, version, updatedAt',
      continuityRules: 'id, projectId, level, scope, enabled, updatedAt',
      continuityWarnings: 'id, projectId, sceneId, status, fingerprint, detectedAt, updatedAt',
      productionDecisions: 'id, projectId, status, decisionDate, version, updatedAt',
      memoryVersions: 'id, projectId, entityType, entityId, version, savedAt',
      memoryRelationships: 'id, projectId, sourceType, sourceId, targetType, targetId, createdAt',
      contextPackages: 'id, projectId, format, createdAt',
      workflows: 'id, name, category, status, version, isBuiltIn, updatedAt, *tags',
      workflowVersions: 'id, workflowId, version, savedAt',
      workflowSteps: 'id, workflowId, stepKey, orderIndex, stepType, approvalGate',
      workflowRuns: 'id, workflowId, status, executionMode, providerId, startedAt, updatedAt',
      workflowStepResults: 'id, runId, workflowId, stepKey, status, startedAt',
      aiProviderConfigs: 'id, providerName, connectionStatus, enabled, updatedAt',
      integrationRegistry: 'id, name, category, connectionStatus, isBuiltIn, updatedAt',
      executionApprovals: 'id, runId, workflowId, stepKey, decision, decidedAt',
      characters: 'id, name, category, period, region, historicalConfidence',
      environments: 'id, name, period, cityOrRegion, confidenceLevel',
      scenes: 'id, title, sceneType, period, historicalStatus, updatedAt',
      templates: 'id, kind, category, name, period, *tags',
      assets: 'id, assetKind, category, title, period, updatedAt',
      settings: 'key',
    });
  }
}

export const db = new HiwsDatabase();

let initPromise: Promise<void> | null = null;

async function ensurePredefinedCategories(): Promise<void> {
  const existingKeys = new Set(await db.skillCategories.toCollection().primaryKeys());
  const missing = PREDEFINED_SKILL_CATEGORIES.filter((cat) => !existingKeys.has(cat.id));
  if (missing.length > 0) {
    await db.skillCategories.bulkPut(missing);
  }
}

/**
 * Ensures Phase 3 tables are backfilled cleanly if a user upgraded from v2 with existing data
 * before Phase 3 starter items were populated. Never overwrites existing records.
 */
async function ensurePhase3Defaults(): Promise<void> {
  const [hpCount, hlCount, hcCount, heCount, hfCount, irCount] = await Promise.all([
    db.historicalPeriods.count(),
    db.historicalLocations.count(),
    db.historicalClaims.count(),
    db.historicalEvents.count(),
    db.historicalFigures.count(),
    db.islamicReferences.count(),
  ]);

  if (hpCount === 0) {
    const oldPeriods = await db.periods.toArray();
    if (oldPeriods.length > 0) {
      await db.historicalPeriods.bulkPut(oldPeriods.map(mapPeriodToHistoricalPeriod));
    }
  }
  if (hlCount === 0) {
    const oldCities = await db.cities.toArray();
    if (oldCities.length > 0) {
      await db.historicalLocations.bulkPut(oldCities.map(mapCityToHistoricalLocation));
    }
  }
  if (hcCount === 0) {
    const oldClaims = await db.claims.toArray();
    if (oldClaims.length > 0) {
      await db.historicalClaims.bulkPut(oldClaims.map(mapLegacyClaimToHistoricalClaim));
    }
    await db.historicalClaims.bulkPut(SEED_HISTORICAL_CLAIMS);
  }
  if (heCount === 0) {
    await db.historicalEvents.bulkPut(SEED_HISTORICAL_EVENTS);
  }
  if (hfCount === 0) {
    await db.historicalFigures.bulkPut(SEED_HISTORICAL_FIGURES);
  }
  if (irCount === 0) {
    await db.islamicReferences.bulkPut(SEED_ISLAMIC_REFERENCES);
  }
}

/**
 * Ensures Phase 4 Visual Production Studio tables have honest defaults when upgrading
 * from schema v1/v2/v3. Never overwrites existing user-created records.
 */
async function ensurePhase4Defaults(): Promise<void> {
  const [styleCount, charCount, costCount, archCount, envCount, refCount, sheetCount, promptCount] = await Promise.all([
    db.visualStyles.count(),
    db.characterProfiles.count(),
    db.costumeProfiles.count(),
    db.architectureProfiles.count(),
    db.environmentProfiles.count(),
    db.visualReferences.count(),
    db.characterConsistencySheets.count(),
    db.visualPromptTemplates.count(),
  ]);

  if (styleCount === 0) {
    await db.visualStyles.bulkPut(SEED_VISUAL_STYLES);
  } else {
    const existingStyleKeys = new Set(await db.visualStyles.toCollection().primaryKeys());
    const missingStyles = SEED_VISUAL_STYLES.filter((s) => !existingStyleKeys.has(s.id));
    if (missingStyles.length > 0) {
      await db.visualStyles.bulkPut(missingStyles);
    }
  }
  if (costCount === 0) await db.costumeProfiles.bulkPut(SEED_VISUAL_COSTUMES);
  if (charCount === 0) await db.characterProfiles.bulkPut(SEED_VISUAL_CHARACTERS);
  if (sheetCount === 0) await db.characterConsistencySheets.bulkPut(SEED_CHARACTER_SHEETS);
  if (archCount === 0) await db.architectureProfiles.bulkPut(SEED_VISUAL_ARCHITECTURE);
  if (envCount === 0) await db.environmentProfiles.bulkPut(SEED_VISUAL_ENVIRONMENTS);
  if (refCount === 0) await db.visualReferences.bulkPut(SEED_VISUAL_REFERENCES);
  if (promptCount === 0) await db.visualPromptTemplates.bulkPut(SEED_VISUAL_PROMPTS);
}

/**
 * Ensures Phase 5 Scene Builder & Storyboard Engine has 1 starter project when upgrading
 * from schema v1–v4. Never overwrites existing user-created records.
 */
async function ensurePhase5Defaults(): Promise<void> {
  const projCount = await db.productionProjects.count();
  if (projCount === 0) {
    await db.productionProjects.bulkPut(SEED_PRODUCTION_PROJECTS);
    if ((await db.scripts.count()) === 0) await db.scripts.bulkPut(SEED_SCRIPTS);
    if ((await db.productionScenes.count()) === 0) await db.productionScenes.bulkPut(SEED_PRODUCTION_SCENES);
    if ((await db.shots.count()) === 0) await db.shots.bulkPut(SEED_SHOTS);
    if ((await db.storyboardPanels.count()) === 0) await db.storyboardPanels.bulkPut(SEED_STORYBOARD_PANELS);
    if ((await db.narrationTracks.count()) === 0) await db.narrationTracks.bulkPut(SEED_NARRATION_TRACKS);
    if ((await db.dialogueTracks.count()) === 0) await db.dialogueTracks.bulkPut(SEED_DIALOGUE_TRACKS);
    if ((await db.sceneContinuity.count()) === 0) await db.sceneContinuity.bulkPut(SEED_SCENE_CONTINUITY);
  }
}

/**
 * Ensures Phase 6 Cinematography & Audio Production Engine tables have honest
 * starter presets and project plans when upgrading from schema v1–v5.
 * Never overwrites existing user-created records.
 */
async function ensurePhase6Defaults(): Promise<void> {
  const [lensCount, lookCount, camCount, lightCount, sndCount, voiceCount, audioCount, musCount, mixCount] = await Promise.all([
    db.lensPresets.count(),
    db.cinematicLooks.count(),
    db.cameraPlans.count(),
    db.lightingPlans.count(),
    db.soundLibrary.count(),
    db.voiceProfiles.count(),
    db.audioPlans.count(),
    db.musicDirections.count(),
    db.audioMixPlans.count(),
  ]);

  if (lensCount === 0) await db.lensPresets.bulkPut(SEED_LENS_PRESETS);
  if (lookCount === 0) await db.cinematicLooks.bulkPut(SEED_CINEMATIC_LOOKS);
  if (sndCount === 0) await db.soundLibrary.bulkPut(SEED_SOUND_LIBRARY);
  if (camCount === 0 && (await db.productionProjects.get('proj-karkh-paper-story'))) {
    await db.cameraPlans.bulkPut(SEED_CAMERA_PLANS);
  }
  if (lightCount === 0 && (await db.productionProjects.get('proj-karkh-paper-story'))) {
    await db.lightingPlans.bulkPut(SEED_LIGHTING_PLANS);
  }
  if (voiceCount === 0 && (await db.productionProjects.get('proj-karkh-paper-story'))) {
    await db.voiceProfiles.bulkPut(SEED_VOICE_PROFILES);
  }
  if (audioCount === 0 && (await db.productionProjects.get('proj-karkh-paper-story'))) {
    await db.audioPlans.bulkPut(SEED_AUDIO_PLANS);
  }
  if (musCount === 0 && (await db.productionProjects.get('proj-karkh-paper-story'))) {
    await db.musicDirections.bulkPut(SEED_MUSIC_DIRECTIONS);
  }
  if (mixCount === 0 && (await db.productionProjects.get('proj-karkh-paper-story'))) {
    await db.audioMixPlans.bulkPut(SEED_AUDIO_MIX_PLANS);
  }
}

/**
 * Ensures Phase 7 Project Memory & Continuity System tables have starter records
 * linked to `proj-karkh-paper-story` when upgrading from schema v1–v6.
 * Never overwrites existing user-created records.
 */
async function ensurePhase7Defaults(): Promise<void> {
  const starterProject = await db.productionProjects.get('proj-karkh-paper-story');
  if (!starterProject) return;

  const [memCount, cbCount, ebCount, ruleCount, decCount, verCount, relCount] = await Promise.all([
    db.projectMemory.count(),
    db.characterBibles.count(),
    db.environmentBibles.count(),
    db.continuityRules.count(),
    db.productionDecisions.count(),
    db.memoryVersions.count(),
    db.memoryRelationships.count(),
  ]);

  if (memCount === 0) await db.projectMemory.bulkPut(SEED_PROJECT_MEMORY);
  if (cbCount === 0) await db.characterBibles.bulkPut(SEED_CHARACTER_BIBLES);
  if (ebCount === 0) await db.environmentBibles.bulkPut(SEED_ENVIRONMENT_BIBLES);
  if (ruleCount === 0) await db.continuityRules.bulkPut(SEED_CONTINUITY_RULES);
  if (decCount === 0) await db.productionDecisions.bulkPut(SEED_PRODUCTION_DECISIONS);
  if (verCount === 0) await db.memoryVersions.bulkPut(SEED_MEMORY_VERSIONS);
  if (relCount === 0) await db.memoryRelationships.bulkPut(SEED_MEMORY_RELATIONSHIPS);
}

/**
 * Idempotently adds newly introduced built-in skills, baseline versions,
 * and dependencies to existing workspaces without overwriting user edits.
 */
async function ensureBuiltInSkillsDefaults(): Promise<void> {
  const [existingSkills, existingVersions, existingDeps] = await Promise.all([
    db.skills.toCollection().primaryKeys(),
    db.skillVersions.toCollection().primaryKeys(),
    db.skillDependencies.toCollection().primaryKeys(),
  ]);

  const skillKeySet = new Set(existingSkills);
  const versionKeySet = new Set(existingVersions);
  const depKeySet = new Set(existingDeps);

  const missingSkills = SEED_SKILLS.filter((s) => !skillKeySet.has(s.id));
  const missingVersions = SEED_SKILL_VERSIONS.filter((v) => !versionKeySet.has(v.id));
  const missingDeps = SEED_SKILL_DEPENDENCIES.filter((d) => !depKeySet.has(d.id));

  if (missingSkills.length > 0) await db.skills.bulkPut(missingSkills);
  if (missingVersions.length > 0) await db.skillVersions.bulkPut(missingVersions);
  if (missingDeps.length > 0) await db.skillDependencies.bulkPut(missingDeps);
}

/**
 * Ensures Phase 10 AI Workflow Orchestration tables have the predefined
 * workflows, 4 honest provider metadata records, and 7 planned integrations
 * when upgrading from schema v1–v7. Never overwrites existing user records.
 */
async function ensurePhase10Defaults(): Promise<void> {
  const [wfCount, stepCount, provCount, intCount] = await Promise.all([
    db.workflows.count(),
    db.workflowSteps.count(),
    db.aiProviderConfigs.count(),
    db.integrationRegistry.count(),
  ]);

  if (wfCount === 0) {
    await db.workflows.bulkPut(SEED_WORKFLOWS);
  } else {
    const existingWf = new Set(await db.workflows.toCollection().primaryKeys());
    const missingWf = SEED_WORKFLOWS.filter((wf) => !existingWf.has(wf.id));
    if (missingWf.length > 0) await db.workflows.bulkPut(missingWf);
  }
  if (stepCount === 0) {
    await db.workflowSteps.bulkPut(SEED_WORKFLOW_STEPS);
  } else {
    const existingSteps = new Set(await db.workflowSteps.toCollection().primaryKeys());
    const missingSteps = SEED_WORKFLOW_STEPS.filter((st) => !existingSteps.has(st.id));
    if (missingSteps.length > 0) await db.workflowSteps.bulkPut(missingSteps);
  }
  if (provCount === 0) {
    await db.aiProviderConfigs.bulkPut(SEED_AI_PROVIDERS);
  } else {
    const existing = new Set(await db.aiProviderConfigs.toCollection().primaryKeys());
    const missing = SEED_AI_PROVIDERS.filter((p) => !existing.has(p.id));
    if (missing.length > 0) await db.aiProviderConfigs.bulkPut(missing);
  }
  if (intCount === 0) {
    await db.integrationRegistry.bulkPut(SEED_INTEGRATIONS);
  }
}

/**
 * Ensures the database is opened, migrated, and seeded once if completely empty.
 * Never overwrites existing user-created data on subsequent visits.
 */
export async function ensureDatabaseReady(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      await db.open();
      await ensurePredefinedCategories();

      const [skillCount, periodCount, settingsCount] = await Promise.all([
        db.skills.count(),
        db.periods.count(),
        db.settings.count(),
      ]);

      // Only seed when the database has never been initialized
      if (skillCount === 0 && periodCount === 0 && settingsCount === 0) {
        await seedDatabaseInternal();
      } else {
        await ensurePhase3Defaults();
        await ensurePhase4Defaults();
        await ensurePhase5Defaults();
        await ensurePhase6Defaults();
        await ensurePhase7Defaults();
        await ensurePhase10Defaults();
        await ensureBuiltInSkillsDefaults();
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

async function seedDatabaseInternal(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.skills,
      db.skillVersions,
      db.skillCategories,
      db.skillDependencies,
      db.skillTestRuns,
      db.periods,
      db.cities,
      db.historicalSources,
      db.claims,
      db.historicalPeriods,
      db.historicalEvents,
      db.historicalFigures,
      db.historicalClaims,
      db.historicalLocations,
      db.historicalRelationships,
      db.islamicReferences,
      db.characterProfiles,
      db.costumeProfiles,
      db.architectureProfiles,
      db.environmentProfiles,
      db.visualStyles,
      db.visualReferences,
      db.characterConsistencySheets,
      db.visualPromptTemplates,
      db.productionProjects,
      db.scripts,
      db.productionScenes,
      db.shots,
      db.storyboardPanels,
      db.dialogueTracks,
      db.narrationTracks,
      db.sceneContinuity,
      db.productionExports,
      db.cameraPlans,
      db.lensPresets,
      db.lightingPlans,
      db.cinematicLooks,
      db.audioPlans,
      db.soundLibrary,
      db.voiceProfiles,
      db.musicDirections,
      db.audioMixPlans,
      db.projectMemory,
      db.characterBibles,
      db.environmentBibles,
      db.continuityRules,
      db.continuityWarnings,
      db.productionDecisions,
      db.memoryVersions,
      db.memoryRelationships,
      db.contextPackages,
      db.workflows,
      db.workflowVersions,
      db.workflowSteps,
      db.workflowRuns,
      db.workflowStepResults,
      db.aiProviderConfigs,
      db.integrationRegistry,
      db.executionApprovals,
      db.characters,
      db.environments,
      db.scenes,
      db.templates,
      db.assets,
      db.settings,
    ],
    async () => {
      await db.skillCategories.bulkPut(PREDEFINED_SKILL_CATEGORIES);
      await db.skills.bulkPut(SEED_SKILLS);
      await db.skillVersions.bulkPut(SEED_SKILL_VERSIONS);
      await db.skillDependencies.bulkPut(SEED_SKILL_DEPENDENCIES);
      await db.periods.bulkPut(SEED_PERIODS);
      await db.cities.bulkPut(SEED_CITIES);
      await db.historicalSources.bulkPut(SEED_HISTORICAL_SOURCES);
      await db.claims.bulkPut(SEED_CLAIMS);
      await db.historicalPeriods.bulkPut(SEED_PERIODS.map(mapPeriodToHistoricalPeriod));
      await db.historicalLocations.bulkPut(SEED_CITIES.map(mapCityToHistoricalLocation));
      await db.historicalEvents.bulkPut(SEED_HISTORICAL_EVENTS);
      await db.historicalFigures.bulkPut(SEED_HISTORICAL_FIGURES);
      await db.historicalClaims.bulkPut([
        ...SEED_CLAIMS.map(mapLegacyClaimToHistoricalClaim),
        ...SEED_HISTORICAL_CLAIMS,
      ]);
      await db.historicalRelationships.bulkPut(SEED_HISTORICAL_RELATIONSHIPS);
      await db.islamicReferences.bulkPut(SEED_ISLAMIC_REFERENCES);
      await db.visualStyles.bulkPut(SEED_VISUAL_STYLES);
      await db.costumeProfiles.bulkPut(SEED_VISUAL_COSTUMES);
      await db.characterProfiles.bulkPut(SEED_VISUAL_CHARACTERS);
      await db.characterConsistencySheets.bulkPut(SEED_CHARACTER_SHEETS);
      await db.architectureProfiles.bulkPut(SEED_VISUAL_ARCHITECTURE);
      await db.environmentProfiles.bulkPut(SEED_VISUAL_ENVIRONMENTS);
      await db.visualReferences.bulkPut(SEED_VISUAL_REFERENCES);
      await db.visualPromptTemplates.bulkPut(SEED_VISUAL_PROMPTS);
      await db.productionProjects.bulkPut(SEED_PRODUCTION_PROJECTS);
      await db.scripts.bulkPut(SEED_SCRIPTS);
      await db.productionScenes.bulkPut(SEED_PRODUCTION_SCENES);
      await db.shots.bulkPut(SEED_SHOTS);
      await db.storyboardPanels.bulkPut(SEED_STORYBOARD_PANELS);
      await db.narrationTracks.bulkPut(SEED_NARRATION_TRACKS);
      await db.dialogueTracks.bulkPut(SEED_DIALOGUE_TRACKS);
      await db.sceneContinuity.bulkPut(SEED_SCENE_CONTINUITY);
      await db.lensPresets.bulkPut(SEED_LENS_PRESETS);
      await db.cinematicLooks.bulkPut(SEED_CINEMATIC_LOOKS);
      await db.soundLibrary.bulkPut(SEED_SOUND_LIBRARY);
      await db.cameraPlans.bulkPut(SEED_CAMERA_PLANS);
      await db.lightingPlans.bulkPut(SEED_LIGHTING_PLANS);
      await db.voiceProfiles.bulkPut(SEED_VOICE_PROFILES);
      await db.audioPlans.bulkPut(SEED_AUDIO_PLANS);
      await db.musicDirections.bulkPut(SEED_MUSIC_DIRECTIONS);
      await db.audioMixPlans.bulkPut(SEED_AUDIO_MIX_PLANS);
      await db.projectMemory.bulkPut(SEED_PROJECT_MEMORY);
      await db.characterBibles.bulkPut(SEED_CHARACTER_BIBLES);
      await db.environmentBibles.bulkPut(SEED_ENVIRONMENT_BIBLES);
      await db.continuityRules.bulkPut(SEED_CONTINUITY_RULES);
      await db.productionDecisions.bulkPut(SEED_PRODUCTION_DECISIONS);
      await db.memoryVersions.bulkPut(SEED_MEMORY_VERSIONS);
      await db.memoryRelationships.bulkPut(SEED_MEMORY_RELATIONSHIPS);
      await db.workflows.bulkPut(SEED_WORKFLOWS);
      await db.workflowSteps.bulkPut(SEED_WORKFLOW_STEPS);
      await db.aiProviderConfigs.bulkPut(SEED_AI_PROVIDERS);
      await db.integrationRegistry.bulkPut(SEED_INTEGRATIONS);
      await db.characters.bulkPut(SEED_CHARACTERS);
      await db.environments.bulkPut(SEED_ENVIRONMENTS);
      await db.scenes.bulkPut(SEED_SCENES);
      await db.templates.bulkPut(SEED_TEMPLATES);
      await db.assets.bulkPut(SEED_MEMORY_ASSETS);
      await db.settings.bulkPut(SEED_SETTINGS);
    }
  );
}

/**
 * Explicit destructive reset back to starter baseline (must be confirmed by user in UI).
 */
export async function resetDatabaseToSeed(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.skills,
      db.skillVersions,
      db.skillCategories,
      db.skillDependencies,
      db.skillTestRuns,
      db.periods,
      db.cities,
      db.historicalSources,
      db.claims,
      db.historicalPeriods,
      db.historicalEvents,
      db.historicalFigures,
      db.historicalClaims,
      db.historicalLocations,
      db.historicalRelationships,
      db.islamicReferences,
      db.characterProfiles,
      db.costumeProfiles,
      db.architectureProfiles,
      db.environmentProfiles,
      db.visualStyles,
      db.visualReferences,
      db.characterConsistencySheets,
      db.visualPromptTemplates,
      db.productionProjects,
      db.scripts,
      db.productionScenes,
      db.shots,
      db.storyboardPanels,
      db.dialogueTracks,
      db.narrationTracks,
      db.sceneContinuity,
      db.productionExports,
      db.cameraPlans,
      db.lensPresets,
      db.lightingPlans,
      db.cinematicLooks,
      db.audioPlans,
      db.soundLibrary,
      db.voiceProfiles,
      db.musicDirections,
      db.audioMixPlans,
      db.projectMemory,
      db.characterBibles,
      db.environmentBibles,
      db.continuityRules,
      db.continuityWarnings,
      db.productionDecisions,
      db.memoryVersions,
      db.memoryRelationships,
      db.contextPackages,
      db.workflows,
      db.workflowVersions,
      db.workflowSteps,
      db.workflowRuns,
      db.workflowStepResults,
      db.aiProviderConfigs,
      db.integrationRegistry,
      db.executionApprovals,
      db.characters,
      db.environments,
      db.scenes,
      db.templates,
      db.assets,
      db.settings,
    ],
    async () => {
      await Promise.all([
        db.skills.clear(),
        db.skillVersions.clear(),
        db.skillCategories.clear(),
        db.skillDependencies.clear(),
        db.skillTestRuns.clear(),
        db.periods.clear(),
        db.cities.clear(),
        db.historicalSources.clear(),
        db.claims.clear(),
        db.historicalPeriods.clear(),
        db.historicalEvents.clear(),
        db.historicalFigures.clear(),
        db.historicalClaims.clear(),
        db.historicalLocations.clear(),
        db.historicalRelationships.clear(),
        db.islamicReferences.clear(),
        db.characterProfiles.clear(),
        db.costumeProfiles.clear(),
        db.architectureProfiles.clear(),
        db.environmentProfiles.clear(),
        db.visualStyles.clear(),
        db.visualReferences.clear(),
        db.characterConsistencySheets.clear(),
        db.visualPromptTemplates.clear(),
        db.productionProjects.clear(),
        db.scripts.clear(),
        db.productionScenes.clear(),
        db.shots.clear(),
        db.storyboardPanels.clear(),
        db.dialogueTracks.clear(),
        db.narrationTracks.clear(),
        db.sceneContinuity.clear(),
        db.productionExports.clear(),
        db.cameraPlans.clear(),
        db.lensPresets.clear(),
        db.lightingPlans.clear(),
        db.cinematicLooks.clear(),
        db.audioPlans.clear(),
        db.soundLibrary.clear(),
        db.voiceProfiles.clear(),
        db.musicDirections.clear(),
        db.audioMixPlans.clear(),
        db.projectMemory.clear(),
        db.characterBibles.clear(),
        db.environmentBibles.clear(),
        db.continuityRules.clear(),
        db.continuityWarnings.clear(),
        db.productionDecisions.clear(),
        db.memoryVersions.clear(),
        db.memoryRelationships.clear(),
        db.contextPackages.clear(),
        db.workflows.clear(),
        db.workflowVersions.clear(),
        db.workflowSteps.clear(),
        db.workflowRuns.clear(),
        db.workflowStepResults.clear(),
        db.aiProviderConfigs.clear(),
        db.integrationRegistry.clear(),
        db.executionApprovals.clear(),
        db.characters.clear(),
        db.environments.clear(),
        db.scenes.clear(),
        db.templates.clear(),
        db.assets.clear(),
        db.settings.clear(),
      ]);
      await seedDatabaseInternal();
    }
  );
}

export async function getDashboardCounts(): Promise<DashboardCounts> {
  const [
    totalSkills,
    allSkills,
    historicalReferences,
    sceneTemplates,
    characterProfiles,
    environmentProfiles,
    cityProfiles,
    memoryRecords,
  ] = await Promise.all([
    db.skills.count(),
    db.skills.toArray(),
    db.historicalSources.count(),
    db.scenes.count(),
    db.characters.count(),
    db.environments.count(),
    db.cities.count(),
    db.assets.count(),
  ]);

  return {
    totalSkills,
    enabledSkills: allSkills.filter((s) => getEffectiveSkillStatus(s) === 'active').length,
    historicalReferences,
    sceneTemplates,
    characterProfiles,
    environmentProfiles,
    cityProfiles,
    memoryRecords,
  };
}

export interface RecentChangeItem {
  id: string;
  title: string;
  type: 'Skill' | 'Reference' | 'Scene' | 'City' | 'Character' | 'Memory';
  updatedAt: string;
  meta: string;
}

export async function getRecentChanges(limit = 8): Promise<RecentChangeItem[]> {
  const [skills, sources, scenes, cities, characters, assets] = await Promise.all([
    db.skills.toArray(),
    db.historicalSources.toArray(),
    db.scenes.toArray(),
    db.cities.toArray(),
    db.characters.toArray(),
    db.assets.toArray(),
  ]);

  const items: RecentChangeItem[] = [
    ...skills.map((s) => ({
      id: `skill-${s.id}`,
      title: s.name,
      type: 'Skill' as const,
      updatedAt: s.updatedAt,
      meta: `v${s.version} · ${s.enabled ? 'Enabled' : 'Disabled'}`,
    })),
    ...sources.map((r) => ({
      id: `src-${r.id}`,
      title: r.title,
      type: 'Reference' as const,
      updatedAt: r.updatedAt,
      meta: `${r.period} · ${r.evidenceType}`,
    })),
    ...scenes.map((sc) => ({
      id: `scene-${sc.id}`,
      title: sc.title,
      type: 'Scene' as const,
      updatedAt: sc.updatedAt,
      meta: `${sc.sceneType} · ${sc.period}`,
    })),
    ...cities.map((c) => ({
      id: `city-${c.id}`,
      title: c.name,
      type: 'City' as const,
      updatedAt: c.updatedAt,
      meta: c.period,
    })),
    ...characters.map((ch) => ({
      id: `char-${ch.id}`,
      title: ch.name,
      type: 'Character' as const,
      updatedAt: ch.updatedAt,
      meta: `${ch.category} · ${ch.period}`,
    })),
    ...assets.map((a) => ({
      id: `mem-${a.id}`,
      title: a.title,
      type: 'Memory' as const,
      updatedAt: a.updatedAt,
      meta: `${a.category} · v${a.version}`,
    })),
  ];

  return items
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, limit);
}
