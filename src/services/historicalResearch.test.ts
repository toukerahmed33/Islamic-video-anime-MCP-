import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildHistoricalMarkdownReport,
  buildSafeCsv,
  buildTimelineItems,
  compareHistoricalDates,
  computeClaimEvidenceSummary,
  isSafeHttpUrl,
  parseHistoricalDateYear,
  sanitizeCsvCell,
  searchHistoricalEntities,
} from './historicalResearch';
import { backupBundleSchema, historicalLocationSchema, historicalSourceSchema, islamicReferenceSchema } from '../validators/schemas';

describe('parseHistoricalDateYear & compareHistoricalDates', () => {
  it('parses BCE, CE, approximate, and century dates without erasing uncertainty', () => {
    const bce = parseHistoricalDateYear('570 BCE');
    assert.equal(bce.sortYear, -570);
    assert.equal(bce.era, 'BCE');
    assert.equal(bce.approximate, false);

    const approx = parseHistoricalDateYear('c. 780 CE');
    assert.equal(approx.sortYear, 780);
    assert.equal(approx.approximate, true);
    assert.equal(approx.era, 'CE');

    const century = parseHistoricalDateYear('7th c. CE');
    assert.equal(century.sortYear, 650);
    assert.equal(century.approximate, true);

    const unknown = parseHistoricalDateYear('Unknown');
    assert.equal(unknown.sortYear, null);
    assert.equal(unknown.era, 'Unknown');
  });

  it('sorts BCE before CE and pushes unknown dates to the end', () => {
    const dates = ['Unknown', '762 CE', '300 BCE', '622 CE', 'c. 570 CE'];
    const sorted = [...dates].sort(compareHistoricalDates);
    assert.deepEqual(sorted, ['300 BCE', 'c. 570 CE', '622 CE', '762 CE', 'Unknown']);
  });
});

describe('isSafeHttpUrl & schema URL validation', () => {
  it('allows blank, http, and https URLs while rejecting javascript/data schemes', () => {
    assert.equal(isSafeHttpUrl(''), true);
    assert.equal(isSafeHttpUrl('https://example.org/manuscript'), true);
    assert.equal(isSafeHttpUrl('http://example.org/book'), true);
    assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
    assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);

    const badSource = historicalSourceSchema.safeParse({
      id: 'src-test',
      title: 'Test Source',
      period: 'Abbasid Caliphate',
      category: 'Architecture',
      region: 'Baghdad',
      description: 'Valid description for testing URL validation rules.',
      sources: ['Test citation'],
      evidenceType: 'Academic Research',
      confidenceLevel: 'Low',
      historicalNotes: '',
      reconstructionNotes: '',
      url: 'javascript:alert(1)',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    assert.equal(badSource.success, false);
  });
});

describe('computeClaimEvidenceSummary', () => {
  it('clearly distinguishes missing evidence from contradictory evidence', () => {
    const missing = computeClaimEvidenceSummary({ supportingSourceIds: [], contradictingSourceIds: [] });
    assert.equal(missing.hasMissingEvidence, true);
    assert.equal(missing.hasContradiction, false);

    const contradiction = computeClaimEvidenceSummary({
      supportingSourceIds: ['s1'],
      contradictingSourceIds: ['s2'],
    });
    assert.equal(contradiction.hasMissingEvidence, false);
    assert.equal(contradiction.hasContradiction, true);

    const supported = computeClaimEvidenceSummary({ supportingSourceIds: ['s1', 's2'], contradictingSourceIds: [] });
    assert.equal(supported.hasMissingEvidence, false);
    assert.equal(supported.hasContradiction, false);
  });
});

describe('CSV formula injection neutralization & Markdown report', () => {
  it('prefixes dangerous spreadsheet formula starters with single quote', () => {
    assert.equal(sanitizeCsvCell('=CMD|"/C calc"!A0'), '"\'=CMD|""/C calc""!A0"');
    assert.equal(sanitizeCsvCell('+SUM(A1:A2)'), '"\'+SUM(A1:A2)"');
    assert.equal(sanitizeCsvCell('-5'), '"\'-5"');
    assert.equal(sanitizeCsvCell('@evil'), '"\'@evil"');
    assert.equal(sanitizeCsvCell('Baghdad'), '"Baghdad"');

    const csv = buildSafeCsv(['Title', 'Note'], [['=1+1', 'Safe']]);
    assert.ok(csv.includes('"\'=1+1"'));
  });

  it('builds readable Markdown reports', () => {
    const md = buildHistoricalMarkdownReport('Events', 'Test subtitle', [{ title: 'Hijrah', dateText: '622 CE' }]);
    assert.ok(md.includes('# Events'));
    assert.ok(md.includes('## Hijrah'));
    assert.ok(md.includes('622 CE'));
  });
});

describe('searchHistoricalEntities & buildTimelineItems', () => {
  const dataset = {
    periods: [
      {
        id: 'p1',
        name: 'Abbasid Caliphate',
        alternativeNames: [],
        startDate: '750 CE',
        endDate: '1258 CE',
        region: 'Iraq',
        historicalContext: 'Caliphate centered in Baghdad',
        politicalContext: '',
        culturalContext: '',
        majorEvents: [],
        importantFigures: [],
        references: [],
        notes: '',
        createdAt: '2026-01-01',
        updatedAt: '2026-01-01',
      },
    ],
    events: [
      {
        id: 'e1',
        title: 'Founding of Baghdad',
        dateText: '762 CE',
        locationId: 'l1',
        locationName: 'Baghdad',
        periodId: 'p1',
        periodName: 'Abbasid Caliphate',
        description: 'Round City founded',
        participants: ['al-Mansur'],
        causes: '',
        consequences: '',
        relatedEventIds: [],
        claimIds: [],
        sourceIds: [],
        confidenceLevel: 'High' as const,
        createdAt: '2026-01-01',
        updatedAt: '2026-01-01',
      },
    ],
    figures: [
      {
        id: 'f1',
        name: 'al-Khwarizmi',
        alternativeNames: [],
        birthDate: 'c. 780 CE',
        deathDate: 'c. 850 CE',
        historicalRole: 'Mathematician',
        periodId: 'p1',
        periodName: 'Abbasid Caliphate',
        locations: ['Baghdad'],
        biography: 'Scholar of algebra',
        knownActivities: '',
        relationshipsText: '',
        references: [],
        confidenceLevel: 'High' as const,
        uncertaintyNotes: 'Approximate dates',
        createdAt: '2026-01-01',
        updatedAt: '2026-01-01',
      },
    ],
    locations: [
      {
        id: 'l1',
        historicalName: 'Baghdad',
        modernName: 'Baghdad',
        region: 'Iraq',
        politicalControl: 'Abbasid',
        relatedEvents: [],
        description: 'Capital along the Tigris',
        sourceIds: [],
        confidenceLevel: 'High' as const,
        notes: '',
        createdAt: '2026-01-01',
        updatedAt: '2026-01-01',
      },
    ],
    sources: [],
    claims: [],
    islamicRefs: [],
  };

  it('finds matching entities across all types', () => {
    const hits = searchHistoricalEntities('baghdad', dataset);
    assert.ok(hits.some((h) => h.entityType === 'event' && h.id === 'e1'));
    assert.ok(hits.some((h) => h.entityType === 'location' && h.id === 'l1'));
    assert.ok(hits.some((h) => h.entityType === 'figure' && h.id === 'f1'));
  });

  it('supports all 5 timeline modes and flags approximate dates', () => {
    const chrono = buildTimelineItems('chronological', 'all', dataset);
    assert.equal(chrono.length, 3);
    assert.equal(chrono[0].entityType, 'period');
    assert.equal(chrono[2].approximate, true);

    const onlyEvents = buildTimelineItems('event', 'all', dataset);
    assert.equal(onlyEvents.length, 1);
    assert.equal(onlyEvents[0].entityType, 'event');

    const onlyPeople = buildTimelineItems('person', 'al-khwarizmi', dataset);
    assert.equal(onlyPeople.length, 1);

    const byRegion = buildTimelineItems('regional', 'iraq', dataset);
    assert.equal(byRegion.length, 2);

    const byPeriod = buildTimelineItems('period', 'abbasid', dataset);
    assert.equal(byPeriod.length, 3);
  });
});

describe('Phase 3 validation & backward-compatible backup schema', () => {
  it('enforces latitude/longitude bounds while allowing omitted coordinates', () => {
    const okNoCoords = historicalLocationSchema.safeParse({
      id: 'loc-1',
      historicalName: 'Fustat',
      modernName: 'Old Cairo',
      region: 'Egypt',
      politicalControl: 'Rashidun',
      relatedEvents: [],
      description: 'Early garrison town',
      sourceIds: [],
      confidenceLevel: 'Medium',
      notes: '',
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
    });
    assert.equal(okNoCoords.success, true);

    const badLat = historicalLocationSchema.safeParse({
      id: 'loc-2',
      historicalName: 'Invalid',
      modernName: '',
      region: 'Nowhere',
      latitude: 120,
      longitude: 0,
      politicalControl: '',
      relatedEvents: [],
      description: '',
      sourceIds: [],
      confidenceLevel: 'Low',
      notes: '',
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
    });
    assert.equal(badLat.success, false);
  });

  it('validates Surah numbers strictly (1..114)', () => {
    const bad = islamicReferenceSchema.safeParse({
      id: 'isl-1',
      title: 'Invalid Surah Test',
      reportCategory: 'Quranic text',
      verificationStatus: 'Unverified',
      surahNumber: 200,
      explanation: '',
      tafsirReference: '',
      scholarlyDisagreement: '',
      sourceIds: [],
      notes: '',
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
    });
    assert.equal(bad.success, false);
  });

  it('accepts Phase 1/2 backups without Phase 3 optional tables', () => {
    const legacyBackup = {
      format: 'hiws-backup',
      schemaVersion: 2,
      exportedAt: '2026-12-26T12:00:00.000Z',
      data: {
        skills: [],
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
    const parsed = backupBundleSchema.safeParse(legacyBackup);
    assert.equal(parsed.success, true);
  });
});
