import { ResourceTemplate, type McpServer } from '@modelcontextprotocol/server';
import {
  PACKAGED_CITIES,
  PACKAGED_INTEGRITY_GUIDELINES,
  PACKAGED_PERIODS,
} from './knowledge';

export function registerHiwsResources(server: McpServer): void {
  server.registerResource(
    'historical-periods',
    'hiws://periods',
    {
      title: 'HIWS Packaged Historical Periods',
      description: 'JSON list of the 8 core Islamic historical periods and architectural guardrails.',
      mimeType: 'application/json',
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'application/json',
          text: JSON.stringify(
            {
              source: 'hiws-packaged-knowledge',
              periods: PACKAGED_PERIODS,
            },
            null,
            2
          ),
        },
      ],
    })
  );

  server.registerResource(
    'historical-integrity-guidelines',
    'hiws://guidelines/historical-integrity',
    {
      title: 'HIWS Historical Integrity Guidelines',
      description: 'Respectful representation, period separation, and source honesty rules.',
      mimeType: 'text/markdown',
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'text/markdown',
          text: PACKAGED_INTEGRITY_GUIDELINES,
        },
      ],
    })
  );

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
      title: 'HIWS Packaged City Profile',
      description: 'Period-separated architectural and urban reference profile for a city slug.',
      mimeType: 'application/json',
    },
    async (uri, variables) => {
      const slug = String(variables.slug ?? '').toLowerCase();
      const city = PACKAGED_CITIES.find((c) => c.slug.toLowerCase() === slug);
      if (!city) {
        return {
          contents: [
            {
              uri: uri.href,
              mimeType: 'application/json',
              text: JSON.stringify({
                error: `Unknown city slug "${slug}".`,
                availableSlugs: PACKAGED_CITIES.map((c) => c.slug),
              }),
            },
          ],
        };
      }

      return {
        contents: [
          {
            uri: uri.href,
            mimeType: 'application/json',
            text: JSON.stringify(
              {
                source: 'hiws-packaged-knowledge',
                city,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );
}
