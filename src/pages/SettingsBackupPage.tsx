import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Database,
  Download,
  FileArchive,
  HardDrive,
  Info,
  Lock,
  Plug,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { db, HIWS_DB_NAME, HIWS_SCHEMA_VERSION, resetDatabaseToSeed } from '../db/database';
import {
  createFullBackupBundle,
  detectBackupDuplicates,
  exportFullProjectMemoryJson,
  exportHistoricalLibraryJson,
  exportScenesJson,
  exportSelectedProjectJson,
  MAX_BACKUP_FILE_BYTES,
  restoreBackupBundle,
  validateBackupJson,
  type BackupValidationResult,
  type DuplicateConflictReport,
} from '../services/backupService';
import { exportSkillsZip, triggerFileDownload } from '../services/skillMarkdown';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { McpInfoPayload } from '../hooks/useStudioData';

interface SettingsBackupPageProps {
  mcpInfo?: McpInfoPayload | null;
  onRefreshMcpInfo?: () => Promise<void>;
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

interface ProviderStatusSummary {
  id: string;
  apiKeyStatus: string;
  connectionStatus: string;
  envVarName: string;
}

const DOC_INDEX = [
  { file: 'README.md', label: 'Project overview & quick start' },
  { file: 'USER-GUIDE.md', label: 'Beginner & Android usage guide' },
  { file: 'INSTALLATION-GUIDE.md', label: 'Setup & local/remote installation' },
  { file: 'ARCHITECTURE.md', label: 'System architecture & storage boundary' },
  { file: 'DATA-MODEL.md', label: 'Dexie v8 schema (65 tables) & relationships' },
  { file: 'MCP-SETUP.md', label: 'MCP endpoint & Claude connection setup' },
  { file: 'SECURITY-REPORT.md', label: 'Honest security assessment & safeguards' },
  { file: 'TEST-REPORT.md', label: 'Functional, MCP, workflow & mobile test log' },
  { file: 'BACKUP-RESTORE.md', label: 'Backup, restore & disaster recovery steps' },
  { file: 'KNOWN-LIMITATIONS.md', label: 'Current limits & honest scope notes' },
  { file: 'RELEASE-NOTES.md', label: 'HIWS v1.0.0 Phase 11 release summary' },
];

function formatBytes(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes)) return 'Unavailable';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function SettingsBackupPage({
  mcpInfo,
  onRefreshMcpInfo,
  onDataChanged,
  notify,
}: SettingsBackupPageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [validationPreview, setValidationPreview] = useState<BackupValidationResult | null>(null);
  const [duplicateReport, setDuplicateReport] = useState<DuplicateConflictReport | null>(null);
  const [confirmMode, setConfirmMode] = useState<'merge' | 'replace' | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const [projects, setProjects] = useState<Array<{ id: string; title: string }>>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [storageInfo, setStorageInfo] = useState<{
    usage: number | null;
    quota: number | null;
    totalRecords: number;
    tableCount: number;
  }>({ usage: null, quota: null, totalRecords: 0, tableCount: db.tables.length });

  const [providerStatuses, setProviderStatuses] = useState<ProviderStatusSummary[] | null>(null);
  const [checkingProviders, setCheckingProviders] = useState(false);

  const loadStorageOverview = useCallback(async () => {
    try {
      const [projList, counts] = await Promise.all([
        db.productionProjects.toArray(),
        Promise.all(db.tables.map((t) => t.count())),
      ]);
      setProjects(projList.map((p) => ({ id: p.id, title: p.title })));
      if (projList.length > 0 && !selectedProjectId) {
        setSelectedProjectId(projList[0].id);
      }

      let usage: number | null = null;
      let quota: number | null = null;
      if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
        const est = await navigator.storage.estimate();
        usage = est.usage ?? null;
        quota = est.quota ?? null;
      }

      setStorageInfo({
        usage,
        quota,
        totalRecords: counts.reduce((sum, c) => sum + c, 0),
        tableCount: db.tables.length,
      });
    } catch {
      // Non-fatal fallback
    }
  }, [selectedProjectId]);

  useEffect(() => {
    void loadStorageOverview();
  }, [loadStorageOverview]);

  const handleCheckProviders = async () => {
    setCheckingProviders(true);
    try {
      const res = await fetch('/api/ai/providers');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { providers: ProviderStatusSummary[] };
      setProviderStatuses(data.providers);
      notify('info', 'Refreshed server-side AI provider env status (keys never leave server).');
    } catch (err) {
      notify('error', `Could not read provider status: ${err instanceof Error ? err.message : 'network error'}`);
    } finally {
      setCheckingProviders(false);
    }
  };

  const handleExportFullBackup = async () => {
    try {
      const bundle = await createFullBackupBundle();
      const stamp = new Date().toISOString().slice(0, 10);
      triggerFileDownload(
        JSON.stringify(bundle, null, 2),
        `hiws-full-backup-v${HIWS_SCHEMA_VERSION}-${stamp}.json`,
        'application/json'
      );
      notify('success', `Exported full backup (${storageInfo.tableCount} tables, schema v${HIWS_SCHEMA_VERSION}).`);
    } catch (err) {
      notify('error', `Backup export failed: ${err instanceof Error ? err.message : 'error'}`);
    }
  };

  const handleExportSelectedProject = async () => {
    if (!selectedProjectId) {
      notify('info', 'Create or select a production project first.');
      return;
    }
    const json = await exportSelectedProjectJson(selectedProjectId);
    if (!json) {
      notify('error', 'Selected project could not be found.');
      return;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(json, `hiws-project-${selectedProjectId}-${stamp}.json`, 'application/json');
    notify('success', 'Exported selected production project bundle (.json).');
  };

  const handleExportSkillsZip = async () => {
    const skills = await db.skills.toArray();
    if (skills.length === 0) {
      notify('info', 'No skills in local database to export.');
      return;
    }
    const blob = await exportSkillsZip(skills);
    triggerFileDownload(blob, `hiws-skills-${new Date().toISOString().slice(0, 10)}.zip`, 'application/zip');
    notify('success', `Exported ${skills.length} skills as ZIP.`);
  };

  const handleExportHistorical = async () => {
    const json = await exportHistoricalLibraryJson();
    triggerFileDownload(
      json,
      `hiws-historical-library-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json'
    );
    notify('success', 'Exported Historical Knowledge & Evidence library (.json).');
  };

  const handleExportMemory = async () => {
    const json = await exportFullProjectMemoryJson();
    triggerFileDownload(
      json,
      `hiws-project-memory-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json'
    );
    notify('success', 'Exported Project Memory, Bibles & continuity records (.json).');
  };

  const handleExportScenes = async () => {
    const scenes = await db.scenes.toArray();
    triggerFileDownload(
      exportScenesJson(scenes),
      `hiws-scene-specs-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json'
    );
    notify('success', `Exported ${scenes.length} scene template specifications.`);
  };

  const handleBackupFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_BACKUP_FILE_BYTES) {
      setDuplicateReport(null);
      setValidationPreview({
        valid: false,
        errors: [`Backup file exceeds the ${formatBytes(MAX_BACKUP_FILE_BYTES)} safety limit.`],
      });
      notify('error', 'Backup file is too large to validate safely on this device.');
      return;
    }
    try {
      const text = await file.text();
      const result = validateBackupJson(text);
      setValidationPreview(result);
      if (!result.valid || !result.bundle) {
        setDuplicateReport(null);
        notify('error', 'Backup file failed Zod schema validation.');
      } else {
        const dupes = await detectBackupDuplicates(result.bundle);
        setDuplicateReport(dupes);
        notify('info', 'Backup validated. Review duplicate counts and choose Merge or Replace.');
      }
    } catch (err) {
      notify('error', `Could not read file: ${err instanceof Error ? err.message : 'error'}`);
    }
  };

  const executeRestore = async (mode: 'merge' | 'replace') => {
    if (!validationPreview?.bundle) return;
    try {
      await restoreBackupBundle(validationPreview.bundle, mode);
      setConfirmMode(null);
      setValidationPreview(null);
      setDuplicateReport(null);
      await loadStorageOverview();
      onDataChanged();
      notify('success', mode === 'replace' ? 'Database replaced from backup.' : 'Backup merged into local database.');
    } catch (err) {
      notify('error', `Restore failed: ${err instanceof Error ? err.message : 'error'}`);
    }
  };

  const executeReset = async () => {
    try {
      await resetDatabaseToSeed();
      setConfirmReset(false);
      await loadStorageOverview();
      onDataChanged();
      notify('success', 'Local database reset to initial HIWS starter dataset.');
    } catch (err) {
      notify('error', `Reset failed: ${err instanceof Error ? err.message : 'error'}`);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-3xl font-semibold text-sand-primary">Settings & Backup</h1>
        <p className="mt-1 text-sm text-sand-secondary">
          Application details, local storage health, validated backup/restore, MCP status, provider configuration, and security overview.
        </p>
      </div>

      {/* Application & Storage Overview */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
          <div className="flex items-center gap-2 text-sand-primary">
            <Info className="h-4 w-4 text-gold" />
            <h2 className="font-editorial text-xl font-semibold">Application & Version</h2>
          </div>
          <dl className="grid gap-2 text-xs">
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
              <dt className="text-sand-muted">Application</dt>
              <dd className="text-sand-primary">Historical Islamic World Studio (HIWS)</dd>
            </div>
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
              <dt className="text-sand-muted">Release Version</dt>
              <dd className="font-mono text-sand-primary">v1.0.0 (Phase 11 QA & Release)</dd>
            </div>
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
              <dt className="text-sand-muted">Android APK Status</dt>
              <dd className="text-sand-secondary">Web app only (no native APK built)</dd>
            </div>
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
              <dt className="text-sand-muted">AI Rendering Scope</dt>
              <dd className="text-sand-secondary">Pre-production planning & prompt engine</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
          <div className="flex items-center gap-2 text-sand-primary">
            <HardDrive className="h-4 w-4 text-teal-text" />
            <h2 className="font-editorial text-xl font-semibold">Local Storage Health</h2>
          </div>
          <dl className="grid gap-2 text-xs">
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
              <dt className="text-sand-muted">IndexedDB Database</dt>
              <dd className="font-mono text-sand-primary">{HIWS_DB_NAME} (schema v{HIWS_SCHEMA_VERSION})</dd>
            </div>
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
              <dt className="text-sand-muted">Tables & Records</dt>
              <dd className="font-mono text-sand-primary tabular-nums">
                {storageInfo.tableCount} tables · {storageInfo.totalRecords} records
              </dd>
            </div>
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
              <dt className="text-sand-muted">Browser Storage Used</dt>
              <dd className="font-mono text-sand-secondary tabular-nums">
                {formatBytes(storageInfo.usage)} / {formatBytes(storageInfo.quota)}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
              <dt className="text-sand-muted">Persistence Warning</dt>
              <dd className="text-sand-secondary">Clearing browser site data deletes local records</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Export Packages */}
      <section className="rounded-lg border border-border-subtle bg-surface p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-gold" />
          <h2 className="font-editorial text-xl font-semibold text-sand-primary">Backup & Export Packages</h2>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <button
            type="button"
            onClick={() => void handleExportFullBackup()}
            className="flex min-h-[60px] items-center justify-between gap-3 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-left text-sm text-sand-primary hover:bg-gold/15 sm:col-span-2 lg:col-span-2"
          >
            <div>
              <div className="font-medium">Full Workspace Backup</div>
              <div className="text-xs text-sand-muted">All {storageInfo.tableCount} IndexedDB tables (.json)</div>
            </div>
            <Download className="h-4 w-4 text-gold shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => void handleExportSkillsZip()}
            className="flex min-h-[56px] items-center justify-between gap-3 rounded-md border border-border-strong bg-[#12120f] px-4 py-3 text-left text-sm text-sand-primary hover:bg-surface-hover"
          >
            <div>
              <div className="font-medium">Skills Library Package</div>
              <div className="text-xs text-sand-muted">SKILL.md folders + manifest (.zip)</div>
            </div>
            <FileArchive className="h-4 w-4 text-gold shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => void handleExportHistorical()}
            className="flex min-h-[56px] items-center justify-between gap-3 rounded-md border border-border-strong bg-[#12120f] px-4 py-3 text-left text-sm text-sand-primary hover:bg-surface-hover"
          >
            <div>
              <div className="font-medium">Historical Library</div>
              <div className="text-xs text-sand-muted">Periods, events, figures & sources (.json)</div>
            </div>
            <Download className="h-4 w-4 text-teal-text shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => void handleExportMemory()}
            className="flex min-h-[56px] items-center justify-between gap-3 rounded-md border border-border-strong bg-[#12120f] px-4 py-3 text-left text-sm text-sand-primary hover:bg-surface-hover"
          >
            <div>
              <div className="font-medium">Project Memory Backup</div>
              <div className="text-xs text-sand-muted">Bibles, rules, warnings & history (.json)</div>
            </div>
            <Download className="h-4 w-4 text-teal-text shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => void handleExportScenes()}
            className="flex min-h-[60px] items-center justify-between gap-3 rounded-md border border-border-strong bg-[#12120f] px-4 py-3 text-left text-sm text-sand-primary hover:bg-surface-hover"
          >
            <div>
              <div className="font-medium">Scene Templates</div>
              <div className="text-xs text-sand-muted">Reusable scene specifications (.json)</div>
            </div>
            <Download className="h-4 w-4 text-teal-text shrink-0" />
          </button>
        </div>

        <div className="flex flex-col gap-3 rounded-md border border-border-strong bg-[#12120f] p-3.5 sm:flex-row sm:items-end sm:justify-between">
          <label className="flex-1 text-xs text-sand-muted">
            Selected Project Backup (project, scenes, shots, bibles, continuity &amp; history)
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="mt-1.5 min-h-[40px] w-full rounded border border-border-subtle bg-canvas px-3 py-2 text-xs text-sand-primary"
            >
              {projects.length === 0 ? (
                <option value="">No projects found</option>
              ) : (
                projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))
              )}
            </select>
          </label>
          <button
            type="button"
            disabled={!selectedProjectId}
            onClick={() => void handleExportSelectedProject()}
            className="flex min-h-[40px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded border border-border-subtle bg-surface px-4 py-2 text-xs font-medium text-sand-primary hover:bg-surface-hover disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5 text-gold" />
            Export Project JSON
          </button>
        </div>
      </section>

      {/* Validated Import & Restore */}
      <section className="rounded-lg border border-border-subtle bg-surface p-5 sm:p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-sand-primary">Restore Full Backup (JSON)</h2>
            <p className="text-xs text-sand-secondary">
              Files are size-checked, Zod-validated, and scanned for duplicate IDs before anything is modified.
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleBackupFileSelected}
            className="hidden"
            aria-label="Upload full backup JSON"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[40px] whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-md border border-border-strong bg-[#12120f] px-4 py-2 text-xs font-medium text-sand-primary hover:bg-surface-hover"
          >
            <Upload className="h-3.5 w-3.5" />
            Select Backup File
          </button>
        </div>

        <ol className="list-decimal pl-5 text-xs leading-relaxed text-sand-muted space-y-1">
          <li>Download a fresh <strong>Full Workspace Backup</strong> before restoring or switching devices.</li>
          <li>Select your saved <span className="font-mono">.json</span> file above to preview schema version, export timestamp, and duplicate IDs.</li>
          <li>Use <strong>Merge</strong> to keep existing unique records, or <strong>Replace</strong> on a clean browser database.</li>
        </ol>

        {validationPreview && (
          <div className="rounded-md border border-border-strong bg-[#12120f] p-4 space-y-3">
            {!validationPreview.valid ? (
              <div>
                <div className="text-xs font-semibold text-danger">Validation Failed — Nothing Imported</div>
                <ul className="mt-1.5 list-disc pl-4 text-xs text-sand-secondary space-y-0.5">
                  {validationPreview.errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-teal-text">
                    Schema v{validationPreview.bundle?.schemaVersion} Valid · Exported {validationPreview.bundle?.exportedAt}
                  </span>
                  {duplicateReport && (
                    <span className="font-mono text-gold tabular-nums">
                      {duplicateReport.newRecords} new · {duplicateReport.matchingExisting} matching IDs
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-sand-secondary sm:grid-cols-4 font-mono tabular-nums">
                  {Object.entries(validationPreview.summary ?? {})
                    .filter(([, v]) => v > 0)
                    .map(([k, v]) => (
                      <div key={k} className="rounded border border-border-subtle px-2.5 py-1.5 truncate">
                        {k}: <span className="text-sand-primary">{v}</span>
                      </div>
                    ))}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setConfirmMode('merge')}
                    className="min-h-[40px] rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
                  >
                    Merge with Existing Data
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmMode('replace')}
                    className="min-h-[40px] rounded-md border border-danger/50 px-4 py-2 text-xs font-medium text-danger hover:bg-danger-soft"
                  >
                    Replace Entire Database
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setValidationPreview(null);
                      setDuplicateReport(null);
                    }}
                    className="min-h-[40px] rounded-md border border-border-strong px-3 py-2 text-xs text-sand-muted hover:text-sand-primary"
                  >
                    Cancel
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </section>

      {/* MCP & Provider Configuration Summary (Zero Secrets Shown) */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Plug className="h-4 w-4 text-gold" />
              <h2 className="font-editorial text-xl font-semibold text-sand-primary">MCP Configuration</h2>
            </div>
            {onRefreshMcpInfo && (
              <button
                type="button"
                onClick={() => void onRefreshMcpInfo()}
                className="inline-flex min-h-[34px] items-center gap-1 rounded border border-border-subtle px-2.5 py-1 text-xs text-sand-secondary hover:bg-surface-hover"
              >
                <RefreshCw className="h-3 w-3" />
                Refresh
              </button>
            )}
          </div>
          <dl className="grid gap-2 text-xs">
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
              <dt className="text-sand-muted">Endpoint</dt>
              <dd className="font-mono text-sand-primary">{mcpInfo?.endpoint ?? '/mcp'}</dd>
            </div>
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
              <dt className="text-sand-muted">Auth Token Required</dt>
              <dd className="font-mono text-sand-secondary">
                {mcpInfo?.authRequired ? 'Yes (MCP_AUTH_TOKEN set)' : 'Not set (configure before public deploy)'}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
              <dt className="text-sand-muted">Capabilities</dt>
              <dd className="font-mono text-sand-secondary tabular-nums">
                {mcpInfo ? `${mcpInfo.tools.length} tools · ${mcpInfo.resources.length} resources · ${mcpInfo.prompts.length} prompts` : 'Unavailable'}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
              <dt className="text-sand-muted">Token Exposure</dt>
              <dd className="text-teal-text">Never displayed in browser UI</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-teal-text" />
              <h2 className="font-editorial text-xl font-semibold text-sand-primary">AI Provider Env Status</h2>
            </div>
            <button
              type="button"
              onClick={() => void handleCheckProviders()}
              disabled={checkingProviders}
              className="inline-flex min-h-[34px] items-center gap-1 rounded border border-border-subtle px-2.5 py-1 text-xs text-sand-secondary hover:bg-surface-hover disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${checkingProviders ? 'animate-spin' : ''}`} />
              Check
            </button>
          </div>
          {!providerStatuses ? (
            <p className="text-xs text-sand-muted">
              Tap <strong>Check</strong> to inspect non-secret server environment availability. Local Rule-Based Mode always works offline.
            </p>
          ) : (
            <dl className="grid gap-2 text-xs">
              {providerStatuses.map((p) => (
                <div key={p.id} className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                  <dt className="font-mono text-sand-secondary">{p.id}</dt>
                  <dd className={p.connectionStatus === 'local_ready' ? 'text-teal-text' : p.apiKeyStatus === 'configured_server_env' ? 'text-gold' : 'text-sand-muted'}>
                    {p.connectionStatus} ({p.envVarName})
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      {/* Privacy, Security & Documentation */}
      <section className="rounded-lg border border-border-subtle bg-surface p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-teal-text" />
          <h2 className="font-editorial text-xl font-semibold text-sand-primary">Privacy, Security & Maintenance</h2>
        </div>
        <p className="text-xs leading-relaxed text-sand-secondary">
          HIWS v1.0.0 is single-user and local-first. Your browser IndexedDB holds personal research, scripts, and project memory—no analytics trackers or plaintext API keys are stored in the browser. Remote MCP access serves only packaged reference knowledge and validates Origin, payload size (512 KiB), rate limits, and optional Bearer authentication (<span className="font-mono text-sand-primary">MCP_AUTH_TOKEN</span>). No software system can guarantee zero risk; review <span className="font-mono text-sand-primary">SECURITY-REPORT.md</span> before exposing any server publicly.
        </p>

        <div className="border-t border-border-subtle pt-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-sand-primary mb-2">
            <BookOpen className="h-3.5 w-3.5 text-gold" />
            Included Documentation Files
          </div>
          <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3 text-xs">
            {DOC_INDEX.map((doc) => (
              <div key={doc.file} className="rounded border border-border-subtle bg-canvas px-3 py-2">
                <div className="font-mono text-sand-primary">{doc.file}</div>
                <div className="text-[11px] text-sand-muted">{doc.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-border-subtle pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-sand-muted">
            Reset IndexedDB back to the initial starter dataset.
          </div>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="min-h-[40px] whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-md border border-danger/40 px-3.5 py-2 text-xs font-medium text-danger hover:bg-danger-soft"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to Starter Data
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmMode === 'merge'}
        title="Merge Backup into Local Database?"
        description={
          duplicateReport
            ? `${duplicateReport.newRecords} new records will be added and ${duplicateReport.matchingExisting} matching IDs will be updated to match the backup file. Other local records remain intact.`
            : 'Records with matching IDs will be updated to match the backup file. New records will be added.'
        }
        confirmLabel="Confirm Merge"
        onConfirm={() => void executeRestore('merge')}
        onCancel={() => setConfirmMode(null)}
      />

      <ConfirmDialog
        open={confirmMode === 'replace'}
        title="Replace Entire Local Database?"
        description="Warning: This deletes all current skills, references, templates, cities, characters, scenes, workflows, and project memory before loading the backup file. Export a backup first if you are unsure."
        confirmLabel="Clear & Replace"
        destructive
        onConfirm={() => void executeRestore('replace')}
        onCancel={() => setConfirmMode(null)}
      />

      <ConfirmDialog
        open={confirmReset}
        title="Reset Studio to Starter Dataset?"
        description="This permanently removes all custom edits from browser IndexedDB and reloads the initial HIWS starter dataset."
        confirmLabel="Reset Database"
        destructive
        onConfirm={() => void executeReset()}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}
