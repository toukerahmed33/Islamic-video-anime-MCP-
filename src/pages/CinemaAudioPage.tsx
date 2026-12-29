import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Clapperboard } from 'lucide-react';
import { db } from '../db/database';
import {
  CAMERA_MOVEMENTS,
  type AudioMixPlanRecord,
  type AudioPlanRecord,
  type CameraPlanRecord,
  type CinematicLookRecord,
  type LensPresetRecord,
  type LightingPlanRecord,
  type MusicDirectionRecord,
  type ProductionProjectRecord,
  type ProductionSceneRecord,
  type ShotRecord,
  type SoundLibraryAssetRecord,
  type VoiceProfileRecord,
} from '../types/models';
import { computeProjectDurations } from '../services/sceneBuilder';
import { getCinemaAudioIntegrationWarnings } from '../services/cinemaAudio';
import { CameraLensPanel } from '../components/cinema-audio/CameraLensPanel';
import { LightingLooksPanel } from '../components/cinema-audio/LightingLooksPanel';
import { AudioSoundPanel } from '../components/cinema-audio/AudioSoundPanel';
import { VoiceMusicMixPanel } from '../components/cinema-audio/VoiceMusicMixPanel';
import { IntegrationPromptsPanel } from '../components/cinema-audio/IntegrationPromptsPanel';

type StudioTab = 'dashboard' | 'camera' | 'lighting' | 'audio' | 'voice-mix' | 'integration';

const TABS: Array<{ id: StudioTab; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'camera', label: 'Camera & Lenses' },
  { id: 'lighting', label: 'Lighting & Looks' },
  { id: 'audio', label: 'Audio & Sound' },
  { id: 'voice-mix', label: 'Voice, Music & Mix' },
  { id: 'integration', label: 'Integration & Prompts' },
];

interface CinemaAudioPageProps {
  revision: number;
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function CinemaAudioPage({ revision, onDataChanged, notify }: CinemaAudioPageProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>('dashboard');
  const [loading, setLoading] = useState(true);
  const initialLoadedRef = useRef(false);

  const [projects, setProjects] = useState<ProductionProjectRecord[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [scenes, setScenes] = useState<ProductionSceneRecord[]>([]);
  const [shots, setShots] = useState<ShotRecord[]>([]);
  const [cameraPlans, setCameraPlans] = useState<CameraPlanRecord[]>([]);
  const [lensPresets, setLensPresets] = useState<LensPresetRecord[]>([]);
  const [lightingPlans, setLightingPlans] = useState<LightingPlanRecord[]>([]);
  const [cinematicLooks, setCinematicLooks] = useState<CinematicLookRecord[]>([]);
  const [audioPlans, setAudioPlans] = useState<AudioPlanRecord[]>([]);
  const [soundLibrary, setSoundLibrary] = useState<SoundLibraryAssetRecord[]>([]);
  const [voiceProfiles, setVoiceProfiles] = useState<VoiceProfileRecord[]>([]);
  const [musicDirections, setMusicDirections] = useState<MusicDirectionRecord[]>([]);
  const [audioMixPlans, setAudioMixPlans] = useState<AudioMixPlanRecord[]>([]);

  const loadAll = useCallback(
    async (isInitial: boolean) => {
      if (isInitial) setLoading(true);
      try {
        const [
          projRows,
          sceneRows,
          shotRows,
          camRows,
          lensRows,
          lightRows,
          lookRows,
          audRows,
          sndRows,
          voiceRows,
          musRows,
          mixRows,
        ] = await Promise.all([
          db.productionProjects.toArray(),
          db.productionScenes.toArray(),
          db.shots.toArray(),
          db.cameraPlans.toArray(),
          db.lensPresets.toArray(),
          db.lightingPlans.toArray(),
          db.cinematicLooks.toArray(),
          db.audioPlans.toArray(),
          db.soundLibrary.toArray(),
          db.voiceProfiles.toArray(),
          db.musicDirections.toArray(),
          db.audioMixPlans.toArray(),
        ]);
        setProjects(projRows);
        setSelectedProjectId((prev) => (prev && projRows.some((p) => p.id === prev) ? prev : projRows[0]?.id ?? ''));
        setScenes(sceneRows);
        setShots(shotRows);
        setCameraPlans(camRows);
        setLensPresets([...lensRows].sort((a, b) => a.focalLengthMm - b.focalLengthMm));
        setLightingPlans(lightRows);
        setCinematicLooks(lookRows);
        setAudioPlans(audRows);
        setSoundLibrary(sndRows);
        setVoiceProfiles(voiceRows);
        setMusicDirections(musRows);
        setAudioMixPlans(mixRows);
      } catch (err) {
        notify('error', `Failed to load Cinematography & Audio Engine: ${err instanceof Error ? err.message : 'error'}`);
      } finally {
        if (isInitial) setLoading(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    const isInitial = !initialLoadedRef.current;
    initialLoadedRef.current = true;
    void loadAll(isInitial);
  }, [loadAll, revision]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? projects[0] ?? null,
    [projects, selectedProjectId]
  );

  const pScenes = useMemo(() => scenes.filter((s) => s.projectId === activeProject?.id).sort((a, b) => a.sceneNumber - b.sceneNumber), [scenes, activeProject]);
  const pShots = useMemo(() => shots.filter((s) => s.projectId === activeProject?.id), [shots, activeProject]);
  const pCam = useMemo(() => cameraPlans.filter((c) => c.projectId === activeProject?.id), [cameraPlans, activeProject]);
  const pLight = useMemo(() => lightingPlans.filter((l) => l.projectId === activeProject?.id), [lightingPlans, activeProject]);
  const pAudio = useMemo(() => audioPlans.filter((a) => a.projectId === activeProject?.id), [audioPlans, activeProject]);
  const pVoice = useMemo(() => voiceProfiles.filter((v) => v.projectId === activeProject?.id), [voiceProfiles, activeProject]);
  const pMusic = useMemo(() => musicDirections.filter((m) => m.projectId === activeProject?.id), [musicDirections, activeProject]);
  const pMix = useMemo(() => audioMixPlans.filter((mx) => mx.projectId === activeProject?.id), [audioMixPlans, activeProject]);

  const sceneEffectiveDurations = useMemo(() => {
    const summary = computeProjectDurations(pScenes, pShots, activeProject?.targetDurationSec ?? 0);
    const map: Record<string, number> = {};
    for (const [id, val] of Object.entries(summary.sceneTotals)) {
      map[id] = val.effectiveSec;
    }
    return map;
  }, [pScenes, pShots, activeProject]);

  const warnings = useMemo(
    () =>
      getCinemaAudioIntegrationWarnings({
        scenes: pScenes,
        shots: pShots,
        cameraPlans: pCam,
        lightingPlans: pLight,
        audioPlans: pAudio,
        voiceProfiles: pVoice,
        musicDirections: pMusic,
        audioMixPlans: pMix,
      }),
    [pScenes, pShots, pCam, pLight, pAudio, pVoice, pMusic, pMix]
  );

  const recentlyEdited = useMemo(() => {
    const items = [
      ...pCam.map((c) => ({ id: c.id, title: c.title, type: 'Camera Plan', updatedAt: c.updatedAt })),
      ...pLight.map((l) => ({ id: l.id, title: l.title, type: 'Lighting Plan', updatedAt: l.updatedAt })),
      ...pAudio.map((a) => ({ id: a.id, title: a.trackName, type: `Audio (${a.type})`, updatedAt: a.updatedAt })),
      ...pVoice.map((v) => ({ id: v.id, title: v.voiceIdentity, type: 'Voice Profile', updatedAt: v.updatedAt })),
      ...pMusic.map((m) => ({ id: m.id, title: m.title, type: 'Music Direction', updatedAt: m.updatedAt })),
      ...pMix.map((mx) => ({ id: mx.id, title: mx.title, type: 'Mix Plan', updatedAt: mx.updatedAt })),
    ];
    return items.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 8);
  }, [pCam, pLight, pAudio, pVoice, pMusic, pMix]);

  if (loading) {
    return (
      <div className="flex min-h-[30vh] items-center justify-center text-sm text-sand-muted">
        Loading Cinematography & Audio Production Engine…
      </div>
    );
  }

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-sand-primary">
            Cinematography & Audio Production Engine
          </h1>
          <p className="mt-1 text-sm text-sand-secondary">
            Plan camera optics, lighting setups, cinematic looks, sound layers, voice continuity, music direction, and mixing specs linked to Scene Builder.
          </p>
        </div>
        {projects.length > 0 && (
          <select
            value={activeProject?.id ?? ''}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            aria-label="Active production project"
            className="rounded-md border border-border-strong bg-surface px-3 py-2 text-xs text-sand-primary max-w-full sm:max-w-[260px]"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </select>
        )}
      </div>

      {/* Responsive wrapping tab bar (zero horizontal overflow on 390px) */}
      <div className="flex flex-wrap gap-1.5 border-b border-border-subtle pb-3" role="tablist" aria-label="Cinematography and Audio Sections">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-gold text-[#14130f]'
                : 'border border-border-subtle bg-surface text-sand-secondary hover:bg-surface-hover hover:text-sand-primary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {!activeProject ? (
        <div className="rounded-lg border border-border-subtle bg-surface p-6 text-sm text-sand-secondary">
          No production project found. Create a project in Scene Builder first.
        </div>
      ) : (
        <>
          {activeTab === 'dashboard' && (
            <div className="space-y-5">
              <div className="rounded-lg border border-gold/40 bg-[#1c1811] p-4 text-xs leading-relaxed text-sand-secondary flex items-start gap-3">
                <Clapperboard className="h-5 w-5 text-gold shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-sand-primary">
                    Pre-Production Planning & Prompt Engineering Only
                  </div>
                  <p className="mt-0.5">
                    This engine does not render footage, synthesize voices, compose finished music, download copyrighted audio, or mix audio files. All presets and specs are stored locally in IndexedDB.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: 'Camera Plans', value: pCam.length },
                  { label: 'Shot Compositions', value: pShots.length },
                  { label: 'Lighting Setups', value: pLight.length },
                  { label: 'Lens Presets', value: lensPresets.length },
                  { label: 'Movement Presets', value: CAMERA_MOVEMENTS.length },
                  { label: 'Audio Plans', value: pAudio.length },
                  { label: 'Sound Library', value: soundLibrary.length },
                  { label: 'Cinematic Looks', value: cinematicLooks.length },
                ].map((kpi) => (
                  <div key={kpi.label} className="rounded-lg border border-border-subtle bg-surface p-4">
                    <div className="text-[11px] text-sand-muted">{kpi.label}</div>
                    <div className="mt-1 font-mono text-2xl font-semibold text-sand-primary">{kpi.value}</div>
                  </div>
                ))}
              </div>

              <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-sand-primary">Recently Edited Production Plans</h2>
                  <span className="text-[11px] text-sand-muted">{warnings.length} integration warning(s)</span>
                </div>
                {recentlyEdited.length === 0 ? (
                  <p className="text-xs text-sand-muted">No plans created yet for this project.</p>
                ) : (
                  <div className="divide-y divide-border-subtle">
                    {recentlyEdited.map((item) => (
                      <div key={`${item.type}-${item.id}`} className="py-2 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <span className="font-medium text-sand-primary truncate">{item.title}</span>
                          <span className="ml-2 text-[11px] text-teal-text">{item.type}</span>
                        </div>
                        <span className="font-mono text-[10px] text-sand-muted shrink-0">
                          {new Date(item.updatedAt).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'camera' && (
            <CameraLensPanel
              project={activeProject}
              scenes={pScenes}
              shots={pShots}
              cameraPlans={pCam}
              lensPresets={lensPresets}
              onDataChanged={onDataChanged}
              notify={notify}
            />
          )}

          {activeTab === 'lighting' && (
            <LightingLooksPanel
              project={activeProject}
              scenes={pScenes}
              shots={pShots}
              lightingPlans={pLight}
              cinematicLooks={cinematicLooks}
              onDataChanged={onDataChanged}
              notify={notify}
            />
          )}

          {activeTab === 'audio' && (
            <AudioSoundPanel
              project={activeProject}
              scenes={pScenes}
              sceneEffectiveDurations={sceneEffectiveDurations}
              audioPlans={pAudio}
              soundLibrary={soundLibrary}
              voiceProfiles={pVoice}
              onDataChanged={onDataChanged}
              notify={notify}
            />
          )}

          {activeTab === 'voice-mix' && (
            <VoiceMusicMixPanel
              project={activeProject}
              scenes={pScenes}
              audioPlans={pAudio}
              voiceProfiles={pVoice}
              musicDirections={pMusic}
              audioMixPlans={pMix}
              onDataChanged={onDataChanged}
              notify={notify}
            />
          )}

          {activeTab === 'integration' && (
            <IntegrationPromptsPanel
              project={activeProject}
              scenes={pScenes}
              shots={pShots}
              cameraPlans={pCam}
              lensPresets={lensPresets}
              lightingPlans={pLight}
              cinematicLooks={cinematicLooks}
              audioPlans={pAudio}
              soundLibrary={soundLibrary}
              voiceProfiles={pVoice}
              musicDirections={pMusic}
              audioMixPlans={pMix}
              warnings={warnings}
              notify={notify}
            />
          )}
        </>
      )}
    </div>
  );
}
