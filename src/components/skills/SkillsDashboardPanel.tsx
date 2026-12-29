import { ArrowRight } from 'lucide-react';
import type { SkillCategoryRecord, SkillRecord } from '../../types/models';
import { getEffectiveSkillStatus } from '../../services/skillsEngine';

interface SkillsDashboardPanelProps {
  skills: SkillRecord[];
  categories: SkillCategoryRecord[];
  dependencyCount: number;
  testRunCount: number;
  onSelectCategory: (categoryId: string) => void;
  onSelectStatus: (status: 'all' | 'active' | 'draft' | 'disabled') => void;
  onOpenSkill: (skill: SkillRecord) => void;
}

export function SkillsDashboardPanel({
  skills,
  categories,
  dependencyCount,
  testRunCount,
  onSelectCategory,
  onSelectStatus,
  onOpenSkill,
}: SkillsDashboardPanelProps) {
  const activeCount = skills.filter((s) => getEffectiveSkillStatus(s) === 'active').length;
  const draftCount = skills.filter((s) => getEffectiveSkillStatus(s) === 'draft').length;
  const disabledCount = skills.filter((s) => getEffectiveSkillStatus(s) === 'disabled').length;

  const recentSkills = [...skills]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 6);

  const categoryCounts = categories
    .map((cat) => ({
      category: cat,
      count: skills.filter((s) => (s.categoryId ?? 'historical-research') === cat.id).length,
    }))
    .sort((a, b) => b.count - a.count || a.category.orderIndex - b.category.orderIndex);

  const maxCount = Math.max(1, ...categoryCounts.map((c) => c.count));

  const metrics: Array<{
    label: string;
    value: number;
    accent?: string;
    onClick: () => void;
  }> = [
    { label: 'Total Skills', value: skills.length, onClick: () => onSelectStatus('all') },
    { label: 'Active Skills', value: activeCount, accent: 'text-teal-text', onClick: () => onSelectStatus('active') },
    { label: 'Draft Skills', value: draftCount, accent: 'text-gold', onClick: () => onSelectStatus('draft') },
    { label: 'Disabled Skills', value: disabledCount, accent: 'text-sand-muted', onClick: () => onSelectStatus('disabled') },
  ];

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border-subtle bg-border-subtle lg:grid-cols-4">
        {metrics.map((m) => (
          <button
            key={m.label}
            type="button"
            onClick={m.onClick}
            className="flex flex-col items-start justify-between bg-surface p-5 text-left transition-colors hover:bg-surface-hover"
          >
            <span className="text-xs text-sand-muted">{m.label}</span>
            <span className={`mt-2 font-mono text-3xl font-medium tabular-nums ${m.accent ?? 'text-sand-primary'}`}>
              {m.value}
            </span>
          </button>
        ))}
      </div>

      {/* Category Breakdown + Recently Updated */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border-subtle pb-3">
            <h2 className="text-lg font-semibold text-sand-primary">Skills by Category</h2>
            <span className="text-xs text-sand-muted tabular-nums">
              {categories.length} categories · {dependencyCount} dependencies · {testRunCount} test runs
            </span>
          </div>
          <ul className="space-y-2.5">
            {categoryCounts.map(({ category, count }) => (
              <li key={category.id}>
                <button
                  type="button"
                  onClick={() => onSelectCategory(category.id)}
                  className="group w-full text-left"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-sand-secondary group-hover:text-gold">
                      {category.name}
                      {category.isCustom && (
                        <span className="ml-1.5 text-[10px] text-teal-text">(Custom)</span>
                      )}
                    </span>
                    <span className="font-mono tabular-nums text-sand-primary">{count}</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-[#12120f]">
                    <div
                      className={`h-full transition-all ${count > 0 ? 'bg-gold/80 group-hover:bg-gold' : 'bg-transparent'}`}
                      style={{ width: `${count > 0 ? Math.max(6, (count / maxCount) * 100) : 0}%` }}
                    />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-5 rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
          <div className="flex items-baseline justify-between border-b border-border-subtle pb-3">
            <h2 className="text-lg font-semibold text-sand-primary">Recently Updated</h2>
            <span className="text-xs text-sand-muted">Click to open</span>
          </div>
          {recentSkills.length === 0 ? (
            <p className="py-6 text-center text-sm text-sand-muted">No skills recorded yet.</p>
          ) : (
            <ul className="divide-y divide-border-subtle">
              {recentSkills.map((skill) => {
                const status = getEffectiveSkillStatus(skill);
                const catName =
                  categories.find((c) => c.id === skill.categoryId)?.name ?? 'Historical Research';
                return (
                  <li key={skill.id}>
                    <button
                      type="button"
                      onClick={() => onOpenSkill(skill)}
                      className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:text-gold"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-sand-primary">
                          {skill.name}
                        </div>
                        <div className="mt-0.5 text-[11px] text-sand-muted tabular-nums">
                          <span>v{skill.version}</span>
                          <span aria-hidden="true"> · </span>
                          <span
                            className={
                              status === 'active'
                                ? 'text-teal-text'
                                : status === 'draft'
                                  ? 'text-gold'
                                  : 'text-sand-muted'
                            }
                          >
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{catName}</span>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 text-[11px] font-mono text-sand-muted tabular-nums">
                        <span>{new Date(skill.updatedAt).toLocaleDateString()}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
