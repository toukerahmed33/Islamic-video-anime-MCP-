import { useMemo, useState } from 'react';
import { Download, Plus, Save, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import {
  ARCHITECTURE_BUILDING_TYPES,
  VISUAL_EVIDENCE_LEVELS,
  type ArchitectureBuildingType,
  type ArchitectureProfileRecord,
  type VisualEvidenceLevel,
} from '../../types/models';
import { architectureProfileSchema } from '../../validators/schemas';
import { getVisualAccuracyWarnings } from '../../services/visualProduction';
import { triggerFileDownload } from '../../services/skillMarkdown';
import { ConfirmDialog } from '../ConfirmDialog';
import {
  AccuracyWarningsBox,
  BTN_DANGER,
  BTN_PRIMARY,
  BTN_SECONDARY,
  INPUT_CLASS,
  LABEL_CLASS,
  TEXTAREA_CLASS,
  VisualEvidenceBadge,
  VisualLinksEditor,
  safeDownloadFilename,
  type VisualLinkCatalogs,
} from './shared';

interface ArchitectureDesignerPanelProps {
  architecture: ArchitectureProfileRecord[];
  catalogs: VisualLinkCatalogs;
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

function makeEmptyArchitecture(): ArchitectureProfileRecord {
  const now = new Date().toISOString();
  return {
    id: `varch-${crypto.randomUUID().slice(0, 8)}`,
    name: '',
    buildingType: 'Residential buildings',
    periodLabel: 'Abbasid Caliphate',
    region: '',
    materials: '',
    structuralFeatures: '',
    roofDesign: '',
    doorsAndWindows: '',
    interiorLayout: '',
    decorativeElements: '',
    lighting: '',
    historicalEvidence: '',
    reconstructionNotes: '',
    evidenceLevel: 'Reasonable reconstruction',
    links: {
      sourceIds: [],
      claimIds: [],
      relatedCharacterIds: [],
      relatedEnvironmentIds: [],
    },
    completedSpec: false,
    createdAt: now,
    updatedAt: now,
  };
}

export function ArchitectureDesignerPanel({
  architecture,
  catalogs,
  onDataChanged,
  notify,
}: ArchitectureDesignerPanelProps) {
  const [selectedId, setSelectedId] = useState(architecture[0]?.id ?? '');
  const [draft, setDraft] = useState<ArchitectureProfileRecord>(() =>
    architecture[0] ? structuredClone(architecture[0]) : makeEmptyArchitecture()
  );
  const [isNew, setIsNew] = useState(architecture.length === 0);
  const [errors, setErrors] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<ArchitectureProfileRecord | null>(null);

  const selectArch = (a: ArchitectureProfileRecord) => {
    setSelectedId(a.id);
    setDraft(structuredClone(a));
    setIsNew(false);
    setErrors([]);
  };

  const startNew = () => {
    setSelectedId('');
    setDraft(makeEmptyArchitecture());
    setIsNew(true);
    setErrors([]);
  };

  const warnings = useMemo(
    () =>
      getVisualAccuracyWarnings({
        evidenceLevel: draft.evidenceLevel,
        periodLabel: draft.periodLabel,
        regionOrGeography: draft.region,
        sourceIds: draft.links.sourceIds,
        textToScan: `${draft.name} ${draft.materials} ${draft.structuralFeatures} ${draft.roofDesign} ${draft.doorsAndWindows} ${draft.decorativeElements} ${draft.lighting}`,
      }),
    [draft]
  );

  const handleSave = async () => {
    const candidate: ArchitectureProfileRecord = {
      ...draft,
      periodId: draft.links.periodId || draft.periodId,
      updatedAt: new Date().toISOString(),
    };
    const parsed = architectureProfileSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
      return;
    }
    await db.architectureProfiles.put(parsed.data);
    setErrors([]);
    setSelectedId(parsed.data.id);
    setIsNew(false);
    setDraft(parsed.data);
    onDataChanged();
    notify('success', `Saved architecture profile "${parsed.data.name}".`);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await db.architectureProfiles.delete(deleteTarget.id);
    setDeleteTarget(null);
    onDataChanged();
    const remaining = architecture.filter((a) => a.id !== deleteTarget.id);
    if (remaining[0]) selectArch(remaining[0]);
    else startNew();
    notify('success', `Deleted "${deleteTarget.name}".`);
  };

  const exportMarkdown = () => {
    const lines = [
      `# Architecture Specification: ${draft.name}`,
      '',
      `- **Building Type**: ${draft.buildingType}`,
      `- **Period**: ${draft.periodLabel}`,
      `- **Region**: ${draft.region}`,
      `- **Evidence Level**: ${draft.evidenceLevel}`,
      '',
      '## Design Details',
      `- **Materials**: ${draft.materials}`,
      `- **Structural Features**: ${draft.structuralFeatures}`,
      `- **Roof Design**: ${draft.roofDesign}`,
      `- **Doors & Windows**: ${draft.doorsAndWindows}`,
      `- **Interior Layout**: ${draft.interiorLayout}`,
      `- **Decorative Elements**: ${draft.decorativeElements}`,
      `- **Lighting**: ${draft.lighting}`,
      '',
      '## Historical Evidence & Reconstruction Notes',
      draft.historicalEvidence || '—',
      '',
      draft.reconstructionNotes || '—',
    ];
    triggerFileDownload(lines.join('\n'), `architecture-${safeDownloadFilename(draft.name)}.md`, 'text/markdown');
    notify('success', 'Exported architecture specification (Markdown).');
  };

  const exportJson = () => {
    triggerFileDownload(
      JSON.stringify(draft, null, 2),
      `architecture-${safeDownloadFilename(draft.name)}.json`,
      'application/json'
    );
    notify('success', 'Exported architecture specification (JSON).');
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr]">
      <div className="rounded-lg border border-border-subtle bg-surface p-3 space-y-3 h-fit">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-sand-primary">Architecture ({architecture.length})</h2>
          <button type="button" onClick={startNew} className={BTN_SECONDARY}>
            <Plus className="h-3.5 w-3.5" />
            New
          </button>
        </div>
        <div className="space-y-1.5 max-h-[60vh] overflow-y-auto studio-scroll">
          {architecture.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => selectArch(a)}
              className={`w-full rounded-md border px-3 py-2 text-left transition-colors ${
                !isNew && selectedId === a.id
                  ? 'border-gold/60 bg-gold-soft'
                  : 'border-border-subtle bg-[#12120f] hover:bg-surface-hover'
              }`}
            >
              <div className="text-xs font-medium text-sand-primary truncate">{a.name}</div>
              <div className="mt-0.5 flex items-center justify-between text-[11px] text-sand-muted">
                <span className="truncate">{a.buildingType}</span>
                {a.completedSpec && <span className="text-teal-text">Complete</span>}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-5 min-w-0">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border-subtle pb-4">
          <div>
            <h2 className="text-lg font-semibold text-sand-primary">
              {isNew ? 'New Architecture Profile' : draft.name || 'Architecture Designer'}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <VisualEvidenceBadge level={draft.evidenceLevel} />
              <span className="text-[11px] text-sand-muted">{draft.buildingType}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={exportMarkdown} className={BTN_SECONDARY}>
              <Download className="h-3.5 w-3.5" />
              MD
            </button>
            <button type="button" onClick={exportJson} className={BTN_SECONDARY}>
              JSON
            </button>
            {!isNew && (
              <button type="button" onClick={() => setDeleteTarget(draft)} className={BTN_DANGER}>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <AccuracyWarningsBox warnings={warnings} />

        {errors.length > 0 && (
          <div className="rounded-md border border-danger/50 bg-danger-soft p-3 text-xs text-danger space-y-1">
            {errors.map((e, i) => (
              <div key={i}>{e}</div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>Building / Structure Name</label>
            <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Building Type</label>
            <select
              value={draft.buildingType}
              onChange={(e) => setDraft({ ...draft, buildingType: e.target.value as ArchitectureBuildingType })}
              className={INPUT_CLASS}
            >
              {ARCHITECTURE_BUILDING_TYPES.map((bt) => (
                <option key={bt} value={bt}>{bt}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Historical Period</label>
            <input value={draft.periodLabel} onChange={(e) => setDraft({ ...draft, periodLabel: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Region</label>
            <input value={draft.region} onChange={(e) => setDraft({ ...draft, region: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Evidence Level</label>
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
            <label className={LABEL_CLASS}>Lighting</label>
            <input value={draft.lighting} onChange={(e) => setDraft({ ...draft, lighting: e.target.value })} className={INPUT_CLASS} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>Materials</label>
            <textarea value={draft.materials} onChange={(e) => setDraft({ ...draft, materials: e.target.value })} className={TEXTAREA_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Structural Features</label>
            <textarea value={draft.structuralFeatures} onChange={(e) => setDraft({ ...draft, structuralFeatures: e.target.value })} className={TEXTAREA_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Roof Design</label>
            <textarea value={draft.roofDesign} onChange={(e) => setDraft({ ...draft, roofDesign: e.target.value })} className={TEXTAREA_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Doors & Windows</label>
            <textarea value={draft.doorsAndWindows} onChange={(e) => setDraft({ ...draft, doorsAndWindows: e.target.value })} className={TEXTAREA_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Interior Layout</label>
            <textarea value={draft.interiorLayout} onChange={(e) => setDraft({ ...draft, interiorLayout: e.target.value })} className={TEXTAREA_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Decorative Elements</label>
            <textarea value={draft.decorativeElements} onChange={(e) => setDraft({ ...draft, decorativeElements: e.target.value })} className={TEXTAREA_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Historical Evidence</label>
            <textarea value={draft.historicalEvidence} onChange={(e) => setDraft({ ...draft, historicalEvidence: e.target.value })} className={TEXTAREA_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Reconstruction Notes</label>
            <textarea value={draft.reconstructionNotes} onChange={(e) => setDraft({ ...draft, reconstructionNotes: e.target.value })} className={TEXTAREA_CLASS} />
          </div>
        </div>

        <VisualLinksEditor
          links={draft.links}
          catalogs={catalogs}
          onChange={(next) => setDraft({ ...draft, links: next })}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
          <label className="flex items-center gap-2 text-xs text-sand-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={draft.completedSpec}
              onChange={(e) => setDraft({ ...draft, completedSpec: e.target.checked })}
              className="accent-[#c9a255]"
            />
            Mark design specification complete
          </label>
          <button type="button" onClick={() => void handleSave()} className={BTN_PRIMARY}>
            <Save className="h-3.5 w-3.5" />
            Save Architecture Profile
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Architecture Profile?"
        description={`Delete "${deleteTarget?.name ?? ''}" from IndexedDB?`}
        confirmLabel="Delete Architecture"
        destructive
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
