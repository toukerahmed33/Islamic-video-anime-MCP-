import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowDown, ArrowUp, CheckCircle2, Plus, Save, Trash2 } from 'lucide-react';
import {
  APPROVAL_GATE_TYPES,
  WORKFLOW_CATEGORIES,
  WORKFLOW_ERROR_POLICIES,
  WORKFLOW_STATUSES,
  WORKFLOW_STEP_SUBTYPE_GROUPS,
  WORKFLOW_STEP_TYPES,
  type ApprovalGateType,
  type WorkflowCategory,
  type WorkflowErrorPolicy,
  type WorkflowInputField,
  type WorkflowRecord,
  type WorkflowStatus,
  type WorkflowStepRecord,
  type WorkflowStepSubtype,
  type WorkflowStepType,
} from '../../types/models';
import { formatGateLabel, validateWorkflowGraph } from '../../services/workflowEngine';

interface WorkflowBuilderPanelProps {
  workflow: WorkflowRecord;
  initialSteps: WorkflowStepRecord[];
  onSave: (workflow: WorkflowRecord, steps: WorkflowStepRecord[], changeNote: string) => Promise<void>;
  onCancel: () => void;
}

export function WorkflowBuilderPanel({ workflow, initialSteps, onSave, onCancel }: WorkflowBuilderPanelProps) {
  const [name, setName] = useState(workflow.name);
  const [description, setDescription] = useState(workflow.description);
  const [category, setCategory] = useState<WorkflowCategory>(workflow.category);
  const [status, setStatus] = useState<WorkflowStatus>(workflow.status);
  const [errorHandling, setErrorHandling] = useState<WorkflowErrorPolicy>(workflow.errorHandling);
  const [outputSchemaSummary, setOutputSchemaSummary] = useState(workflow.outputSchemaSummary);
  const [validationRulesText, setValidationRulesText] = useState(workflow.validationRules.join('\n'));
  const [tagsText, setTagsText] = useState(workflow.tags.join(', '));
  const [inputSchema, setInputSchema] = useState<WorkflowInputField[]>(workflow.inputSchema);
  const [steps, setSteps] = useState<WorkflowStepRecord[]>(
    [...initialSteps].sort((a, b) => a.orderIndex - b.orderIndex)
  );
  const [changeNote, setChangeNote] = useState('Updated workflow configuration');
  const [saving, setSaving] = useState(false);

  const graphCheck = useMemo(() => validateWorkflowGraph(steps), [steps]);

  const handleAddInput = () => {
    const idx = inputSchema.length + 1;
    setInputSchema((prev) => [
      ...prev,
      { key: `field_${idx}`, label: `Input ${idx}`, type: 'text', required: false, defaultValue: '' },
    ]);
  };

  const handleUpdateInput = (index: number, patch: Partial<WorkflowInputField>) => {
    setInputSchema((prev) => prev.map((f, i) => (i === index ? { ...f, ...patch } : f)));
  };

  const handleRemoveInput = (index: number) => {
    setInputSchema((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddStep = () => {
    const nextIdx = steps.length;
    const key = `step_${nextIdx + 1}`;
    const defaultType: WorkflowStepType = 'research';
    const nextStep: WorkflowStepRecord = {
      id: `${workflow.id}__${key}_${Date.now()}`,
      workflowId: workflow.id,
      stepKey: key,
      orderIndex: nextIdx,
      name: `New Step ${nextIdx + 1}`,
      description: 'Describe what this workflow step checks or generates.',
      stepType: defaultType,
      subtype: WORKFLOW_STEP_SUBTYPE_GROUPS[defaultType][0],
      dependencies: nextIdx > 0 ? [steps[nextIdx - 1].stepKey] : [],
      requiredInputs: [],
      outputFormat: 'structured',
      promptTemplate: '',
      approvalGate: 'none',
      allowExternalAi: true,
      isOptional: false,
    };
    setSteps((prev) => [...prev, nextStep]);
  };

  const handleUpdateStep = (index: number, patch: Partial<WorkflowStepRecord>) => {
    setSteps((prev) =>
      prev.map((step, i) => {
        if (i !== index) return step;
        const merged = { ...step, ...patch };
        if (patch.stepType && !WORKFLOW_STEP_SUBTYPE_GROUPS[patch.stepType].includes(merged.subtype)) {
          merged.subtype = WORKFLOW_STEP_SUBTYPE_GROUPS[patch.stepType][0];
        }
        return merged;
      })
    );
  };

  const handleToggleDep = (stepIndex: number, depKey: string) => {
    setSteps((prev) =>
      prev.map((step, i) => {
        if (i !== stepIndex) return step;
        const exists = step.dependencies.includes(depKey);
        return {
          ...step,
          dependencies: exists
            ? step.dependencies.filter((d) => d !== depKey)
            : [...step.dependencies, depKey],
        };
      })
    );
  };

  const handleMoveStep = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= steps.length) return;
    setSteps((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next.map((s, idx) => ({ ...s, orderIndex: idx }));
    });
  };

  const handleRemoveStep = (index: number) => {
    const removedKey = steps[index].stepKey;
    setSteps((prev) =>
      prev
        .filter((_, i) => i !== index)
        .map((s, idx) => ({
          ...s,
          orderIndex: idx,
          dependencies: s.dependencies.filter((d) => d !== removedKey),
        }))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !graphCheck.valid) return;
    setSaving(true);
    try {
      const updatedWorkflow: WorkflowRecord = {
        ...workflow,
        name: name.trim(),
        description: description.trim(),
        category,
        status,
        errorHandling,
        outputSchemaSummary: outputSchemaSummary.trim(),
        validationRules: validationRulesText
          .split('\n')
          .map((r) => r.trim())
          .filter(Boolean),
        tags: tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        inputSchema: inputSchema.map((f) => ({ ...f, key: f.key.trim().replace(/\s+/g, '_') })),
        version: workflow.version + 1,
        updatedAt: new Date().toISOString(),
      };
      const normalizedSteps = steps.map((s, idx) => ({
        ...s,
        workflowId: updatedWorkflow.id,
        orderIndex: idx,
        stepKey: s.stepKey.trim().replace(/\s+/g, '_'),
      }));
      await onSave(updatedWorkflow, normalizedSteps, changeNote.trim() || 'Saved edits');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-border-subtle pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-sand-primary">
            Workflow Builder · {workflow.name}
          </h2>
          <p className="mt-1 text-xs text-sand-muted">
            Version v{workflow.version} (saving creates v{workflow.version + 1}) · ID: {workflow.id}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[40px] whitespace-nowrap rounded-md border border-border-subtle px-4 py-2 text-xs text-sand-secondary hover:bg-surface-hover hover:text-sand-primary"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!graphCheck.valid || !name.trim() || saving}
            className="flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving…' : 'Save Workflow'}
          </button>
        </div>
      </div>

      {/* Live dependency graph validation */}
      <div
        className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-xs ${
          graphCheck.valid
            ? 'border-teal/40 bg-teal-soft text-teal-text'
            : 'border-danger/50 bg-danger-soft text-sand-primary'
        }`}
        role="status"
      >
        {graphCheck.valid ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        ) : (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
        )}
        <div className="min-w-0 space-y-1">
          {graphCheck.valid ? (
            <>
              <div className="font-medium">Dependency graph valid ({steps.length} steps)</div>
              <div className="font-mono text-[11px] opacity-90 break-words">
                Execution order: {graphCheck.orderedStepKeys.join(' → ')}
              </div>
            </>
          ) : (
            <>
              <div className="font-medium text-danger">Fix dependency errors before saving</div>
              <ul className="list-disc pl-4 space-y-0.5 text-sand-secondary">
                {graphCheck.errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      {/* Workflow metadata */}
      <section className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-4">
        <h3 className="text-sm font-semibold text-sand-primary">Workflow Metadata</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="space-y-1.5 text-xs sm:col-span-2">
            <span className="text-sand-secondary">Workflow Name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="min-h-[40px] w-full rounded-md border border-border-subtle bg-canvas px-3 py-2 text-sm text-sand-primary"
            />
          </label>
          <label className="space-y-1.5 text-xs">
            <span className="text-sand-secondary">Status</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as WorkflowStatus)}
              className="min-h-[40px] w-full rounded-md border border-border-subtle bg-canvas px-3 py-2 text-sm text-sand-primary"
            >
              {WORKFLOW_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5 text-xs">
            <span className="text-sand-secondary">Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as WorkflowCategory)}
              className="min-h-[40px] w-full rounded-md border border-border-subtle bg-canvas px-3 py-2 text-sm text-sand-primary"
            >
              {WORKFLOW_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5 text-xs">
            <span className="text-sand-secondary">Error Handling Policy</span>
            <select
              value={errorHandling}
              onChange={(e) => setErrorHandling(e.target.value as WorkflowErrorPolicy)}
              className="min-h-[40px] w-full rounded-md border border-border-subtle bg-canvas px-3 py-2 text-sm text-sand-primary"
            >
              {WORKFLOW_ERROR_POLICIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5 text-xs">
            <span className="text-sand-secondary">Tags (comma separated)</span>
            <input
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              className="min-h-[40px] w-full rounded-md border border-border-subtle bg-canvas px-3 py-2 text-sm text-sand-primary"
            />
          </label>
        </div>
        <label className="block space-y-1.5 text-xs">
          <span className="text-sand-secondary">Description</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="w-full rounded-md border border-border-subtle bg-canvas px-3 py-2 text-sm text-sand-primary"
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5 text-xs">
            <span className="text-sand-secondary">Output Schema Summary</span>
            <textarea
              value={outputSchemaSummary}
              onChange={(e) => setOutputSchemaSummary(e.target.value)}
              rows={2}
              className="w-full rounded-md border border-border-subtle bg-canvas px-3 py-2 text-sm text-sand-primary"
            />
          </label>
          <label className="block space-y-1.5 text-xs">
            <span className="text-sand-secondary">Validation Rules (one per line)</span>
            <textarea
              value={validationRulesText}
              onChange={(e) => setValidationRulesText(e.target.value)}
              rows={2}
              className="w-full rounded-md border border-border-subtle bg-canvas px-3 py-2 text-sm text-sand-primary"
            />
          </label>
        </div>
        <label className="block space-y-1.5 text-xs">
          <span className="text-sand-secondary">Version Change Note</span>
          <input
            value={changeNote}
            onChange={(e) => setChangeNote(e.target.value)}
            className="min-h-[40px] w-full rounded-md border border-border-subtle bg-canvas px-3 py-2 text-sm text-sand-primary"
          />
        </label>
      </section>

      {/* Input schema */}
      <section className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-sand-primary">Input Schema ({inputSchema.length})</h3>
          <button
            type="button"
            onClick={handleAddInput}
            className="flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-md border border-border-subtle px-3 py-1.5 text-xs text-sand-secondary hover:bg-surface-hover hover:text-sand-primary"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Input
          </button>
        </div>
        <div className="divide-y divide-border-subtle">
          {inputSchema.map((field, idx) => (
            <div key={idx} className="grid gap-2 py-3 sm:grid-cols-12 sm:items-center">
              <input
                aria-label={`Input key ${idx + 1}`}
                value={field.key}
                onChange={(e) => handleUpdateInput(idx, { key: e.target.value })}
                placeholder="key_name"
                className="min-h-[38px] rounded border border-border-subtle bg-canvas px-2.5 py-1.5 font-mono text-xs text-sand-primary sm:col-span-3"
              />
              <input
                aria-label={`Input label ${idx + 1}`}
                value={field.label}
                onChange={(e) => handleUpdateInput(idx, { label: e.target.value })}
                placeholder="Display label"
                className="min-h-[38px] rounded border border-border-subtle bg-canvas px-2.5 py-1.5 text-xs text-sand-primary sm:col-span-4"
              />
              <select
                aria-label={`Input type ${idx + 1}`}
                value={field.type}
                onChange={(e) => handleUpdateInput(idx, { type: e.target.value as WorkflowInputField['type'] })}
                className="min-h-[38px] rounded border border-border-subtle bg-canvas px-2.5 py-1.5 text-xs text-sand-primary sm:col-span-2"
              >
                <option value="text">text</option>
                <option value="textarea">textarea</option>
                <option value="number">number</option>
                <option value="select">select</option>
              </select>
              <label className="flex items-center gap-1.5 text-xs text-sand-secondary sm:col-span-2">
                <input
                  type="checkbox"
                  checked={field.required}
                  onChange={(e) => handleUpdateInput(idx, { required: e.target.checked })}
                />
                Required
              </label>
              <button
                type="button"
                aria-label={`Remove input ${field.label}`}
                onClick={() => handleRemoveInput(idx)}
                className="flex h-9 w-9 items-center justify-center rounded border border-border-subtle text-sand-muted hover:text-danger sm:col-span-1 sm:justify-self-end"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Steps editor */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-sand-primary">Workflow Steps ({steps.length})</h3>
          <button
            type="button"
            onClick={handleAddStep}
            className="flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-md border border-gold/40 bg-gold-soft px-3.5 py-2 text-xs font-medium text-gold hover:bg-gold/20"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Step
          </button>
        </div>

        <div className="space-y-3">
          {steps.map((step, idx) => (
            <div key={step.id} className="rounded-lg border border-border-subtle bg-surface p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
                <div className="text-xs font-mono text-gold tabular-nums">
                  {String(idx + 1).padStart(2, '0')} · {step.stepKey}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Move step ${step.name} up`}
                    disabled={idx === 0}
                    onClick={() => handleMoveStep(idx, -1)}
                    className="flex h-8 w-8 items-center justify-center rounded border border-border-subtle text-sand-secondary hover:bg-surface-hover disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move step ${step.name} down`}
                    disabled={idx === steps.length - 1}
                    onClick={() => handleMoveStep(idx, 1)}
                    className="flex h-8 w-8 items-center justify-center rounded border border-border-subtle text-sand-secondary hover:bg-surface-hover disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete step ${step.name}`}
                    onClick={() => handleRemoveStep(idx)}
                    className="flex h-8 w-8 items-center justify-center rounded border border-border-subtle text-sand-muted hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="space-y-1 text-xs">
                  <span className="text-sand-muted">Step Key</span>
                  <input
                    value={step.stepKey}
                    onChange={(e) => handleUpdateStep(idx, { stepKey: e.target.value })}
                    className="min-h-[38px] w-full rounded border border-border-subtle bg-canvas px-2.5 py-1.5 font-mono text-xs text-sand-primary"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-sand-muted">Step Name</span>
                  <input
                    value={step.name}
                    onChange={(e) => handleUpdateStep(idx, { name: e.target.value })}
                    className="min-h-[38px] w-full rounded border border-border-subtle bg-canvas px-2.5 py-1.5 text-xs text-sand-primary"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-sand-muted">Step Type</span>
                  <select
                    value={step.stepType}
                    onChange={(e) => handleUpdateStep(idx, { stepType: e.target.value as WorkflowStepType })}
                    className="min-h-[38px] w-full rounded border border-border-subtle bg-canvas px-2.5 py-1.5 text-xs text-sand-primary"
                  >
                    {WORKFLOW_STEP_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-sand-muted">Subtype</span>
                  <select
                    value={step.subtype}
                    onChange={(e) => handleUpdateStep(idx, { subtype: e.target.value as WorkflowStepSubtype })}
                    className="min-h-[38px] w-full rounded border border-border-subtle bg-canvas px-2.5 py-1.5 text-xs text-sand-primary"
                  >
                    {WORKFLOW_STEP_SUBTYPE_GROUPS[step.stepType].map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-xs">
                  <span className="text-sand-muted">Human Approval Gate</span>
                  <select
                    value={step.approvalGate}
                    onChange={(e) => handleUpdateStep(idx, { approvalGate: e.target.value as ApprovalGateType })}
                    className="min-h-[38px] w-full rounded border border-border-subtle bg-canvas px-2.5 py-1.5 text-xs text-sand-primary"
                  >
                    {APPROVAL_GATE_TYPES.map((g) => (
                      <option key={g} value={g}>{formatGateLabel(g)}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-sand-muted">Output Format</span>
                  <select
                    value={step.outputFormat}
                    onChange={(e) =>
                      handleUpdateStep(idx, {
                        outputFormat: e.target.value as WorkflowStepRecord['outputFormat'],
                      })
                    }
                    className="min-h-[38px] w-full rounded border border-border-subtle bg-canvas px-2.5 py-1.5 text-xs text-sand-primary"
                  >
                    <option value="structured">structured</option>
                    <option value="markdown">markdown</option>
                    <option value="json">json</option>
                    <option value="csv">csv</option>
                  </select>
                </label>
              </div>

              <div className="space-y-1.5 text-xs">
                <span className="text-sand-muted">Dependencies (toggle prerequisite steps)</span>
                <div className="flex flex-wrap gap-1.5">
                  {steps.map((candidate) => {
                    const selected = step.dependencies.includes(candidate.stepKey);
                    return (
                      <button
                        key={candidate.id}
                        type="button"
                        onClick={() => handleToggleDep(idx, candidate.stepKey)}
                        className={`min-h-[32px] whitespace-nowrap rounded border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                          selected
                            ? 'border-gold/60 bg-gold-soft text-gold'
                            : 'border-border-subtle bg-canvas text-sand-muted hover:text-sand-primary'
                        }`}
                      >
                        {candidate.stepKey}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="text-sand-muted">Instruction / Prompt Template</span>
                <textarea
                  value={step.promptTemplate}
                  onChange={(e) => handleUpdateStep(idx, { promptTemplate: e.target.value })}
                  rows={2}
                  className="w-full rounded border border-border-subtle bg-canvas px-2.5 py-1.5 text-xs text-sand-primary"
                />
              </label>

              <div className="flex flex-wrap items-center gap-4 text-xs text-sand-secondary">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={step.allowExternalAi}
                    onChange={(e) => handleUpdateStep(idx, { allowExternalAi: e.target.checked })}
                  />
                  Allow external AI (when user approves)
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={step.isOptional}
                    onChange={(e) => handleUpdateStep(idx, { isOptional: e.target.checked })}
                  />
                  Optional step
                </label>
              </div>
            </div>
          ))}
        </div>
      </section>
    </form>
  );
}
