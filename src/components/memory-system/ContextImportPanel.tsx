import { useMemo, useRef, useState } from 'react';
import { Copy, Download, FileJson, Upload } from 'lucide-react';
import { db } from '../../db/database';
import { validatePhase7MemoryImportJson } from '../../services/backupService';
import {
  buildContextPackage,
  detectMemoryImportConflicts,
  type ContextSectionSelection,
} from '../../services/projectMemory';
import { triggerFileDownload } from '../../services/skillMarkdown';
import {
  CONTEXT_PACKAGE_FORMATS,
  type CharacterBibleRecord,
  type ContextPackageFormat,
  type ContextPackageRecord,
  type ContinuityRuleRecord,
  type EnvironmentBibleRecord,
  type HistoricalSourceRecord,
  type ProductionDecisionRecord,
  type ProductionProjectRecord,
  type ProductionSceneRecord,
  type ProjectMemoryEntryRecord,
} from '../../types/models';

interface ContextImportPanelProps {
  project: ProductionProjectRecord;
  memoryEntries: ProjectMemoryEntryRecord[];
  characterBibles: CharacterBibleRecord[];
  environmentBibles: EnvironmentBibleRecord[];
  scenes: ProductionSceneRecord[];
  rules: ContinuityRuleRecord[];
  decisions: ProductionDecisionRecord[];
  sources: HistoricalSourceRecord[];
  contextPackages: ContextPackageRecord[];
  onChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const SECTION_LABELS: Array<{ key: keyof ContextSectionSelection; label: string }> = [
  { key: 'projectOverview', label: 'Project Overview' },
  { key: 'historicalContext', label: 'Historical Context & Uncertainty' },
  { key: 'researchSources', label: 'Research Sources' },
  { key: 'characterBibles', label: 'Character Bibles' },
  { key: 'environmentBibles', label: 'Environment Bibles' },
  { key: 'sceneSummaries', label: 'Scene Summaries' },
  { key: 'continuityRules', label: 'Continuity Rules' },
  { key: 'productionStyle', label: 'Production Style & Audio' },
  { key: 'decisions', label: 'Production Decisions' },
];

type ConflictMode = 'skip' | 'overwrite' | 'keep-both';

export function ContextImportPanel({
  project,
  memoryEntries,
  characterBibles,
  environmentBibles,
  scenes,
  rules,
  decisions,
  sources,
  contextPackages,
  onChanged,
  notify,
}: ContextImportPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [format, setFormat] = useState<ContextPackageFormat>('markdown');
  const [sections, setSections] = useState<ContextSectionSelection>({
    projectOverview: true,
    historicalContext: true,
    researchSources: true,
    characterBibles: true,
    environmentBibles: true,
    sceneSummaries: true,
    continuityRules: true,
    productionStyle: true,
    decisions: true,
  });

  const [importPreview, setImportPreview] = useState<{
    projectMemory: ProjectMemoryEntryRecord[];
    characterBibles: CharacterBibleRecord[];
    environmentBibles: EnvironmentBibleRecord[];
    continuityRules: ContinuityRuleRecord[];
    productionDecisions: ProductionDecisionRecord[];
    conflicts: ReturnType<typeof detectMemoryImportConflicts>;
  } | null>(null);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [conflictMode, setConflictMode] = useState<ConflictMode>('skip');

  const projMem = useMemo(() => memoryEntries.filter((m) => m.projectId === project.id), [memoryEntries, project.id]);
  const projChars = useMemo(() => characterBibles.filter((c) => c.projectId === project.id), [characterBibles, project.id]);
  const projEnvs = useMemo(() => environmentBibles.filter((e) => e.projectId === project.id), [environmentBibles, project.id]);
  const projRules = useMemo(() => rules.filter((r) => r.projectId === project.id), [rules, project.id]);
  const projDecs = useMemo(() => decisions.filter((d) => d.projectId === project.id), [decisions, project.id]);
  const projPackages = useMemo(
    () =>
      contextPackages
        .filter((cp) => cp.projectId === project.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [contextPackages, project.id]
  );

  const built = useMemo(
    () =>
      buildContextPackage({
        format,
        project,
        sections,
        memoryEntries: projMem,
        characterBibles: projChars,
        environmentBibles: projEnvs,
        scenes,
        rules: projRules,
        decisions: projDecs,
        sources,
      }),
    [format, project, sections, projMem, projChars, projEnvs, scenes, projRules, projDecs, sources]
  );

  const copyPackage = async () => {
    try {
      await navigator.clipboard.writeText(built.output);
      notify('success', 'Copied AI Context Package to clipboard.');
    } catch {
      notify('error', 'Clipboard permission denied. Select and copy text manually.');
    }
  };

  const downloadAndSavePackage = async () => {
    const ext = format === 'markdown' ? 'md' : format === 'json' ? 'json' : 'txt';
    const mime = format === 'json' ? 'application/json' : format === 'markdown' ? 'text/markdown' : 'text/plain';
    const stamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(built.output, `hiws-context-${project.id}-${stamp}.${ext}`, mime);

    await db.contextPackages.put({
      id: `ctx-${Date.now().toString(36)}`,
      projectId: project.id,
      title: `${project.title} (${format.toUpperCase()})`,
      format,
      includedSections: built.includedSections,
      recordCount: built.recordCount,
      contentPreview: built.output.slice(0, 4000),
      createdAt: new Date().toISOString(),
    });
    notify('success', `Downloaded ${format.toUpperCase()} context package and logged snapshot.`);
    onChanged();
  };

  const exportProjectMemoryV7 = () => {
    const payload = {
      format: 'hiws-project-memory-v7',
      exportedAt: new Date().toISOString(),
      projectId: project.id,
      projectMemory: projMem,
      characterBibles: projChars,
      environmentBibles: projEnvs,
      continuityRules: projRules,
      productionDecisions: projDecs,
    };
    triggerFileDownload(
      JSON.stringify(payload, null, 2),
      `hiws-memory-v7-${project.id}-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json'
    );
    notify('success', 'Exported project memory bundle (hiws-project-memory-v7).');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportErrors([]);
    setImportPreview(null);

    try {
      const text = await file.text();
      const validated = validatePhase7MemoryImportJson(text);
      if (!validated.valid) {
        setImportErrors(validated.errors);
        notify('error', 'Import file failed Zod schema validation. Nothing changed.');
        return;
      }

      const incoming = {
        projectMemory: validated.data.projectMemory,
        characterBibles: validated.data.characterBibles,
        environmentBibles: validated.data.environmentBibles,
        continuityRules: validated.data.continuityRules,
        productionDecisions: validated.data.productionDecisions,
      };
      const conflicts = detectMemoryImportConflicts(incoming, {
        projectMemory: memoryEntries,
        characterBibles,
        environmentBibles,
        continuityRules: rules,
        productionDecisions: decisions,
      });

      setImportPreview({ ...incoming, conflicts });
      notify('info', `Validated import preview (${conflicts.length} duplicate ID(s) detected). Choose conflict handling below.`);
    } catch (err) {
      setImportErrors([err instanceof Error ? err.message : 'Unable to read file.']);
    }
  };

  const applyImport = async () => {
    if (!importPreview) return;
    const conflictIds = new Set(importPreview.conflicts.map((c) => `${c.table}:${c.id}`));
    const suffix = Date.now().toString(36);

    const resolveRows = <T extends { id: string }>(table: string, rows: T[]): T[] => {
      const out: T[] = [];
      for (const r of rows) {
        const isDup = conflictIds.has(`${table}:${r.id}`);
        if (!isDup) {
          out.push(r);
        } else if (conflictMode === 'overwrite') {
          out.push(r);
        } else if (conflictMode === 'keep-both') {
          out.push({ ...r, id: `${r.id}-imp-${suffix}` });
        }
      }
      return out;
    };

    const mRows = resolveRows('projectMemory', importPreview.projectMemory);
    const cRows = resolveRows('characterBibles', importPreview.characterBibles);
    const eRows = resolveRows('environmentBibles', importPreview.environmentBibles);
    const rRows = resolveRows('continuityRules', importPreview.continuityRules);
    const dRows = resolveRows('productionDecisions', importPreview.productionDecisions);

    await db.transaction(
      'rw',
      [db.projectMemory, db.characterBibles, db.environmentBibles, db.continuityRules, db.productionDecisions],
      async () => {
        if (mRows.length) await db.projectMemory.bulkPut(mRows);
        if (cRows.length) await db.characterBibles.bulkPut(cRows);
        if (eRows.length) await db.environmentBibles.bulkPut(eRows);
        if (rRows.length) await db.continuityRules.bulkPut(rRows);
        if (dRows.length) await db.productionDecisions.bulkPut(dRows);
      }
    );

    const total = mRows.length + cRows.length + eRows.length + rRows.length + dRows.length;
    setImportPreview(null);
    notify('success', `Imported ${total} record(s) using "${conflictMode}" policy.`);
    onChanged();
  };

  return (
    <div className="space-y-8">
      {/* AI Context Package Builder */}
      <section className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-sand-primary">AI Context Package Builder</h2>
          <p className="text-xs text-sand-secondary">
            External AI services do <span className="font-semibold text-gold">not</span> automatically read browser IndexedDB. Generate a compact package here and paste or upload it manually when needed.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {SECTION_LABELS.map((sec) => (
            <label
              key={sec.key}
              className="flex items-center gap-2 rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary cursor-pointer"
            >
              <input
                type="checkbox"
                checked={sections[sec.key]}
                onChange={(e) =>
                  setSections((prev) => ({ ...prev, [sec.key]: e.target.checked }))
                }
                className="accent-[#c7a663]"
              />
              <span>{sec.label}</span>
            </label>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {CONTEXT_PACKAGE_FORMATS.map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormat(fmt)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium uppercase ${
                  format === fmt
                    ? 'bg-gold text-[#14130f]'
                    : 'border border-border-strong text-sand-secondary hover:bg-surface-hover'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void copyPackage()}
              className="inline-flex items-center gap-1.5 rounded-md border border-border-strong px-3.5 py-2 text-xs text-sand-primary hover:bg-surface-hover"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Package
            </button>
            <button
              type="button"
              onClick={() => void downloadAndSavePackage()}
              className="inline-flex items-center gap-1.5 rounded-md bg-gold px-3.5 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
            >
              <Download className="h-3.5 w-3.5" />
              Export {format.toUpperCase()}
            </button>
          </div>
        </div>

        <div className="text-[11px] text-sand-muted">
          Included sections: {built.includedSections.join(', ') || 'None'} · {built.recordCount} record(s)
        </div>

        <textarea
          readOnly
          value={built.output}
          rows={12}
          aria-label="Generated AI Context Package preview"
          className="w-full rounded-md border border-border-strong bg-[#0d0d0b] p-3 font-mono text-[11px] leading-relaxed text-sand-secondary"
        />

        {projPackages.length > 0 && (
          <div className="border-t border-border-subtle pt-3 space-y-1.5">
            <div className="text-xs font-medium text-sand-primary">Recent Exported Context Snapshots</div>
            {projPackages.slice(0, 5).map((pkg) => (
              <div key={pkg.id} className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-sand-muted">
                <span>{pkg.title} · {pkg.recordCount} records</span>
                <span>{new Date(pkg.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Memory Import & Export with Conflict Handling */}
      <section className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-sand-primary">Project Memory Import &amp; Export (v7)</h2>
            <p className="text-xs text-sand-secondary">
              Export or restore memory entries, Character Bibles, Environment Bibles, continuity rules, and decisions with strict Zod 4 validation and duplicate conflict preview.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={exportProjectMemoryV7}
              className="inline-flex items-center gap-1.5 rounded-md border border-border-strong px-3.5 py-2 text-xs text-sand-primary hover:bg-surface-hover"
            >
              <FileJson className="h-3.5 w-3.5 text-gold" />
              Export Project JSON
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleImportFile(e)}
              className="hidden"
              aria-label="Import project memory JSON"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-md bg-teal px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              <Upload className="h-3.5 w-3.5" />
              Import JSON Preview
            </button>
          </div>
        </div>

        {importErrors.length > 0 && (
          <div className="rounded-md border border-danger/50 bg-danger-soft p-3 text-xs text-sand-primary space-y-1">
            <div className="font-semibold text-danger">Validation Failed — Nothing Imported</div>
            <ul className="list-disc pl-4 space-y-0.5">
              {importErrors.map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {importPreview && (
          <div className="rounded-md border border-gold/50 bg-[#181611] p-4 space-y-3">
            <div className="text-xs font-semibold text-gold">
              Import Preview Ready — Review Before Applying
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-sand-secondary sm:grid-cols-5 font-mono">
              <div>Memory: {importPreview.projectMemory.length}</div>
              <div>Characters: {importPreview.characterBibles.length}</div>
              <div>Environments: {importPreview.environmentBibles.length}</div>
              <div>Rules: {importPreview.continuityRules.length}</div>
              <div>Decisions: {importPreview.productionDecisions.length}</div>
            </div>

            {importPreview.conflicts.length > 0 && (
              <div className="space-y-2 border-t border-border-subtle pt-2">
                <div className="text-xs font-medium text-sand-primary">
                  {importPreview.conflicts.length} Duplicate ID(s) Detected
                </div>
                <div className="flex flex-wrap gap-2">
                  {(['skip', 'overwrite', 'keep-both'] as ConflictMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setConflictMode(mode)}
                      className={`rounded border px-3 py-1 text-xs capitalize ${
                        conflictMode === mode
                          ? 'border-gold bg-gold-soft text-gold font-medium'
                          : 'border-border-subtle text-sand-secondary'
                      }`}
                    >
                      {mode.replace('-', ' ')}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => void applyImport()}
                className="rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
              >
                Confirm &amp; Apply Import
              </button>
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                className="rounded-md border border-border-strong px-3 py-2 text-xs text-sand-muted hover:text-sand-primary"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
