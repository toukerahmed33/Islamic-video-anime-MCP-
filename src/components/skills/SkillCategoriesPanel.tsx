import { useState } from 'react';
import { Lock, Plus, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import type { SkillCategoryRecord, SkillRecord } from '../../types/models';
import { slugifyId } from '../../services/skillMarkdown';
import { skillCategorySchema } from '../../validators/schemas';
import { ConfirmDialog } from '../ConfirmDialog';

interface SkillCategoriesPanelProps {
  categories: SkillCategoryRecord[];
  skills: SkillRecord[];
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function SkillCategoriesPanel({
  categories,
  skills,
  onDataChanged,
  notify,
}: SkillCategoriesPanelProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<SkillCategoryRecord | null>(null);

  const handleCreate = async () => {
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      notify('error', 'Category name must be at least 2 characters.');
      return;
    }
    const id = slugifyId(cleanName);
    if (categories.some((c) => c.id === id)) {
      notify('error', `A category with slug "${id}" already exists.`);
      return;
    }
    const record: SkillCategoryRecord = {
      id,
      name: cleanName,
      description: description.trim() || 'Custom personal skill category.',
      isCustom: true,
      orderIndex: categories.length + 1,
      createdAt: new Date().toISOString(),
    };
    const parsed = skillCategorySchema.safeParse(record);
    if (!parsed.success) {
      notify('error', parsed.error.issues[0]?.message ?? 'Invalid category data.');
      return;
    }
    await db.skillCategories.put(parsed.data);
    setName('');
    setDescription('');
    onDataChanged();
    notify('success', `Added custom category "${record.name}".`);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const assignedSkills = skills.filter((s) => s.categoryId === deleteTarget.id);
    await db.transaction('rw', [db.skillCategories, db.skills], async () => {
      for (const s of assignedSkills) {
        await db.skills.update(s.id, { categoryId: 'historical-research' });
      }
      await db.skillCategories.delete(deleteTarget.id);
    });
    const removedName = deleteTarget.name;
    setDeleteTarget(null);
    onDataChanged();
    notify(
      'success',
      assignedSkills.length > 0
        ? `Deleted "${removedName}" and moved ${assignedSkills.length} skill(s) to Historical Research.`
        : `Deleted custom category "${removedName}".`
    );
  };

  const sorted = [...categories].sort((a, b) => a.orderIndex - b.orderIndex || a.name.localeCompare(b.name));

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <div className="xl:col-span-8">
        <div className="overflow-hidden rounded-lg border border-border-subtle bg-surface">
          <div className="flex items-baseline justify-between border-b border-border-subtle px-5 py-3.5">
            <h2 className="text-lg font-semibold text-sand-primary">Skill Categories</h2>
            <span className="text-xs text-sand-muted tabular-nums">
              {categories.filter((c) => !c.isCustom).length} predefined · {categories.filter((c) => c.isCustom).length} custom
            </span>
          </div>
          <ul className="divide-y divide-border-subtle">
            {sorted.map((cat) => {
              const count = skills.filter((s) => (s.categoryId ?? 'historical-research') === cat.id).length;
              return (
                <li key={cat.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-sand-primary">{cat.name}</span>
                      <span className="font-mono text-[11px] text-sand-muted">{cat.id}</span>
                      {cat.isCustom && (
                        <span className="text-[11px] text-teal-text">Custom</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-sand-secondary">{cat.description}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-mono text-xs tabular-nums text-sand-muted">
                      {count} {count === 1 ? 'skill' : 'skills'}
                    </span>
                    {cat.isCustom ? (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(cat)}
                        aria-label={`Delete category ${cat.name}`}
                        className="rounded border border-danger/40 p-1.5 text-danger hover:bg-danger-soft"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <span title="Predefined core category" className="p-1.5 text-sand-muted">
                        <Lock className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="xl:col-span-4">
        <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
          <h2 className="text-lg font-semibold text-sand-primary">Add Custom Category</h2>
          <div>
            <label htmlFor="cat-name" className="block text-xs text-sand-secondary">Category Name</label>
            <input
              id="cat-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Epigraphy & Calligraphy"
              className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="cat-desc" className="block text-xs text-sand-secondary">Description</label>
            <textarea
              id="cat-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe what skills belong here."
              className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => void handleCreate()}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Custom Category
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete custom category "${deleteTarget?.name ?? ''}"?`}
        description="Any skills assigned to this category will be safely reassigned to Historical Research."
        confirmLabel="Delete Category"
        destructive
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
