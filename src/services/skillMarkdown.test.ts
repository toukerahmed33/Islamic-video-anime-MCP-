import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSkillMarkdown,
  bumpPatchVersion,
  extractMarkdownBody,
  parseSkillMarkdown,
  skillToExportFilename,
  slugifyId,
} from './skillMarkdown';

test('slugifyId normalizes arbitrary names into kebab-case', () => {
  assert.equal(slugifyId('  Abbasid City & Canal Study! '), 'abbasid-city-canal-study');
  assert.equal(slugifyId('***'), 'untitled-skill');
});

test('bumpPatchVersion increments patch component cleanly', () => {
  assert.equal(bumpPatchVersion('1.0.0'), '1.0.1');
  assert.equal(bumpPatchVersion('2.4.9'), '2.4.10');
});

test('buildSkillMarkdown and parseSkillMarkdown round-trip cleanly', () => {
  const md = buildSkillMarkdown({
    id: 'umayyad-masonry-guide',
    description: 'Reference guide for 8th-century Syrian limestone masonry and mosaics.',
    version: '1.2.3',
    tags: ['umayyad', 'architecture'],
    body: '# Masonry Guide\n\nKeep periods strictly separated.',
  });

  const parsed = parseSkillMarkdown(md);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.frontmatter.name, 'umayyad-masonry-guide');
  assert.equal(parsed.frontmatter.version, '1.2.3');
  assert.deepEqual(parsed.frontmatter.tags, ['umayyad', 'architecture']);
  assert.equal(extractMarkdownBody(md), '# Masonry Guide\n\nKeep periods strictly separated.');
});

test('parseSkillMarkdown rejects missing frontmatter and empty body', () => {
  const missing = parseSkillMarkdown('# Just a heading without YAML frontmatter');
  assert.equal(missing.valid, false);
  assert.ok(missing.errors.length > 0);

  const emptyBody = parseSkillMarkdown(
    '---\nname: valid-name\ndescription: Valid description with enough length.\n---\n   '
  );
  assert.equal(emptyBody.valid, false);
});

test('skillToExportFilename produces predictable safe filename', () => {
  assert.equal(
    skillToExportFilename({ id: 'historical-period-guardrails', version: '1.0.2' }),
    'historical-period-guardrails-v1.0.2-SKILL.md'
  );
});
