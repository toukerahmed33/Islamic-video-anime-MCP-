import { useMemo, useState } from 'react';
import { Download, Plus, Save, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import {
  COSTUME_VARIATION_TYPES,
  VISUAL_EVIDENCE_LEVELS,
  type CostumeProfileRecord,
  type CostumeVariationEntry,
  type CostumeVariationType,
  type VisualEvidenceLevel,
} from '../../types/models';
import { costumeProfileSchema } from '../../validators/schemas';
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

interface CostumeDesignerPanelProps {
  costumes: CostumeProfileRecord[];
  catalogs: VisualLinkCatalogs;
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

function makeEmptyCostume(): CostumeProfileRecord {
  const now = new Date().toISOString();
  return {
    id: `vcost-${crypto.randomUUID().slice(0, 8)}`,
    name: '',
    periodLabel: 'Abbasid Caliphate',
    region: '',
    socialContext: '',
    material: '',
    fabric: '',
    color: '',
    garmentLayers: '',
    headwear: '',
    footwear: '',
    accessories: '',
    constructionDetails: '',
    supportingEvidence: '',
    uncertaintyNotes: '',
    variations: COSTUME_VARIATION_TYPES.map((context) => ({ context, description: '' })),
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

function mergeVariations(existing: CostumeVariationEntry[]): CostumeVariationEntry[] {
  const byCtx = new Map(existing.map((v) => [v.context, v.description]));
  return COSTUME_VARIATION_TYPES.map((context) => ({
    context,
    description: byCtx.get(context) ?? '',
  }));
}

export function CostumeDesignerPanel({
  costumes,
  catalogs,
  onDataChanged,
  notify,
}: CostumeDesignerPanelProps) {
  const [selectedId, setSelectedId] = useState(costumes[0]?.id ?? '');
  const [draft, setDraft] = useState<CostumeProfileRecord>(() =>
    costumes[0]
      ? { ...structuredClone(costumes[0]), variations: mergeVariations(costumes[0].variations) }
      : makeEmptyCostume()
  );
  const [isNew, setIsNew] = useState(costumes.length === 0);
  const [errors, setErrors] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<CostumeProfileRecord | null>(null);

  const selectCostume = (c: CostumeProfileRecord) => {
    setSelectedId(c.id);
    setDraft({ ...structuredClone(c), variations: mergeVariations(c.variations) });
    setIsNew(false);
    setErrors([]);
  };

  const startNew = () => {
    setSelectedId('');
    setDraft(makeEmptyCostume());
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
        textToScan: `${draft.name} ${draft.material} ${draft.fabric} ${draft.garmentLayers} ${draft.headwear} ${draft.footwear} ${draft.accessories} ${draft.variations.map((v) => v.description).join(' ')}`,
      }),
    [draft]
  );

  const updateVariation = (context: CostumeVariationType, description: string) => {
    setDraft({
      ...draft,
      variations: draft.variations.map((v) => (v.context === context ? { ...v, description } : v)),
    });
  };

  const handleSave = async () => {
    const candidate: CostumeProfileRecord = {
      ...draft,
      variations: draft.variations.filter((v) => v.description.trim().length > 0),
      periodId: draft.links.periodId || draft.periodId,
      updatedAt: new Date().toISOString(),
    };
    const parsed = costumeProfileSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
      return;
    }
    await db.costumeProfiles.put(parsed.data);
    setErrors([]);
    setSelectedId(parsed.data.id);
    setIsNew(false);
    setDraft({ ...parsed.data, variations: mergeVariations(parsed.data.variations) });
    onDataChanged();
    notify('success', `Saved costume "${parsed.data.name}".`);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await db.costumeProfiles.delete(deleteTarget.id);
    setDeleteTarget(null);
    onDataChanged();
    const remaining = costumes.filter((c) => c.id !== deleteTarget.id);
    if (remaining[0]) selectCostume(remaining[0]);
    else startNew();
    notify('success', `Deleted costume "${deleteTarget.name}".`);
  };

  const exportMarkdown = () => {
    const lines = [
      `# Costume Specification: ${draft.name}`,
      '',
      `- **Period**: ${draft.periodLabel}`,
      `- **Region**: ${draft.region}`,
      `- **Social Context**: ${draft.socialContext}`,
      `- **Evidence Level**: ${draft.evidenceLevel}`,
      '',
      '## Materials & Layers',
      `- **Material**: ${draft.material}`,
      `- **Fabric**: ${draft.fabric}`,
      `- **Color**: ${draft.color}`,
      `- **Garment Layers**: ${draft.garmentLayers}`,
      `- **Headwear**: ${draft.headwear}`,
      `- **Footwear**: ${draft.footwear}`,
      `- **Accessories**: ${draft.accessories}`,
      `- **Construction Details**: ${draft.constructionDetails}`,
      '',
      '## Variations',
      ...draft.variations
        .filter((v) => v.description.trim())
        .map((v) => `- **${v.context}**: ${v.description}`),
      '',
      '## Supporting Evidence & Uncertainty',
      draft.supportingEvidence || '—',
      '',
      draft.uncertaintyNotes || '—',
    ];
    triggerFileDownload(lines.join('\n'), `costume-${safeDownloadFilename(draft.name)}.md`, 'text/markdown');
    notify('success', 'Exported costume specification (Markdown).');
  };

  const exportJson = () => {
    triggerFileDownload(
      JSON.stringify(draft, null, 2),
      `costume-${safeDownloadFilename(draft.name)}.json`,
      'application/json'
    );
    notify('success', 'Exported costume specification (JSON).');
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr]">
      <div className="rounded-lg border border-border-subtle bg-surface p-3 space-y-3 h-fit">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-sand-primary">Costumes ({costumes.length})</h2>
          <button type="button" onClick={startNew} className={BTN_SECONDARY}>
            <Plus className="h-3.5 w-3.5" />
            New
          </button>
        </div>
        <div className="space-y-1.5 max-h-[60vh] overflow-y-auto studio-scroll">
          {costumes.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => selectCostume(c)}
              className={`w-full rounded-md border px-3 py-2 text-left transition-colors ${
                !isNew && selectedId === c.id
                  ? 'border-gold/60 bg-gold-soft'
                  : 'border-border-subtle bg-[#12120f] hover:bg-surface-hover'
              }`}
            >
              <div className="text-xs font-medium text-sand-primary truncate">{c.name}</div>
              <div className="mt-0.5 flex items-center justify-between text-[11px] text-sand-muted">
                <span className="truncate">{c.periodLabel}</span>
                {c.completedSpec && <span className="text-teal-text">Complete</span>}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-5 min-w-0">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border-subtle pb-4">
          <div>
            <h2 className="text-lg font-semibold text-sand-primary">
              {isNew ? 'New Costume Profile' : draft.name || 'Costume Designer'}
            </h2>
            <div className="mt-1">
              <VisualEvidenceBadge level={draft.evidenceLevel} />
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

        <p className="text-xs text-sand-muted">
          Do not assume modern clothing existed in historical periods. Specify natural textiles, weaves, and period construction.
        </p>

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
            <label className={LABEL_CLASS}>Costume Name</label>
            <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Social Context</label>
            <input value={draft.socialContext} onChange={(e) => setDraft({ ...draft, socialContext: e.target.value })} placeholder="e.g. Urban artisan, rural farmer" className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Period</label>
            <input value={draft.periodLabel} onChange={(e) => setDraft({ ...draft, periodLabel: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Region</label>
            <input value={draft.region} onChange={(e) => setDraft({ ...draft, region: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Evidence Level</label>
            <select value={draft.evidenceLevel} onChange={(e) => setDraft({ ...draft, evidenceLevel: e.target.value as VisualEvidenceLevel })} className={INPUT_CLASS}>
              {VISUAL_EVIDENCE_LEVELS.map((ev) => (
                <option key={ev} value={ev}>{ev}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Color Palette</label>
            <input value={draft.color} onChange={(e) => setDraft({ ...draft, color: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Material</label>
            <input value={draft.material} onChange={(e) => setDraft({ ...draft, material: e.target.value })} placeholder="Linen, cotton, wool, vegetable-tanned leather" className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Fabric & Weave</label>
            <input value={draft.fabric} onChange={(e) => setDraft({ ...draft, fabric: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Garment Layers</label>
            <input value={draft.garmentLayers} onChange={(e) => setDraft({ ...draft, garmentLayers: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Headwear</label>
            <input value={draft.headwear} onChange={(e) => setDraft({ ...draft, headwear: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Footwear</label>
            <input value={draft.footwear} onChange={(e) => setDraft({ ...draft, footwear: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Accessories</label>
            <input value={draft.accessories} onChange={(e) => setDraft({ ...draft, accessories: e.target.value })} className={INPUT_CLASS} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>Construction Details</label>
            <textarea value={draft.constructionDetails} onChange={(e) => setDraft({ ...draft, constructionDetails: e.target.value })} className={TEXTAREA_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Supporting Historical Evidence</label>
            <textarea value={draft.supportingEvidence} onChange={(e) => setDraft({ ...draft, supportingEvidence: e.target.value })} className={TEXTAREA_CLASS} />
          </div>
        </div>

        <div>
          <label className={LABEL_CLASS}>Uncertainty Notes</label>
          <textarea value={draft.uncertaintyNotes} onChange={(e) => setDraft({ ...draft, uncertaintyNotes: e.target.value })} className={TEXTAREA_CLASS} />
        </div>

        <div className="space-y-3 border-t border-border-subtle pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gold">Context Variations</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {draft.variations.map((v) => (
              <div key={v.context}>
                <label className={LABEL_CLASS}>{v.context}</label>
                <textarea
                  value={v.description}
                  onChange={(e) => updateVariation(v.context, e.target.value)}
                  placeholder={`Describe ${v.context.toLowerCase()} adaptation…`}
                  className={TEXTAREA_CLASS}
                />
              </div>
            ))}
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
            Save Costume Profile
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Costume Profile?"
        description={`Delete "${deleteTarget?.name ?? ''}" from IndexedDB?`}
        confirmLabel="Delete Costume"
        destructive
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
