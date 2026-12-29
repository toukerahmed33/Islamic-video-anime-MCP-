import { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, Download, Landmark, MapPin, Users } from 'lucide-react';
import { db } from '../db/database';
import type {
  HistoricalEventRecord,
  HistoricalFigureRecord,
  HistoricalLocationRecord,
  HistoricalPeriodRecord,
  PeriodRecord,
} from '../types/models';
import {
  buildHistoricalMarkdownReport,
  buildTimelineItems,
  type TimelineMode,
} from '../services/historicalResearch';
import { triggerFileDownload } from '../services/skillMarkdown';

interface TimelinePageProps {
  revision: number;
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const TIMELINE_MODES: Array<{ id: TimelineMode; label: string }> = [
  { id: 'chronological', label: 'Chronological' },
  { id: 'period', label: 'Period-based' },
  { id: 'event', label: 'Event-based' },
  { id: 'person', label: 'Person-based' },
  { id: 'regional', label: 'Regional' },
];

export function TimelinePage({ revision, onDataChanged, notify }: TimelinePageProps) {
  const [periods, setPeriods] = useState<PeriodRecord[]>([]);
  const [hpRows, setHpRows] = useState<HistoricalPeriodRecord[]>([]);
  const [events, setEvents] = useState<HistoricalEventRecord[]>([]);
  const [figures, setFigures] = useState<HistoricalFigureRecord[]>([]);
  const [locations, setLocations] = useState<HistoricalLocationRecord[]>([]);
  const [refCounts, setRefCounts] = useState<Record<string, number>>({});
  const [cityCounts, setCityCounts] = useState<Record<string, number>>({});

  const [mode, setMode] = useState<TimelineMode>('chronological');
  const [filterValue, setFilterValue] = useState('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftNotes, setDraftNotes] = useState('');

  const loadData = useCallback(async () => {
    const [allPeriods, sources, cities, hPeriods, hEvents, hFigures, hLocations] = await Promise.all([
      db.periods.orderBy('orderIndex').toArray(),
      db.historicalSources.toArray(),
      db.cities.toArray(),
      db.historicalPeriods.toArray(),
      db.historicalEvents.toArray(),
      db.historicalFigures.toArray(),
      db.historicalLocations.toArray(),
    ]);
    const rCounts: Record<string, number> = {};
    sources.forEach((s) => {
      rCounts[s.period] = (rCounts[s.period] ?? 0) + 1;
    });
    const cCounts: Record<string, number> = {};
    cities.forEach((c) => {
      cCounts[c.period] = (cCounts[c.period] ?? 0) + 1;
    });
    setPeriods(allPeriods);
    setRefCounts(rCounts);
    setCityCounts(cCounts);
    setHpRows(hPeriods);
    setEvents(hEvents);
    setFigures(hFigures);
    setLocations(hLocations);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData, revision]);

  const timelineItems = useMemo(
    () => buildTimelineItems(mode, filterValue, { periods: hpRows, events, figures, locations }),
    [mode, filterValue, hpRows, events, figures, locations]
  );

  const regionalOptions = useMemo(() => {
    const set = new Set<string>();
    hpRows.forEach((p) => p.region && set.add(p.region));
    locations.forEach((l) => l.region && set.add(l.region));
    return Array.from(set).sort();
  }, [hpRows, locations]);

  const handleSaveNotes = async (period: PeriodRecord) => {
    try {
      await db.periods.update(period.id, {
        notes: draftNotes.trim(),
        updatedAt: new Date().toISOString(),
      });
      setEditingId(null);
      await loadData();
      onDataChanged();
      notify('success', `Updated notes for ${period.name}.`);
    } catch (err) {
      notify('error', `Could not save notes: ${err instanceof Error ? err.message : 'error'}`);
    }
  };

  const handleExportTimeline = () => {
    const md = buildHistoricalMarkdownReport(
      `HIWS Timeline (${mode})`,
      'Overlapping periods and approximate/uncertain historical dates preserved explicitly',
      timelineItems as unknown as Array<Record<string, unknown>>
    );
    triggerFileDownload(md, `hiws-timeline-${mode}-${new Date().toISOString().slice(0, 10)}.md`, 'text/markdown');
    notify('success', `Exported ${timelineItems.length} timeline items.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-sand-primary">Timeline Engine</h1>
          <p className="mt-1 text-sm text-sand-secondary">
            Explore overlapping periods, events, figures, and regional histories with uncertain and BCE/CE dates preserved.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportTimeline}
          className="inline-flex w-fit items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-sand-primary hover:bg-surface-hover"
        >
          <Download className="h-3.5 w-3.5" />
          Export Markdown
        </button>
      </div>

      {/* Mode Selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-1 rounded-lg border border-border-subtle bg-surface p-1 sm:inline-flex">
          {TIMELINE_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMode(m.id);
                setFilterValue('all');
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === m.id ? 'bg-gold-soft text-gold' : 'text-sand-muted hover:text-sand-primary'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {(mode === 'period' || mode === 'regional') && (
          <select
            value={filterValue}
            onChange={(e) => setFilterValue(e.target.value)}
            aria-label={`Filter timeline by ${mode}`}
            className="rounded-md border border-border-subtle bg-surface px-3 py-2 text-xs text-sand-secondary focus:border-gold focus:outline-none"
          >
            <option value="all">{mode === 'period' ? 'All Periods' : 'All Regions'}</option>
            {(mode === 'period' ? hpRows.map((p) => p.name) : regionalOptions).map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        )}

        {(mode === 'event' || mode === 'person') && (
          <input
            type="search"
            value={filterValue === 'all' ? '' : filterValue}
            onChange={(e) => setFilterValue(e.target.value || 'all')}
            placeholder={mode === 'event' ? 'Filter events by title or period' : 'Filter figures by name or period'}
            className="rounded-md border border-border-subtle bg-surface px-3 py-2 text-xs text-sand-primary placeholder:text-sand-muted focus:border-gold focus:outline-none sm:w-64"
          />
        )}
      </div>

      {/* Rendered Timeline Stream */}
      <div className="relative space-y-3 border-l border-border-strong pl-5">
        {timelineItems.length === 0 ? (
          <div className="rounded-lg border border-border-subtle bg-surface p-6 text-xs text-sand-muted">
            No timeline entries match the selected view and filter.
          </div>
        ) : (
          timelineItems.map((item) => {
            const Icon = item.entityType === 'period' ? Calendar : item.entityType === 'event' ? Landmark : Users;
            return (
              <article key={item.id} className="relative rounded-lg border border-border-subtle bg-surface p-4">
                <span className="absolute -left-[27px] top-5 h-3 w-3 rounded-full border-2 border-gold bg-[#11110f]" aria-hidden="true" />
                <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-gold tabular-nums">
                      {item.dateLabel}
                      {item.endDateLabel ? ` – ${item.endDateLabel}` : ''}
                    </span>
                    {item.approximate && (
                      <span className="rounded border border-gold/40 px-1.5 py-0.5 text-[10px] text-gold">
                        Approx / Uncertain
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded border border-border-strong px-1.5 py-0.5 font-mono text-[10px] uppercase text-teal-text">
                      <Icon className="h-3 w-3" /> {item.entityType}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-sand-muted">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span className="truncate max-w-[220px]">{item.region}</span>
                  </div>
                </div>
                <h2 className="mt-1.5 text-base font-semibold text-sand-primary">{item.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-sand-secondary">{item.summary}</p>
                <div className="mt-2 text-[11px] text-sand-muted">
                  <span>Period: {item.periodName}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{item.confidenceLabel}</span>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Period Architectural & Clothing Guardrails (Phase 1 preserved) */}
      <section className="space-y-4 border-t border-border-subtle pt-6">
        <div>
          <h2 className="text-xl font-semibold text-sand-primary">Era Guardrails Reference</h2>
          <p className="text-xs text-sand-secondary">
            Keep historical eras strictly separated in visual reconstructions and scene specifications.
          </p>
        </div>

        <div className="space-y-3">
          {periods.map((period) => {
            const isEditing = editingId === period.id;
            return (
              <article key={period.id} className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
                  <div>
                    <div className="text-xs text-gold font-mono tabular-nums">
                      {String(period.orderIndex).padStart(2, '0')} · {period.dateRange}
                    </div>
                    <h3 className="mt-0.5 text-xl font-semibold text-sand-primary">{period.name}</h3>
                  </div>
                  <div className="text-xs text-sand-muted tabular-nums">
                    <span>{refCounts[period.name] ?? 0} references</span>
                    <span aria-hidden="true"> · </span>
                    <span>{cityCounts[period.name] ?? 0} city profiles</span>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-sand-secondary">{period.summary}</p>
                <div className="grid grid-cols-1 gap-4 border-t border-border-subtle pt-3 md:grid-cols-2">
                  <div>
                    <div className="text-xs font-semibold text-sand-primary">Architectural Guardrails</div>
                    <p className="mt-1 text-xs leading-relaxed text-sand-secondary">{period.architecturalGuardrails}</p>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-sand-primary">Clothing Guardrails</div>
                    <p className="mt-1 text-xs leading-relaxed text-sand-secondary">{period.clothingGuardrails}</p>
                  </div>
                </div>
                <div className="border-t border-border-subtle pt-3">
                  {isEditing ? (
                    <div className="space-y-2">
                      <label htmlFor={`note-${period.id}`} className="block text-xs font-medium text-sand-secondary">
                        Personal Period Research Notes
                      </label>
                      <textarea
                        id={`note-${period.id}`}
                        rows={2}
                        value={draftNotes}
                        onChange={(e) => setDraftNotes(e.target.value)}
                        className="w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button type="button" onClick={() => setEditingId(null)} className="rounded-md border border-border-strong px-3 py-1 text-xs text-sand-secondary hover:bg-surface-hover">Cancel</button>
                        <button type="button" onClick={() => void handleSaveNotes(period)} className="rounded-md bg-gold px-3 py-1 text-xs font-semibold text-[#14130f] hover:bg-gold-hover">Save Notes</button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <p className="text-xs leading-relaxed text-sand-muted">
                        <strong className="text-sand-secondary">Notes: </strong>
                        {period.notes || 'No personal notes added yet.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(period.id);
                          setDraftNotes(period.notes);
                        }}
                        className="whitespace-nowrap shrink-0 rounded border border-border-strong px-2.5 py-1 text-[11px] text-sand-secondary hover:bg-surface-hover hover:text-sand-primary"
                      >
                        Edit Notes
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
