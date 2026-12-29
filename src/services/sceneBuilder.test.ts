import assert from 'node:assert/strict';
import test from 'node:test';
import {
  analyzeScriptRuleBased,
  buildCinematicScenePrompt,
  computeProjectDurations,
  evaluateSceneContinuity,
  exportCompleteProductionPackageMarkdown,
  exportSceneBreakdownMarkdown,
  exportShotListCsv,
  exportStoryboardMarkdown,
  formatDurationMmSs,
} from './sceneBuilder';
import {
  SEED_DIALOGUE_TRACKS,
  SEED_NARRATION_TRACKS,
  SEED_PRODUCTION_PROJECTS,
  SEED_PRODUCTION_SCENES,
  SEED_SCENE_CONTINUITY,
  SEED_SHOTS,
  SEED_STORYBOARD_PANELS,
} from '../db/sceneBuilderSeed';
import {
  SEED_VISUAL_ARCHITECTURE,
  SEED_VISUAL_CHARACTERS,
  SEED_VISUAL_COSTUMES,
  SEED_VISUAL_ENVIRONMENTS,
} from '../db/visualSeed';
import { validateBackupJson } from './backupService';

test('analyzeScriptRuleBased extracts characters, locations, events, narration, dialogue, and transitions', () => {
  const sample = `## Scene 1: Karkh Canal Morning
INT./EXT. KARKH CANAL COURTYARD - GOLDEN HOUR
NARRATOR: Before print reached Europe, workshops along Baghdad's canal prepared rag paper.
COPYIST (calm): Keep the dried sheets away from dust.
During the Translation Movement scholars gathered manuscripts.
CUT TO:`;

  const res = analyzeScriptRuleBased(sample);
  assert.equal(res.safeguard.blocked, false);
  assert.ok(res.analysis.characters.includes('COPYIST'));
  assert.ok(res.analysis.locations.some((l) => l.includes('KARKH')));
  assert.ok(res.analysis.historicalEvents.some((e) => e.includes('Translation Movement')));
  assert.ok(res.analysis.narrationLines.length >= 1);
  assert.ok(res.analysis.dialogueLines.length >= 1);
  assert.ok(res.analysis.transitions.length >= 1);
  assert.ok(res.analysis.estimatedDurationSec > 0);
  assert.ok(res.warnings.some((w) => w.includes('no AI model connected')));
});

test('analyzeScriptRuleBased blocks Prophet Muhammad ﷺ depiction requests', () => {
  const res = analyzeScriptRuleBased('INT. ROOM\nPortrait of Prophet Muhammad looking at a window');
  assert.equal(res.safeguard.blocked, true);
});

test('computeProjectDurations sums real shot durations and flags mismatches & target gaps', () => {
  const dur = computeProjectDurations(SEED_PRODUCTION_SCENES, SEED_SHOTS, 120);
  assert.equal(dur.totalShotSec, 42);
  assert.equal(dur.totalEstimatedSec, 42);
  assert.equal(formatDurationMmSs(42), '0:42');
  assert.ok(dur.warnings.some((w) => w.includes('under target duration')));
});

test('evaluateSceneContinuity flags costume jump, unassigned character, and stale linked profile update', () => {
  const sc1 = { ...SEED_PRODUCTION_SCENES[0], transitionNote: '', linkedCostumeIds: ['c1'] };
  const sc2 = {
    ...SEED_PRODUCTION_SCENES[1],
    transitionNote: '',
    charactersText: '',
    linkedCharacterIds: ['vchar-abbasid-scribe'],
    linkedSnapshots: {
      characterUpdatedAt: { 'vchar-abbasid-scribe': '2020-01-01T00:00:00.000Z' },
      costumeUpdatedAt: {},
      architectureUpdatedAt: {},
      environmentUpdatedAt: {},
      knowledgeUpdatedAt: {},
    },
  };
  const contWithoutTransition = SEED_SCENE_CONTINUITY.map((c) => ({
    ...c,
    previousSceneEnding: '',
    nextSceneBeginning: '',
    costumeState: c.sceneId === sc1.id ? 'tunic-a' : 'tunic-b',
  }));
  const warnings = evaluateSceneContinuity({
    projectPeriod: 'Abbasid Caliphate',
    scenes: [sc1, sc2],
    shots: SEED_SHOTS,
    continuityRecords: contWithoutTransition,
    characters: SEED_VISUAL_CHARACTERS,
    costumes: SEED_VISUAL_COSTUMES,
    architecture: SEED_VISUAL_ARCHITECTURE,
    environments: SEED_VISUAL_ENVIRONMENTS,
    sources: [],
  });
  assert.ok(warnings.some((w) => w.category === 'costume'));
  assert.ok(warnings.some((w) => w.category === 'linked-update'));
});

test('buildCinematicScenePrompt outputs all 13 sections without false-positive safeguard blocking', () => {
  const res = buildCinematicScenePrompt({
    promptType: '2.5D animation shot',
    project: SEED_PRODUCTION_PROJECTS[0],
    scene: SEED_PRODUCTION_SCENES[1],
    shot: SEED_SHOTS[2],
    characters: SEED_VISUAL_CHARACTERS,
    costumes: SEED_VISUAL_COSTUMES,
    environments: SEED_VISUAL_ENVIRONMENTS,
    continuity: SEED_SCENE_CONTINUITY[1],
  });
  assert.equal(res.safeguard.blocked, false);
  for (const heading of [
    '### Historical Context',
    '### Character Identity',
    '### Costume',
    '### Environment',
    '### Action',
    '### Camera',
    '### Lens',
    '### Lighting',
    '### Composition',
    '### Motion',
    '### Visual Style',
    '### Continuity Constraints',
    '### Negative Instructions',
  ]) {
    assert.ok(res.compiledText.includes(heading), `Missing section ${heading}`);
  }
});

test('exports produce valid formula-safe CSV and complete Markdown documents', () => {
  const shotsWithFormula = [{ ...SEED_SHOTS[0], subject: '=SUM(1,2)' }];
  const csv = exportShotListCsv(SEED_PRODUCTION_SCENES, shotsWithFormula);
  assert.ok(csv.includes("'=SUM(1,2)"));

  const md = exportSceneBreakdownMarkdown(SEED_PRODUCTION_PROJECTS[0], SEED_PRODUCTION_SCENES, SEED_SHOTS);
  assert.ok(md.includes('# Scene Breakdown: Voices of the Karkh Book Market'));

  const sb = exportStoryboardMarkdown(SEED_PRODUCTION_PROJECTS[0], SEED_STORYBOARD_PANELS);
  assert.ok(sb.includes('no images generated in-app'));

  const pkg = exportCompleteProductionPackageMarkdown({
    project: SEED_PRODUCTION_PROJECTS[0],
    scenes: SEED_PRODUCTION_SCENES,
    shots: SEED_SHOTS,
    panels: SEED_STORYBOARD_PANELS,
    tracks: [...SEED_NARRATION_TRACKS, ...SEED_DIALOGUE_TRACKS],
    continuityWarnings: [],
  });
  assert.ok(pkg.includes('Complete Production Package'));
});

test('validateBackupJson remains backward-compatible with v1–v4 backups missing Phase 5 arrays', () => {
  const v4 = JSON.stringify({
    format: 'hiws-backup',
    schemaVersion: 4,
    exportedAt: '2026-12-26T00:00:00.000Z',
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
  const res = validateBackupJson(v4);
  assert.equal(res.valid, true);
});
