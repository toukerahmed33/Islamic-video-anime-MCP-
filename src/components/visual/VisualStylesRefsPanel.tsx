import { useState } from 'react';
import { ExternalLink, Plus, Save, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import {
  VISUAL_EVIDENCE_LEVELS,
  VISUAL_PROFILE_TARGETS,
  type VisualEvidenceLevel,
  type VisualProfileTarget,
  type VisualReferenceRecord,
  type VisualStylePresetRecord,
} from '../../types/models';
import { visualReferenceSchema, visualStylePresetSchema } from '../../validators/schemas';
import { ConfirmDialog } from '../ConfirmDialog';
import {
  BTN_DANGER,
  BTN_PRIMARY,
  BTN_SECONDARY,
  INPUT_CLASS,
  LABEL_CLASS,
  TEXTAREA_CLASS,
  VisualEvidenceBadge,
} from './shared';

interface VisualStylesRefsPanelProps {
  styles: VisualStylePresetRecord[];
  references: VisualReferenceRecord[];
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

function makeEmptyStyle(): VisualStylePresetRecord {
  const now = new Date().toISOString();
  return {
    id: `style-${crypto.randomUUID().slice(0, 8)}`,
    name: '',
    description: '',
    artDirection: '',
    renderingGuidance: '',
    cameraBias: '',
    lightingBias: '',
    negativeConstraints: '',
    isDefault: false,
    createdAt: now,
    updatedAt: now,
  };
}

function makeEmptyRef(): VisualReferenceRecord {
  const now = new Date().toISOString();
  return {
    id: `vref-${crypto.randomUUID().slice(0, 8)}`,
    title: '',
    targetType: 'architecture',
    description: '',
    referenceUrl: '',
    sourceCitation: '',
    evidenceLevel: 'Reasonable reconstruction',
    notes: '',
    createdAt: now,
    updatedAt: now,
  };
}

export function VisualStylesRefsPanel({
  styles,
  references,
  onDataChanged,
  notify,
}: VisualStylesRefsPanelProps) {
  const [subMode, setSubMode] = useState<'styles' | 'refs'>('styles');
  const [styleDraft, setStyleDraft] = useState<VisualStylePresetRecord>(() =>
    styles[0] ? structuredClone(styles[0]) : makeEmptyStyle()
  );
  const [isNewStyle, setIsNewStyle] = useState(styles.length === 0);

  const [refDraft, setRefDraft] = useState<VisualReferenceRecord>(() =>
    references[0] ? structuredClone(references[0]) : makeEmptyRef()
  );
  const [isNewRef, setIsNewRef] = useState(references.length === 0);

  const [errors, setErrors] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'style' | 'ref'; id: string; label: string } | null>(null);

  const handleSaveStyle = async () => {
    const candidate: VisualStylePresetRecord = { ...styleDraft, updatedAt: new Date().toISOString() };
    const parsed = visualStylePresetSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
      return;
    }
    await db.visualStyles.put(parsed.data);
    setErrors([]);
    setIsNewStyle(false);
    setStyleDraft(parsed.data);
    onDataChanged();
    notify('success', `Saved visual style preset "${parsed.data.name}".`);
  };

  const handleSaveRef = async () => {
    const candidate: VisualReferenceRecord = {
      ...refDraft,
      referenceUrl: refDraft.referenceUrl?.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };
    const parsed = visualReferenceSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
      return;
    }
    await db.visualReferences.put(parsed.data);
    setErrors([]);
    setIsNewRef(false);
    setRefDraft(parsed.data);
    onDataChanged();
    notify('success', `Saved visual reference "${parsed.data.title}".`);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.kind === 'style') {
      await db.visualStyles.delete(deleteTarget.id);
      const remaining = styles.filter((s) => s.id !== deleteTarget.id);
      if (remaining[0]) {
        setStyleDraft(structuredClone(remaining[0]));
        setIsNewStyle(false);
      } else {
        setStyleDraft(makeEmptyStyle());
        setIsNewStyle(true);
      }
    } else {
      await db.visualReferences.delete(deleteTarget.id);
      const remaining = references.filter((r) => r.id !== deleteTarget.id);
      if (remaining[0]) {
        setRefDraft(structuredClone(remaining[0]));
        setIsNewRef(false);
      } else {
        setRefDraft(makeEmptyRef());
        setIsNewRef(true);
      }
    }
    setDeleteTarget(null);
    onDataChanged();
    notify('success', `Deleted "${deleteTarget.label}".`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-md border border-border-strong bg-[#12120f] p-0.5">
          <button
            type="button"
            onClick={() => { setSubMode('styles'); setErrors([]); }}
            className={`rounded px-3 py-1.5 text-xs font-medium ${subMode === 'styles' ? 'bg-gold text-[#14130f]' : 'text-sand-secondary hover:text-sand-primary'}`}
          >
            Visual Style Presets ({styles.length})
          </button>
          <button
            type="button"
            onClick={() => { setSubMode('refs'); setErrors([]); }}
            className={`rounded px-3 py-1.5 text-xs font-medium ${subMode === 'refs' ? 'bg-gold text-[#14130f]' : 'text-sand-secondary hover:text-sand-primary'}`}
          >
            Visual References ({references.length})
          </button>
        </div>
        <div className="text-xs text-sand-muted">
          Visual style presets control rendering language only — NEVER historical evidence level.
        </div>
      </div>

      {errors.length > 0 && (
        <div className="rounded-md border border-danger/50 bg-danger-soft p-3 text-xs text-danger space-y-1">
          {errors.map((e, i) => <div key={i}>{e}</div>)}
        </div>
      )}

      {subMode === 'styles' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr]">
          <div className="rounded-lg border border-border-subtle bg-surface p-3 space-y-3 h-fit">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-sand-primary">Presets</h2>
              <button
                type="button"
                onClick={() => { setStyleDraft(makeEmptyStyle()); setIsNewStyle(true); setErrors([]); }}
                className={BTN_SECONDARY}
              >
                <Plus className="h-3.5 w-3.5" />
                New
              </button>
            </div>
            <div className="space-y-1.5 max-h-[60vh] overflow-y-auto studio-scroll">
              {styles.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => { setStyleDraft(structuredClone(s)); setIsNewStyle(false); setErrors([]); }}
                  className={`w-full rounded-md border px-3 py-2 text-left transition-colors ${
                    !isNewStyle && styleDraft.id === s.id
                      ? 'border-gold/60 bg-gold-soft'
                      : 'border-border-subtle bg-[#12120f] hover:bg-surface-hover'
                  }`}
                >
                  <div className="text-xs font-medium text-sand-primary truncate">{s.name}</div>
                  {s.isDefault && <div className="text-[11px] text-teal-text">Default preset</div>}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4 min-w-0">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <div>
                <h2 className="text-lg font-semibold text-sand-primary">
                  {isNewStyle ? 'New Style Preset' : styleDraft.name}
                </h2>
                <span className="mt-1 inline-block rounded border border-gold/40 bg-[#211d14] px-2 py-0.5 text-[11px] text-gold">
                  Visual Style Only — Distinct from Evidence Level
                </span>
              </div>
              {!isNewStyle && (
                <button
                  type="button"
                  onClick={() => setDeleteTarget({ kind: 'style', id: styleDraft.id, label: styleDraft.name })}
                  className={BTN_DANGER}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Preset Name</label>
                <input value={styleDraft.name} onChange={(e) => setStyleDraft({ ...styleDraft, name: e.target.value })} className={INPUT_CLASS} />
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Description</label>
                <textarea value={styleDraft.description} onChange={(e) => setStyleDraft({ ...styleDraft, description: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Art Direction</label>
                <textarea value={styleDraft.artDirection} onChange={(e) => setStyleDraft({ ...styleDraft, artDirection: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Rendering Guidance (prompt language)</label>
                <textarea value={styleDraft.renderingGuidance} onChange={(e) => setStyleDraft({ ...styleDraft, renderingGuidance: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Camera Bias</label>
                <textarea value={styleDraft.cameraBias} onChange={(e) => setStyleDraft({ ...styleDraft, cameraBias: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Lighting Bias</label>
                <textarea value={styleDraft.lightingBias} onChange={(e) => setStyleDraft({ ...styleDraft, lightingBias: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Style-Specific Negative Constraints</label>
                <textarea value={styleDraft.negativeConstraints} onChange={(e) => setStyleDraft({ ...styleDraft, negativeConstraints: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
              <label className="flex items-center gap-2 text-xs text-sand-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={styleDraft.isDefault}
                  onChange={(e) => setStyleDraft({ ...styleDraft, isDefault: e.target.checked })}
                  className="accent-[#c9a255]"
                />
                Default preset in Prompt Builder
              </label>
              <button type="button" onClick={() => void handleSaveStyle()} className={BTN_PRIMARY}>
                <Save className="h-3.5 w-3.5" />
                Save Style Preset
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr]">
          <div className="rounded-lg border border-border-subtle bg-surface p-3 space-y-3 h-fit">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-sand-primary">References</h2>
              <button
                type="button"
                onClick={() => { setRefDraft(makeEmptyRef()); setIsNewRef(true); setErrors([]); }}
                className={BTN_SECONDARY}
              >
                <Plus className="h-3.5 w-3.5" />
                New
              </button>
            </div>
            <div className="space-y-1.5 max-h-[60vh] overflow-y-auto studio-scroll">
              {references.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => { setRefDraft(structuredClone(r)); setIsNewRef(false); setErrors([]); }}
                  className={`w-full rounded-md border px-3 py-2 text-left transition-colors ${
                    !isNewRef && refDraft.id === r.id
                      ? 'border-gold/60 bg-gold-soft'
                      : 'border-border-subtle bg-[#12120f] hover:bg-surface-hover'
                  }`}
                >
                  <div className="text-xs font-medium text-sand-primary truncate">{r.title}</div>
                  <div className="text-[11px] text-sand-muted capitalize">{r.targetType}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4 min-w-0">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <div>
                <h2 className="text-lg font-semibold text-sand-primary">
                  {isNewRef ? 'New Visual Reference' : refDraft.title}
                </h2>
                <div className="mt-1">
                  <VisualEvidenceBadge level={refDraft.evidenceLevel} />
                </div>
              </div>
              {!isNewRef && (
                <button
                  type="button"
                  onClick={() => setDeleteTarget({ kind: 'ref', id: refDraft.id, label: refDraft.title })}
                  className={BTN_DANGER}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Reference Title</label>
                <input value={refDraft.title} onChange={(e) => setRefDraft({ ...refDraft, title: e.target.value })} className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Target Profile Type</label>
                <select
                  value={refDraft.targetType}
                  onChange={(e) => setRefDraft({ ...refDraft, targetType: e.target.value as VisualProfileTarget })}
                  className={INPUT_CLASS}
                >
                  {VISUAL_PROFILE_TARGETS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>Evidence Level</label>
                <select
                  value={refDraft.evidenceLevel}
                  onChange={(e) => setRefDraft({ ...refDraft, evidenceLevel: e.target.value as VisualEvidenceLevel })}
                  className={INPUT_CLASS}
                >
                  {VISUAL_EVIDENCE_LEVELS.map((ev) => (
                    <option key={ev} value={ev}>{ev}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Reference URL (optional, http/https only)</label>
                <div className="flex gap-2">
                  <input
                    value={refDraft.referenceUrl ?? ''}
                    onChange={(e) => setRefDraft({ ...refDraft, referenceUrl: e.target.value })}
                    placeholder="https://..."
                    className={INPUT_CLASS}
                  />
                  {refDraft.referenceUrl && /^https?:\/\//i.test(refDraft.referenceUrl) && (
                    <a
                      href={refDraft.referenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={BTN_SECONDARY}
                      aria-label="Open reference URL"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Description</label>
                <textarea value={refDraft.description} onChange={(e) => setRefDraft({ ...refDraft, description: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Source Citation</label>
                <input value={refDraft.sourceCitation} onChange={(e) => setRefDraft({ ...refDraft, sourceCitation: e.target.value })} className={INPUT_CLASS} />
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Notes</label>
                <textarea value={refDraft.notes} onChange={(e) => setRefDraft({ ...refDraft, notes: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
            </div>

            <div className="flex justify-end border-t border-border-subtle pt-4">
              <button type="button" onClick={() => void handleSaveRef()} className={BTN_PRIMARY}>
                <Save className="h-3.5 w-3.5" />
                Save Reference
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.kind === 'style' ? 'Style Preset' : 'Visual Reference'}?`}
        description={`Delete "${deleteTarget?.label ?? ''}" from IndexedDB?`}
        confirmLabel="Delete"
        destructive
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
