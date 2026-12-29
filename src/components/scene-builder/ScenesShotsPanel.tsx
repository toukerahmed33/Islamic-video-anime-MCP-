import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Plus, RefreshCw, Save, Sparkles, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import {
  CAMERA_MOVEMENTS,
  CINEMATIC_PROMPT_TYPES,
  SHOT_TYPES,
  type ArchitectureProfileRecord,
  type CameraMovement,
  type CharacterConsistencySheetRecord,
  type CinematicPromptType,
  type CostumeProfileRecord,
  type HistoricalSourceRecord,
  type ProductionProjectRecord,
  type ProductionSceneRecord,
  type SceneContinuityRecord,
  type ShotRecord,
  type ShotType,
  type VisualCharacterProfileRecord,
  type VisualEnvironmentProfileRecord,
} from '../../types/models';
import { productionSceneSchema, shotRecordSchema } from '../../validators/schemas';
import { buildCinematicScenePrompt, snapshotForScene } from '../../services/sceneBuilder';
import { ConfirmDialog } from '../ConfirmDialog';
import {
  BTN_DANGER,
  BTN_PRIMARY,
  BTN_SECONDARY,
  INPUT_CLASS,
  LABEL_CLASS,
  SafeguardBanner,
  TEXTAREA_CLASS,
} from '../visual/shared';

interface ScenesShotsPanelProps {
  project: ProductionProjectRecord;
  scenes: ProductionSceneRecord[];
  shots: ShotRecord[];
  continuity: SceneContinuityRecord[];
  characters: VisualCharacterProfileRecord[];
  sheets: CharacterConsistencySheetRecord[];
  costumes: CostumeProfileRecord[];
  architecture: ArchitectureProfileRecord[];
  environments: VisualEnvironmentProfileRecord[];
  sources: HistoricalSourceRecord[];
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

function makeEmptyScene(project: ProductionProjectRecord, nextNum: number): ProductionSceneRecord {
  const now = new Date().toISOString();
  return {
    id: `pscn-${crypto.randomUUID().slice(0, 8)}`,
    projectId: project.id,
    sceneCode: `SC-${String(nextNum).padStart(3, '0')}`,
    sceneNumber: nextNum,
    title: '',
    description: '',
    period: project.historicalPeriod,
    location: '',
    timeOfDay: '',
    weather: '',
    lightingSummary: '',
    charactersText: '',
    environmentText: '',
    action: '',
    dialogue: '',
    narration: '',
    soundEffects: '',
    musicDirection: '',
    props: '',
    transitionNote: '',
    estimatedDurationSec: 15,
    continuityNotes: '',
    linkedCharacterIds: [],
    linkedCostumeIds: [],
    linkedArchitectureIds: [],
    linkedEnvironmentIds: [],
    linkedKnowledgeSourceIds: [],
    linkedSnapshots: {
      characterUpdatedAt: {},
      costumeUpdatedAt: {},
      architectureUpdatedAt: {},
      environmentUpdatedAt: {},
      knowledgeUpdatedAt: {},
    },
    createdAt: now,
    updatedAt: now,
  };
}

function makeEmptyShot(projectId: string, scene: ProductionSceneRecord, nextNum: number): ShotRecord {
  const now = new Date().toISOString();
  return {
    id: `shot-${crypto.randomUUID().slice(0, 8)}`,
    projectId,
    sceneId: scene.id,
    shotCode: `SH-${String(scene.sceneNumber).padStart(2, '0')}${String.fromCharCode(64 + Math.min(26, nextNum))}`,
    shotNumber: nextNum,
    shotType: 'Medium shot',
    cameraAngle: 'Eye-level',
    cameraMovement: 'Static',
    lensSuggestion: '35mm',
    subject: '',
    action: '',
    composition: '',
    lighting: scene.lightingSummary || '',
    durationSec: 6,
    transition: 'Cut',
    dialogueOrNarration: '',
    audioCues: '',
    visualPrompt: '',
    promptType: 'Individual image frame',
    createdAt: now,
    updatedAt: now,
  };
}

function toggleId(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

export function ScenesShotsPanel({
  project,
  scenes,
  shots,
  continuity,
  characters,
  sheets,
  costumes,
  architecture,
  environments,
  sources,
  onDataChanged,
  notify,
}: ScenesShotsPanelProps) {
  const sortedScenes = useMemo(
    () => [...scenes].sort((a, b) => a.sceneNumber - b.sceneNumber),
    [scenes]
  );

  const [selectedSceneId, setSelectedSceneId] = useState(sortedScenes[0]?.id ?? '');
  const [sceneDraft, setSceneDraft] = useState<ProductionSceneRecord>(() =>
    sortedScenes[0] ? structuredClone(sortedScenes[0]) : makeEmptyScene(project, 1)
  );
  const [isNewScene, setIsNewScene] = useState(sortedScenes.length === 0);
  const [subView, setSubView] = useState<'scene' | 'shots'>('scene');

  const sceneShots = useMemo(
    () => shots.filter((s) => s.sceneId === sceneDraft.id).sort((a, b) => a.shotNumber - b.shotNumber),
    [shots, sceneDraft.id]
  );
  const [shotDraft, setShotDraft] = useState<ShotRecord>(() =>
    sceneShots[0] ? structuredClone(sceneShots[0]) : makeEmptyShot(project.id, sceneDraft, 1)
  );
  const [isNewShot, setIsNewShot] = useState(sceneShots.length === 0);
  const [errors, setErrors] = useState<string[]>([]);
  const [deleteSceneTarget, setDeleteSceneTarget] = useState<ProductionSceneRecord | null>(null);
  const [deleteShotTarget, setDeleteShotTarget] = useState<ShotRecord | null>(null);

  const selectScene = (sc: ProductionSceneRecord) => {
    setSelectedSceneId(sc.id);
    setSceneDraft(structuredClone(sc));
    setIsNewScene(false);
    setErrors([]);
    const matching = shots.filter((s) => s.sceneId === sc.id).sort((a, b) => a.shotNumber - b.shotNumber);
    if (matching[0]) {
      setShotDraft(structuredClone(matching[0]));
      setIsNewShot(false);
    } else {
      setShotDraft(makeEmptyShot(project.id, sc, 1));
      setIsNewShot(true);
    }
  };

  const handleSaveScene = async () => {
    const snapshots = snapshotForScene(
      {
        characters: sceneDraft.linkedCharacterIds,
        costumes: sceneDraft.linkedCostumeIds,
        architecture: sceneDraft.linkedArchitectureIds,
        environments: sceneDraft.linkedEnvironmentIds,
        sources: sceneDraft.linkedKnowledgeSourceIds,
      },
      { characters, costumes, architecture, environments, sources }
    );

    const candidate: ProductionSceneRecord = {
      ...sceneDraft,
      linkedSnapshots: {
        characterUpdatedAt: { ...sceneDraft.linkedSnapshots.characterUpdatedAt, ...snapshots.characterUpdatedAt },
        costumeUpdatedAt: { ...sceneDraft.linkedSnapshots.costumeUpdatedAt, ...snapshots.costumeUpdatedAt },
        architectureUpdatedAt: { ...sceneDraft.linkedSnapshots.architectureUpdatedAt, ...snapshots.architectureUpdatedAt },
        environmentUpdatedAt: { ...sceneDraft.linkedSnapshots.environmentUpdatedAt, ...snapshots.environmentUpdatedAt },
        knowledgeUpdatedAt: { ...sceneDraft.linkedSnapshots.knowledgeUpdatedAt, ...snapshots.knowledgeUpdatedAt },
      },
      updatedAt: new Date().toISOString(),
    };

    const parsed = productionSceneSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
      return;
    }
    await db.productionScenes.put(parsed.data);
    setErrors([]);
    setSelectedSceneId(parsed.data.id);
    setIsNewScene(false);
    setSceneDraft(parsed.data);
    onDataChanged();
    notify('success', `Saved Scene ${parsed.data.sceneNumber}: "${parsed.data.title}".`);
  };

  const handleDuplicateScene = async (sc: ProductionSceneRecord) => {
    const now = new Date().toISOString();
    const nextNum = sortedScenes.length + 1;
    const dup: ProductionSceneRecord = {
      ...structuredClone(sc),
      id: `pscn-${crypto.randomUUID().slice(0, 8)}`,
      sceneCode: `SC-${String(nextNum).padStart(3, '0')}`,
      sceneNumber: nextNum,
      title: `${sc.title} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    await db.productionScenes.put(dup);
    onDataChanged();
    selectScene(dup);
    notify('success', `Duplicated scene as Scene ${nextNum}.`);
  };

  const handleMoveScene = async (sc: ProductionSceneRecord, dir: -1 | 1) => {
    const idx = sortedScenes.findIndex((x) => x.id === sc.id);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= sortedScenes.length) return;
    const reordered = [...sortedScenes];
    [reordered[idx], reordered[targetIdx]] = [reordered[targetIdx], reordered[idx]];
    const updates = reordered.map((item, i) => ({
      ...item,
      sceneNumber: i + 1,
      sceneCode: `SC-${String(i + 1).padStart(3, '0')}`,
      updatedAt: new Date().toISOString(),
    }));
    await db.productionScenes.bulkPut(updates);
    onDataChanged();
    notify('success', 'Updated scene order.');
  };

  const handleDeleteScene = async () => {
    if (!deleteSceneTarget) return;
    await db.productionScenes.delete(deleteSceneTarget.id);
    await db.shots.where('sceneId').equals(deleteSceneTarget.id).delete();
    setDeleteSceneTarget(null);
    onDataChanged();
    const rest = sortedScenes.filter((s) => s.id !== deleteSceneTarget.id);
    if (rest[0]) selectScene(rest[0]);
    else {
      const fresh = makeEmptyScene(project, 1);
      setSceneDraft(fresh);
      setIsNewScene(true);
    }
    notify('success', `Deleted "${deleteSceneTarget.title}".`);
  };

  const handleSaveShot = async () => {
    if (isNewScene) {
      notify('info', 'Save the scene first before adding shots.');
      return;
    }
    const candidate: ShotRecord = {
      ...shotDraft,
      sceneId: sceneDraft.id,
      projectId: project.id,
      updatedAt: new Date().toISOString(),
    };
    const parsed = shotRecordSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `shot.${i.path.join('.')}: ${i.message}`));
      return;
    }
    await db.shots.put(parsed.data);
    setErrors([]);
    setIsNewShot(false);
    setShotDraft(parsed.data);
    onDataChanged();
    notify('success', `Saved shot ${parsed.data.shotCode}.`);
  };

  const handleGenerateShotPrompt = () => {
    const promptType: CinematicPromptType = shotDraft.promptType ?? 'Individual image frame';
    const linkedChars = characters.filter((c) => sceneDraft.linkedCharacterIds.includes(c.id));
    const linkedCosts = costumes.filter((c) => sceneDraft.linkedCostumeIds.includes(c.id));
    const linkedEnvs = environments.filter((e) => sceneDraft.linkedEnvironmentIds.includes(e.id));
    const contRec = continuity.find((c) => c.sceneId === sceneDraft.id);

    const built = buildCinematicScenePrompt({
      promptType,
      project,
      scene: sceneDraft,
      shot: shotDraft,
      characters: linkedChars,
      sheets,
      costumes: linkedCosts,
      environments: linkedEnvs,
      continuity: contRec,
    });
    setShotDraft({ ...shotDraft, visualPrompt: built.compiledText });
    if (built.safeguard.blocked) {
      notify('error', 'Prompt blocked by Islamic Visual Safeguard.');
    } else {
      notify('success', 'Generated 13-section cinematic prompt. Edit freely before copying.');
    }
  };

  const handleDeleteShot = async () => {
    if (!deleteShotTarget) return;
    await db.shots.delete(deleteShotTarget.id);
    setDeleteShotTarget(null);
    onDataChanged();
    const rest = sceneShots.filter((s) => s.id !== deleteShotTarget.id);
    if (rest[0]) {
      setShotDraft(structuredClone(rest[0]));
      setIsNewShot(false);
    } else {
      setShotDraft(makeEmptyShot(project.id, sceneDraft, 1));
      setIsNewShot(true);
    }
    notify('success', `Deleted shot ${deleteShotTarget.shotCode}.`);
  };

  const promptSafeguard = useMemo(
    () =>
      buildCinematicScenePrompt({
        promptType: shotDraft.promptType ?? 'Individual image frame',
        project,
        scene: sceneDraft,
        shot: shotDraft,
      }).safeguard,
    [project, sceneDraft, shotDraft]
  );

  // Detect stale linked profiles
  const staleProfileNames = useMemo(() => {
    const out: string[] = [];
    const s = sceneDraft.linkedSnapshots;
    for (const id of sceneDraft.linkedCharacterIds) {
      const ch = characters.find((c) => c.id === id);
      if (ch && s.characterUpdatedAt[id] && ch.updatedAt > s.characterUpdatedAt[id]) out.push(`Character: ${ch.name}`);
    }
    for (const id of sceneDraft.linkedCostumeIds) {
      const co = costumes.find((c) => c.id === id);
      if (co && s.costumeUpdatedAt[id] && co.updatedAt > s.costumeUpdatedAt[id]) out.push(`Costume: ${co.name}`);
    }
    for (const id of sceneDraft.linkedArchitectureIds) {
      const ar = architecture.find((a) => a.id === id);
      if (ar && s.architectureUpdatedAt[id] && ar.updatedAt > s.architectureUpdatedAt[id]) out.push(`Architecture: ${ar.name}`);
    }
    for (const id of sceneDraft.linkedEnvironmentIds) {
      const ev = environments.find((e) => e.id === id);
      if (ev && s.environmentUpdatedAt[id] && ev.updatedAt > s.environmentUpdatedAt[id]) out.push(`Environment: ${ev.name}`);
    }
    return out;
  }, [sceneDraft, characters, costumes, architecture, environments]);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr]">
      {/* Scene List Sidebar */}
      <div className="rounded-lg border border-border-subtle bg-surface p-3 space-y-3 h-fit">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-sand-primary">Scenes ({sortedScenes.length})</h2>
          <button
            type="button"
            onClick={() => {
              const fresh = makeEmptyScene(project, sortedScenes.length + 1);
              setSelectedSceneId('');
              setSceneDraft(fresh);
              setIsNewScene(true);
              setSubView('scene');
              setErrors([]);
            }}
            className={BTN_SECONDARY}
          >
            <Plus className="h-3.5 w-3.5" />
            New
          </button>
        </div>

        <div className="space-y-1.5 max-h-[65vh] overflow-y-auto studio-scroll">
          {sortedScenes.map((sc, i) => (
            <div
              key={sc.id}
              className={`rounded-md border p-2 transition-colors ${
                !isNewScene && selectedSceneId === sc.id
                  ? 'border-gold/60 bg-gold-soft'
                  : 'border-border-subtle bg-[#12120f] hover:bg-surface-hover'
              }`}
            >
              <button type="button" onClick={() => selectScene(sc)} className="w-full text-left">
                <div className="text-xs font-medium text-sand-primary truncate">
                  {sc.sceneNumber}. {sc.title}
                </div>
                <div className="mt-0.5 flex items-center justify-between text-[11px] text-sand-muted font-mono">
                  <span>{sc.sceneCode}</span>
                  <span>{shots.filter((x) => x.sceneId === sc.id).length} shots</span>
                </div>
              </button>
              <div className="mt-1.5 flex items-center gap-1">
                <button type="button" disabled={i === 0} onClick={() => void handleMoveScene(sc, -1)} className="rounded border border-border-subtle p-1 text-sand-muted hover:text-sand-primary disabled:opacity-30" aria-label={`Move Scene ${sc.sceneNumber} up`}>
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button type="button" disabled={i === sortedScenes.length - 1} onClick={() => void handleMoveScene(sc, 1)} className="rounded border border-border-subtle p-1 text-sand-muted hover:text-sand-primary disabled:opacity-30" aria-label={`Move Scene ${sc.sceneNumber} down`}>
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button type="button" onClick={() => void handleDuplicateScene(sc)} className="rounded border border-border-subtle p-1 text-sand-muted hover:text-sand-primary" aria-label={`Duplicate Scene ${sc.sceneNumber}`}>
                  <Copy className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Editor Area */}
      <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
          <div className="inline-flex rounded-md border border-border-strong bg-[#12120f] p-0.5">
            <button
              type="button"
              onClick={() => setSubView('scene')}
              className={`rounded px-3 py-1.5 text-xs font-medium ${subView === 'scene' ? 'bg-gold text-[#14130f]' : 'text-sand-secondary hover:text-sand-primary'}`}
            >
              Scene Spec & Links
            </button>
            <button
              type="button"
              onClick={() => setSubView('shots')}
              className={`rounded px-3 py-1.5 text-xs font-medium ${subView === 'shots' ? 'bg-gold text-[#14130f]' : 'text-sand-secondary hover:text-sand-primary'}`}
            >
              Shot Builder & Prompts ({sceneShots.length})
            </button>
          </div>
          {!isNewScene && subView === 'scene' && (
            <button type="button" onClick={() => setDeleteSceneTarget(sceneDraft)} className={BTN_DANGER}>
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {errors.length > 0 && (
          <div className="rounded-md border border-danger/50 bg-danger-soft p-3 text-xs text-danger space-y-1">
            {errors.map((e, i) => <div key={i}>{e}</div>)}
          </div>
        )}

        {staleProfileNames.length > 0 && (
          <div className="rounded-md border border-gold/50 bg-[#211d14] p-3 text-xs text-sand-primary flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <strong className="text-gold">Linked Profile Updated:</strong> {staleProfileNames.join(', ')} changed after linking. Existing scene text is preserved — review before refreshing.
            </div>
            <button
              type="button"
              onClick={() => void handleSaveScene()}
              className={BTN_SECONDARY}
            >
              <RefreshCw className="h-3 w-3" />
              Acknowledge & Refresh Snapshot
            </button>
          </div>
        )}

        {subView === 'scene' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className={LABEL_CLASS}>Scene ID / Code</label>
                <input value={sceneDraft.sceneCode} onChange={(e) => setSceneDraft({ ...sceneDraft, sceneCode: e.target.value })} className={`${INPUT_CLASS} font-mono`} />
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>Scene Title</label>
                <input value={sceneDraft.title} onChange={(e) => setSceneDraft({ ...sceneDraft, title: e.target.value })} className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Historical Period</label>
                <input value={sceneDraft.period} onChange={(e) => setSceneDraft({ ...sceneDraft, period: e.target.value })} className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Location</label>
                <input value={sceneDraft.location} onChange={(e) => setSceneDraft({ ...sceneDraft, location: e.target.value })} className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Manual Est. Duration (sec)</label>
                <input type="number" min={0} value={sceneDraft.estimatedDurationSec} onChange={(e) => setSceneDraft({ ...sceneDraft, estimatedDurationSec: Number(e.target.value) || 0 })} className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Time of Day</label>
                <input value={sceneDraft.timeOfDay} onChange={(e) => setSceneDraft({ ...sceneDraft, timeOfDay: e.target.value })} className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Weather</label>
                <input value={sceneDraft.weather} onChange={(e) => setSceneDraft({ ...sceneDraft, weather: e.target.value })} className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Lighting Summary</label>
                <input value={sceneDraft.lightingSummary} onChange={(e) => setSceneDraft({ ...sceneDraft, lightingSummary: e.target.value })} className={INPUT_CLASS} />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Scene Description</label>
                <textarea value={sceneDraft.description} onChange={(e) => setSceneDraft({ ...sceneDraft, description: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Action</label>
                <textarea value={sceneDraft.action} onChange={(e) => setSceneDraft({ ...sceneDraft, action: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Characters</label>
                <textarea value={sceneDraft.charactersText} onChange={(e) => setSceneDraft({ ...sceneDraft, charactersText: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Environment</label>
                <textarea value={sceneDraft.environmentText} onChange={(e) => setSceneDraft({ ...sceneDraft, environmentText: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Dialogue</label>
                <textarea value={sceneDraft.dialogue} onChange={(e) => setSceneDraft({ ...sceneDraft, dialogue: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Narration</label>
                <textarea value={sceneDraft.narration} onChange={(e) => setSceneDraft({ ...sceneDraft, narration: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Sound Effects</label>
                <input value={sceneDraft.soundEffects} onChange={(e) => setSceneDraft({ ...sceneDraft, soundEffects: e.target.value })} className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Music Direction</label>
                <input value={sceneDraft.musicDirection} onChange={(e) => setSceneDraft({ ...sceneDraft, musicDirection: e.target.value })} className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Props</label>
                <input value={sceneDraft.props} onChange={(e) => setSceneDraft({ ...sceneDraft, props: e.target.value })} className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Transition Note (used by Continuity Engine)</label>
                <input value={sceneDraft.transitionNote} onChange={(e) => setSceneDraft({ ...sceneDraft, transitionNote: e.target.value })} className={INPUT_CLASS} />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>Continuity Notes</label>
              <textarea value={sceneDraft.continuityNotes} onChange={(e) => setSceneDraft({ ...sceneDraft, continuityNotes: e.target.value })} className={TEXTAREA_CLASS} />
            </div>

            {/* Phase 3 & 4 Cross-Links */}
            <div className="rounded-md border border-border-subtle bg-[#131310] p-4 space-y-3">
              <div className="text-xs font-semibold text-sand-primary">
                Linked Character Bible, Costumes, Architecture, Environments & Historical Knowledge
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <LinkChecklist label="Character Profiles / Bible" items={characters.map((c) => ({ id: c.id, label: c.name }))} selected={sceneDraft.linkedCharacterIds} onToggle={(id) => setSceneDraft({ ...sceneDraft, linkedCharacterIds: toggleId(sceneDraft.linkedCharacterIds, id) })} />
                <LinkChecklist label="Costume Profiles" items={costumes.map((c) => ({ id: c.id, label: c.name }))} selected={sceneDraft.linkedCostumeIds} onToggle={(id) => setSceneDraft({ ...sceneDraft, linkedCostumeIds: toggleId(sceneDraft.linkedCostumeIds, id) })} />
                <LinkChecklist label="Architecture Profiles" items={architecture.map((a) => ({ id: a.id, label: a.name }))} selected={sceneDraft.linkedArchitectureIds} onToggle={(id) => setSceneDraft({ ...sceneDraft, linkedArchitectureIds: toggleId(sceneDraft.linkedArchitectureIds, id) })} />
                <LinkChecklist label="Environment Profiles" items={environments.map((e) => ({ id: e.id, label: e.name }))} selected={sceneDraft.linkedEnvironmentIds} onToggle={(id) => setSceneDraft({ ...sceneDraft, linkedEnvironmentIds: toggleId(sceneDraft.linkedEnvironmentIds, id) })} />
                <div className="sm:col-span-2">
                  <LinkChecklist label="Historical Sources (Phase 3)" items={sources.map((s) => ({ id: s.id, label: s.title }))} selected={sceneDraft.linkedKnowledgeSourceIds} onToggle={(id) => setSceneDraft({ ...sceneDraft, linkedKnowledgeSourceIds: toggleId(sceneDraft.linkedKnowledgeSourceIds, id) })} />
                </div>
              </div>
            </div>

            <div className="flex justify-end border-t border-border-subtle pt-3">
              <button type="button" onClick={() => void handleSaveScene()} className={BTN_PRIMARY}>
                <Save className="h-3.5 w-3.5" />
                Save Scene
              </button>
            </div>
          </div>
        ) : (
          /* Shot Builder + 13-Section Cinematic Prompt Generator */
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {sceneShots.map((sh) => (
                  <button
                    key={sh.id}
                    type="button"
                    onClick={() => { setShotDraft(structuredClone(sh)); setIsNewShot(false); }}
                    className={`rounded border px-2.5 py-1 text-xs font-mono ${!isNewShot && shotDraft.id === sh.id ? 'border-gold bg-gold-soft text-gold' : 'border-border-subtle bg-[#12120f] text-sand-secondary'}`}
                  >
                    {sh.shotCode} ({sh.durationSec}s)
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setShotDraft(makeEmptyShot(project.id, sceneDraft, sceneShots.length + 1)); setIsNewShot(true); }}
                  className={BTN_SECONDARY}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Shot
                </button>
                {!isNewShot && (
                  <button type="button" onClick={() => setDeleteShotTarget(shotDraft)} className={BTN_DANGER}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <SafeguardBanner result={promptSafeguard} />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className={LABEL_CLASS}>Shot Code</label>
                <input value={shotDraft.shotCode} onChange={(e) => setShotDraft({ ...shotDraft, shotCode: e.target.value })} className={`${INPUT_CLASS} font-mono`} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Shot Type</label>
                <select value={shotDraft.shotType} onChange={(e) => setShotDraft({ ...shotDraft, shotType: e.target.value as ShotType })} className={INPUT_CLASS}>
                  {SHOT_TYPES.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>Camera Movement</label>
                <select value={shotDraft.cameraMovement} onChange={(e) => setShotDraft({ ...shotDraft, cameraMovement: e.target.value as CameraMovement })} className={INPUT_CLASS}>
                  {CAMERA_MOVEMENTS.map((cm) => <option key={cm} value={cm}>{cm}</option>)}
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>Camera Angle</label>
                <input value={shotDraft.cameraAngle} onChange={(e) => setShotDraft({ ...shotDraft, cameraAngle: e.target.value })} className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Lens Suggestion</label>
                <input value={shotDraft.lensSuggestion} onChange={(e) => setShotDraft({ ...shotDraft, lensSuggestion: e.target.value })} className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Duration (seconds)</label>
                <input type="number" min={0} value={shotDraft.durationSec} onChange={(e) => setShotDraft({ ...shotDraft, durationSec: Number(e.target.value) || 0 })} className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Subject</label>
                <input value={shotDraft.subject} onChange={(e) => setShotDraft({ ...shotDraft, subject: e.target.value })} className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Transition</label>
                <input value={shotDraft.transition} onChange={(e) => setShotDraft({ ...shotDraft, transition: e.target.value })} className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Cinematic Prompt Type</label>
                <select value={shotDraft.promptType ?? 'Individual image frame'} onChange={(e) => setShotDraft({ ...shotDraft, promptType: e.target.value as CinematicPromptType })} className={INPUT_CLASS}>
                  {CINEMATIC_PROMPT_TYPES.map((pt) => <option key={pt} value={pt}>{pt}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Action</label>
                <textarea value={shotDraft.action} onChange={(e) => setShotDraft({ ...shotDraft, action: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Composition</label>
                <textarea value={shotDraft.composition} onChange={(e) => setShotDraft({ ...shotDraft, composition: e.target.value })} className={TEXTAREA_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Lighting</label>
                <input value={shotDraft.lighting} onChange={(e) => setShotDraft({ ...shotDraft, lighting: e.target.value })} className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Audio Cues</label>
                <input value={shotDraft.audioCues} onChange={(e) => setShotDraft({ ...shotDraft, audioCues: e.target.value })} className={INPUT_CLASS} />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>Dialogue / Narration</label>
              <textarea value={shotDraft.dialogueOrNarration} onChange={(e) => setShotDraft({ ...shotDraft, dialogueOrNarration: e.target.value })} className={TEXTAREA_CLASS} />
            </div>

            <div className="space-y-2 border-t border-border-subtle pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className={LABEL_CLASS}>13-Section Cinematic Scene Prompt (Editable)</label>
                <div className="flex gap-2">
                  <button type="button" onClick={handleGenerateShotPrompt} className={BTN_SECONDARY}>
                    <Sparkles className="h-3.5 w-3.5 text-gold" />
                    Generate Prompt
                  </button>
                  <button
                    type="button"
                    disabled={promptSafeguard.blocked || !shotDraft.visualPrompt}
                    onClick={async () => {
                      await navigator.clipboard.writeText(shotDraft.visualPrompt);
                      notify('success', 'Copied shot prompt to clipboard.');
                    }}
                    className={BTN_SECONDARY}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </button>
                </div>
              </div>
              <textarea
                value={shotDraft.visualPrompt}
                onChange={(e) => setShotDraft({ ...shotDraft, visualPrompt: e.target.value })}
                placeholder="Click Generate Prompt to build a 13-section production-ready specification..."
                className={`${INPUT_CLASS} min-h-[180px] font-mono text-xs leading-relaxed`}
              />
            </div>

            <div className="flex justify-end border-t border-border-subtle pt-3">
              <button type="button" onClick={() => void handleSaveShot()} disabled={promptSafeguard.blocked} className={BTN_PRIMARY}>
                <Save className="h-3.5 w-3.5" />
                Save Shot
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteSceneTarget)}
        title="Delete Scene?"
        description={`Delete Scene ${deleteSceneTarget?.sceneNumber}: "${deleteSceneTarget?.title ?? ''}" and its shots?`}
        confirmLabel="Delete Scene"
        destructive
        onConfirm={() => void handleDeleteScene()}
        onCancel={() => setDeleteSceneTarget(null)}
      />
      <ConfirmDialog
        open={Boolean(deleteShotTarget)}
        title="Delete Shot?"
        description={`Delete shot "${deleteShotTarget?.shotCode ?? ''}"?`}
        confirmLabel="Delete Shot"
        destructive
        onConfirm={() => void handleDeleteShot()}
        onCancel={() => setDeleteShotTarget(null)}
      />
    </div>
  );
}

function LinkChecklist({
  label,
  items,
  selected,
  onToggle,
}: {
  label: string;
  items: Array<{ id: string; label: string }>;
  selected: string[];
  onToggle: (id: string) => void;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs text-sand-secondary">
        <span>{label}</span>
        <span className="font-mono text-[11px] text-sand-muted">{selected.length}</span>
      </div>
      <div className="max-h-24 overflow-y-auto studio-scroll rounded border border-border-subtle bg-[#10100d] p-2 space-y-1">
        {items.length === 0 ? (
          <div className="text-[11px] text-sand-muted">None available yet.</div>
        ) : (
          items.map((item) => (
            <label key={item.id} className="flex items-center gap-2 text-xs text-sand-secondary cursor-pointer">
              <input type="checkbox" checked={selected.includes(item.id)} onChange={() => onToggle(item.id)} className="accent-[#c9a255]" />
              <span className="truncate">{item.label}</span>
            </label>
          ))
        )}
      </div>
    </div>
  );
}
