import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Copy, Download, Sparkles } from 'lucide-react';
import {
  CINEMA_AUDIO_PROMPT_TYPES,
  type AudioMixPlanRecord,
  type AudioPlanRecord,
  type CameraPlanRecord,
  type CinemaAudioPromptType,
  type CinematicLookRecord,
  type LensPresetRecord,
  type LightingPlanRecord,
  type MusicDirectionRecord,
  type ProductionProjectRecord,
  type ProductionSceneRecord,
  type ShotRecord,
  type SoundLibraryAssetRecord,
  type VoiceProfileRecord,
} from '../../types/models';
import {
  buildCinemaAudioPrompt,
  exportCinemaAudioPackageMarkdown,
  type CinemaAudioWarning,
} from '../../services/cinemaAudio';
import { triggerFileDownload } from '../../services/skillMarkdown';

interface IntegrationPromptsPanelProps {
  project: ProductionProjectRecord;
  scenes: ProductionSceneRecord[];
  shots: ShotRecord[];
  cameraPlans: CameraPlanRecord[];
  lensPresets: LensPresetRecord[];
  lightingPlans: LightingPlanRecord[];
  cinematicLooks: CinematicLookRecord[];
  audioPlans: AudioPlanRecord[];
  soundLibrary: SoundLibraryAssetRecord[];
  voiceProfiles: VoiceProfileRecord[];
  musicDirections: MusicDirectionRecord[];
  audioMixPlans: AudioMixPlanRecord[];
  warnings: CinemaAudioWarning[];
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function IntegrationPromptsPanel({
  project,
  scenes,
  shots,
  cameraPlans,
  lensPresets,
  lightingPlans,
  cinematicLooks,
  audioPlans,
  soundLibrary,
  voiceProfiles,
  musicDirections,
  audioMixPlans,
  warnings,
  notify,
}: IntegrationPromptsPanelProps) {
  const [selectedSceneId, setSelectedSceneId] = useState(scenes[0]?.id ?? '');
  const [selectedShotId, setSelectedShotId] = useState('');
  const [promptType, setPromptType] = useState<CinemaAudioPromptType>('Complete audiovisual scene');
  const [promptOutput, setPromptOutput] = useState('');
  const [safeguardNotice, setSafeguardNotice] = useState('');

  const activeScene = useMemo(
    () => scenes.find((s) => s.id === selectedSceneId) ?? scenes[0] ?? null,
    [scenes, selectedSceneId]
  );

  const sceneShots = useMemo(
    () => (activeScene ? shots.filter((sh) => sh.sceneId === activeScene.id) : []),
    [shots, activeScene]
  );

  const handleGeneratePrompt = () => {
    if (!activeScene) {
      notify('error', 'Select a scene first.');
      return;
    }
    const shot = sceneShots.find((sh) => sh.id === selectedShotId);
    const cam = cameraPlans.find((c) => (shot ? c.shotId === shot.id : c.sceneId === activeScene.id))
      ?? cameraPlans.find((c) => c.sceneId === activeScene.id);
    const lens = cam?.lensPresetId ? lensPresets.find((l) => l.id === cam.lensPresetId) : undefined;
    const light = lightingPlans.find((l) => (shot ? l.shotId === shot.id : l.sceneId === activeScene.id))
      ?? lightingPlans.find((l) => l.sceneId === activeScene.id);
    const look = light?.lookPresetId ? cinematicLooks.find((lk) => lk.id === light.lookPresetId) : undefined;
    const scAudio = audioPlans.filter((a) => a.sceneId === activeScene.id);
    const linkedVoices = voiceProfiles.filter(
      (v) => v.continuitySceneIds.includes(activeScene.id) || scAudio.some((a) => a.voiceProfileId === v.id)
    );
    const music = musicDirections.find((m) => m.sceneId === activeScene.id) ?? musicDirections[0];
    const mix = audioMixPlans.find((mx) => mx.sceneId === activeScene.id) ?? audioMixPlans[0];

    const res = buildCinemaAudioPrompt(promptType, {
      project,
      scene: activeScene,
      shot,
      cameraPlan: cam,
      lensPreset: lens,
      lightingPlan: light,
      lookPreset: look,
      audioPlans: scAudio,
      voiceProfiles: linkedVoices,
      musicDirection: music,
      audioMixPlan: mix,
    });
    setPromptOutput(res.prompt);
    setSafeguardNotice(res.safeguard.blocked ? res.safeguard.message : '');
    if (res.safeguard.blocked) {
      notify('error', res.safeguard.message);
    } else {
      notify('success', `Generated "${promptType}" prompt. Edit freely before copying.`);
    }
  };

  const handleCopyPrompt = async () => {
    if (!promptOutput.trim()) return;
    try {
      await navigator.clipboard.writeText(promptOutput);
      notify('success', 'Copied prompt to clipboard.');
    } catch {
      notify('info', 'Copy manually from the prompt box.');
    }
  };

  const handleExportMd = () => {
    const md = exportCinemaAudioPackageMarkdown({
      project,
      scenes,
      cameraPlans,
      lensPresets,
      lightingPlans,
      cinematicLooks,
      audioPlans,
      soundLibrary,
      voiceProfiles,
      musicDirections,
      audioMixPlans,
    });
    const safeSlug = project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'hiws-project';
    triggerFileDownload(md, `${safeSlug}-cinema-audio-package.md`, 'text/markdown');
    notify('success', 'Exported Cinematography & Audio package (MD).');
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(
      {
        format: 'hiws-cinema-audio-package',
        exportedAt: new Date().toISOString(),
        project: { id: project.id, title: project.title, historicalPeriod: project.historicalPeriod },
        cameraPlans,
        lensPresets,
        lightingPlans,
        cinematicLooks,
        audioPlans,
        soundLibrary,
        voiceProfiles,
        musicDirections,
        audioMixPlans,
      },
      null,
      2
    );
    const safeSlug = project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'hiws-project';
    triggerFileDownload(payload, `${safeSlug}-cinema-audio-package.json`, 'application/json');
    notify('success', 'Exported Cinematography & Audio package (JSON).');
  };

  const inputCls = 'w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary';

  return (
    <div className="space-y-5">
      {/* Scene integration matrix */}
      <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-sand-primary">Scene & Shot Integration Overview</h2>
            <p className="text-xs text-sand-muted">Shows linked camera, lighting, audio, voice, music, and SFX plans per scene.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportMd}
              className="inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary hover:bg-surface-hover"
            >
              <Download className="h-3.5 w-3.5 text-gold" />
              Export Package (MD)
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary hover:bg-surface-hover"
            >
              <Download className="h-3.5 w-3.5 text-teal-text" />
              Export JSON
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {scenes.map((sc) => {
            const scCam = cameraPlans.filter((c) => c.sceneId === sc.id).length;
            const scLight = lightingPlans.filter((l) => l.sceneId === sc.id).length;
            const scAud = audioPlans.filter((a) => a.sceneId === sc.id).length;
            const scVoice = voiceProfiles.filter((v) => v.continuitySceneIds.includes(sc.id)).length;
            const scMus = musicDirections.filter((m) => m.sceneId === sc.id).length;
            return (
              <div key={sc.id} className="rounded-md border border-border-subtle bg-[#12120f] p-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-sand-primary">
                    Scene {sc.sceneNumber}: {sc.title} <span className="font-mono text-[10px] text-sand-muted">({sc.sceneCode})</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <span className={`rounded border px-2 py-0.5 ${scCam > 0 ? 'border-teal/40 bg-teal-soft text-teal-text' : 'border-gold/40 bg-gold-soft text-gold'}`}>
                    Cam: {scCam}
                  </span>
                  <span className={`rounded border px-2 py-0.5 ${scLight > 0 ? 'border-teal/40 bg-teal-soft text-teal-text' : 'border-gold/40 bg-gold-soft text-gold'}`}>
                    Light: {scLight}
                  </span>
                  <span className={`rounded border px-2 py-0.5 ${scAud > 0 ? 'border-teal/40 bg-teal-soft text-teal-text' : 'border-gold/40 bg-gold-soft text-gold'}`}>
                    Audio: {scAud}
                  </span>
                  <span className="rounded border border-border-subtle bg-surface px-2 py-0.5 text-sand-secondary">
                    Voices: {scVoice}
                  </span>
                  <span className="rounded border border-border-subtle bg-surface px-2 py-0.5 text-sand-secondary">
                    Music: {scMus}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Missing info warnings */}
      <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-sand-primary">Missing Production Info Warnings ({warnings.length})</h3>
          {warnings.length === 0 && (
            <span className="inline-flex items-center gap-1 text-xs text-teal-text">
              <CheckCircle2 className="h-3.5 w-3.5" /> Complete
            </span>
          )}
        </div>
        {warnings.length === 0 ? (
          <p className="text-xs text-sand-muted">All scenes and shots have connected cinematography and audio plans.</p>
        ) : (
          <div className="space-y-1.5">
            {warnings.map((w) => (
              <div key={w.id} className="rounded border border-gold/30 bg-[#1c1811] px-3 py-2 text-xs text-sand-secondary flex items-start gap-2">
                <AlertTriangle className="h-3.5 w-3.5 text-gold shrink-0 mt-0.5" />
                <span>
                  <strong className="text-sand-primary">{w.targetLabel}:</strong> {w.message}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 8-Type Structured Prompt Generator */}
      <div className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-sand-primary">Cinematography & Audio Prompt Generator</h2>
            <p className="text-xs text-sand-muted">Generates 8 structured planning prompt types. Editable & copyable; Islamic visual safeguards enforced.</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleGeneratePrompt}
              className="inline-flex items-center gap-1.5 rounded-md bg-gold px-3.5 py-1.5 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Generate Prompt
            </button>
            <button
              type="button"
              onClick={() => void handleCopyPrompt()}
              disabled={!promptOutput.trim()}
              className="inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary hover:bg-surface-hover disabled:opacity-50"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-[11px] font-medium text-sand-muted mb-1">Prompt Type</label>
            <select
              value={promptType}
              onChange={(e) => setPromptType(e.target.value as CinemaAudioPromptType)}
              className={inputCls}
            >
              {CINEMA_AUDIO_PROMPT_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-sand-muted mb-1">Scene</label>
            <select
              value={activeScene?.id ?? ''}
              onChange={(e) => {
                setSelectedSceneId(e.target.value);
                setSelectedShotId('');
              }}
              className={inputCls}
            >
              {scenes.map((sc) => (
                <option key={sc.id} value={sc.id}>Scene {sc.sceneNumber}: {sc.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-sand-muted mb-1">Shot (Optional)</label>
            <select
              value={selectedShotId}
              onChange={(e) => setSelectedShotId(e.target.value)}
              className={inputCls}
            >
              <option value="">Whole scene</option>
              {sceneShots.map((sh) => (
                <option key={sh.id} value={sh.id}>{sh.shotCode} · {sh.shotType}</option>
              ))}
            </select>
          </div>
        </div>

        {safeguardNotice && (
          <div className="rounded border border-danger/50 bg-danger-soft px-3 py-2 text-xs text-sand-primary">
            {safeguardNotice}
          </div>
        )}

        <textarea
          rows={14}
          value={promptOutput}
          onChange={(e) => setPromptOutput(e.target.value)}
          placeholder="Select a prompt type and scene, then click Generate Prompt."
          className={`${inputCls} font-mono leading-relaxed`}
        />
      </div>
    </div>
  );
}
