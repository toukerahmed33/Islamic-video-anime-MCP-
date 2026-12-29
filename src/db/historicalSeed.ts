/**
 * Minimal, strictly honest starter records for Phase 3 Historical Knowledge tables.
 *
 * Research Integrity Rules:
 * - Never invent coordinates, page numbers, hadith numbers, Arabic texts, or authenticity grades.
 * - Never claim consensus (Ijma) without linked verified sources.
 * - Existing user records are NEVER overwritten by seeding.
 */

import type {
  HistoricalClaimRecord,
  HistoricalEventRecord,
  HistoricalFigureRecord,
  HistoricalLocationRecord,
  HistoricalPeriodRecord,
  HistoricalRelationshipRecord,
  IslamicReferenceRecord,
  PeriodRecord,
  CityProfileRecord,
  ClaimRecord,
} from '../types/models';

const SEED_TS = '2026-12-26T12:00:00.000Z';

function splitDateRange(dateRange: string): { startDate: string; endDate: string } {
  const parts = dateRange.split(/[–—-]/).map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return { startDate: parts[0], endDate: parts.slice(1).join(' – ') };
  }
  return { startDate: dateRange.trim() || 'Unknown', endDate: 'Unknown' };
}

export function mapPeriodToHistoricalPeriod(p: PeriodRecord): HistoricalPeriodRecord {
  const { startDate, endDate } = splitDateRange(p.dateRange);
  return {
    id: p.id,
    name: p.name,
    alternativeNames: [],
    startDate,
    endDate,
    region: p.name === 'Al-Andalus' ? 'Iberian Peninsula' : p.name === 'Abbasid Caliphate' ? 'Iraq & broader Caliphate' : p.name === 'Umayyad Caliphate' ? 'Levant & broader Caliphate' : 'Arabian Peninsula / Islamic World',
    historicalContext: p.summary,
    politicalContext: '',
    culturalContext: `${p.architecturalGuardrails} ${p.clothingGuardrails}`.trim(),
    majorEvents: [],
    importantFigures: [],
    references: [],
    notes: p.notes,
    createdAt: p.updatedAt || SEED_TS,
    updatedAt: p.updatedAt || SEED_TS,
  };
}

export function mapCityToHistoricalLocation(c: CityProfileRecord): HistoricalLocationRecord {
  return {
    id: c.id,
    historicalName: c.name,
    modernName: c.name,
    region: c.geography ? c.geography.slice(0, 140) : 'Region pending verification',
    periodName: c.period,
    // NEVER fabricate coordinates
    latitude: undefined,
    longitude: undefined,
    politicalControl: c.period,
    relatedEvents: [],
    description: [c.architecture, c.urbanLayout].filter(Boolean).join(' '),
    sourceIds: [],
    confidenceLevel: c.confidenceLevel,
    notes: c.knownSources || c.visualReconstructionNotes || '',
    createdAt: c.updatedAt || SEED_TS,
    updatedAt: c.updatedAt || SEED_TS,
  };
}

export function mapLegacyClaimToHistoricalClaim(c: ClaimRecord): HistoricalClaimRecord {
  return {
    id: c.id,
    statement: c.statement,
    category: 'Other',
    supportingSourceIds: c.sourceId ? [c.sourceId] : [],
    contradictingSourceIds: [],
    evidenceSummary: 'Migrated from Phase 1 Claims ledger. Review sources and set verification status explicitly.',
    // Conservative default: never auto-label a migrated claim as verified
    verificationStatus: 'Unverified',
    epistemicType:
      c.evidenceType === 'Artistic Reconstruction'
        ? 'Artistic reconstruction'
        : c.evidenceType === 'Scholarly Interpretation'
        ? 'Scholarly interpretation'
        : 'Traditional narrative',
    notes: c.notes,
    createdAt: c.updatedAt || SEED_TS,
    updatedAt: c.updatedAt || SEED_TS,
  };
}

export const SEED_HISTORICAL_EVENTS: HistoricalEventRecord[] = [
  {
    id: 'evt-hijrah-622',
    title: 'Migration (Hijrah) from Makkah to Madinah',
    dateText: '622 CE',
    locationId: 'city-madinah-7c',
    locationName: 'Madinah',
    periodId: 'period-prophetic-era',
    periodName: "Prophet Muhammad's ﷺ Era",
    description: 'Relocation of the early Muslim community from Makkah to Yathrib (later Madinah), marking the beginning of the Islamic Hijri calendar.',
    participants: ['Early Muslim community (Muhajirun)', 'Supporters in Madinah (Ansar)'],
    causes: 'Sustained persecution in Makkah and civic agreement established with delegations from Yathrib.',
    consequences: 'Formation of a cooperative oasis community and establishment of civic treaties.',
    relatedEventIds: [],
    claimIds: [],
    sourceIds: [],
    confidenceLevel: 'High',
    uncertaintyNotes: 'Exact day-by-day route and minor chronology details should be verified against primary historical sources before documentary narration.',
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
  {
    id: 'evt-founding-baghdad-762',
    title: 'Foundation of Abbasid Baghdad (Madinat al-Salam)',
    dateText: '762 CE',
    endDateText: 'c. 766 CE',
    locationId: 'city-baghdad-early-abbasid',
    locationName: 'Baghdad',
    periodId: 'period-abbasid',
    periodName: 'Abbasid Caliphate',
    description: 'Establishment of the new Abbasid administrative capital along the Tigris River under Caliph al-Mansur.',
    participants: ['Caliph al-Mansur', 'Abbasid builders and surveyors'],
    causes: 'Strategic river-canal junction linking Mesopotamia, trade networks, and provincial administration.',
    consequences: 'Major growth of suburban market quarters, paper trade, and scholarly translation activity.',
    relatedEventIds: [],
    claimIds: [],
    sourceIds: ['src-baghdad-canal-quarters'],
    confidenceLevel: 'High',
    uncertaintyNotes: 'Exact physical proportions of the original Round City come from written chronicles; no standing masonry of the 8th-century circular enclosure survives.',
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
];

export const SEED_HISTORICAL_FIGURES: HistoricalFigureRecord[] = [
  {
    id: 'fig-al-khwarizmi',
    name: 'Muhammad ibn Musa al-Khwarizmi',
    alternativeNames: ['al-Khwarizmi'],
    birthDate: 'c. 780 CE',
    deathDate: 'c. 850 CE',
    historicalRole: 'Mathematician, astronomer, and geographer',
    periodId: 'period-abbasid',
    periodName: 'Abbasid Caliphate',
    locations: ['Baghdad'],
    biography: 'Associated with Abbasid scholarly circles in 9th-century Baghdad; authored foundational treatises on algebra (al-jabr), Hindu-Arabic numerals, and geographical tables.',
    knownActivities: 'Mathematical and astronomical writing, revision of geographic coordinate tables.',
    relationshipsText: 'Active during the era of Caliph al-Ma’mun; exact personal biography outside surviving texts remains sparse.',
    references: ['Verify specific manuscript editions and critical translations in personal source library.'],
    confidenceLevel: 'High',
    uncertaintyNotes: 'Exact birth year, death year, and early life details remain approximate across surviving sources.',
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
];

export const SEED_HISTORICAL_CLAIMS: HistoricalClaimRecord[] = [
  {
    id: 'hclaim-baghdad-round-city-elevation',
    statement: 'Reconstructions of the exact facade height and gate ornamentation of 8th-century Abbasid Baghdad are artistic interpretations based on later written descriptions.',
    category: 'Architecture & Urbanism',
    relatedPeriodId: 'period-abbasid',
    relatedEventId: 'evt-founding-baghdad-762',
    relatedLocationId: 'city-baghdad-early-abbasid',
    supportingSourceIds: ['src-baghdad-canal-quarters'],
    contradictingSourceIds: [],
    evidenceSummary: 'Supported by note that no physical fabric of the 8th-century Round City survives for archaeological measurement.',
    verificationStatus: 'Supported',
    epistemicType: 'Scholarly interpretation',
    notes: 'Keep visual reconstructions explicitly labeled in scene specs.',
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
];

export const SEED_HISTORICAL_RELATIONSHIPS: HistoricalRelationshipRecord[] = [
  {
    id: 'event:evt-founding-baghdad-762->location:city-baghdad-early-abbasid->located_in',
    sourceType: 'event',
    sourceId: 'evt-founding-baghdad-762',
    relationType: 'located_in',
    targetType: 'location',
    targetId: 'city-baghdad-early-abbasid',
    note: 'Abbasid administrative capital founded along the Tigris.',
    createdAt: SEED_TS,
  },
  {
    id: 'event:evt-founding-baghdad-762->source:src-baghdad-canal-quarters->referenced_in',
    sourceType: 'event',
    sourceId: 'evt-founding-baghdad-762',
    relationType: 'referenced_in',
    targetType: 'source',
    targetId: 'src-baghdad-canal-quarters',
    note: 'Linked research reference for canal and suburban market layout.',
    createdAt: SEED_TS,
  },
];

export const SEED_ISLAMIC_REFERENCES: IslamicReferenceRecord[] = [
  {
    id: 'islam-template-pending',
    title: 'Template Entry — Verify Before Use in Production',
    reportCategory: 'Historical report',
    verificationStatus: 'Unverified',
    explanation: 'Use this module to record exact Qur’anic references, Hadith citations with scholar grading, Tafsir notes, and scholarly disagreements. Never fabricate Arabic text, hadith numbers, or grading verdicts.',
    tafsirReference: '',
    scholarlyDisagreement: '',
    sourceIds: [],
    notes: 'Starter placeholder record demonstrating the default Unverified status until primary source verification is attached.',
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
];
