import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, GitCompareArrows, History, Plus, Trash2, Upload } from 'lucide-react';
import { db } from '../db/database';
import {
  HISTORICAL_PERIODS,
  MEMORY_CATEGORIES,
  type MemoryCategory,
  type MemoryVersionSnapshot,
  type ProjectMemoryAssetRecord,
} from '../types/models';
import { exportProjectMemoryJson, validateMemoryImportJson } from '../services/backupService';
import { slugifyId, triggerFileDownload } from '../services/skillMarkdown';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { VersionDiffModal } from '../components/VersionDiffModal';

interface MemoryPageProps {
  revision: number;
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function MemoryPage({ revision, onDataChanged, notify }: MemoryPageProps) {
  const [records, setRecords] = useState<ProjectMemoryAssetRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ProjectMemoryAssetRecord | null>(null);
  const [diffTarget, setDiffTarget] = useState<MemoryVersionSnapshot | null>(null);
  const [pendingImport, setPendingImport] = useState<ProjectMemoryAssetRecord[] | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MemoryCategory>('Story Continuity');
  const [period, setPeriod] = useState('Cross-Period');
  const [content, setContent] = useState('');
  const [note, setNote] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadRecords = useCallback(async () => {
    const rows = await db.assets.orderBy('updatedAt').reverse().toArray();
    setRecords(rows);
  }, []);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords, revision]);

  const selectRecord = useCallback((rec: ProjectMemoryAssetRecord) => {
    setIsCreating(false);
    setSelectedId(rec.id);
    setTitle(rec.title);
    setCategory(rec.category);
    setPeriod(rec.period);
    setContent(rec.content);
    setNote('');
    setShowHistory(false);
  }, []);

  useEffect(() => {
    if (!isCreating && !selectedId && records.length > 0) {
      selectRecord(records[0]);
    }
  }, [records, isCreating, selectedId, selectRecord]);

  const startNew = () => {
    setIsCreating(true);
    setSelectedId(null);
    setTitle('');
    setCategory('Story Continuity');
    setPeriod('Cross-Period');
    setContent('');
    setNote('Initial memory entry');
    setShowHistory(false);
  };

  const handleSave = async () => {
    if (title.trim().length < 2 || content.trim().length < 3) {
      notify('error', 'Title and content are required.');
      return;
    }
    const now = new Date().toISOString();
    const existing = !isCreating && selectedId ? records.find((r) => r.id === selectedId) : undefined;
    const nextVersion = existing ? existing.version + 1 : 1;

    const record: ProjectMemoryAssetRecord = {
      id: existing?.id ?? `mem-${slugifyId(title)}-${Date.now().toString(36).slice(-3)}`,
      assetKind: 'memory',
      category,
      title: title.trim(),
      content: content.trim(),
      period,
      version: nextVersion,
      history: [
        ...(existing?.history ?? []),
        {
          version: nextVersion,
          title: title.trim(),
          content: content.trim(),
          savedAt: now,
          note: note.trim() || `Saved v${nextVersion}`,
        },
      ],
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    await db.assets.put(record);
    setIsCreating(false);
    setSelectedId(record.id);
    setNote('');
    await loadRecords();
    onDataChanged();
    notify('success', existing ? `Saved v${nextVersion} (previous history preserved).` : 'Memory record created.');
  };

  const handleExport = async () => {
    const json = await exportProjectMemoryJson();
    triggerFileDownload(json, `hiws-project-memory-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
    notify('success', 'Exported project memory JSON.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const result = validateMemoryImportJson(text);
    if (!result.valid || !result.records) {
      notify('error', `Invalid memory JSON: ${result.errors[0] ?? 'validation failed'}`);
      return;
    }
    setPendingImport(result.records);
  };

  const selectedRecord = records.find((r) => r.id === selectedId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-sand-primary">Project Memory</h1>
          <p className="mt-1 text-sm text-sand-secondary">
            Persistent local continuity ledger with non-destructive version history.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input ref={fileInputRef} type="file" accept=".json,application/json" onChange={handleImportFile} className="hidden" aria-label="Import project memory JSON" />
          <button type="button" onClick={() => fileInputRef.current?.click()} className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-sand-primary hover:bg-surface-hover">
            <Upload className="h-3.5 w-3.5" />
            Import JSON
          </button>
          <button type="button" onClick={() => void handleExport()} className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-sand-primary hover:bg-surface-hover">
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button type="button" onClick={startNew} className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover">
            <Plus className="h-3.5 w-3.5" />
            New Memory
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-4">
          <ul className="divide-y divide-border-subtle overflow-hidden rounded-lg border border-border-subtle bg-surface">
            {records.map((rec) => (
              <li key={rec.id} className={!isCreating && selectedId === rec.id ? 'bg-surface-raised' : ''}>
                <button type="button" onClick={() => selectRecord(rec)} className="block w-full px-4 py-3 text-left hover:bg-surface-hover">
                  <div className={`text-sm font-medium ${!isCreating && selectedId === rec.id ? 'text-gold' : 'text-sand-primary'}`}>{rec.title}</div>
                  <div className="mt-0.5 text-xs text-sand-muted">
                    {rec.category} · <span className="font-mono tabular-nums">v{rec.version}</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="xl:col-span-8">
          <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
              <div>
                <h2 className="text-xl font-semibold text-sand-primary">{isCreating ? 'New Memory Record' : title}</h2>
                {selectedRecord && !isCreating && (
                  <p className="font-mono text-xs text-sand-muted tabular-nums">
                    ID: {selectedRecord.id} · Version {selectedRecord.version}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {!isCreating && selectedRecord && (
                  <>
                    <button type="button" onClick={() => setShowHistory((h) => !h)} className="inline-flex items-center gap-1 rounded border border-border-strong px-2.5 py-1 text-xs text-sand-secondary hover:bg-surface-hover">
                      <History className="h-3.5 w-3.5" />
                      History ({selectedRecord.history.length})
                    </button>
                    <button type="button" onClick={() => setDeleteTarget(selectedRecord)} className="inline-flex items-center gap-1 rounded border border-danger/40 px-2.5 py-1 text-xs text-danger hover:bg-danger-soft">
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </>
                )}
              </div>
            </div>

            {showHistory && selectedRecord && (
              <div className="rounded-md border border-border-subtle bg-[#12120f] p-3 space-y-2">
                {selectedRecord.history
                  .slice()
                  .reverse()
                  .map((h) => (
                    <div key={h.version} className="border-b border-border-subtle pb-2 last:border-b-0 last:pb-0 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-gold">v{h.version} — {h.note}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sand-muted tabular-nums">{new Date(h.savedAt).toLocaleString()}</span>
                          <button
                            type="button"
                            onClick={() => setDiffTarget(h)}
                            className="inline-flex items-center gap-1 rounded border border-border-strong px-2 py-0.5 text-[11px] text-teal-text hover:bg-teal-soft"
                          >
                            <GitCompareArrows className="h-3 w-3" />
                            Compare Diff
                          </button>
                        </div>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-sand-secondary">{h.content}</p>
                    </div>
                  ))}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="mem-title" className="block text-xs text-sand-secondary">Title</label>
                <input id="mem-title" value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary" />
              </div>
              <div>
                <label htmlFor="mem-cat" className="block text-xs text-sand-secondary">Category</label>
                <select id="mem-cat" value={category} onChange={(e) => setCategory(e.target.value as MemoryCategory)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary">
                  {MEMORY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="mem-period" className="block text-xs text-sand-secondary">Period</label>
                <select id="mem-period" value={period} onChange={(e) => setPeriod(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary">
                  <option value="Cross-Period">Cross-Period</option>
                  {HISTORICAL_PERIODS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="mem-content" className="block text-xs text-sand-secondary">Continuity Specification</label>
                <textarea id="mem-content" rows={7} value={content} onChange={(e) => setContent(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary" />
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-border-subtle pt-3 sm:flex-row sm:items-center">
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Version update note (optional)" aria-label="Memory update note" className="flex-1 rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary" />
              <button type="button" onClick={() => void handleSave()} className="whitespace-nowrap rounded-md bg-gold px-5 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover">
                Save New Version
              </button>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title ?? ''}"?`}
        description="This permanently removes the memory record and its version history from IndexedDB."
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (!deleteTarget) return;
          await db.assets.delete(deleteTarget.id);
          setSelectedId(null);
          setDeleteTarget(null);
          await loadRecords();
          onDataChanged();
          notify('success', 'Memory record deleted.');
        }}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(pendingImport)}
        title="Merge Imported Project Memory?"
        description={`Validated ${pendingImport?.length ?? 0} memory records. Existing records with matching IDs will be updated to the imported versions; other records will be preserved.`}
        confirmLabel="Import & Merge"
        onConfirm={async () => {
          if (!pendingImport) return;
          await db.assets.bulkPut(pendingImport);
          setPendingImport(null);
          await loadRecords();
          onDataChanged();
          notify('success', 'Imported project memory records.');
        }}
        onCancel={() => setPendingImport(null)}
      />
      <VersionDiffModal
        open={Boolean(diffTarget)}
        title={`Diff: ${title || selectedRecord?.title || 'Project Memory'}`}
        previousLabel={`v${diffTarget?.version ?? ''}`}
        currentLabel="Current Editor Draft"
        previousText={diffTarget?.content ?? ''}
        currentText={content}
        onClose={() => setDiffTarget(null)}
      />
    </div>
  );
}
