import type { McpServer } from '@modelcontextprotocol/server';
import { createCharacterProfileInput, createEnvironmentProfileInput } from '../schemas/index';
import { PACKAGED_PERIODS } from '../utils/packagedData';
import {
  STORAGE_BOUNDARY_NOTICE,
  checkIslamicAndHistoricalSafeguards,
  formatToolError,
  formatToolJson,
  sanitizeText,
} from '../utils/safeguards';

export function registerVisualTools(server: McpServer): void {
  // 6. create_character_profile
  server.registerTool(
    'create_character_profile',
    {
      description:
        'Generate a structured historical character design specification, consistency rules, and visual prompt draft. Strictly blocks depictions or fabricated quotes of Prophet Muhammad ﷺ.',
      inputSchema: createCharacterProfileInput,
    },
    async ({ character_details, historical_context, appearance_constraints, costume_details, reference_data, context }) => {
      const combined = `${character_details}\n${historical_context}\n${appearance_constraints ?? ''}\n${costume_details}\n${reference_data ?? ''}`;
      const safeguard = checkIslamicAndHistoricalSafeguards(combined);
      if (safeguard.blocked) {
        return formatToolError(safeguard.blockReason ?? 'Blocked by HIWS Islamic Visual Safeguard.');
      }

      const periodRef = PACKAGED_PERIODS.find((p) =>
        historical_context.toLowerCase().includes(p.name.toLowerCase()) ||
        historical_context.toLowerCase().includes(p.id)
      );

      const profile = {
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        classification: reference_data ? 'User-supplied data + Built-in guardrails' : 'Artistic Reconstruction (verify sources)',
        characterSummary: sanitizeText(character_details, 2_000),
        historicalContext: sanitizeText(historical_context, 1_000),
        appearanceConstraints: sanitizeText(appearance_constraints ?? 'Anonymous historically plausible craftsperson/scholar archetype; no modern grooming or synthetic fabrics.', 1_500),
        costumeSpecification: sanitizeText(costume_details, 1_500),
        suppliedReferenceData: reference_data ? sanitizeText(reference_data, 2_000) : 'None supplied — mark reconstruction uncertainty explicitly.',
        consistencyRules: [
          'Maintain stable silhouette, garment layering, and matte earth-toned palette across all scenes.',
          'Document any costume variation (indoor vs travel vs weather) before updating shots.',
          periodRef?.architecturalGuardrails ?? 'Keep textiles, dyes, and footwear locked to the exact century and region.',
          'Never visually depict Prophet Muhammad ﷺ and never attribute fictional quotations to him.',
        ],
        visualPrompt: [
          `Subject: ${sanitizeText(character_details, 600)}`,
          `Historical Context: ${sanitizeText(historical_context, 300)}`,
          `Costume & Materials: ${sanitizeText(costume_details, 500)} (matte woven natural fibers, historically restrained dyes)`,
          `Appearance Constraints: ${sanitizeText(appearance_constraints ?? 'Natural weathered skin, calm restrained posture', 400)}`,
          context?.productionPreferences ? `Production Style: ${sanitizeText(context.productionPreferences, 300)}` : 'Style: Grounded historical documentary / 2.5D planning specification',
          'Negative Constraints: No neon colors, no synthetic fabrics, no wristwatches, no modern eyewear, no anachronistic armor or crowns. No visual depiction of Prophet Muhammad ﷺ.',
        ].join('\n'),
        warnings: safeguard.warnings,
      };

      return formatToolJson(profile);
    }
  );

  // 7. create_environment_profile
  server.registerTool(
    'create_environment_profile',
    {
      description:
        'Generate a structured historical environment profile, accuracy notes, and visual prompt specification anchored to a specific period and geography.',
      inputSchema: createEnvironmentProfileInput,
    },
    async ({ location, period, geography, architecture, environment_details, evidence_references, context }) => {
      const combined = `${location}\n${period}\n${geography}\n${architecture}\n${environment_details ?? ''}`;
      const safeguard = checkIslamicAndHistoricalSafeguards(combined);
      if (safeguard.blocked) {
        return formatToolError(safeguard.blockReason ?? 'Blocked by HIWS safeguard.');
      }

      const periodRef = PACKAGED_PERIODS.find(
        (p) => period.toLowerCase().includes(p.name.toLowerCase()) || period.toLowerCase().includes(p.id)
      );

      const accuracyNotes = [
        periodRef?.architecturalGuardrails ?? `Verify ${period} regional building materials and roof structures before finalizing art.`,
        evidence_references
          ? `User-supplied evidence: ${sanitizeText(evidence_references, 600)}`
          : 'No evidence references supplied — mark elevation and street layout as Artistic Reconstruction.',
        ...safeguard.warnings,
      ];

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        classification: evidence_references ? 'User-supplied data + Built-in guardrails' : 'Unverified material / Artistic Reconstruction',
        environmentProfile: {
          location: sanitizeText(location, 200),
          period: sanitizeText(period, 140),
          geography: sanitizeText(geography, 1_500),
          architecture: sanitizeText(architecture, 2_000),
          details: sanitizeText(environment_details ?? 'Natural period ground cover, weathered masonry, human-scaled passageways.', 2_000),
          evidenceReferences: sanitizeText(evidence_references ?? 'None supplied', 1_500),
        },
        historicalAccuracyNotes: accuracyNotes,
        visualPrompt: [
          `Location & Period: ${sanitizeText(location, 180)} — ${sanitizeText(period, 120)}`,
          `Geography & Climate: ${sanitizeText(geography, 500)}`,
          `Architecture & Materials: ${sanitizeText(architecture, 600)}`,
          `Atmosphere & Everyday Detail: ${sanitizeText(environment_details ?? 'Natural golden-hour dust haze, shaded alcoves, authentic handmade vessels and textiles', 500)}`,
          context?.environmentBible ? `Continuity Context: ${sanitizeText(context.environmentBible, 400)}` : 'Lighting: Natural daylight/courtyard bounce light; oil lamps strictly for dusk/night interiors.',
          'Negative Constraints: No asphalt, no electrical wires, no glass curtain walls, no plastic containers, no modern signage, no mixed-century architectural styles.',
        ].join('\n'),
      });
    }
  );
}
