import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildContextPackage,
  buildRelationshipExplorerEdges,
  detectMemoryImportConflicts,
  runContinuityCheck,
  searchProjectMemory,
} from './projectMemory';
import {
  SEED_CHARACTER_BIBLES,
  SEED_CONTINUITY_RULES,
  SEED_ENVIRONMENT_BIBLES,
  SEED_MEMORY_RELATIONSHIPS,
  SEED_PRODUCTION_DECISIONS,
  SEED_PROJECT_MEMORY,
} from '../db/projectMemorySeed';
import { backupBundleSchema, phase7MemoryExportSchema } from '../validators/schemas';
import type {
  AudioPlanRecord,
  ContinuityWarningRecord,
  HistoricalSourceRecord,
  LightingPlanRecord,
  ProductionProjectRecord,
  ProductionSceneRecord,
  ShotRecord,
  VoiceProfileRecord,
} from '../types/models';

const TS = '2026-12-27T09:00:00.000Z';

const project: ProductionProjectRecord = {
  id: 'proj-karkh-paper-story',
  title: 'Paper Along the Karkh Canal',
  description: 'Abbasid rag-paper workshop documentary.',
  category: 'Historical documentary',
  historicalPeriod: 'Abbasid Caliphate',
  region: 'Baghdad, Iraq',
  language: 'English',
  targetAudience: 'General educational audience',
  visualStyle: '2.5D illustrated realism',
  aspectRatio: '16:9',
  targetDurationSec: 45,
  frameRate: '24 fps',
  resolutionTarget: '1920x1080',
  status: 'Storyboarding',
  createdAt: TS,
  updatedAt: TS,
};

const baseScene = (overrides: Partial<ProductionSceneRecord>): ProductionSceneRecord => ({
  id: 'pscn-karkh-01',
  projectId: project.id,
  sceneCode: 'SC-01',
  sceneNumber: 1,
  title: 'Canal Quay Arrival',
  description: 'Morning skiff brings linen rag bundles.',
  period: 'Abbasid Caliphate',
  location: 'Karkh Canal Quay',
  timeOfDay: 'Late afternoon',
  weather: 'Clear dry',
  lightingSummary: 'Golden hour cross-light',
  charactersText: 'Anonymous Baghdad Copyist (Warraq)',
  environmentText: 'Baked brick arcades',
  action: 'Carries bundles onto pier.',
  dialogue: '',
  narration: 'Rag paper reshaped bookmaking.',
  soundEffects: 'Gentle water lap',
  musicDirection: 'Soft oud bed',
  props: 'Wooden skiff, reed baskets',
  transitionNote: 'Cut to courtyard',
  estimatedDurationSec: 20,
  continuityNotes: 'Warm key camera-left',
  linkedCharacterIds: [],
  linkedCostumeIds: [],
  linkedArchitectureIds: [],
  linkedEnvironmentIds: [],
  linkedKnowledgeSourceIds: ['src-1'],
  linkedSnapshots: {
    characterUpdatedAt: {},
    costumeUpdatedAt: {},
    architectureUpdatedAt: {},
    environmentUpdatedAt: {},
    knowledgeUpdatedAt: {},
  },
  createdAt: TS,
  updatedAt: TS,
  ...overrides,
});

const source: HistoricalSourceRecord = {
  id: 'src-1',
  title: 'Abbasid Paper Trade Survey',
  period: 'Abbasid Caliphate',
  category: 'Trade',
  region: 'Baghdad, Iraq',
  description: 'Documents rag-paper spread in early Abbasid Iraq.',
  sources: ['Bloom, Paper Before Print'],
  evidenceType: 'Secondary Source',
  confidenceLevel: 'High',
  historicalNotes: '',
  reconstructionNotes: '',
  citation: 'Bloom, Paper Before Print',
  createdAt: TS,
  updatedAt: TS,
};

test('runContinuityCheck flags all 6 conflict categories and preserves prior resolutions', () => {
  const scenes: ProductionSceneRecord[] = [
    baseScene({
      id: 'pscn-karkh-01',
      sceneNumber: 1,
      location: 'Completely Different Citadel',
      props: 'plastic pen and neon lantern',
    }),
    baseScene({
      id: 'pscn-karkh-02',
      sceneCode: 'SC-02',
      sceneNumber: 1, // duplicate scene number
      location: 'Karkh Workshop',
    }),
  ];

  const lightingPlans: LightingPlanRecord[] = [
    {
      id: 'lp-1',
      projectId: project.id,
      sceneId: 'pscn-karkh-01',
      title: 'Night shift',
      lightingType: 'Moonlight',
      keyLight: 'Cool blue',
      fillLight: 'Soft',
      backlight: 'Rim',
      lightDirection: 'Right',
      lightIntensity: 'Low',
      colorTemperature: '6500K',
      shadowCharacteristics: 'Deep',
      ambientLight: 'Faint',
      atmosphere: 'Quiet',
      notes: '',
      createdAt: TS,
      updatedAt: TS,
    },
  ];

  const voiceProfiles: VoiceProfileRecord[] = [
    {
      id: 'vp-1',
      projectId: project.id,
      voiceIdentity: 'Copyist Voice',
      language: 'English',
      accent: 'Neutral',
      ageImpression: '40s',
      pitch: 'Mid',
      tone: 'Calm',
      speakingPace: 'Unhurried',
      emotionalDelivery: 'Measured',
      pronunciationNotes: '',
      continuitySceneIds: ['pscn-karkh-01'],
      isDramatized: true,
      createdAt: TS,
      updatedAt: TS,
    },
  ];

  const audioPlans: AudioPlanRecord[] = [
    {
      id: 'ap-1',
      projectId: project.id,
      sceneId: 'pscn-karkh-02',
      trackName: 'Copyist Line',
      type: 'Dialogue',
      description: '',
      sceneReference: 'SC-02',
      startPositionSec: 0,
      durationSec: 4,
      volumePriority: 'Primary',
      spatialPosition: 'Center',
      transition: 'Cut',
      mixingNotes: '',
      voiceProfileId: 'vp-1',
      createdAt: TS,
      updatedAt: TS,
    },
  ];

  const existingWarnings: ContinuityWarningRecord[] = [
    {
      id: 'cw-prev',
      projectId: project.id,
      category: 'Timeline contradiction',
      warning: 'Duplicate Scene #1',
      conflictDescription: '',
      suggestedCorrection: '',
      status: 'approved',
      resolutionNote: 'Intentional parallel cut',
      fingerprint: 'timeline-dup-1-pscn-karkh-02',
      detectedAt: TS,
      updatedAt: TS,
    },
  ];

  const decisions = [
    ...SEED_PRODUCTION_DECISIONS,
    {
      id: 'dec-superseded',
      projectId: project.id,
      decision: 'Old rule',
      reason: 'Replaced',
      decisionDate: '2026-12-20',
      status: 'Superseded' as const,
      version: 1,
      createdAt: TS,
      updatedAt: TS,
    },
    {
      id: 'dec-active-bad',
      projectId: project.id,
      decision: 'Active conflicting choice',
      reason: 'Needs audit',
      decisionDate: '2026-12-27',
      status: 'Active' as const,
      supersededById: 'dec-superseded',
      version: 1,
      createdAt: TS,
      updatedAt: TS,
    },
  ];

  const warnings = runContinuityCheck({
    project,
    scenes,
    shots: [],
    lightingPlans,
    audioPlans,
    voiceProfiles,
    characterBibles: SEED_CHARACTER_BIBLES,
    environmentBibles: SEED_ENVIRONMENT_BIBLES,
    continuityRules: SEED_CONTINUITY_RULES,
    productionDecisions: decisions,
    existingWarnings,
  });

  const categories = new Set(warnings.map((w) => w.category));
  assert.ok(categories.has('Timeline contradiction'));
  assert.ok(categories.has('Character appearance / costume'));
  assert.ok(categories.has('Lighting change'));
  assert.ok(categories.has('Location change'));
  assert.ok(categories.has('Unexpected prop / rule violation'));
  assert.ok(categories.has('Voice inconsistency'));
  assert.ok(categories.has('Conflicting production decision'));

  const dup = warnings.find((w) => w.fingerprint === 'timeline-dup-1-pscn-karkh-02');
  assert.equal(dup?.status, 'approved');
  assert.equal(dup?.resolutionNote, 'Intentional parallel cut');
});

test('searchProjectMemory filters by query, category, and project', () => {
  const results = searchProjectMemory(
    'rag-paper',
    { projectId: project.id, category: 'Historical Memory' },
    {
      memoryEntries: SEED_PROJECT_MEMORY,
      characterBibles: SEED_CHARACTER_BIBLES,
      environmentBibles: SEED_ENVIRONMENT_BIBLES,
      scenes: [baseScene({})],
      decisions: SEED_PRODUCTION_DECISIONS,
      rules: SEED_CONTINUITY_RULES,
      sources: [source],
    }
  );
  assert.equal(results.length, 1);
  assert.equal(results[0].id, 'pmem-karkh-history');
});

test('buildRelationshipExplorerEdges combines manual and inferred links', () => {
  const shot: ShotRecord = {
    id: 'shot-1',
    projectId: project.id,
    sceneId: 'pscn-karkh-01',
    shotCode: 'SH-01A',
    shotNumber: 1,
    shotType: 'Wide shot',
    cameraAngle: 'Eye-level',
    cameraMovement: 'Static',
    lensSuggestion: '24mm',
    subject: 'Canal quay',
    action: 'Boats moor',
    composition: 'Thirds',
    lighting: 'Golden hour',
    durationSec: 5,
    transition: 'Cut',
    dialogueOrNarration: '',
    audioCues: '',
    visualPrompt: '',
    createdAt: TS,
    updatedAt: TS,
  };

  const edges = buildRelationshipExplorerEdges({
    project,
    periods: [],
    events: [],
    sources: [source],
    claims: [],
    characterBibles: SEED_CHARACTER_BIBLES,
    environmentBibles: SEED_ENVIRONMENT_BIBLES,
    scenes: [baseScene({})],
    shots: [shot],
    audioPlans: [],
    decisions: SEED_PRODUCTION_DECISIONS,
    manualEdges: SEED_MEMORY_RELATIONSHIPS,
  });

  assert.ok(edges.some((e) => e.isManual && e.relationLabel === 'governs'));
  assert.ok(edges.some((e) => e.targetType === 'source' && e.relationLabel === 'grounded in'));
  assert.ok(edges.some((e) => e.targetType === 'shot' && e.targetLabel === 'SH-01A'));
});

test('buildContextPackage generates markdown, json, and txt with explicit local-only disclosure', () => {
  const allSections = {
    projectOverview: true,
    historicalContext: true,
    researchSources: true,
    characterBibles: true,
    environmentBibles: true,
    sceneSummaries: true,
    continuityRules: true,
    productionStyle: true,
    decisions: true,
  };

  for (const format of ['markdown', 'json', 'txt'] as const) {
    const pkg = buildContextPackage({
      format,
      project,
      sections: allSections,
      memoryEntries: SEED_PROJECT_MEMORY,
      characterBibles: SEED_CHARACTER_BIBLES,
      environmentBibles: SEED_ENVIRONMENT_BIBLES,
      scenes: [baseScene({})],
      rules: SEED_CONTINUITY_RULES,
      decisions: SEED_PRODUCTION_DECISIONS,
      sources: [source],
    });
    assert.match(pkg.output, /automatically/i);
    assert.match(pkg.output, /CHAR-ABBASID-WARRAQ-01/);
    assert.match(pkg.output, /ENV-BAGHDAD-KARKH-01/);
    assert.ok(pkg.includedSections.length === 9);
    if (format === 'json') {
      const parsed = JSON.parse(pkg.output) as { notice: string };
      assert.match(parsed.notice, /IndexedDB/);
    }
  }
});

test('detectMemoryImportConflicts detects duplicate IDs and changed content', () => {
  const modifiedEntry = { ...SEED_PROJECT_MEMORY[0], title: 'Changed Title' };
  const conflicts = detectMemoryImportConflicts(
    {
      projectMemory: [modifiedEntry],
      characterBibles: [SEED_CHARACTER_BIBLES[0]],
      environmentBibles: [],
      continuityRules: [],
      productionDecisions: [],
    },
    {
      projectMemory: SEED_PROJECT_MEMORY,
      characterBibles: SEED_CHARACTER_BIBLES,
      environmentBibles: SEED_ENVIRONMENT_BIBLES,
      continuityRules: SEED_CONTINUITY_RULES,
      productionDecisions: SEED_PRODUCTION_DECISIONS,
    }
  );
  assert.equal(conflicts.length, 2);
  assert.equal(conflicts.find((c) => c.id === modifiedEntry.id)?.changed, true);
  assert.equal(conflicts.find((c) => c.id === SEED_CHARACTER_BIBLES[0].id)?.changed, false);
});

test('phase7MemoryExportSchema validates export bundle and legacy v6 backup stays compatible', () => {
  const validPhase7 = phase7MemoryExportSchema.safeParse({
    format: 'hiws-project-memory-v7',
    exportedAt: TS,
    projectId: project.id,
    projectMemory: SEED_PROJECT_MEMORY,
    characterBibles: SEED_CHARACTER_BIBLES,
    environmentBibles: SEED_ENVIRONMENT_BIBLES,
    continuityRules: SEED_CONTINUITY_RULES,
    productionDecisions: SEED_PRODUCTION_DECISIONS,
  });
  assert.equal(validPhase7.success, true);

  const legacyBackup = backupBundleSchema.safeParse({
    format: 'hiws-backup',
    schemaVersion: 6,
    exportedAt: TS,
    data: {
      skills: [],
      skillVersions: [],
      periods: [],
      cities: [],
      historicalSources: [],
      claims: [],
      characters: [],
      environments: [],
      scenes: [],
      templates: [],
      assets: [],
      settings: [],
    },
  });
  assert.equal(legacyBackup.success, true);
});
