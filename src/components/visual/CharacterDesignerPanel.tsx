import { useMemo, useState } from 'react';
import { Download, Plus, Save, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import {
  CHARACTER_HISTORICAL_STATUSES,
  VISUAL_EVIDENCE_LEVELS,
  type CharacterConsistencySheetRecord,
  type CharacterHistoricalStatus,
  type VisualCharacterProfileRecord,
  type VisualEntityLinks,
  type VisualEvidenceLevel,
} from '../../types/models';
import {
  characterConsistencySheetSchema,
  visualCharacterProfileSchema,
} from '../../validators/schemas';
import {
  checkIslamicVisualSafeguard,
  formatCharacterBibleMarkdown,
  getVisualAccuracyWarnings,
} from '../../services/visualProduction';
import { triggerFileDownload } from '../../services/skillMarkdown';
import { ConfirmDialog } from '../ConfirmDialog';
import {
  AccuracyWarningsBox,
  BTN_DANGER,
  BTN_PRIMARY,
  BTN_SECONDARY,
  INPUT_CLASS,
  LABEL_CLASS,
  SafeguardBanner,
  TEXTAREA_CLASS,
  VisualEvidenceBadge,
  VisualLinksEditor,
  safeDownloadFilename,
  type VisualLinkCatalogs,
} from './shared';

interface CharacterDesignerPanelProps {
  characters: VisualCharacterProfileRecord[];
  sheets: CharacterConsistencySheetRecord[];
  catalogs: VisualLinkCatalogs;
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const EMPTY_LINKS: VisualEntityLinks = {
  sourceIds: [],
  claimIds: [],
  relatedCharacterIds: [],
  relatedEnvironmentIds: [],
  costumeIds: [],
};

function makeEmptyCharacter(nextNum: number): VisualCharacterProfileRecord {
  const now = new Date().toISOString();
  return {
    id: `vchar-${crypto.randomUUID().slice(0, 8)}`,
    characterCode: `HIWS-CH-${String(nextNum).padStart(3, '0')}`,
    name: '',
    historicalStatus: 'Historical archetype (composite)',
    portraitEvidenceNote: '',
    periodLabel: 'Abbasid Caliphate',
    region: '',
    ageRange: '',
    role: '',
    personality: '',
    background: '',
    generalAppearance: '',
    facialStructure: '',
    hairAndBeard: '',
    bodyProportions: '',
    distinguishingFeatures: '',
    posture: '',
    expressions: '',
    frontView: '',
    sideView: '',
    backView: '',
    fullBody: '',
    closeUp: '',
    colorPalette: '',
    accessories: '',
    referenceImageUrls: [],
    evidenceLevel: 'Reasonable reconstruction',
    uncertaintyNotes: '',
    links: { ...EMPTY_LINKS },
    completedSpec: false,
    createdAt: now,
    updatedAt: now,
  };
}

function makeEmptySheet(char: VisualCharacterProfileRecord): CharacterConsistencySheetRecord {
  const now = new Date().toISOString();
  return {
    id: `sheet-${crypto.randomUUID().slice(0, 8)}`,
    characterId: char.id,
    title: `${char.name || 'Character'} — Consistency Bible`,
    identitySummary: char.background,
    appearanceRules: char.generalAppearance,
    clothingRules: '',
    colorPalette: char.colorPalette,
    personality: char.personality,
    voiceDescription: '',
    expressions: char.expressions,
    movementCharacteristics: char.posture,
    continuityRules: char.uncertaintyNotes,
    reusableAcrossScenes: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function CharacterDesignerPanel({
  characters,
  sheets,
  catalogs,
  onDataChanged,
  notify,
}: CharacterDesignerPanelProps) {
  const [selectedId, setSelectedId] = useState<string>(characters[0]?.id ?? '');
  const [draft, setDraft] = useState<VisualCharacterProfileRecord>(() =>
    characters[0] ? structuredClone(characters[0]) : makeEmptyCharacter(characters.length + 1)
  );
  const [isNew, setIsNew] = useState(characters.length === 0);
  const [urlsText, setUrlsText] = useState((characters[0]?.referenceImageUrls ?? []).join('\n'));
  const [errors, setErrors] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<VisualCharacterProfileRecord | null>(null);

  const existingSheet = useMemo(
    () => sheets.find((s) => s.characterId === draft.id),
    [sheets, draft.id]
  );
  const [sheetDraft, setSheetDraft] = useState<CharacterConsistencySheetRecord>(() =>
    existingSheet ? structuredClone(existingSheet) : makeEmptySheet(draft)
  );
  const [scenesInput, setScenesInput] = useState(
    (existingSheet?.reusableAcrossScenes ?? []).join(', ')
  );
  const [showBible, setShowBible] = useState(false);

  const selectCharacter = (c: VisualCharacterProfileRecord) => {
    setSelectedId(c.id);
    setDraft(structuredClone(c));
    setUrlsText(c.referenceImageUrls.join('\n'));
    setIsNew(false);
    setErrors([]);
    const match = sheets.find((s) => s.characterId === c.id);
    const nextSheet = match ? structuredClone(match) : makeEmptySheet(c);
    setSheetDraft(nextSheet);
    setScenesInput(nextSheet.reusableAcrossScenes.join(', '));
  };

  const startNew = () => {
    const fresh = makeEmptyCharacter(characters.length + 1);
    setSelectedId('');
    setDraft(fresh);
    setUrlsText('');
    setIsNew(true);
    setErrors([]);
    setSheetDraft(makeEmptySheet(fresh));
    setScenesInput('');
  };

  const safeguard = useMemo(
    () =>
      checkIslamicVisualSafeguard(
        `${draft.name} ${draft.role} ${draft.background} ${draft.generalAppearance} ${draft.facialStructure}`
      ),
    [draft.name, draft.role, draft.background, draft.generalAppearance, draft.facialStructure]
  );

  const warnings = useMemo(
    () =>
      getVisualAccuracyWarnings({
        evidenceLevel: draft.evidenceLevel,
        periodLabel: draft.periodLabel,
        regionOrGeography: draft.region,
        sourceIds: draft.links.sourceIds,
        hasUncitedPortrait:
          draft.historicalStatus === 'Historical figure (documented)' &&
          !draft.portraitEvidenceNote?.trim(),
        textToScan: `${draft.generalAppearance} ${draft.accessories} ${draft.frontView} ${draft.backView}`,
      }),
    [draft]
  );

  const handleSaveCharacter = async () => {
    if (safeguard.blocked) {
      setErrors([safeguard.message]);
      notify('error', 'Save blocked by Islamic Visual Safeguard.');
      return;
    }

    const parsedUrls = urlsText
      .split('\n')
      .map((u) => u.trim())
      .filter(Boolean);

    const candidate: VisualCharacterProfileRecord = {
      ...draft,
      referenceImageUrls: parsedUrls,
      periodId: draft.links.periodId || draft.periodId,
      updatedAt: new Date().toISOString(),
    };

    const result = visualCharacterProfileSchema.safeParse(candidate);
    if (!result.success) {
      setErrors(result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
      return;
    }

    await db.characterProfiles.put(result.data);
    setErrors([]);
    setSelectedId(result.data.id);
    setIsNew(false);
    setDraft(result.data);
    onDataChanged();
    notify('success', `Saved character "${result.data.name}".`);
  };

  const handleSaveSheet = async () => {
    if (isNew) {
      notify('info', 'Save the character profile first before saving its Consistency Bible.');
      return;
    }
    const sheetCandidate: CharacterConsistencySheetRecord = {
      ...sheetDraft,
      characterId: draft.id,
      reusableAcrossScenes: scenesInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      updatedAt: new Date().toISOString(),
    };
    const parsed = characterConsistencySheetSchema.safeParse(sheetCandidate);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `bible.${i.path.join('.')}: ${i.message}`));
      return;
    }
    await db.characterConsistencySheets.put(parsed.data);
    setErrors([]);
    setSheetDraft(parsed.data);
    onDataChanged();
    notify('success', 'Saved Character Consistency Bible.');
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await db.characterProfiles.delete(deleteTarget.id);
    const relatedSheets = sheets.filter((s) => s.characterId === deleteTarget.id);
    await db.characterConsistencySheets.bulkDelete(relatedSheets.map((s) => s.id));
    setDeleteTarget(null);
    onDataChanged();
    const remaining = characters.filter((c) => c.id !== deleteTarget.id);
    if (remaining[0]) selectCharacter(remaining[0]);
    else startNew();
    notify('success', `Deleted character "${deleteTarget.name}".`);
  };

  const linkedCostumes = catalogs.costumes.filter((c) => (draft.links.costumeIds ?? []).includes(c.id));

  const exportBibleMd = () => {
    const md = formatCharacterBibleMarkdown(draft, existingSheet ?? sheetDraft, linkedCostumes);
    triggerFileDownload(md, `character-bible-${safeDownloadFilename(draft.name)}.md`, 'text/markdown');
    notify('success', 'Exported Character Bible (Markdown).');
  };

  const exportBibleJson = () => {
    triggerFileDownload(
      JSON.stringify({ character: draft, consistencySheet: existingSheet ?? sheetDraft, linkedCostumes }, null, 2),
      `character-bible-${safeDownloadFilename(draft.name)}.json`,
      'application/json'
    );
    notify('success', 'Exported Character Bible (JSON).');
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr]">
      {/* List Sidebar */}
      <div className="rounded-lg border border-border-subtle bg-surface p-3 space-y-3 h-fit">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-sand-primary">Characters ({characters.length})</h2>
          <button type="button" onClick={startNew} className={BTN_SECONDARY}>
            <Plus className="h-3.5 w-3.5" />
            New
          </button>
        </div>
        <div className="space-y-1.5 max-h-[60vh] overflow-y-auto studio-scroll">
          {characters.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => selectCharacter(c)}
              className={`w-full rounded-md border px-3 py-2 text-left transition-colors ${
                !isNew && selectedId === c.id
                  ? 'border-gold/60 bg-gold-soft'
                  : 'border-border-subtle bg-[#12120f] hover:bg-surface-hover'
              }`}
            >
              <div className="text-xs font-medium text-sand-primary truncate">{c.name}</div>
              <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-sand-muted">
                <span className="font-mono">{c.characterCode}</span>
                {c.completedSpec && <span className="text-teal-text">Complete</span>}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Editor Area */}
      <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-5 min-w-0">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border-subtle pb-4">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-sand-primary">
              {isNew ? 'New Historical Character' : draft.name || 'Character Designer'}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <VisualEvidenceBadge level={draft.evidenceLevel} />
              <span className="text-[11px] text-sand-muted font-mono">{draft.characterCode}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowBible((v) => !v)}
              className={BTN_SECONDARY}
            >
              {showBible ? 'Character Profile' : 'Character Bible'}
            </button>
            <button type="button" onClick={exportBibleMd} className={BTN_SECONDARY}>
              <Download className="h-3.5 w-3.5" />
              MD
            </button>
            <button type="button" onClick={exportBibleJson} className={BTN_SECONDARY}>
              JSON
            </button>
            {!isNew && (
              <button type="button" onClick={() => setDeleteTarget(draft)} className={BTN_DANGER}>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <SafeguardBanner result={safeguard} />
        <AccuracyWarningsBox warnings={warnings} />

        {errors.length > 0 && (
          <div className="rounded-md border border-danger/50 bg-danger-soft p-3 text-xs text-danger space-y-1">
            {errors.map((e, i) => (
              <div key={i}>{e}</div>
            ))}
          </div>
        )}

        {!showBible ? (
          <div className="space-y-5">
            {/* Basic Info */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gold">Basic Information</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className={LABEL_CLASS}>Character ID</label>
                  <input
                    value={draft.characterCode}
                    onChange={(e) => setDraft({ ...draft, characterCode: e.target.value })}
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={LABEL_CLASS}>Character Name</label>
                  <input
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    placeholder="e.g. Anonymous Cordoban Merchant"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className={LABEL_CLASS}>Historical / Fictional Status</label>
                  <select
                    value={draft.historicalStatus}
                    onChange={(e) =>
                      setDraft({ ...draft, historicalStatus: e.target.value as CharacterHistoricalStatus })
                    }
                    className={INPUT_CLASS}
                  >
                    {CHARACTER_HISTORICAL_STATUSES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Historical Period</label>
                  <input
                    value={draft.periodLabel}
                    onChange={(e) => setDraft({ ...draft, periodLabel: e.target.value })}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Region</label>
                  <input
                    value={draft.region}
                    onChange={(e) => setDraft({ ...draft, region: e.target.value })}
                    placeholder="e.g. Baghdad, Iraq"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className={LABEL_CLASS}>Age Range</label>
                  <input
                    value={draft.ageRange}
                    onChange={(e) => setDraft({ ...draft, ageRange: e.target.value })}
                    placeholder="e.g. 30–40"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Character Role</label>
                  <input
                    value={draft.role}
                    onChange={(e) => setDraft({ ...draft, role: e.target.value })}
                    placeholder="e.g. Manuscript copyist"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Evidence Level</label>
                  <select
                    value={draft.evidenceLevel}
                    onChange={(e) =>
                      setDraft({ ...draft, evidenceLevel: e.target.value as VisualEvidenceLevel })
                    }
                    className={INPUT_CLASS}
                  >
                    {VISUAL_EVIDENCE_LEVELS.map((ev) => (
                      <option key={ev} value={ev}>{ev}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>Personality</label>
                  <textarea value={draft.personality} onChange={(e) => setDraft({ ...draft, personality: e.target.value })} className={TEXTAREA_CLASS} />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Background</label>
                  <textarea value={draft.background} onChange={(e) => setDraft({ ...draft, background: e.target.value })} className={TEXTAREA_CLASS} />
                </div>
              </div>

              <div>
                <label className={LABEL_CLASS}>Portrait Evidence vs. Reconstruction Note</label>
                <input
                  value={draft.portraitEvidenceNote ?? ''}
                  onChange={(e) => setDraft({ ...draft, portraitEvidenceNote: e.target.value })}
                  placeholder="Clarify whether verified portrait evidence exists or appearance is artistic reconstruction"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {/* Physical Design */}
            <div className="space-y-3 border-t border-border-subtle pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gold">Physical Design</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>General Appearance</label>
                  <textarea value={draft.generalAppearance} onChange={(e) => setDraft({ ...draft, generalAppearance: e.target.value })} className={TEXTAREA_CLASS} />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Facial Structure</label>
                  <textarea value={draft.facialStructure} onChange={(e) => setDraft({ ...draft, facialStructure: e.target.value })} className={TEXTAREA_CLASS} />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Hair & Beard</label>
                  <input value={draft.hairAndBeard} onChange={(e) => setDraft({ ...draft, hairAndBeard: e.target.value })} className={INPUT_CLASS} />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Body Proportions</label>
                  <input value={draft.bodyProportions} onChange={(e) => setDraft({ ...draft, bodyProportions: e.target.value })} className={INPUT_CLASS} />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Distinguishing Features</label>
                  <input value={draft.distinguishingFeatures} onChange={(e) => setDraft({ ...draft, distinguishingFeatures: e.target.value })} className={INPUT_CLASS} />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Posture</label>
                  <input value={draft.posture} onChange={(e) => setDraft({ ...draft, posture: e.target.value })} className={INPUT_CLASS} />
                </div>
              </div>
              <div>
                <label className={LABEL_CLASS}>Expressions</label>
                <input value={draft.expressions} onChange={(e) => setDraft({ ...draft, expressions: e.target.value })} className={INPUT_CLASS} />
              </div>
            </div>

            {/* Visual Consistency Turnaround */}
            <div className="space-y-3 border-t border-border-subtle pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gold">
                Visual Consistency & Turnaround Sheet
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>Front View Description</label>
                  <textarea value={draft.frontView} onChange={(e) => setDraft({ ...draft, frontView: e.target.value })} className={TEXTAREA_CLASS} />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Side View Description</label>
                  <textarea value={draft.sideView} onChange={(e) => setDraft({ ...draft, sideView: e.target.value })} className={TEXTAREA_CLASS} />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Back View Description</label>
                  <textarea value={draft.backView} onChange={(e) => setDraft({ ...draft, backView: e.target.value })} className={TEXTAREA_CLASS} />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Full-Body Description</label>
                  <textarea value={draft.fullBody} onChange={(e) => setDraft({ ...draft, fullBody: e.target.value })} className={TEXTAREA_CLASS} />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Close-Up Description</label>
                  <textarea value={draft.closeUp} onChange={(e) => setDraft({ ...draft, closeUp: e.target.value })} className={TEXTAREA_CLASS} />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Reference Image URLs (optional, one per line, http/https only)</label>
                  <textarea value={urlsText} onChange={(e) => setUrlsText(e.target.value)} placeholder="https://..." className={TEXTAREA_CLASS} />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>Character Color Palette</label>
                  <input value={draft.colorPalette} onChange={(e) => setDraft({ ...draft, colorPalette: e.target.value })} className={INPUT_CLASS} />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Accessories</label>
                  <input value={draft.accessories} onChange={(e) => setDraft({ ...draft, accessories: e.target.value })} className={INPUT_CLASS} />
                </div>
              </div>
              <div>
                <label className={LABEL_CLASS}>Uncertainty Notes</label>
                <textarea value={draft.uncertaintyNotes} onChange={(e) => setDraft({ ...draft, uncertaintyNotes: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
            </div>

            <VisualLinksEditor
              links={draft.links}
              catalogs={catalogs}
              includeCostumes
              excludeCharacterId={draft.id}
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
              <button type="button" onClick={() => void handleSaveCharacter()} disabled={safeguard.blocked} className={BTN_PRIMARY}>
                <Save className="h-3.5 w-3.5" />
                Save Character Profile
              </button>
            </div>
          </div>
        ) : (
          /* Reusable Character Consistency Bible */
          <div className="space-y-4">
            <p className="text-xs text-sand-secondary">
              Reusable continuity bible shared across multiple scenes and projects.
            </p>
            <div>
              <label className={LABEL_CLASS}>Bible Title</label>
              <input value={sheetDraft.title} onChange={(e) => setSheetDraft({ ...sheetDraft, title: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Identity Summary</label>
                <textarea value={sheetDraft.identitySummary} onChange={(e) => setSheetDraft({ ...sheetDraft, identitySummary: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Appearance Continuity Rules</label>
                <textarea value={sheetDraft.appearanceRules} onChange={(e) => setSheetDraft({ ...sheetDraft, appearanceRules: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Clothing Continuity Rules</label>
                <textarea value={sheetDraft.clothingRules} onChange={(e) => setSheetDraft({ ...sheetDraft, clothingRules: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Color Palette</label>
                <textarea value={sheetDraft.colorPalette} onChange={(e) => setSheetDraft({ ...sheetDraft, colorPalette: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Personality</label>
                <textarea value={sheetDraft.personality} onChange={(e) => setSheetDraft({ ...sheetDraft, personality: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Voice Description</label>
                <textarea value={sheetDraft.voiceDescription} onChange={(e) => setSheetDraft({ ...sheetDraft, voiceDescription: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Expressions</label>
                <textarea value={sheetDraft.expressions} onChange={(e) => setSheetDraft({ ...sheetDraft, expressions: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Movement Characteristics</label>
                <textarea value={sheetDraft.movementCharacteristics} onChange={(e) => setSheetDraft({ ...sheetDraft, movementCharacteristics: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
            </div>
            <div>
              <label className={LABEL_CLASS}>Continuity Rules & Prohibitions</label>
              <textarea value={sheetDraft.continuityRules} onChange={(e) => setSheetDraft({ ...sheetDraft, continuityRules: e.target.value })} className={TEXTAREA_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Reusable Across Scenes / Projects (comma-separated)</label>
              <input value={scenesInput} onChange={(e) => setScenesInput(e.target.value)} placeholder="Karkh Stall, Courtyard Dialogue, Canal Walk" className={INPUT_CLASS} />
            </div>
            <div className="flex justify-end gap-2 border-t border-border-subtle pt-4">
              <button type="button" onClick={() => void handleSaveSheet()} className={BTN_PRIMARY}>
                <Save className="h-3.5 w-3.5" />
                Save Character Bible
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Character Profile?"
        description={`This deletes "${deleteTarget?.name ?? ''}" and its linked Consistency Bible from IndexedDB.`}
        confirmLabel="Delete Character"
        destructive
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
