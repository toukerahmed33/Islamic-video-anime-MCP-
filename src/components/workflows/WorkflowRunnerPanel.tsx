import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import type {
  AiProviderConfigRecord,
  AiProviderId,
  ExecutionApprovalRecord,
  WorkflowRecord,
  WorkflowRunRecord,
  WorkflowStepRecord,
  WorkflowStepResultRecord,
} from '../../types/models';
import { getProviderAdapter } from '../../services/aiProviderAdapters';
import {
  formatGateLabel,
  formatRunAsCsv,
  formatRunAsMarkdown,
  renderPromptTemplate,
  topologicalSortSteps,
  validateStepInput,
  validateWorkflowGraph,
  validateWorkflowInputs,
  type LocalStepExecutionOutput,
} from '../../services/workflowEngine';
import { triggerFileDownload } from '../../services/skillMarkdown';

interface WorkflowRunnerPanelProps {
  workflows: WorkflowRecord[];
  allSteps: WorkflowStepRecord[];
  providers: AiProviderConfigRecord[];
  selectedWorkflowId: string;
  onSelectWorkflowId: (id: string) => void;
  onPersistRun: (
    run: WorkflowRunRecord,
    results: WorkflowStepResultRecord[],
    approvals: ExecutionApprovalRecord[]
  ) => Promise<void>;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function WorkflowRunnerPanel({
  workflows,
  allSteps,
  providers,
  selectedWorkflowId,
  onSelectWorkflowId,
  onPersistRun,
  notify,
}: WorkflowRunnerPanelProps) {
  const workflow = useMemo(
    () => workflows.find((w) => w.id === selectedWorkflowId) ?? workflows[0],
    [workflows, selectedWorkflowId]
  );

  const steps = useMemo(
    () =>
      workflow
        ? allSteps.filter((s) => s.workflowId === workflow.id).sort((a, b) => a.orderIndex - b.orderIndex)
        : [],
    [allSteps, workflow]
  );

  const graphCheck = useMemo(() => validateWorkflowGraph(steps), [steps]);

  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [executionMode, setExecutionMode] = useState<'local-rule-based' | 'external-ai'>('local-rule-based');
  const [selectedProviderId, setSelectedProviderId] = useState<AiProviderId>('local-rule-based');
  const [externalEgressApproved, setExternalEgressApproved] = useState(false);

  const [run, setRun] = useState<WorkflowRunRecord | null>(null);
  const [stepResults, setStepResults] = useState<WorkflowStepResultRecord[]>([]);
  const [approvals, setApprovals] = useState<ExecutionApprovalRecord[]>([]);
  const [approvalNote, setApprovalNote] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  const pauseRequestedRef = useRef(false);

  // Sync default inputs when workflow changes
  useEffect(() => {
    if (!workflow) return;
    const defaults: Record<string, string> = {};
    for (const f of workflow.inputSchema) {
      defaults[f.key] = f.defaultValue ?? '';
    }
    setInputs(defaults);
    setRun(null);
    setStepResults([]);
    setApprovals([]);
    setApprovalNote('');
    setExternalEgressApproved(false);
  }, [workflow?.id]);

  const externalProviders = useMemo(
    () => providers.filter((p) => p.id !== 'local-rule-based'),
    [providers]
  );

  const activeProviderConfig = useMemo(() => {
    if (executionMode === 'local-rule-based') {
      return providers.find((p) => p.id === 'local-rule-based') ?? providers[0];
    }
    return providers.find((p) => p.id === selectedProviderId) ?? externalProviders[0];
  }, [executionMode, providers, selectedProviderId, externalProviders]);

  const persistSnapshot = async (
    nextRun: WorkflowRunRecord,
    nextResults: WorkflowStepResultRecord[],
    nextApprovals: ExecutionApprovalRecord[]
  ) => {
    setRun(nextRun);
    setStepResults(nextResults);
    setApprovals(nextApprovals);
    await onPersistRun(nextRun, nextResults, nextApprovals);
  };

  const executeFrom = async (
    baseRun: WorkflowRunRecord,
    existingResults: WorkflowStepResultRecord[],
    existingApprovals: ExecutionApprovalRecord[],
    approvedGateKeys: Set<string>,
    startStepKey?: string
  ) => {
    if (!workflow || !activeProviderConfig) return;
    const orderedSteps = topologicalSortSteps(steps);
    const adapter = getProviderAdapter(activeProviderConfig);
    pauseRequestedRef.current = false;
    setIsExecuting(true);

    let currentResults = [...existingResults];
    const currentApprovals = [...existingApprovals];
    let currentRun: WorkflowRunRecord = {
      ...baseRun,
      status: 'running',
      errorMessage: undefined,
      updatedAt: new Date().toISOString(),
    };

    const completedOutputs: Record<string, LocalStepExecutionOutput> = {};
    const completedKeys = new Set<string>();
    for (const r of currentResults) {
      if (r.status === 'completed') {
        completedKeys.add(r.stepKey);
        try {
          completedOutputs[r.stepKey] = {
            summary: r.outputSummary,
            payload: JSON.parse(r.outputPayloadJson) as Record<string, unknown>,
            warnings: r.warnings,
            renderedText: r.outputSummary,
          };
        } catch {
          completedOutputs[r.stepKey] = {
            summary: r.outputSummary,
            payload: {},
            warnings: r.warnings,
            renderedText: r.outputSummary,
          };
        }
      }
    }

    try {
      let started = !startStepKey;
      for (const step of orderedSteps) {
        if (!started) {
          if (step.stepKey === startStepKey) {
            started = true;
          } else if (completedKeys.has(step.stepKey)) {
            continue;
          }
        }
        if (completedKeys.has(step.stepKey)) continue;

        if (pauseRequestedRef.current) {
          currentRun = {
            ...currentRun,
            status: 'paused',
            currentStepKey: step.stepKey,
            updatedAt: new Date().toISOString(),
          };
          await persistSnapshot(currentRun, currentResults, currentApprovals);
          notify('info', `Run paused before "${step.name}".`);
          return;
        }

        // Human approval gate check before executing sensitive steps
        const needsExternalGate =
          executionMode === 'external-ai' && !approvedGateKeys.has(step.stepKey);
        const needsStepGate = step.approvalGate !== 'none' && !approvedGateKeys.has(step.stepKey);

        if (needsStepGate || needsExternalGate) {
          const prevRes = currentResults.find((r) => r.stepKey === step.stepKey);
          const pendingRes: WorkflowStepResultRecord = {
            id: `${currentRun.id}__${step.stepKey}`,
            runId: currentRun.id,
            workflowId: workflow.id,
            stepKey: step.stepKey,
            stepName: step.name,
            stepType: step.stepType,
            subtype: step.subtype,
            executionMode: currentRun.executionMode,
            providerId: currentRun.providerId,
            providerModel: currentRun.providerModel,
            status: 'waiting_approval',
            attempts: prevRes?.attempts ?? 0,
            inputSnapshotJson: JSON.stringify(currentRun.inputs),
            outputSummary: step.approvalPrompt ?? `Awaiting approval (${formatGateLabel(step.approvalGate)}).`,
            outputPayloadJson: '{}',
            warnings: needsExternalGate
              ? [`Will send approved input to ${activeProviderConfig.displayLabel} (${activeProviderConfig.modelName}).`]
              : [],
            durationMs: 0,
          };
          currentResults = [...currentResults.filter((r) => r.stepKey !== step.stepKey), pendingRes];
          currentRun = {
            ...currentRun,
            status: 'waiting_approval',
            currentStepKey: step.stepKey,
            updatedAt: new Date().toISOString(),
          };
          await persistSnapshot(currentRun, currentResults, currentApprovals);
          notify('info', `Paused at approval gate: ${step.name}`);
          return;
        }

        const inputCheck = validateStepInput(step, currentRun.inputs, completedKeys);
        if (!inputCheck.valid) {
          const failRes: WorkflowStepResultRecord = {
            id: `${currentRun.id}__${step.stepKey}`,
            runId: currentRun.id,
            workflowId: workflow.id,
            stepKey: step.stepKey,
            stepName: step.name,
            stepType: step.stepType,
            subtype: step.subtype,
            executionMode: currentRun.executionMode,
            providerId: currentRun.providerId,
            providerModel: currentRun.providerModel,
            status: 'failed',
            attempts: (currentResults.find((r) => r.stepKey === step.stepKey)?.attempts ?? 0) + 1,
            inputSnapshotJson: JSON.stringify(currentRun.inputs),
            outputSummary: 'Input validation failed.',
            outputPayloadJson: '{}',
            warnings: [],
            errorMessage: inputCheck.errors.join(' '),
            startedAt: new Date().toISOString(),
            endedAt: new Date().toISOString(),
            durationMs: 0,
          };
          currentResults = [...currentResults.filter((r) => r.stepKey !== step.stepKey), failRes];
          currentRun = {
            ...currentRun,
            status: 'failed',
            currentStepKey: step.stepKey,
            errorMessage: failRes.errorMessage,
            updatedAt: new Date().toISOString(),
          };
          await persistSnapshot(currentRun, currentResults, currentApprovals);
          notify('error', `Step "${step.name}" failed validation.`);
          return;
        }

        const startedAt = new Date().toISOString();
        const t0 = performance.now();
        const promptText = renderPromptTemplate(step.promptTemplate, currentRun.inputs);
        const execResp = await adapter.execute({
          workflowId: workflow.id,
          workflowName: workflow.name,
          step,
          inputs: currentRun.inputs,
          previousOutputs: completedOutputs,
          userApprovedEgress: executionMode === 'local-rule-based' || externalEgressApproved || approvedGateKeys.has(step.stepKey),
          promptText,
        });
        const durationMs = Math.max(1, Math.round(performance.now() - t0));
        const endedAt = new Date().toISOString();
        const prevAttempts = currentResults.find((r) => r.stepKey === step.stepKey)?.attempts ?? 0;

        if (!execResp.ok) {
          const failRes: WorkflowStepResultRecord = {
            id: `${currentRun.id}__${step.stepKey}`,
            runId: currentRun.id,
            workflowId: workflow.id,
            stepKey: step.stepKey,
            stepName: step.name,
            stepType: step.stepType,
            subtype: step.subtype,
            executionMode: execResp.executionMode,
            providerId: execResp.providerId,
            providerModel: execResp.modelName,
            status: 'failed',
            attempts: prevAttempts + 1,
            inputSnapshotJson: JSON.stringify(currentRun.inputs),
            outputSummary: execResp.summary,
            outputPayloadJson: JSON.stringify(execResp.payload),
            warnings: execResp.warnings,
            errorMessage: execResp.errorMessage,
            startedAt,
            endedAt,
            durationMs,
          };
          currentResults = [...currentResults.filter((r) => r.stepKey !== step.stepKey), failRes];
          currentRun = {
            ...currentRun,
            status: 'failed',
            currentStepKey: step.stepKey,
            errorMessage: execResp.errorMessage,
            updatedAt: endedAt,
          };
          await persistSnapshot(currentRun, currentResults, currentApprovals);
          notify('error', `Step "${step.name}" failed: ${execResp.errorMessage ?? 'error'}`);
          return;
        }

        const okRes: WorkflowStepResultRecord = {
          id: `${currentRun.id}__${step.stepKey}`,
          runId: currentRun.id,
          workflowId: workflow.id,
          stepKey: step.stepKey,
          stepName: step.name,
          stepType: step.stepType,
          subtype: step.subtype,
          executionMode: execResp.executionMode,
          providerId: execResp.providerId,
          providerModel: execResp.modelName,
          status: 'completed',
          attempts: prevAttempts + 1,
          inputSnapshotJson: JSON.stringify(currentRun.inputs),
          outputSummary: execResp.summary,
          outputPayloadJson: JSON.stringify(execResp.payload),
          warnings: execResp.warnings,
          startedAt,
          endedAt,
          durationMs,
        };

        currentResults = [...currentResults.filter((r) => r.stepKey !== step.stepKey), okRes];
        completedKeys.add(step.stepKey);
        completedOutputs[step.stepKey] = {
          summary: execResp.summary,
          payload: execResp.payload,
          warnings: execResp.warnings,
          renderedText: execResp.summary,
        };
        currentRun = {
          ...currentRun,
          currentStepKey: step.stepKey,
          updatedAt: endedAt,
        };
      }

      const finalNow = new Date().toISOString();
      currentRun = {
        ...currentRun,
        status: 'completed',
        currentStepKey: undefined,
        endedAt: finalNow,
        updatedAt: finalNow,
      };
      await persistSnapshot(currentRun, currentResults, currentApprovals);
      notify('success', `Workflow "${workflow.name}" completed all ${orderedSteps.length} steps.`);
    } finally {
      setIsExecuting(false);
    }
  };

  const handleStartRun = async () => {
    if (!workflow || !activeProviderConfig) return;
    if (!graphCheck.valid) {
      notify('error', 'Fix circular or missing dependencies in Workflow Builder before running.');
      return;
    }
    const inputValidation = validateWorkflowInputs(workflow, inputs);
    if (!inputValidation.valid) {
      notify('error', inputValidation.errors[0]);
      return;
    }
    if (executionMode === 'external-ai' && !externalEgressApproved) {
      notify('error', 'Confirm data-egress approval before calling an external AI provider.');
      return;
    }

    const now = new Date().toISOString();
    const newRun: WorkflowRunRecord = {
      id: `run-${Date.now()}`,
      workflowId: workflow.id,
      workflowName: workflow.name,
      workflowVersion: workflow.version,
      executionMode,
      providerId: activeProviderConfig.id,
      providerModel: activeProviderConfig.modelName,
      status: 'running',
      inputs: { ...inputs },
      exportReferences: [],
      startedAt: now,
      updatedAt: now,
    };

    const approvedSet = new Set<string>();
    await executeFrom(newRun, [], [], approvedSet);
  };

  const handleApproveGate = async (stepKey: string, decision: 'approved' | 'rejected') => {
    if (!run || !workflow) return;
    const step = steps.find((s) => s.stepKey === stepKey);
    if (!step) return;

    const approvalRecord: ExecutionApprovalRecord = {
      id: `app-${Date.now()}-${stepKey}`,
      runId: run.id,
      workflowId: workflow.id,
      stepKey,
      stepName: step.name,
      gateType: step.approvalGate === 'none' ? 'external_provider_send' : step.approvalGate,
      decision,
      reviewerNote: approvalNote.trim(),
      providerExposed: executionMode === 'external-ai' ? `${run.providerId} (${run.providerModel})` : undefined,
      decidedAt: new Date().toISOString(),
    };
    const nextApprovals = [...approvals, approvalRecord];
    setApprovalNote('');

    if (decision === 'rejected') {
      const updatedResults = stepResults.map((r) =>
        r.stepKey === stepKey ? { ...r, status: 'rejected' as const, errorMessage: 'Rejected by human reviewer.' } : r
      );
      const updatedRun: WorkflowRunRecord = {
        ...run,
        status: 'paused',
        errorMessage: `Reviewer rejected approval gate for "${step.name}".`,
        endedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await persistSnapshot(updatedRun, updatedResults, nextApprovals);
      notify('info', `Rejected step "${step.name}". Run paused.`);
      return;
    }

    const approvedKeys = new Set(
      nextApprovals.filter((a) => a.decision === 'approved').map((a) => a.stepKey)
    );
    await executeFrom(run, stepResults, nextApprovals, approvedKeys, stepKey);
  };

  const handleRetryStep = async (stepKey: string) => {
    if (!run) return;
    const approvedKeys = new Set(
      approvals.filter((a) => a.decision === 'approved').map((a) => a.stepKey)
    );
    await executeFrom(run, stepResults, approvals, approvedKeys, stepKey);
  };

  const handleExportRun = async (format: 'markdown' | 'json' | 'csv') => {
    if (!run) return;
    const stamp = new Date().toISOString().slice(0, 10);
    const filename = `hiws-workflow-${run.workflowId}-${stamp}.${format === 'markdown' ? 'md' : format}`;
    const content =
      format === 'markdown'
        ? formatRunAsMarkdown(run, stepResults, approvals)
        : format === 'csv'
          ? formatRunAsCsv(stepResults)
          : JSON.stringify({ run, stepResults, approvals }, null, 2);

    triggerFileDownload(
      content,
      filename,
      format === 'json' ? 'application/json' : format === 'csv' ? 'text/csv' : 'text/markdown'
    );
    const updatedRun: WorkflowRunRecord = {
      ...run,
      exportReferences: Array.from(new Set([...run.exportReferences, filename])),
      updatedAt: new Date().toISOString(),
    };
    await persistSnapshot(updatedRun, stepResults, approvals);
    notify('success', `Exported ${filename}`);
  };

  if (!workflow) {
    return (
      <div className="rounded-lg border border-border-subtle bg-surface p-6 text-sm text-sand-secondary">
        No workflows available. Create a workflow first.
      </div>
    );
  }

  const orderedStepKeys = graphCheck.valid ? graphCheck.orderedStepKeys : steps.map((s) => s.stepKey);

  return (
    <div className="space-y-6">
      {/* Execution setup */}
      <section className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="space-y-1.5 text-xs">
            <span className="text-sand-secondary">Select Workflow</span>
            <select
              value={workflow.id}
              onChange={(e) => onSelectWorkflowId(e.target.value)}
              className="min-h-[40px] w-full rounded-md border border-border-subtle bg-canvas px-3 py-2 text-sm text-sand-primary"
            >
              {workflows.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} (v{w.version})
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5 text-xs">
            <span className="text-sand-secondary">Execution Mode</span>
            <select
              value={executionMode}
              onChange={(e) => {
                const mode = e.target.value as 'local-rule-based' | 'external-ai';
                setExecutionMode(mode);
                setSelectedProviderId(mode === 'local-rule-based' ? 'local-rule-based' : (externalProviders[0]?.id ?? 'gemini'));
                setExternalEgressApproved(false);
              }}
              className="min-h-[40px] w-full rounded-md border border-border-subtle bg-canvas px-3 py-2 text-sm text-sand-primary"
            >
              <option value="local-rule-based">Local Rule-Based (Offline, Free)</option>
              <option value="external-ai">External AI Provider (BYOK Server Proxy)</option>
            </select>
          </label>
          {executionMode === 'external-ai' && (
            <label className="space-y-1.5 text-xs">
              <span className="text-sand-secondary">Provider Adapter</span>
              <select
                value={selectedProviderId}
                onChange={(e) => {
                  setSelectedProviderId(e.target.value as AiProviderId);
                  setExternalEgressApproved(false);
                }}
                className="min-h-[40px] w-full rounded-md border border-border-subtle bg-canvas px-3 py-2 text-sm text-sand-primary"
              >
                {externalProviders.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.displayLabel} · {p.apiKeyStatus === 'configured_server_env' ? 'Env set' : 'Key missing'}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {executionMode === 'external-ai' && activeProviderConfig && (
          <div className="rounded-md border border-gold/40 bg-gold-soft/50 p-3.5 text-xs space-y-2">
            <div className="flex items-start gap-2 text-sand-primary font-medium">
              <ShieldAlert className="h-4 w-4 shrink-0 text-gold mt-0.5" />
              <span>
                External data-egress notice: Approved inputs will be sent to{' '}
                <strong>{activeProviderConfig.displayLabel}</strong> ({activeProviderConfig.modelName}) via{' '}
                <span className="font-mono">POST /api/ai/execute</span>.
              </span>
            </div>
            <label className="flex items-center gap-2 text-sand-secondary">
              <input
                type="checkbox"
                checked={externalEgressApproved}
                onChange={(e) => setExternalEgressApproved(e.target.checked)}
              />
              I approve sending only the inputs entered below (private IndexedDB memory is NOT uploaded).
            </label>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          {workflow.inputSchema.map((field) => (
            <label
              key={field.key}
              className={`space-y-1 text-xs ${field.type === 'textarea' ? 'sm:col-span-2' : ''}`}
            >
              <span className="text-sand-secondary">
                {field.label}
                {field.required ? ' *' : ''}
              </span>
              {field.type === 'textarea' ? (
                <textarea
                  value={inputs[field.key] ?? ''}
                  onChange={(e) => setInputs((prev) => ({ ...prev, [field.key]: e.target.value }))}
                  placeholder={field.placeholder}
                  rows={3}
                  className="w-full rounded-md border border-border-subtle bg-canvas px-3 py-2 text-sm text-sand-primary"
                />
              ) : (
                <input
                  type={field.type === 'number' ? 'number' : 'text'}
                  value={inputs[field.key] ?? ''}
                  onChange={(e) => setInputs((prev) => ({ ...prev, [field.key]: e.target.value }))}
                  placeholder={field.placeholder}
                  className="min-h-[40px] w-full rounded-md border border-border-subtle bg-canvas px-3 py-2 text-sm text-sand-primary"
                />
              )}
            </label>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
          <div className="text-xs text-sand-muted">
            {executionMode === 'local-rule-based'
              ? 'Deterministic local templates & rule checks — does NOT call any external AI model.'
              : `Server-proxied external call (${activeProviderConfig?.modelName ?? ''}) — requires approval.`}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isExecuting && (
              <button
                type="button"
                onClick={() => {
                  pauseRequestedRef.current = true;
                }}
                className="flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-md border border-border-subtle px-4 py-2 text-xs text-sand-primary hover:bg-surface-hover"
              >
                <Pause className="h-3.5 w-3.5" />
                Pause
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleStartRun()}
              disabled={isExecuting || !graphCheck.valid}
              className="flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-md bg-gold px-5 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              {isExecuting ? 'Running…' : 'Start Workflow Run'}
            </button>
          </div>
        </div>
      </section>

      {/* Active run status & export controls */}
      {run && (
        <section className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-semibold text-sand-primary">
                Run {run.id} · <span className="uppercase text-gold">{run.status}</span>
              </h3>
              <p className="mt-0.5 text-xs text-sand-muted tabular-nums">
                {run.executionMode === 'local-rule-based' ? 'Local Rule-Based' : `External AI (${run.providerId})`} ·{' '}
                {stepResults.filter((r) => r.status === 'completed').length} / {orderedStepKeys.length} steps completed
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleExportRun('markdown')}
                className="flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded border border-border-subtle px-3 py-1.5 text-xs text-sand-secondary hover:bg-surface-hover hover:text-sand-primary"
              >
                <Download className="h-3.5 w-3.5" />
                Markdown
              </button>
              <button
                type="button"
                onClick={() => void handleExportRun('json')}
                className="flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded border border-border-subtle px-3 py-1.5 text-xs text-sand-secondary hover:bg-surface-hover hover:text-sand-primary"
              >
                <Download className="h-3.5 w-3.5" />
                JSON
              </button>
              <button
                type="button"
                onClick={() => void handleExportRun('csv')}
                className="flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded border border-border-subtle px-3 py-1.5 text-xs text-sand-secondary hover:bg-surface-hover hover:text-sand-primary"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {orderedStepKeys.map((key, idx) => {
              const step = steps.find((s) => s.stepKey === key);
              if (!step) return null;
              const result = stepResults.find((r) => r.stepKey === key);
              const status = result?.status ?? 'pending';

              return (
                <article
                  key={key}
                  className={`rounded-md border p-3.5 space-y-2 ${
                    status === 'waiting_approval'
                      ? 'border-gold/60 bg-gold-soft/40'
                      : status === 'failed' || status === 'rejected'
                        ? 'border-danger/50 bg-danger-soft/50'
                        : status === 'completed'
                          ? 'border-teal/40 bg-teal-soft/30'
                          : 'border-border-subtle bg-canvas'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      {status === 'completed' ? (
                        <CheckCircle2 className="h-4 w-4 text-teal-text shrink-0" />
                      ) : status === 'waiting_approval' ? (
                        <ShieldAlert className="h-4 w-4 text-gold shrink-0" />
                      ) : status === 'failed' || status === 'rejected' ? (
                        <XCircle className="h-4 w-4 text-danger shrink-0" />
                      ) : (
                        <span className="font-mono text-sand-muted tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                      )}
                      <span className="font-medium text-sand-primary">{step.name}</span>
                      <span className="text-sand-muted">
                        · {step.stepType} · {step.subtype}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-sand-muted tabular-nums">
                      {status.replace('_', ' ')}
                      {result && result.durationMs > 0 ? ` · ${result.durationMs}ms` : ''}
                    </div>
                  </div>

                  {result?.outputSummary && (
                    <p className="text-xs text-sand-secondary">{result.outputSummary}</p>
                  )}

                  {result?.errorMessage && (
                    <div className="flex items-start gap-2 text-xs text-danger">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      <span>{result.errorMessage}</span>
                    </div>
                  )}

                  {result && result.warnings.length > 0 && (
                    <ul className="list-disc pl-5 text-[11px] text-gold space-y-0.5">
                      {result.warnings.map((w, wi) => (
                        <li key={wi}>{w}</li>
                      ))}
                    </ul>
                  )}

                  {status === 'waiting_approval' && (
                    <div className="space-y-2 border-t border-gold/30 pt-2.5">
                      <p className="text-xs text-sand-primary">
                        Approval Gate: <strong>{formatGateLabel(step.approvalGate)}</strong>
                      </p>
                      <input
                        value={approvalNote}
                        onChange={(e) => setApprovalNote(e.target.value)}
                        placeholder="Optional reviewer note (e.g. verified with cited reference)"
                        className="min-h-[38px] w-full rounded border border-border-subtle bg-canvas px-3 py-1.5 text-xs text-sand-primary"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void handleApproveGate(step.stepKey, 'approved')}
                          className="min-h-[38px] whitespace-nowrap rounded bg-gold px-4 py-1.5 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
                        >
                          Approve & Continue
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleApproveGate(step.stepKey, 'rejected')}
                          className="min-h-[38px] whitespace-nowrap rounded border border-danger/50 px-4 py-1.5 text-xs text-danger hover:bg-danger-soft"
                        >
                          Reject Gate
                        </button>
                      </div>
                    </div>
                  )}

                  {(status === 'failed' || status === 'rejected') && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => void handleRetryStep(step.stepKey)}
                        className="flex min-h-[36px] items-center gap-1.5 rounded border border-border-subtle bg-canvas px-3 py-1.5 text-xs text-sand-primary hover:bg-surface-hover"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Retry Step
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
