import { useMemo, useState } from 'react';
import { Download, Plus, Search, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import {
  CONFIDENCE_LEVELS,
  type ConfidenceLevel,
  type HistoricalEventRecord,
  type HistoricalLocationRecord,
  type HistoricalPeriodRecord,
  type HistoricalSourceRecord,
} from '../../types/models';
import { historicalEventSchema } from '../../validators/schemas';
import { slugifyId, triggerFileDownload } from '../../services/skillMarkdown';
import {
  buildHistoricalJsonExport,
  buildHistoricalMarkdownReport,
  buildSafeCsv,
  compareHistoricalDates,
} from '../../services/historicalResearch';
import { ConfirmDialog } from '../ConfirmDialog';

interface HistoricalEventsPanelProps {
  events: HistoricalEventRecord[];
  periods: HistoricalPeriodRecord[];
  locations: HistoricalLocationRecord[];
  sources: HistoricalSourceRecord[];
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const splitLines = (text: string) =>
  text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

export function HistoricalEventsPanel({
  events,
  periods,
  locations,
  sources,
  onDataChanged,
  notify,
}: HistoricalEventsPanelProps) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(events[0]?.id ?? null);
  const [isCreating, setIsCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<HistoricalEventRecord | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const initial = events.find((e) => e.id === selectedId) ?? events[0];
  const [title, setTitle] = useState(initial?.title ?? '');
  const [dateText, setDateText] = useState(initial?.dateText ?? '');
  const [endDateText, setEndDateText] = useState(initial?.endDateText ?? '');
  const [periodId, setPeriodId] = useState(initial?.periodId ?? '');
  const [locationId, setLocationId] = useState(initial?.locationId ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [participantsText, setParticipantsText] = useState((initial?.participants ?? []).join('\n'));
  const [causes, setCauses] = useState(initial?.causes ?? '');
  const [consequences, setConsequences] = useState(initial?.consequences ?? '');
  const [sourceIds, setSourceIds] = useState<string[]>(initial?.sourceIds ?? []);
  const [relatedEventIds, setRelatedEventIds] = useState<string[]>(initial?.relatedEventIds ?? []);
  const [confidenceLevel, setConfidenceLevel] = useState<ConfidenceLevel>(initial?.confidenceLevel ?? 'Medium');
  const [uncertaintyNotes, setUncertaintyNotes] = useState(initial?.uncertaintyNotes ?? '');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...events]
      .filter((e) => {
        if (!q) return true;
        return (
          e.title.toLowerCase().includes(q) ||
          e.dateText.toLowerCase().includes(q) ||
          (e.locationName ?? '').toLowerCase().includes(q) ||
          (e.periodName ?? '').toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => compareHistoricalDates(a.dateText, b.dateText));
  }, [events, search]);

  const loadIntoForm = (ev: HistoricalEventRecord) => {
    setIsCreating(false);
    setSelectedId(ev.id);
    setTitle(ev.title);
    setDateText(ev.dateText);
    setEndDateText(ev.endDateText ?? '');
    setPeriodId(ev.periodId ?? '');
    setLocationId(ev.locationId ?? '');
    setDescription(ev.description);
    setParticipantsText(ev.participants.join('\n'));
    setCauses(ev.causes);
    setConsequences(ev.consequences);
    setSourceIds(ev.sourceIds);
    setRelatedEventIds(ev.relatedEventIds);
    setConfidenceLevel(ev.confidenceLevel);
    setUncertaintyNotes(ev.uncertaintyNotes ?? '');
    setErrors([]);
  };

  const startCreate = () => {
    setIsCreating(true);
    setSelectedId(null);
    setTitle('');
    setDateText('');
    setEndDateText('');
    setPeriodId('');
    setLocationId('');
    setDescription('');
    setParticipantsText('');
    setCauses('');
    setConsequences('');
    setSourceIds([]);
    setRelatedEventIds([]);
    setConfidenceLevel('Low');
    setUncertaintyNotes('');
    setErrors([]);
  };

  const toggleId = (list: string[], id: string, setter: (next: string[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSave = async () => {
    const now = new Date().toISOString();
    const existing = !isCreating && selectedId ? events.find((e) => e.id === selectedId) : undefined;
    const periodRec = periods.find((p) => p.id === periodId);
    const locRec = locations.find((l) => l.id === locationId);

    const candidate: HistoricalEventRecord = {
      id: existing?.id ?? `evt-${slugifyId(title || 'event')}-${Date.now().toString(36).slice(-4)}`,
      title: title.trim(),
      dateText: dateText.trim(),
      endDateText: endDateText.trim() || undefined,
      periodId: periodId || undefined,
      periodName: periodRec?.name,
      locationId: locationId || undefined,
      locationName: locRec?.historicalName,
      description: description.trim(),
      participants: splitLines(participantsText),
      causes: causes.trim(),
      consequences: consequences.trim(),
      relatedEventIds,
      claimIds: existing?.claimIds ?? [],
      sourceIds,
      confidenceLevel,
      uncertaintyNotes: uncertaintyNotes.trim() || undefined,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    const parsed = historicalEventSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `${i.path.join('.') || 'field'}: ${i.message}`));
      notify('error', 'Fix validation errors before saving event.');
      return;
    }

    try {
      await db.historicalEvents.put(parsed.data);
      setIsCreating(false);
      setSelectedId(parsed.data.id);
      setErrors([]);
      onDataChanged();
      notify('success', existing ? 'Historical event updated.' : 'Historical event created.');
    } catch (err) {
      notify('error', `Could not save event: ${err instanceof Error ? err.message : 'error'}`);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await db.historicalEvents.delete(deleteTarget.id);
      if (selectedId === deleteTarget.id) setSelectedId(null);
      setDeleteTarget(null);
      onDataChanged();
      notify('success', 'Historical event deleted.');
    } catch (err) {
      notify('error', `Delete failed: ${err instanceof Error ? err.message : 'error'}`);
    }
  };

  const exportEvents = (format: 'json' | 'md' | 'csv') => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (format === 'json') {
      triggerFileDownload(
        buildHistoricalJsonExport('hiws-historical-events', filtered),
        `hiws-events-${stamp}.json`,
        'application/json'
      );
    } else if (format === 'md') {
      triggerFileDownload(
        buildHistoricalMarkdownReport(
          'Historical Events',
          'Chronological events, causes, consequences, and confidence levels',
          filtered as unknown as Array<Record<string, unknown>>
        ),
        `hiws-events-${stamp}.md`,
        'text/markdown'
      );
    } else {
      const csv = buildSafeCsv(
        ['ID', 'Title', 'Date', 'End Date', 'Period', 'Location', 'Confidence', 'Participants', 'Causes', 'Consequences'],
        filtered.map((e) => [
          e.id,
          e.title,
          e.dateText,
          e.endDateText ?? '',
          e.periodName ?? '',
          e.locationName ?? '',
          e.confidenceLevel,
          e.participants.join('; '),
          e.causes,
          e.consequences,
        ])
      );
      triggerFileDownload(csv, `hiws-events-${stamp}.csv`, 'text/csv');
    }
    notify('success', `Exported ${filtered.length} events as ${format.toUpperCase()}.`);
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
            placeholder="Search events by title, date, period, or location"
            className="w-full rounded-md border border-border-subtle bg-surface py-2 pl-9 pr-3 text-xs text-sand-primary placeholder:text-sand-muted focus:border-gold focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => exportEvents('json')} className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary hover:bg-surface-hover"><Download className="h-3 w-3" /> JSON</button>
          <button type="button" onClick={() => exportEvents('md')} className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary hover:bg-surface-hover"><Download className="h-3 w-3" /> MD</button>
          <button type="button" onClick={() => exportEvents('csv')} className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary hover:bg-surface-hover"><Download className="h-3 w-3" /> CSV</button>
          <button type="button" onClick={startCreate} className="inline-flex items-center gap-1.5 rounded-md bg-gold px-3.5 py-1.5 text-xs font-semibold text-[#14130f] hover:bg-gold-hover">
            <Plus className="h-3.5 w-3.5" /> Add Event
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-4 rounded-lg border border-border-subtle bg-surface overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-xs text-sand-muted">No historical events found.</div>
          ) : (
            <ul className="divide-y divide-border-subtle">
              {filtered.map((ev) => {
                const active = !isCreating && selectedId === ev.id;
                return (
                  <li key={ev.id} className={active ? 'bg-surface-raised' : ''}>
                    <button type="button" onClick={() => loadIntoForm(ev)} className="block w-full px-4 py-3 text-left hover:bg-surface-hover">
                      <div className={`text-sm font-medium ${active ? 'text-gold' : 'text-sand-primary'}`}>{ev.title}</div>
                      <div className="mt-0.5 font-mono text-[11px] text-teal-text">
                        {ev.dateText}{ev.endDateText ? ` – ${ev.endDateText}` : ''}
                      </div>
                      <div className="mt-0.5 text-[11px] text-sand-muted">
                        {ev.locationName || 'Location unset'} · Confidence: {ev.confidenceLevel}
                      </div>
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
                {isCreating ? 'New Historical Event' : title || 'Event Details'}
              </h2>
              <p className="text-[11px] text-sand-muted">Link verified sources, causes, consequences, and uncertainty notes.</p>
            </div>
            {!isCreating && selectedId && (
              <button
                type="button"
                onClick={() => {
                  const target = events.find((e) => e.id === selectedId);
                  if (target) setDeleteTarget(target);
                }}
                aria-label={`Delete event ${title}`}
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
              <label htmlFor="he-title" className="block text-xs font-medium text-sand-secondary">Event Title</label>
              <input id="he-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="he-date" className="block text-xs font-medium text-sand-secondary">Date (or approx start)</label>
              <input id="he-date" type="text" value={dateText} onChange={(e) => setDateText(e.target.value)} placeholder="e.g. 622 CE or c. 762 CE" className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="he-enddate" className="block text-xs font-medium text-sand-secondary">End Date (optional range)</label>
              <input id="he-enddate" type="text" value={endDateText} onChange={(e) => setEndDateText(e.target.value)} placeholder="Optional" className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="he-period" className="block text-xs font-medium text-sand-secondary">Historical Period</label>
              <select id="he-period" value={periodId} onChange={(e) => setPeriodId(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
                <option value="">Unassigned</option>
                {periods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="he-location" className="block text-xs font-medium text-sand-secondary">Location</label>
              <select id="he-location" value={locationId} onChange={(e) => setLocationId(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
                <option value="">Unspecified</option>
                {locations.map((l) => <option key={l.id} value={l.id}>{l.historicalName}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="he-conf" className="block text-xs font-medium text-sand-secondary">Confidence Level</label>
              <select id="he-conf" value={confidenceLevel} onChange={(e) => setConfidenceLevel(e.target.value as ConfidenceLevel)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
                {CONFIDENCE_LEVELS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="he-participants" className="block text-xs font-medium text-sand-secondary">Participants (one per line)</label>
              <textarea id="he-participants" rows={2} value={participantsText} onChange={(e) => setParticipantsText(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="he-desc" className="block text-xs font-medium text-sand-secondary">Description</label>
              <textarea id="he-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="he-causes" className="block text-xs font-medium text-sand-secondary">Causes</label>
              <textarea id="he-causes" rows={2} value={causes} onChange={(e) => setCauses(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="he-conseq" className="block text-xs font-medium text-sand-secondary">Consequences</label>
              <textarea id="he-conseq" rows={2} value={consequences} onChange={(e) => setConsequences(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="he-uncert" className="block text-xs font-medium text-sand-secondary">Uncertainty / Evidence Gap Notes</label>
              <textarea id="he-uncert" rows={2} value={uncertaintyNotes} onChange={(e) => setUncertaintyNotes(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>

            {/* Source links */}
            <div className="sm:col-span-2">
              <span className="block text-xs font-medium text-sand-secondary mb-1.5">Linked Sources ({sourceIds.length})</span>
              <div className="max-h-32 overflow-y-auto rounded-md border border-border-subtle bg-[#12120f] p-2 space-y-1">
                {sources.length === 0 ? (
                  <p className="text-[11px] text-sand-muted px-1">Add sources in the Sources tab first.</p>
                ) : (
                  sources.map((s) => (
                    <label key={s.id} className="flex items-center gap-2 text-xs text-sand-secondary px-1 py-0.5 cursor-pointer hover:text-sand-primary">
                      <input type="checkbox" checked={sourceIds.includes(s.id)} onChange={() => toggleId(sourceIds, s.id, setSourceIds)} className="accent-gold" />
                      <span className="truncate">{s.title}</span>
                    </label>
                  ))
                )}
              </div>
            </div>

            {/* Related events */}
            <div className="sm:col-span-2">
              <span className="block text-xs font-medium text-sand-secondary mb-1.5">Related Events ({relatedEventIds.length})</span>
              <div className="max-h-28 overflow-y-auto rounded-md border border-border-subtle bg-[#12120f] p-2 space-y-1">
                {events.filter((ev) => ev.id !== selectedId).map((ev) => (
                  <label key={ev.id} className="flex items-center gap-2 text-xs text-sand-secondary px-1 py-0.5 cursor-pointer hover:text-sand-primary">
                    <input type="checkbox" checked={relatedEventIds.includes(ev.id)} onChange={() => toggleId(relatedEventIds, ev.id, setRelatedEventIds)} className="accent-gold" />
                    <span className="truncate">{ev.title} ({ev.dateText})</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end border-t border-border-subtle pt-3">
            <button type="button" onClick={() => void handleSave()} className="rounded-md bg-gold px-5 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover">
              {isCreating ? 'Save New Event' : 'Save Event Changes'}
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete event "${deleteTarget?.title ?? ''}"?`}
        description="This permanently removes the event from your local IndexedDB database."
        confirmLabel="Delete Event"
        destructive
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
