import type {
  SkillDependencyRecord,
  SkillRecord,
  SkillSections,
  SkillStatus,
} from '../types/models';

export const EMPTY_SKILL_SECTIONS: SkillSections = {
  roleAndExpertise: '',
  primaryObjective: '',
  requiredInputs: '',
  stepByStepWorkflow: '',
  rulesAndConstraints: '',
  researchRequirements: '',
  outputFormat: '',
  qualityChecklist: '',
  failureHandling: '',
};

/**
 * Removes ASCII control characters (except tab, LF, CR) and dangerous bidi/zero-width characters
 * while preserving legitimate Unicode such as Arabic, Bengali, and honorific glyphs (e.g. ﷺ).
 */
export function sanitizeImportedText(input: string): string {
  return input
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
    .trim();
}

export function getEffectiveSkillStatus(skill: Pick<SkillRecord, 'status' | 'enabled'>): SkillStatus {
  if (skill.status === 'draft' || skill.status === 'active' || skill.status === 'disabled') {
    return skill.status;
  }
  return skill.enabled ? 'active' : 'disabled';
}

export function inferCategoryFromTags(tags: string[], explicitCategory?: string): string {
  if (explicitCategory && explicitCategory.trim()) {
    return explicitCategory.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  }
  const lowered = tags.map((t) => t.toLowerCase());
  if (lowered.some((t) => t.includes('audio') || t.includes('sound'))) return 'audio-production';
  if (lowered.some((t) => t.includes('edit') || t.includes('subtitle'))) return 'video-editing';
  if (lowered.some((t) => t.includes('2.5d') || t.includes('3d') || t.includes('scene'))) return 'visual-production-25d-3d';
  if (lowered.some((t) => t.includes('camera') || t.includes('cinematography') || t.includes('lighting'))) return 'cinematography';
  if (lowered.some((t) => t.includes('costume') || t.includes('clothing'))) return 'costume-design';
  if (lowered.some((t) => t.includes('character'))) return 'character-design';
  if (lowered.some((t) => t.includes('architecture') || t.includes('cities') || t.includes('urban'))) return 'architecture-design';
  if (lowered.some((t) => t.includes('source') || t.includes('hadith') || t.includes('verification'))) return 'islamic-source-verification';
  if (lowered.some((t) => t.includes('geography'))) return 'historical-geography';
  if (lowered.some((t) => t.includes('story'))) return 'historical-storytelling';
  if (lowered.some((t) => t.includes('qa') || t.includes('audit') || t.includes('accuracy'))) return 'historical-quality-control';
  if (lowered.some((t) => t.includes('culture'))) return 'cultural-reconstruction';
  return 'historical-research';
}

/**
 * Compares semantic version strings (major.minor.patch[-prerelease]).
 * Returns negative if a < b, positive if a > b, 0 if equal.
 */
export function compareSemver(a: string, b: string): number {
  const parse = (v: string) => {
    const match = v.trim().match(/^(\d+)\.(\d+)\.(\d+)(?:-([a-zA-Z0-9.-]+))?/);
    if (!match) return { major: 0, minor: 0, patch: 0, pre: '' };
    return {
      major: Number(match[1]),
      minor: Number(match[2]),
      patch: Number(match[3]),
      pre: match[4] ?? '',
    };
  };
  const pa = parse(a);
  const pb = parse(b);
  if (pa.major !== pb.major) return pa.major - pb.major;
  if (pa.minor !== pb.minor) return pa.minor - pb.minor;
  if (pa.patch !== pb.patch) return pa.patch - pb.patch;
  if (pa.pre === pb.pre) return 0;
  if (!pa.pre) return 1;
  if (!pb.pre) return -1;
  return pa.pre.localeCompare(pb.pre);
}

const HEADING_TO_SECTION: Array<{ patterns: RegExp[]; key: keyof SkillSections }> = [
  { key: 'roleAndExpertise', patterns: [/^role\b/i, /^expertise\b/i, /^persona\b/i] },
  { key: 'primaryObjective', patterns: [/^objective\b/i, /^primary objective\b/i, /^purpose\b/i, /^scope\b/i] },
  { key: 'requiredInputs', patterns: [/^required inputs?\b/i, /^inputs?\b/i] },
  { key: 'stepByStepWorkflow', patterns: [/^workflow\b/i, /^step[- ]by[- ]step\b/i, /^steps\b/i, /^layer architecture\b/i, /^bed stack\b/i] },
  { key: 'rulesAndConstraints', patterns: [/^rules\b/i, /^mandatory rules\b/i, /^constraints\b/i, /^guardrails\b/i, /^core balance\b/i] },
  { key: 'researchRequirements', patterns: [/^research\b/i, /^primary verification\b/i, /^verification\b/i, /^evidence\b/i] },
  { key: 'outputFormat', patterns: [/^output\b/i, /^camera drift\b/i] },
  { key: 'qualityChecklist', patterns: [/^quality\b/i, /^checklist\b/i] },
  { key: 'failureHandling', patterns: [/^failure\b/i, /^error handling\b/i, /^fallback\b/i] },
];

/**
 * Parses standard Phase 2 (and legacy Phase 1) Markdown headings into structured SkillSections.
 * Never throws and leaves unmatched content out of destructive rewrites.
 */
export function parseSectionsFromMarkdown(markdownBody: string): SkillSections {
  const sections: SkillSections = { ...EMPTY_SKILL_SECTIONS };
  const lines = markdownBody.replace(/^\uFEFF/, '').split(/\r?\n/);

  let activeKey: keyof SkillSections | null = null;
  const buffers: Record<keyof SkillSections, string[]> = {
    roleAndExpertise: [],
    primaryObjective: [],
    requiredInputs: [],
    stepByStepWorkflow: [],
    rulesAndConstraints: [],
    researchRequirements: [],
    outputFormat: [],
    qualityChecklist: [],
    failureHandling: [],
  };

  for (const line of lines) {
    const headingMatch = line.match(/^#{1,3}\s+(.+?)\s*$/);
    if (headingMatch) {
      const headingTitle = headingMatch[1].trim();
      const matched = HEADING_TO_SECTION.find((entry) =>
        entry.patterns.some((re) => re.test(headingTitle))
      );
      if (matched) {
        activeKey = matched.key;
        continue;
      }
      // Keep unmatched subheading text inside the currently active section if one is open
      if (activeKey) {
        buffers[activeKey].push(line);
      }
      continue;
    }

    if (activeKey) {
      buffers[activeKey].push(line);
    }
  }

  for (const key of Object.keys(buffers) as Array<keyof SkillSections>) {
    sections[key] = buffers[key].join('\n').trim();
  }

  return sections;
}

/**
 * Builds standard SKILL.md Markdown body matching the HIWS Phase 2 section contract.
 */
export function buildStructuredMarkdownBody(sections: SkillSections): string {
  const blocks: Array<{ heading: string; content: string }> = [
    { heading: '# Role', content: sections.roleAndExpertise },
    { heading: '# Objective', content: sections.primaryObjective },
    { heading: '# Required Inputs', content: sections.requiredInputs },
    { heading: '# Workflow', content: sections.stepByStepWorkflow },
    { heading: '# Rules', content: sections.rulesAndConstraints },
    { heading: '# Research Requirements', content: sections.researchRequirements },
    { heading: '# Output Format', content: sections.outputFormat },
    { heading: '# Quality Checklist', content: sections.qualityChecklist },
    { heading: '# Failure Handling', content: sections.failureHandling },
  ];

  const nonEmpty = blocks
    .filter((b) => b.content.trim().length > 0)
    .map((b) => `${b.heading}\n\n${b.content.trim()}`);

  return nonEmpty.join('\n\n');
}

export function hasAnySectionContent(sections?: SkillSections): boolean {
  if (!sections) return false;
  return Object.values(sections).some((v) => v.trim().length > 0);
}

/* -------------------------------------------------------------------------- */
/* Dependency Graph & Circular Dependency Detection                           */
/* -------------------------------------------------------------------------- */

export interface CycleCheckResult {
  circular: boolean;
  cyclePath: string[];
}

/**
 * Checks whether adding edge `sourceSkillId -> targetDependencyId` would create a cycle.
 * Returns the exact cycle path if circular.
 */
export function detectCircularDependency(
  existingEdges: SkillDependencyRecord[],
  sourceSkillId: string,
  targetDependencyId: string
): CycleCheckResult {
  if (sourceSkillId === targetDependencyId) {
    return { circular: true, cyclePath: [sourceSkillId, targetDependencyId] };
  }

  const adj = new Map<string, string[]>();
  for (const edge of existingEdges) {
    const list = adj.get(edge.skillId) ?? [];
    list.push(edge.dependsOnSkillId);
    adj.set(edge.skillId, list);
  }

  // DFS from targetDependencyId searching for sourceSkillId
  const visited = new Set<string>();
  const path: string[] = [];

  function dfs(node: string): boolean {
    if (node === sourceSkillId) {
      path.push(node);
      return true;
    }
    if (visited.has(node)) return false;
    visited.add(node);
    path.push(node);

    const neighbors = adj.get(node) ?? [];
    for (const next of neighbors) {
      if (dfs(next)) return true;
    }
    path.pop();
    return false;
  }

  if (dfs(targetDependencyId)) {
    return { circular: true, cyclePath: [sourceSkillId, ...path] };
  }
  return { circular: false, cyclePath: [] };
}

export interface DependencyChainResult {
  orderedIds: string[];
  missingIds: string[];
  cycleDetected: boolean;
}

/**
 * Resolves transitive prerequisites in topological order (deepest prerequisites first).
 */
export function resolveDependencyChain(
  edges: SkillDependencyRecord[],
  skillId: string,
  knownSkillIds?: Set<string>
): DependencyChainResult {
  const adj = new Map<string, string[]>();
  for (const edge of edges) {
    const list = adj.get(edge.skillId) ?? [];
    list.push(edge.dependsOnSkillId);
    adj.set(edge.skillId, list);
  }

  const visiting = new Set<string>();
  const visited = new Set<string>();
  const missingIds = new Set<string>();
  const orderedIds: string[] = [];
  let cycleDetected = false;

  function visit(node: string): void {
    if (visiting.has(node)) {
      cycleDetected = true;
      return;
    }
    if (visited.has(node)) return;
    visiting.add(node);

    const deps = adj.get(node) ?? [];
    for (const dep of deps) {
      if (knownSkillIds && !knownSkillIds.has(dep)) {
        missingIds.add(dep);
        continue;
      }
      visit(dep);
    }

    visiting.delete(node);
    visited.add(node);
    if (node !== skillId) {
      orderedIds.push(node);
    }
  }

  visit(skillId);

  return {
    orderedIds,
    missingIds: Array.from(missingIds),
    cycleDetected,
  };
}

export function getDependencyWarnings(
  skillId: string,
  edges: SkillDependencyRecord[],
  allSkills: SkillRecord[]
): string[] {
  const skillMap = new Map(allSkills.map((s) => [s.id, s]));
  const warnings: string[] = [];
  const chain = resolveDependencyChain(edges, skillId, new Set(skillMap.keys()));

  if (chain.cycleDetected) {
    warnings.push('Circular dependency detected in this skill graph. Remove the looping reference.');
  }
  for (const missingId of chain.missingIds) {
    warnings.push(`Missing dependency skill ID: "${missingId}".`);
  }
  for (const depId of chain.orderedIds) {
    const depSkill = skillMap.get(depId);
    if (!depSkill) continue;
    const status = getEffectiveSkillStatus(depSkill);
    if (status === 'disabled') {
      warnings.push(`Dependency "${depSkill.name}" is currently Disabled.`);
    } else if (status === 'draft') {
      warnings.push(`Dependency "${depSkill.name}" is still in Draft status.`);
    }
  }
  return warnings;
}

/* -------------------------------------------------------------------------- */
/* Local Skill Execution Simulator (No AI APIs, No Code Execution)            */
/* -------------------------------------------------------------------------- */

export interface RequiredInputField {
  key: string;
  label: string;
  optional: boolean;
}

/**
 * Extracts structured input field specifications from a Skill's "Required Inputs" section.
 * Lines like "- Period: Target Islamic century" or "1. City (optional)" become field descriptors.
 */
export function extractRequiredInputFields(requiredInputsText: string): RequiredInputField[] {
  const lines = requiredInputsText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^#{1,3}\s/.test(l));

  const fields: RequiredInputField[] = [];
  const seen = new Set<string>();

  for (const line of lines) {
    const cleaned = line.replace(/^([-*•]|\d+[.)])\s*/, '').trim();
    if (!cleaned) continue;
    const optional = /\(optional\)/i.test(cleaned);
    const labelPart = cleaned.split(':')[0].replace(/\*\*/g, '').replace(/\(optional\)/i, '').trim();
    const label = labelPart.length > 0 && labelPart.length <= 80 ? labelPart : cleaned.slice(0, 60);
    const key = label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || `field_${fields.length + 1}`;
    if (!seen.has(key)) {
      seen.add(key);
      fields.push({ key, label, optional });
    }
  }

  return fields;
}

export interface SimulationResult {
  skillId: string;
  skillVersion: string;
  requiredFields: RequiredInputField[];
  missingFields: string[];
  warnings: string[];
  resolvedDependencies: Array<{ id: string; name: string; version: string; status: SkillStatus }>;
  expectedOutputStructure: string;
  generatedPackage: string;
}

/**
 * Deterministically builds a validated instruction package locally.
 * Does NOT call any AI model or execute any imported Skill code.
 */
export function simulateSkillExecution(
  skill: SkillRecord,
  input: {
    sampleInput: string;
    fieldValues: Record<string, string>;
  },
  allEdges: SkillDependencyRecord[],
  allSkills: SkillRecord[]
): SimulationResult {
  const sections = skill.sections ?? parseSectionsFromMarkdown(skill.markdownContent);
  const requiredFields = extractRequiredInputFields(sections.requiredInputs);
  const missingFields: string[] = [];

  for (const field of requiredFields) {
    if (field.optional) continue;
    const val = (input.fieldValues[field.key] ?? '').trim();
    if (!val) {
      missingFields.push(field.label);
    }
  }

  if (requiredFields.length === 0 && !input.sampleInput.trim()) {
    missingFields.push('Sample Input');
  }

  const skillMap = new Map(allSkills.map((s) => [s.id, s]));
  const chain = resolveDependencyChain(allEdges, skill.id, new Set(skillMap.keys()));
  const warnings = getDependencyWarnings(skill.id, allEdges, allSkills);

  if (missingFields.length > 0) {
    warnings.push(`Missing ${missingFields.length} required input(s): ${missingFields.join(', ')}.`);
  }

  const resolvedDependencies = chain.orderedIds
    .map((id) => skillMap.get(id))
    .filter((s): s is SkillRecord => Boolean(s))
    .map((s) => ({
      id: s.id,
      name: s.name,
      version: s.version,
      status: getEffectiveSkillStatus(s),
    }));

  const expectedOutputStructure =
    sections.outputFormat.trim() ||
    'No explicit # Output Format section defined. Consider adding one in the Skill Editor.';

  const status = getEffectiveSkillStatus(skill);
  const packageLines: string[] = [
    '# HIWS Local Instruction Package (Simulation Only)',
    '',
    '> Notice: Generated locally for inspection and input validation. No AI model was invoked and no imported Skill code was executed.',
    '',
    '## Skill Metadata',
    `- **Name:** ${skill.name}`,
    `- **ID:** ${skill.id}`,
    `- **Version:** ${skill.version}`,
    `- **Category:** ${skill.categoryId ?? 'historical-research'}`,
    `- **Status:** ${status}`,
    `- **Tags:** ${skill.tags.length > 0 ? skill.tags.join(', ') : 'none'}`,
    '',
  ];

  if (resolvedDependencies.length > 0) {
    packageLines.push('## Prerequisite Skills (Resolved Order)');
    for (const dep of resolvedDependencies) {
      packageLines.push(`- **${dep.name}** (\`${dep.id}\` v${dep.version}, status: ${dep.status})`);
    }
    packageLines.push('');
  }

  packageLines.push('## Provided Inputs');
  if (requiredFields.length > 0) {
    for (const field of requiredFields) {
      const rawVal = (input.fieldValues[field.key] ?? '').trim();
      packageLines.push(`- **${field.label}:** ${rawVal || (field.optional ? '_[not provided — optional]_' : '_[MISSING REQUIRED INPUT]_')}`);
    }
  }
  if (input.sampleInput.trim()) {
    packageLines.push('', '**Free-form Sample Input:**', input.sampleInput.trim());
  }
  packageLines.push('');

  if (warnings.length > 0) {
    packageLines.push('## Validation Warnings');
    for (const w of warnings) {
      packageLines.push(`- ${w}`);
    }
    packageLines.push('');
  }

  const sectionBlocks: Array<[string, string]> = [
    ['Role & Expertise', sections.roleAndExpertise],
    ['Primary Objective', sections.primaryObjective],
    ['Step-by-Step Workflow', sections.stepByStepWorkflow],
    ['Rules & Constraints', sections.rulesAndConstraints],
    ['Research Requirements', sections.researchRequirements],
    ['Expected Output Format', expectedOutputStructure],
    ['Quality Checklist', sections.qualityChecklist],
    ['Failure Handling', sections.failureHandling],
  ];

  for (const [heading, content] of sectionBlocks) {
    if (content.trim()) {
      packageLines.push(`## ${heading}`, content.trim(), '');
    }
  }

  return {
    skillId: skill.id,
    skillVersion: skill.version,
    requiredFields,
    missingFields,
    warnings,
    resolvedDependencies,
    expectedOutputStructure,
    generatedPackage: packageLines.join('\n').trim(),
  };
}
