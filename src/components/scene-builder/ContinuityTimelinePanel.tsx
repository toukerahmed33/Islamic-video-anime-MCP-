import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock3, Plus, Save, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import {
  AUDIO_TRACK_TYPES,
  type ArchitectureProfileRecord,
  type AudioTrackRecord,
  type AudioTrackType,
  type CostumeProfileRecord,
  type HistoricalSourceRecord,
  type ProductionProjectRecord,
  type ProductionSceneRecord,
  type SceneContinuityRecord,
  type ShotRecord,
  type VisualCharacterProfileRecord,
  type VisualEnvironmentProfileRecord,
} from '../../types/models';
import { audioTrackSchema, sceneContinuitySchema } from '../../validators/schemas';
import {
  computeProjectDurations,
  evaluateSceneContinuity,
  formatDurationMmSs,
} from '../../services/sceneBuilder';
import {
  BTN_DANGER,
  BTN_PRIMARY,
  BTN_SECONDARY,
  INPUT_CLASS,
  LABEL_CLASS,
  TEXTAREA_CLASS,
} from '../visual/shared';

interface ContinuityTimelinePanelProps {
  mode: 'timeline' | 'continuity' | 'audio';
  project: ProductionProjectRecord;
  scenes: ProductionSceneRecord[];
  shots: ShotRecord[];
  continuity: SceneContinuityRecord[];
  narrationTracks: AudioTrackRecord[];
  dialogueTracks: AudioTrackRecord[];
  characters: VisualCharacterProfileRecord[];
  costumes: CostumeProfileRecord[];
  architecture: ArchitectureProfileRecord[];
  environments: VisualEnvironmentProfileRecord[];
  sources: HistoricalSourceRecord[];
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function ContinuityTimelinePanel({
  mode,
  project,
  scenes,
  shots,
  continuity,
  narrationTracks,
  dialogueTracks,
  characters,
  costumes,
  architecture,
  environments,
  sources,
  onDataChanged,
  notify,
}: ContinuityTimelinePanelProps) {
  const sortedScenes = useMemo(() => [...scenes].sort((a, b) => a.sceneNumber - b.sceneNumber), [scenes]);
  const durations = useMemo(
    () => computeProjectDurations(sortedScenes, shots, project.targetDurationSec),
    [sortedScenes, shots, project.targetDurationSec]
  );

  const continuityWarnings = useMemo(
    () =>
      evaluateSceneContinuity({
        projectPeriod: project.historicalPeriod,
        scenes: sortedScenes,
        shots,
        continuityRecords: continuity,
        characters,
        costumes,
        architecture,
        environments,
        sources,
      }),
    [project.historicalPeriod, sortedScenes, shots, continuity, characters, costumes, architecture, environments, sources]
  );

  const [selectedSceneId, setSelectedSceneId] = useState(sortedScenes[0]?.id ?? '');
  const activeCont = continuity.find((c) => c.sceneId === selectedSceneId);
  const [contDraft, setContDraft] = useState<SceneContinuityRecord>(() =>
    activeCont
      ? structuredClone(activeCont)
      : {
          id: `cont-${crypto.randomUUID().slice(0, 8)}`,
          projectId: project.id,
          sceneId: selectedSceneId,
          characterAppearance: '',
          costumeState: '',
          characterLocation: '',
          propsState: '',
          environmentState: '',
          weatherState: '',
          timeOfDayState: '',
          lightingState: '',
          previousSceneEnding: '',
          nextSceneBeginning: '',
          warningOverrides: {},
          status: 'ok',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
  );
  const [overrideNoteInput, setOverrideNoteInput] = useState('');

  // Audio Tracks state
  const allTracks = useMemo(
    () => [...narrationTracks, ...dialogueTracks],
    [narrationTracks, dialogueTracks]
  );
  const [trackFilter, setTrackFilter] = useState<AudioTrackType | 'All'>('All');
  const [trackDraft, setTrackDraft] = useState<AudioTrackRecord>(() => ({
    id: `trk-${crypto.randomUUID().slice(0, 8)}`,
    projectId: project.id,
    sceneId: sortedScenes[0]?.id,
    trackType: 'Narrator',
    speaker: '',
    text: '',
    language: project.language || 'English',
    deliveryStyle: '',
    emotion: '',
    estimatedDurationSec: 5,
    subtitleText: '',
    isDramatized: false,
    attributionNote: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));

  const handleUpdateShotDuration = async (shot: ShotRecord, durationSec: number) => {
    const clean = Math.max(0, Number.isFinite(durationSec) ? durationSec : 0);
    await db.shots.put({ ...shot, durationSec: clean, updatedAt: new Date().toISOString() });
    onDataChanged();
  };

  const handleUpdateSceneDuration = async (scene: ProductionSceneRecord, durationSec: number) => {
    const clean = Math.max(0, Number.isFinite(durationSec) ? durationSec : 0);
    await db.productionScenes.put({ ...scene, estimatedDurationSec: clean, updatedAt: new Date().toISOString() });
    onDataChanged();
  };

  const selectContinuityScene = (sceneId: string) => {
    setSelectedSceneId(sceneId);
    const match = continuity.find((c) => c.sceneId === sceneId);
    setContDraft(
      match
        ? structuredClone(match)
        : {
            id: `cont-${crypto.randomUUID().slice(0, 8)}`,
            projectId: project.id,
            sceneId,
            characterAppearance: '',
            costumeState: '',
            characterLocation: '',
            propsState: '',
            environmentState: '',
            weatherState: '',
            timeOfDayState: '',
            lightingState: '',
            previousSceneEnding: '',
            nextSceneBeginning: '',
            warningOverrides: {},
            status: 'ok',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }
    );
  };

  const handleSaveContinuity = async () => {
    if (!contDraft.sceneId) return;
    const candidate: SceneContinuityRecord = {
      ...contDraft,
      status: Object.keys(contDraft.warningOverrides).length > 0 ? 'overridden' : 'ok',
      updatedAt: new Date().toISOString(),
    };
    const parsed = sceneContinuitySchema.safeParse(candidate);
    if (!parsed.success) {
      notify('error', parsed.error.issues[0]?.message ?? 'Invalid continuity record.');
      return;
    }
    await db.sceneContinuity.put(parsed.data);
    onDataChanged();
    notify('success', 'Saved scene continuity tracking record.');
  };

  const handleOverrideWarning = async (sceneId: string, warningId: string, note: string) => {
    if (!note.trim()) {
      notify('info', 'Enter an override note before dismissing the warning.');
      return;
    }
    const existing = continuity.find((c) => c.sceneId === sceneId);
    const now = new Date().toISOString();
    const record: SceneContinuityRecord = existing
      ? {
          ...existing,
          warningOverrides: { ...existing.warningOverrides, [warningId]: note.trim() },
          status: 'overridden',
          updatedAt: now,
        }
      : {
          id: `cont-${crypto.randomUUID().slice(0, 8)}`,
          projectId: project.id,
          sceneId,
          characterAppearance: '',
          costumeState: '',
          characterLocation: '',
          propsState: '',
          environmentState: '',
          weatherState: '',
          timeOfDayState: '',
          lightingState: '',
          previousSceneEnding: '',
          nextSceneBeginning: '',
          warningOverrides: { [warningId]: note.trim() },
          status: 'overridden',
          createdAt: now,
          updatedAt: now,
        };
    await db.sceneContinuity.put(record);
    setOverrideNoteInput('');
    onDataChanged();
    notify('success', 'Continuity warning overridden with note.');
  };

  const handleSaveTrack = async () => {
    const candidate: AudioTrackRecord = {
      ...trackDraft,
      projectId: project.id,
      updatedAt: new Date().toISOString(),
    };
    const parsed = audioTrackSchema.safeParse(candidate);
    if (!parsed.success) {
      notify('error', parsed.error.issues[0]?.message ?? 'Invalid audio track.');
      return;
    }
    if (parsed.data.trackType === 'Narrator') {
      await db.dialogueTracks.delete(parsed.data.id);
      await db.narrationTracks.put(parsed.data);
    } else {
      await db.narrationTracks.delete(parsed.data.id);
      await db.dialogueTracks.put(parsed.data);
    }
    onDataChanged();
    notify('success', `Saved ${parsed.data.trackType} track.`);
    setTrackDraft({
      ...trackDraft,
      id: `trk-${crypto.randomUUID().slice(0, 8)}`,
      speaker: '',
      text: '',
      subtitleText: '',
      attributionNote: '',
      isDramatized: false,
    });
  };

  const handleDeleteTrack = async (t: AudioTrackRecord) => {
    await db.narrationTracks.delete(t.id);
    await db.dialogueTracks.delete(t.id);
    onDataChanged();
    notify('success', 'Deleted audio track.');
  };

  if (mode === 'timeline') {
    const maxSec = Math.max(
      1,
      ...sortedScenes.map((s) => durations.sceneTotals[s.id]?.effectiveSec ?? 0)
    );
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-border-subtle bg-surface p-4">
            <div className="text-xs text-sand-muted">Total Estimated Duration</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-gold">
              {formatDurationMmSs(durations.totalEstimatedSec)}
            </div>
            <div className="text-[11px] text-sand-muted font-mono">{durations.totalEstimatedSec}s across {sortedScenes.length} scenes</div>
          </div>
          <div className="rounded-lg border border-border-subtle bg-surface p-4">
            <div className="text-xs text-sand-muted">Target Duration</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-sand-primary">
              {formatDurationMmSs(project.targetDurationSec)}
            </div>
            <div className="text-[11px] text-sand-muted font-mono">{project.targetDurationSec}s configured</div>
          </div>
          <div className="rounded-lg border border-border-subtle bg-surface p-4">
            <div className="text-xs text-sand-muted">Total Shot Runtime</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-teal-text">
              {formatDurationMmSs(durations.totalShotSec)}
            </div>
            <div className="text-[11px] text-sand-muted font-mono">{shots.length} shots total</div>
          </div>
        </div>

        {durations.warnings.length > 0 && (
          <div className="rounded-md border border-gold/40 bg-[#1d1911] p-3 text-xs space-y-1">
            <div className="font-semibold text-gold flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5" />
              Duration Warnings ({durations.warnings.length})
            </div>
            {durations.warnings.map((w, i) => <div key={i} className="text-sand-secondary">• {w}</div>)}
          </div>
        )}

        <div className="space-y-3">
          {sortedScenes.map((sc) => {
            const info = durations.sceneTotals[sc.id];
            const scShots = shots.filter((sh) => sh.sceneId === sc.id).sort((a, b) => a.shotNumber - b.shotNumber);
            const pct = Math.max(8, Math.round(((info?.effectiveSec ?? 0) / maxSec) * 100));
            return (
              <div key={sc.id} className="rounded-lg border border-border-subtle bg-surface p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Clock3 className="h-4 w-4 text-gold shrink-0" />
                    <span className="text-sm font-semibold text-sand-primary truncate">
                      Scene {sc.sceneNumber}: {sc.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className="text-sand-muted">Manual (s):</span>
                    <input
                      type="number"
                      min={0}
                      value={sc.estimatedDurationSec}
                      onChange={(e) => void handleUpdateSceneDuration(sc, Number(e.target.value))}
                      className="w-20 rounded border border-border-strong bg-[#12120f] px-2 py-1 text-right text-sand-primary"
                      aria-label={`Scene ${sc.sceneNumber} manual duration`}
                    />
                    <span className="text-teal-text">Eff: {info?.effectiveSec ?? 0}s</span>
                  </div>
                </div>

                {/* Visual duration bar */}
                <div className="h-2.5 w-full rounded bg-[#12120f] overflow-hidden">
                  <div className="h-full bg-gold/80 rounded transition-all" style={{ width: `${pct}%` }} />
                </div>

                {scShots.length > 0 && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 pt-1">
                    {scShots.map((sh) => (
                      <div key={sh.id} className="flex items-center justify-between gap-2 rounded border border-border-subtle bg-[#12120f] px-2.5 py-1.5 text-xs">
                        <span className="truncate font-mono text-sand-secondary">{sh.shotCode} · {sh.shotType}</span>
                        <input
                          type="number"
                          min={0}
                          value={sh.durationSec}
                          onChange={(e) => void handleUpdateShotDuration(sh, Number(e.target.value))}
                          className="w-16 rounded border border-border-strong bg-surface px-1.5 py-0.5 text-right font-mono text-sand-primary"
                          aria-label={`Shot ${sh.shotCode} duration`}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (mode === 'continuity') {
    return (
      <div className="space-y-5">
        <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-sand-primary">
              Continuity Warnings & Linked Profile Updates ({continuityWarnings.length})
            </h2>
            {continuityWarnings.length === 0 && (
              <span className="inline-flex items-center gap-1 text-xs text-teal-text">
                <CheckCircle2 className="h-4 w-4" /> All clear
              </span>
            )}
          </div>
          {continuityWarnings.length === 0 ? (
            <p className="text-xs text-sand-muted">
              No unexpected costume, character assignment, environment, timeline, or stale linked-profile warnings detected.
            </p>
          ) : (
            <div className="space-y-2">
              {continuityWarnings.map((w) => (
                <div
                  key={w.id}
                  className={`rounded-md border p-3 text-xs space-y-2 ${
                    w.overrideNote
                      ? 'border-teal/40 bg-[#142220]'
                      : 'border-gold/40 bg-[#1d1911]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-sand-primary">
                      [{w.overrideNote ? 'OVERRIDDEN' : w.category.toUpperCase()}] Scene {w.sceneNumber}: {w.message}
                    </span>
                  </div>
                  {w.overrideNote ? (
                    <div className="text-teal-text">Override note: {w.overrideNote}</div>
                  ) : (
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        value={overrideNoteInput}
                        onChange={(e) => setOverrideNoteInput(e.target.value)}
                        placeholder="Add override reason (e.g. intentional time skip)…"
                        className={INPUT_CLASS}
                      />
                      <button
                        type="button"
                        onClick={() => void handleOverrideWarning(w.sceneId, w.id, overrideNoteInput)}
                        className={BTN_SECONDARY}
                      >
                        Override
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Per-Scene Continuity Tracker */}
        <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
            <h3 className="text-base font-semibold text-sand-primary">Scene Continuity Sheet</h3>
            <select
              value={selectedSceneId}
              onChange={(e) => selectContinuityScene(e.target.value)}
              className="rounded-md border border-border-strong bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary"
            >
              {sortedScenes.map((sc) => (
                <option key={sc.id} value={sc.id}>Scene {sc.sceneNumber}: {sc.title}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Character Appearance</label>
              <input value={contDraft.characterAppearance} onChange={(e) => setContDraft({ ...contDraft, characterAppearance: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Costume State / ID</label>
              <input value={contDraft.costumeState} onChange={(e) => setContDraft({ ...contDraft, costumeState: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Character Location</label>
              <input value={contDraft.characterLocation} onChange={(e) => setContDraft({ ...contDraft, characterLocation: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Props State</label>
              <input value={contDraft.propsState} onChange={(e) => setContDraft({ ...contDraft, propsState: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Environment State</label>
              <input value={contDraft.environmentState} onChange={(e) => setContDraft({ ...contDraft, environmentState: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Weather State</label>
              <input value={contDraft.weatherState} onChange={(e) => setContDraft({ ...contDraft, weatherState: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Time of Day State</label>
              <input value={contDraft.timeOfDayState} onChange={(e) => setContDraft({ ...contDraft, timeOfDayState: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Lighting State</label>
              <input value={contDraft.lightingState} onChange={(e) => setContDraft({ ...contDraft, lightingState: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Previous Scene Ending</label>
              <textarea value={contDraft.previousSceneEnding} onChange={(e) => setContDraft({ ...contDraft, previousSceneEnding: e.target.value })} className={TEXTAREA_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Next Scene Beginning</label>
              <textarea value={contDraft.nextSceneBeginning} onChange={(e) => setContDraft({ ...contDraft, nextSceneBeginning: e.target.value })} className={TEXTAREA_CLASS} />
            </div>
          </div>
          <div className="flex justify-end border-t border-border-subtle pt-3">
            <button type="button" onClick={() => void handleSaveContinuity()} className={BTN_PRIMARY}>
              <Save className="h-3.5 w-3.5" />
              Save Continuity Record
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Audio, Dialogue & Narration Tracks (all 6 track types)
  const visibleTracks = trackFilter === 'All' ? allTracks : allTracks.filter((t) => t.trackType === trackFilter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5">
        {(['All', ...AUDIO_TRACK_TYPES] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTrackFilter(t)}
            className={`rounded px-2.5 py-1 text-xs font-medium ${trackFilter === t ? 'bg-gold text-[#14130f]' : 'border border-border-subtle bg-surface text-sand-secondary'}`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-border-subtle pb-3">
          <h2 className="text-base font-semibold text-sand-primary">Add Dialogue, Narration, or Audio Track</h2>
          <span className="text-[11px] text-sand-muted">Do not fabricate historical quotes</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className={LABEL_CLASS}>Track Type</label>
            <select value={trackDraft.trackType} onChange={(e) => setTrackDraft({ ...trackDraft, trackType: e.target.value as AudioTrackType })} className={INPUT_CLASS}>
              {AUDIO_TRACK_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Scene</label>
            <select value={trackDraft.sceneId ?? ''} onChange={(e) => setTrackDraft({ ...trackDraft, sceneId: e.target.value || undefined })} className={INPUT_CLASS}>
              <option value="">Whole project</option>
              {sortedScenes.map((sc) => <option key={sc.id} value={sc.id}>Scene {sc.sceneNumber}: {sc.title}</option>)}
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Speaker / Source</label>
            <input value={trackDraft.speaker} onChange={(e) => setTrackDraft({ ...trackDraft, speaker: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Est. Duration (s)</label>
            <input type="number" min={0} value={trackDraft.estimatedDurationSec} onChange={(e) => setTrackDraft({ ...trackDraft, estimatedDurationSec: Number(e.target.value) || 0 })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Language</label>
            <input value={trackDraft.language} onChange={(e) => setTrackDraft({ ...trackDraft, language: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Delivery Style</label>
            <input value={trackDraft.deliveryStyle} onChange={(e) => setTrackDraft({ ...trackDraft, deliveryStyle: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Emotion</label>
            <input value={trackDraft.emotion} onChange={(e) => setTrackDraft({ ...trackDraft, emotion: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-xs text-sand-secondary cursor-pointer">
              <input type="checkbox" checked={trackDraft.isDramatized} onChange={(e) => setTrackDraft({ ...trackDraft, isDramatized: e.target.checked })} className="accent-[#c9a255]" />
              Mark as dramatized / fictionalized
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>Spoken Text / Audio Cue Description</label>
            <textarea value={trackDraft.text} onChange={(e) => setTrackDraft({ ...trackDraft, text: e.target.value })} className={TEXTAREA_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Subtitle Text</label>
            <textarea value={trackDraft.subtitleText} onChange={(e) => setTrackDraft({ ...trackDraft, subtitleText: e.target.value })} className={TEXTAREA_CLASS} />
          </div>
        </div>

        <div>
          <label className={LABEL_CLASS}>Attribution Note (Clarify verified quote vs. reconstructed line)</label>
          <input value={trackDraft.attributionNote} onChange={(e) => setTrackDraft({ ...trackDraft, attributionNote: e.target.value })} className={INPUT_CLASS} />
        </div>

        <div className="flex justify-end">
          <button type="button" onClick={() => void handleSaveTrack()} className={BTN_PRIMARY}>
            <Plus className="h-3.5 w-3.5" />
            Save Track Cue
          </button>
        </div>
      </div>

      <div className="space-y-2">
        {visibleTracks.map((t) => (
          <div key={t.id} className="rounded-lg border border-border-subtle bg-surface p-3.5 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded border border-gold/40 bg-[#211d14] px-2 py-0.5 text-gold font-medium">{t.trackType}</span>
                <span className="font-semibold text-sand-primary">{t.speaker || 'Cue'}</span>
                <span className="font-mono text-sand-muted">{t.estimatedDurationSec}s</span>
                {t.isDramatized && (
                  <span className="rounded border border-teal/40 bg-[#142220] px-2 py-0.5 text-[11px] text-teal-text">
                    Dramatized
                  </span>
                )}
              </div>
              <p className="text-xs text-sand-secondary leading-relaxed">{t.text}</p>
              {t.attributionNote && <div className="text-[11px] text-sand-muted italic">{t.attributionNote}</div>}
            </div>
            <button type="button" onClick={() => void handleDeleteTrack(t)} className={`${BTN_DANGER} shrink-0`} aria-label="Delete track">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
