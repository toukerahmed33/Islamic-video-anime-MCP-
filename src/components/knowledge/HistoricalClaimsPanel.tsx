import { useMemo, useState } from 'react';
import { AlertTriangle, Download, Plus, Search, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import {
  CLAIM_CATEGORIES,
  CLAIM_EPISTEMIC_TYPES,
  CLAIM_VERIFICATION_STATUSES,
  type ClaimCategory,
  type ClaimEpistemicType,
  type ClaimVerificationStatus,
  type HistoricalClaimRecord,
  type HistoricalEventRecord,
  type HistoricalFigureRecord,
  type HistoricalLocationRecord,
  type HistoricalPeriodRecord,
  type HistoricalSourceRecord,
} from '../../types/models';
import { historicalClaimSchema } from '../../validators/schemas';
import { slugifyId, triggerFileDownload } from '../../services/skillMarkdown';
import {
  buildHistoricalJsonExport,
  buildHistoricalMarkdownReport,
  buildSafeCsv,
  computeClaimEvidenceSummary,
} from '../../services/historicalResearch';
import { ConfirmDialog } from '../ConfirmDialog';

interface HistoricalClaimsPanelProps {
  claims: HistoricalClaimRecord[];
  sources: HistoricalSourceRecord[];
  periods: HistoricalPeriodRecord[];
  events: HistoricalEventRecord[];
  figures: HistoricalFigureRecord[];
  locations: HistoricalLocationRecord[];
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const statusTone = (status: ClaimVerificationStatus): string => {
  switch (status) {
    case 'Strongly Supported':
    case 'Supported':
      return 'text-teal-text';
    case 'Disputed':
    case 'Weakly Supported':
      return 'text-gold';
    case 'Refuted':
      return 'text-danger';
    default:
      return 'text-sand-muted';
  }
};

export function HistoricalClaimsPanel({
  claims,
  sources,
  periods,
  events,
  figures,
  locations,
  onDataChanged,
  notify,
}: HistoricalClaimsPanelProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [epistemicFilter, setEpistemicFilter] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string | null>(claims[0]?.id ?? null);
  const [isCreating, setIsCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<HistoricalClaimRecord | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const initial = claims.find((c) => c.id === selectedId) ?? claims[0];
  const [statement, setStatement] = useState(initial?.statement ?? '');
  const [category, setCategory] = useState<ClaimCategory>(initial?.category ?? 'Architecture & Urbanism');
  const [verificationStatus, setVerificationStatus] = useState<ClaimVerificationStatus>(
    initial?.verificationStatus ?? 'Unverified'
  );
  const [epistemicType, setEpistemicType] = useState<ClaimEpistemicType>(
    initial?.epistemicType ?? 'Scholarly interpretation'
  );
  const [relatedPeriodId, setRelatedPeriodId] = useState(initial?.relatedPeriodId ?? '');
  const [relatedEventId, setRelatedEventId] = useState(initial?.relatedEventId ?? '');
  const [relatedFigureId, setRelatedFigureId] = useState(initial?.relatedFigureId ?? '');
  const [relatedLocationId, setRelatedLocationId] = useState(initial?.relatedLocationId ?? '');
  const [supportingSourceIds, setSupportingSourceIds] = useState<string[]>(initial?.supportingSourceIds ?? []);
  const [contradictingSourceIds, setContradictingSourceIds] = useState<string[]>(initial?.contradictingSourceIds ?? []);
  const [evidenceSummary, setEvidenceSummary] = useState(initial?.evidenceSummary ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return claims.filter((c) => {
      if (statusFilter !== 'all' && c.verificationStatus !== statusFilter) return false;
      if (epistemicFilter !== 'all' && c.epistemicType !== epistemicFilter) return false;
      if (!q) return true;
      return (
        c.statement.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.evidenceSummary.toLowerCase().includes(q)
      );
    });
  }, [claims, search, statusFilter, epistemicFilter]);

  const loadIntoForm = (rec: HistoricalClaimRecord) => {
    setIsCreating(false);
    setSelectedId(rec.id);
    setStatement(rec.statement);
    setCategory(rec.category);
    setVerificationStatus(rec.verificationStatus);
    setEpistemicType(rec.epistemicType);
    setRelatedPeriodId(rec.relatedPeriodId ?? '');
    setRelatedEventId(rec.relatedEventId ?? '');
    setRelatedFigureId(rec.relatedFigureId ?? '');
    setRelatedLocationId(rec.relatedLocationId ?? '');
    setSupportingSourceIds(rec.supportingSourceIds);
    setContradictingSourceIds(rec.contradictingSourceIds);
    setEvidenceSummary(rec.evidenceSummary);
    setNotes(rec.notes);
    setErrors([]);
  };

  const startCreate = () => {
    setIsCreating(true);
    setSelectedId(null);
    setStatement('');
    setCategory('Other');
    setVerificationStatus('Unverified');
    setEpistemicType('Speculation');
    setRelatedPeriodId('');
    setRelatedEventId('');
    setRelatedFigureId('');
    setRelatedLocationId('');
    setSupportingSourceIds([]);
    setContradictingSourceIds([]);
    setEvidenceSummary('');
    setNotes('');
    setErrors([]);
  };

  const toggleSource = (list: string[], id: string, setter: (next: string[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const diagnostic = computeClaimEvidenceSummary({
    supportingSourceIds,
    contradictingSourceIds,
  });

  const handleSave = async () => {
    const now = new Date().toISOString();
    const existing = !isCreating && selectedId ? claims.find((c) => c.id === selectedId) : undefined;
    const candidate: HistoricalClaimRecord = {
      id: existing?.id ?? `hclaim-${slugifyId(statement.slice(0, 32) || 'claim')}-${Date.now().toString(36).slice(-4)}`,
      statement: statement.trim(),
      category,
      relatedPeriodId: relatedPeriodId || undefined,
      relatedEventId: relatedEventId || undefined,
      relatedFigureId: relatedFigureId || undefined,
      relatedLocationId: relatedLocationId || undefined,
      supportingSourceIds,
      contradictingSourceIds,
      evidenceSummary: evidenceSummary.trim(),
      verificationStatus,
      epistemicType,
      notes: notes.trim(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    const parsed = historicalClaimSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `${i.path.join('.') || 'field'}: ${i.message}`));
      notify('error', 'Fix validation errors before saving claim.');
      return;
    }

    try {
      await db.historicalClaims.put(parsed.data);
      setIsCreating(false);
      setSelectedId(parsed.data.id);
      setErrors([]);
      onDataChanged();
      notify('success', existing ? 'Historical claim updated.' : 'Historical claim created.');
    } catch (err) {
      notify('error', `Could not save claim: ${err instanceof Error ? err.message : 'error'}`);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await db.historicalClaims.delete(deleteTarget.id);
      if (selectedId === deleteTarget.id) setSelectedId(null);
      setDeleteTarget(null);
      onDataChanged();
      notify('success', 'Historical claim deleted.');
    } catch (err) {
      notify('error', `Delete failed: ${err instanceof Error ? err.message : 'error'}`);
    }
  };

  const exportClaims = (format: 'json' | 'md' | 'csv') => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (format === 'json') {
      triggerFileDownload(
        buildHistoricalJsonExport('hiws-historical-claims', filtered),
        `hiws-claims-${stamp}.json`,
        'application/json'
      );
    } else if (format === 'md') {
      triggerFileDownload(
        buildHistoricalMarkdownReport(
          'Historical Claim Verification Ledger',
          'Supporting and contradicting evidence separated from verification status',
          filtered as unknown as Array<Record<string, unknown>>
        ),
        `hiws-claims-${stamp}.md`,
        'text/markdown'
      );
    } else {
      const csv = buildSafeCsv(
        ['ID', 'Statement', 'Category', 'Verification Status', 'Epistemic Type', 'Supporting Sources', 'Contradicting Sources', 'Evidence Summary'],
        filtered.map((c) => [
          c.id,
          c.statement,
          c.category,
          c.verificationStatus,
          c.epistemicType,
          c.supportingSourceIds.length,
          c.contradictingSourceIds.length,
          c.evidenceSummary,
        ])
      );
      triggerFileDownload(csv, `hiws-claims-${stamp}.csv`, 'text/csv');
    }
    notify('success', `Exported ${filtered.length} claims as ${format.toUpperCase()}.`);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-sand-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search claims, evidence summaries, or categories"
            className="w-full rounded-md border border-border-subtle bg-surface py-2 pl-9 pr-3 text-xs text-sand-primary placeholder:text-sand-muted focus:border-gold focus:outline-none"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by verification status" className="rounded-md border border-border-subtle bg-surface px-3 py-2 text-xs text-sand-secondary focus:border-gold focus:outline-none">
          <option value="all">All Verification Statuses</option>
          {CLAIM_VERIFICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={epistemicFilter} onChange={(e) => setEpistemicFilter(e.target.value)} aria-label="Filter by epistemic type" className="rounded-md border border-border-subtle bg-surface px-3 py-2 text-xs text-sand-secondary focus:border-gold focus:outline-none">
          <option value="all">All Epistemic Types</option>
          {CLAIM_EPISTEMIC_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <button type="button" onClick={() => exportClaims('json')} className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary hover:bg-surface-hover"><Download className="h-3 w-3" /> JSON</button>
        <button type="button" onClick={() => exportClaims('md')} className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary hover:bg-surface-hover"><Download className="h-3 w-3" /> MD</button>
        <button type="button" onClick={() => exportClaims('csv')} className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary hover:bg-surface-hover"><Download className="h-3 w-3" /> CSV</button>
        <button type="button" onClick={startCreate} className="inline-flex items-center gap-1.5 rounded-md bg-gold px-3.5 py-1.5 text-xs font-semibold text-[#14130f] hover:bg-gold-hover">
          <Plus className="h-3.5 w-3.5" /> Add Claim
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-4 rounded-lg border border-border-subtle bg-surface overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-xs text-sand-muted">No historical claims match filters.</div>
          ) : (
            <ul className="divide-y divide-border-subtle">
              {filtered.map((c) => {
                const active = !isCreating && selectedId === c.id;
                return (
                  <li key={c.id} className={active ? 'bg-surface-raised' : ''}>
                    <button type="button" onClick={() => loadIntoForm(c)} className="block w-full px-4 py-3 text-left hover:bg-surface-hover">
                      <div className={`text-xs font-medium line-clamp-2 ${active ? 'text-gold' : 'text-sand-primary'}`}>
                        {c.statement}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px]">
                        <span className={statusTone(c.verificationStatus)}>{c.verificationStatus}</span>
                        <span className="text-sand-muted">· {c.epistemicType}</span>
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-sand-muted">
                        +{c.supportingSourceIds.length} support · -{c.contradictingSourceIds.length} contradict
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
                {isCreating ? 'New Historical Claim' : 'Claim Verification Editor'}
              </h2>
              <p className="text-[11px] text-sand-muted">
                Distinguish missing evidence from contradictory evidence. Never mark a claim verified without linked sources.
              </p>
            </div>
            {!isCreating && selectedId && (
              <button
                type="button"
                onClick={() => {
                  const target = claims.find((c) => c.id === selectedId);
                  if (target) setDeleteTarget(target);
                }}
                aria-label="Delete claim"
                className="inline-flex items-center gap-1 rounded-md border border-danger/40 px-2.5 py-1.5 text-xs text-danger hover:bg-danger-soft"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            )}
          </div>

          <div
            className={`flex items-start gap-2 rounded-md border px-3 py-2 text-xs ${
              diagnostic.hasContradiction
                ? 'border-danger/50 bg-danger-soft text-sand-primary'
                : diagnostic.hasMissingEvidence
                ? 'border-gold/40 bg-gold-soft/50 text-sand-secondary'
                : 'border-teal-accent/40 bg-teal-accent/10 text-sand-secondary'
            }`}
          >
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{diagnostic.statusLabel}</span>
          </div>

          {errors.length > 0 && (
            <div className="rounded-md border border-danger/50 bg-danger-soft px-3 py-2 text-xs text-sand-primary">
              <ul className="list-disc pl-4 space-y-0.5">{errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="hc-stmt" className="block text-xs font-medium text-sand-secondary">Claim Statement</label>
              <textarea id="hc-stmt" rows={3} value={statement} onChange={(e) => setStatement(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none" />
            </div>

            <div>
              <label htmlFor="hc-cat" className="block text-xs font-medium text-sand-secondary">Claim Category</label>
              <select id="hc-cat" value={category} onChange={(e) => setCategory(e.target.value as ClaimCategory)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
                {CLAIM_CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </div>

            <div>
              <label htmlFor="hc-status" className="block text-xs font-medium text-sand-secondary">Verification Status</label>
              <select id="hc-status" value={verificationStatus} onChange={(e) => setVerificationStatus(e.target.value as ClaimVerificationStatus)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
                {CLAIM_VERIFICATION_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="hc-epistemic" className="block text-xs font-medium text-sand-secondary">Epistemic Classification</label>
              <select id="hc-epistemic" value={epistemicType} onChange={(e) => setEpistemicType(e.target.value as ClaimEpistemicType)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
                {CLAIM_EPISTEMIC_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>

            <div>
              <label htmlFor="hc-period" className="block text-xs font-medium text-sand-secondary">Related Period</label>
              <select id="hc-period" value={relatedPeriodId} onChange={(e) => setRelatedPeriodId(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
                <option value="">None</option>
                {periods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="hc-event" className="block text-xs font-medium text-sand-secondary">Related Event</label>
              <select id="hc-event" value={relatedEventId} onChange={(e) => setRelatedEventId(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
                <option value="">None</option>
                {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="hc-figure" className="block text-xs font-medium text-sand-secondary">Related Figure</label>
              <select id="hc-figure" value={relatedFigureId} onChange={(e) => setRelatedFigureId(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
                <option value="">None</option>
                {figures.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="hc-loc" className="block text-xs font-medium text-sand-secondary">Related Location</label>
              <select id="hc-loc" value={relatedLocationId} onChange={(e) => setRelatedLocationId(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
                <option value="">None</option>
                {locations.map((l) => <option key={l.id} value={l.id}>{l.historicalName}</option>)}
              </select>
            </div>

            <div>
              <span className="block text-xs font-medium text-teal-text mb-1.5">Supporting Sources ({supportingSourceIds.length})</span>
              <div className="max-h-36 overflow-y-auto rounded-md border border-border-subtle bg-[#12120f] p-2 space-y-1">
                {sources.map((s) => (
                  <label key={s.id} className="flex items-center gap-2 text-xs text-sand-secondary px-1 py-0.5 cursor-pointer hover:text-sand-primary">
                    <input
                      type="checkbox"
                      checked={supportingSourceIds.includes(s.id)}
                      onChange={() => toggleSource(supportingSourceIds, s.id, setSupportingSourceIds)}
                      className="accent-teal-text"
                    />
                    <span className="truncate">{s.title}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-danger mb-1.5">Contradicting Sources ({contradictingSourceIds.length})</span>
              <div className="max-h-36 overflow-y-auto rounded-md border border-border-subtle bg-[#12120f] p-2 space-y-1">
                {sources.map((s) => (
                  <label key={s.id} className="flex items-center gap-2 text-xs text-sand-secondary px-1 py-0.5 cursor-pointer hover:text-sand-primary">
                    <input
                      type="checkbox"
                      checked={contradictingSourceIds.includes(s.id)}
                      onChange={() => toggleSource(contradictingSourceIds, s.id, setContradictingSourceIds)}
                      className="accent-danger"
                    />
                    <span className="truncate">{s.title}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="hc-summary" className="block text-xs font-medium text-sand-secondary">Evidence Summary</label>
              <textarea id="hc-summary" rows={2} value={evidenceSummary} onChange={(e) => setEvidenceSummary(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="hc-notes" className="block text-xs font-medium text-sand-secondary">Notes</label>
              <textarea id="hc-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
          </div>

          <div className="flex justify-end border-t border-border-subtle pt-3">
            <button type="button" onClick={() => void handleSave()} className="rounded-md bg-gold px-5 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover">
              {isCreating ? 'Save New Claim' : 'Save Claim Changes'}
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this historical claim?"
        description="This permanently removes the claim and its verification record from local IndexedDB."
        confirmLabel="Delete Claim"
        destructive
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
