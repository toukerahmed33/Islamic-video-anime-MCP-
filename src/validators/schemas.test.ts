import test from 'node:test';
import assert from 'node:assert/strict';
import {
  backupBundleSchema,
  historicalSourceSchema,
  skillFrontmatterSchema,
  skillRecordSchema,
} from './schemas';

test('skillFrontmatterSchema accepts valid kebab-case Agent Skill metadata', () => {
  const result = skillFrontmatterSchema.safeParse({
    name: 'abbasid-urban-research',
    description: 'Guides research for early Abbasid urban quarters and canal systems.',
    version: '1.0.0',
    tags: ['abbasid', 'cities'],
  });
  assert.equal(result.success, true);
});

test('skillFrontmatterSchema rejects spaces and uppercase in name', () => {
  const result = skillFrontmatterSchema.safeParse({
    name: 'Invalid Skill Name',
    description: 'Valid description exceeding ten characters.',
  });
  assert.equal(result.success, false);
});

test('skillRecordSchema rejects invalid semver version', () => {
  const result = skillRecordSchema.safeParse({
    id: 'sample-skill',
    name: 'Sample Skill',
    description: 'A valid sample skill description.',
    version: 'v1',
    tags: ['research'],
    markdownContent: '# Content',
    enabled: true,
    createdAt: '2026-12-26T00:00:00.000Z',
    updatedAt: '2026-12-26T00:00:00.000Z',
  });
  assert.equal(result.success, false);
});

test('historicalSourceSchema enforces evidence types and non-empty sources', () => {
  const valid = historicalSourceSchema.safeParse({
    id: 'src-test',
    title: 'Umayyad Masonry Study',
    period: 'Umayyad Caliphate',
    category: 'Architecture',
    region: 'Damascus',
    description: 'Study of surviving limestone ashlar courses in Damascus.',
    sources: ['Great Mosque of Damascus standing fabric'],
    evidenceType: 'Archaeological Evidence',
    confidenceLevel: 'High',
    historicalNotes: 'Verified standing masonry.',
    reconstructionNotes: 'Match warm stone tone.',
    createdAt: '2026-12-26T00:00:00.000Z',
    updatedAt: '2026-12-26T00:00:00.000Z',
  });
  assert.equal(valid.success, true);

  const missingSource = historicalSourceSchema.safeParse({
    id: 'src-test-2',
    title: 'Uncited Draft',
    period: 'Abbasid Caliphate',
    category: 'Culture',
    region: 'Iraq',
    description: 'Draft entry without any citation attached.',
    sources: [],
    evidenceType: 'Unverified',
    confidenceLevel: 'Low',
    historicalNotes: '',
    reconstructionNotes: '',
    createdAt: '2026-12-26T00:00:00.000Z',
    updatedAt: '2026-12-26T00:00:00.000Z',
  });
  assert.equal(missingSource.success, false);
});

test('backupBundleSchema rejects malformed backup format tag', () => {
  const result = backupBundleSchema.safeParse({
    format: 'wrong-format',
    schemaVersion: 1,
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
  assert.equal(result.success, false);
});
