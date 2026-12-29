import { useMemo, useState } from 'react';
import { Download, Plus, Search, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import type { HistoricalPeriodRecord } from '../../types/models';
import { historicalPeriodSchema } from '../../validators/schemas';
import { slugifyId, triggerFileDownload } from '../../services/skillMarkdown';
import {
  buildHistoricalJsonExport,
  buildHistoricalMarkdownReport,
  buildSafeCsv,
  compareHistoricalDates,
} from '../../services/historicalResearch';
import { ConfirmDialog } from '../ConfirmDialog';

interface HistoricalPeriodsPanelProps {
  periods: HistoricalPeriodRecord[];
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const splitLines = (text: string) =>
  text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

export function HistoricalPeriodsPanel({ periods, onDataChanged, notify }: HistoricalPeriodsPanelProps) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(periods[0]?.id ?? null);
  const [isCreating, setIsCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<HistoricalPeriodRecord | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const initial = periods.find((p) => p.id === selectedId) ?? periods[0];
  const [name, setName] = useState(initial?.name ?? '');
  const [alternativeNames, setAlternativeNames] = useState((initial?.alternativeNames ?? []).join('\n'));
  const [startDate, setStartDate] = useState(initial?.startDate ?? '');
  const [endDate, setEndDate] = useState(initial?.endDate ?? '');
  const [region, setRegion] = useState(initial?.region ?? '');
  const [historicalContext, setHistoricalContext] = useState(initial?.historicalContext ?? '');
  const [politicalContext, setPoliticalContext] = useState(initial?.politicalContext ?? '');
  const [culturalContext, setCulturalContext] = useState(initial?.culturalContext ?? '');
  const [majorEvents, setMajorEvents] = useState((initial?.majorEvents ?? []).join('\n'));
  const [importantFigures, setImportantFigures] = useState((initial?.importantFigures ?? []).join('\n'));
  const [references, setReferences] = useState((initial?.references ?? []).join('\n'));
  const [notes, setNotes] = useState(initial?.notes ?? '');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...periods]
      .filter((p) => {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.region.toLowerCase().includes(q) ||
          p.startDate.toLowerCase().includes(q) ||
          p.endDate.toLowerCase().includes(q) ||
          p.alternativeNames.some((a) => a.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => compareHistoricalDates(a.startDate, b.startDate));
  }, [periods, search]);

  const loadIntoForm = (rec: HistoricalPeriodRecord) => {
    setIsCreating(false);
    setSelectedId(rec.id);
    setName(rec.name);
    setAlternativeNames(rec.alternativeNames.join('\n'));
    setStartDate(rec.startDate);
    setEndDate(rec.endDate);
    setRegion(rec.region);
    setHistoricalContext(rec.historicalContext);
    setPoliticalContext(rec.politicalContext);
    setCulturalContext(rec.culturalContext);
    setMajorEvents(rec.majorEvents.join('\n'));
    setImportantFigures(rec.importantFigures.join('\n'));
    setReferences(rec.references.join('\n'));
    setNotes(rec.notes);
    setErrors([]);
  };

  const startCreate = () => {
    setIsCreating(true);
    setSelectedId(null);
    setName('');
    setAlternativeNames('');
    setStartDate('');
    setEndDate('');
    setRegion('');
    setHistoricalContext('');
    setPoliticalContext('');
    setCulturalContext('');
    setMajorEvents('');
    setImportantFigures('');
    setReferences('');
    setNotes('');
    setErrors([]);
  };

  const handleSave = async () => {
    const now = new Date().toISOString();
    const existing = !isCreating && selectedId ? periods.find((p) => p.id === selectedId) : undefined;
    const candidate: HistoricalPeriodRecord = {
      id: existing?.id ?? `hperiod-${slugifyId(name || 'period')}-${Date.now().toString(36).slice(-4)}`,
      name: name.trim(),
      alternativeNames: splitLines(alternativeNames),
      startDate: startDate.trim(),
      endDate: endDate.trim(),
      region: region.trim(),
      historicalContext: historicalContext.trim(),
      politicalContext: politicalContext.trim(),
      culturalContext: culturalContext.trim(),
      majorEvents: splitLines(majorEvents),
      importantFigures: splitLines(importantFigures),
      references: splitLines(references),
      notes: notes.trim(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    const parsed = historicalPeriodSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `${i.path.join('.') || 'field'}: ${i.message}`));
      notify('error', 'Fix validation errors before saving period.');
      return;
    }

    try {
      await db.historicalPeriods.put(parsed.data);
      setIsCreating(false);
      setSelectedId(parsed.data.id);
      setErrors([]);
      onDataChanged();
      notify('success', existing ? 'Historical period updated.' : 'Historical period created.');
    } catch (err) {
      notify('error', `Could not save period: ${err instanceof Error ? err.message : 'error'}`);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await db.historicalPeriods.delete(deleteTarget.id);
      if (selectedId === deleteTarget.id) setSelectedId(null);
      setDeleteTarget(null);
      onDataChanged();
      notify('success', 'Historical period deleted.');
    } catch (err) {
      notify('error', `Delete failed: ${err instanceof Error ? err.message : 'error'}`);
    }
  };

  const exportPeriods = (format: 'json' | 'md' | 'csv') => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (format === 'json') {
      triggerFileDownload(
        buildHistoricalJsonExport('hiws-historical-periods', filtered),
        `hiws-periods-${stamp}.json`,
        'application/json'
      );
    } else if (format === 'md') {
      triggerFileDownload(
        buildHistoricalMarkdownReport(
          'Historical Periods',
          'BCE, CE, and approximate historical eras tracked in HIWS',
          filtered as unknown as Array<Record<string, unknown>>
        ),
        `hiws-periods-${stamp}.md`,
        'text/markdown'
      );
    } else {
      const csv = buildSafeCsv(
        ['ID', 'Name', 'Start Date', 'End Date', 'Region', 'Alternative Names', 'Notes'],
        filtered.map((p) => [p.id, p.name, p.startDate, p.endDate, p.region, p.alternativeNames.join('; '), p.notes])
      );
      triggerFileDownload(csv, `hiws-periods-${stamp}.csv`, 'text/csv');
    }
    notify('success', `Exported ${filtered.length} periods as ${format.toUpperCase()}.`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-sand-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search periods by name, region, or date"
            className="w-full rounded-md border border-border-subtle bg-surface py-2 pl-9 pr-3 text-xs text-sand-primary placeholder:text-sand-muted focus:border-gold focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportPeriods('json')}
            className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary hover:bg-surface-hover"
          >
            <Download className="h-3 w-3" /> JSON
          </button>
          <button
            type="button"
            onClick={() => exportPeriods('md')}
            className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary hover:bg-surface-hover"
          >
            <Download className="h-3 w-3" /> MD
          </button>
          <button
            type="button"
            onClick={() => exportPeriods('csv')}
            className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary hover:bg-surface-hover"
          >
            <Download className="h-3 w-3" /> CSV
          </button>
          <button
            type="button"
            onClick={startCreate}
            className="inline-flex items-center gap-1.5 rounded-md bg-gold px-3.5 py-1.5 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
          >
            <Plus className="h-3.5 w-3.5" /> Add Period
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-4 rounded-lg border border-border-subtle bg-surface overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-xs text-sand-muted">No historical periods found.</div>
          ) : (
            <ul className="divide-y divide-border-subtle">
              {filtered.map((p) => {
                const active = !isCreating && selectedId === p.id;
                return (
                  <li key={p.id} className={active ? 'bg-surface-raised' : ''}>
                    <button
                      type="button"
                      onClick={() => loadIntoForm(p)}
                      className="block w-full px-4 py-3 text-left hover:bg-surface-hover"
                    >
                      <div className={`text-sm font-medium ${active ? 'text-gold' : 'text-sand-primary'}`}>{p.name}</div>
                      <div className="mt-0.5 font-mono text-[11px] text-teal-text">
                        {p.startDate} – {p.endDate}
                      </div>
                      <div className="mt-0.5 text-[11px] text-sand-muted truncate">{p.region}</div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="xl:col-span-8 rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
          <div className="flex items-start justify-between gap-2 border-b border-border-subtle pb-3">
            <div>
              <h2 className="text-lg font-semibold text-sand-primary">
                {isCreating ? 'New Historical Period' : name || 'Period Details'}
              </h2>
              <p className="text-[11px] text-sand-muted">
                Supports BCE, CE, centuries, and approximate dates (e.g. "c. 4th c. BCE", "750 CE").
              </p>
            </div>
            {!isCreating && selectedId && (
              <button
                type="button"
                onClick={() => {
                  const target = periods.find((p) => p.id === selectedId);
                  if (target) setDeleteTarget(target);
                }}
                aria-label={`Delete period ${name}`}
                className="inline-flex items-center gap-1 rounded-md border border-danger/40 px-2.5 py-1.5 text-xs text-danger hover:bg-danger-soft"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            )}
          </div>

          {errors.length > 0 && (
            <div className="rounded-md border border-danger/50 bg-danger-soft px-3 py-2 text-xs text-sand-primary">
              <ul className="list-disc pl-4 space-y-0.5">{errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="hp-name" className="block text-xs font-medium text-sand-secondary">Period Name</label>
              <input id="hp-name" type="text" value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hp-start" className="block text-xs font-medium text-sand-secondary">Start Date (BCE/CE/approx)</label>
              <input id="hp-start" type="text" value={startDate} onChange={(e) => setStartDate(e.target.value)} placeholder="e.g. c. 570 CE or 300 BCE" className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hp-end" className="block text-xs font-medium text-sand-secondary">End Date (BCE/CE/approx)</label>
              <input id="hp-end" type="text" value={endDate} onChange={(e) => setEndDate(e.target.value)} placeholder="e.g. 1258 CE" className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hp-region" className="block text-xs font-medium text-sand-secondary">Region</label>
              <input id="hp-region" type="text" value={region} onChange={(e) => setRegion(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hp-alts" className="block text-xs font-medium text-sand-secondary">Alternative Names (one per line)</label>
              <textarea id="hp-alts" rows={1} value={alternativeNames} onChange={(e) => setAlternativeNames(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="hp-hctx" className="block text-xs font-medium text-sand-secondary">Historical Context</label>
              <textarea id="hp-hctx" rows={2} value={historicalContext} onChange={(e) => setHistoricalContext(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hp-pctx" className="block text-xs font-medium text-sand-secondary">Political Context</label>
              <textarea id="hp-pctx" rows={2} value={politicalContext} onChange={(e) => setPoliticalContext(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hp-cctx" className="block text-xs font-medium text-sand-secondary">Cultural Context</label>
              <textarea id="hp-cctx" rows={2} value={culturalContext} onChange={(e) => setCulturalContext(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hp-evts" className="block text-xs font-medium text-sand-secondary">Major Events (one per line)</label>
              <textarea id="hp-evts" rows={2} value={majorEvents} onChange={(e) => setMajorEvents(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hp-figs" className="block text-xs font-medium text-sand-secondary">Important Figures (one per line)</label>
              <textarea id="hp-figs" rows={2} value={importantFigures} onChange={(e) => setImportantFigures(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hp-refs" className="block text-xs font-medium text-sand-secondary">References (one per line)</label>
              <textarea id="hp-refs" rows={2} value={references} onChange={(e) => setReferences(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hp-notes" className="block text-xs font-medium text-sand-secondary">Notes</label>
              <textarea id="hp-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
          </div>

          <div className="flex justify-end border-t border-border-subtle pt-3">
            <button
              type="button"
              onClick={() => void handleSave()}
              className="rounded-md bg-gold px-5 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
            >
              {isCreating ? 'Save New Period' : 'Save Period Changes'}
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete period "${deleteTarget?.name ?? ''}"?`}
        description="This removes the historical period from your local IndexedDB database."
        confirmLabel="Delete Period"
        destructive
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
