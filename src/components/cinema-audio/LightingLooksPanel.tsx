import { useEffect, useState } from 'react';
import { Plus, Save, Sun, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import {
  LIGHTING_TYPES,
  type CinematicLookRecord,
  type LightingPlanRecord,
  type ProductionProjectRecord,
  type ProductionSceneRecord,
  type ShotRecord,
} from '../../types/models';
import { cinematicLookSchema, lightingPlanSchema } from '../../validators/schemas';

interface LightingLooksPanelProps {
  project: ProductionProjectRecord;
  scenes: ProductionSceneRecord[];
  shots: ShotRecord[];
  lightingPlans: LightingPlanRecord[];
  cinematicLooks: CinematicLookRecord[];
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function LightingLooksPanel({
  project,
  scenes,
  shots,
  lightingPlans,
  cinematicLooks,
  onDataChanged,
  notify,
}: LightingLooksPanelProps) {
  const [subMode, setSubMode] = useState<'lighting' | 'looks'>('lighting');
  const [selectedLightId, setSelectedLightId] = useState(lightingPlans[0]?.id ?? '');
  const [lightDraft, setLightDraft] = useState<LightingPlanRecord | null>(lightingPlans[0] ?? null);
  const [selectedLookId, setSelectedLookId] = useState(cinematicLooks[0]?.id ?? '');
  const [lookDraft, setLookDraft] = useState<CinematicLookRecord | null>(cinematicLooks[0] ?? null);

  useEffect(() => {
    const found = lightingPlans.find((l) => l.id === selectedLightId) ?? lightingPlans[0] ?? null;
    if (found && found.id !== lightDraft?.id) {
      setSelectedLightId(found.id);
      setLightDraft({ ...found });
    } else if (!found) {
      setLightDraft(null);
    }
  }, [lightingPlans, selectedLightId, lightDraft?.id]);

  useEffect(() => {
    const found = cinematicLooks.find((l) => l.id === selectedLookId) ?? cinematicLooks[0] ?? null;
    if (found && found.id !== lookDraft?.id) {
      setSelectedLookId(found.id);
      setLookDraft({ ...found });
    }
  }, [cinematicLooks, selectedLookId, lookDraft?.id]);

  const handleNewLight = async () => {
    const scene = scenes[0];
    if (!scene) {
      notify('error', 'Create at least one scene in Scene Builder first.');
      return;
    }
    const now = new Date().toISOString();
    const record: LightingPlanRecord = {
      id: `light-${Date.now()}`,
      projectId: project.id,
      sceneId: scene.id,
      title: `New Lighting Setup ${lightingPlans.length + 1}`,
      lightingType: 'Golden hour',
      lookPresetId: cinematicLooks[0]?.id,
      keyLight: '',
      fillLight: '',
      backlight: '',
      lightDirection: '',
      lightIntensity: '',
      colorTemperature: '',
      shadowCharacteristics: '',
      ambientLight: '',
      atmosphere: '',
      notes: '',
      createdAt: now,
      updatedAt: now,
    };
    await db.lightingPlans.put(record);
    setSelectedLightId(record.id);
    setLightDraft({ ...record });
    onDataChanged();
    notify('success', 'Created new lighting setup.');
  };

  const handleSaveLight = async () => {
    if (!lightDraft) return;
    const updated: LightingPlanRecord = { ...lightDraft, updatedAt: new Date().toISOString() };
    const parsed = lightingPlanSchema.safeParse(updated);
    if (!parsed.success) {
      notify('error', parsed.error.issues[0]?.message ?? 'Invalid lighting plan.');
      return;
    }
    await db.lightingPlans.put(parsed.data);
    setLightDraft(parsed.data);
    onDataChanged();
    notify('success', `Saved lighting setup "${parsed.data.title}".`);
  };

  const handleDeleteLight = async (id: string) => {
    await db.lightingPlans.delete(id);
    setSelectedLightId('');
    setLightDraft(null);
    onDataChanged();
    notify('info', 'Deleted lighting setup.');
  };

  const handleNewLook = async () => {
    const now = new Date().toISOString();
    const record: CinematicLookRecord = {
      id: `look-${Date.now()}`,
      name: 'Custom Cinematic Look',
      description: 'Editable visual atmosphere and contrast guidance.',
      paletteBias: 'Restrained natural hues.',
      contrastStyle: 'Balanced mid-tone contrast.',
      grainOrTexture: 'Subtle organic texture.',
      lightingGuidance: 'Motivated historical light sources.',
      cameraGuidance: 'Steady observational framing.',
      isBuiltIn: false,
      createdAt: now,
      updatedAt: now,
    };
    await db.cinematicLooks.put(record);
    setSelectedLookId(record.id);
    setLookDraft({ ...record });
    onDataChanged();
    notify('success', 'Created custom cinematic look preset.');
  };

  const handleSaveLook = async () => {
    if (!lookDraft) return;
    const updated: CinematicLookRecord = { ...lookDraft, updatedAt: new Date().toISOString() };
    const parsed = cinematicLookSchema.safeParse(updated);
    if (!parsed.success) {
      notify('error', parsed.error.issues[0]?.message ?? 'Invalid look preset.');
      return;
    }
    await db.cinematicLooks.put(parsed.data);
    setLookDraft(parsed.data);
    onDataChanged();
    notify('success', `Saved cinematic look "${parsed.data.name}".`);
  };

  const handleDeleteLook = async (id: string) => {
    await db.cinematicLooks.delete(id);
    setSelectedLookId('');
    setLookDraft(null);
    onDataChanged();
    notify('info', 'Deleted cinematic look preset.');
  };

  const inputCls = 'w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary';
  const labelCls = 'block text-[11px] font-medium text-sand-muted mb-1';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setSubMode('lighting')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              subMode === 'lighting'
                ? 'bg-gold text-[#14130f]'
                : 'border border-border-subtle bg-surface text-sand-secondary hover:text-sand-primary'
            }`}
          >
            Lighting Setups ({lightingPlans.length})
          </button>
          <button
            type="button"
            onClick={() => setSubMode('looks')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              subMode === 'looks'
                ? 'bg-gold text-[#14130f]'
                : 'border border-border-subtle bg-surface text-sand-secondary hover:text-sand-primary'
            }`}
          >
            Cinematic Look Presets ({cinematicLooks.length})
          </button>
        </div>
        <button
          type="button"
          onClick={() => void (subMode === 'lighting' ? handleNewLight() : handleNewLook())}
          className="inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-sand-primary hover:bg-surface-hover"
        >
          <Plus className="h-3.5 w-3.5 text-gold" />
          {subMode === 'lighting' ? 'New Lighting Setup' : 'New Look Preset'}
        </button>
      </div>

      {subMode === 'lighting' && (
        <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
          <div className="space-y-2 rounded-lg border border-border-subtle bg-surface p-3 h-fit">
            {lightingPlans.length === 0 ? (
              <p className="text-xs text-sand-muted p-1">No lighting plans created yet.</p>
            ) : (
              lightingPlans.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    setSelectedLightId(l.id);
                    setLightDraft({ ...l });
                  }}
                  className={`w-full rounded-md border px-3 py-2 text-left text-xs transition-colors ${
                    lightDraft?.id === l.id
                      ? 'border-gold/60 bg-gold-soft text-sand-primary'
                      : 'border-border-subtle bg-[#12120f] text-sand-secondary hover:text-sand-primary'
                  }`}
                >
                  <div className="font-medium truncate">{l.title}</div>
                  <div className="mt-0.5 text-[11px] text-sand-muted truncate">{l.lightingType}</div>
                </button>
              ))
            )}
          </div>

          {lightDraft && (
            <div className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Sun className="h-4 w-4 text-gold shrink-0" />
                  <h2 className="text-base font-semibold text-sand-primary">{lightDraft.title}</h2>
                </div>
                <button
                  type="button"
                  aria-label="Delete lighting setup"
                  onClick={() => void handleDeleteLight(lightDraft.id)}
                  className="shrink-0 rounded-md border border-danger/40 p-1.5 text-danger hover:bg-danger-soft"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className={labelCls}>Lighting Title</label>
                  <input
                    type="text"
                    value={lightDraft.title}
                    onChange={(e) => setLightDraft({ ...lightDraft, title: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Lighting Type</label>
                  <select
                    value={lightDraft.lightingType}
                    onChange={(e) => setLightDraft({ ...lightDraft, lightingType: e.target.value as LightingPlanRecord['lightingType'] })}
                    className={inputCls}
                  >
                    {LIGHTING_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Linked Scene</label>
                  <select
                    value={lightDraft.sceneId}
                    onChange={(e) => setLightDraft({ ...lightDraft, sceneId: e.target.value, shotId: undefined })}
                    className={inputCls}
                  >
                    {scenes.map((sc) => (
                      <option key={sc.id} value={sc.id}>Scene {sc.sceneNumber}: {sc.title}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Linked Shot (Optional)</label>
                  <select
                    value={lightDraft.shotId ?? ''}
                    onChange={(e) => setLightDraft({ ...lightDraft, shotId: e.target.value || undefined })}
                    className={inputCls}
                  >
                    <option value="">Whole scene</option>
                    {shots
                      .filter((s) => s.sceneId === lightDraft.sceneId)
                      .map((s) => (
                        <option key={s.id} value={s.id}>{s.shotCode}</option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Cinematic Look Preset</label>
                  <select
                    value={lightDraft.lookPresetId ?? ''}
                    onChange={(e) => setLightDraft({ ...lightDraft, lookPresetId: e.target.value || undefined })}
                    className={inputCls}
                  >
                    <option value="">None</option>
                    {cinematicLooks.map((lk) => (
                      <option key={lk.id} value={lk.id}>{lk.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Key Light</label>
                  <input
                    type="text"
                    value={lightDraft.keyLight}
                    onChange={(e) => setLightDraft({ ...lightDraft, keyLight: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Fill Light</label>
                  <input
                    type="text"
                    value={lightDraft.fillLight}
                    onChange={(e) => setLightDraft({ ...lightDraft, fillLight: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Backlight</label>
                  <input
                    type="text"
                    value={lightDraft.backlight}
                    onChange={(e) => setLightDraft({ ...lightDraft, backlight: e.target.value })}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Light Direction</label>
                  <input
                    type="text"
                    value={lightDraft.lightDirection}
                    onChange={(e) => setLightDraft({ ...lightDraft, lightDirection: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Intensity Description</label>
                  <input
                    type="text"
                    value={lightDraft.lightIntensity}
                    onChange={(e) => setLightDraft({ ...lightDraft, lightIntensity: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Color Temperature</label>
                  <input
                    type="text"
                    value={lightDraft.colorTemperature}
                    onChange={(e) => setLightDraft({ ...lightDraft, colorTemperature: e.target.value })}
                    className={inputCls}
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-3">
                  <label className={labelCls}>Shadow Characteristics</label>
                  <input
                    type="text"
                    value={lightDraft.shadowCharacteristics}
                    onChange={(e) => setLightDraft({ ...lightDraft, shadowCharacteristics: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Ambient Light</label>
                  <input
                    type="text"
                    value={lightDraft.ambientLight}
                    onChange={(e) => setLightDraft({ ...lightDraft, ambientLight: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Atmosphere</label>
                  <input
                    type="text"
                    value={lightDraft.atmosphere}
                    onChange={(e) => setLightDraft({ ...lightDraft, atmosphere: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className={labelCls}>Notes</label>
                  <textarea
                    rows={2}
                    value={lightDraft.notes}
                    onChange={(e) => setLightDraft({ ...lightDraft, notes: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleSaveLight()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Lighting Setup
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {subMode === 'looks' && (
        <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
          <div className="space-y-2 rounded-lg border border-border-subtle bg-surface p-3 h-fit">
            {cinematicLooks.map((lk) => (
              <button
                key={lk.id}
                type="button"
                onClick={() => {
                  setSelectedLookId(lk.id);
                  setLookDraft({ ...lk });
                }}
                className={`w-full rounded-md border px-3 py-2 text-left text-xs transition-colors ${
                  lookDraft?.id === lk.id
                    ? 'border-gold/60 bg-gold-soft text-sand-primary'
                    : 'border-border-subtle bg-[#12120f] text-sand-secondary hover:text-sand-primary'
                }`}
              >
                <div className="font-medium truncate">{lk.name}</div>
              </button>
            ))}
          </div>

          {lookDraft && (
            <div className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-base font-semibold text-sand-primary">{lookDraft.name}</h2>
                {!lookDraft.isBuiltIn && (
                  <button
                    type="button"
                    aria-label="Delete look preset"
                    onClick={() => void handleDeleteLook(lookDraft.id)}
                    className="shrink-0 rounded-md border border-danger/40 p-1.5 text-danger hover:bg-danger-soft"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={labelCls}>Look Name</label>
                  <input
                    type="text"
                    value={lookDraft.name}
                    onChange={(e) => setLookDraft({ ...lookDraft, name: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Description</label>
                  <textarea
                    rows={2}
                    value={lookDraft.description}
                    onChange={(e) => setLookDraft({ ...lookDraft, description: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Palette Bias</label>
                  <input
                    type="text"
                    value={lookDraft.paletteBias}
                    onChange={(e) => setLookDraft({ ...lookDraft, paletteBias: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Contrast Style</label>
                  <input
                    type="text"
                    value={lookDraft.contrastStyle}
                    onChange={(e) => setLookDraft({ ...lookDraft, contrastStyle: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Grain / Texture</label>
                  <input
                    type="text"
                    value={lookDraft.grainOrTexture}
                    onChange={(e) => setLookDraft({ ...lookDraft, grainOrTexture: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Lighting Guidance</label>
                  <textarea
                    rows={2}
                    value={lookDraft.lightingGuidance}
                    onChange={(e) => setLookDraft({ ...lookDraft, lightingGuidance: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Camera Guidance</label>
                  <textarea
                    rows={2}
                    value={lookDraft.cameraGuidance}
                    onChange={(e) => setLookDraft({ ...lookDraft, cameraGuidance: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleSaveLook()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Look Preset
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
