import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Plus, Search, Trash2 } from 'lucide-react';
import { db } from '../db/database';
import {
  CONFIDENCE_LEVELS,
  EVIDENCE_TYPES,
  HISTORICAL_PERIODS,
  type ClaimRecord,
  type ConfidenceLevel,
  type EvidenceType,
  type HistoricalSourceRecord,
} from '../types/models';
import { claimRecordSchema } from '../validators/schemas';
import { slugifyId, triggerFileDownload } from '../services/skillMarkdown';
import { ConfirmDialog } from './ConfirmDialog';

interface ClaimsPanelProps {
  sources: HistoricalSourceRecord[];
  revision: number;
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function ClaimsPanel({ sources, revision, onDataChanged, notify }: ClaimsPanelProps) {
  const [claims, setClaims] = useState<ClaimRecord[]>([]);
  const [search, setSearch] = useState('');
  const [periodFilter, setPeriodFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ClaimRecord | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const [statement, setStatement] = useState('');
  const [sourceId, setSourceId] = useState<string>('');
  const [period, setPeriod] = useState<string>(HISTORICAL_PERIODS[4]);
  const [evidenceType, setEvidenceType] = useState<EvidenceType>('Historical Chronicle');
  const [confidenceLevel, setConfidenceLevel] = useState<ConfidenceLevel>('Medium');
  const [notes, setNotes] = useState('');

  const loadClaims = useCallback(async () => {
    const rows = await db.claims.toArray();
    rows.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    setClaims(rows);
  }, []);

  useEffect(() => {
    void loadClaims();
  }, [loadClaims, revision]);

  const selectClaim = useCallback((c: ClaimRecord) => {
    setIsCreating(false);
    setSelectedId(c.id);
    setStatement(c.statement);
    setSourceId(c.sourceId ?? '');
    setPeriod(c.period);
    setEvidenceType(c.evidenceType);
    setConfidenceLevel(c.confidenceLevel);
    setNotes(c.notes);
    setErrors([]);
  }, []);

  useEffect(() => {
    if (!isCreating && !selectedId && claims.length > 0) {
      selectClaim(claims[0]);
    }
  }, [claims, isCreating, selectedId, selectClaim]);

  const startNew = () => {
    setIsCreating(true);
    setSelectedId(null);
    setStatement('');
    setSourceId(sources[0]?.id ?? '');
    setPeriod(HISTORICAL_PERIODS[4]);
    setEvidenceType('Scholarly Interpretation');
    setConfidenceLevel('Medium');
    setNotes('');
    setErrors([]);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return claims.filter((c) => {
      if (periodFilter !== 'all' && c.period !== periodFilter) return false;
      if (!q) return true;
      return (
        c.statement.toLowerCase().includes(q) ||
        c.notes.toLowerCase().includes(q) ||
        c.evidenceType.toLowerCase().includes(q)
      );
    });
  }, [claims, search, periodFilter]);

  const sourceMap = useMemo(() => {
    const map = new Map<string, HistoricalSourceRecord>();
    sources.forEach((s) => map.set(s.id, s));
    return map;
  }, [sources]);

  const handleSave = async () => {
    const existing = !isCreating && selectedId ? claims.find((c) => c.id === selectedId) : undefined;
    const candidate: ClaimRecord = {
      id: existing?.id ?? `claim-${slugifyId(statement).slice(0, 28)}-${Date.now().toString(36).slice(-3)}`,
      sourceId: sourceId || undefined,
      statement: statement.trim(),
      period,
      evidenceType,
      confidenceLevel,
      notes: notes.trim(),
      updatedAt: new Date().toISOString(),
    };
    const parsed = claimRecordSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
      notify('error', 'Fix validation errors before saving claim.');
      return;
    }

    await db.claims.put(parsed.data);
    setIsCreating(false);
    setSelectedId(parsed.data.id);
    setErrors([]);
    await loadClaims();
    onDataChanged();
    notify('success', existing ? 'Claim updated.' : 'Claim added.');
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await db.claims.delete(deleteTarget.id);
    if (selectedId === deleteTarget.id) setSelectedId(null);
    setDeleteTarget(null);
    await loadClaims();
    onDataChanged();
    notify('success', 'Claim deleted.');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-sand-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search historical claims"
              aria-label="Search historical claims"
              className="w-full rounded-md border border-border-subtle bg-surface py-2 pl-9 pr-3 text-sm text-sand-primary placeholder:text-sand-muted focus:border-gold focus:outline-none"
            />
          </div>
          <select
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value)}
            aria-label="Filter claims by period"
            className="rounded-md border border-border-subtle bg-surface px-3 py-2 text-xs text-sand-secondary"
          >
            <option value="all">All Periods</option>
            {HISTORICAL_PERIODS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              triggerFileDownload(
                JSON.stringify({ format: 'hiws-claims', exportedAt: new Date().toISOString(), claims: filtered }, null, 2),
                `hiws-claims-${new Date().toISOString().slice(0, 10)}.json`,
                'application/json'
              );
              notify('success', `Exported ${filtered.length} claims.`);
            }}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-sand-primary hover:bg-surface-hover"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={startNew}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Claim
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <div className="overflow-hidden rounded-lg border border-border-subtle bg-surface">
            {filtered.length === 0 ? (
              <div className="p-6 text-center text-sm text-sand-muted">
                No claims match your current filter.
              </div>
            ) : (
              <ul className="divide-y divide-border-subtle">
                {filtered.map((c) => {
                  const active = !isCreating && selectedId === c.id;
                  const linked = c.sourceId ? sourceMap.get(c.sourceId) : undefined;
                  return (
                    <li key={c.id} className={active ? 'bg-surface-raised' : ''}>
                      <button
                        type="button"
                        onClick={() => selectClaim(c)}
                        className="block w-full px-4 py-3.5 text-left hover:bg-surface-hover"
                      >
                        <div className={`text-sm font-medium line-clamp-2 ${active ? 'text-gold' : 'text-sand-primary'}`}>
                          {c.statement}
                        </div>
                        <div className="mt-1 text-xs text-sand-muted">
                          <span>{c.period}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="text-teal-text">{c.evidenceType}</span>
                          <span aria-hidden="true"> · </span>
                          <span>Confidence: {c.confidenceLevel}</span>
                        </div>
                        {linked && (
                          <div className="mt-0.5 truncate text-[11px] text-sand-muted">
                            Linked source: {linked.title}
                          </div>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        <div className="xl:col-span-7">
          <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-border-subtle pb-3">
              <div>
                <h2 className="text-xl font-semibold text-sand-primary">
                  {isCreating ? 'New Claim Verification Record' : 'Claim Verification Details'}
                </h2>
                <p className="mt-0.5 text-xs text-sand-muted">
                  Link each historical claim to a documented reference and never label disputed opinions as consensus.
                </p>
              </div>
              {!isCreating && selectedId && (
                <button
                  type="button"
                  onClick={() => {
                    const target = claims.find((c) => c.id === selectedId);
                    if (target) setDeleteTarget(target);
                  }}
                  aria-label="Delete selected claim"
                  className="whitespace-nowrap inline-flex items-center gap-1 rounded-md border border-danger/40 px-2.5 py-1.5 text-xs text-danger hover:bg-danger-soft"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              )}
            </div>

            {errors.length > 0 && (
              <div className="rounded-md border border-danger/50 bg-danger-soft px-3.5 py-2.5 text-xs text-sand-primary">
                <ul className="list-disc pl-4 space-y-0.5">
                  {errors.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="claim-statement" className="block text-xs font-medium text-sand-secondary">
                  Claim Statement
                </label>
                <textarea
                  id="claim-statement"
                  rows={3}
                  value={statement}
                  onChange={(e) => setStatement(e.target.value)}
                  placeholder="Write a single falsifiable historical or visual claim to track…"
                  className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="claim-source" className="block text-xs font-medium text-sand-secondary">
                  Linked Historical Reference
                </label>
                <select
                  id="claim-source"
                  value={sourceId}
                  onChange={(e) => setSourceId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none"
                >
                  <option value="">No reference linked yet</option>
                  {sources.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title} ({s.period})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="claim-period" className="block text-xs font-medium text-sand-secondary">
                  Period
                </label>
                <select
                  id="claim-period"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary"
                >
                  {HISTORICAL_PERIODS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="claim-evidence" className="block text-xs font-medium text-sand-secondary">
                  Evidence Type
                </label>
                <select
                  id="claim-evidence"
                  value={evidenceType}
                  onChange={(e) => setEvidenceType(e.target.value as EvidenceType)}
                  className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary"
                >
                  {EVIDENCE_TYPES.map((ev) => (
                    <option key={ev} value={ev}>
                      {ev}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="claim-conf" className="block text-xs font-medium text-sand-secondary">
                  Confidence Level
                </label>
                <select
                  id="claim-conf"
                  value={confidenceLevel}
                  onChange={(e) => setConfidenceLevel(e.target.value as ConfidenceLevel)}
                  className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary"
                >
                  {CONFIDENCE_LEVELS.map((cl) => (
                    <option key={cl} value={cl}>
                      {cl}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="claim-notes" className="block text-xs font-medium text-sand-secondary">
                  Verification Notes
                </label>
                <textarea
                  id="claim-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
                />
              </div>
            </div>

            <div className="flex justify-end border-t border-border-subtle pt-4">
              <button
                type="button"
                onClick={() => void handleSave()}
                className="rounded-md bg-gold px-5 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
              >
                {isCreating ? 'Save Claim' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Historical Claim?"
        description="This permanently removes the claim verification record from local IndexedDB storage."
        confirmLabel="Delete Claim"
        destructive
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
