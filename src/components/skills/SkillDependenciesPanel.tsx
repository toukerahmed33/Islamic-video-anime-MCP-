import { useMemo, useState } from 'react';
import { AlertTriangle, Link2, Plus, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import type { SkillDependencyRecord, SkillRecord } from '../../types/models';
import {
  detectCircularDependency,
  getDependencyWarnings,
  getEffectiveSkillStatus,
  resolveDependencyChain,
} from '../../services/skillsEngine';

interface SkillDependenciesPanelProps {
  skillId: string;
  allSkills: SkillRecord[];
  allDependencies: SkillDependencyRecord[];
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function SkillDependenciesPanel({
  skillId,
  allSkills,
  allDependencies,
  onDataChanged,
  notify,
}: SkillDependenciesPanelProps) {
  const [selectedDepId, setSelectedDepId] = useState('');
  const [note, setNote] = useState('');
  const [cycleError, setCycleError] = useState<string | null>(null);

  const directDeps = useMemo(
    () => allDependencies.filter((d) => d.skillId === skillId),
    [allDependencies, skillId]
  );

  const candidateSkills = useMemo(() => {
    const existing = new Set(directDeps.map((d) => d.dependsOnSkillId));
    return allSkills.filter((s) => s.id !== skillId && !existing.has(s.id));
  }, [allSkills, directDeps, skillId]);

  const warnings = useMemo(
    () => getDependencyWarnings(skillId, allDependencies, allSkills),
    [skillId, allDependencies, allSkills]
  );

  const resolvedChain = useMemo(
    () => resolveDependencyChain(allDependencies, skillId, new Set(allSkills.map((s) => s.id))),
    [allDependencies, skillId, allSkills]
  );

  const handleAdd = async () => {
    if (!selectedDepId) return;
    const cycleCheck = detectCircularDependency(allDependencies, skillId, selectedDepId);
    if (cycleCheck.circular) {
      const msg = `Blocked circular dependency: ${cycleCheck.cyclePath.join(' → ')}`;
      setCycleError(msg);
      notify('error', msg);
      return;
    }

    const record: SkillDependencyRecord = {
      id: `${skillId}->${selectedDepId}`,
      skillId,
      dependsOnSkillId: selectedDepId,
      note: note.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    await db.skillDependencies.put(record);
    setSelectedDepId('');
    setNote('');
    setCycleError(null);
    onDataChanged();
    notify('success', 'Dependency link added.');
  };

  const handleRemove = async (dep: SkillDependencyRecord) => {
    await db.skillDependencies.delete(dep.id);
    setCycleError(null);
    onDataChanged();
    notify('info', 'Dependency link removed.');
  };

  const skillMap = useMemo(() => new Map(allSkills.map((s) => [s.id, s])), [allSkills]);

  return (
    <div className="rounded-md border border-border-subtle bg-[#12120f] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-sand-primary">
          <Link2 className="h-3.5 w-3.5 text-gold" />
          Skill Dependencies ({directDeps.length})
        </div>
        {resolvedChain.orderedIds.length > 0 && (
          <span className="text-[11px] text-sand-muted">
            Order: {resolvedChain.orderedIds.map((id) => skillMap.get(id)?.name ?? id).join(' → ')}
          </span>
        )}
      </div>

      {cycleError && (
        <div className="flex items-start gap-2 rounded border border-danger/50 bg-danger-soft px-3 py-2 text-xs text-sand-primary" role="alert">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danger" />
          <span>{cycleError}</span>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="rounded border border-gold/40 bg-gold-soft px-3 py-2 text-xs text-sand-primary space-y-0.5">
          {warnings.map((w, i) => (
            <div key={i} className="flex items-start gap-1.5">
              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-gold" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {directDeps.length === 0 ? (
        <p className="text-xs text-sand-muted">
          No prerequisite skills linked yet. Link foundational skills such as Historical Research or Period Guardrails.
        </p>
      ) : (
        <ul className="divide-y divide-border-subtle rounded border border-border-subtle bg-surface">
          {directDeps.map((dep) => {
            const target = skillMap.get(dep.dependsOnSkillId);
            const status = target ? getEffectiveSkillStatus(target) : null;
            return (
              <li key={dep.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                <div className="min-w-0">
                  <div className="truncate font-medium text-sand-primary">
                    {target ? target.name : dep.dependsOnSkillId}
                    {status && (
                      <span
                        className={`ml-2 text-[11px] font-normal ${
                          status === 'active'
                            ? 'text-teal-text'
                            : status === 'draft'
                              ? 'text-gold'
                              : 'text-sand-muted'
                        }`}
                      >
                        ({status})
                      </span>
                    )}
                  </div>
                  {dep.note && <div className="text-[11px] text-sand-muted">{dep.note}</div>}
                </div>
                <button
                  type="button"
                  onClick={() => void handleRemove(dep)}
                  aria-label={`Remove dependency ${target?.name ?? dep.dependsOnSkillId}`}
                  className="shrink-0 rounded p-1 text-sand-muted hover:bg-danger-soft hover:text-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
        <select
          aria-label="Select prerequisite skill"
          value={selectedDepId}
          onChange={(e) => {
            setSelectedDepId(e.target.value);
            setCycleError(null);
          }}
          className="sm:col-span-5 rounded border border-border-subtle bg-surface px-2.5 py-1.5 text-xs text-sand-primary focus:border-gold focus:outline-none"
        >
          <option value="">Select prerequisite skill…</option>
          {candidateSkills.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} (v{s.version})
            </option>
          ))}
        </select>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional note (e.g. Run before drafting)"
          aria-label="Dependency note"
          className="sm:col-span-5 rounded border border-border-subtle bg-surface px-2.5 py-1.5 text-xs text-sand-primary focus:border-gold focus:outline-none"
        />
        <button
          type="button"
          disabled={!selectedDepId}
          onClick={() => void handleAdd()}
          className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded border border-border-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-gold hover:bg-surface-hover disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>
    </div>
  );
}
