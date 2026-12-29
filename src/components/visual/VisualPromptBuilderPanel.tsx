import { useMemo, useState } from 'react';
import { Copy, Download, Plus, RefreshCw, Save, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import {
  VISUAL_EVIDENCE_LEVELS,
  VISUAL_PROMPT_TYPES,
  type ArchitectureProfileRecord,
  type CostumeProfileRecord,
  type VisualCharacterProfileRecord,
  type VisualEnvironmentProfileRecord,
  type VisualEvidenceLevel,
  type VisualPromptSections,
  type VisualPromptTemplateRecord,
  type VisualPromptType,
  type VisualStylePresetRecord,
} from '../../types/models';
import { visualPromptTemplateSchema } from '../../validators/schemas';
import {
  buildStructuredVisualPrompt,
  checkIslamicVisualSafeguard,
  compileVisualPromptSections,
} from '../../services/visualProduction';
import { triggerFileDownload } from '../../services/skillMarkdown';
import { ConfirmDialog } from '../ConfirmDialog';
import {
  BTN_DANGER,
  BTN_PRIMARY,
  BTN_SECONDARY,
  INPUT_CLASS,
  LABEL_CLASS,
  SafeguardBanner,
  TEXTAREA_CLASS,
  VisualEvidenceBadge,
  safeDownloadFilename,
} from './shared';

interface VisualPromptBuilderPanelProps {
  prompts: VisualPromptTemplateRecord[];
  characters: VisualCharacterProfileRecord[];
  costumes: CostumeProfileRecord[];
  architecture: ArchitectureProfileRecord[];
  environments: VisualEnvironmentProfileRecord[];
  styles: VisualStylePresetRecord[];
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const SECTION_LABELS: Array<{ key: keyof VisualPromptSections; label: string }> = [
  { key: 'subject', label: 'Subject' },
  { key: 'historicalContext', label: 'Historical Context' },
  { key: 'physicalDetails', label: 'Physical Details' },
  { key: 'materials', label: 'Materials' },
  { key: 'lighting', label: 'Lighting' },
  { key: 'camera', label: 'Camera' },
  { key: 'composition', label: 'Composition' },
  { key: 'artDirection', label: 'Art Direction' },
  { key: 'environment', label: 'Environment' },
  { key: 'qualityRequirements', label: 'Quality Requirements' },
  { key: 'negativeConstraints', label: 'Negative Constraints' },
];

export function VisualPromptBuilderPanel({
  prompts,
  characters,
  costumes,
  architecture,
  environments,
  styles,
  onDataChanged,
  notify,
}: VisualPromptBuilderPanelProps) {
  const defaultStyle = styles.find((s) => s.isDefault) ?? styles[0];

  const makeBlankPrompt = (): VisualPromptTemplateRecord => {
    const now = new Date().toISOString();
    const built = buildStructuredVisualPrompt({
      promptType: '2.5D scene',
      style: defaultStyle,
      evidenceLevel: 'Reasonable reconstruction',
    });
    return {
      id: `vprompt-${crypto.randomUUID().slice(0, 8)}`,
      title: '',
      promptType: '2.5D scene',
      visualStyleId: defaultStyle?.id,
      visualStyleName: defaultStyle?.name ?? 'Default',
      evidenceLevel: 'Reasonable reconstruction',
      sections: built.sections,
      editedFinalPrompt: built.compiledText,
      createdAt: now,
      updatedAt: now,
    };
  };

  const [selectedId, setSelectedId] = useState(prompts[0]?.id ?? '');
  const [draft, setDraft] = useState<VisualPromptTemplateRecord>(() =>
    prompts[0] ? structuredClone(prompts[0]) : makeBlankPrompt()
  );
  const [customSubject, setCustomSubject] = useState('');
  const [isNew, setIsNew] = useState(prompts.length === 0);
  const [errors, setErrors] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<VisualPromptTemplateRecord | null>(null);

  const liveSafeguard = useMemo(
    () =>
      checkIslamicVisualSafeguard(
        `${draft.title} ${customSubject} ${draft.sections.subject} ${draft.editedFinalPrompt}`
      ),
    [draft.title, customSubject, draft.sections.subject, draft.editedFinalPrompt]
  );

  const selectPrompt = (p: VisualPromptTemplateRecord) => {
    setSelectedId(p.id);
    setDraft(structuredClone(p));
    setCustomSubject('');
    setIsNew(false);
    setErrors([]);
  };

  const startNew = () => {
    setSelectedId('');
    setDraft(makeBlankPrompt());
    setCustomSubject('');
    setIsNew(true);
    setErrors([]);
  };

  const handleGenerateStructured = () => {
    const char = characters.find((c) => c.id === draft.characterId);
    const cost = costumes.find((c) => c.id === draft.costumeId);
    const arch = architecture.find((a) => a.id === draft.architectureId);
    const env = environments.find((e) => e.id === draft.environmentId);
    const style = styles.find((s) => s.id === draft.visualStyleId);

    const built = buildStructuredVisualPrompt({
      promptType: draft.promptType,
      character: char,
      costume: cost,
      architecture: arch,
      environment: env,
      style,
      evidenceLevel: draft.evidenceLevel,
      customSubject,
    });

    setDraft({
      ...draft,
      visualStyleName: style?.name ?? 'Default',
      sections: built.sections,
      editedFinalPrompt: built.compiledText,
      safeguardNotice: built.safeguard.message || undefined,
    });

    if (built.safeguard.blocked) {
      notify('error', 'Prompt blocked by Islamic Visual Safeguard.');
    } else {
      notify('success', 'Structured 11-section prompt generated. You can edit it freely before export.');
    }
  };

  const updateSection = (key: keyof VisualPromptSections, value: string) => {
    const nextSections = { ...draft.sections, [key]: value };
    setDraft({
      ...draft,
      sections: nextSections,
      editedFinalPrompt: compileVisualPromptSections(nextSections),
    });
  };

  const handleSave = async () => {
    if (liveSafeguard.blocked) {
      setErrors([liveSafeguard.message]);
      notify('error', 'Save blocked by Islamic Visual Safeguard.');
      return;
    }
    const candidate: VisualPromptTemplateRecord = {
      ...draft,
      safeguardNotice: liveSafeguard.message || undefined,
      updatedAt: new Date().toISOString(),
    };
    const parsed = visualPromptTemplateSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
      return;
    }
    await db.visualPromptTemplates.put(parsed.data);
    setErrors([]);
    setSelectedId(parsed.data.id);
    setIsNew(false);
    setDraft(parsed.data);
    onDataChanged();
    notify('success', `Saved prompt "${parsed.data.title}".`);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await db.visualPromptTemplates.delete(deleteTarget.id);
    setDeleteTarget(null);
    onDataChanged();
    const remaining = prompts.filter((p) => p.id !== deleteTarget.id);
    if (remaining[0]) selectPrompt(remaining[0]);
    else startNew();
    notify('success', `Deleted "${deleteTarget.title}".`);
  };

  const handleCopy = async () => {
    if (liveSafeguard.blocked) {
      notify('error', 'Copy blocked by Islamic Visual Safeguard.');
      return;
    }
    try {
      await navigator.clipboard.writeText(draft.editedFinalPrompt);
      notify('success', 'Copied final edited prompt to clipboard.');
    } catch {
      notify('error', 'Clipboard access unavailable.');
    }
  };

  const exportMarkdown = () => {
    if (liveSafeguard.blocked) {
      notify('error', 'Export blocked by Islamic Visual Safeguard.');
      return;
    }
    const md = [
      `# Visual Prompt Spec: ${draft.title || 'Untitled Prompt'}`,
      '',
      `- **Prompt Type**: ${draft.promptType}`,
      `- **Visual Style**: ${draft.visualStyleName} (rendering style only)`,
      `- **Evidence Level**: ${draft.evidenceLevel} (historical grounding)`,
      '',
      '> Planning specification only — NOT a rendered image or 3D model.',
      '',
      draft.editedFinalPrompt,
    ].join('\n');
    triggerFileDownload(md, `visual-prompt-${safeDownloadFilename(draft.title)}.md`, 'text/markdown');
    notify('success', 'Exported visual prompt (Markdown).');
  };

  const exportJson = () => {
    if (liveSafeguard.blocked) {
      notify('error', 'Export blocked by Islamic Visual Safeguard.');
      return;
    }
    triggerFileDownload(
      JSON.stringify(draft, null, 2),
      `visual-prompt-${safeDownloadFilename(draft.title)}.json`,
      'application/json'
    );
    notify('success', 'Exported visual prompt (JSON).');
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr]">
      {/* Saved Prompts List */}
      <div className="rounded-lg border border-border-subtle bg-surface p-3 space-y-3 h-fit">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-sand-primary">Prompts ({prompts.length})</h2>
          <button type="button" onClick={startNew} className={BTN_SECONDARY}>
            <Plus className="h-3.5 w-3.5" />
            New
          </button>
        </div>
        <div className="space-y-1.5 max-h-[60vh] overflow-y-auto studio-scroll">
          {prompts.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => selectPrompt(p)}
              className={`w-full rounded-md border px-3 py-2 text-left transition-colors ${
                !isNew && selectedId === p.id
                  ? 'border-gold/60 bg-gold-soft'
                  : 'border-border-subtle bg-[#12120f] hover:bg-surface-hover'
              }`}
            >
              <div className="text-xs font-medium text-sand-primary truncate">{p.title}</div>
              <div className="mt-0.5 text-[11px] text-sand-muted truncate">{p.promptType}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Builder Editor */}
      <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-5 min-w-0">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border-subtle pb-4">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-sand-primary">
              {isNew ? 'New Visual Prompt Spec' : draft.title || 'Visual Prompt Builder'}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <VisualEvidenceBadge level={draft.evidenceLevel} />
              <span className="rounded border border-gold/40 bg-[#211d14] px-2 py-0.5 text-[11px] text-gold">
                Style: {draft.visualStyleName}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button type="button" onClick={() => void handleCopy()} disabled={liveSafeguard.blocked} className={BTN_SECONDARY}>
              <Copy className="h-3.5 w-3.5" />
              Copy
            </button>
            <button type="button" onClick={exportMarkdown} disabled={liveSafeguard.blocked} className={BTN_SECONDARY}>
              <Download className="h-3.5 w-3.5" />
              MD
            </button>
            <button type="button" onClick={exportJson} disabled={liveSafeguard.blocked} className={BTN_SECONDARY}>
              JSON
            </button>
            {!isNew && (
              <button type="button" onClick={() => setDeleteTarget(draft)} className={BTN_DANGER}>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <SafeguardBanner result={liveSafeguard} />

        {errors.length > 0 && (
          <div className="rounded-md border border-danger/50 bg-danger-soft p-3 text-xs text-danger space-y-1">
            {errors.map((e, i) => <div key={i}>{e}</div>)}
          </div>
        )}

        {/* Controls */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="sm:col-span-2">
            <label className={LABEL_CLASS}>Prompt Title</label>
            <input
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              placeholder="e.g. Karkh Copyist Courtyard — 2.5D Parallax"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Prompt Type</label>
            <select
              value={draft.promptType}
              onChange={(e) => setDraft({ ...draft, promptType: e.target.value as VisualPromptType })}
              className={INPUT_CLASS}
            >
              {VISUAL_PROMPT_TYPES.map((pt) => (
                <option key={pt} value={pt}>{pt}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Visual Style Preset (Rendering Only)</label>
            <select
              value={draft.visualStyleId ?? ''}
              onChange={(e) => {
                const st = styles.find((s) => s.id === e.target.value);
                setDraft({
                  ...draft,
                  visualStyleId: e.target.value || undefined,
                  visualStyleName: st?.name ?? 'Default',
                });
              }}
              className={INPUT_CLASS}
            >
              {styles.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Historical Evidence Level</label>
            <select
              value={draft.evidenceLevel}
              onChange={(e) => setDraft({ ...draft, evidenceLevel: e.target.value as VisualEvidenceLevel })}
              className={INPUT_CLASS}
            >
              {VISUAL_EVIDENCE_LEVELS.map((ev) => (
                <option key={ev} value={ev}>{ev}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Custom Subject / Override</label>
            <input
              value={customSubject}
              onChange={(e) => setCustomSubject(e.target.value)}
              placeholder="Optional custom focus"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Linked Character</label>
            <select
              value={draft.characterId ?? ''}
              onChange={(e) => setDraft({ ...draft, characterId: e.target.value || undefined })}
              className={INPUT_CLASS}
            >
              <option value="">None</option>
              {characters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Linked Costume</label>
            <select
              value={draft.costumeId ?? ''}
              onChange={(e) => setDraft({ ...draft, costumeId: e.target.value || undefined })}
              className={INPUT_CLASS}
            >
              <option value="">None</option>
              {costumes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Linked Architecture</label>
            <select
              value={draft.architectureId ?? ''}
              onChange={(e) => setDraft({ ...draft, architectureId: e.target.value || undefined })}
              className={INPUT_CLASS}
            >
              <option value="">None</option>
              {architecture.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Linked Environment</label>
            <select
              value={draft.environmentId ?? ''}
              onChange={(e) => setDraft({ ...draft, environmentId: e.target.value || undefined })}
              className={INPUT_CLASS}
            >
              <option value="">None</option>
              {environments.map((ev) => <option key={ev.id} value={ev.id}>{ev.name}</option>)}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleGenerateStructured} className={BTN_PRIMARY}>
            <RefreshCw className="h-3.5 w-3.5" />
            Generate 11-Section Prompt
          </button>
          <span className="self-center text-[11px] text-sand-muted">
            Combines linked profiles while keeping Visual Style separate from Evidence Level.
          </span>
        </div>

        {/* Structured 11 Sections */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 border-t border-border-subtle pt-4">
          {SECTION_LABELS.map(({ key, label }) => (
            <div key={key} className={key === 'negativeConstraints' ? 'sm:col-span-2' : ''}>
              <label className={LABEL_CLASS}>{label}</label>
              <textarea
                value={draft.sections[key]}
                onChange={(e) => updateSection(key, e.target.value)}
                className={TEXTAREA_CLASS}
              />
            </div>
          ))}
        </div>

        {/* Editable Final Prompt Before Export */}
        <div className="border-t border-border-subtle pt-4 space-y-2">
          <label className={LABEL_CLASS}>Final Compiled Prompt (Manually Editable Before Export)</label>
          <textarea
            value={draft.editedFinalPrompt}
            onChange={(e) => setDraft({ ...draft, editedFinalPrompt: e.target.value })}
            className={`${INPUT_CLASS} min-h-[240px] font-mono text-xs leading-relaxed`}
          />
        </div>

        <div className="flex justify-end border-t border-border-subtle pt-4">
          <button type="button" onClick={() => void handleSave()} disabled={liveSafeguard.blocked} className={BTN_PRIMARY}>
            <Save className="h-3.5 w-3.5" />
            Save Visual Prompt
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Visual Prompt?"
        description={`Delete "${deleteTarget?.title ?? ''}" from IndexedDB?`}
        confirmLabel="Delete Prompt"
        destructive
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
