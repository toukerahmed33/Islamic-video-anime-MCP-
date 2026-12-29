import { useMemo, useState } from 'react';
import { GitCompare, History, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import {
  DECISION_STATUSES,
  PROJECT_MEMORY_CATEGORIES,
  type CharacterBibleRecord,
  type DecisionStatus,
  type MemoryVersionRecord,
  type ProductionDecisionRecord,
  type ProductionSceneRecord,
  type ProjectMemoryCategory,
  type ProjectMemoryEntryRecord,
} from '../../types/models';
import { productionDecisionSchema, projectMemoryEntrySchema } from '../../validators/schemas';
import { ConfirmDialog } from '../ConfirmDialog';
import { VersionDiffModal } from '../VersionDiffModal';

interface MemoryRecordsPanelProps {
  projectId: string;
  entries: ProjectMemoryEntryRecord[];
  decisions: ProductionDecisionRecord[];
  versions: MemoryVersionRecord[];
  scenes: ProductionSceneRecord[];
  characterBibles: CharacterBibleRecord[];
  onChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function MemoryRecordsPanel({
  projectId,
  entries,
  decisions,
  versions,
  scenes,
  characterBibles,
  onChanged,
  notify,
}: MemoryRecordsPanelProps) {
  const [subMode, setSubMode] = useState<'memory' | 'decisions'>('memory');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [entryForm, setEntryForm] = useState({
    category: 'Historical Memory' as ProjectMemoryCategory,
    title: '',
    content: '',
    sourceReferences: '',
    uncertaintyNotes: '',
    relatedSceneId: '',
    relatedCharacterId: '',
    tagsText: '',
    changeNote: '',
  });

  const [editingDecisionId, setEditingDecisionId] = useState<string | null>(null);
  const [decisionForm, setDecisionForm] = useState({
    decision: '',
    reason: '',
    decisionDate: new Date().toISOString().slice(0, 10),
    relatedSceneId: '',
    relatedCharacterId: '',
    relatedSourceId: '',
    status: 'Approved' as DecisionStatus,
    supersededById: '',
    changeNote: '',
  });

  const [historyTarget, setHistoryTarget] = useState<{
    entityType: 'memory' | 'decision';
    entityId: string;
    title: string;
    currentText: string;
  } | null>(null);

  const [diffTarget, setDiffTarget] = useState<{
    title: string;
    previousLabel: string;
    currentLabel: string;
    previousText: string;
    currentText: string;
  } | null>(null);

  const [deleteConfirm, setDeleteConfirm] = useState<{
    kind: 'memory' | 'decision';
    id: string;
    label: string;
  } | null>(null);

  const filteredEntries = useMemo(() => {
    const list = entries.filter((e) => e.projectId === projectId);
    if (categoryFilter === 'All') return list;
    return list.filter((e) => e.category === categoryFilter);
  }, [entries, projectId, categoryFilter]);

  const projectDecisions = useMemo(
    () =>
      decisions
        .filter((d) => d.projectId === projectId)
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),
    [decisions, projectId]
  );

  const targetVersions = useMemo(() => {
    if (!historyTarget) return [];
    return versions
      .filter((v) => v.entityType === historyTarget.entityType && v.entityId === historyTarget.entityId)
      .sort((a, b) => b.version - a.version);
  }, [versions, historyTarget]);

  const resetEntryForm = () => {
    setEditingEntryId(null);
    setEntryForm({
      category: 'Historical Memory',
      title: '',
      content: '',
      sourceReferences: '',
      uncertaintyNotes: '',
      relatedSceneId: '',
      relatedCharacterId: '',
      tagsText: '',
      changeNote: '',
    });
  };

  const startEditEntry = (entry: ProjectMemoryEntryRecord) => {
    setEditingEntryId(entry.id);
    setEntryForm({
      category: entry.category,
      title: entry.title,
      content: entry.content,
      sourceReferences: entry.sourceReferences,
      uncertaintyNotes: entry.uncertaintyNotes,
      relatedSceneId: entry.relatedSceneId ?? '',
      relatedCharacterId: entry.relatedCharacterId ?? '',
      tagsText: entry.tags.join(', '),
      changeNote: '',
    });
  };

  const saveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const prev = editingEntryId ? entries.find((item) => item.id === editingEntryId) : undefined;
    const nextVersion = prev ? prev.version + 1 : 1;

    const record: ProjectMemoryEntryRecord = {
      id: prev?.id ?? makeId('pmem'),
      projectId,
      category: entryForm.category,
      title: entryForm.title.trim(),
      content: entryForm.content.trim(),
      sourceReferences: entryForm.sourceReferences.trim(),
      uncertaintyNotes: entryForm.uncertaintyNotes.trim(),
      relatedSceneId: entryForm.relatedSceneId || undefined,
      relatedCharacterId: entryForm.relatedCharacterId || undefined,
      tags: entryForm.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      version: nextVersion,
      createdAt: prev?.createdAt ?? now,
      updatedAt: now,
    };

    const parsed = projectMemoryEntrySchema.safeParse(record);
    if (!parsed.success) {
      notify('error', parsed.error.issues[0]?.message ?? 'Invalid memory record.');
      return;
    }

    const versionRecord: MemoryVersionRecord = {
      id: makeId('mver'),
      projectId,
      entityType: 'memory',
      entityId: record.id,
      version: nextVersion,
      title: record.title,
      contentSnapshot: record.content,
      changeNote: entryForm.changeNote.trim() || (prev ? 'Updated memory entry.' : 'Initial memory record.'),
      savedAt: now,
    };

    await db.transaction('rw', [db.projectMemory, db.memoryVersions], async () => {
      await db.projectMemory.put(parsed.data);
      await db.memoryVersions.put(versionRecord);
    });

    notify('success', prev ? `Updated memory entry to v${nextVersion}.` : 'Created memory entry.');
    resetEntryForm();
    onChanged();
  };

  const resetDecisionForm = () => {
    setEditingDecisionId(null);
    setDecisionForm({
      decision: '',
      reason: '',
      decisionDate: new Date().toISOString().slice(0, 10),
      relatedSceneId: '',
      relatedCharacterId: '',
      relatedSourceId: '',
      status: 'Approved',
      supersededById: '',
      changeNote: '',
    });
  };

  const startEditDecision = (d: ProductionDecisionRecord) => {
    setEditingDecisionId(d.id);
    setDecisionForm({
      decision: d.decision,
      reason: d.reason,
      decisionDate: d.decisionDate,
      relatedSceneId: d.relatedSceneId ?? '',
      relatedCharacterId: d.relatedCharacterId ?? '',
      relatedSourceId: d.relatedSourceId ?? '',
      status: d.status,
      supersededById: d.supersededById ?? '',
      changeNote: '',
    });
  };

  const saveDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const prev = editingDecisionId ? decisions.find((d) => d.id === editingDecisionId) : undefined;
    const nextVersion = prev ? prev.version + 1 : 1;

    const record: ProductionDecisionRecord = {
      id: prev?.id ?? makeId('dec'),
      projectId,
      decision: decisionForm.decision.trim(),
      reason: decisionForm.reason.trim(),
      decisionDate: decisionForm.decisionDate,
      relatedSceneId: decisionForm.relatedSceneId || undefined,
      relatedCharacterId: decisionForm.relatedCharacterId || undefined,
      relatedSourceId: decisionForm.relatedSourceId.trim() || undefined,
      status: decisionForm.status,
      supersededById: decisionForm.supersededById || undefined,
      version: nextVersion,
      createdAt: prev?.createdAt ?? now,
      updatedAt: now,
    };

    const parsed = productionDecisionSchema.safeParse(record);
    if (!parsed.success) {
      notify('error', parsed.error.issues[0]?.message ?? 'Invalid production decision.');
      return;
    }

    const versionRecord: MemoryVersionRecord = {
      id: makeId('mver'),
      projectId,
      entityType: 'decision',
      entityId: record.id,
      version: nextVersion,
      title: record.decision.slice(0, 120),
      contentSnapshot: `${record.decision}\n\nReason: ${record.reason}\nStatus: ${record.status}`,
      changeNote: decisionForm.changeNote.trim() || (prev ? 'Updated production decision.' : 'Initial decision.'),
      savedAt: now,
    };

    await db.transaction('rw', [db.productionDecisions, db.memoryVersions], async () => {
      await db.productionDecisions.put(parsed.data);
      await db.memoryVersions.put(versionRecord);
    });

    notify('success', prev ? `Updated decision to v${nextVersion}.` : 'Logged production decision.');
    resetDecisionForm();
    onChanged();
  };

  const restoreVersion = async (ver: MemoryVersionRecord) => {
    const now = new Date().toISOString();
    if (ver.entityType === 'memory') {
      const current = entries.find((e) => e.id === ver.entityId);
      if (!current) return;
      const nextVersion = current.version + 1;
      await db.transaction('rw', [db.projectMemory, db.memoryVersions], async () => {
        await db.projectMemory.put({
          ...current,
          title: ver.title || current.title,
          content: ver.contentSnapshot,
          version: nextVersion,
          updatedAt: now,
        });
        await db.memoryVersions.put({
          id: makeId('mver'),
          projectId,
          entityType: 'memory',
          entityId: current.id,
          version: nextVersion,
          title: ver.title || current.title,
          contentSnapshot: ver.contentSnapshot,
          changeNote: `Restored from v${ver.version} (non-destructive).`,
          savedAt: now,
        });
      });
      setHistoryTarget({
        entityType: 'memory',
        entityId: current.id,
        title: ver.title || current.title,
        currentText: ver.contentSnapshot,
      });
      notify('success', `Restored v${ver.version} as new version v${nextVersion}.`);
      onChanged();
    } else if (ver.entityType === 'decision') {
      const current = decisions.find((d) => d.id === ver.entityId);
      if (!current) return;
      const nextVersion = current.version + 1;
      const restoredDecision = ver.contentSnapshot.split('\n\nReason:')[0]?.trim() || current.decision;
      const reasonMatch = ver.contentSnapshot.match(/Reason:\s*([\s\S]*?)(?:\nStatus:|$)/);
      const restoredReason = reasonMatch ? reasonMatch[1].trim() : current.reason;
      await db.transaction('rw', [db.productionDecisions, db.memoryVersions], async () => {
        await db.productionDecisions.put({
          ...current,
          decision: restoredDecision,
          reason: restoredReason,
          version: nextVersion,
          updatedAt: now,
        });
        await db.memoryVersions.put({
          id: makeId('mver'),
          projectId,
          entityType: 'decision',
          entityId: current.id,
          version: nextVersion,
          title: restoredDecision.slice(0, 120),
          contentSnapshot: ver.contentSnapshot,
          changeNote: `Restored from v${ver.version} (non-destructive).`,
          savedAt: now,
        });
      });
      setHistoryTarget({
        entityType: 'decision',
        entityId: current.id,
        title: restoredDecision,
        currentText: ver.contentSnapshot,
      });
      notify('success', `Restored decision v${ver.version} as v${nextVersion}.`);
      onChanged();
    }
  };

  const executeDelete = async () => {
    if (!deleteConfirm) return;
    if (deleteConfirm.kind === 'memory') {
      await db.projectMemory.delete(deleteConfirm.id);
      if (editingEntryId === deleteConfirm.id) resetEntryForm();
      notify('info', 'Deleted memory entry.');
    } else {
      await db.productionDecisions.delete(deleteConfirm.id);
      if (editingDecisionId === deleteConfirm.id) resetDecisionForm();
      notify('info', 'Deleted decision.');
    }
    setDeleteConfirm(null);
    onChanged();
  };

  return (
    <div className="space-y-6">
      {/* Sub-mode switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border-subtle pb-3">
        <button
          type="button"
          onClick={() => setSubMode('memory')}
          className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${
            subMode === 'memory'
              ? 'bg-gold text-[#14130f]'
              : 'border border-border-subtle text-sand-secondary hover:bg-surface-hover'
          }`}
        >
          Project Memory (6 Categories)
        </button>
        <button
          type="button"
          onClick={() => setSubMode('decisions')}
          className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${
            subMode === 'decisions'
              ? 'bg-gold text-[#14130f]'
              : 'border border-border-subtle text-sand-secondary hover:bg-surface-hover'
          }`}
        >
          Production Decisions ({projectDecisions.length})
        </button>
      </div>

      {subMode === 'memory' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Form */}
          <form
            onSubmit={(e) => void saveEntry(e)}
            className="lg:col-span-5 rounded-lg border border-border-subtle bg-surface p-5 space-y-4 min-w-0"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-sand-primary">
                {editingEntryId ? 'Edit Memory Entry' : 'New Memory Entry'}
              </h2>
              {editingEntryId && (
                <button
                  type="button"
                  onClick={resetEntryForm}
                  className="text-xs text-sand-muted hover:text-sand-primary"
                >
                  Cancel
                </button>
              )}
            </div>

            <div className="space-y-3">
              <label className="block space-y-1 text-xs text-sand-secondary">
                <span>Category</span>
                <select
                  value={entryForm.category}
                  onChange={(e) =>
                    setEntryForm((f) => ({ ...f, category: e.target.value as ProjectMemoryCategory }))
                  }
                  className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
                >
                  {PROJECT_MEMORY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1 text-xs text-sand-secondary">
                <span>Title</span>
                <input
                  required
                  type="text"
                  value={entryForm.title}
                  onChange={(e) => setEntryForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g., Abbasid Rag-Paper Craft Notes"
                  className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
                />
              </label>

              <label className="block space-y-1 text-xs text-sand-secondary">
                <span>Memory Content</span>
                <textarea
                  rows={4}
                  value={entryForm.content}
                  onChange={(e) => setEntryForm((f) => ({ ...f, content: e.target.value }))}
                  placeholder="Structured creative, historical, or production memory..."
                  className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
                />
              </label>

              <label className="block space-y-1 text-xs text-sand-secondary">
                <span>Source References</span>
                <input
                  type="text"
                  value={entryForm.sourceReferences}
                  onChange={(e) => setEntryForm((f) => ({ ...f, sourceReferences: e.target.value }))}
                  placeholder="e.g., src-paper-transmission-golden-age"
                  className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
                />
              </label>

              <label className="block space-y-1 text-xs text-sand-secondary">
                <span>Uncertainty Warnings</span>
                <textarea
                  rows={2}
                  value={entryForm.uncertaintyNotes}
                  onChange={(e) => setEntryForm((f) => ({ ...f, uncertaintyNotes: e.target.value }))}
                  placeholder="Note disputed points or dramatized reconstructions..."
                  className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
                />
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block space-y-1 text-xs text-sand-secondary">
                  <span>Related Scene</span>
                  <select
                    value={entryForm.relatedSceneId}
                    onChange={(e) => setEntryForm((f) => ({ ...f, relatedSceneId: e.target.value }))}
                    className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
                  >
                    <option value="">None</option>
                    {scenes.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        Scene {sc.sceneNumber}: {sc.title}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1 text-xs text-sand-secondary">
                  <span>Related Character</span>
                  <select
                    value={entryForm.relatedCharacterId}
                    onChange={(e) => setEntryForm((f) => ({ ...f, relatedCharacterId: e.target.value }))}
                    className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
                  >
                    <option value="">None</option>
                    {characterBibles.map((cb) => (
                      <option key={cb.id} value={cb.id}>
                        {cb.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1 text-xs text-sand-secondary">
                <span>Tags (comma-separated)</span>
                <input
                  type="text"
                  value={entryForm.tagsText}
                  onChange={(e) => setEntryForm((f) => ({ ...f, tagsText: e.target.value }))}
                  placeholder="abbasid, continuity, tone"
                  className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
                />
              </label>

              <label className="block space-y-1 text-xs text-sand-secondary">
                <span>Version Change Note</span>
                <input
                  type="text"
                  value={entryForm.changeNote}
                  onChange={(e) => setEntryForm((f) => ({ ...f, changeNote: e.target.value }))}
                  placeholder="Why was this saved or updated?"
                  className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
                />
              </label>
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
            >
              {editingEntryId ? <Save className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              {editingEntryId ? 'Save New Version' : 'Add Memory Entry'}
            </button>
          </form>

          {/* List */}
          <div className="lg:col-span-7 space-y-4 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCategoryFilter('All')}
                className={`rounded-md px-2.5 py-1 text-xs ${
                  categoryFilter === 'All'
                    ? 'bg-gold-soft text-gold font-medium'
                    : 'border border-border-subtle text-sand-secondary hover:bg-surface-hover'
                }`}
              >
                All
              </button>
              {PROJECT_MEMORY_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-md px-2.5 py-1 text-xs ${
                    categoryFilter === cat
                      ? 'bg-gold-soft text-gold font-medium'
                      : 'border border-border-subtle text-sand-secondary hover:bg-surface-hover'
                  }`}
                >
                  {cat.replace(' Memory', '')}
                </button>
              ))}
            </div>

            {filteredEntries.length === 0 ? (
              <div className="rounded-lg border border-border-subtle bg-surface p-6 text-xs text-sand-muted">
                No memory records match this category for the active project.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredEntries.map((entry) => {
                  const verCount = versions.filter(
                    (v) => v.entityType === 'memory' && v.entityId === entry.id
                  ).length;
                  return (
                    <article
                      key={entry.id}
                      className="rounded-lg border border-border-subtle bg-surface p-4 space-y-2.5 min-w-0"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] font-medium uppercase tracking-wider text-gold">
                            {entry.category} · v{entry.version}
                          </div>
                          <h3 className="text-sm font-semibold text-sand-primary break-words">
                            {entry.title}
                          </h3>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setHistoryTarget({
                                entityType: 'memory',
                                entityId: entry.id,
                                title: entry.title,
                                currentText: entry.content,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded border border-border-strong px-2 py-1 text-[11px] text-sand-secondary hover:bg-surface-hover"
                          >
                            <History className="h-3 w-3" />
                            History ({verCount})
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditEntry(entry)}
                            className="rounded border border-border-strong px-2 py-1 text-[11px] text-sand-primary hover:bg-surface-hover"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirm({ kind: 'memory', id: entry.id, label: entry.title })
                            }
                            aria-label={`Delete ${entry.title}`}
                            className="rounded border border-danger/40 p-1 text-danger hover:bg-danger-soft"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs leading-relaxed text-sand-secondary whitespace-pre-wrap break-words">
                        {entry.content}
                      </p>
                      {(entry.sourceReferences || entry.uncertaintyNotes) && (
                        <div className="grid grid-cols-1 gap-2 border-t border-border-subtle pt-2 text-[11px] text-sand-muted sm:grid-cols-2">
                          {entry.sourceReferences && (
                            <div className="break-words">
                              <span className="text-sand-secondary font-medium">Sources:</span>{' '}
                              {entry.sourceReferences}
                            </div>
                          )}
                          {entry.uncertaintyNotes && (
                            <div className="break-words">
                              <span className="text-gold font-medium">Uncertainty:</span>{' '}
                              {entry.uncertaintyNotes}
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Decision Form */}
          <form
            onSubmit={(e) => void saveDecision(e)}
            className="lg:col-span-5 rounded-lg border border-border-subtle bg-surface p-5 space-y-4 min-w-0"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-sand-primary">
                {editingDecisionId ? 'Edit Production Decision' : 'Log Production Decision'}
              </h2>
              {editingDecisionId && (
                <button
                  type="button"
                  onClick={resetDecisionForm}
                  className="text-xs text-sand-muted hover:text-sand-primary"
                >
                  Cancel
                </button>
              )}
            </div>

            <div className="space-y-3">
              <label className="block space-y-1 text-xs text-sand-secondary">
                <span>Decision</span>
                <textarea
                  required
                  rows={2}
                  value={decisionForm.decision}
                  onChange={(e) => setDecisionForm((f) => ({ ...f, decision: e.target.value }))}
                  placeholder="What creative or historical choice was made?"
                  className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
                />
              </label>

              <label className="block space-y-1 text-xs text-sand-secondary">
                <span>Rationale / Reason</span>
                <textarea
                  rows={3}
                  value={decisionForm.reason}
                  onChange={(e) => setDecisionForm((f) => ({ ...f, reason: e.target.value }))}
                  placeholder="Why was this decision chosen?"
                  className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
                />
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block space-y-1 text-xs text-sand-secondary">
                  <span>Decision Date</span>
                  <input
                    type="date"
                    value={decisionForm.decisionDate}
                    onChange={(e) => setDecisionForm((f) => ({ ...f, decisionDate: e.target.value }))}
                    className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
                  />
                </label>

                <label className="block space-y-1 text-xs text-sand-secondary">
                  <span>Status</span>
                  <select
                    value={decisionForm.status}
                    onChange={(e) =>
                      setDecisionForm((f) => ({ ...f, status: e.target.value as DecisionStatus }))
                    }
                    className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
                  >
                    {DECISION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1 text-xs text-sand-secondary">
                <span>Superseded By (optional)</span>
                <select
                  value={decisionForm.supersededById}
                  onChange={(e) => setDecisionForm((f) => ({ ...f, supersededById: e.target.value }))}
                  className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
                >
                  <option value="">None</option>
                  {projectDecisions
                    .filter((d) => d.id !== editingDecisionId)
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.decision.slice(0, 60)}
                      </option>
                    ))}
                </select>
              </label>

              <label className="block space-y-1 text-xs text-sand-secondary">
                <span>Change Note</span>
                <input
                  type="text"
                  value={decisionForm.changeNote}
                  onChange={(e) => setDecisionForm((f) => ({ ...f, changeNote: e.target.value }))}
                  placeholder="Optional version history note"
                  className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
                />
              </label>
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
            >
              <Save className="h-3.5 w-3.5" />
              {editingDecisionId ? 'Update Decision' : 'Save Decision'}
            </button>
          </form>

          {/* Decisions List */}
          <div className="lg:col-span-7 space-y-3 min-w-0">
            {projectDecisions.length === 0 ? (
              <div className="rounded-lg border border-border-subtle bg-surface p-6 text-xs text-sand-muted">
                No production decisions logged yet.
              </div>
            ) : (
              projectDecisions.map((d) => {
                const verCount = versions.filter(
                  (v) => v.entityType === 'decision' && v.entityId === d.id
                ).length;
                return (
                  <article
                    key={d.id}
                    className="rounded-lg border border-border-subtle bg-surface p-4 space-y-2 min-w-0"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium uppercase tracking-wider text-teal-text">
                          {d.status} · {d.decisionDate} · v{d.version}
                        </div>
                        <h3 className="text-sm font-semibold text-sand-primary break-words">
                          {d.decision}
                        </h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setHistoryTarget({
                              entityType: 'decision',
                              entityId: d.id,
                              title: d.decision,
                              currentText: `${d.decision}\n\nReason: ${d.reason}\nStatus: ${d.status}`,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded border border-border-strong px-2 py-1 text-[11px] text-sand-secondary hover:bg-surface-hover"
                        >
                          <History className="h-3 w-3" />
                          History ({verCount})
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditDecision(d)}
                          className="rounded border border-border-strong px-2 py-1 text-[11px] text-sand-primary hover:bg-surface-hover"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteConfirm({ kind: 'decision', id: d.id, label: d.decision })
                          }
                          aria-label={`Delete decision ${d.id}`}
                          className="rounded border border-danger/40 p-1 text-danger hover:bg-danger-soft"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-sand-secondary leading-relaxed break-words">
                      {d.reason}
                    </p>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Version History Panel */}
      {historyTarget && (
        <section className="rounded-lg border border-gold/40 bg-[#181611] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-sand-primary">
                Version History: {historyTarget.title}
              </h3>
              <p className="text-[11px] text-sand-muted">
                Restoring creates a new version snapshot without destroying prior history.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setHistoryTarget(null)}
              className="rounded border border-border-strong px-3 py-1 text-xs text-sand-secondary hover:bg-surface-hover"
            >
              Close History
            </button>
          </div>

          {targetVersions.length === 0 ? (
            <div className="text-xs text-sand-muted">No version snapshots recorded yet.</div>
          ) : (
            <div className="space-y-2">
              {targetVersions.map((v) => (
                <div
                  key={v.id}
                  className="flex flex-col gap-2 rounded-md border border-border-subtle bg-surface p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs font-medium text-sand-primary">
                      v{v.version} · {new Date(v.savedAt).toLocaleString()}
                    </div>
                    <div className="text-[11px] text-sand-muted break-words">{v.changeNote}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setDiffTarget({
                          title: `Compare ${historyTarget.title}`,
                          previousLabel: `v${v.version}`,
                          currentLabel: 'Current',
                          previousText: v.contentSnapshot,
                          currentText: historyTarget.currentText,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded border border-border-strong px-2.5 py-1 text-[11px] text-sand-secondary hover:bg-surface-hover"
                    >
                      <GitCompare className="h-3 w-3" />
                      Compare
                    </button>
                    <button
                      type="button"
                      onClick={() => void restoreVersion(v)}
                      className="inline-flex items-center gap-1 rounded bg-gold-soft px-2.5 py-1 text-[11px] font-medium text-gold hover:bg-gold/25"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Restore
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <VersionDiffModal
        open={Boolean(diffTarget)}
        title={diffTarget?.title ?? ''}
        previousLabel={diffTarget?.previousLabel ?? ''}
        currentLabel={diffTarget?.currentLabel ?? ''}
        previousText={diffTarget?.previousText ?? ''}
        currentText={diffTarget?.currentText ?? ''}
        onClose={() => setDiffTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteConfirm)}
        title={`Delete ${deleteConfirm?.kind === 'memory' ? 'Memory Entry' : 'Production Decision'}?`}
        description={`"${deleteConfirm?.label ?? ''}" will be removed from local IndexedDB. Version history snapshots remain preserved for auditability.`}
        confirmLabel="Delete"
        destructive
        onConfirm={() => void executeDelete()}
        onCancel={() => setDeleteConfirm(null)}
      />
    </div>
  );
}
