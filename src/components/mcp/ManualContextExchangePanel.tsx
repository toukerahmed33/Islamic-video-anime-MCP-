import { useEffect, useState } from 'react';
import { Check, Copy, Database, Download, ShieldAlert, Upload } from 'lucide-react';
import { db } from '../../db/database';
import type {
  CharacterBibleRecord,
  ContinuityRuleRecord,
  EnvironmentBibleRecord,
  HistoricalSourceRecord,
  ProductionProjectRecord,
} from '../../types/models';
import {
  STORAGE_BOUNDARY_DISCLOSURE,
  buildContextExchangeBundle,
  parseContextExchangeJson,
  type ContextExchangeBundle,
  type ContextExchangeSelection,
} from '../../services/mcpDeployment';

interface ManualContextExchangePanelProps {
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function ManualContextExchangePanel({ notify }: ManualContextExchangePanelProps) {
  const [projects, setProjects] = useState<ProductionProjectRecord[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [charBibles, setCharBibles] = useState<CharacterBibleRecord[]>([]);
  const [envBibles, setEnvBibles] = useState<EnvironmentBibleRecord[]>([]);
  const [sources, setSources] = useState<HistoricalSourceRecord[]>([]);
  const [rules, setRules] = useState<ContinuityRuleRecord[]>([]);

  const [selection, setSelection] = useState<ContextExchangeSelection>({
    projectContext: true,
    characterBibles: true,
    environmentBibles: true,
    historicalReferences: true,
    continuityRules: true,
  });

  const [exportedPreview, setExportedPreview] = useState('');
  const [copied, setCopied] = useState(false);

  const [importText, setImportText] = useState('');
  const [importPreview, setImportPreview] = useState<{
    bundle: ContextExchangeBundle;
    counts: Record<string, number>;
  } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const loadData = async () => {
    const [pList, cbList, ebList, srcList, rList] = await Promise.all([
      db.productionProjects.toArray(),
      db.characterBibles.toArray(),
      db.environmentBibles.toArray(),
      db.historicalSources.toArray(),
      db.continuityRules.toArray(),
    ]);
    setProjects(pList);
    setCharBibles(cbList);
    setEnvBibles(ebList);
    setSources(srcList);
    setRules(rList);
    if (!selectedProjectId && pList.length > 0) {
      setSelectedProjectId(pList[0].id);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedProject = projects.find((p) => p.id === selectedProjectId) ?? projects[0];
  const projectChars = selectedProject ? charBibles.filter((c) => c.projectId === selectedProject.id) : [];
  const projectEnvs = selectedProject ? envBibles.filter((e) => e.projectId === selectedProject.id) : [];
  const projectRules = selectedProject ? rules.filter((r) => r.projectId === selectedProject.id) : [];

  const generateExport = () => {
    if (!selectedProject) {
      notify('error', 'No production project found in IndexedDB.');
      return null;
    }
    const bundle = buildContextExchangeBundle({
      project: selectedProject,
      selection,
      characterBibles: projectChars,
      environmentBibles: projectEnvs,
      historicalReferences: sources,
      continuityRules: projectRules,
    });
    const text = JSON.stringify(bundle, null, 2);
    setExportedPreview(text);
    return text;
  };

  const handleCopyExport = async () => {
    const text = generateExport();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      notify('success', 'Context package copied to clipboard (local only; nothing uploaded).');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      notify('error', 'Clipboard copy failed. Use Download JSON instead.');
    }
  };

  const handleDownloadExport = () => {
    const text = generateExport();
    if (!text || !selectedProject) return;
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hiws-context-${selectedProject.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('success', 'Downloaded context exchange JSON package.');
  };

  const handleValidateImport = (raw: string) => {
    setImportText(raw);
    if (!raw.trim()) {
      setImportPreview(null);
      setImportError(null);
      return;
    }
    const res = parseContextExchangeJson(raw);
    if (!res.ok) {
      setImportPreview(null);
      setImportError(res.error);
    } else {
      setImportError(null);
      setImportPreview({ bundle: res.bundle, counts: res.counts });
    }
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setImportError('File exceeds 2 MB safety limit.');
      setImportPreview(null);
      return;
    }
    const text = await file.text();
    handleValidateImport(text);
  };

  const handleConfirmImport = async () => {
    if (!importPreview) return;
    setImporting(true);
    try {
      const now = new Date().toISOString();
      const b = importPreview.bundle;

      if (b.characterBibles && b.characterBibles.length > 0) {
        await db.characterBibles.bulkPut(
          b.characterBibles.map((c) => ({
            id: c.id,
            projectId: c.projectId,
            stableCharacterId: c.stableCharacterId,
            name: c.name,
            appearance: c.appearance,
            ageRange: '',
            costumeRules: c.costumeRules,
            colorPalette: '',
            personality: '',
            voice: c.voice,
            expressions: '',
            movement: '',
            props: '',
            visualReferences: '',
            forbiddenChanges: c.forbiddenChanges,
            approvedVariations: c.approvedVariations,
            sceneIds: [],
            version: 1,
            createdAt: now,
            updatedAt: now,
          }))
        );
      }
      if (b.environmentBibles && b.environmentBibles.length > 0) {
        await db.environmentBibles.bulkPut(
          b.environmentBibles.map((e) => ({
            id: e.id,
            projectId: e.projectId,
            stableEnvironmentId: e.stableEnvironmentId,
            location: e.location,
            historicalPeriod: e.historicalPeriod,
            architecture: e.architecture,
            geography: '',
            weather: '',
            lighting: e.lighting,
            materials: e.materials,
            colors: '',
            backgroundElements: '',
            continuityRules: e.continuityRules,
            linkedSceneIds: [],
            version: 1,
            createdAt: now,
            updatedAt: now,
          }))
        );
      }
      if (b.historicalReferences && b.historicalReferences.length > 0) {
        await db.historicalSources.bulkPut(
          b.historicalReferences.map((r) => ({
            id: r.id,
            title: r.title,
            period: r.period,
            category: (r.category as HistoricalSourceRecord['category']) || 'Architecture',
            region: '',
            description: r.description,
            sources: ['Imported via manual HIWS context exchange package.'],
            evidenceType: (r.evidenceType as HistoricalSourceRecord['evidenceType']) || 'Scholarly Interpretation',
            confidenceLevel: (r.confidenceLevel as HistoricalSourceRecord['confidenceLevel']) || 'Medium',
            historicalNotes: '',
            reconstructionNotes: '',
            createdAt: now,
            updatedAt: now,
          }))
        );
      }
      if (b.continuityRules && b.continuityRules.length > 0) {
        await db.continuityRules.bulkPut(
          b.continuityRules.map((r) => ({
            id: r.id,
            projectId: r.projectId,
            title: r.title,
            level: r.level,
            scope: (['project', 'character', 'environment', 'historical', 'audio', 'visual'].includes(r.scope)
              ? r.scope
              : 'project') as ContinuityRuleRecord['scope'],
            description: r.description,
            checkKeywords: r.checkKeywords,
            suggestedCorrection: r.suggestedCorrection,
            enabled: r.enabled,
            createdAt: now,
            updatedAt: now,
          }))
        );
      }

      await loadData();
      setImportPreview(null);
      setImportText('');
      notify('success', 'Imported context package records safely into local IndexedDB.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed importing context package.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 rounded-md border border-gold/25 bg-gold/5 px-4 py-3 text-xs leading-relaxed text-sand-secondary sm:flex-row sm:items-start">
        <ShieldAlert className="h-4 w-4 shrink-0 text-gold mt-0.5" />
        <p>
          <strong className="text-sand-primary">Manual Exchange Only: </strong>
          {STORAGE_BOUNDARY_DISCLOSURE}
        </p>
      </div>

      {/* Export Local Project Context */}
      <section className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-sand-primary flex items-center gap-2">
              <Database className="h-4 w-4 text-gold" />
              Export Local Project Context
            </h2>
            <p className="text-xs text-sand-muted">
              Select which IndexedDB sections to bundle into a portable JSON context package for Claude or MCP tool calls.
            </p>
          </div>
          {projects.length > 0 && (
            <select
              aria-label="Select project to export"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary focus:border-gold focus:outline-none"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 text-xs">
          {([
            ['projectContext', 'Selected Project Context', selectedProject ? 1 : 0],
            ['characterBibles', 'Character Bible', projectChars.length],
            ['environmentBibles', 'Environment Bible', projectEnvs.length],
            ['historicalReferences', 'Historical References', sources.length],
            ['continuityRules', 'Continuity Rules', projectRules.length],
          ] as const).map(([key, label, count]) => (
            <label
              key={key}
              className="flex cursor-pointer items-center justify-between gap-2 rounded-md border border-border-subtle bg-[#12120f] px-3 py-2.5 text-sand-primary hover:border-border-strong"
            >
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={selection[key]}
                  onChange={(e) => setSelection((prev) => ({ ...prev, [key]: e.target.checked }))}
                  className="accent-gold"
                />
                {label}
              </span>
              <span className="font-mono text-[11px] text-sand-muted">{count}</span>
            </label>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleCopyExport()}
            className="inline-flex items-center gap-1.5 rounded-md bg-gold px-3.5 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied JSON' : 'Copy Context JSON'}
          </button>
          <button
            type="button"
            onClick={handleDownloadExport}
            className="inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-[#12120f] px-3.5 py-2 text-xs font-medium text-sand-primary hover:bg-surface-hover"
          >
            <Download className="h-3.5 w-3.5" />
            Download .json
          </button>
        </div>

        {exportedPreview && (
          <pre className="studio-scroll max-h-56 overflow-auto rounded-md border border-border-subtle bg-[#0d0d0b] p-3 font-mono text-[11px] text-sand-secondary">
            {exportedPreview}
          </pre>
        )}
      </section>

      {/* Import Context Package */}
      <section className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-sand-primary flex items-center gap-2">
              <Upload className="h-4 w-4 text-teal-text" />
              Import Context Package
            </h2>
            <p className="text-xs text-sand-muted">
              Validate a <span className="font-mono">hiws-context-exchange-v1</span> JSON file before merging into local IndexedDB.
            </p>
          </div>
          <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-[#12120f] px-3 py-1.5 text-xs font-medium text-sand-primary hover:bg-surface-hover w-fit">
            <Upload className="h-3.5 w-3.5" />
            Choose JSON File
            <input
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => void handleFileUpload(e.target.files?.[0])}
            />
          </label>
        </div>

        <textarea
          rows={5}
          value={importText}
          onChange={(e) => handleValidateImport(e.target.value)}
          placeholder='Paste an exported {"format":"hiws-context-exchange-v1", ...} JSON bundle to preview and validate...'
          spellCheck={false}
          className="studio-scroll w-full rounded-md border border-border-subtle bg-[#0d0d0b] p-3 font-mono text-xs text-sand-primary focus:border-gold focus:outline-none"
        />

        {importError && (
          <div className="rounded-md border border-danger/40 bg-danger-soft px-3 py-2 text-xs text-sand-primary">
            {importError}
          </div>
        )}

        {importPreview && (
          <div className="rounded-md border border-teal/40 bg-[#121817] p-3.5 space-y-3 text-xs">
            <div className="font-medium text-teal-text">Validated Context Package Preview</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 font-mono text-[11px] text-sand-secondary">
              <div>Project: {importPreview.counts.projectContext}</div>
              <div>Characters: {importPreview.counts.characterBibles}</div>
              <div>Environments: {importPreview.counts.environmentBibles}</div>
              <div>Sources: {importPreview.counts.historicalReferences}</div>
              <div>Rules: {importPreview.counts.continuityRules}</div>
            </div>
            <button
              type="button"
              disabled={importing}
              onClick={() => void handleConfirmImport()}
              className="inline-flex items-center gap-1.5 rounded-md bg-teal px-3.5 py-1.5 text-xs font-semibold text-sand-primary hover:opacity-90 disabled:opacity-60"
            >
              {importing ? 'Importing…' : 'Confirm Import to IndexedDB'}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
