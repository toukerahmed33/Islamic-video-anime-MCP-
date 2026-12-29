import { useMemo, useState } from 'react';
import { AudioLines, Plus, Trash2, Volume2 } from 'lucide-react';
import { db } from '../../db/database';
import {
  AUDIO_PLAN_TYPES,
  SOUND_LIBRARY_CATEGORIES,
  VOLUME_PRIORITIES,
  type AudioPlanRecord,
  type AudioPlanType,
  type ProductionProjectRecord,
  type ProductionSceneRecord,
  type SoundLibraryAssetRecord,
  type SoundLibraryCategory,
  type VoiceProfileRecord,
  type VolumePriority,
} from '../../types/models';
import { audioPlanSchema, soundLibraryAssetSchema } from '../../validators/schemas';
import { computeAudioTimelineSummary } from '../../services/cinemaAudio';

interface AudioSoundPanelProps {
  project: ProductionProjectRecord;
  scenes: ProductionSceneRecord[];
  sceneEffectiveDurations: Record<string, number>;
  audioPlans: AudioPlanRecord[];
  soundLibrary: SoundLibraryAssetRecord[];
  voiceProfiles: VoiceProfileRecord[];
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function AudioSoundPanel({
  project,
  scenes,
  sceneEffectiveDurations,
  audioPlans,
  soundLibrary,
  voiceProfiles,
  onDataChanged,
  notify,
}: AudioSoundPanelProps) {
  const [subMode, setSubMode] = useState<'plans' | 'library'>('plans');
  const [typeFilter, setTypeFilter] = useState<'All' | AudioPlanType>('All');
  const [catFilter, setCatFilter] = useState<'All' | SoundLibraryCategory>('All');

  // Audio plan form
  const [trackName, setTrackName] = useState('');
  const [trackType, setTrackType] = useState<AudioPlanType>('Ambient sound');
  const [sceneId, setSceneId] = useState(scenes[0]?.id ?? '');
  const [startSec, setStartSec] = useState(0);
  const [durSec, setDurSec] = useState(10);
  const [priority, setPriority] = useState<VolumePriority>('Subtle bed');
  const [spatial, setSpatial] = useState('Wide stereo L/R');
  const [transition, setTransition] = useState('1s fade in/out');
  const [description, setDescription] = useState('');
  const [mixingNotes, setMixingNotes] = useState('');
  const [soundAssetId, setSoundAssetId] = useState('');
  const [voiceProfileId, setVoiceProfileId] = useState('');

  // Sound library form
  const [sndName, setSndName] = useState('');
  const [sndCat, setSndCat] = useState<SoundLibraryCategory>('Desert ambience');
  const [sndDesc, setSndDesc] = useState('');
  const [sndRef, setSndRef] = useState('');
  const [sndLicense, setSndLicense] = useState('User-supplied asset reference (no auto download)');
  const [sndPeriod, setSndPeriod] = useState('');

  const summary = useMemo(
    () => computeAudioTimelineSummary(audioPlans, sceneEffectiveDurations),
    [audioPlans, sceneEffectiveDurations]
  );

  const filteredPlans = useMemo(
    () => (typeFilter === 'All' ? audioPlans : audioPlans.filter((p) => p.type === typeFilter)),
    [audioPlans, typeFilter]
  );

  const filteredLibrary = useMemo(
    () => (catFilter === 'All' ? soundLibrary : soundLibrary.filter((s) => s.category === catFilter)),
    [soundLibrary, catFilter]
  );

  const handleAddAudioPlan = async () => {
    const targetScene = scenes.find((s) => s.id === sceneId) ?? scenes[0];
    if (!targetScene) {
      notify('error', 'Create at least one scene in Scene Builder first.');
      return;
    }
    const now = new Date().toISOString();
    const record: AudioPlanRecord = {
      id: `ap-${Date.now()}`,
      projectId: project.id,
      sceneId: targetScene.id,
      trackName: trackName.trim(),
      type: trackType,
      description: description.trim(),
      sceneReference: targetScene.sceneCode,
      startPositionSec: Math.max(0, Number(startSec) || 0),
      durationSec: Math.max(0, Number(durSec) || 0),
      volumePriority: priority,
      spatialPosition: spatial.trim(),
      transition: transition.trim(),
      mixingNotes: mixingNotes.trim(),
      soundAssetId: soundAssetId || undefined,
      voiceProfileId: voiceProfileId || undefined,
      createdAt: now,
      updatedAt: now,
    };
    const parsed = audioPlanSchema.safeParse(record);
    if (!parsed.success) {
      notify('error', parsed.error.issues[0]?.message ?? 'Invalid audio track.');
      return;
    }
    await db.audioPlans.put(parsed.data);
    setTrackName('');
    setDescription('');
    setMixingNotes('');
    onDataChanged();
    notify('success', `Added ${parsed.data.type} cue "${parsed.data.trackName}".`);
  };

  const handleDeleteAudioPlan = async (id: string) => {
    await db.audioPlans.delete(id);
    onDataChanged();
    notify('info', 'Removed audio cue.');
  };

  const handleAddSoundAsset = async () => {
    const now = new Date().toISOString();
    const record: SoundLibraryAssetRecord = {
      id: `sfx-${Date.now()}`,
      name: sndName.trim(),
      category: sndCat,
      description: sndDesc.trim(),
      assetReference: sndRef.trim(),
      licenseNote: sndLicense.trim(),
      historicalPeriodNote: sndPeriod.trim(),
      tags: [sndCat.toLowerCase()],
      createdAt: now,
      updatedAt: now,
    };
    const parsed = soundLibraryAssetSchema.safeParse(record);
    if (!parsed.success) {
      notify('error', parsed.error.issues[0]?.message ?? 'Invalid sound asset reference.');
      return;
    }
    await db.soundLibrary.put(parsed.data);
    setSndName('');
    setSndDesc('');
    setSndRef('');
    setSndPeriod('');
    onDataChanged();
    notify('success', `Added sound reference "${parsed.data.name}".`);
  };

  const handleDeleteSoundAsset = async (id: string) => {
    await db.soundLibrary.delete(id);
    onDataChanged();
    notify('info', 'Removed sound library reference.');
  };

  const inputCls = 'w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary';
  const labelCls = 'block text-[11px] font-medium text-sand-muted mb-1';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setSubMode('plans')}
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            subMode === 'plans'
              ? 'bg-gold text-[#14130f]'
              : 'border border-border-subtle bg-surface text-sand-secondary hover:text-sand-primary'
          }`}
        >
          Audio Production Plans ({audioPlans.length})
        </button>
        <button
          type="button"
          onClick={() => setSubMode('library')}
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            subMode === 'library'
              ? 'bg-gold text-[#14130f]'
              : 'border border-border-subtle bg-surface text-sand-secondary hover:text-sand-primary'
          }`}
        >
          Sound Library ({soundLibrary.length})
        </button>
      </div>

      {subMode === 'plans' && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-border-subtle bg-surface p-3.5">
              <div className="text-[11px] text-sand-muted">Total Planned Audio Span</div>
              <div className="mt-1 font-mono text-xl font-semibold text-gold">{summary.totalSpanSec.toFixed(1)}s</div>
            </div>
            <div className="rounded-lg border border-border-subtle bg-surface p-3.5">
              <div className="text-[11px] text-sand-muted">Planned Silence Intervals</div>
              <div className="mt-1 font-mono text-xl font-semibold text-teal-text">{summary.silenceSec.toFixed(1)}s</div>
            </div>
            <div className="rounded-lg border border-border-subtle bg-surface p-3.5">
              <div className="text-[11px] text-sand-muted">Cue Overrun Warnings</div>
              <div className="mt-1 font-mono text-xl font-semibold text-sand-primary">{summary.overrunWarnings.length}</div>
            </div>
          </div>

          {summary.overrunWarnings.length > 0 && (
            <div className="rounded-md border border-gold/40 bg-[#1c1811] p-3 text-xs text-sand-secondary space-y-1">
              {summary.overrunWarnings.map((w, i) => (
                <div key={i}>• {w}</div>
              ))}
            </div>
          )}

          {/* Add new audio cue */}
          <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AudioLines className="h-4 w-4 text-gold" />
                <h3 className="text-sm font-semibold text-sand-primary">Add Audio Cue (Planning Only)</h3>
              </div>
              <span className="text-[11px] text-sand-muted">No audio rendering/mixing performed</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="sm:col-span-2">
                <label className={labelCls}>Track Name</label>
                <input
                  type="text"
                  value={trackName}
                  onChange={(e) => setTrackName(e.target.value)}
                  placeholder="e.g. Evening Desert Wind Bed"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Type</label>
                <select value={trackType} onChange={(e) => setTrackType(e.target.value as AudioPlanType)} className={inputCls}>
                  {AUDIO_PLAN_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Scene</label>
                <select value={sceneId} onChange={(e) => setSceneId(e.target.value)} className={inputCls}>
                  {scenes.map((sc) => (
                    <option key={sc.id} value={sc.id}>Scene {sc.sceneNumber} ({sc.sceneCode})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Start (sec)</label>
                <input type="number" min={0} value={startSec} onChange={(e) => setStartSec(Number(e.target.value))} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Duration (sec)</label>
                <input type="number" min={0} value={durSec} onChange={(e) => setDurSec(Number(e.target.value))} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Volume Priority</label>
                <select value={priority} onChange={(e) => setPriority(e.target.value as VolumePriority)} className={inputCls}>
                  {VOLUME_PRIORITIES.map((v) => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Spatial Position</label>
                <input type="text" value={spatial} onChange={(e) => setSpatial(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Sound Asset Ref (Optional)</label>
                <select value={soundAssetId} onChange={(e) => setSoundAssetId(e.target.value)} className={inputCls}>
                  <option value="">None</option>
                  {soundLibrary.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Voice Profile (Optional)</label>
                <select value={voiceProfileId} onChange={(e) => setVoiceProfileId(e.target.value)} className={inputCls}>
                  <option value="">None</option>
                  {voiceProfiles.map((v) => (
                    <option key={v.id} value={v.id}>{v.voiceIdentity}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Transition</label>
                <input type="text" value={transition} onChange={(e) => setTransition(e.target.value)} className={inputCls} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Description</label>
                <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className={inputCls} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Mixing Notes</label>
                <textarea rows={2} value={mixingNotes} onChange={(e) => setMixingNotes(e.target.value)} className={inputCls} />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void handleAddAudioPlan()}
                className="inline-flex items-center gap-1.5 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Audio Cue
              </button>
            </div>
          </div>

          {/* Filter chips */}
          <div className="flex flex-wrap gap-1.5">
            {(['All', ...AUDIO_PLAN_TYPES] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  typeFilter === t
                    ? 'bg-teal-soft text-teal-text border border-teal/50'
                    : 'border border-border-subtle bg-surface text-sand-secondary hover:text-sand-primary'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {filteredPlans.map((plan) => (
              <div key={plan.id} className="rounded-lg border border-border-subtle bg-surface p-3.5 flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded border border-gold/40 bg-gold-soft px-1.5 py-0.5 text-[10px] font-medium text-gold">
                      {plan.type}
                    </span>
                    <span className="font-semibold text-sand-primary">{plan.trackName}</span>
                    <span className="font-mono text-[11px] text-teal-text">
                      {plan.startPositionSec}s → {plan.startPositionSec + plan.durationSec}s
                    </span>
                    <span className="text-[11px] text-sand-muted">{plan.sceneReference} · {plan.volumePriority}</span>
                  </div>
                  <p className="text-xs text-sand-secondary">{plan.description || 'No description added.'}</p>
                  <p className="text-[11px] text-sand-muted">
                    Spatial: {plan.spatialPosition} · Transition: {plan.transition}
                    {plan.mixingNotes ? ` · Mix: ${plan.mixingNotes}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Delete ${plan.trackName}`}
                  onClick={() => void handleDeleteAudioPlan(plan.id)}
                  className="shrink-0 rounded-md border border-danger/40 p-1.5 text-danger hover:bg-danger-soft"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            {filteredPlans.length === 0 && (
              <div className="rounded-lg border border-border-subtle bg-surface p-4 text-xs text-sand-muted">
                No audio cues match this filter.
              </div>
            )}
          </div>
        </div>
      )}

      {subMode === 'library' && (
        <div className="space-y-4">
          <div className="rounded-md border border-border-subtle bg-[#161511] px-3.5 py-2.5 text-[11px] text-sand-muted">
            Store your own licensed audio file paths or reference URLs only — HIWS never downloads copyrighted audio automatically.
          </div>

          <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Volume2 className="h-4 w-4 text-gold" />
              <h3 className="text-sm font-semibold text-sand-primary">Add Sound Asset Reference</h3>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className={labelCls}>Asset Name</label>
                <input type="text" value={sndName} onChange={(e) => setSndName(e.target.value)} placeholder="e.g. Dry Wind Over Dunes" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Category</label>
                <select value={sndCat} onChange={(e) => setSndCat(e.target.value as SoundLibraryCategory)} className={inputCls}>
                  {SOUND_LIBRARY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Asset Path or https:// Reference</label>
                <input type="text" value={sndRef} onChange={(e) => setSndRef(e.target.value)} placeholder="local/audio/wind.wav" className={inputCls} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Description</label>
                <input type="text" value={sndDesc} onChange={(e) => setSndDesc(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Historical Period Note</label>
                <input type="text" value={sndPeriod} onChange={(e) => setSndPeriod(e.target.value)} placeholder="Avoid modern engines/sirens" className={inputCls} />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className={labelCls}>License / Source Note</label>
                <input type="text" value={sndLicense} onChange={(e) => setSndLicense(e.target.value)} className={inputCls} />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void handleAddSoundAsset()}
                className="inline-flex items-center gap-1.5 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Sound Reference
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['All', ...SOUND_LIBRARY_CATEGORIES] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCatFilter(c)}
                className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  catFilter === c
                    ? 'bg-teal-soft text-teal-text border border-teal/50'
                    : 'border border-border-subtle bg-surface text-sand-secondary hover:text-sand-primary'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {filteredLibrary.map((asset) => (
              <div key={asset.id} className="rounded-lg border border-border-subtle bg-surface p-3.5 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="inline-block rounded border border-border-strong bg-[#12120f] px-1.5 py-0.5 text-[10px] text-sand-muted mb-1">
                      {asset.category}
                    </span>
                    <div className="text-xs font-semibold text-sand-primary">{asset.name}</div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete ${asset.name}`}
                    onClick={() => void handleDeleteSoundAsset(asset.id)}
                    className="shrink-0 rounded-md border border-danger/40 p-1 text-danger hover:bg-danger-soft"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
                <p className="text-xs text-sand-secondary">{asset.description}</p>
                {asset.assetReference && (
                  <p className="text-[11px] font-mono text-teal-text break-all">Ref: {asset.assetReference}</p>
                )}
                {asset.historicalPeriodNote && (
                  <p className="text-[11px] text-sand-muted">{asset.historicalPeriodNote}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
