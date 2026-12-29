import { useMemo, useState } from 'react';
import { Download, Plus, Save, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import {
  VISUAL_ENVIRONMENT_KINDS,
  VISUAL_EVIDENCE_LEVELS,
  type VisualEnvironmentKind,
  type VisualEnvironmentProfileRecord,
  type VisualEvidenceLevel,
} from '../../types/models';
import { visualEnvironmentProfileSchema } from '../../validators/schemas';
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

interface EnvironmentDesignerPanelProps {
  environments: VisualEnvironmentProfileRecord[];
  catalogs: VisualLinkCatalogs;
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

function makeEmptyEnvironment(): VisualEnvironmentProfileRecord {
  const now = new Date().toISOString();
  return {
    id: `venv-${crypto.randomUUID().slice(0, 8)}`,
    name: '',
    environmentKind: 'City',
    periodLabel: 'Abbasid Caliphate',
    geography: '',
    climate: '',
    terrain: '',
    vegetation: '',
    waterSources: '',
    settlementDensity: '',
    streets: '',
    buildings: '',
    marketActivities: '',
    dailyLife: '',
    timeOfDay: 'Late afternoon golden hour',
    weather: '',
    atmosphere: '',
    evidenceLevel: 'Reasonable reconstruction',
    uncertaintyNotes: '',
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

export function EnvironmentDesignerPanel({
  environments,
  catalogs,
  onDataChanged,
  notify,
}: EnvironmentDesignerPanelProps) {
  const [selectedId, setSelectedId] = useState(environments[0]?.id ?? '');
  const [draft, setDraft] = useState<VisualEnvironmentProfileRecord>(() =>
    environments[0] ? structuredClone(environments[0]) : makeEmptyEnvironment()
  );
  const [isNew, setIsNew] = useState(environments.length === 0);
  const [errors, setErrors] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<VisualEnvironmentProfileRecord | null>(null);

  const selectEnv = (e: VisualEnvironmentProfileRecord) => {
    setSelectedId(e.id);
    setDraft(structuredClone(e));
    setIsNew(false);
    setErrors([]);
  };

  const startNew = () => {
    setSelectedId('');
    setDraft(makeEmptyEnvironment());
    setIsNew(true);
    setErrors([]);
  };

  const warnings = useMemo(
    () =>
      getVisualAccuracyWarnings({
        evidenceLevel: draft.evidenceLevel,
        periodLabel: draft.periodLabel,
        regionOrGeography: draft.geography,
        sourceIds: draft.links.sourceIds,
        textToScan: `${draft.name} ${draft.streets} ${draft.buildings} ${draft.marketActivities} ${draft.dailyLife} ${draft.atmosphere}`,
      }),
    [draft]
  );

  const handleSave = async () => {
    const candidate: VisualEnvironmentProfileRecord = {
      ...draft,
      periodId: draft.links.periodId || draft.periodId,
      updatedAt: new Date().toISOString(),
    };
    const parsed = visualEnvironmentProfileSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
      return;
    }
    await db.environmentProfiles.put(parsed.data);
    setErrors([]);
    setSelectedId(parsed.data.id);
    setIsNew(false);
    setDraft(parsed.data);
    onDataChanged();
    notify('success', `Saved environment "${parsed.data.name}".`);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await db.environmentProfiles.delete(deleteTarget.id);
    setDeleteTarget(null);
    onDataChanged();
    const remaining = environments.filter((e) => e.id !== deleteTarget.id);
    if (remaining[0]) selectEnv(remaining[0]);
    else startNew();
    notify('success', `Deleted "${deleteTarget.name}".`);
  };

  const exportMarkdown = () => {
    const lines = [
      `# Environment Specification: ${draft.name}`,
      '',
      `- **Kind**: ${draft.environmentKind}`,
      `- **Period**: ${draft.periodLabel}`,
      `- **Geography**: ${draft.geography}`,
      `- **Evidence Level**: ${draft.evidenceLevel}`,
      '',
      '## Physical Setting',
      `- **Climate**: ${draft.climate}`,
      `- **Terrain**: ${draft.terrain}`,
      `- **Vegetation**: ${draft.vegetation}`,
      `- **Water Sources**: ${draft.waterSources}`,
      `- **Settlement Density**: ${draft.settlementDensity}`,
      '',
      '## Built Environment & Life',
      `- **Streets**: ${draft.streets}`,
      `- **Buildings**: ${draft.buildings}`,
      `- **Market Activities**: ${draft.marketActivities}`,
      `- **Daily Life**: ${draft.dailyLife}`,
      '',
      '## Atmosphere',
      `- **Time of Day**: ${draft.timeOfDay}`,
      `- **Weather**: ${draft.weather}`,
      `- **Atmosphere**: ${draft.atmosphere}`,
      '',
      '## Uncertainty Notes',
      draft.uncertaintyNotes || '—',
    ];
    triggerFileDownload(lines.join('\n'), `environment-${safeDownloadFilename(draft.name)}.md`, 'text/markdown');
    notify('success', 'Exported environment specification (Markdown).');
  };

  const exportJson = () => {
    triggerFileDownload(
      JSON.stringify(draft, null, 2),
      `environment-${safeDownloadFilename(draft.name)}.json`,
      'application/json'
    );
    notify('success', 'Exported environment specification (JSON).');
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr]">
      <div className="rounded-lg border border-border-subtle bg-surface p-3 space-y-3 h-fit">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-sand-primary">Environments ({environments.length})</h2>
          <button type="button" onClick={startNew} className={BTN_SECONDARY}>
            <Plus className="h-3.5 w-3.5" />
            New
          </button>
        </div>
        <div className="space-y-1.5 max-h-[60vh] overflow-y-auto studio-scroll">
          {environments.map((e) => (
            <button
              key={e.id}
              type="button"
              onClick={() => selectEnv(e)}
              className={`w-full rounded-md border px-3 py-2 text-left transition-colors ${
                !isNew && selectedId === e.id
                  ? 'border-gold/60 bg-gold-soft'
                  : 'border-border-subtle bg-[#12120f] hover:bg-surface-hover'
              }`}
            >
              <div className="text-xs font-medium text-sand-primary truncate">{e.name}</div>
              <div className="mt-0.5 flex items-center justify-between text-[11px] text-sand-muted">
                <span>{e.environmentKind}</span>
                {e.completedSpec && <span className="text-teal-text">Complete</span>}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-5 min-w-0">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border-subtle pb-4">
          <div>
            <h2 className="text-lg font-semibold text-sand-primary">
              {isNew ? 'New Environment Profile' : draft.name || 'Environment Designer'}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <VisualEvidenceBadge level={draft.evidenceLevel} />
              <span className="text-[11px] text-sand-muted">{draft.environmentKind}</span>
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
            <label className={LABEL_CLASS}>Environment Name</label>
            <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Environment Kind</label>
            <select
              value={draft.environmentKind}
              onChange={(e) => setDraft({ ...draft, environmentKind: e.target.value as VisualEnvironmentKind })}
              className={INPUT_CLASS}
            >
              {VISUAL_ENVIRONMENT_KINDS.map((k) => (
                <option key={k} value={k}>{k}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Historical Period</label>
            <input value={draft.periodLabel} onChange={(e) => setDraft({ ...draft, periodLabel: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Geography</label>
            <input value={draft.geography} onChange={(e) => setDraft({ ...draft, geography: e.target.value })} className={INPUT_CLASS} />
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
            <label className={LABEL_CLASS}>Climate</label>
            <input value={draft.climate} onChange={(e) => setDraft({ ...draft, climate: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Terrain</label>
            <input value={draft.terrain} onChange={(e) => setDraft({ ...draft, terrain: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Vegetation</label>
            <input value={draft.vegetation} onChange={(e) => setDraft({ ...draft, vegetation: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Water Sources</label>
            <input value={draft.waterSources} onChange={(e) => setDraft({ ...draft, waterSources: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Settlement Density</label>
            <input value={draft.settlementDensity} onChange={(e) => setDraft({ ...draft, settlementDensity: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Time of Day</label>
            <input value={draft.timeOfDay} onChange={(e) => setDraft({ ...draft, timeOfDay: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Weather</label>
            <input value={draft.weather} onChange={(e) => setDraft({ ...draft, weather: e.target.value })} className={INPUT_CLASS} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>Streets</label>
            <textarea value={draft.streets} onChange={(e) => setDraft({ ...draft, streets: e.target.value })} className={TEXTAREA_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Buildings</label>
            <textarea value={draft.buildings} onChange={(e) => setDraft({ ...draft, buildings: e.target.value })} className={TEXTAREA_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Market Activities</label>
            <textarea value={draft.marketActivities} onChange={(e) => setDraft({ ...draft, marketActivities: e.target.value })} className={TEXTAREA_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Daily Life</label>
            <textarea value={draft.dailyLife} onChange={(e) => setDraft({ ...draft, dailyLife: e.target.value })} className={TEXTAREA_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Atmosphere</label>
            <textarea value={draft.atmosphere} onChange={(e) => setDraft({ ...draft, atmosphere: e.target.value })} className={TEXTAREA_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Uncertainty Notes</label>
            <textarea value={draft.uncertaintyNotes} onChange={(e) => setDraft({ ...draft, uncertaintyNotes: e.target.value })} className={TEXTAREA_CLASS} />
          </div>
        </div>

        <VisualLinksEditor
          links={draft.links}
          catalogs={catalogs}
          excludeEnvironmentId={draft.id}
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
            Save Environment Profile
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Environment Profile?"
        description={`Delete "${deleteTarget?.name ?? ''}" from IndexedDB?`}
        confirmLabel="Delete Environment"
        destructive
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
