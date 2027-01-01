import { ResourceTemplate, type McpServer } from '@modelcontextprotocol/server';
import {
  PACKAGED_ABOUT,
  PACKAGED_ARCHITECTURE,
  PACKAGED_AUDIO_TEMPLATES,
  PACKAGED_CAMERA_TEMPLATES,
  PACKAGED_CITIES,
  PACKAGED_CULTURE,
  PACKAGED_INTEGRITY_GUIDELINES,
  PACKAGED_ISLAMIC_VISUAL_SAFEGUARDS,
  PACKAGED_PERIODS,
  PACKAGED_SCENE_TEMPLATES,
  PACKAGED_SKILLS_CATALOG,
  PACKAGED_TIMELINE_EVENTS,
} from '../utils/packagedData';
import {
  DOCUMENTARY_SKILLS,
  findDocumentarySkill,
  renderDocumentarySkillMarkdown,
} from '../utils/documentarySkills';
import {
  MOVIELOOK_PLAN_AND_PROMPTS_MD,
  MOVIELOOK_SKILLS,
  findMovielookSkill,
  renderMovielookSkillMarkdown,
} from '../utils/movielookSkills';
import { PACKAGED_SKILLS } from '../utils/packagedSkills';

function jsonResource(uriHref: string, payload: unknown) {
  return {
    contents: [
      {
        uri: uriHref,
        mimeType: 'application/json',
        text: JSON.stringify(payload, null, 2),
      },
    ],
  };
}

function mdResource(uriHref: string, markdown: string) {
  return {
    contents: [
      {
        uri: uriHref,
        mimeType: 'text/markdown',
        text: markdown,
      },
    ],
  };
}

export function registerAllHiwsResources(server: McpServer): void {
  server.registerResource('about', 'hiws://about', { title: 'About HIWS MCP Server', description: 'Purpose, version, and local-storage boundary notice.', mimeType: 'application/json' }, async (uri) =>
    jsonResource(uri.href, PACKAGED_ABOUT)
  );

  server.registerResource('skills-catalog', 'hiws://skills/catalog', { title: 'HIWS Skills Catalog', description: 'Summary of built-in skill domains (user custom skills stay in browser IndexedDB).', mimeType: 'application/json' }, async (uri) =>
    jsonResource(uri.href, { classification: 'Built-in reference', note: 'User custom SKILL.md records live in browser IndexedDB.', skills: PACKAGED_SKILLS_CATALOG })
  );

  server.registerResource('history-periods', 'hiws://history/periods', { title: 'Historical Periods', description: '8 core Islamic historical periods with separation guardrails.', mimeType: 'application/json' }, async (uri) =>
    jsonResource(uri.href, { classification: 'Built-in reference', periods: PACKAGED_PERIODS })
  );

  server.registerResource('history-timelines', 'hiws://history/timelines', { title: 'Historical Timelines', description: 'Chronological reference milestones including approximate dates.', mimeType: 'application/json' }, async (uri) =>
    jsonResource(uri.href, { classification: 'Built-in reference', events: PACKAGED_TIMELINE_EVENTS })
  );

  server.registerResource('history-cities', 'hiws://history/cities', { title: 'Historical Cities', description: '7 period-separated city profiles.', mimeType: 'application/json' }, async (uri) =>
    jsonResource(uri.href, { classification: 'Built-in reference', cities: PACKAGED_CITIES })
  );

  server.registerResource('history-architecture', 'hiws://history/architecture', { title: 'Historical Architecture Notes', description: 'Century-locked materials, structural features, and guardrails.', mimeType: 'application/json' }, async (uri) =>
    jsonResource(uri.href, { classification: 'Built-in reference', architecture: PACKAGED_ARCHITECTURE })
  );

  server.registerResource('history-culture', 'hiws://history/culture', { title: 'Historical Culture Notes', description: 'Bookmen quarters, caravan trade, and waqf civic context.', mimeType: 'application/json' }, async (uri) =>
    jsonResource(uri.href, { classification: 'Built-in reference', culture: PACKAGED_CULTURE })
  );

  server.registerResource('production-scene-templates', 'hiws://production/scene-templates', { title: 'Scene Templates', description: 'Example 2.5D/documentary scene planning templates.', mimeType: 'application/json' }, async (uri) =>
    jsonResource(uri.href, { classification: 'Example template', templates: PACKAGED_SCENE_TEMPLATES })
  );

  server.registerResource('production-camera-templates', 'hiws://production/camera-templates', { title: 'Camera & Lens Templates', description: 'Optical focal length planning references (14mm–135mm).', mimeType: 'application/json' }, async (uri) =>
    jsonResource(uri.href, { classification: 'Example template', lenses: PACKAGED_CAMERA_TEMPLATES })
  );

  server.registerResource('production-audio-templates', 'hiws://production/audio-templates', { title: 'Audio Planning Templates', description: 'Voice-first mixing priority and foley guidance.', mimeType: 'application/json' }, async (uri) =>
    jsonResource(uri.href, { classification: 'Example template', audio: PACKAGED_AUDIO_TEMPLATES })
  );

  server.registerResource('quality-historical-rules', 'hiws://quality/historical-rules', { title: 'Historical Integrity Rules', description: 'Source honesty, period separation, and uncertainty charter.', mimeType: 'text/markdown' }, async (uri) =>
    mdResource(uri.href, PACKAGED_INTEGRITY_GUIDELINES)
  );

  server.registerResource('quality-islamic-safeguards', 'hiws://quality/islamic-visual-safeguards', { title: 'Islamic Visual Safeguards', description: 'Strict visual/textual safeguard rules including Prophet Muhammad ﷺ protections.', mimeType: 'text/markdown' }, async (uri) =>
    mdResource(uri.href, PACKAGED_ISLAMIC_VISUAL_SAFEGUARDS)
  );

  server.registerResource('movielook-plan', 'hiws://movielook/plan', { title: 'MovieLook Plan & 4 Prompts', description: 'MovieLook workflow plan, 20-skill overview, and 4 copy-ready prompts (Build, Smooth, Look, Bangla Reel Script).', mimeType: 'text/markdown' }, async (uri) =>
    mdResource(uri.href, MOVIELOOK_PLAN_AND_PROMPTS_MD)
  );

  // Backward-compatible legacy resource URIs
  server.registerResource('legacy-periods', 'hiws://periods', { title: 'Packaged Periods (Legacy URI)', description: 'Alias for hiws://history/periods.', mimeType: 'application/json' }, async (uri) =>
    jsonResource(uri.href, { classification: 'Built-in reference', periods: PACKAGED_PERIODS })
  );
  server.registerResource('legacy-guidelines', 'hiws://guidelines/historical-integrity', { title: 'Integrity Guidelines (Legacy URI)', description: 'Alias for hiws://quality/historical-rules.', mimeType: 'text/markdown' }, async (uri) =>
    mdResource(uri.href, PACKAGED_INTEGRITY_GUIDELINES)
  );

  // Dynamic city template resource
  const cityTemplate = new ResourceTemplate('hiws://cities/{slug}', {
    list: async () => ({
      resources: PACKAGED_CITIES.map((city) => ({
        uri: `hiws://cities/${city.slug}`,
        name: `${city.name} (${city.period})`,
        mimeType: 'application/json',
      })),
    }),
  });

  server.registerResource(
    'packaged-city-profile',
    cityTemplate,
    {
      title: 'Packaged City Profile Template',
      description: 'Period-separated city reference profile by slug.',
      mimeType: 'application/json',
    },
    async (uri, variables) => {
      const slug = String(variables.slug ?? '').toLowerCase();
      const city = PACKAGED_CITIES.find((c) => c.slug.toLowerCase() === slug);
      if (!city) {
        return jsonResource(uri.href, {
          error: `Unsupported or unknown city slug "${slug}".`,
          availableSlugs: PACKAGED_CITIES.map((c) => c.slug),
        });
      }
      return jsonResource(uri.href, { classification: city.classification, city });
    }
  );

  // Dynamic SKILL.md export resource template (19 documentary + 21 MovieLook + 10 core skills = 50 total)
  const skillTemplate = new ResourceTemplate('hiws://skills/{id}', {
    list: async () => ({
      resources: [
        ...DOCUMENTARY_SKILLS.map((s) => ({
          uri: `hiws://skills/${s.id}`,
          name: `${s.name} (Documentary SKILL.md)`,
          mimeType: 'text/markdown',
        })),
        ...MOVIELOOK_SKILLS.map((s) => ({
          uri: `hiws://skills/${s.id}`,
          name: `${s.name} (MovieLook Vocabulary SKILL.md)`,
          mimeType: 'text/markdown',
        })),
        ...PACKAGED_SKILLS.map((s) => ({
          uri: `hiws://skills/${s.id}`,
          name: `${s.name} (Core SKILL.md)`,
          mimeType: 'text/markdown',
        })),
      ],
    }),
  });

  server.registerResource(
    'packaged-skill-markdown',
    skillTemplate,
    {
      title: 'Exportable SKILL.md Template',
      description: 'Retrieve any of the 50 packaged HIWS skills (10 core + 19 documentary + 21 MovieLook) in exportable SKILL.md format with YAML frontmatter.',
      mimeType: 'text/markdown',
    },
    async (uri, variables) => {
      const id = String(variables.id ?? '').trim().toLowerCase();
      const docSkill = findDocumentarySkill(id);
      if (docSkill) {
        return mdResource(uri.href, renderDocumentarySkillMarkdown(docSkill));
      }
      const movielookSkill = findMovielookSkill(id);
      if (movielookSkill) {
        return mdResource(uri.href, renderMovielookSkillMarkdown(movielookSkill));
      }
      const coreSkill = PACKAGED_SKILLS.find((s) => s.id.toLowerCase() === id);
      if (coreSkill) {
        const coreMd = [
          '---',
          `name: ${coreSkill.id}`,
          `title: "${coreSkill.name}"`,
          `description: "${coreSkill.description.replace(/"/g, '\\"')}"`,
          `version: ${coreSkill.version}`,
          `category: "${coreSkill.categoryId}"`,
          `status: ${coreSkill.status}`,
          `tags: [${coreSkill.tags.map((t) => `"${t}"`).join(', ')}]`,
          `dependencies: [${coreSkill.dependencies.map((d) => `"${d}"`).join(', ')}]`,
          '---',
          '',
          `# ${coreSkill.name}`,
          '',
          '## Role & Expertise',
          coreSkill.sections.roleAndExpertise,
          '',
          '## Primary Objective',
          coreSkill.sections.primaryObjective,
          '',
          '## Required Inputs',
          coreSkill.sections.requiredInputs,
          '',
          '## Step-by-Step Workflow',
          coreSkill.sections.stepByStepWorkflow,
          '',
          '## Rules & Constraints',
          coreSkill.sections.rulesAndConstraints,
          '',
          '## Research Requirements',
          coreSkill.sections.researchRequirements,
          '',
          '## Output Format',
          coreSkill.sections.outputFormat,
          '',
          '## Quality Checklist',
          coreSkill.sections.qualityChecklist,
          '',
          '## Failure Handling',
          coreSkill.sections.failureHandling,
          '',
        ].join('\n');
        return mdResource(uri.href, coreMd);
      }
      return jsonResource(uri.href, {
        error: `Unknown skill ID "${id}".`,
        availableDocumentarySkills: DOCUMENTARY_SKILLS.map((s) => s.id),
        availableMovielookSkills: MOVIELOOK_SKILLS.map((s) => s.id),
        availableCoreSkills: PACKAGED_SKILLS.map((s) => s.id),
      });
    }
  );
}
