import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  Edit3,
  Play,
  Plus,
  Power,
  Trash2,
  Upload,
} from 'lucide-react';
import { db } from '../db/database';
import type {
  AiProviderConfigRecord,
  ExecutionApprovalRecord,
  IntegrationRegistryRecord,
  IntegrationStatus,
  WorkflowRecord,
  WorkflowRunRecord,
  WorkflowStepRecord,
  WorkflowStepResultRecord,
} from '../types/models';
import {
  buildRunHistoryExportJson,
  buildWorkflowExportBundle,
  formatGateLabel,
  parseWorkflowImportJson,
} from '../services/workflowEngine';
import { triggerFileDownload } from '../services/skillMarkdown';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { WorkflowBuilderPanel } from '../components/workflows/WorkflowBuilderPanel';
import { WorkflowRunnerPanel } from '../components/workflows/WorkflowRunnerPanel';
import { ProvidersIntegrationsPanel } from '../components/workflows/ProvidersIntegrationsPanel';

interface WorkflowsPageProps {
  revision: number;
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

type WorkflowTab = 'dashboard' | 'builder' | 'runner' | 'history' | 'providers';

export function WorkflowsPage({ revision, onDataChanged, notify }: WorkflowsPageProps) {
  const [activeTab, setActiveTab] = useState<WorkflowTab>('dashboard');
  const [workflows, setWorkflows] = useState<WorkflowRecord[]>([]);
  const [steps, setSteps] = useState<WorkflowStepRecord[]>([]);
  const [runs, setRuns] = useState<WorkflowRunRecord[]>([]);
  const [stepResults, setStepResults] = useState<WorkflowStepResultRecord[]>([]);
  const [approvals, setApprovals] = useState<ExecutionApprovalRecord[]>([]);
  const [providers, setProviders] = useState<AiProviderConfigRecord[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationRegistryRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingWorkflowId, setEditingWorkflowId] = useState<string | null>(null);
  const [runnerWorkflowId, setRunnerWorkflowId] = useState<string>('wf-historical-documentary');
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WorkflowRecord | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const loadAll = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const [wf, st, rn, sr, ap, pr, it] = await Promise.all([
          db.workflows.toArray(),
          db.workflowSteps.toArray(),
          db.workflowRuns.orderBy('startedAt').reverse().toArray(),
          db.workflowStepResults.toArray(),
          db.executionApprovals.orderBy('decidedAt').reverse().toArray(),
          db.aiProviderConfigs.toArray(),
          db.integrationRegistry.toArray(),
        ]);
        setWorkflows(wf.sort((a, b) => a.name.localeCompare(b.name)));
        setSteps(st);
        setRuns(rn);
        setStepResults(sr);
        setApprovals(ap);
        setProviders(pr);
        setIntegrations(it);
        if (wf.length > 0 && !wf.some((w) => w.id === runnerWorkflowId)) {
          setRunnerWorkflowId(wf[0].id);
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [runnerWorkflowId]
  );

  useEffect(() => {
    void loadAll(workflows.length > 0);
  }, [loadAll, revision]);

  const stats = useMemo(() => {
    const active = workflows.filter((w) => w.status === 'active').length;
    const draft = workflows.filter((w) => w.status === 'draft').length;
    const completedRuns = runs.filter((r) => r.status === 'completed').length;
    const failedRuns = runs.filter((r) => r.status === 'failed').length;
    return {
      total: workflows.length,
      active,
      draft,
      completedRuns,
      failedRuns,
      integrations: integrations.length,
    };
  }, [workflows, runs, integrations]);

  const handleRefreshServerProviders = async () => {
    try {
      const res = await fetch('/api/ai/providers');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        providers: Array<{
          id: AiProviderConfigRecord['id'];
          apiKeyStatus: AiProviderConfigRecord['apiKeyStatus'];
          connectionStatus: AiProviderConfigRecord['connectionStatus'];
        }>;
      };
      const now = new Date().toISOString();
      for (const remote of data.providers) {
        const existing = await db.aiProviderConfigs.get(remote.id);
        if (!existing) continue;
        await db.aiProviderConfigs.put({
          ...existing,
          apiKeyStatus: remote.apiKeyStatus,
          connectionStatus: remote.connectionStatus,
          lastTestedAt: now,
          updatedAt: now,
        });
      }
      await loadAll(true);
      notify('success', 'Refreshed server-side AI provider env status (keys never leave server).');
    } catch (err) {
      notify('error', `Unable to check server providers: ${err instanceof Error ? err.message : 'network error'}`);
    }
  };

  const handleCreateNewWorkflow = () => {
    const now = new Date().toISOString();
    const id = `wf-custom-${Date.now()}`;
    const newWf: WorkflowRecord = {
      id,
      name: 'New Custom Workflow',
      description: 'Describe the purpose, period scope, and expected pre-production output.',
      category: 'Custom Pipeline',
      inputSchema: [
        { key: 'topic', label: 'Topic', type: 'text', required: true, defaultValue: '' },
        { key: 'period', label: 'Historical Period', type: 'text', required: true, defaultValue: '' },
      ],
      outputSchemaSummary: 'Structured local planning output and QA warnings.',
      validationRules: ['Keep to one historical period.'],
      errorHandling: 'pause',
      version: 1,
      status: 'draft',
      isBuiltIn: false,
      tags: ['custom'],
      createdAt: now,
      updatedAt: now,
    };
    const starterStep: WorkflowStepRecord = {
      id: `${id}__research`,
      workflowId: id,
      stepKey: 'research',
      orderIndex: 0,
      name: 'Historical Research',
      description: 'Initial research scope and verification questions.',
      stepType: 'research',
      subtype: 'Historical research',
      dependencies: [],
      requiredInputs: ['topic', 'period'],
      outputFormat: 'structured',
      promptTemplate: 'Plan research for "{{topic}}" in {{period}}.',
      approvalGate: 'none',
      allowExternalAi: true,
      isOptional: false,
    };
    setWorkflows((prev) => [newWf, ...prev]);
    setSteps((prev) => [...prev, starterStep]);
    setEditingWorkflowId(id);
    setActiveTab('builder');
  };

  const handleSaveWorkflow = async (
    updated: WorkflowRecord,
    updatedSteps: WorkflowStepRecord[],
    changeNote: string
  ) => {
    await db.transaction('rw', [db.workflows, db.workflowSteps, db.workflowVersions], async () => {
      await db.workflows.put(updated);
      const oldSteps = await db.workflowSteps.where('workflowId').equals(updated.id).primaryKeys();
      await db.workflowSteps.bulkDelete(oldSteps);
      await db.workflowSteps.bulkPut(updatedSteps);
      await db.workflowVersions.put({
        id: `${updated.id}__v${updated.version}_${Date.now()}`,
        workflowId: updated.id,
        version: updated.version,
        name: updated.name,
        snapshotJson: JSON.stringify({ workflow: updated, steps: updatedSteps }),
        changeNote,
        savedAt: updated.updatedAt,
      });
    });
    await loadAll(true);
    onDataChanged();
    setEditingWorkflowId(null);
    setActiveTab('dashboard');
    notify('success', `Saved "${updated.name}" (v${updated.version}).`);
  };

  const handleDuplicateWorkflow = async (wf: WorkflowRecord) => {
    const now = new Date().toISOString();
    const copyId = `wf-copy-${Date.now()}`;
    const copySteps = steps
      .filter((s) => s.workflowId === wf.id)
      .map((s) => ({ ...s, id: `${copyId}__${s.stepKey}`, workflowId: copyId }));
    const copyWf: WorkflowRecord = {
      ...wf,
      id: copyId,
      name: `${wf.name} (Copy)`,
      status: 'draft',
      isBuiltIn: false,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };
    await db.transaction('rw', [db.workflows, db.workflowSteps], async () => {
      await db.workflows.put(copyWf);
      await db.workflowSteps.bulkPut(copySteps);
    });
    await loadAll(true);
    onDataChanged();
    notify('success', `Duplicated "${wf.name}".`);
  };

  const handleToggleStatus = async (wf: WorkflowRecord) => {
    const nextStatus = wf.status === 'active' ? 'disabled' : 'active';
    await db.workflows.put({ ...wf, status: nextStatus, updatedAt: new Date().toISOString() });
    await loadAll(true);
    notify('info', `"${wf.name}" set to ${nextStatus}.`);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await db.transaction('rw', [db.workflows, db.workflowSteps, db.workflowVersions], async () => {
      await db.workflows.delete(deleteTarget.id);
      const stepKeys = await db.workflowSteps.where('workflowId').equals(deleteTarget.id).primaryKeys();
      await db.workflowSteps.bulkDelete(stepKeys);
      const verKeys = await db.workflowVersions.where('workflowId').equals(deleteTarget.id).primaryKeys();
      await db.workflowVersions.bulkDelete(verKeys);
    });
    setDeleteTarget(null);
    await loadAll(true);
    onDataChanged();
    notify('success', `Deleted workflow "${deleteTarget.name}".`);
  };

  const handleExportWorkflow = (wf: WorkflowRecord) => {
    const wfSteps = steps.filter((s) => s.workflowId === wf.id);
    const content = buildWorkflowExportBundle(wf, wfSteps);
    triggerFileDownload(content, `hiws-workflow-${wf.id}.json`, 'application/json');
    notify('success', `Exported "${wf.name}" bundle JSON.`);
  };

  const handleImportWorkflowFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const parsed = parseWorkflowImportJson(text);
    if (!parsed.valid || !parsed.workflow || !parsed.steps) {
      notify('error', `Import failed: ${parsed.errors[0] ?? 'Invalid workflow JSON.'}`);
      return;
    }
    const importId = `wf-imp-${Date.now()}`;
    const importedWf: WorkflowRecord = {
      ...parsed.workflow,
      id: importId,
      isBuiltIn: false,
      updatedAt: new Date().toISOString(),
    };
    const importedSteps = parsed.steps.map((s) => ({
      ...s,
      id: `${importId}__${s.stepKey}`,
      workflowId: importId,
    }));
    await db.transaction('rw', [db.workflows, db.workflowSteps], async () => {
      await db.workflows.put(importedWf);
      await db.workflowSteps.bulkPut(importedSteps);
    });
    await loadAll(true);
    onDataChanged();
    notify('success', `Imported "${importedWf.name}" (${importedSteps.length} steps).`);
  };

  const handlePersistRun = async (
    run: WorkflowRunRecord,
    results: WorkflowStepResultRecord[],
    runApprovals: ExecutionApprovalRecord[]
  ) => {
    await db.transaction(
      'rw',
      [db.workflowRuns, db.workflowStepResults, db.executionApprovals],
      async () => {
        await db.workflowRuns.put(run);
        if (results.length > 0) await db.workflowStepResults.bulkPut(results);
        if (runApprovals.length > 0) await db.executionApprovals.bulkPut(runApprovals);
      }
    );
    await loadAll(true);
    onDataChanged();
  };

  const editingWorkflow = editingWorkflowId
    ? workflows.find((w) => w.id === editingWorkflowId) ?? null
    : workflows[0] ?? null;

  const tabs: Array<{ id: WorkflowTab; label: string }> = [
    { id: 'dashboard', label: 'Dashboard & Templates' },
    { id: 'builder', label: 'Workflow Builder' },
    { id: 'runner', label: 'Run & Approvals' },
    { id: 'history', label: 'Run History' },
    { id: 'providers', label: 'Providers & Integrations' },
  ];

  const inspectedRun = selectedRunId ? runs.find((r) => r.id === selectedRunId) : runs[0];
  const stepOrderMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const st of steps) {
      map.set(`${st.workflowId}__${st.stepKey}`, st.orderIndex);
    }
    return map;
  }, [steps]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-sand-primary">
            Workflow Orchestration
          </h1>
          <p className="mt-1 text-sm text-sand-secondary max-w-2xl">
            Modular multi-step planning pipelines connecting research, visual specs, scenes, audio, and historical QA.
            Local rule-based mode works offline without paid APIs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={importInputRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => void handleImportWorkflowFile(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-md border border-border-subtle bg-surface px-3.5 py-2 text-xs text-sand-secondary hover:bg-surface-hover hover:text-sand-primary"
          >
            <Upload className="h-3.5 w-3.5" />
            Import JSON
          </button>
          <button
            type="button"
            onClick={handleCreateNewWorkflow}
            className="flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
          >
            <Plus className="h-3.5 w-3.5" />
            New Workflow
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-border-subtle pb-1" role="tablist">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[40px] whitespace-nowrap shrink-0 rounded-t-md px-4 py-2 text-xs font-medium transition-colors ${
                active
                  ? 'border-b-2 border-gold text-gold bg-gold-soft/40'
                  : 'text-sand-secondary hover:text-sand-primary hover:bg-surface-hover/50'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading && workflows.length === 0 ? (
        <div className="py-12 text-center text-sm text-sand-muted">Loading workflow workspace…</div>
      ) : activeTab === 'dashboard' ? (
        <div className="space-y-6">
          {/* KPI strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Total Workflows', value: stats.total },
              { label: 'Active', value: stats.active },
              { label: 'Draft', value: stats.draft },
              { label: 'Completed Runs', value: stats.completedRuns },
              { label: 'Failed Runs', value: stats.failedRuns },
              { label: 'Integrations', value: stats.integrations },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-lg border border-border-subtle bg-surface px-4 py-3.5">
                <div className="text-[11px] text-sand-muted">{kpi.label}</div>
                <div className="mt-1 font-mono text-2xl font-semibold text-sand-primary tabular-nums">
                  {kpi.value}
                </div>
              </div>
            ))}
          </div>

          {/* Workflow catalog */}
          <section className="space-y-3">
            <h2 className="font-editorial text-xl font-semibold text-sand-primary">
              Workflow Templates & Custom Pipelines
            </h2>
            <div className="grid gap-4 lg:grid-cols-2">
              {workflows.map((wf) => {
                const wfSteps = steps.filter((s) => s.workflowId === wf.id);
                const gateCount = wfSteps.filter((s) => s.approvalGate !== 'none').length;
                return (
                  <article key={wf.id} className="flex flex-col justify-between rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-sand-muted">
                        <span>{wf.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">v{wf.version}</span>
                        <span aria-hidden="true">·</span>
                        <span className={wf.status === 'active' ? 'text-teal-text' : wf.status === 'draft' ? 'text-gold' : 'text-sand-muted'}>
                          {wf.status}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{wfSteps.length} steps</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{gateCount} approval gates</span>
                      </div>
                      <h3 className="text-base font-semibold text-sand-primary">{wf.name}</h3>
                      <p className="text-xs leading-relaxed text-sand-secondary">{wf.description}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setRunnerWorkflowId(wf.id);
                          setActiveTab('runner');
                        }}
                        className="flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded bg-gold px-3 py-1.5 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Run
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingWorkflowId(wf.id);
                          setActiveTab('builder');
                        }}
                        className="flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded border border-border-subtle px-3 py-1.5 text-xs text-sand-secondary hover:bg-surface-hover hover:text-sand-primary"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDuplicateWorkflow(wf)}
                        className="flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded border border-border-subtle px-3 py-1.5 text-xs text-sand-secondary hover:bg-surface-hover hover:text-sand-primary"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleStatus(wf)}
                        className="flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded border border-border-subtle px-3 py-1.5 text-xs text-sand-secondary hover:bg-surface-hover hover:text-sand-primary"
                      >
                        <Power className="h-3.5 w-3.5" />
                        {wf.status === 'active' ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportWorkflow(wf)}
                        className="flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded border border-border-subtle px-3 py-1.5 text-xs text-sand-secondary hover:bg-surface-hover hover:text-sand-primary"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Export
                      </button>
                      {!wf.isBuiltIn && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(wf)}
                          className="flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded border border-danger/40 px-3 py-1.5 text-xs text-danger hover:bg-danger-soft"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Recently executed */}
          <section className="space-y-3">
            <h2 className="font-editorial text-xl font-semibold text-sand-primary">Recently Executed Workflows</h2>
            {runs.length === 0 ? (
              <div className="rounded-lg border border-border-subtle bg-surface p-5 text-xs text-sand-muted">
                No workflow runs yet. Click <strong>Run</strong> on any template above to test Local Rule-Based execution.
              </div>
            ) : (
              <div className="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-surface">
                {runs.slice(0, 5).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setSelectedRunId(r.id);
                      setActiveTab('history');
                    }}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs hover:bg-surface-hover/50"
                  >
                    <div>
                      <div className="font-medium text-sand-primary">{r.workflowName}</div>
                      <div className="mt-0.5 text-sand-muted font-mono">
                        {r.executionMode} · {new Date(r.startedAt).toLocaleString()}
                      </div>
                    </div>
                    <span className="font-mono text-gold uppercase">{r.status}</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : activeTab === 'builder' && editingWorkflow ? (
        <WorkflowBuilderPanel
          key={`${editingWorkflow.id}-${editingWorkflow.version}`}
          workflow={editingWorkflow}
          initialSteps={steps.filter((s) => s.workflowId === editingWorkflow.id)}
          onSave={handleSaveWorkflow}
          onCancel={() => setActiveTab('dashboard')}
        />
      ) : activeTab === 'runner' ? (
        <WorkflowRunnerPanel
          workflows={workflows}
          allSteps={steps}
          providers={providers}
          selectedWorkflowId={runnerWorkflowId}
          onSelectWorkflowId={setRunnerWorkflowId}
          onPersistRun={handlePersistRun}
          notify={notify}
        />
      ) : activeTab === 'history' ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-editorial text-2xl font-semibold text-sand-primary">Execution History</h2>
            <button
              type="button"
              disabled={runs.length === 0}
              onClick={() => {
                triggerFileDownload(
                  buildRunHistoryExportJson(runs, stepResults, approvals),
                  `hiws-workflow-history-${new Date().toISOString().slice(0, 10)}.json`,
                  'application/json'
                );
                notify('success', 'Exported workflow run history JSON (secrets excluded).');
              }}
              className="flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-md border border-border-subtle bg-surface px-4 py-2 text-xs text-sand-primary hover:bg-surface-hover disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              Export History JSON
            </button>
          </div>

          {runs.length === 0 ? (
            <div className="rounded-lg border border-border-subtle bg-surface p-6 text-sm text-sand-muted">
              No execution history recorded yet.
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-surface lg:col-span-4">
                {runs.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedRunId(r.id)}
                    className={`w-full px-4 py-3 text-left text-xs transition-colors ${
                      inspectedRun?.id === r.id ? 'bg-gold-soft/50 text-sand-primary' : 'hover:bg-surface-hover/50 text-sand-secondary'
                    }`}
                  >
                    <div className="font-medium text-sand-primary">{r.workflowName}</div>
                    <div className="mt-1 flex items-center justify-between font-mono text-[11px] text-sand-muted">
                      <span>{r.status}</span>
                      <span>v{r.workflowVersion}</span>
                    </div>
                  </button>
                ))}
              </div>
              <div className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-4 lg:col-span-8">
                {inspectedRun && (
                  <>
                    <div className="border-b border-border-subtle pb-3">
                      <h3 className="text-base font-semibold text-sand-primary">{inspectedRun.workflowName}</h3>
                      <p className="mt-1 text-xs text-sand-muted font-mono">
                        {inspectedRun.id} · {inspectedRun.executionMode} · {inspectedRun.providerId} ({inspectedRun.providerModel})
                      </p>
                      {inspectedRun.exportReferences.length > 0 && (
                        <p className="mt-1 text-xs text-teal-text">
                          Exports: {inspectedRun.exportReferences.join(', ')}
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      {stepResults
                        .filter((sr) => sr.runId === inspectedRun.id)
                        .sort((a, b) => {
                          const oa = stepOrderMap.get(`${a.workflowId}__${a.stepKey}`);
                          const ob = stepOrderMap.get(`${b.workflowId}__${b.stepKey}`);
                          if (oa !== undefined && ob !== undefined && oa !== ob) return oa - ob;
                          return (a.startedAt ?? '').localeCompare(b.startedAt ?? '');
                        })
                        .map((sr) => (
                          <div key={sr.id} className="rounded border border-border-subtle bg-canvas p-3 text-xs space-y-1">
                            <div className="flex flex-wrap justify-between gap-2">
                              <span className="font-medium text-sand-primary">{sr.stepName}</span>
                              <span className="font-mono text-sand-muted tabular-nums">{sr.status} · {sr.durationMs}ms</span>
                            </div>
                            <p className="text-sand-secondary">{sr.outputSummary}</p>
                            {sr.errorMessage && <p className="text-danger">{sr.errorMessage}</p>}
                          </div>
                        ))}
                    </div>
                    {approvals.filter((a) => a.runId === inspectedRun.id).length > 0 && (
                      <div className="border-t border-border-subtle pt-3 space-y-1.5 text-xs">
                        <div className="font-semibold text-sand-primary">Human Approvals</div>
                        {approvals
                          .filter((a) => a.runId === inspectedRun.id)
                          .map((a) => (
                            <div key={a.id} className="text-sand-secondary">
                              {a.stepName} ({formatGateLabel(a.gateType)}):{' '}
                              <strong className={a.decision === 'approved' ? 'text-teal-text' : 'text-danger'}>
                                {a.decision}
                              </strong>
                              {a.reviewerNote ? ` — "${a.reviewerNote}"` : ''}
                            </div>
                          ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <ProvidersIntegrationsPanel
          providers={providers}
          integrations={integrations}
          onRefreshServerProviders={handleRefreshServerProviders}
          onUpdateProvider={async (rec) => {
            await db.aiProviderConfigs.put(rec);
            await loadAll(true);
            notify('success', `Updated ${rec.displayLabel}.`);
          }}
          onAddIntegration={async (rec) => {
            await db.integrationRegistry.put(rec);
            await loadAll(true);
            notify('success', `Registered "${rec.name}".`);
          }}
          onUpdateIntegrationStatus={async (rec, status: IntegrationStatus) => {
            await db.integrationRegistry.put({ ...rec, connectionStatus: status, updatedAt: new Date().toISOString() });
            await loadAll(true);
          }}
          onDeleteIntegration={async (id) => {
            await db.integrationRegistry.delete(id);
            await loadAll(true);
            notify('info', 'Removed custom integration entry.');
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Custom Workflow"
        description={`Delete "${deleteTarget?.name ?? ''}" and all of its steps and version snapshots? This cannot be undone.`}
        confirmLabel="Delete Workflow"
        destructive
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
