import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildStructuredMarkdownBody,
  compareSemver,
  detectCircularDependency,
  extractRequiredInputFields,
  getDependencyWarnings,
  parseSectionsFromMarkdown,
  resolveDependencyChain,
  sanitizeImportedText,
  simulateSkillExecution,
} from './skillsEngine';
import { buildSkillMarkdown, parseSkillMarkdown } from './skillMarkdown';
import { backupBundleSchema } from '../validators/schemas';
import type { SkillDependencyRecord, SkillRecord } from '../types/models';

const NOW = '2026-12-26T12:00:00.000Z';

function makeSkill(partial: Partial<SkillRecord> & Pick<SkillRecord, 'id' | 'name'>): SkillRecord {
  const description = partial.description ?? 'Reusable historical research skill description.';
  const version = partial.version ?? '1.0.0';
  const tags = partial.tags ?? ['research'];
  const status = partial.status ?? 'active';
  const body =
    partial.markdownContent ??
    buildSkillMarkdown({
      id: partial.id,
      description,
      version,
      category: partial.categoryId ?? 'historical-research',
      status,
      tags,
      body: '# Role\n\nHistorian\n\n# Objective\n\nAudit historical accuracy.\n\n# Required Inputs\n\n- Target Period: Islamic century\n- Notes (optional): Extra context\n\n# Output Format\n\nStructured markdown table.',
    });

  return {
    id: partial.id,
    name: partial.name,
    description,
    version,
    tags,
    categoryId: partial.categoryId ?? 'historical-research',
    status,
    enabled: status === 'active',
    markdownContent: body,
    sections: partial.sections,
    createdAt: NOW,
    updatedAt: NOW,
  };
}

test('sanitizeImportedText strips control and bidi chars while keeping ﷺ and Bengali', () => {
  const dirty = 'Prophet \u0000Muhammad \u202Eﷺ\u200B ঐতিহাসিক \u0007';
  const clean = sanitizeImportedText(dirty);
  assert.equal(clean, 'Prophet Muhammad ﷺ ঐতিহাসিক');
});

test('compareSemver orders major, minor, patch, and prerelease correctly', () => {
  assert.ok(compareSemver('1.0.0', '1.0.1') < 0);
  assert.ok(compareSemver('2.0.0', '1.9.9') > 0);
  assert.ok(compareSemver('1.2.0', '1.2.0') === 0);
  assert.ok(compareSemver('1.0.0-alpha', '1.0.0') < 0);
});

test('buildStructuredMarkdownBody and parseSectionsFromMarkdown round-trip cleanly', () => {
  const sections = {
    roleAndExpertise: 'Senior Islamic architect.',
    primaryObjective: 'Verify arch profiles.',
    requiredInputs: '- Period: Century',
    stepByStepWorkflow: '1. Inspect plan.',
    rulesAndConstraints: 'Never mix centuries.',
    researchRequirements: 'Cite real monuments.',
    outputFormat: 'Markdown table.',
    qualityChecklist: '- Check masonry.',
    failureHandling: 'Ask when period missing.',
  };
  const body = buildStructuredMarkdownBody(sections);
  const parsed = parseSectionsFromMarkdown(body);
  assert.deepEqual(parsed, sections);
});

test('parseSkillMarkdown supports Phase 2 category and status while preserving original body', () => {
  const md = buildSkillMarkdown({
    id: 'cordoba-audit',
    description: 'Audits 10th-century Cordoban masonry and voussoir arches.',
    version: '1.2.0',
    category: 'architecture-design',
    status: 'draft',
    tags: ['cordoba', 'architecture'],
    body: '# Role\n\nAndalusian historian.\n\n# Custom Note\n\nKeep verbatim.',
  });
  const parsed = parseSkillMarkdown(md);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.frontmatter.category, 'architecture-design');
  assert.equal(parsed.frontmatter.status, 'draft');
  assert.ok(parsed.body.includes('Keep verbatim.'));
});

test('detectCircularDependency blocks self, direct, and transitive cycles', () => {
  const edges: SkillDependencyRecord[] = [
    { id: 'a->b', skillId: 'a', dependsOnSkillId: 'b', createdAt: NOW },
    { id: 'b->c', skillId: 'b', dependsOnSkillId: 'c', createdAt: NOW },
  ];

  // Self loop
  const self = detectCircularDependency(edges, 'a', 'a');
  assert.equal(self.circular, true);

  // Direct reverse edge b -> a
  const direct = detectCircularDependency(edges, 'b', 'a');
  assert.equal(direct.circular, true);

  // Transitive cycle c -> a
  const transitive = detectCircularDependency(edges, 'c', 'a');
  assert.equal(transitive.circular, true);
  assert.deepEqual(transitive.cyclePath, ['c', 'a', 'b', 'c']);

  // Safe edge d -> c
  const safe = detectCircularDependency(edges, 'd', 'c');
  assert.equal(safe.circular, false);
});

test('resolveDependencyChain orders prerequisites first and detects missing IDs', () => {
  const edges: SkillDependencyRecord[] = [
    { id: 'story->research', skillId: 'story', dependsOnSkillId: 'research', createdAt: NOW },
    { id: 'research->qa', skillId: 'research', dependsOnSkillId: 'qa', createdAt: NOW },
    { id: 'story->ghost', skillId: 'story', dependsOnSkillId: 'ghost', createdAt: NOW },
  ];
  const chain = resolveDependencyChain(edges, 'story', new Set(['story', 'research', 'qa']));
  assert.deepEqual(chain.orderedIds, ['qa', 'research']);
  assert.deepEqual(chain.missingIds, ['ghost']);
  assert.equal(chain.cycleDetected, false);
});

test('getDependencyWarnings flags disabled, draft, and missing dependencies', () => {
  const skills = [
    makeSkill({ id: 'story', name: 'Story', status: 'active' }),
    makeSkill({ id: 'research', name: 'Research', status: 'draft' }),
    makeSkill({ id: 'audio', name: 'Audio', status: 'disabled' }),
  ];
  const edges: SkillDependencyRecord[] = [
    { id: 'story->research', skillId: 'story', dependsOnSkillId: 'research', createdAt: NOW },
    { id: 'story->audio', skillId: 'story', dependsOnSkillId: 'audio', createdAt: NOW },
    { id: 'story->missing', skillId: 'story', dependsOnSkillId: 'missing', createdAt: NOW },
  ];
  const warnings = getDependencyWarnings('story', edges, skills);
  assert.equal(warnings.length, 3);
  assert.ok(warnings.some((w) => w.includes('Draft')));
  assert.ok(warnings.some((w) => w.includes('Disabled')));
  assert.ok(warnings.some((w) => w.includes('missing')));
});

test('simulateSkillExecution validates required fields and includes non-AI disclaimer', () => {
  const skill = makeSkill({ id: 'guardrails', name: 'Guardrails' });
  const parsedFields = extractRequiredInputFields(
    '- Target Period: Islamic century\n- Notes (optional): Extra context'
  );
  assert.equal(parsedFields.length, 2);
  assert.equal(parsedFields[0].optional, false);
  assert.equal(parsedFields[1].optional, true);

  const missingRun = simulateSkillExecution(
    skill,
    { sampleInput: '', fieldValues: {} },
    [],
    [skill]
  );
  assert.deepEqual(missingRun.missingFields, ['Target Period']);
  assert.ok(missingRun.generatedPackage.includes('No AI model was invoked'));

  const validRun = simulateSkillExecution(
    skill,
    { sampleInput: 'Córdoba courtyard', fieldValues: { target_period: '10th century Al-Andalus' } },
    [],
    [skill]
  );
  assert.deepEqual(validRun.missingFields, []);
  assert.ok(validRun.generatedPackage.includes('10th century Al-Andalus'));
});

test('Phase 1 backup JSON without Phase 2 tables still passes Zod validation', () => {
  const phase1Backup = {
    format: 'hiws-backup',
    schemaVersion: 1,
    exportedAt: NOW,
    data: {
      skills: [
        {
          id: 'legacy-skill',
          name: 'Legacy Skill',
          description: 'Created before Phase 2 migration.',
          version: '1.0.0',
          tags: ['legacy'],
          markdownContent: '---\nname: legacy-skill\ndescription: Created before Phase 2 migration.\n---\n\n# Objective\n\nKeep working.',
          enabled: true,
          createdAt: NOW,
          updatedAt: NOW,
        },
      ],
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
  };
  const result = backupBundleSchema.safeParse(phase1Backup);
  assert.equal(result.success, true);
});
