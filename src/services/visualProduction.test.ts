import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildStructuredVisualPrompt,
  checkIslamicVisualSafeguard,
  compileVisualPromptSections,
  formatCharacterBibleMarkdown,
  formatVisualDesignPackageMarkdown,
  getVisualAccuracyWarnings,
} from './visualProduction';
import {
  SEED_CHARACTER_SHEETS,
  SEED_VISUAL_ARCHITECTURE,
  SEED_VISUAL_CHARACTERS,
  SEED_VISUAL_COSTUMES,
  SEED_VISUAL_ENVIRONMENTS,
  SEED_VISUAL_STYLES,
} from '../db/visualSeed';
import { validateBackupJson } from './backupService';

test('Islamic visual safeguard blocks depictions, appearances, and fictional quotes of Prophet Muhammad ﷺ', () => {
  const r1 = checkIslamicVisualSafeguard('Portrait of Prophet Muhammad in golden hour light');
  assert.equal(r1.blocked, true);
  assert.equal(r1.level, 'blocked');

  const r2 = checkIslamicVisualSafeguard('Character turnaround showing Muhammad ﷺ beard and eyes');
  assert.equal(r2.blocked, true);

  const r3 = checkIslamicVisualSafeguard('Fictional quote said by Prophet Muhammad');
  assert.equal(r3.blocked, true);

  const safe = checkIslamicVisualSafeguard('Anonymous 9th-century Baghdad paper copyist in shaded courtyard');
  assert.equal(safe.blocked, false);
  assert.equal(safe.level, 'ok');

  const negConstraintOnly = checkIslamicVisualSafeguard('No visual depiction of Prophet Muhammad ﷺ.');
  assert.equal(negConstraintOnly.blocked, false);
});

test('Islamic visual safeguard warns on historical/religious figures without blocking', () => {
  const r = checkIslamicVisualSafeguard('Anonymous caliph court administrator reviewing tax ledger');
  assert.equal(r.blocked, false);
  assert.equal(r.level, 'warning');
});

test('getVisualAccuracyWarnings detects modern anachronisms and missing sources', () => {
  const warnings = getVisualAccuracyWarnings({
    evidenceLevel: 'Directly documented',
    periodLabel: 'Abbasid Caliphate',
    regionOrGeography: 'Baghdad',
    sourceIds: [],
    textToScan: 'Linen robe with metal zipper and denim belt near neon sign',
  });
  assert.ok(warnings.some((w) => w.includes('without any linked Phase 3 Historical Source')));
  assert.ok(warnings.some((w) => w.includes('zipper')));
  assert.ok(warnings.some((w) => w.includes('denim')));
  assert.ok(warnings.some((w) => w.includes('neon')));
});

test('buildStructuredVisualPrompt builds all 11 sections and separates style from evidence', () => {
  const result = buildStructuredVisualPrompt({
    promptType: 'Character turnaround',
    character: SEED_VISUAL_CHARACTERS[0],
    costume: SEED_VISUAL_COSTUMES[0],
    style: SEED_VISUAL_STYLES[0],
    evidenceLevel: 'Reasonable reconstruction',
  });
  assert.equal(result.safeguard.blocked, false);
  assert.ok(result.sections.subject.includes('Anonymous Baghdad Copyist'));
  assert.ok(result.sections.historicalContext.includes('Evidence Level: Reasonable reconstruction'));
  assert.ok(result.sections.historicalContext.includes('distinct from chosen visual rendering style'));
  assert.ok(result.sections.physicalDetails.includes('Front view:'));
  assert.ok(result.sections.negativeConstraints.includes('No visual depiction of Prophet Muhammad ﷺ'));
  assert.equal(result.compiledText, compileVisualPromptSections(result.sections));
});

test('formatCharacterBibleMarkdown and formatVisualDesignPackageMarkdown include key sections', () => {
  const bible = formatCharacterBibleMarkdown(
    SEED_VISUAL_CHARACTERS[0],
    SEED_CHARACTER_SHEETS[0],
    SEED_VISUAL_COSTUMES
  );
  assert.ok(bible.includes('# Character Bible: Anonymous Baghdad Copyist (Warraq)'));
  assert.ok(bible.includes('HIWS-CH-001'));
  assert.ok(bible.includes('## Turnaround Views'));
  assert.ok(bible.includes('## Linked Costumes'));

  const pkg = formatVisualDesignPackageMarkdown({
    characters: SEED_VISUAL_CHARACTERS,
    costumes: SEED_VISUAL_COSTUMES,
    architecture: SEED_VISUAL_ARCHITECTURE,
    environments: SEED_VISUAL_ENVIRONMENTS,
    styles: SEED_VISUAL_STYLES,
    promptsCount: 1,
  });
  assert.ok(pkg.includes('Character Profiles: 1'));
  assert.ok(pkg.includes('Visual Style Presets: 7'));
  assert.ok(pkg.includes('Never visually depict Prophet Muhammad ﷺ'));
});

test('validateBackupJson remains backward-compatible with v1/v2/v3 backups missing Phase 4 arrays', () => {
  const legacyV3 = JSON.stringify({
    format: 'hiws-backup',
    schemaVersion: 3,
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
  const res = validateBackupJson(legacyV3);
  assert.equal(res.valid, true);
  assert.equal(res.errors.length, 0);
});

test('all 7 required visual style presets are seeded', () => {
  assert.equal(SEED_VISUAL_STYLES.length, 7);
  const names = SEED_VISUAL_STYLES.map((s) => s.name);
  assert.ok(names.includes('Historical documentary realism'));
  assert.ok(names.includes('Photorealistic cinematic 3D'));
  assert.ok(names.includes('Stylized 3D animation'));
  assert.ok(names.includes('2.5D illustrated environment'));
  assert.ok(names.includes('Historical painting reconstruction'));
  assert.ok(names.includes('Educational animation'));
  assert.ok(names.includes('Minimal historical infographic'));
});
