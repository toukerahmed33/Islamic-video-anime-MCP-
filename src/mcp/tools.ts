import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { parseSkillMarkdown } from '../services/skillMarkdown';
import { PACKAGED_CITIES, PACKAGED_PERIODS } from './knowledge';

export function registerHiwsTools(server: McpServer): void {
  server.registerTool(
    'list_historical_periods',
    {
      description:
        'List the 8 packaged historical periods in HIWS with date ranges and architectural guardrails. Uses built-in server knowledge (does not read browser IndexedDB).',
      inputSchema: {
        query: z.string().max(120).optional().describe('Optional keyword filter by period name or summary'),
      },
    },
    async ({ query }) => {
      const normalized = (query ?? '').trim().toLowerCase();
      const filtered = normalized
        ? PACKAGED_PERIODS.filter(
            (p) =>
              p.name.toLowerCase().includes(normalized) ||
              p.summary.toLowerCase().includes(normalized) ||
              p.dateRange.toLowerCase().includes(normalized)
          )
        : PACKAGED_PERIODS;

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                source: 'hiws-packaged-knowledge',
                note: 'Built-in server reference only. User-created records live in browser IndexedDB.',
                count: filtered.length,
                periods: filtered,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  server.registerTool(
    'get_city_profile',
    {
      description:
        'Retrieve a packaged historical city profile by slug or city name (period-specific, never mixing centuries).',
      inputSchema: {
        identifier: z
          .string()
          .trim()
          .min(2)
          .max(80)
          .describe('City slug or name, e.g. cordoba-10c, baghdad, damascus-umayyad'),
      },
    },
    async ({ identifier }) => {
      const q = identifier.toLowerCase();
      const match = PACKAGED_CITIES.find(
        (c) => c.slug.toLowerCase() === q || c.name.toLowerCase() === q || c.slug.toLowerCase().includes(q)
      );

      if (!match) {
        return {
          isError: true,
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                error: `No packaged city profile matched "${identifier}".`,
                availableSlugs: PACKAGED_CITIES.map((c) => c.slug),
              }),
            },
          ],
        };
      }

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                source: 'hiws-packaged-knowledge',
                city: match,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  server.registerTool(
    'validate_skill_frontmatter',
    {
      description:
        'Validate an Agent Skills SKILL.md document against HIWS YAML frontmatter structure rules using Zod 4.',
      inputSchema: {
        markdown: z
          .string()
          .min(1)
          .max(200_000)
          .describe('Full raw contents of a SKILL.md file including YAML frontmatter'),
      },
    },
    async ({ markdown }) => {
      const result = parseSkillMarkdown(markdown);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                valid: result.valid,
                errors: result.errors,
                frontmatter: result.frontmatter,
                bodyLength: result.body.length,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  server.registerTool(
    'build_scene_spec_outline',
    {
      description:
        'Generate a structured historical scene specification outline (2.5D parallax, documentary, or 3D) with built-in anachronism and respectful representation guardrails.',
      inputSchema: {
        title: z.string().trim().min(3).max(160),
        period: z.string().trim().min(2).max(120),
        citySlug: z.string().trim().min(2).max(80).optional(),
        sceneType: z.enum([
          '2.5D Parallax',
          'Photorealistic 3D',
          'Historical City',
          'Marketplace',
          'Desert Caravan',
          'Traditional House',
          'Educational Gathering',
          'Workshop',
          'Agricultural Scene',
          'Historical Documentary',
        ]),
        durationSeconds: z.number().int().min(3).max(180).default(10),
      },
    },
    async ({ title, period, citySlug, sceneType, durationSeconds }) => {
      const city = citySlug
        ? PACKAGED_CITIES.find((c) => c.slug.toLowerCase() === citySlug.toLowerCase())
        : undefined;
      const periodRef = PACKAGED_PERIODS.find(
        (p) => p.name.toLowerCase() === period.toLowerCase() || p.id === period.toLowerCase()
      );

      const outline = {
        title,
        sceneType,
        period,
        duration: `00:${String(durationSeconds).padStart(2, '0')}`,
        location: city ? `${city.name} (${city.period})` : 'Specify exact city or region',
        historicalStatus: city ? (city.confidenceLevel === 'High' ? 'Archaeological Evidence' : 'Scholarly Interpretation') : 'Unverified',
        guardrails: [
          periodRef?.architecturalGuardrails ?? 'Verify century-specific architecture before locking assets.',
          'Never visually depict Prophet Muhammad ﷺ and never attribute fictional quotations to him.',
          'Label speculative visual details explicitly as Artistic Reconstruction.',
        ],
        layers: {
          environment: city?.architecture ?? 'Define verified masonry, terrain, and natural vegetation.',
          characters: 'Use anonymous period-appropriate archetypes only.',
          camera: sceneType === '2.5D Parallax' ? 'Slow lateral dolly (3-6% scale drift).' : 'Measured documentary establishing or static plate.',
          lighting: 'Contrast soft natural skylight with practical oil-lamp or golden-hour key light.',
          audio: 'Narration-first bed: subtle ambient environment, restrained foley, no anachronistic modern sound.',
        },
        sourceBoundary: 'Generated from HIWS packaged server knowledge; save into browser IndexedDB via Scene Templates.',
      };

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(outline, null, 2),
          },
        ],
      };
    }
  );
}
