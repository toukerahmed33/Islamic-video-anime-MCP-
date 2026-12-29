import type { McpServer } from '@modelcontextprotocol/server';
import {
  getCityProfileInput,
  getHistoricalTimelineInput,
  getPeriodProfileInput,
  searchKnowledgeLibraryInput,
  verifyHistoricalClaimInput,
} from '../schemas/index';
import {
  PACKAGED_ARCHITECTURE,
  PACKAGED_CITIES,
  PACKAGED_CULTURE,
  PACKAGED_PERIODS,
  PACKAGED_SCENE_TEMPLATES,
  PACKAGED_SKILLS_CATALOG,
  PACKAGED_TIMELINE_EVENTS,
} from '../utils/packagedData';
import {
  STORAGE_BOUNDARY_NOTICE,
  checkIslamicAndHistoricalSafeguards,
  formatToolError,
  formatToolJson,
  sanitizeText,
} from '../utils/safeguards';

export function registerHistoricalTools(server: McpServer): void {
  // 1. get_period_profile
  server.registerTool(
    'get_period_profile',
    {
      description:
        'Retrieve a period summary, date range, region, historical context, available references, and uncertainty notes from HIWS packaged knowledge.',
      inputSchema: getPeriodProfileInput,
    },
    async ({ period_id, period_name }) => {
      if (!period_id && !period_name) {
        return formatToolError('Provide either period_id or period_name.', {
          availablePeriodIds: PACKAGED_PERIODS.map((p) => p.id),
        });
      }
      const idQ = (period_id ?? '').toLowerCase();
      const nameQ = (period_name ?? '').toLowerCase();
      const match = PACKAGED_PERIODS.find(
        (p) =>
          (idQ && p.id.toLowerCase() === idQ) ||
          (nameQ && (p.name.toLowerCase() === nameQ || p.name.toLowerCase().includes(nameQ)))
      );

      if (!match) {
        return formatToolError(`No packaged historical period matched "${period_id ?? period_name}".`, {
          availablePeriodIds: PACKAGED_PERIODS.map((p) => p.id),
        });
      }

      return formatToolJson({
        source: match.classification,
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        period: match,
      });
    }
  );

  // 2. get_city_profile
  server.registerTool(
    'get_city_profile',
    {
      description:
        'Retrieve a period-separated historical city profile (geography, architecture, culture, available evidence) from HIWS packaged knowledge.',
      inputSchema: getCityProfileInput,
    },
    async ({ city_id, city_name, identifier, historical_period }) => {
      const effectiveId = city_id ?? identifier;
      if (!effectiveId && !city_name) {
        return formatToolError('Provide either city_id, city_name, or identifier.', {
          availableCityIds: PACKAGED_CITIES.map((c) => c.slug),
        });
      }
      const idQ = (effectiveId ?? '').toLowerCase();
      const nameQ = (city_name ?? identifier ?? '').toLowerCase();
      const periodQ = (historical_period ?? '').toLowerCase();

      const match = PACKAGED_CITIES.find((c) => {
        const idOk = idQ && (c.slug.toLowerCase() === idQ || c.slug.toLowerCase().includes(idQ));
        const nameOk = nameQ && (c.name.toLowerCase() === nameQ || c.name.toLowerCase().includes(nameQ));
        const periodOk = !periodQ || c.period.toLowerCase().includes(periodQ);
        return (idOk || nameOk) && periodOk;
      });

      if (!match) {
        return formatToolError(
          `No packaged city profile matched "${effectiveId ?? city_name}"${historical_period ? ` in period "${historical_period}"` : ''}.`,
          { availableCityIds: PACKAGED_CITIES.map((c) => c.slug) }
        );
      }

      return formatToolJson({
        source: match.classification,
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        city: match,
      });
    }
  );

  // 3. verify_historical_claim
  server.registerTool(
    'verify_historical_claim',
    {
      description:
        'Evaluate a historical claim strictly against explicitly provided supporting/contradicting evidence. Never fabricates sources or performs live web research.',
      inputSchema: verifyHistoricalClaimInput,
    },
    async ({ claim, supporting_sources, contradicting_sources, context }) => {
      const cleanClaim = sanitizeText(claim, 2_000);
      const safeguards = checkIslamicAndHistoricalSafeguards(cleanClaim);
      if (safeguards.blocked) {
        return formatToolError(safeguards.blockReason ?? 'Blocked by HIWS safeguard.', {
          verificationStatus: 'Blocked by Safeguard',
        });
      }

      const support = supporting_sources ?? [];
      const contradict = contradicting_sources ?? [];
      const contextClaims = context?.historicalClaims ?? [];

      let verificationStatus:
        | 'Unverified'
        | 'Insufficient Evidence'
        | 'Disputed'
        | 'Partially Supported (User-Supplied Sources)' = 'Unverified';
      const missingInformation: string[] = [];

      if (support.length === 0 && contradict.length === 0) {
        verificationStatus = 'Insufficient Evidence';
        missingInformation.push('No supporting or contradicting primary/academic sources were supplied.');
      } else if (support.length > 0 && contradict.length > 0) {
        verificationStatus = 'Disputed';
      } else if (support.length > 0) {
        verificationStatus = 'Partially Supported (User-Supplied Sources)';
        missingInformation.push('Independent verification against primary texts and peer-reviewed scholarship is still required; HIWS MCP does not conduct live research.');
      } else {
        verificationStatus = 'Disputed';
        missingInformation.push('Only contradicting references were provided; add primary context before concluding refutation.');
      }

      return formatToolJson({
        claimSummary: cleanClaim,
        evidenceProvided: {
          supportingCount: support.length,
          contradictingCount: contradict.length,
          suppliedContextClaimsCount: contextClaims.length,
        },
        supportingEvidence: support,
        contradictingEvidence: contradict,
        verificationStatus,
        missingInformation,
        confidenceLimitations:
          'HIWS MCP evaluates only explicitly supplied evidence without live research or source fabrication. Verify exact citations, editions, and hadith gradings externally.',
        safeguardWarnings: safeguards.warnings,
      });
    }
  );

  // 4. search_knowledge_library
  server.registerTool(
    'search_knowledge_library',
    {
      description:
        'Search HIWS built-in packaged server knowledge (and optional explicitly supplied user context). Does NOT search browser IndexedDB.',
      inputSchema: searchKnowledgeLibraryInput,
    },
    async ({ query, category, period, limit, context }) => {
      const q = query.toLowerCase();
      const periodQ = (period ?? '').toLowerCase();

      interface SearchHit {
        id: string;
        category: string;
        title: string;
        description: string;
        sourceReference: string;
        classification: string;
      }

      const pool: SearchHit[] = [];

      if (category === 'all' || category === 'periods') {
        for (const p of PACKAGED_PERIODS) {
          pool.push({
            id: p.id,
            category: 'periods',
            title: `${p.name} (${p.dateRange})`,
            description: `${p.summary} Guardrail: ${p.architecturalGuardrails}`,
            sourceReference: p.availableReferences.join('; '),
            classification: p.classification,
          });
        }
      }
      if (category === 'all' || category === 'cities') {
        for (const c of PACKAGED_CITIES) {
          pool.push({
            id: c.slug,
            category: 'cities',
            title: `${c.name} — ${c.period}`,
            description: `${c.geography} ${c.architecture} ${c.culture}`,
            sourceReference: c.knownSources,
            classification: c.classification,
          });
        }
      }
      if (category === 'all' || category === 'timeline') {
        for (const ev of PACKAGED_TIMELINE_EVENTS) {
          pool.push({
            id: ev.id,
            category: 'timeline',
            title: `${ev.dateText}: ${ev.title}`,
            description: `${ev.summary} (${ev.region}, ${ev.confidence})`,
            sourceReference: ev.relatedRecordIds.join(', '),
            classification: ev.classification,
          });
        }
      }
      if (category === 'all' || category === 'architecture') {
        for (const a of PACKAGED_ARCHITECTURE) {
          pool.push({
            id: a.id,
            category: 'architecture',
            title: `${a.typology} (${a.period})`,
            description: `${a.materials}. ${a.structuralFeatures}. Guardrail: ${a.guardrail}`,
            sourceReference: `hiws://history/architecture#${a.id}`,
            classification: a.classification,
          });
        }
      }
      if (category === 'all' || category === 'culture') {
        for (const cu of PACKAGED_CULTURE) {
          pool.push({
            id: cu.id,
            category: 'culture',
            title: `${cu.topic} (${cu.region})`,
            description: cu.description,
            sourceReference: cu.evidenceNote,
            classification: cu.classification,
          });
        }
      }
      if (category === 'all' || category === 'skills') {
        for (const sk of PACKAGED_SKILLS_CATALOG) {
          pool.push({
            id: sk.id,
            category: 'skills',
            title: sk.category,
            description: sk.summary,
            sourceReference: `hiws://skills/catalog#${sk.id}`,
            classification: 'Built-in reference',
          });
        }
      }
      if (category === 'all' || category === 'templates') {
        for (const t of PACKAGED_SCENE_TEMPLATES) {
          pool.push({
            id: t.id,
            category: 'templates',
            title: t.name,
            description: `${t.camera} Layers: ${t.layers.join(', ')}`,
            sourceReference: `hiws://production/scene-templates#${t.id}`,
            classification: t.classification,
          });
        }
      }

      // Optionally include user-supplied context notes (never claims browser IndexedDB access)
      if (context) {
        if (context.projectOverview) {
          pool.push({
            id: 'ctx-overview',
            category: 'user-context',
            title: 'Supplied Project Overview',
            description: context.projectOverview,
            sourceReference: 'Explicitly supplied in tool call',
            classification: 'User-supplied data',
          });
        }
        (context.historicalClaims ?? []).forEach((cl, idx) => {
          pool.push({
            id: `ctx-claim-${idx + 1}`,
            category: 'user-context',
            title: `Supplied Claim #${idx + 1}`,
            description: cl,
            sourceReference: 'Explicitly supplied in tool call',
            classification: 'User-supplied data',
          });
        });
      }

      const matches = pool
        .filter((item) => {
          const textOk = `${item.title} ${item.description} ${item.sourceReference}`.toLowerCase().includes(q);
          const periodOk = !periodQ || `${item.title} ${item.description}`.toLowerCase().includes(periodQ);
          return textOk && periodOk;
        })
        .slice(0, limit);

      return formatToolJson({
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        query,
        category,
        count: matches.length,
        matches,
      });
    }
  );

  // 5. get_historical_timeline
  server.registerTool(
    'get_historical_timeline',
    {
      description:
        'Return chronological packaged events for a historical period with optional region and year filters, preserving approximate/uncertain dates.',
      inputSchema: getHistoricalTimelineInput,
    },
    async ({ period, region, start_date, end_date }) => {
      const pQ = period.toLowerCase();
      const matchedPeriod = PACKAGED_PERIODS.find(
        (p) => p.id.toLowerCase() === pQ || p.name.toLowerCase().includes(pQ)
      );
      const targetPeriodId = matchedPeriod?.id;
      const rQ = (region ?? '').toLowerCase();

      const events = PACKAGED_TIMELINE_EVENTS.filter((ev) => {
        const periodOk = targetPeriodId
          ? ev.periodId === targetPeriodId || (targetPeriodId === 'islamic-golden-age' && ev.sortYear >= 750 && ev.sortYear <= 1300)
          : ev.periodId.includes(pQ);
        const regionOk = !rQ || ev.region.toLowerCase().includes(rQ);
        const startOk = start_date === undefined || ev.sortYear >= start_date;
        const endOk = end_date === undefined || ev.sortYear <= end_date;
        return periodOk && regionOk && startOk && endOk;
      }).sort((a, b) => a.sortYear - b.sortYear);

      return formatToolJson({
        source: 'Built-in reference',
        storageBoundary: STORAGE_BOUNDARY_NOTICE,
        periodRequested: period,
        resolvedPeriod: matchedPeriod?.name ?? 'Custom / Unmatched',
        count: events.length,
        events,
        uncertainDates: events.filter((e) => e.isApproximate).map((e) => ({ id: e.id, dateText: e.dateText, title: e.title })),
      });
    }
  );
}
