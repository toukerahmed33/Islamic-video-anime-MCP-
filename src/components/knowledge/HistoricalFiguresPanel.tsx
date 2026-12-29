import { useMemo, useState } from 'react';
import { Download, Plus, Search, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import {
  CONFIDENCE_LEVELS,
  type ConfidenceLevel,
  type HistoricalFigureRecord,
  type HistoricalPeriodRecord,
} from '../../types/models';
import { historicalFigureSchema } from '../../validators/schemas';
import { slugifyId, triggerFileDownload } from '../../services/skillMarkdown';
import {
  buildHistoricalJsonExport,
  buildHistoricalMarkdownReport,
  buildSafeCsv,
} from '../../services/historicalResearch';
import { ConfirmDialog } from '../ConfirmDialog';

interface HistoricalFiguresPanelProps {
  figures: HistoricalFigureRecord[];
  periods: HistoricalPeriodRecord[];
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const splitLines = (text: string) =>
  text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

export function HistoricalFiguresPanel({
  figures,
  periods,
  onDataChanged,
  notify,
}: HistoricalFiguresPanelProps) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(figures[0]?.id ?? null);
  const [isCreating, setIsCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<HistoricalFigureRecord | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const initial = figures.find((f) => f.id === selectedId) ?? figures[0];
  const [name, setName] = useState(initial?.name ?? '');
  const [alternativeNames, setAlternativeNames] = useState((initial?.alternativeNames ?? []).join('\n'));
  const [birthDate, setBirthDate] = useState(initial?.birthDate ?? '');
  const [deathDate, setDeathDate] = useState(initial?.deathDate ?? '');
  const [historicalRole, setHistoricalRole] = useState(initial?.historicalRole ?? '');
  const [periodId, setPeriodId] = useState(initial?.periodId ?? '');
  const [locationsText, setLocationsText] = useState((initial?.locations ?? []).join('\n'));
  const [biography, setBiography] = useState(initial?.biography ?? '');
  const [knownActivities, setKnownActivities] = useState(initial?.knownActivities ?? '');
  const [relationshipsText, setRelationshipsText] = useState(initial?.relationshipsText ?? '');
  const [referencesText, setReferencesText] = useState((initial?.references ?? []).join('\n'));
  const [confidenceLevel, setConfidenceLevel] = useState<ConfidenceLevel>(initial?.confidenceLevel ?? 'Medium');
  const [uncertaintyNotes, setUncertaintyNotes] = useState(initial?.uncertaintyNotes ?? '');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return figures.filter((f) => {
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.historicalRole.toLowerCase().includes(q) ||
        (f.periodName ?? '').toLowerCase().includes(q) ||
        f.alternativeNames.some((a) => a.toLowerCase().includes(q)) ||
        f.locations.some((l) => l.toLowerCase().includes(q))
      );
    });
  }, [figures, search]);

  const loadIntoForm = (rec: HistoricalFigureRecord) => {
    setIsCreating(false);
    setSelectedId(rec.id);
    setName(rec.name);
    setAlternativeNames(rec.alternativeNames.join('\n'));
    setBirthDate(rec.birthDate);
    setDeathDate(rec.deathDate);
    setHistoricalRole(rec.historicalRole);
    setPeriodId(rec.periodId ?? '');
    setLocationsText(rec.locations.join('\n'));
    setBiography(rec.biography);
    setKnownActivities(rec.knownActivities);
    setRelationshipsText(rec.relationshipsText);
    setReferencesText(rec.references.join('\n'));
    setConfidenceLevel(rec.confidenceLevel);
    setUncertaintyNotes(rec.uncertaintyNotes);
    setErrors([]);
  };

  const startCreate = () => {
    setIsCreating(true);
    setSelectedId(null);
    setName('');
    setAlternativeNames('');
    setBirthDate('');
    setDeathDate('');
    setHistoricalRole('');
    setPeriodId('');
    setLocationsText('');
    setBiography('');
    setKnownActivities('');
    setRelationshipsText('');
    setReferencesText('');
    setConfidenceLevel('Low');
    setUncertaintyNotes('');
    setErrors([]);
  };

  const handleSave = async () => {
    const now = new Date().toISOString();
    const existing = !isCreating && selectedId ? figures.find((f) => f.id === selectedId) : undefined;
    const periodRec = periods.find((p) => p.id === periodId);

    const candidate: HistoricalFigureRecord = {
      id: existing?.id ?? `fig-${slugifyId(name || 'figure')}-${Date.now().toString(36).slice(-4)}`,
      name: name.trim(),
      alternativeNames: splitLines(alternativeNames),
      birthDate: birthDate.trim(),
      deathDate: deathDate.trim(),
      historicalRole: historicalRole.trim(),
      periodId: periodId || undefined,
      periodName: periodRec?.name,
      locations: splitLines(locationsText),
      biography: biography.trim(),
      knownActivities: knownActivities.trim(),
      relationshipsText: relationshipsText.trim(),
      references: splitLines(referencesText),
      confidenceLevel,
      uncertaintyNotes: uncertaintyNotes.trim(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    const parsed = historicalFigureSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `${i.path.join('.') || 'field'}: ${i.message}`));
      notify('error', 'Fix validation errors before saving figure.');
      return;
    }

    try {
      await db.historicalFigures.put(parsed.data);
      setIsCreating(false);
      setSelectedId(parsed.data.id);
      setErrors([]);
      onDataChanged();
      notify('success', existing ? 'Historical figure updated.' : 'Historical figure added.');
    } catch (err) {
      notify('error', `Could not save figure: ${err instanceof Error ? err.message : 'error'}`);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await db.historicalFigures.delete(deleteTarget.id);
      if (selectedId === deleteTarget.id) setSelectedId(null);
      setDeleteTarget(null);
      onDataChanged();
      notify('success', 'Historical figure deleted.');
    } catch (err) {
      notify('error', `Delete failed: ${err instanceof Error ? err.message : 'error'}`);
    }
  };

  const exportFigures = (format: 'json' | 'md' | 'csv') => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (format === 'json') {
      triggerFileDownload(
        buildHistoricalJsonExport('hiws-historical-figures', filtered),
        `hiws-figures-${stamp}.json`,
        'application/json'
      );
    } else if (format === 'md') {
      triggerFileDownload(
        buildHistoricalMarkdownReport(
          'Historical Figures',
          'Biographical profiles with explicit confidence and uncertainty notes',
          filtered as unknown as Array<Record<string, unknown>>
        ),
        `hiws-figures-${stamp}.md`,
        'text/markdown'
      );
    } else {
      const csv = buildSafeCsv(
        ['ID', 'Name', 'Role', 'Birth', 'Death', 'Period', 'Locations', 'Confidence', 'Uncertainty Notes'],
        filtered.map((f) => [
          f.id,
          f.name,
          f.historicalRole,
          f.birthDate,
          f.deathDate,
          f.periodName ?? '',
          f.locations.join('; '),
          f.confidenceLevel,
          f.uncertaintyNotes,
        ])
      );
      triggerFileDownload(csv, `hiws-figures-${stamp}.csv`, 'text/csv');
    }
    notify('success', `Exported ${filtered.length} figures as ${format.toUpperCase()}.`);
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
            placeholder="Search figures by name, role, or location"
            className="w-full rounded-md border border-border-subtle bg-surface py-2 pl-9 pr-3 text-xs text-sand-primary placeholder:text-sand-muted focus:border-gold focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => exportFigures('json')} className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary hover:bg-surface-hover"><Download className="h-3 w-3" /> JSON</button>
          <button type="button" onClick={() => exportFigures('md')} className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary hover:bg-surface-hover"><Download className="h-3 w-3" /> MD</button>
          <button type="button" onClick={() => exportFigures('csv')} className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary hover:bg-surface-hover"><Download className="h-3 w-3" /> CSV</button>
          <button type="button" onClick={startCreate} className="inline-flex items-center gap-1.5 rounded-md bg-gold px-3.5 py-1.5 text-xs font-semibold text-[#14130f] hover:bg-gold-hover">
            <Plus className="h-3.5 w-3.5" /> Add Figure
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-4 rounded-lg border border-border-subtle bg-surface overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-xs text-sand-muted">No historical figures found.</div>
          ) : (
            <ul className="divide-y divide-border-subtle">
              {filtered.map((f) => {
                const active = !isCreating && selectedId === f.id;
                return (
                  <li key={f.id} className={active ? 'bg-surface-raised' : ''}>
                    <button type="button" onClick={() => loadIntoForm(f)} className="block w-full px-4 py-3 text-left hover:bg-surface-hover">
                      <div className={`text-sm font-medium ${active ? 'text-gold' : 'text-sand-primary'}`}>{f.name}</div>
                      <div className="mt-0.5 text-xs text-teal-text">{f.historicalRole}</div>
                      <div className="mt-0.5 font-mono text-[11px] text-sand-muted">
                        {f.birthDate || '?'} – {f.deathDate || '?'} · {f.confidenceLevel}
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
                {isCreating ? 'New Historical Figure' : name || 'Figure Details'}
              </h2>
              <p className="text-[11px] text-sand-muted">Never fabricate biographical details; leave unknown dates blank or approximate.</p>
            </div>
            {!isCreating && selectedId && (
              <button
                type="button"
                onClick={() => {
                  const target = figures.find((f) => f.id === selectedId);
                  if (target) setDeleteTarget(target);
                }}
                aria-label={`Delete figure ${name}`}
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
              <label htmlFor="hf-name" className="block text-xs font-medium text-sand-secondary">Name</label>
              <input id="hf-name" type="text" value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hf-role" className="block text-xs font-medium text-sand-secondary">Historical Role</label>
              <input id="hf-role" type="text" value={historicalRole} onChange={(e) => setHistoricalRole(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hf-birth" className="block text-xs font-medium text-sand-secondary">Birth Date (blank/approx allowed)</label>
              <input id="hf-birth" type="text" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} placeholder="e.g. c. 780 CE" className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hf-death" className="block text-xs font-medium text-sand-secondary">Death Date (blank/approx allowed)</label>
              <input id="hf-death" type="text" value={deathDate} onChange={(e) => setDeathDate(e.target.value)} placeholder="e.g. c. 850 CE" className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hf-period" className="block text-xs font-medium text-sand-secondary">Period</label>
              <select id="hf-period" value={periodId} onChange={(e) => setPeriodId(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
                <option value="">Unassigned</option>
                {periods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="hf-conf" className="block text-xs font-medium text-sand-secondary">Confidence Level</label>
              <select id="hf-conf" value={confidenceLevel} onChange={(e) => setConfidenceLevel(e.target.value as ConfidenceLevel)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
                {CONFIDENCE_LEVELS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="hf-alts" className="block text-xs font-medium text-sand-secondary">Alternative Names (one per line)</label>
              <textarea id="hf-alts" rows={2} value={alternativeNames} onChange={(e) => setAlternativeNames(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hf-locs" className="block text-xs font-medium text-sand-secondary">Locations (one per line)</label>
              <textarea id="hf-locs" rows={2} value={locationsText} onChange={(e) => setLocationsText(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="hf-bio" className="block text-xs font-medium text-sand-secondary">Biography</label>
              <textarea id="hf-bio" rows={3} value={biography} onChange={(e) => setBiography(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hf-act" className="block text-xs font-medium text-sand-secondary">Known Activities</label>
              <textarea id="hf-act" rows={2} value={knownActivities} onChange={(e) => setKnownActivities(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hf-rel" className="block text-xs font-medium text-sand-secondary">Relationships</label>
              <textarea id="hf-rel" rows={2} value={relationshipsText} onChange={(e) => setRelationshipsText(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hf-refs" className="block text-xs font-medium text-sand-secondary">Historical References (one per line)</label>
              <textarea id="hf-refs" rows={2} value={referencesText} onChange={(e) => setReferencesText(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="hf-uncert" className="block text-xs font-medium text-sand-secondary">Confidence & Uncertainty Notes</label>
              <textarea id="hf-uncert" rows={2} value={uncertaintyNotes} onChange={(e) => setUncertaintyNotes(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
          </div>

          <div className="flex justify-end border-t border-border-subtle pt-3">
            <button type="button" onClick={() => void handleSave()} className="rounded-md bg-gold px-5 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover">
              {isCreating ? 'Save New Figure' : 'Save Figure Changes'}
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete figure "${deleteTarget?.name ?? ''}"?`}
        description="This permanently removes the historical figure from your local IndexedDB database."
        confirmLabel="Delete Figure"
        destructive
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
