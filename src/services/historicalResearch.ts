/**
 * Pure, unit-testable domain helpers for Phase 3:
 * Historical Knowledge & Evidence Management.
 *
 * Strictly local-first and research-honest:
 * - Never forces uncertain dates into false precision.
 * - Never fabricates citations, coordinates, Arabic texts, or authenticity grades.
 * - Neutralizes CSV formula injection characters.
 * - Validates optional external URLs to http:/https: only.
 */

import type {
  HistoricalClaimRecord,
  HistoricalEventRecord,
  HistoricalFigureRecord,
  HistoricalLocationRecord,
  HistoricalPeriodRecord,
  HistoricalSourceRecord,
  IslamicReferenceRecord,
  RelationshipEntityType,
} from '../types/models';

export interface ParsedHistoricalDate {
  sortYear: number | null;
  approximate: boolean;
  era: 'BCE' | 'CE' | 'Unknown';
  display: string;
}

/**
 * Parses BCE, CE, century, approximate ("c.", "~", "late", "early"), and date range strings
 * into a sortable anchor year WITHOUT discarding uncertainty metadata.
 * Returns sortYear: null for unparseable or unknown dates.
 */
export function parseHistoricalDateYear(input: string | undefined | null): ParsedHistoricalDate {
  const raw = (input ?? '').trim();
  if (!raw || /^(unknown|uncertain|n\/a|\?)$/i.test(raw)) {
    return { sortYear: null, approximate: true, era: 'Unknown', display: raw || 'Unknown date' };
  }

  const lower = raw.toLowerCase();
  const approximate =
    /\b(c\.?|ca\.?|circa|approx\.?|approximately|about|early|mid|late|around|est\.?)\b/.test(lower) ||
    raw.includes('~') ||
    raw.includes('?') ||
    /\b\d+(st|nd|rd|th)\s*(c\.?|century)\b/.test(lower);

  // Detect explicit era anywhere in the string
  const hasBce = /\b(bce|bc|b\.c\.e\.?|b\.c\.?)\b/.test(lower);
  const hasCe = /\b(ce|ad|c\.e\.?|a\.d\.?)\b/.test(lower);
  const era: 'BCE' | 'CE' | 'Unknown' = hasBce ? 'BCE' : hasCe ? 'CE' : 'Unknown';

  // Match century expressions like "7th c. CE", "4th century BCE", "late 10th c."
  const centuryMatch = lower.match(/(\d{1,2})(?:st|nd|rd|th)\s*(?:c\.?|century)/);
  if (centuryMatch) {
    const century = Number(centuryMatch[1]);
    if (Number.isFinite(century) && century >= 1 && century <= 30) {
      let baseYear = (century - 1) * 100 + 50;
      if (/\bearly\b/.test(lower)) baseYear = (century - 1) * 100 + 15;
      else if (/\blate\b/.test(lower)) baseYear = (century - 1) * 100 + 85;
      const sortYear = hasBce ? -((century - 1) * 100 + (100 - (baseYear % 100))) : baseYear;
      return { sortYear, approximate: true, era: hasBce ? 'BCE' : 'CE', display: raw };
    }
  }

  // Match negative year like -570
  const negMatch = raw.match(/^\s*-(\d{1,5})\b/);
  if (negMatch) {
    return {
      sortYear: -Number(negMatch[1]),
      approximate,
      era: 'BCE',
      display: raw,
    };
  }

  // Match first numeric year (e.g. "750–1258 CE", "c. 570 CE", "622")
  const yearMatch = raw.match(/(\d{1,4})/);
  if (yearMatch) {
    const num = Number(yearMatch[1]);
    if (Number.isFinite(num)) {
      const sortYear = hasBce ? -num : num;
      return {
        sortYear,
        approximate,
        era: hasBce ? 'BCE' : era === 'Unknown' ? 'CE' : era,
        display: raw,
      };
    }
  }

  return { sortYear: null, approximate: true, era: 'Unknown', display: raw };
}

export function compareHistoricalDates(a: string | undefined, b: string | undefined): number {
  const pa = parseHistoricalDateYear(a);
  const pb = parseHistoricalDateYear(b);
  if (pa.sortYear === null && pb.sortYear === null) return 0;
  if (pa.sortYear === null) return 1;
  if (pb.sortYear === null) return -1;
  return pa.sortYear - pb.sortYear;
}

export function isSafeHttpUrl(url: string | undefined | null): boolean {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function computeClaimEvidenceSummary(claim: Pick<HistoricalClaimRecord, 'supportingSourceIds' | 'contradictingSourceIds'>): {
  statusLabel: string;
  hasMissingEvidence: boolean;
  hasContradiction: boolean;
} {
  const sup = claim.supportingSourceIds.length;
  const con = claim.contradictingSourceIds.length;
  if (sup === 0 && con === 0) {
    return {
      statusLabel: 'Missing evidence — no supporting or contradicting sources linked yet.',
      hasMissingEvidence: true,
      hasContradiction: false,
    };
  }
  if (sup > 0 && con > 0) {
    return {
      statusLabel: `Contradictory evidence present (${sup} supporting vs ${con} contradicting).`,
      hasMissingEvidence: false,
      hasContradiction: true,
    };
  }
  if (con > 0) {
    return {
      statusLabel: `${con} contradicting source(s) linked and 0 supporting sources.`,
      hasMissingEvidence: false,
      hasContradiction: true,
    };
  }
  return {
    statusLabel: `${sup} supporting source(s) linked; no contradicting sources recorded.`,
    hasMissingEvidence: false,
    hasContradiction: false,
  };
}

export interface KnowledgeDataset {
  periods: HistoricalPeriodRecord[];
  events: HistoricalEventRecord[];
  figures: HistoricalFigureRecord[];
  locations: HistoricalLocationRecord[];
  sources: HistoricalSourceRecord[];
  claims: HistoricalClaimRecord[];
  islamicRefs: IslamicReferenceRecord[];
}

export interface KnowledgeSearchHit {
  entityType: RelationshipEntityType;
  id: string;
  title: string;
  subtitle: string;
  dateHint?: string;
}

export function searchHistoricalEntities(
  query: string,
  dataset: KnowledgeDataset,
  filterType: RelationshipEntityType | 'all' = 'all'
): KnowledgeSearchHit[] {
  const q = query.trim().toLowerCase();
  const hits: KnowledgeSearchHit[] = [];

  const matches = (parts: Array<string | undefined>) => {
    if (!q) return true;
    return parts.some((p) => (p ?? '').toLowerCase().includes(q));
  };

  if (filterType === 'all' || filterType === 'period') {
    for (const p of dataset.periods) {
      if (matches([p.name, p.region, p.startDate, p.endDate, p.historicalContext, ...p.alternativeNames])) {
        hits.push({
          entityType: 'period',
          id: p.id,
          title: p.name,
          subtitle: `${p.region} · ${p.startDate} – ${p.endDate}`,
          dateHint: p.startDate,
        });
      }
    }
  }

  if (filterType === 'all' || filterType === 'event') {
    for (const e of dataset.events) {
      if (matches([e.title, e.dateText, e.locationName, e.periodName, e.description, ...e.participants])) {
        hits.push({
          entityType: 'event',
          id: e.id,
          title: e.title,
          subtitle: `${e.dateText}${e.locationName ? ` · ${e.locationName}` : ''}`,
          dateHint: e.dateText,
        });
      }
    }
  }

  if (filterType === 'all' || filterType === 'figure') {
    for (const f of dataset.figures) {
      if (matches([f.name, f.historicalRole, f.periodName, f.biography, ...f.alternativeNames, ...f.locations])) {
        hits.push({
          entityType: 'figure',
          id: f.id,
          title: f.name,
          subtitle: `${f.historicalRole}${f.periodName ? ` · ${f.periodName}` : ''}`,
          dateHint: f.birthDate || f.deathDate,
        });
      }
    }
  }

  if (filterType === 'all' || filterType === 'location') {
    for (const l of dataset.locations) {
      if (matches([l.historicalName, l.modernName, l.region, l.periodName, l.description, l.politicalControl])) {
        hits.push({
          entityType: 'location',
          id: l.id,
          title: l.historicalName,
          subtitle: `${l.region}${l.modernName ? ` (modern: ${l.modernName})` : ''}`,
        });
      }
    }
  }

  if (filterType === 'all' || filterType === 'source') {
    for (const s of dataset.sources) {
      if (matches([s.title, s.authorOrCompiler, s.period, s.region, s.description, s.citation, ...s.sources])) {
        hits.push({
          entityType: 'source',
          id: s.id,
          title: s.title,
          subtitle: `${s.period} · ${s.sourceType ?? s.evidenceType}`,
        });
      }
    }
  }

  if (filterType === 'all' || filterType === 'claim') {
    for (const c of dataset.claims) {
      if (matches([c.statement, c.category, c.verificationStatus, c.epistemicType, c.evidenceSummary])) {
        hits.push({
          entityType: 'claim',
          id: c.id,
          title: c.statement.slice(0, 120),
          subtitle: `${c.verificationStatus} · ${c.epistemicType}`,
        });
      }
    }
  }

  if (filterType === 'all' || filterType === 'islamic') {
    for (const r of dataset.islamicRefs) {
      if (matches([r.title, r.reportCategory, r.surahName, r.hadithCollection, r.hadithNumber, r.narrator, r.translation, r.explanation])) {
        hits.push({
          entityType: 'islamic',
          id: r.id,
          title: r.title,
          subtitle: `${r.reportCategory} · ${r.verificationStatus}`,
        });
      }
    }
  }

  return hits;
}

export type TimelineMode = 'chronological' | 'period' | 'event' | 'person' | 'regional';

export interface TimelineItem {
  id: string;
  entityType: 'period' | 'event' | 'figure';
  title: string;
  dateLabel: string;
  endDateLabel?: string;
  sortYear: number | null;
  endSortYear: number | null;
  approximate: boolean;
  era: 'BCE' | 'CE' | 'Unknown';
  region: string;
  periodName: string;
  summary: string;
  confidenceLabel: string;
}

export function buildTimelineItems(
  mode: TimelineMode,
  filterValue: string,
  dataset: Pick<KnowledgeDataset, 'periods' | 'events' | 'figures' | 'locations'>
): TimelineItem[] {
  const locationRegionMap = new Map(dataset.locations.map((l) => [l.id, l.region]));
  const items: TimelineItem[] = [];

  for (const p of dataset.periods) {
    const start = parseHistoricalDateYear(p.startDate);
    const end = parseHistoricalDateYear(p.endDate);
    items.push({
      id: `period:${p.id}`,
      entityType: 'period',
      title: p.name,
      dateLabel: p.startDate,
      endDateLabel: p.endDate,
      sortYear: start.sortYear,
      endSortYear: end.sortYear,
      approximate: start.approximate || end.approximate,
      era: start.era,
      region: p.region,
      periodName: p.name,
      summary: p.historicalContext || p.culturalContext || 'No context summary added yet.',
      confidenceLabel: 'Period span',
    });
  }

  for (const e of dataset.events) {
    const start = parseHistoricalDateYear(e.dateText);
    const end = e.endDateText ? parseHistoricalDateYear(e.endDateText) : null;
    const region =
      (e.locationId ? locationRegionMap.get(e.locationId) : undefined) ||
      e.locationName ||
      'Region not specified';
    items.push({
      id: `event:${e.id}`,
      entityType: 'event',
      title: e.title,
      dateLabel: e.dateText,
      endDateLabel: e.endDateText,
      sortYear: start.sortYear,
      endSortYear: end?.sortYear ?? null,
      approximate: start.approximate || Boolean(end?.approximate),
      era: start.era,
      region,
      periodName: e.periodName || 'Unassigned period',
      summary: e.description || 'No description provided.',
      confidenceLabel: `Confidence: ${e.confidenceLevel}`,
    });
  }

  for (const f of dataset.figures) {
    const start = parseHistoricalDateYear(f.birthDate || f.deathDate);
    const end = f.birthDate && f.deathDate ? parseHistoricalDateYear(f.deathDate) : null;
    items.push({
      id: `figure:${f.id}`,
      entityType: 'figure',
      title: f.name,
      dateLabel: f.birthDate || (f.deathDate ? `d. ${f.deathDate}` : 'Dates unknown'),
      endDateLabel: f.birthDate && f.deathDate ? f.deathDate : undefined,
      sortYear: start.sortYear,
      endSortYear: end?.sortYear ?? null,
      approximate: start.approximate || Boolean(end?.approximate),
      era: start.era,
      region: f.locations.join(', ') || 'Region not specified',
      periodName: f.periodName || 'Unassigned period',
      summary: f.historicalRole + (f.biography ? ` — ${f.biography}` : ''),
      confidenceLabel: `Confidence: ${f.confidenceLevel}`,
    });
  }

  const normalizedFilter = filterValue.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (mode === 'period') {
      if (normalizedFilter && normalizedFilter !== 'all') {
        return item.periodName.toLowerCase().includes(normalizedFilter);
      }
      return true;
    }
    if (mode === 'event') {
      if (item.entityType !== 'event') return false;
      if (normalizedFilter && normalizedFilter !== 'all') {
        return item.periodName.toLowerCase().includes(normalizedFilter) || item.title.toLowerCase().includes(normalizedFilter);
      }
      return true;
    }
    if (mode === 'person') {
      if (item.entityType !== 'figure') return false;
      if (normalizedFilter && normalizedFilter !== 'all') {
        return item.title.toLowerCase().includes(normalizedFilter) || item.periodName.toLowerCase().includes(normalizedFilter);
      }
      return true;
    }
    if (mode === 'regional') {
      if (normalizedFilter && normalizedFilter !== 'all') {
        return item.region.toLowerCase().includes(normalizedFilter);
      }
      return true;
    }
    return true;
  });

  return filtered.sort((a, b) => {
    if (a.sortYear === null && b.sortYear === null) return a.title.localeCompare(b.title);
    if (a.sortYear === null) return 1;
    if (b.sortYear === null) return -1;
    if (a.sortYear !== b.sortYear) return a.sortYear - b.sortYear;
    return a.title.localeCompare(b.title);
  });
}

/**
 * Neutralizes CSV spreadsheet formula injection (OWASP CWE-1236) by prefixing
 * dangerous leading characters (=, +, -, @, tab, CR) with a single quote.
 */
export function sanitizeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  const needsPrefix = /^[=+\-@\t\r]/.test(str);
  const safe = needsPrefix ? `'${str}` : str;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildSafeCsv(headers: string[], rows: Array<Array<unknown>>): string {
  const headerLine = headers.map((h) => sanitizeCsvCell(h)).join(',');
  const dataLines = rows.map((row) => row.map((cell) => sanitizeCsvCell(cell)).join(','));
  return [headerLine, ...dataLines].join('\r\n');
}

export function buildHistoricalMarkdownReport(
  title: string,
  subtitle: string,
  records: Array<Record<string, unknown>>
): string {
  const lines: string[] = [
    `# ${title}`,
    '',
    `> ${subtitle}`,
    `> Exported: ${new Date().toISOString()}`,
    `> Total records: ${records.length}`,
    '',
  ];

  for (const rec of records) {
    const heading = String(rec.title ?? rec.name ?? rec.historicalName ?? rec.statement ?? rec.id ?? 'Record');
    lines.push(`## ${heading.slice(0, 120)}`);
    lines.push('');
    for (const [key, val] of Object.entries(rec)) {
      if (val === undefined || val === null || val === '') continue;
      if (Array.isArray(val)) {
        if (val.length === 0) continue;
        lines.push(`- **${key}**: ${val.join('; ')}`);
      } else if (typeof val === 'object') {
        lines.push(`- **${key}**: \`${JSON.stringify(val)}\``);
      } else {
        lines.push(`- **${key}**: ${String(val).replace(/\r?\n/g, ' ')}`);
      }
    }
    lines.push('');
  }

  return lines.join('\n');
}

export function buildHistoricalJsonExport(formatName: string, records: unknown[]): string {
  return JSON.stringify(
    {
      format: formatName,
      exportedAt: new Date().toISOString(),
      count: records.length,
      records,
    },
    null,
    2
  );
}
