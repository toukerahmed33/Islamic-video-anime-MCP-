import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import { skillFrontmatterSchema } from '../validators/schemas';
import { getEffectiveSkillStatus, inferCategoryFromTags, sanitizeImportedText } from './skillsEngine';
import type { SkillRecord, SkillStatus } from '../types/models';

export interface ParsedSkillDocument {
  valid: boolean;
  errors: string[];
  frontmatter: {
    name?: string;
    description?: string;
    version?: string;
    category?: string;
    status?: SkillStatus;
    tags?: string[];
    license?: string;
    compatibility?: string;
  };
  body: string;
}

const FRONTMATTER_REGEX = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n([\s\S]*))?$/;

export function slugifyId(input: string): string {
  const cleaned = sanitizeImportedText(input)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || 'untitled-skill';
}

export function bumpPatchVersion(version: string): string {
  const match = version.trim().match(/^(\d+)\.(\d+)\.(\d+)/);
  if (!match) return '1.0.1';
  const major = Number(match[1]);
  const minor = Number(match[2]);
  const patch = Number(match[3]) + 1;
  return `${major}.${minor}.${patch}`;
}

export function parseSkillMarkdown(rawMarkdown: string): ParsedSkillDocument {
  const normalized = rawMarkdown.replace(/^\uFEFF/, '');
  const match = normalized.match(FRONTMATTER_REGEX);
  if (!match) {
    return {
      valid: false,
      errors: [
        'Missing YAML frontmatter block delimited by --- lines at the top of SKILL.md.',
      ],
      frontmatter: {},
      body: normalized.trim(),
    };
  }

  let rawFrontmatter: unknown;
  try {
    rawFrontmatter = parseYaml(match[1]);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid YAML syntax';
    return {
      valid: false,
      errors: [`YAML frontmatter parse error: ${message}`],
      frontmatter: {},
      body: (match[2] ?? '').trim(),
    };
  }

  if (!rawFrontmatter || typeof rawFrontmatter !== 'object' || Array.isArray(rawFrontmatter)) {
    return {
      valid: false,
      errors: ['YAML frontmatter must be a key-value mapping object.'],
      frontmatter: {},
      body: (match[2] ?? '').trim(),
    };
  }

  // Sanitize string metadata fields before schema validation (preserving original body content)
  const sanitizedInput: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rawFrontmatter as Record<string, unknown>)) {
    if (typeof value === 'string') {
      sanitizedInput[key] = sanitizeImportedText(value);
    } else if (Array.isArray(value)) {
      sanitizedInput[key] = value.map((item) =>
        typeof item === 'string' ? sanitizeImportedText(item) : item
      );
    } else {
      sanitizedInput[key] = value;
    }
  }

  const parsed = skillFrontmatterSchema.safeParse(sanitizedInput);
  const body = (match[2] ?? '').trim();

  if (!parsed.success) {
    return {
      valid: false,
      errors: parsed.error.issues.map((issue) => {
        const path = issue.path.length > 0 ? issue.path.join('.') : 'frontmatter';
        return `${path}: ${issue.message}`;
      }),
      frontmatter: sanitizedInput as ParsedSkillDocument['frontmatter'],
      body,
    };
  }

  if (!body) {
    return {
      valid: false,
      errors: ['Markdown body below frontmatter cannot be empty.'],
      frontmatter: parsed.data,
      body: '',
    };
  }

  return {
    valid: true,
    errors: [],
    frontmatter: parsed.data,
    body,
  };
}

export function buildSkillMarkdown(input: {
  id: string;
  description: string;
  version: string;
  category?: string;
  status?: SkillStatus;
  tags: string[];
  body: string;
}): string {
  const headerObj: Record<string, unknown> = {
    name: slugifyId(input.id),
    description: sanitizeImportedText(input.description),
    version: input.version.trim(),
    category: input.category ? slugifyId(input.category) : inferCategoryFromTags(input.tags),
  };
  if (input.status) {
    headerObj.status = input.status;
  }
  if (input.tags.length > 0) {
    headerObj.tags = input.tags.map((t) => sanitizeImportedText(t)).filter(Boolean);
  }
  const yamlText = stringifyYaml(headerObj).trim();
  const cleanBody = input.body.trim();
  return `---\n${yamlText}\n---\n\n${cleanBody}\n`;
}

export function extractMarkdownBody(rawMarkdown: string): string {
  const match = rawMarkdown.replace(/^\uFEFF/, '').match(FRONTMATTER_REGEX);
  return match ? (match[2] ?? '').trim() : rawMarkdown.trim();
}

export function skillToExportFilename(skill: Pick<SkillRecord, 'id' | 'version'>): string {
  return `${slugifyId(skill.id)}-v${skill.version}-SKILL.md`;
}

export async function exportSkillsZip(skills: SkillRecord[]): Promise<Blob> {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();

  const manifest = {
    format: 'hiws-skill-package',
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    count: skills.length,
    skills: skills.map((s) => ({
      id: s.id,
      name: s.name,
      version: s.version,
      description: s.description,
      category: s.categoryId ?? inferCategoryFromTags(s.tags),
      status: getEffectiveSkillStatus(s),
      tags: s.tags,
      enabled: s.enabled,
      path: `${slugifyId(s.id)}/SKILL.md`,
    })),
  };

  zip.file('manifest.json', JSON.stringify(manifest, null, 2));

  for (const skill of skills) {
    const folder = slugifyId(skill.id);
    zip.file(`${folder}/SKILL.md`, skill.markdownContent);
  }

  return zip.generateAsync({ type: 'blob' });
}

export function triggerFileDownload(content: string | Blob, filename: string, mimeType: string): void {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
