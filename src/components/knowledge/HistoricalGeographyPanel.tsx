import { useMemo, useState } from 'react';
import { Download, MapPin, Plus, Search, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import {
  CONFIDENCE_LEVELS,
  type ConfidenceLevel,
  type HistoricalLocationRecord,
  type HistoricalPeriodRecord,
  type HistoricalSourceRecord,
} from '../../types/models';
import { historicalLocationSchema } from '../../validators/schemas';
import { slugifyId, triggerFileDownload } from '../../services/skillMarkdown';
import {
  buildHistoricalJsonExport,
  buildHistoricalMarkdownReport,
  buildSafeCsv,
} from '../../services/historicalResearch';
import { ConfirmDialog } from '../ConfirmDialog';

interface HistoricalGeographyPanelProps {
  locations: HistoricalLocationRecord[];
  periods: HistoricalPeriodRecord[];
  sources: HistoricalSourceRecord[];
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const splitLines = (text: string) =>
  text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

export function HistoricalGeographyPanel({
  locations,
  periods,
  sources,
  onDataChanged,
  notify,
}: HistoricalGeographyPanelProps) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(locations[0]?.id ?? null);
  const [isCreating, setIsCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<HistoricalLocationRecord | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const initial = locations.find((l) => l.id === selectedId) ?? locations[0];
  const [historicalName, setHistoricalName] = useState(initial?.historicalName ?? '');
  const [modernName, setModernName] = useState(initial?.modernName ?? '');
  const [region, setRegion] = useState(initial?.region ?? '');
  const [periodId, setPeriodId] = useState(initial?.periodId ?? '');
  const [latText, setLatText] = useState(initial?.latitude !== undefined ? String(initial.latitude) : '');
  const [lngText, setLngText] = useState(initial?.longitude !== undefined ? String(initial.longitude) : '');
  const [politicalControl, setPoliticalControl] = useState(initial?.politicalControl ?? '');
  const [relatedEventsText, setRelatedEventsText] = useState((initial?.relatedEvents ?? []).join('\n'));
  const [description, setDescription] = useState(initial?.description ?? '');
  const [sourceIds, setSourceIds] = useState<string[]>(initial?.sourceIds ?? []);
  const [confidenceLevel, setConfidenceLevel] = useState<ConfidenceLevel>(initial?.confidenceLevel ?? 'Medium');
  const [notes, setNotes] = useState(initial?.notes ?? '');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return locations.filter((l) => {
      if (!q) return true;
      return (
        l.historicalName.toLowerCase().includes(q) ||
        l.modernName.toLowerCase().includes(q) ||
        l.region.toLowerCase().includes(q) ||
        l.politicalControl.toLowerCase().includes(q)
      );
    });
  }, [locations, search]);

  const loadIntoForm = (rec: HistoricalLocationRecord) => {
    setIsCreating(false);
    setSelectedId(rec.id);
    setHistoricalName(rec.historicalName);
    setModernName(rec.modernName);
    setRegion(rec.region);
    setPeriodId(rec.periodId ?? '');
    setLatText(rec.latitude !== undefined ? String(rec.latitude) : '');
    setLngText(rec.longitude !== undefined ? String(rec.longitude) : '');
    setPoliticalControl(rec.politicalControl);
    setRelatedEventsText(rec.relatedEvents.join('\n'));
    setDescription(rec.description);
    setSourceIds(rec.sourceIds);
    setConfidenceLevel(rec.confidenceLevel);
    setNotes(rec.notes);
    setErrors([]);
  };

  const startCreate = () => {
    setIsCreating(true);
    setSelectedId(null);
    setHistoricalName('');
    setModernName('');
    setRegion('');
    setPeriodId('');
    setLatText('');
    setLngText('');
    setPoliticalControl('');
    setRelatedEventsText('');
    setDescription('');
    setSourceIds([]);
    setConfidenceLevel('Low');
    setNotes('');
    setErrors([]);
  };

  const handleSave = async () => {
    const now = new Date().toISOString();
    const existing = !isCreating && selectedId ? locations.find((l) => l.id === selectedId) : undefined;
    const periodRec = periods.find((p) => p.id === periodId);

    const parsedLat = latText.trim() !== '' ? Number(latText.trim()) : undefined;
    const parsedLng = lngText.trim() !== '' ? Number(lngText.trim()) : undefined;

    if (parsedLat !== undefined && !Number.isFinite(parsedLat)) {
      setErrors(['latitude: Enter a valid numeric latitude or leave blank.']);
      return;
    }
    if (parsedLng !== undefined && !Number.isFinite(parsedLng)) {
      setErrors(['longitude: Enter a valid numeric longitude or leave blank.']);
      return;
    }

    const candidate: HistoricalLocationRecord = {
      id: existing?.id ?? `loc-${slugifyId(historicalName || 'location')}-${Date.now().toString(36).slice(-4)}`,
      historicalName: historicalName.trim(),
      modernName: modernName.trim(),
      region: region.trim(),
      periodId: periodId || undefined,
      periodName: periodRec?.name,
      latitude: parsedLat,
      longitude: parsedLng,
      politicalControl: politicalControl.trim(),
      relatedEvents: splitLines(relatedEventsText),
      description: description.trim(),
      sourceIds,
      confidenceLevel,
      notes: notes.trim(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    const parsed = historicalLocationSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `${i.path.join('.') || 'field'}: ${i.message}`));
      notify('error', 'Fix validation errors before saving location.');
      return;
    }

    try {
      await db.historicalLocations.put(parsed.data);
      setIsCreating(false);
      setSelectedId(parsed.data.id);
      setErrors([]);
      onDataChanged();
      notify('success', existing ? 'Location updated.' : 'Location added.');
    } catch (err) {
      notify('error', `Could not save location: ${err instanceof Error ? err.message : 'error'}`);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await db.historicalLocations.delete(deleteTarget.id);
      if (selectedId === deleteTarget.id) setSelectedId(null);
      setDeleteTarget(null);
      onDataChanged();
      notify('success', 'Location deleted.');
    } catch (err) {
      notify('error', `Delete failed: ${err instanceof Error ? err.message : 'error'}`);
    }
  };

  const exportLocations = (format: 'json' | 'md' | 'csv') => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (format === 'json') {
      triggerFileDownload(
        buildHistoricalJsonExport('hiws-historical-locations', filtered),
        `hiws-locations-${stamp}.json`,
        'application/json'
      );
    } else if (format === 'md') {
      triggerFileDownload(
        buildHistoricalMarkdownReport(
          'Historical Geography & Locations',
          'Historical and modern names with optional verified coordinates',
          filtered as unknown as Array<Record<string, unknown>>
        ),
        `hiws-locations-${stamp}.md`,
        'text/markdown'
      );
    } else {
      const csv = buildSafeCsv(
        ['ID', 'Historical Name', 'Modern Name', 'Region', 'Period', 'Latitude', 'Longitude', 'Political Control', 'Confidence'],
        filtered.map((l) => [
          l.id,
          l.historicalName,
          l.modernName,
          l.region,
          l.periodName ?? '',
          l.latitude ?? '',
          l.longitude ?? '',
          l.politicalControl,
          l.confidenceLevel,
        ])
      );
      triggerFileDownload(csv, `hiws-locations-${stamp}.csv`, 'text/csv');
    }
    notify('success', `Exported ${filtered.length} locations as ${format.toUpperCase()}.`);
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
            placeholder="Search historical/modern names or regions"
            className="w-full rounded-md border border-border-subtle bg-surface py-2 pl-9 pr-3 text-xs text-sand-primary placeholder:text-sand-muted focus:border-gold focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => exportLocations('json')} className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary hover:bg-surface-hover"><Download className="h-3 w-3" /> JSON</button>
          <button type="button" onClick={() => exportLocations('md')} className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary hover:bg-surface-hover"><Download className="h-3 w-3" /> MD</button>
          <button type="button" onClick={() => exportLocations('csv')} className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary hover:bg-surface-hover"><Download className="h-3 w-3" /> CSV</button>
          <button type="button" onClick={startCreate} className="inline-flex items-center gap-1.5 rounded-md bg-gold px-3.5 py-1.5 text-xs font-semibold text-[#14130f] hover:bg-gold-hover">
            <Plus className="h-3.5 w-3.5" /> Add Location
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-4 rounded-lg border border-border-subtle bg-surface overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-xs text-sand-muted">No historical locations found.</div>
          ) : (
            <ul className="divide-y divide-border-subtle">
              {filtered.map((loc) => {
                const active = !isCreating && selectedId === loc.id;
                const hasCoords = loc.latitude !== undefined && loc.longitude !== undefined;
                return (
                  <li key={loc.id} className={active ? 'bg-surface-raised' : ''}>
                    <button type="button" onClick={() => loadIntoForm(loc)} className="block w-full px-4 py-3 text-left hover:bg-surface-hover">
                      <div className={`flex items-center gap-1.5 text-sm font-medium ${active ? 'text-gold' : 'text-sand-primary'}`}>
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-teal-text" />
                        {loc.historicalName}
                      </div>
                      <div className="mt-0.5 text-[11px] text-sand-muted truncate">
                        {loc.region}{loc.modernName && loc.modernName !== loc.historicalName ? ` · Modern: ${loc.modernName}` : ''}
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-sand-muted">
                        {hasCoords ? `${loc.latitude}, ${loc.longitude}` : 'Coordinates omitted (unverified)'}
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
                {isCreating ? 'New Historical Location' : historicalName || 'Location Details'}
              </h2>
              <p className="text-[11px] text-sand-muted">Leave latitude and longitude blank unless verified from a reliable gazetteer or source.</p>
            </div>
            {!isCreating && selectedId && (
              <button
                type="button"
                onClick={() => {
                  const target = locations.find((l) => l.id === selectedId);
                  if (target) setDeleteTarget(target);
                }}
                aria-label={`Delete location ${historicalName}`}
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
            <div>
              <label htmlFor="hl-hname" className="block text-xs font-medium text-sand-secondary">Historical Name</label>
              <input id="hl-hname" type="text" value={historicalName} onChange={(e) => setHistoricalName(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hl-mname" className="block text-xs font-medium text-sand-secondary">Modern Name (optional)</label>
              <input id="hl-mname" type="text" value={modernName} onChange={(e) => setModernName(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hl-region" className="block text-xs font-medium text-sand-secondary">Region</label>
              <input id="hl-region" type="text" value={region} onChange={(e) => setRegion(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hl-period" className="block text-xs font-medium text-sand-secondary">Primary Period</label>
              <select id="hl-period" value={periodId} onChange={(e) => setPeriodId(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
                <option value="">Unassigned</option>
                {periods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="hl-lat" className="block text-xs font-medium text-sand-secondary">Latitude (optional, -90 to 90)</label>
              <input id="hl-lat" type="text" inputMode="decimal" value={latText} onChange={(e) => setLatText(e.target.value)} placeholder="Leave blank if unverified" className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs font-mono text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hl-lng" className="block text-xs font-medium text-sand-secondary">Longitude (optional, -180 to 180)</label>
              <input id="hl-lng" type="text" inputMode="decimal" value={lngText} onChange={(e) => setLngText(e.target.value)} placeholder="Leave blank if unverified" className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs font-mono text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hl-ctrl" className="block text-xs font-medium text-sand-secondary">Political Control</label>
              <input id="hl-ctrl" type="text" value={politicalControl} onChange={(e) => setPoliticalControl(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hl-conf" className="block text-xs font-medium text-sand-secondary">Confidence Level</label>
              <select id="hl-conf" value={confidenceLevel} onChange={(e) => setConfidenceLevel(e.target.value as ConfidenceLevel)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
                {CONFIDENCE_LEVELS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="hl-desc" className="block text-xs font-medium text-sand-secondary">Description</label>
              <textarea id="hl-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hl-evts" className="block text-xs font-medium text-sand-secondary">Related Events (one per line)</label>
              <textarea id="hl-evts" rows={2} value={relatedEventsText} onChange={(e) => setRelatedEventsText(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hl-notes" className="block text-xs font-medium text-sand-secondary">Source & Verification Notes</label>
              <textarea id="hl-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div className="sm:col-span-2">
              <span className="block text-xs font-medium text-sand-secondary mb-1.5">Linked Sources ({sourceIds.length})</span>
              <div className="max-h-28 overflow-y-auto rounded-md border border-border-subtle bg-[#12120f] p-2 space-y-1">
                {sources.map((s) => (
                  <label key={s.id} className="flex items-center gap-2 text-xs text-sand-secondary px-1 py-0.5 cursor-pointer hover:text-sand-primary">
                    <input
                      type="checkbox"
                      checked={sourceIds.includes(s.id)}
                      onChange={() =>
                        setSourceIds((prev) =>
                          prev.includes(s.id) ? prev.filter((x) => x !== s.id) : [...prev, s.id]
                        )
                      }
                      className="accent-gold"
                    />
                    <span className="truncate">{s.title}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end border-t border-border-subtle pt-3">
            <button type="button" onClick={() => void handleSave()} className="rounded-md bg-gold px-5 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover">
              {isCreating ? 'Save New Location' : 'Save Location Changes'}
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete location "${deleteTarget?.historicalName ?? ''}"?`}
        description="This permanently removes the location from your local IndexedDB database."
        confirmLabel="Delete Location"
        destructive
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
