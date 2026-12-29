import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Copy, Download, Play, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import type {
  SkillDependencyRecord,
  SkillRecord,
  SkillTestRunRecord,
} from '../../types/models';
import {
  extractRequiredInputFields,
  parseSectionsFromMarkdown,
  simulateSkillExecution,
  type SimulationResult,
} from '../../services/skillsEngine';
import { slugifyId, triggerFileDownload } from '../../services/skillMarkdown';
import { ConfirmDialog } from '../ConfirmDialog';

interface SkillSimulatorPanelProps {
  skills: SkillRecord[];
  dependencies: SkillDependencyRecord[];
  testRuns: SkillTestRunRecord[];
  initialSkillId?: string | null;
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function SkillSimulatorPanel({
  skills,
  dependencies,
  testRuns,
  initialSkillId,
  onDataChanged,
  notify,
}: SkillSimulatorPanelProps) {
  const [selectedSkillId, setSelectedSkillId] = useState<string>(initialSkillId || skills[0]?.id || '');
  const [sampleInput, setSampleInput] = useState('');
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [deleteRunTarget, setDeleteRunTarget] = useState<SkillTestRunRecord | null>(null);
  const prevInitialSkillIdRef = useRef<string | null | undefined>(initialSkillId);

  useEffect(() => {
    const initialChanged = prevInitialSkillIdRef.current !== initialSkillId;
    prevInitialSkillIdRef.current = initialSkillId;
    if (initialChanged && initialSkillId && skills.some((s) => s.id === initialSkillId)) {
      setSelectedSkillId(initialSkillId);
    } else if (skills.length > 0) {
      setSelectedSkillId((prev) => (prev && skills.some((s) => s.id === prev) ? prev : skills[0].id));
    }
  }, [initialSkillId, skills]);

  const selectedSkill = useMemo(
    () => skills.find((s) => s.id === selectedSkillId) ?? null,
    [skills, selectedSkillId]
  );

  const requiredFields = useMemo(() => {
    if (!selectedSkill) return [];
    const sections = selectedSkill.sections ?? parseSectionsFromMarkdown(selectedSkill.markdownContent);
    return extractRequiredInputFields(sections.requiredInputs);
  }, [selectedSkill]);

  const handleSelectSkill = (nextId: string) => {
    setSelectedSkillId(nextId);
    setFieldValues({});
    setResult(null);
  };

  const handleRunSimulation = async () => {
    if (!selectedSkill) return;
    const simResult = simulateSkillExecution(
      selectedSkill,
      { sampleInput, fieldValues },
      dependencies,
      skills
    );
    setResult(simResult);

    const runRecord: SkillTestRunRecord = {
      id: `run-${slugifyId(selectedSkill.id)}-${Date.now().toString(36)}`,
      skillId: selectedSkill.id,
      skillVersion: selectedSkill.version,
      sampleInput: sampleInput.trim(),
      inputValues: { ...fieldValues },
      missingFields: simResult.missingFields,
      warnings: simResult.warnings,
      generatedPackage: simResult.generatedPackage,
      createdAt: new Date().toISOString(),
    };
    await db.skillTestRuns.put(runRecord);
    onDataChanged();
    notify(
      simResult.missingFields.length === 0 ? 'success' : 'info',
      simResult.missingFields.length === 0
        ? 'Local instruction package generated with all required inputs.'
        : `Package generated with ${simResult.missingFields.length} missing required input(s).`
    );
  };

  const handleCopyPackage = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.generatedPackage);
      notify('success', 'Instruction package copied to clipboard.');
    } catch {
      notify('error', 'Clipboard copy failed — select and copy manually.');
    }
  };

  const handleDeleteRun = async () => {
    if (!deleteRunTarget) return;
    await db.skillTestRuns.delete(deleteRunTarget.id);
    setDeleteRunTarget(null);
    onDataChanged();
    notify('success', 'Simulation run deleted.');
  };

  const skillRuns = useMemo(
    () =>
      testRuns
        .filter((r) => !selectedSkillId || r.skillId === selectedSkillId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 8),
    [testRuns, selectedSkillId]
  );

  return (
    <div className="space-y-6">
      <div className="rounded-md border border-teal/40 bg-teal-soft px-4 py-3 text-xs text-sand-primary">
        <strong className="text-teal-text">Local Simulation Only:</strong> Prepares and validates an instruction
        package directly in your browser. It does <strong>not</strong> call any AI model or paid API, and it never
        executes arbitrary code from Skill files.
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Input Form */}
        <div className="xl:col-span-5 rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
          <h2 className="text-lg font-semibold text-sand-primary">Test Setup</h2>
          <div>
            <label htmlFor="sim-skill" className="block text-xs text-sand-secondary">Select Skill</label>
            <select
              id="sim-skill"
              value={selectedSkillId}
              onChange={(e) => handleSelectSkill(e.target.value)}
              className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none"
            >
              {skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} (v{s.version})
                </option>
              ))}
            </select>
          </div>

          {requiredFields.length > 0 && (
            <div className="space-y-3 border-t border-border-subtle pt-3">
              <div className="text-xs font-medium text-sand-secondary">
                Structured Inputs (parsed from # Required Inputs)
              </div>
              {requiredFields.map((field) => (
                <div key={field.key}>
                  <label htmlFor={`sim-field-${field.key}`} className="block text-xs text-sand-secondary">
                    {field.label}{' '}
                    <span className="text-[11px] text-sand-muted">
                      {field.optional ? '(optional)' : '(required)'}
                    </span>
                  </label>
                  <input
                    id={`sim-field-${field.key}`}
                    type="text"
                    value={fieldValues[field.key] ?? ''}
                    onChange={(e) =>
                      setFieldValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary focus:border-gold focus:outline-none"
                  />
                </div>
              ))}
            </div>
          )}

          <div>
            <label htmlFor="sim-sample" className="block text-xs text-sand-secondary">
              Free-form Sample Input {requiredFields.length > 0 ? '(optional context)' : '(required)'}
            </label>
            <textarea
              id="sim-sample"
              rows={4}
              value={sampleInput}
              onChange={(e) => setSampleInput(e.target.value)}
              placeholder="e.g. Audit a 10th-century Córdoba courtyard scene with limestone horseshoe arches."
              className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={!selectedSkill}
            onClick={() => void handleRunSimulation()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover disabled:opacity-40"
          >
            <Play className="h-3.5 w-3.5" />
            Run Local Simulation
          </button>

          {skillRuns.length > 0 && (
            <div className="border-t border-border-subtle pt-4 space-y-2">
              <div className="text-xs font-semibold text-sand-secondary">Recent Saved Runs</div>
              <ul className="divide-y divide-border-subtle rounded border border-border-subtle bg-[#12120f]">
                {skillRuns.map((run) => (
                  <li key={run.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setSampleInput(run.sampleInput);
                        setFieldValues(run.inputValues ?? {});
                        setResult({
                          skillId: run.skillId,
                          skillVersion: run.skillVersion,
                          requiredFields,
                          missingFields: run.missingFields,
                          warnings: run.warnings,
                          resolvedDependencies: [],
                          expectedOutputStructure: selectedSkill?.sections?.outputFormat ?? '',
                          generatedPackage: run.generatedPackage,
                        });
                      }}
                      className="min-w-0 flex-1 text-left hover:text-gold"
                    >
                      <div className="font-mono text-[11px] tabular-nums text-sand-primary">
                        v{run.skillVersion} · {new Date(run.createdAt).toLocaleString()}
                      </div>
                      <div className="truncate text-[11px] text-sand-muted">
                        {run.missingFields.length === 0
                          ? 'All required inputs present'
                          : `${run.missingFields.length} missing field(s)`}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteRunTarget(run)}
                      aria-label="Delete simulation run"
                      className="shrink-0 rounded p-1 text-sand-muted hover:bg-danger-soft hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Right: Validation & Generated Instruction Package */}
        <div className="xl:col-span-7 rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
            <h2 className="text-lg font-semibold text-sand-primary">Instruction Package Output</h2>
            {result && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyPackage()}
                  className="inline-flex items-center gap-1 rounded border border-border-strong px-2.5 py-1 text-xs text-sand-primary hover:bg-surface-hover"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerFileDownload(
                      result.generatedPackage,
                      `${result.skillId}-simulation.md`,
                      'text/markdown;charset=utf-8'
                    )
                  }
                  className="inline-flex items-center gap-1 rounded border border-border-strong px-2.5 py-1 text-xs text-sand-primary hover:bg-surface-hover"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download .md
                </button>
              </div>
            )}
          </div>

          {!result ? (
            <div className="py-12 text-center text-sm text-sand-muted">
              Select a Skill, fill sample inputs, and run the local simulation to inspect the validated instruction package.
            </div>
          ) : (
            <div className="space-y-4">
              <div
                className={`rounded-md border px-3.5 py-2.5 text-xs ${
                  result.missingFields.length === 0 && result.warnings.length === 0
                    ? 'border-teal/40 bg-teal-soft text-teal-text'
                    : 'border-gold/40 bg-gold-soft text-sand-primary'
                }`}
              >
                {result.missingFields.length === 0 && result.warnings.length === 0 ? (
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>All required inputs validated and zero dependency warnings detected.</span>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {result.missingFields.length > 0 && (
                      <div className="font-semibold text-gold">
                        Missing Required Fields: {result.missingFields.join(', ')}
                      </div>
                    )}
                    {result.warnings.map((w, i) => (
                      <div key={i} className="flex items-start gap-1.5">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
                        <span>{w}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="mb-1 text-xs font-medium text-sand-secondary">Expected Output Structure</div>
                <pre className="whitespace-pre-wrap rounded-md border border-border-subtle bg-[#12120f] p-3 font-mono text-xs text-sand-secondary">
                  {result.expectedOutputStructure}
                </pre>
              </div>

              <div>
                <div className="mb-1 text-xs font-medium text-sand-secondary">Generated Instruction Package</div>
                <pre className="studio-scroll max-h-[420px] overflow-auto whitespace-pre-wrap rounded-md border border-border-subtle bg-[#0d0d0b] p-4 font-mono text-xs leading-relaxed text-sand-primary">
                  {result.generatedPackage}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteRunTarget)}
        title="Delete saved simulation run?"
        description="Removes this test run record from your local IndexedDB database."
        confirmLabel="Delete Run"
        destructive
        onConfirm={() => void handleDeleteRun()}
        onCancel={() => setDeleteRunTarget(null)}
      />
    </div>
  );
}
