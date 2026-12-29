import { useEffect, useState } from 'react';
import { AlertTriangle, Mic, Music, Plus, Save, SlidersHorizontal, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import type {
  AudioMixPlanRecord,
  AudioPlanRecord,
  MusicDirectionRecord,
  ProductionProjectRecord,
  ProductionSceneRecord,
  VoiceProfileRecord,
} from '../../types/models';
import { audioMixPlanSchema, musicDirectionSchema, voiceProfileSchema } from '../../validators/schemas';
import { buildAudioMixSpecification, detectModernInstrumentAnachronism } from '../../services/cinemaAudio';

interface VoiceMusicMixPanelProps {
  project: ProductionProjectRecord;
  scenes: ProductionSceneRecord[];
  audioPlans: AudioPlanRecord[];
  voiceProfiles: VoiceProfileRecord[];
  musicDirections: MusicDirectionRecord[];
  audioMixPlans: AudioMixPlanRecord[];
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function VoiceMusicMixPanel({
  project,
  scenes,
  audioPlans,
  voiceProfiles,
  musicDirections,
  audioMixPlans,
  onDataChanged,
  notify,
}: VoiceMusicMixPanelProps) {
  const [subMode, setSubMode] = useState<'voice' | 'music' | 'mix'>('voice');
  const [voiceDraft, setVoiceDraft] = useState<VoiceProfileRecord | null>(voiceProfiles[0] ?? null);
  const [musicDraft, setMusicDraft] = useState<MusicDirectionRecord | null>(musicDirections[0] ?? null);
  const [mixDraft, setMixDraft] = useState<AudioMixPlanRecord | null>(audioMixPlans[0] ?? null);

  useEffect(() => {
    if (!voiceDraft && voiceProfiles[0]) setVoiceDraft({ ...voiceProfiles[0] });
  }, [voiceProfiles, voiceDraft]);

  useEffect(() => {
    if (!musicDraft && musicDirections[0]) setMusicDraft({ ...musicDirections[0] });
  }, [musicDirections, musicDraft]);

  useEffect(() => {
    if (!mixDraft && audioMixPlans[0]) setMixDraft({ ...audioMixPlans[0] });
  }, [audioMixPlans, mixDraft]);

  const handleNewVoice = async () => {
    const now = new Date().toISOString();
    const record: VoiceProfileRecord = {
      id: `voice-${Date.now()}`,
      projectId: project.id,
      voiceIdentity: `Voice Profile ${voiceProfiles.length + 1}`,
      language: project.language || 'English',
      accent: 'Neutral documentary accent',
      ageImpression: 'Adult',
      pitch: 'Mid register',
      tone: 'Calm, respectful',
      speakingPace: 'Moderate (~130 wpm)',
      emotionalDelivery: 'Measured warmth',
      pronunciationNotes: '',
      continuitySceneIds: scenes[0] ? [scenes[0].id] : [],
      isDramatized: false,
      createdAt: now,
      updatedAt: now,
    };
    await db.voiceProfiles.put(record);
    setVoiceDraft({ ...record });
    onDataChanged();
    notify('success', 'Created voice continuity profile.');
  };

  const handleSaveVoice = async () => {
    if (!voiceDraft) return;
    const updated = { ...voiceDraft, updatedAt: new Date().toISOString() };
    const parsed = voiceProfileSchema.safeParse(updated);
    if (!parsed.success) {
      notify('error', parsed.error.issues[0]?.message ?? 'Invalid voice profile.');
      return;
    }
    await db.voiceProfiles.put(parsed.data);
    setVoiceDraft(parsed.data);
    onDataChanged();
    notify('success', `Saved voice profile "${parsed.data.voiceIdentity}".`);
  };

  const handleDeleteVoice = async (id: string) => {
    await db.voiceProfiles.delete(id);
    setVoiceDraft(null);
    onDataChanged();
    notify('info', 'Deleted voice profile.');
  };

  const toggleVoiceScene = (sceneId: string) => {
    if (!voiceDraft) return;
    const exists = voiceDraft.continuitySceneIds.includes(sceneId);
    setVoiceDraft({
      ...voiceDraft,
      continuitySceneIds: exists
        ? voiceDraft.continuitySceneIds.filter((id) => id !== sceneId)
        : [...voiceDraft.continuitySceneIds, sceneId],
    });
  };

  const handleNewMusic = async () => {
    const now = new Date().toISOString();
    const record: MusicDirectionRecord = {
      id: `mus-${Date.now()}`,
      projectId: project.id,
      sceneId: scenes[0]?.id,
      title: `Music Direction ${musicDirections.length + 1}`,
      mood: 'Contemplative',
      tempo: 'Slow (~64 BPM)',
      instrumentation: 'Acoustic oud, soft breathy ney',
      intensity: 'Subtle underscore',
      culturalContext: 'Classical Near Eastern modal inspiration',
      sceneTiming: 'Opening to transition',
      transition: 'Soft natural decay',
      silenceIntervals: 'Leave reflective beats silent',
      historicalPeriodLabel: project.historicalPeriod,
      isArtisticInterpretation: true,
      historicalNotes: 'Artistic interpretation supporting pacing.',
      createdAt: now,
      updatedAt: now,
    };
    await db.musicDirections.put(record);
    setMusicDraft({ ...record });
    onDataChanged();
    notify('success', 'Created music direction note.');
  };

  const handleSaveMusic = async () => {
    if (!musicDraft) return;
    const updated = { ...musicDraft, updatedAt: new Date().toISOString() };
    const parsed = musicDirectionSchema.safeParse(updated);
    if (!parsed.success) {
      notify('error', parsed.error.issues[0]?.message ?? 'Invalid music direction.');
      return;
    }
    await db.musicDirections.put(parsed.data);
    setMusicDraft(parsed.data);
    onDataChanged();
    notify('success', `Saved music direction "${parsed.data.title}".`);
  };

  const handleDeleteMusic = async (id: string) => {
    await db.musicDirections.delete(id);
    setMusicDraft(null);
    onDataChanged();
    notify('info', 'Deleted music direction.');
  };

  const handleNewMix = async () => {
    const now = new Date().toISOString();
    const record: AudioMixPlanRecord = {
      id: `mix-${Date.now()}`,
      projectId: project.id,
      title: `${project.title} — Mix Plan`,
      dialoguePriority: 'Lead foreground (-6 dBFS peak)',
      narrationPriority: 'Primary foreground (-6 to -8 dBFS)',
      ambienceLevel: 'Gentle bed (-26 dBFS)',
      sfxLevel: 'Natural accent (-16 dBFS)',
      musicLevel: 'Restrained underscore (-24 dBFS)',
      fadeInSec: 2,
      fadeOutSec: 3,
      crossfadeNotes: '1.5s ambience crossfade across scene cuts.',
      duckingNotes: 'Duck ambience & music 5 dB during narration.',
      spatialNotes: 'Voice centered; ambience stereo wide.',
      editableSpecText: '',
      createdAt: now,
      updatedAt: now,
    };
    record.editableSpecText = buildAudioMixSpecification(record, audioPlans, project.title);
    await db.audioMixPlans.put(record);
    setMixDraft({ ...record });
    onDataChanged();
    notify('success', 'Created audio mix plan.');
  };

  const handleGenerateMixSpec = () => {
    if (!mixDraft) return;
    const spec = buildAudioMixSpecification(mixDraft, audioPlans, project.title);
    setMixDraft({ ...mixDraft, editableSpecText: spec });
    notify('info', 'Generated editable audio mixing specification.');
  };

  const handleSaveMix = async () => {
    if (!mixDraft) return;
    const updated = {
      ...mixDraft,
      fadeInSec: Math.max(0, Number(mixDraft.fadeInSec) || 0),
      fadeOutSec: Math.max(0, Number(mixDraft.fadeOutSec) || 0),
      updatedAt: new Date().toISOString(),
    };
    const parsed = audioMixPlanSchema.safeParse(updated);
    if (!parsed.success) {
      notify('error', parsed.error.issues[0]?.message ?? 'Invalid mix plan.');
      return;
    }
    await db.audioMixPlans.put(parsed.data);
    setMixDraft(parsed.data);
    onDataChanged();
    notify('success', `Saved mix plan "${parsed.data.title}".`);
  };

  const handleDeleteMix = async (id: string) => {
    await db.audioMixPlans.delete(id);
    setMixDraft(null);
    onDataChanged();
    notify('info', 'Deleted audio mix plan.');
  };

  const anachronismCheck = musicDraft
    ? detectModernInstrumentAnachronism(
        musicDraft.instrumentation,
        musicDraft.historicalPeriodLabel,
        musicDraft.isArtisticInterpretation
      )
    : null;

  const inputCls = 'w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary';
  const labelCls = 'block text-[11px] font-medium text-sand-muted mb-1';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSubMode('voice')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              subMode === 'voice'
                ? 'bg-gold text-[#14130f]'
                : 'border border-border-subtle bg-surface text-sand-secondary hover:text-sand-primary'
            }`}
          >
            Voice Profiles ({voiceProfiles.length})
          </button>
          <button
            type="button"
            onClick={() => setSubMode('music')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              subMode === 'music'
                ? 'bg-gold text-[#14130f]'
                : 'border border-border-subtle bg-surface text-sand-secondary hover:text-sand-primary'
            }`}
          >
            Music Direction ({musicDirections.length})
          </button>
          <button
            type="button"
            onClick={() => setSubMode('mix')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              subMode === 'mix'
                ? 'bg-gold text-[#14130f]'
                : 'border border-border-subtle bg-surface text-sand-secondary hover:text-sand-primary'
            }`}
          >
            Audio Mix Plan ({audioMixPlans.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            void (subMode === 'voice' ? handleNewVoice() : subMode === 'music' ? handleNewMusic() : handleNewMix())
          }
          className="inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-sand-primary hover:bg-surface-hover"
        >
          <Plus className="h-3.5 w-3.5 text-gold" />
          {subMode === 'voice' ? 'New Voice Profile' : subMode === 'music' ? 'New Music Direction' : 'New Mix Plan'}
        </button>
      </div>

      {/* VOICE PROFILES */}
      {subMode === 'voice' && (
        <div className="space-y-3">
          <div className="rounded-md border border-border-subtle bg-[#161511] px-3.5 py-2.5 text-[11px] text-sand-muted">
            Voice continuity planning only — HIWS does not synthesize voices unless an authorized external provider is connected.
          </div>
          <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
            <div className="space-y-2 rounded-lg border border-border-subtle bg-surface p-3 h-fit">
              {voiceProfiles.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVoiceDraft({ ...v })}
                  className={`w-full rounded-md border px-3 py-2 text-left text-xs ${
                    voiceDraft?.id === v.id
                      ? 'border-gold/60 bg-gold-soft text-sand-primary'
                      : 'border-border-subtle bg-[#12120f] text-sand-secondary hover:text-sand-primary'
                  }`}
                >
                  <div className="font-medium truncate">{v.voiceIdentity}</div>
                  <div className="mt-0.5 text-[11px] text-sand-muted truncate">
                    {v.language} · {v.continuitySceneIds.length} scene(s)
                  </div>
                </button>
              ))}
            </div>

            {voiceDraft && (
              <div className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Mic className="h-4 w-4 text-gold" />
                    <h2 className="text-base font-semibold text-sand-primary">{voiceDraft.voiceIdentity}</h2>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete voice profile"
                    onClick={() => void handleDeleteVoice(voiceDraft.id)}
                    className="shrink-0 rounded-md border border-danger/40 p-1.5 text-danger hover:bg-danger-soft"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Voice Identity</label>
                    <input type="text" value={voiceDraft.voiceIdentity} onChange={(e) => setVoiceDraft({ ...voiceDraft, voiceIdentity: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Language</label>
                    <input type="text" value={voiceDraft.language} onChange={(e) => setVoiceDraft({ ...voiceDraft, language: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Accent</label>
                    <input type="text" value={voiceDraft.accent} onChange={(e) => setVoiceDraft({ ...voiceDraft, accent: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Age Impression</label>
                    <input type="text" value={voiceDraft.ageImpression} onChange={(e) => setVoiceDraft({ ...voiceDraft, ageImpression: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Pitch</label>
                    <input type="text" value={voiceDraft.pitch} onChange={(e) => setVoiceDraft({ ...voiceDraft, pitch: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Tone</label>
                    <input type="text" value={voiceDraft.tone} onChange={(e) => setVoiceDraft({ ...voiceDraft, tone: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Speaking Pace</label>
                    <input type="text" value={voiceDraft.speakingPace} onChange={(e) => setVoiceDraft({ ...voiceDraft, speakingPace: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Emotional Delivery</label>
                    <input type="text" value={voiceDraft.emotionalDelivery} onChange={(e) => setVoiceDraft({ ...voiceDraft, emotionalDelivery: e.target.value })} className={inputCls} />
                  </div>
                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className={labelCls}>Pronunciation Notes</label>
                    <textarea rows={2} value={voiceDraft.pronunciationNotes} onChange={(e) => setVoiceDraft({ ...voiceDraft, pronunciationNotes: e.target.value })} className={inputCls} />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-medium text-sand-muted">Continuity Across Scenes</div>
                  <div className="flex flex-wrap gap-2">
                    {scenes.map((sc) => {
                      const active = voiceDraft.continuitySceneIds.includes(sc.id);
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => toggleVoiceScene(sc.id)}
                          className={`rounded border px-2.5 py-1 text-xs ${
                            active
                              ? 'border-teal/60 bg-teal-soft text-teal-text'
                              : 'border-border-subtle bg-[#12120f] text-sand-secondary'
                          }`}
                        >
                          Scene {sc.sceneNumber} ({sc.sceneCode})
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-sand-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={voiceDraft.isDramatized}
                    onChange={(e) => setVoiceDraft({ ...voiceDraft, isDramatized: e.target.checked })}
                  />
                  Mark as dramatized / reconstructed voice (not a verbatim historical quote)
                </label>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void handleSaveVoice()}
                    className="inline-flex items-center gap-1.5 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Voice Profile
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MUSIC DIRECTION */}
      {subMode === 'music' && (
        <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
          <div className="space-y-2 rounded-lg border border-border-subtle bg-surface p-3 h-fit">
            {musicDirections.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMusicDraft({ ...m })}
                className={`w-full rounded-md border px-3 py-2 text-left text-xs ${
                  musicDraft?.id === m.id
                    ? 'border-gold/60 bg-gold-soft text-sand-primary'
                    : 'border-border-subtle bg-[#12120f] text-sand-secondary hover:text-sand-primary'
                }`}
              >
                <div className="font-medium truncate">{m.title}</div>
                <div className="mt-0.5 text-[11px] text-sand-muted truncate">
                  {m.isArtisticInterpretation ? 'Artistic Interpretation' : m.mood}
                </div>
              </button>
            ))}
          </div>

          {musicDraft && (
            <div className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Music className="h-4 w-4 text-gold" />
                  <h2 className="text-base font-semibold text-sand-primary">{musicDraft.title}</h2>
                </div>
                <button
                  type="button"
                  aria-label="Delete music direction"
                  onClick={() => void handleDeleteMusic(musicDraft.id)}
                  className="shrink-0 rounded-md border border-danger/40 p-1.5 text-danger hover:bg-danger-soft"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              {anachronismCheck && anachronismCheck.flagged.length > 0 && (
                <div className="rounded-md border border-gold/50 bg-[#1c1811] p-3 text-xs text-sand-secondary flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                  <span>{anachronismCheck.message}</span>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={labelCls}>Title</label>
                  <input type="text" value={musicDraft.title} onChange={(e) => setMusicDraft({ ...musicDraft, title: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Mood</label>
                  <input type="text" value={musicDraft.mood} onChange={(e) => setMusicDraft({ ...musicDraft, mood: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Tempo</label>
                  <input type="text" value={musicDraft.tempo} onChange={(e) => setMusicDraft({ ...musicDraft, tempo: e.target.value })} className={inputCls} />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Instrumentation</label>
                  <input type="text" value={musicDraft.instrumentation} onChange={(e) => setMusicDraft({ ...musicDraft, instrumentation: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Intensity</label>
                  <input type="text" value={musicDraft.intensity} onChange={(e) => setMusicDraft({ ...musicDraft, intensity: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Historical Period Reference</label>
                  <input type="text" value={musicDraft.historicalPeriodLabel} onChange={(e) => setMusicDraft({ ...musicDraft, historicalPeriodLabel: e.target.value })} className={inputCls} />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Cultural Context</label>
                  <input type="text" value={musicDraft.culturalContext} onChange={(e) => setMusicDraft({ ...musicDraft, culturalContext: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Scene Timing</label>
                  <input type="text" value={musicDraft.sceneTiming} onChange={(e) => setMusicDraft({ ...musicDraft, sceneTiming: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Transition</label>
                  <input type="text" value={musicDraft.transition} onChange={(e) => setMusicDraft({ ...musicDraft, transition: e.target.value })} className={inputCls} />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Silence Intervals</label>
                  <input type="text" value={musicDraft.silenceIntervals} onChange={(e) => setMusicDraft({ ...musicDraft, silenceIntervals: e.target.value })} className={inputCls} />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Historical Uncertainty Notes</label>
                  <textarea rows={2} value={musicDraft.historicalNotes} onChange={(e) => setMusicDraft({ ...musicDraft, historicalNotes: e.target.value })} className={inputCls} />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-sand-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={musicDraft.isArtisticInterpretation}
                  onChange={(e) => setMusicDraft({ ...musicDraft, isArtisticInterpretation: e.target.checked })}
                />
                Mark as artistic interpretation (historically uncertain musical choice)
              </label>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleSaveMusic()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Music Direction
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* AUDIO MIX PLAN */}
      {subMode === 'mix' && (
        <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
          <div className="space-y-2 rounded-lg border border-border-subtle bg-surface p-3 h-fit">
            {audioMixPlans.map((mx) => (
              <button
                key={mx.id}
                type="button"
                onClick={() => setMixDraft({ ...mx })}
                className={`w-full rounded-md border px-3 py-2 text-left text-xs ${
                  mixDraft?.id === mx.id
                    ? 'border-gold/60 bg-gold-soft text-sand-primary'
                    : 'border-border-subtle bg-[#12120f] text-sand-secondary hover:text-sand-primary'
                }`}
              >
                <div className="font-medium truncate">{mx.title}</div>
              </button>
            ))}
          </div>

          {mixDraft && (
            <div className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-gold" />
                  <h2 className="text-base font-semibold text-sand-primary">{mixDraft.title}</h2>
                </div>
                <button
                  type="button"
                  aria-label="Delete mix plan"
                  onClick={() => void handleDeleteMix(mixDraft.id)}
                  className="shrink-0 rounded-md border border-danger/40 p-1.5 text-danger hover:bg-danger-soft"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className={labelCls}>Mix Plan Title</label>
                  <input type="text" value={mixDraft.title} onChange={(e) => setMixDraft({ ...mixDraft, title: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Dialogue Priority</label>
                  <input type="text" value={mixDraft.dialoguePriority} onChange={(e) => setMixDraft({ ...mixDraft, dialoguePriority: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Narration Priority</label>
                  <input type="text" value={mixDraft.narrationPriority} onChange={(e) => setMixDraft({ ...mixDraft, narrationPriority: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Ambience Level</label>
                  <input type="text" value={mixDraft.ambienceLevel} onChange={(e) => setMixDraft({ ...mixDraft, ambienceLevel: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Sound Effect Level</label>
                  <input type="text" value={mixDraft.sfxLevel} onChange={(e) => setMixDraft({ ...mixDraft, sfxLevel: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Music Level</label>
                  <input type="text" value={mixDraft.musicLevel} onChange={(e) => setMixDraft({ ...mixDraft, musicLevel: e.target.value })} className={inputCls} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={labelCls}>Fade In (s)</label>
                    <input type="number" min={0} value={mixDraft.fadeInSec} onChange={(e) => setMixDraft({ ...mixDraft, fadeInSec: Number(e.target.value) })} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Fade Out (s)</label>
                    <input type="number" min={0} value={mixDraft.fadeOutSec} onChange={(e) => setMixDraft({ ...mixDraft, fadeOutSec: Number(e.target.value) })} className={inputCls} />
                  </div>
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className={labelCls}>Crossfade Notes</label>
                  <input type="text" value={mixDraft.crossfadeNotes} onChange={(e) => setMixDraft({ ...mixDraft, crossfadeNotes: e.target.value })} className={inputCls} />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className={labelCls}>Ducking Notes</label>
                  <input type="text" value={mixDraft.duckingNotes} onChange={(e) => setMixDraft({ ...mixDraft, duckingNotes: e.target.value })} className={inputCls} />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className={labelCls}>Stereo / Spatial Notes</label>
                  <input type="text" value={mixDraft.spatialNotes} onChange={(e) => setMixDraft({ ...mixDraft, spatialNotes: e.target.value })} className={inputCls} />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-[11px] font-medium text-sand-muted">Editable Audio Mix Specification</label>
                  <button
                    type="button"
                    onClick={handleGenerateMixSpec}
                    className="rounded-md border border-border-strong bg-[#12120f] px-3 py-1 text-[11px] text-sand-primary hover:bg-surface-hover"
                  >
                    Generate Mix Specification
                  </button>
                </div>
                <textarea
                  rows={9}
                  value={mixDraft.editableSpecText}
                  onChange={(e) => setMixDraft({ ...mixDraft, editableSpecText: e.target.value })}
                  placeholder="Click Generate Mix Specification to build an editable blueprint from your audio plans."
                  className={`${inputCls} font-mono leading-relaxed`}
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleSaveMix()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Mix Plan
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
