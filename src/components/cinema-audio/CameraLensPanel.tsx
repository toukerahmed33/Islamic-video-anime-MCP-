import { useEffect, useState } from 'react';
import { Camera, Plus, Save, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import {
  ASPECT_RATIOS,
  CAMERA_ANGLES,
  CAMERA_MOVEMENTS,
  SHOT_TYPES,
  type CameraPlanRecord,
  type LensPresetRecord,
  type ProductionProjectRecord,
  type ProductionSceneRecord,
  type ShotRecord,
} from '../../types/models';
import { cameraPlanSchema, lensPresetSchema } from '../../validators/schemas';

interface CameraLensPanelProps {
  project: ProductionProjectRecord;
  scenes: ProductionSceneRecord[];
  shots: ShotRecord[];
  cameraPlans: CameraPlanRecord[];
  lensPresets: LensPresetRecord[];
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function CameraLensPanel({
  project,
  scenes,
  shots,
  cameraPlans,
  lensPresets,
  onDataChanged,
  notify,
}: CameraLensPanelProps) {
  const [subMode, setSubMode] = useState<'camera' | 'lenses'>('camera');
  const [selectedCamId, setSelectedCamId] = useState(cameraPlans[0]?.id ?? '');
  const [camDraft, setCamDraft] = useState<CameraPlanRecord | null>(cameraPlans[0] ?? null);
  const [selectedLensId, setSelectedLensId] = useState(lensPresets[0]?.id ?? '');
  const [lensDraft, setLensDraft] = useState<LensPresetRecord | null>(lensPresets[0] ?? null);

  useEffect(() => {
    const found = cameraPlans.find((c) => c.id === selectedCamId) ?? cameraPlans[0] ?? null;
    if (found && found.id !== camDraft?.id) {
      setSelectedCamId(found.id);
      setCamDraft({ ...found });
    } else if (!found) {
      setCamDraft(null);
    }
  }, [cameraPlans, selectedCamId, camDraft?.id]);

  useEffect(() => {
    const found = lensPresets.find((l) => l.id === selectedLensId) ?? lensPresets[0] ?? null;
    if (found && found.id !== lensDraft?.id) {
      setSelectedLensId(found.id);
      setLensDraft({ ...found });
    }
  }, [lensPresets, selectedLensId, lensDraft?.id]);

  const handleNewCamera = async () => {
    const scene = scenes[0];
    if (!scene) {
      notify('error', 'Create at least one scene in Scene Builder first.');
      return;
    }
    const now = new Date().toISOString();
    const record: CameraPlanRecord = {
      id: `cam-${Date.now()}`,
      projectId: project.id,
      sceneId: scene.id,
      shotId: shots.find((s) => s.sceneId === scene.id)?.id,
      title: `New Camera Plan ${cameraPlans.length + 1}`,
      lensPresetId: lensPresets.find((l) => l.focalLengthMm === 35)?.id ?? lensPresets[0]?.id,
      cameraPosition: '',
      cameraHeight: 'Eye height',
      cameraDistance: 'Medium',
      cameraAngle: 'Eye-level',
      shotSize: 'Medium shot',
      cameraMovement: 'Static',
      subjectMovement: '',
      cameraDirection: '',
      focusPoint: '',
      depthOfField: 'Moderate natural focus',
      composition: '',
      frameRate: project.frameRate || '24 fps',
      shutterStyle: '180° natural motion blur',
      aspectRatio: project.aspectRatio,
      notes: '',
      createdAt: now,
      updatedAt: now,
    };
    await db.cameraPlans.put(record);
    setSelectedCamId(record.id);
    setCamDraft({ ...record });
    onDataChanged();
    notify('success', 'Created new camera plan.');
  };

  const handleSaveCamera = async () => {
    if (!camDraft) return;
    const updated: CameraPlanRecord = { ...camDraft, updatedAt: new Date().toISOString() };
    const parsed = cameraPlanSchema.safeParse(updated);
    if (!parsed.success) {
      notify('error', parsed.error.issues[0]?.message ?? 'Invalid camera plan fields.');
      return;
    }
    await db.cameraPlans.put(parsed.data);
    setCamDraft(parsed.data);
    onDataChanged();
    notify('success', `Saved camera plan "${parsed.data.title}".`);
  };

  const handleDeleteCamera = async (id: string) => {
    await db.cameraPlans.delete(id);
    setSelectedCamId('');
    setCamDraft(null);
    onDataChanged();
    notify('info', 'Deleted camera plan.');
  };

  const handleNewLens = async () => {
    const now = new Date().toISOString();
    const record: LensPresetRecord = {
      id: `lens-${Date.now()}`,
      name: 'Custom Optical Preset',
      focalLengthMm: 40,
      fieldOfView: 'Natural slight-wide perspective reference.',
      distortion: 'Low distortion.',
      depthOfFieldBehavior: 'Moderate depth of field.',
      suggestedUseCases: 'Historical interiors and dialogue.',
      isBuiltIn: false,
      createdAt: now,
      updatedAt: now,
    };
    await db.lensPresets.put(record);
    setSelectedLensId(record.id);
    setLensDraft({ ...record });
    onDataChanged();
    notify('success', 'Created custom lens preset.');
  };

  const handleSaveLens = async () => {
    if (!lensDraft) return;
    const updated: LensPresetRecord = {
      ...lensDraft,
      focalLengthMm: Number(lensDraft.focalLengthMm) || 35,
      updatedAt: new Date().toISOString(),
    };
    const parsed = lensPresetSchema.safeParse(updated);
    if (!parsed.success) {
      notify('error', parsed.error.issues[0]?.message ?? 'Invalid lens preset fields.');
      return;
    }
    await db.lensPresets.put(parsed.data);
    setLensDraft(parsed.data);
    onDataChanged();
    notify('success', `Saved lens preset "${parsed.data.name}".`);
  };

  const handleDeleteLens = async (id: string) => {
    await db.lensPresets.delete(id);
    setSelectedLensId('');
    setLensDraft(null);
    onDataChanged();
    notify('info', 'Deleted lens preset.');
  };

  const inputCls = 'w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary';
  const labelCls = 'block text-[11px] font-medium text-sand-muted mb-1';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setSubMode('camera')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              subMode === 'camera'
                ? 'bg-gold text-[#14130f]'
                : 'border border-border-subtle bg-surface text-sand-secondary hover:text-sand-primary'
            }`}
          >
            Camera Plans ({cameraPlans.length})
          </button>
          <button
            type="button"
            onClick={() => setSubMode('lenses')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              subMode === 'lenses'
                ? 'bg-gold text-[#14130f]'
                : 'border border-border-subtle bg-surface text-sand-secondary hover:text-sand-primary'
            }`}
          >
            Lens & Optical Presets ({lensPresets.length})
          </button>
        </div>
        <button
          type="button"
          onClick={() => void (subMode === 'camera' ? handleNewCamera() : handleNewLens())}
          className="inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-sand-primary hover:bg-surface-hover"
        >
          <Plus className="h-3.5 w-3.5 text-gold" />
          {subMode === 'camera' ? 'New Camera Plan' : 'New Lens Preset'}
        </button>
      </div>

      {subMode === 'camera' && (
        <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
          <div className="space-y-2 rounded-lg border border-border-subtle bg-surface p-3 h-fit">
            <div className="text-[11px] uppercase tracking-wider text-sand-muted px-1">Saved Camera Plans</div>
            {cameraPlans.length === 0 ? (
              <p className="text-xs text-sand-muted px-1 py-2">No camera plans yet for this project.</p>
            ) : (
              cameraPlans.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedCamId(c.id);
                    setCamDraft({ ...c });
                  }}
                  className={`w-full rounded-md border px-3 py-2 text-left text-xs transition-colors ${
                    camDraft?.id === c.id
                      ? 'border-gold/60 bg-gold-soft text-sand-primary'
                      : 'border-border-subtle bg-[#12120f] text-sand-secondary hover:text-sand-primary'
                  }`}
                >
                  <div className="font-medium truncate">{c.title}</div>
                  <div className="mt-0.5 text-[11px] text-sand-muted truncate">
                    {c.cameraAngle} · {c.shotSize} · {c.cameraMovement}
                  </div>
                </button>
              ))
            )}
          </div>

          {camDraft ? (
            <div className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Camera className="h-4 w-4 text-gold shrink-0" />
                  <h2 className="text-base font-semibold text-sand-primary">{camDraft.title}</h2>
                </div>
                <button
                  type="button"
                  aria-label="Delete camera plan"
                  onClick={() => void handleDeleteCamera(camDraft.id)}
                  className="shrink-0 rounded-md border border-danger/40 p-1.5 text-danger hover:bg-danger-soft"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className={labelCls}>Plan Title</label>
                  <input
                    type="text"
                    value={camDraft.title}
                    onChange={(e) => setCamDraft({ ...camDraft, title: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Lens Preset</label>
                  <select
                    value={camDraft.lensPresetId ?? ''}
                    onChange={(e) => setCamDraft({ ...camDraft, lensPresetId: e.target.value || undefined })}
                    className={inputCls}
                  >
                    <option value="">None selected</option>
                    {lensPresets.map((l) => (
                      <option key={l.id} value={l.id}>{l.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Linked Scene</label>
                  <select
                    value={camDraft.sceneId}
                    onChange={(e) => setCamDraft({ ...camDraft, sceneId: e.target.value, shotId: undefined })}
                    className={inputCls}
                  >
                    {scenes.map((sc) => (
                      <option key={sc.id} value={sc.id}>Scene {sc.sceneNumber}: {sc.title}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Linked Shot</label>
                  <select
                    value={camDraft.shotId ?? ''}
                    onChange={(e) => setCamDraft({ ...camDraft, shotId: e.target.value || undefined })}
                    className={inputCls}
                  >
                    <option value="">Whole scene / unlinked</option>
                    {shots
                      .filter((s) => s.sceneId === camDraft.sceneId)
                      .map((s) => (
                        <option key={s.id} value={s.id}>{s.shotCode} · {s.shotType}</option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Camera Angle</label>
                  <select
                    value={camDraft.cameraAngle}
                    onChange={(e) => setCamDraft({ ...camDraft, cameraAngle: e.target.value as CameraPlanRecord['cameraAngle'] })}
                    className={inputCls}
                  >
                    {CAMERA_ANGLES.map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Shot Size</label>
                  <select
                    value={camDraft.shotSize}
                    onChange={(e) => setCamDraft({ ...camDraft, shotSize: e.target.value as CameraPlanRecord['shotSize'] })}
                    className={inputCls}
                  >
                    {SHOT_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Camera Movement</label>
                  <select
                    value={camDraft.cameraMovement}
                    onChange={(e) => setCamDraft({ ...camDraft, cameraMovement: e.target.value as CameraPlanRecord['cameraMovement'] })}
                    className={inputCls}
                  >
                    {CAMERA_MOVEMENTS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Aspect Ratio</label>
                  <select
                    value={camDraft.aspectRatio}
                    onChange={(e) => setCamDraft({ ...camDraft, aspectRatio: e.target.value as CameraPlanRecord['aspectRatio'] })}
                    className={inputCls}
                  >
                    {ASPECT_RATIOS.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Camera Position</label>
                  <input
                    type="text"
                    value={camDraft.cameraPosition}
                    onChange={(e) => setCamDraft({ ...camDraft, cameraPosition: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Camera Height</label>
                  <input
                    type="text"
                    value={camDraft.cameraHeight}
                    onChange={(e) => setCamDraft({ ...camDraft, cameraHeight: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Camera Distance</label>
                  <input
                    type="text"
                    value={camDraft.cameraDistance}
                    onChange={(e) => setCamDraft({ ...camDraft, cameraDistance: e.target.value })}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Focus Point</label>
                  <input
                    type="text"
                    value={camDraft.focusPoint}
                    onChange={(e) => setCamDraft({ ...camDraft, focusPoint: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Depth of Field</label>
                  <input
                    type="text"
                    value={camDraft.depthOfField}
                    onChange={(e) => setCamDraft({ ...camDraft, depthOfField: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Frame Rate</label>
                  <input
                    type="text"
                    value={camDraft.frameRate}
                    onChange={(e) => setCamDraft({ ...camDraft, frameRate: e.target.value })}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Shutter Style</label>
                  <input
                    type="text"
                    value={camDraft.shutterStyle}
                    onChange={(e) => setCamDraft({ ...camDraft, shutterStyle: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Camera Direction</label>
                  <input
                    type="text"
                    value={camDraft.cameraDirection}
                    onChange={(e) => setCamDraft({ ...camDraft, cameraDirection: e.target.value })}
                    className={inputCls}
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-3">
                  <label className={labelCls}>Subject Movement</label>
                  <input
                    type="text"
                    value={camDraft.subjectMovement}
                    onChange={(e) => setCamDraft({ ...camDraft, subjectMovement: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className={labelCls}>Composition</label>
                  <textarea
                    rows={2}
                    value={camDraft.composition}
                    onChange={(e) => setCamDraft({ ...camDraft, composition: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className={labelCls}>Planning Notes</label>
                  <textarea
                    rows={2}
                    value={camDraft.notes}
                    onChange={(e) => setCamDraft({ ...camDraft, notes: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleSaveCamera()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Camera Plan
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-border-subtle bg-surface p-6 text-xs text-sand-muted">
              Select or create a camera plan to configure position, optics, movement, and framing.
            </div>
          )}
        </div>
      )}

      {subMode === 'lenses' && (
        <div className="space-y-3">
          <div className="rounded-md border border-border-subtle bg-[#161511] px-3.5 py-2.5 text-[11px] text-sand-muted">
            Optical planning reference only — presets describe field of view and distortion characteristics and do not claim any physical camera or lens is connected.
          </div>
          <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
            <div className="space-y-2 rounded-lg border border-border-subtle bg-surface p-3 h-fit">
              {lensPresets.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    setSelectedLensId(l.id);
                    setLensDraft({ ...l });
                  }}
                  className={`w-full rounded-md border px-3 py-2 text-left text-xs transition-colors ${
                    lensDraft?.id === l.id
                      ? 'border-gold/60 bg-gold-soft text-sand-primary'
                      : 'border-border-subtle bg-[#12120f] text-sand-secondary hover:text-sand-primary'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium truncate">{l.name}</span>
                    <span className="font-mono text-[10px] text-teal-text shrink-0">{l.focalLengthMm}mm</span>
                  </div>
                </button>
              ))}
            </div>

            {lensDraft && (
              <div className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-base font-semibold text-sand-primary">{lensDraft.name}</h2>
                  {!lensDraft.isBuiltIn && (
                    <button
                      type="button"
                      aria-label="Delete lens preset"
                      onClick={() => void handleDeleteLens(lensDraft.id)}
                      className="shrink-0 rounded-md border border-danger/40 p-1.5 text-danger hover:bg-danger-soft"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Preset Name</label>
                    <input
                      type="text"
                      value={lensDraft.name}
                      onChange={(e) => setLensDraft({ ...lensDraft, name: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Focal Length (mm)</label>
                    <input
                      type="number"
                      min={4}
                      max={1200}
                      value={lensDraft.focalLengthMm}
                      onChange={(e) => setLensDraft({ ...lensDraft, focalLengthMm: Number(e.target.value) })}
                      className={inputCls}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Field of View Description</label>
                    <textarea
                      rows={2}
                      value={lensDraft.fieldOfView}
                      onChange={(e) => setLensDraft({ ...lensDraft, fieldOfView: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Distortion Characteristics</label>
                    <textarea
                      rows={2}
                      value={lensDraft.distortion}
                      onChange={(e) => setLensDraft({ ...lensDraft, distortion: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Depth of Field Behavior</label>
                    <textarea
                      rows={2}
                      value={lensDraft.depthOfFieldBehavior}
                      onChange={(e) => setLensDraft({ ...lensDraft, depthOfFieldBehavior: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Suggested Use Cases</label>
                    <textarea
                      rows={2}
                      value={lensDraft.suggestedUseCases}
                      onChange={(e) => setLensDraft({ ...lensDraft, suggestedUseCases: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void handleSaveLens()}
                    className="inline-flex items-center gap-1.5 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Lens Preset
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
