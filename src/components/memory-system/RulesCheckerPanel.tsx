import { useMemo, useState } from 'react';
import { CheckCircle2, Plus, ShieldAlert, Trash2, XCircle } from 'lucide-react';
import { db } from '../../db/database';
import { runContinuityCheck } from '../../services/projectMemory';
import {
  CONTINUITY_RULE_LEVELS,
  type AudioPlanRecord,
  type CharacterBibleRecord,
  type ContinuityRuleLevel,
  type ContinuityRuleRecord,
  type ContinuityWarningRecord,
  type EnvironmentBibleRecord,
  type LightingPlanRecord,
  type ProductionDecisionRecord,
  type ProductionProjectRecord,
  type ProductionSceneRecord,
  type ShotRecord,
  type VoiceProfileRecord,
  type WarningResolutionStatus,
} from '../../types/models';
import { continuityRuleSchema } from '../../validators/schemas';

interface RulesCheckerPanelProps {
  project: ProductionProjectRecord;
  scenes: ProductionSceneRecord[];
  shots: ShotRecord[];
  lightingPlans: LightingPlanRecord[];
  audioPlans: AudioPlanRecord[];
  voiceProfiles: VoiceProfileRecord[];
  characterBibles: CharacterBibleRecord[];
  environmentBibles: EnvironmentBibleRecord[];
  rules: ContinuityRuleRecord[];
  warnings: ContinuityWarningRecord[];
  decisions: ProductionDecisionRecord[];
  onChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function RulesCheckerPanel({
  project,
  scenes,
  shots,
  lightingPlans,
  audioPlans,
  voiceProfiles,
  characterBibles,
  environmentBibles,
  rules,
  warnings,
  decisions,
  onChanged,
  notify,
}: RulesCheckerPanelProps) {
  const [ruleForm, setRuleForm] = useState({
    title: '',
    level: 'Prohibited' as ContinuityRuleLevel,
    scope: 'historical' as ContinuityRuleRecord['scope'],
    description: '',
    keywordsText: '',
    suggestedCorrection: '',
  });
  const [resolutionNotes, setResolutionNotes] = useState<Record<string, string>>({});

  const projectRules = useMemo(
    () => rules.filter((r) => r.projectId === project.id),
    [rules, project.id]
  );

  const projectWarnings = useMemo(
    () => warnings.filter((w) => w.projectId === project.id),
    [warnings, project.id]
  );

  const saveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const record: ContinuityRuleRecord = {
      id: makeId('rule'),
      projectId: project.id,
      title: ruleForm.title.trim(),
      level: ruleForm.level,
      scope: ruleForm.scope,
      description: ruleForm.description.trim(),
      checkKeywords: ruleForm.keywordsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      suggestedCorrection: ruleForm.suggestedCorrection.trim(),
      enabled: true,
      createdAt: now,
      updatedAt: now,
    };

    const parsed = continuityRuleSchema.safeParse(record);
    if (!parsed.success) {
      notify('error', parsed.error.issues[0]?.message ?? 'Invalid continuity rule.');
      return;
    }

    await db.continuityRules.put(parsed.data);
    setRuleForm({
      title: '',
      level: 'Prohibited',
      scope: 'historical',
      description: '',
      keywordsText: '',
      suggestedCorrection: '',
    });
    notify('success', `Added rule "${parsed.data.title}".`);
    onChanged();
  };

  const toggleRule = async (rule: ContinuityRuleRecord) => {
    await db.continuityRules.put({
      ...rule,
      enabled: !rule.enabled,
      updatedAt: new Date().toISOString(),
    });
    onChanged();
  };

  const deleteRule = async (ruleId: string) => {
    await db.continuityRules.delete(ruleId);
    notify('info', 'Removed continuity rule.');
    onChanged();
  };

  const executeCheck = async () => {
    const computed = runContinuityCheck({
      project,
      scenes,
      shots,
      lightingPlans,
      audioPlans,
      voiceProfiles,
      characterBibles,
      environmentBibles,
      continuityRules: projectRules,
      productionDecisions: decisions,
      existingWarnings: projectWarnings,
    });

    await db.transaction('rw', db.continuityWarnings, async () => {
      const existingIds = projectWarnings.map((w) => w.id);
      if (existingIds.length > 0) {
        await db.continuityWarnings.bulkDelete(existingIds);
      }
      if (computed.length > 0) {
        await db.continuityWarnings.bulkPut(computed);
      }
    });

    const unresolved = computed.filter((w) => w.status === 'unresolved').length;
    notify(
      unresolved > 0 ? 'info' : 'success',
      computed.length === 0
        ? 'Continuity check clean — 0 conflicts found. No scenes were modified.'
        : `Continuity check complete: ${computed.length} finding(s), ${unresolved} unresolved. No scenes were silently rewritten.`
    );
    onChanged();
  };

  const resolveWarning = async (w: ContinuityWarningRecord, status: WarningResolutionStatus) => {
    const note = (resolutionNotes[w.id] ?? w.resolutionNote).trim();
    await db.continuityWarnings.put({
      ...w,
      status,
      resolutionNote: note,
      updatedAt: new Date().toISOString(),
    });
    notify('success', status === 'approved' ? 'Warning approved.' : status === 'dismissed' ? 'Warning dismissed.' : 'Warning reopened.');
    onChanged();
  };

  return (
    <div className="space-y-6">
      {/* Checker Header */}
      <section className="rounded-lg border border-border-subtle bg-surface p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-sand-primary">Non-Destructive Continuity Checker</h2>
          <p className="text-xs text-sand-secondary">
            Compares scenes, shots, lighting, and audio against Character/Environment Bibles, rules, and decisions. Never silently edits your scenes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void executeCheck()}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
        >
          <ShieldAlert className="h-4 w-4" />
          Run Continuity Check
        </button>
      </section>

      {/* Warnings List */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-sand-primary">
          Continuity Findings ({projectWarnings.length})
        </h3>
        {projectWarnings.length === 0 ? (
          <div className="rounded-lg border border-border-subtle bg-surface p-5 text-xs text-sand-muted">
            No continuity warnings recorded for this project yet. Click &ldquo;Run Continuity Check&rdquo; to scan.
          </div>
        ) : (
          projectWarnings.map((w) => (
            <article
              key={w.id}
              className={`rounded-lg border p-4 space-y-2.5 ${
                w.status === 'unresolved'
                  ? 'border-gold/50 bg-[#1c1912]'
                  : w.status === 'approved'
                    ? 'border-teal/40 bg-[#121c1a]'
                    : 'border-border-subtle bg-surface opacity-80'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-gold">
                    {w.category} · {w.status}
                  </div>
                  <h4 className="text-sm font-semibold text-sand-primary break-words">{w.warning}</h4>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void resolveWarning(w, 'approved')}
                    className="inline-flex items-center gap-1 rounded border border-teal/50 bg-teal-soft px-2.5 py-1 text-[11px] font-medium text-teal-text hover:opacity-90"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => void resolveWarning(w, 'dismissed')}
                    className="inline-flex items-center gap-1 rounded border border-border-strong px-2.5 py-1 text-[11px] text-sand-secondary hover:bg-surface-hover"
                  >
                    <XCircle className="h-3 w-3" />
                    Dismiss
                  </button>
                </div>
              </div>

              <p className="text-xs text-sand-secondary break-words">{w.conflictDescription}</p>
              <p className="text-xs text-teal-text break-words">
                <span className="font-medium">Suggested correction:</span> {w.suggestedCorrection}
              </p>

              <input
                type="text"
                value={resolutionNotes[w.id] ?? w.resolutionNote}
                onChange={(e) => setResolutionNotes((m) => ({ ...m, [w.id]: e.target.value }))}
                placeholder="Optional approval or dismissal note..."
                className="w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary"
              />
            </article>
          ))
        )}
      </section>

      {/* Rules CRUD */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={(e) => void saveRule(e)}
          className="lg:col-span-5 rounded-lg border border-border-subtle bg-surface p-5 space-y-3 min-w-0"
        >
          <h3 className="text-base font-semibold text-sand-primary">Add Continuity Rule</h3>
          <label className="block space-y-1 text-xs text-sand-secondary">
            <span>Rule Title</span>
            <input
              required
              type="text"
              value={ruleForm.title}
              onChange={(e) => setRuleForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="No modern signage in historic quarter"
              className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
            />
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1 text-xs text-sand-secondary">
              <span>Level</span>
              <select
                value={ruleForm.level}
                onChange={(e) =>
                  setRuleForm((f) => ({ ...f, level: e.target.value as ContinuityRuleLevel }))
                }
                className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
              >
                {CONTINUITY_RULE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-xs text-sand-secondary">
              <span>Scope</span>
              <select
                value={ruleForm.scope}
                onChange={(e) =>
                  setRuleForm((f) => ({
                    ...f,
                    scope: e.target.value as ContinuityRuleRecord['scope'],
                  }))
                }
                className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
              >
                <option value="historical">Historical</option>
                <option value="character">Character</option>
                <option value="environment">Environment</option>
                <option value="visual">Visual</option>
                <option value="audio">Audio</option>
                <option value="project">Project</option>
              </select>
            </label>
          </div>
          <label className="block space-y-1 text-xs text-sand-secondary">
            <span>Description</span>
            <textarea
              rows={2}
              value={ruleForm.description}
              onChange={(e) => setRuleForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
            />
          </label>
          <label className="block space-y-1 text-xs text-sand-secondary">
            <span>Prohibited Keywords (comma-separated, checked automatically)</span>
            <input
              type="text"
              value={ruleForm.keywordsText}
              onChange={(e) => setRuleForm((f) => ({ ...f, keywordsText: e.target.value }))}
              placeholder="smartphone, plastic, neon"
              className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
            />
          </label>
          <label className="block space-y-1 text-xs text-sand-secondary">
            <span>Suggested Correction</span>
            <input
              type="text"
              value={ruleForm.suggestedCorrection}
              onChange={(e) => setRuleForm((f) => ({ ...f, suggestedCorrection: e.target.value }))}
              className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
            />
          </label>
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
          >
            <Plus className="h-3.5 w-3.5" />
            Save Rule
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3 min-w-0">
          {projectRules.map((rule) => (
            <div key={rule.id} className="rounded-lg border border-border-subtle bg-surface p-4 space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-gold">
                    {rule.level} · {rule.scope}
                  </div>
                  <div className="text-sm font-semibold text-sand-primary break-words">{rule.title}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void toggleRule(rule)}
                    className={`rounded border px-2.5 py-1 text-[11px] ${
                      rule.enabled
                        ? 'border-teal/50 bg-teal-soft text-teal-text'
                        : 'border-border-subtle text-sand-muted'
                    }`}
                  >
                    {rule.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteRule(rule.id)}
                    aria-label={`Delete rule ${rule.title}`}
                    className="rounded border border-danger/40 p-1 text-danger hover:bg-danger-soft"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="text-xs text-sand-secondary break-words">{rule.description}</p>
              {rule.checkKeywords.length > 0 && (
                <div className="text-[11px] text-sand-muted font-mono break-words">
                  Keywords: {rule.checkKeywords.join(', ')}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
