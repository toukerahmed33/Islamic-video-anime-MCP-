import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

export function registerHiwsPrompts(server: McpServer): void {
  server.registerPrompt(
    'historical-scene-brief',
    {
      title: 'Historical Scene Brief',
      description: 'Draft a historically separated cinematic scene specification brief without inventing citations.',
      argsSchema: {
        period: z.string().min(2).describe('Exact historical period, e.g. Abbasid Caliphate'),
        city: z.string().min(2).describe('City or region, e.g. Early Abbasid Baghdad'),
        subject: z.string().min(3).describe('Scene subject or everyday activity'),
      },
    },
    async ({ period, city, subject }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Prepare a structured Historical Islamic World Studio (HIWS) scene brief.

Target Period: ${period}
City / Region: ${city}
Subject: ${subject}

Requirements:
1. Keep architecture, textiles, props, and urban layout strictly anchored to ${period}—do not mix centuries.
2. Never visually depict Prophet Muhammad ﷺ and never compose fictional quotations attributed to him.
3. Explicitly label each detail as Archaeological Evidence, Historical Chronicle, Scholarly Interpretation, or Artistic Reconstruction.
4. Provide Camera, Lighting, Animation (2.5D/3D planning), Audio Layering, and Known Limitations sections.
5. Do not fabricate bibliographic citations.`,
          },
        },
      ],
    })
  );

  server.registerPrompt(
    'period-accuracy-review',
    {
      title: 'Period Accuracy Review',
      description: 'Audit an existing scene specification for anachronisms and evidence transparency.',
      argsSchema: {
        targetPeriod: z.string().min(2),
        sceneDraft: z.string().min(10),
      },
    },
    async ({ targetPeriod, sceneDraft }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Audit the following scene draft against the target historical period: ${targetPeriod}.

Scene Draft:
${sceneDraft}

Identify:
- Any architectural, costume, lighting, or prop anachronisms.
- Any claims presented as consensus without cited evidence.
- Any violations of respectful representation rules.
Return concise, actionable corrections labeled by confidence level.`,
          },
        },
      ],
    })
  );
}
