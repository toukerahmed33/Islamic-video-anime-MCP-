import { db, HIWS_SCHEMA_VERSION } from '../db/database';
import { PREDEFINED_SKILL_CATEGORIES } from '../db/skillCategories';
import { inferCategoryFromTags, parseSectionsFromMarkdown } from './skillsEngine';
import type { BackupBundle, ProjectMemoryAssetRecord, SceneTemplateRecord } from '../types/models';
import { backupBundleSchema, memoryExportSchema, phase7MemoryExportSchema } from '../validators/schemas';

export async function createFullBackupBundle(): Promise<BackupBundle> {
  const [
    skills,
    skillVersions,
    skillCategories,
    skillDependencies,
    skillTestRuns,
    periods,
    cities,
    historicalSources,
    claims,
    historicalPeriods,
    historicalEvents,
    historicalFigures,
    historicalClaims,
    historicalLocations,
    historicalRelationships,
    islamicReferences,
    characterProfiles,
    costumeProfiles,
    architectureProfiles,
    environmentProfiles,
    visualStyles,
    visualReferences,
    characterConsistencySheets,
    visualPromptTemplates,
    productionProjects,
    scripts,
    productionScenes,
    shots,
    storyboardPanels,
    dialogueTracks,
    narrationTracks,
    sceneContinuity,
    productionExports,
    cameraPlans,
    lensPresets,
    lightingPlans,
    cinematicLooks,
    audioPlans,
    soundLibrary,
    voiceProfiles,
    musicDirections,
    audioMixPlans,
    projectMemory,
    characterBibles,
    environmentBibles,
    continuityRules,
    continuityWarnings,
    productionDecisions,
    memoryVersions,
    memoryRelationships,
    contextPackages,
    workflows,
    workflowVersions,
    workflowSteps,
    workflowRuns,
    workflowStepResults,
    aiProviderConfigs,
    integrationRegistry,
    executionApprovals,
    characters,
    environments,
    scenes,
    templates,
    assets,
    settings,
  ] = await Promise.all([
    db.skills.toArray(),
    db.skillVersions.toArray(),
    db.skillCategories.toArray(),
    db.skillDependencies.toArray(),
    db.skillTestRuns.toArray(),
    db.periods.toArray(),
    db.cities.toArray(),
    db.historicalSources.toArray(),
    db.claims.toArray(),
    db.historicalPeriods.toArray(),
    db.historicalEvents.toArray(),
    db.historicalFigures.toArray(),
    db.historicalClaims.toArray(),
    db.historicalLocations.toArray(),
    db.historicalRelationships.toArray(),
    db.islamicReferences.toArray(),
    db.characterProfiles.toArray(),
    db.costumeProfiles.toArray(),
    db.architectureProfiles.toArray(),
    db.environmentProfiles.toArray(),
    db.visualStyles.toArray(),
    db.visualReferences.toArray(),
    db.characterConsistencySheets.toArray(),
    db.visualPromptTemplates.toArray(),
    db.productionProjects.toArray(),
    db.scripts.toArray(),
    db.productionScenes.toArray(),
    db.shots.toArray(),
    db.storyboardPanels.toArray(),
    db.dialogueTracks.toArray(),
    db.narrationTracks.toArray(),
    db.sceneContinuity.toArray(),
    db.productionExports.toArray(),
    db.cameraPlans.toArray(),
    db.lensPresets.toArray(),
    db.lightingPlans.toArray(),
    db.cinematicLooks.toArray(),
    db.audioPlans.toArray(),
    db.soundLibrary.toArray(),
    db.voiceProfiles.toArray(),
    db.musicDirections.toArray(),
    db.audioMixPlans.toArray(),
    db.projectMemory.toArray(),
    db.characterBibles.toArray(),
    db.environmentBibles.toArray(),
    db.continuityRules.toArray(),
    db.continuityWarnings.toArray(),
    db.productionDecisions.toArray(),
    db.memoryVersions.toArray(),
    db.memoryRelationships.toArray(),
    db.contextPackages.toArray(),
    db.workflows.toArray(),
    db.workflowVersions.toArray(),
    db.workflowSteps.toArray(),
    db.workflowRuns.toArray(),
    db.workflowStepResults.toArray(),
    db.aiProviderConfigs.toArray(),
    db.integrationRegistry.toArray(),
    db.executionApprovals.toArray(),
    db.characters.toArray(),
    db.environments.toArray(),
    db.scenes.toArray(),
    db.templates.toArray(),
    db.assets.toArray(),
    db.settings.toArray(),
  ]);

  return {
    format: 'hiws-backup',
    schemaVersion: HIWS_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      skills,
      skillVersions,
      skillCategories,
      skillDependencies,
      skillTestRuns,
      periods,
      cities,
      historicalSources,
      claims,
      historicalPeriods,
      historicalEvents,
      historicalFigures,
      historicalClaims,
      historicalLocations,
      historicalRelationships,
      islamicReferences,
      characterProfiles,
      costumeProfiles,
      architectureProfiles,
      environmentProfiles,
      visualStyles,
      visualReferences,
      characterConsistencySheets,
      visualPromptTemplates,
      productionProjects,
      scripts,
      productionScenes,
      shots,
      storyboardPanels,
      dialogueTracks,
      narrationTracks,
      sceneContinuity,
      productionExports,
      cameraPlans,
      lensPresets,
      lightingPlans,
      cinematicLooks,
      audioPlans,
      soundLibrary,
      voiceProfiles,
      musicDirections,
      audioMixPlans,
      projectMemory,
      characterBibles,
      environmentBibles,
      continuityRules,
      continuityWarnings,
      productionDecisions,
      memoryVersions,
      memoryRelationships,
      contextPackages,
      workflows,
      workflowVersions,
      workflowSteps,
      workflowRuns,
      workflowStepResults,
      aiProviderConfigs,
      integrationRegistry,
      executionApprovals,
      characters,
      environments,
      scenes,
      templates,
      assets,
      settings,
    },
  };
}

export interface BackupValidationResult {
  valid: boolean;
  bundle?: BackupBundle;
  errors: string[];
  summary?: Record<string, number>;
}

export function validateBackupJson(rawText: string): BackupValidationResult {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch (err) {
    return {
      valid: false,
      errors: [`Invalid JSON file: ${err instanceof Error ? err.message : 'parse error'}`],
    };
  }

  const parsed = backupBundleSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return {
      valid: false,
      errors: parsed.error.issues.slice(0, 8).map((i) => `${i.path.join('.') || 'root'}: ${i.message}`),
    };
  }

  const d = parsed.data.data;
  return {
    valid: true,
    bundle: parsed.data,
    errors: [],
    summary: {
      skills: d.skills.length,
      skillVersions: d.skillVersions.length,
      skillCategories: d.skillCategories?.length ?? 0,
      skillDependencies: d.skillDependencies?.length ?? 0,
      skillTestRuns: d.skillTestRuns?.length ?? 0,
      periods: d.periods.length,
      cities: d.cities.length,
      historicalSources: d.historicalSources.length,
      claims: d.claims.length,
      historicalPeriods: d.historicalPeriods?.length ?? 0,
      historicalEvents: d.historicalEvents?.length ?? 0,
      historicalFigures: d.historicalFigures?.length ?? 0,
      historicalClaims: d.historicalClaims?.length ?? 0,
      historicalLocations: d.historicalLocations?.length ?? 0,
      historicalRelationships: d.historicalRelationships?.length ?? 0,
      islamicReferences: d.islamicReferences?.length ?? 0,
      characterProfiles: d.characterProfiles?.length ?? 0,
      costumeProfiles: d.costumeProfiles?.length ?? 0,
      architectureProfiles: d.architectureProfiles?.length ?? 0,
      environmentProfiles: d.environmentProfiles?.length ?? 0,
      visualStyles: d.visualStyles?.length ?? 0,
      visualReferences: d.visualReferences?.length ?? 0,
      characterConsistencySheets: d.characterConsistencySheets?.length ?? 0,
      visualPromptTemplates: d.visualPromptTemplates?.length ?? 0,
      productionProjects: d.productionProjects?.length ?? 0,
      scripts: d.scripts?.length ?? 0,
      productionScenes: d.productionScenes?.length ?? 0,
      shots: d.shots?.length ?? 0,
      storyboardPanels: d.storyboardPanels?.length ?? 0,
      dialogueTracks: d.dialogueTracks?.length ?? 0,
      narrationTracks: d.narrationTracks?.length ?? 0,
      sceneContinuity: d.sceneContinuity?.length ?? 0,
      productionExports: d.productionExports?.length ?? 0,
      cameraPlans: d.cameraPlans?.length ?? 0,
      lensPresets: d.lensPresets?.length ?? 0,
      lightingPlans: d.lightingPlans?.length ?? 0,
      cinematicLooks: d.cinematicLooks?.length ?? 0,
      audioPlans: d.audioPlans?.length ?? 0,
      soundLibrary: d.soundLibrary?.length ?? 0,
      voiceProfiles: d.voiceProfiles?.length ?? 0,
      musicDirections: d.musicDirections?.length ?? 0,
      audioMixPlans: d.audioMixPlans?.length ?? 0,
      projectMemory: d.projectMemory?.length ?? 0,
      characterBibles: d.characterBibles?.length ?? 0,
      environmentBibles: d.environmentBibles?.length ?? 0,
      continuityRules: d.continuityRules?.length ?? 0,
      continuityWarnings: d.continuityWarnings?.length ?? 0,
      productionDecisions: d.productionDecisions?.length ?? 0,
      memoryVersions: d.memoryVersions?.length ?? 0,
      memoryRelationships: d.memoryRelationships?.length ?? 0,
      contextPackages: d.contextPackages?.length ?? 0,
      workflows: d.workflows?.length ?? 0,
      workflowSteps: d.workflowSteps?.length ?? 0,
      workflowRuns: d.workflowRuns?.length ?? 0,
      integrationRegistry: d.integrationRegistry?.length ?? 0,
      characters: d.characters.length,
      environments: d.environments.length,
      scenes: d.scenes.length,
      templates: d.templates.length,
      memory: d.assets.length,
      settings: d.settings.length,
    },
  };
}

export async function restoreBackupBundle(
  bundle: BackupBundle,
  mode: 'merge' | 'replace'
): Promise<void> {
  const d = bundle.data;
  // Normalize Phase 1 skill records cleanly during restore
  const normalizedSkills = d.skills.map((s) => {
    const status = s.status ?? (s.enabled ? 'active' : 'disabled');
    const body = s.markdownContent.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
    return {
      ...s,
      status,
      enabled: status === 'active',
      categoryId: s.categoryId ?? inferCategoryFromTags(s.tags),
      sections: s.sections ?? parseSectionsFromMarkdown(body),
    };
  });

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
      if (mode === 'replace') {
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
        await db.skillCategories.bulkPut(PREDEFINED_SKILL_CATEGORIES);
      }

      await Promise.all([
        db.skills.bulkPut(normalizedSkills),
        db.skillVersions.bulkPut(d.skillVersions),
        d.skillCategories && d.skillCategories.length > 0 ? db.skillCategories.bulkPut(d.skillCategories) : Promise.resolve(),
        d.skillDependencies && d.skillDependencies.length > 0 ? db.skillDependencies.bulkPut(d.skillDependencies) : Promise.resolve(),
        d.skillTestRuns && d.skillTestRuns.length > 0 ? db.skillTestRuns.bulkPut(d.skillTestRuns) : Promise.resolve(),
        db.periods.bulkPut(d.periods),
        db.cities.bulkPut(d.cities),
        db.historicalSources.bulkPut(d.historicalSources),
        db.claims.bulkPut(d.claims),
        d.historicalPeriods && d.historicalPeriods.length > 0 ? db.historicalPeriods.bulkPut(d.historicalPeriods) : Promise.resolve(),
        d.historicalEvents && d.historicalEvents.length > 0 ? db.historicalEvents.bulkPut(d.historicalEvents) : Promise.resolve(),
        d.historicalFigures && d.historicalFigures.length > 0 ? db.historicalFigures.bulkPut(d.historicalFigures) : Promise.resolve(),
        d.historicalClaims && d.historicalClaims.length > 0 ? db.historicalClaims.bulkPut(d.historicalClaims) : Promise.resolve(),
        d.historicalLocations && d.historicalLocations.length > 0 ? db.historicalLocations.bulkPut(d.historicalLocations) : Promise.resolve(),
        d.historicalRelationships && d.historicalRelationships.length > 0 ? db.historicalRelationships.bulkPut(d.historicalRelationships) : Promise.resolve(),
        d.islamicReferences && d.islamicReferences.length > 0 ? db.islamicReferences.bulkPut(d.islamicReferences) : Promise.resolve(),
        d.characterProfiles && d.characterProfiles.length > 0 ? db.characterProfiles.bulkPut(d.characterProfiles) : Promise.resolve(),
        d.costumeProfiles && d.costumeProfiles.length > 0 ? db.costumeProfiles.bulkPut(d.costumeProfiles) : Promise.resolve(),
        d.architectureProfiles && d.architectureProfiles.length > 0 ? db.architectureProfiles.bulkPut(d.architectureProfiles) : Promise.resolve(),
        d.environmentProfiles && d.environmentProfiles.length > 0 ? db.environmentProfiles.bulkPut(d.environmentProfiles) : Promise.resolve(),
        d.visualStyles && d.visualStyles.length > 0 ? db.visualStyles.bulkPut(d.visualStyles) : Promise.resolve(),
        d.visualReferences && d.visualReferences.length > 0 ? db.visualReferences.bulkPut(d.visualReferences) : Promise.resolve(),
        d.characterConsistencySheets && d.characterConsistencySheets.length > 0 ? db.characterConsistencySheets.bulkPut(d.characterConsistencySheets) : Promise.resolve(),
        d.visualPromptTemplates && d.visualPromptTemplates.length > 0 ? db.visualPromptTemplates.bulkPut(d.visualPromptTemplates) : Promise.resolve(),
        d.productionProjects && d.productionProjects.length > 0 ? db.productionProjects.bulkPut(d.productionProjects) : Promise.resolve(),
        d.scripts && d.scripts.length > 0 ? db.scripts.bulkPut(d.scripts) : Promise.resolve(),
        d.productionScenes && d.productionScenes.length > 0 ? db.productionScenes.bulkPut(d.productionScenes) : Promise.resolve(),
        d.shots && d.shots.length > 0 ? db.shots.bulkPut(d.shots) : Promise.resolve(),
        d.storyboardPanels && d.storyboardPanels.length > 0 ? db.storyboardPanels.bulkPut(d.storyboardPanels) : Promise.resolve(),
        d.dialogueTracks && d.dialogueTracks.length > 0 ? db.dialogueTracks.bulkPut(d.dialogueTracks) : Promise.resolve(),
        d.narrationTracks && d.narrationTracks.length > 0 ? db.narrationTracks.bulkPut(d.narrationTracks) : Promise.resolve(),
        d.sceneContinuity && d.sceneContinuity.length > 0 ? db.sceneContinuity.bulkPut(d.sceneContinuity) : Promise.resolve(),
        d.productionExports && d.productionExports.length > 0 ? db.productionExports.bulkPut(d.productionExports) : Promise.resolve(),
        d.cameraPlans && d.cameraPlans.length > 0 ? db.cameraPlans.bulkPut(d.cameraPlans) : Promise.resolve(),
        d.lensPresets && d.lensPresets.length > 0 ? db.lensPresets.bulkPut(d.lensPresets) : Promise.resolve(),
        d.lightingPlans && d.lightingPlans.length > 0 ? db.lightingPlans.bulkPut(d.lightingPlans) : Promise.resolve(),
        d.cinematicLooks && d.cinematicLooks.length > 0 ? db.cinematicLooks.bulkPut(d.cinematicLooks) : Promise.resolve(),
        d.audioPlans && d.audioPlans.length > 0 ? db.audioPlans.bulkPut(d.audioPlans) : Promise.resolve(),
        d.soundLibrary && d.soundLibrary.length > 0 ? db.soundLibrary.bulkPut(d.soundLibrary) : Promise.resolve(),
        d.voiceProfiles && d.voiceProfiles.length > 0 ? db.voiceProfiles.bulkPut(d.voiceProfiles) : Promise.resolve(),
        d.musicDirections && d.musicDirections.length > 0 ? db.musicDirections.bulkPut(d.musicDirections) : Promise.resolve(),
        d.audioMixPlans && d.audioMixPlans.length > 0 ? db.audioMixPlans.bulkPut(d.audioMixPlans) : Promise.resolve(),
        d.projectMemory && d.projectMemory.length > 0 ? db.projectMemory.bulkPut(d.projectMemory) : Promise.resolve(),
        d.characterBibles && d.characterBibles.length > 0 ? db.characterBibles.bulkPut(d.characterBibles) : Promise.resolve(),
        d.environmentBibles && d.environmentBibles.length > 0 ? db.environmentBibles.bulkPut(d.environmentBibles) : Promise.resolve(),
        d.continuityRules && d.continuityRules.length > 0 ? db.continuityRules.bulkPut(d.continuityRules) : Promise.resolve(),
        d.continuityWarnings && d.continuityWarnings.length > 0 ? db.continuityWarnings.bulkPut(d.continuityWarnings) : Promise.resolve(),
        d.productionDecisions && d.productionDecisions.length > 0 ? db.productionDecisions.bulkPut(d.productionDecisions) : Promise.resolve(),
        d.memoryVersions && d.memoryVersions.length > 0 ? db.memoryVersions.bulkPut(d.memoryVersions) : Promise.resolve(),
        d.memoryRelationships && d.memoryRelationships.length > 0 ? db.memoryRelationships.bulkPut(d.memoryRelationships) : Promise.resolve(),
        d.contextPackages && d.contextPackages.length > 0 ? db.contextPackages.bulkPut(d.contextPackages) : Promise.resolve(),
        d.workflows && d.workflows.length > 0 ? db.workflows.bulkPut(d.workflows) : Promise.resolve(),
        d.workflowVersions && d.workflowVersions.length > 0 ? db.workflowVersions.bulkPut(d.workflowVersions) : Promise.resolve(),
        d.workflowSteps && d.workflowSteps.length > 0 ? db.workflowSteps.bulkPut(d.workflowSteps) : Promise.resolve(),
        d.workflowRuns && d.workflowRuns.length > 0 ? db.workflowRuns.bulkPut(d.workflowRuns) : Promise.resolve(),
        d.workflowStepResults && d.workflowStepResults.length > 0 ? db.workflowStepResults.bulkPut(d.workflowStepResults) : Promise.resolve(),
        d.aiProviderConfigs && d.aiProviderConfigs.length > 0 ? db.aiProviderConfigs.bulkPut(d.aiProviderConfigs) : Promise.resolve(),
        d.integrationRegistry && d.integrationRegistry.length > 0 ? db.integrationRegistry.bulkPut(d.integrationRegistry) : Promise.resolve(),
        d.executionApprovals && d.executionApprovals.length > 0 ? db.executionApprovals.bulkPut(d.executionApprovals) : Promise.resolve(),
        db.characters.bulkPut(d.characters),
        db.environments.bulkPut(d.environments),
        db.scenes.bulkPut(d.scenes),
        db.templates.bulkPut(d.templates),
        db.assets.bulkPut(d.assets),
        db.settings.bulkPut(d.settings),
      ]);
    }
  );
}

export async function exportProjectMemoryJson(): Promise<string> {
  const records = await db.assets.toArray();
  return JSON.stringify(
    {
      format: 'hiws-project-memory',
      exportedAt: new Date().toISOString(),
      records,
    },
    null,
    2
  );
}

export function validateMemoryImportJson(rawText: string): {
  valid: boolean;
  records?: ProjectMemoryAssetRecord[];
  errors: string[];
} {
  let json: unknown;
  try {
    json = JSON.parse(rawText);
  } catch (err) {
    return { valid: false, errors: [`Invalid JSON: ${err instanceof Error ? err.message : 'parse error'}`] };
  }
  const parsed = memoryExportSchema.safeParse(json);
  if (!parsed.success) {
    return {
      valid: false,
      errors: parsed.error.issues.slice(0, 6).map((i) => `${i.path.join('.') || 'root'}: ${i.message}`),
    };
  }
  return { valid: true, records: parsed.data.records, errors: [] };
}

export function exportScenesJson(scenes: SceneTemplateRecord[]): string {
  return JSON.stringify(
    {
      format: 'hiws-scene-specifications',
      exportedAt: new Date().toISOString(),
      count: scenes.length,
      scenes,
    },
    null,
    2
  );
}

export function validatePhase7MemoryImportJson(rawText: string) {
  let json: unknown;
  try {
    json = JSON.parse(rawText);
  } catch (err) {
    return { valid: false as const, errors: [`Invalid JSON: ${err instanceof Error ? err.message : 'parse error'}`] };
  }
  const parsed = phase7MemoryExportSchema.safeParse(json);
  if (!parsed.success) {
    return {
      valid: false as const,
      errors: parsed.error.issues.slice(0, 8).map((i) => `${i.path.join('.') || 'root'}: ${i.message}`),
    };
  }
  return { valid: true as const, data: parsed.data, errors: [] };
}

export const MAX_BACKUP_FILE_BYTES = 25 * 1024 * 1024; // 25 MB safety limit for mobile browsers

export interface DuplicateConflictReport {
  totalIncoming: number;
  matchingExisting: number;
  newRecords: number;
  byTable: Record<string, { incoming: number; matching: number }>;
}

/**
 * Compares incoming backup record IDs against the current local IndexedDB database
 * before any write happens so users see exact duplicate/overwrite counts.
 */
export async function detectBackupDuplicates(bundle: BackupBundle): Promise<DuplicateConflictReport> {
  const d = bundle.data;
  const checks: Array<[string, Array<{ id: string }>, Promise<unknown[]>]> = [
    ['skills', d.skills, db.skills.toCollection().primaryKeys()],
    ['historicalPeriods', d.historicalPeriods ?? [], db.historicalPeriods.toCollection().primaryKeys()],
    ['historicalEvents', d.historicalEvents ?? [], db.historicalEvents.toCollection().primaryKeys()],
    ['historicalFigures', d.historicalFigures ?? [], db.historicalFigures.toCollection().primaryKeys()],
    ['historicalSources', d.historicalSources, db.historicalSources.toCollection().primaryKeys()],
    ['historicalClaims', d.historicalClaims ?? [], db.historicalClaims.toCollection().primaryKeys()],
    ['islamicReferences', d.islamicReferences ?? [], db.islamicReferences.toCollection().primaryKeys()],
    ['characterProfiles', d.characterProfiles ?? [], db.characterProfiles.toCollection().primaryKeys()],
    ['productionProjects', d.productionProjects ?? [], db.productionProjects.toCollection().primaryKeys()],
    ['productionScenes', d.productionScenes ?? [], db.productionScenes.toCollection().primaryKeys()],
    ['projectMemory', d.projectMemory ?? [], db.projectMemory.toCollection().primaryKeys()],
    ['workflows', d.workflows ?? [], db.workflows.toCollection().primaryKeys()],
    ['workflowRuns', d.workflowRuns ?? [], db.workflowRuns.toCollection().primaryKeys()],
    ['scenes', d.scenes, db.scenes.toCollection().primaryKeys()],
  ];

  const byTable: Record<string, { incoming: number; matching: number }> = {};
  let totalIncoming = 0;
  let matchingExisting = 0;

  await Promise.all(
    checks.map(async ([label, items, existingKeysPromise]) => {
      if (items.length === 0) return;
      const existingSet = new Set((await existingKeysPromise).map(String));
      let matching = 0;
      for (const item of items) {
        if (existingSet.has(item.id)) matching += 1;
      }
      byTable[label] = { incoming: items.length, matching };
      totalIncoming += items.length;
      matchingExisting += matching;
    })
  );

  return {
    totalIncoming,
    matchingExisting,
    newRecords: Math.max(0, totalIncoming - matchingExisting),
    byTable,
  };
}

export async function exportHistoricalLibraryJson(): Promise<string> {
  const [
    periods,
    cities,
    historicalSources,
    claims,
    historicalPeriods,
    historicalEvents,
    historicalFigures,
    historicalClaims,
    historicalLocations,
    historicalRelationships,
    islamicReferences,
  ] = await Promise.all([
    db.periods.toArray(),
    db.cities.toArray(),
    db.historicalSources.toArray(),
    db.claims.toArray(),
    db.historicalPeriods.toArray(),
    db.historicalEvents.toArray(),
    db.historicalFigures.toArray(),
    db.historicalClaims.toArray(),
    db.historicalLocations.toArray(),
    db.historicalRelationships.toArray(),
    db.islamicReferences.toArray(),
  ]);

  return JSON.stringify(
    {
      format: 'hiws-historical-library',
      schemaVersion: HIWS_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      data: {
        periods,
        cities,
        historicalSources,
        claims,
        historicalPeriods,
        historicalEvents,
        historicalFigures,
        historicalClaims,
        historicalLocations,
        historicalRelationships,
        islamicReferences,
      },
    },
    null,
    2
  );
}

export async function exportFullProjectMemoryJson(): Promise<string> {
  const [
    projectMemory,
    characterBibles,
    environmentBibles,
    continuityRules,
    continuityWarnings,
    productionDecisions,
    memoryVersions,
    memoryRelationships,
    contextPackages,
    legacyAssets,
  ] = await Promise.all([
    db.projectMemory.toArray(),
    db.characterBibles.toArray(),
    db.environmentBibles.toArray(),
    db.continuityRules.toArray(),
    db.continuityWarnings.toArray(),
    db.productionDecisions.toArray(),
    db.memoryVersions.toArray(),
    db.memoryRelationships.toArray(),
    db.contextPackages.toArray(),
    db.assets.toArray(),
  ]);

  return JSON.stringify(
    {
      format: 'hiws-project-memory-full',
      schemaVersion: HIWS_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      data: {
        projectMemory,
        characterBibles,
        environmentBibles,
        continuityRules,
        continuityWarnings,
        productionDecisions,
        memoryVersions,
        memoryRelationships,
        contextPackages,
        legacyAssets,
      },
    },
    null,
    2
  );
}

export async function exportSelectedProjectJson(projectId: string): Promise<string | null> {
  const project = await db.productionProjects.get(projectId);
  if (!project) return null;

  const [
    scripts,
    productionScenes,
    shots,
    storyboardPanels,
    dialogueTracks,
    narrationTracks,
    sceneContinuity,
    cameraPlans,
    lightingPlans,
    audioPlans,
    voiceProfiles,
    musicDirections,
    audioMixPlans,
    projectMemory,
    characterBibles,
    environmentBibles,
    continuityRules,
    continuityWarnings,
    productionDecisions,
  ] = await Promise.all([
    db.scripts.where('projectId').equals(projectId).toArray(),
    db.productionScenes.where('projectId').equals(projectId).toArray(),
    db.shots.where('projectId').equals(projectId).toArray(),
    db.storyboardPanels.where('projectId').equals(projectId).toArray(),
    db.dialogueTracks.where('projectId').equals(projectId).toArray(),
    db.narrationTracks.where('projectId').equals(projectId).toArray(),
    db.sceneContinuity.where('projectId').equals(projectId).toArray(),
    db.cameraPlans.where('projectId').equals(projectId).toArray(),
    db.lightingPlans.where('projectId').equals(projectId).toArray(),
    db.audioPlans.where('projectId').equals(projectId).toArray(),
    db.voiceProfiles.where('projectId').equals(projectId).toArray(),
    db.musicDirections.where('projectId').equals(projectId).toArray(),
    db.audioMixPlans.where('projectId').equals(projectId).toArray(),
    db.projectMemory.where('projectId').equals(projectId).toArray(),
    db.characterBibles.where('projectId').equals(projectId).toArray(),
    db.environmentBibles.where('projectId').equals(projectId).toArray(),
    db.continuityRules.where('projectId').equals(projectId).toArray(),
    db.continuityWarnings.where('projectId').equals(projectId).toArray(),
    db.productionDecisions.where('projectId').equals(projectId).toArray(),
  ]);

  return JSON.stringify(
    {
      format: 'hiws-project-backup',
      schemaVersion: HIWS_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      projectId,
      projectTitle: project.title,
      data: {
        project,
        scripts,
        productionScenes,
        shots,
        storyboardPanels,
        dialogueTracks,
        narrationTracks,
        sceneContinuity,
        cameraPlans,
        lightingPlans,
        audioPlans,
        voiceProfiles,
        musicDirections,
        audioMixPlans,
        projectMemory,
        characterBibles,
        environmentBibles,
        continuityRules,
        continuityWarnings,
        productionDecisions,
      },
    },
    null,
    2
  );
}
