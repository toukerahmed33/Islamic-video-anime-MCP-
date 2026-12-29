import { useMemo, useState } from 'react';
import { GitCompare, History, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import type {
  CharacterBibleRecord,
  EnvironmentBibleRecord,
  MemoryVersionRecord,
  ProductionSceneRecord,
} from '../../types/models';
import { characterBibleSchema, environmentBibleSchema } from '../../validators/schemas';
import { ConfirmDialog } from '../ConfirmDialog';
import { VersionDiffModal } from '../VersionDiffModal';

interface BiblesPanelProps {
  projectId: string;
  characterBibles: CharacterBibleRecord[];
  environmentBibles: EnvironmentBibleRecord[];
  scenes: ProductionSceneRecord[];
  versions: MemoryVersionRecord[];
  onChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function serializeCharacter(cb: CharacterBibleRecord): string {
  return [
    `ID: ${cb.stableCharacterId}`,
    `Name: ${cb.name}`,
    `Age Range: ${cb.ageRange}`,
    `Appearance: ${cb.appearance}`,
    `Costume Rules: ${cb.costumeRules}`,
    `Palette: ${cb.colorPalette}`,
    `Voice: ${cb.voice}`,
    `Props: ${cb.props}`,
    `Forbidden Changes: ${cb.forbiddenChanges}`,
    `Approved Variations: ${cb.approvedVariations}`,
    `Scenes: ${cb.sceneIds.join(', ')}`,
  ].join('\n');
}

function serializeEnvironment(eb: EnvironmentBibleRecord): string {
  return [
    `ID: ${eb.stableEnvironmentId}`,
    `Location: ${eb.location}`,
    `Period: ${eb.historicalPeriod}`,
    `Architecture: ${eb.architecture}`,
    `Geography: ${eb.geography}`,
    `Weather: ${eb.weather}`,
    `Lighting: ${eb.lighting}`,
    `Materials: ${eb.materials}`,
    `Colors: ${eb.colors}`,
    `Background Elements: ${eb.backgroundElements}`,
    `Continuity Rules: ${eb.continuityRules}`,
    `Scenes: ${eb.linkedSceneIds.join(', ')}`,
  ].join('\n');
}

export function BiblesPanel({
  projectId,
  characterBibles,
  environmentBibles,
  scenes,
  versions,
  onChanged,
  notify,
}: BiblesPanelProps) {
  const [subMode, setSubMode] = useState<'characters' | 'environments'>('characters');

  const [editingCharId, setEditingCharId] = useState<string | null>(null);
  const [charForm, setCharForm] = useState({
    stableCharacterId: '',
    name: '',
    appearance: '',
    ageRange: '',
    costumeRules: '',
    colorPalette: '',
    personality: '',
    voice: '',
    expressions: '',
    movement: '',
    props: '',
    visualReferences: '',
    forbiddenChanges: '',
    approvedVariations: '',
    sceneIds: [] as string[],
  });

  const [editingEnvId, setEditingEnvId] = useState<string | null>(null);
  const [envForm, setEnvForm] = useState({
    stableEnvironmentId: '',
    location: '',
    historicalPeriod: '',
    architecture: '',
    geography: '',
    weather: '',
    lighting: '',
    materials: '',
    colors: '',
    backgroundElements: '',
    continuityRules: '',
    linkedSceneIds: [] as string[],
  });

  const [historyTarget, setHistoryTarget] = useState<{
    entityType: 'characterBible' | 'environmentBible';
    entityId: string;
    title: string;
    currentText: string;
  } | null>(null);

  const [diffTarget, setDiffTarget] = useState<{
    title: string;
    previousLabel: string;
    currentLabel: string;
    previousText: string;
    currentText: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'characterBible' | 'environmentBible';
    id: string;
    label: string;
  } | null>(null);

  const projCharacters = useMemo(
    () => characterBibles.filter((c) => c.projectId === projectId),
    [characterBibles, projectId]
  );

  const projEnvironments = useMemo(
    () => environmentBibles.filter((e) => e.projectId === projectId),
    [environmentBibles, projectId]
  );

  const targetVersions = useMemo(() => {
    if (!historyTarget) return [];
    return versions
      .filter((v) => v.entityType === historyTarget.entityType && v.entityId === historyTarget.entityId)
      .sort((a, b) => b.version - a.version);
  }, [versions, historyTarget]);

  const resetCharForm = () => {
    setEditingCharId(null);
    setCharForm({
      stableCharacterId: '',
      name: '',
      appearance: '',
      ageRange: '',
      costumeRules: '',
      colorPalette: '',
      personality: '',
      voice: '',
      expressions: '',
      movement: '',
      props: '',
      visualReferences: '',
      forbiddenChanges: '',
      approvedVariations: '',
      sceneIds: [],
    });
  };

  const resetEnvForm = () => {
    setEditingEnvId(null);
    setEnvForm({
      stableEnvironmentId: '',
      location: '',
      historicalPeriod: '',
      architecture: '',
      geography: '',
      weather: '',
      lighting: '',
      materials: '',
      colors: '',
      backgroundElements: '',
      continuityRules: '',
      linkedSceneIds: [],
    });
  };

  const toggleSceneInChar = (sceneId: string) => {
    setCharForm((f) => ({
      ...f,
      sceneIds: f.sceneIds.includes(sceneId)
        ? f.sceneIds.filter((id) => id !== sceneId)
        : [...f.sceneIds, sceneId],
    }));
  };

  const toggleSceneInEnv = (sceneId: string) => {
    setEnvForm((f) => ({
      ...f,
      linkedSceneIds: f.linkedSceneIds.includes(sceneId)
        ? f.linkedSceneIds.filter((id) => id !== sceneId)
        : [...f.linkedSceneIds, sceneId],
    }));
  };

  const quickToggleCharScene = async (cb: CharacterBibleRecord, sceneId: string) => {
    const now = new Date().toISOString();
    const nextSceneIds = cb.sceneIds.includes(sceneId)
      ? cb.sceneIds.filter((id) => id !== sceneId)
      : [...cb.sceneIds, sceneId];
    const updated = { ...cb, sceneIds: nextSceneIds, version: cb.version + 1, updatedAt: now };
    await db.transaction('rw', [db.characterBibles, db.memoryVersions], async () => {
      await db.characterBibles.put(updated);
      await db.memoryVersions.put({
        id: makeId('mver'),
        projectId,
        entityType: 'characterBible',
        entityId: cb.id,
        version: updated.version,
        title: cb.name,
        contentSnapshot: serializeCharacter(updated),
        changeNote: `Updated scene links (${nextSceneIds.length} linked).`,
        savedAt: now,
      });
    });
    notify('success', `Updated scene links for ${cb.name}.`);
    onChanged();
  };

  const quickToggleEnvScene = async (eb: EnvironmentBibleRecord, sceneId: string) => {
    const now = new Date().toISOString();
    const nextSceneIds = eb.linkedSceneIds.includes(sceneId)
      ? eb.linkedSceneIds.filter((id) => id !== sceneId)
      : [...eb.linkedSceneIds, sceneId];
    const updated = { ...eb, linkedSceneIds: nextSceneIds, version: eb.version + 1, updatedAt: now };
    await db.transaction('rw', [db.environmentBibles, db.memoryVersions], async () => {
      await db.environmentBibles.put(updated);
      await db.memoryVersions.put({
        id: makeId('mver'),
        projectId,
        entityType: 'environmentBible',
        entityId: eb.id,
        version: updated.version,
        title: eb.location,
        contentSnapshot: serializeEnvironment(updated),
        changeNote: `Updated scene links (${nextSceneIds.length} linked).`,
        savedAt: now,
      });
    });
    notify('success', `Updated scene links for ${eb.location}.`);
    onChanged();
  };

  const saveChar = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const prev = editingCharId ? characterBibles.find((c) => c.id === editingCharId) : undefined;
    const record: CharacterBibleRecord = {
      id: prev?.id ?? makeId('cb'),
      projectId,
      stableCharacterId: charForm.stableCharacterId.trim(),
      name: charForm.name.trim(),
      appearance: charForm.appearance.trim(),
      ageRange: charForm.ageRange.trim(),
      costumeRules: charForm.costumeRules.trim(),
      colorPalette: charForm.colorPalette.trim(),
      personality: charForm.personality.trim(),
      voice: charForm.voice.trim(),
      expressions: charForm.expressions.trim(),
      movement: charForm.movement.trim(),
      props: charForm.props.trim(),
      visualReferences: charForm.visualReferences.trim(),
      forbiddenChanges: charForm.forbiddenChanges.trim(),
      approvedVariations: charForm.approvedVariations.trim(),
      sceneIds: charForm.sceneIds,
      version: prev ? prev.version + 1 : 1,
      createdAt: prev?.createdAt ?? now,
      updatedAt: now,
    };

    const parsed = characterBibleSchema.safeParse(record);
    if (!parsed.success) {
      notify('error', parsed.error.issues[0]?.message ?? 'Invalid Character Bible.');
      return;
    }

    await db.transaction('rw', [db.characterBibles, db.memoryVersions], async () => {
      await db.characterBibles.put(parsed.data);
      await db.memoryVersions.put({
        id: makeId('mver'),
        projectId,
        entityType: 'characterBible',
        entityId: parsed.data.id,
        version: parsed.data.version,
        title: parsed.data.name,
        contentSnapshot: serializeCharacter(parsed.data),
        changeNote: prev ? 'Updated Character Bible.' : 'Initial Character Bible baseline.',
        savedAt: now,
      });
    });

    notify('success', prev ? `Saved ${parsed.data.name} (v${parsed.data.version}).` : `Created Character Bible for ${parsed.data.name}.`);
    resetCharForm();
    onChanged();
  };

  const saveEnv = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const prev = editingEnvId ? environmentBibles.find((x) => x.id === editingEnvId) : undefined;
    const record: EnvironmentBibleRecord = {
      id: prev?.id ?? makeId('eb'),
      projectId,
      stableEnvironmentId: envForm.stableEnvironmentId.trim(),
      location: envForm.location.trim(),
      historicalPeriod: envForm.historicalPeriod.trim(),
      architecture: envForm.architecture.trim(),
      geography: envForm.geography.trim(),
      weather: envForm.weather.trim(),
      lighting: envForm.lighting.trim(),
      materials: envForm.materials.trim(),
      colors: envForm.colors.trim(),
      backgroundElements: envForm.backgroundElements.trim(),
      continuityRules: envForm.continuityRules.trim(),
      linkedSceneIds: envForm.linkedSceneIds,
      version: prev ? prev.version + 1 : 1,
      createdAt: prev?.createdAt ?? now,
      updatedAt: now,
    };

    const parsed = environmentBibleSchema.safeParse(record);
    if (!parsed.success) {
      notify('error', parsed.error.issues[0]?.message ?? 'Invalid Environment Bible.');
      return;
    }

    await db.transaction('rw', [db.environmentBibles, db.memoryVersions], async () => {
      await db.environmentBibles.put(parsed.data);
      await db.memoryVersions.put({
        id: makeId('mver'),
        projectId,
        entityType: 'environmentBible',
        entityId: parsed.data.id,
        version: parsed.data.version,
        title: parsed.data.location,
        contentSnapshot: serializeEnvironment(parsed.data),
        changeNote: prev ? 'Updated Environment Bible.' : 'Initial Environment Bible baseline.',
        savedAt: now,
      });
    });

    notify('success', prev ? `Saved ${parsed.data.location} (v${parsed.data.version}).` : `Created Environment Bible for ${parsed.data.location}.`);
    resetEnvForm();
    onChanged();
  };

  const restoreBibleSnapshot = async (ver: MemoryVersionRecord) => {
    const now = new Date().toISOString();
    const lines = new Map<string, string>();
    for (const line of ver.contentSnapshot.split('\n')) {
      const idx = line.indexOf(':');
      if (idx > 0) lines.set(line.slice(0, idx).trim(), line.slice(idx + 1).trim());
    }

    if (ver.entityType === 'characterBible') {
      const current = characterBibles.find((c) => c.id === ver.entityId);
      if (!current) return;
      const updated: CharacterBibleRecord = {
        ...current,
        appearance: lines.get('Appearance') ?? current.appearance,
        costumeRules: lines.get('Costume Rules') ?? current.costumeRules,
        colorPalette: lines.get('Palette') ?? current.colorPalette,
        voice: lines.get('Voice') ?? current.voice,
        props: lines.get('Props') ?? current.props,
        forbiddenChanges: lines.get('Forbidden Changes') ?? current.forbiddenChanges,
        approvedVariations: lines.get('Approved Variations') ?? current.approvedVariations,
        version: current.version + 1,
        updatedAt: now,
      };
      await db.transaction('rw', [db.characterBibles, db.memoryVersions], async () => {
        await db.characterBibles.put(updated);
        await db.memoryVersions.put({
          id: makeId('mver'),
          projectId,
          entityType: 'characterBible',
          entityId: updated.id,
          version: updated.version,
          title: updated.name,
          contentSnapshot: serializeCharacter(updated),
          changeNote: `Restored from v${ver.version} (non-destructive).`,
          savedAt: now,
        });
      });
      notify('success', `Restored Character Bible v${ver.version} as v${updated.version}.`);
      setHistoryTarget(null);
      onChanged();
    } else if (ver.entityType === 'environmentBible') {
      const current = environmentBibles.find((e) => e.id === ver.entityId);
      if (!current) return;
      const updated: EnvironmentBibleRecord = {
        ...current,
        architecture: lines.get('Architecture') ?? current.architecture,
        lighting: lines.get('Lighting') ?? current.lighting,
        materials: lines.get('Materials') ?? current.materials,
        continuityRules: lines.get('Continuity Rules') ?? current.continuityRules,
        version: current.version + 1,
        updatedAt: now,
      };
      await db.transaction('rw', [db.environmentBibles, db.memoryVersions], async () => {
        await db.environmentBibles.put(updated);
        await db.memoryVersions.put({
          id: makeId('mver'),
          projectId,
          entityType: 'environmentBible',
          entityId: updated.id,
          version: updated.version,
          title: updated.location,
          contentSnapshot: serializeEnvironment(updated),
          changeNote: `Restored from v${ver.version} (non-destructive).`,
          savedAt: now,
        });
      });
      notify('success', `Restored Environment Bible v${ver.version} as v${updated.version}.`);
      setHistoryTarget(null);
      onChanged();
    }
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.kind === 'characterBible') {
      await db.characterBibles.delete(deleteTarget.id);
      if (editingCharId === deleteTarget.id) resetCharForm();
    } else {
      await db.environmentBibles.delete(deleteTarget.id);
      if (editingEnvId === deleteTarget.id) resetEnvForm();
    }
    notify('info', `Removed ${deleteTarget.label}.`);
    setDeleteTarget(null);
    onChanged();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 border-b border-border-subtle pb-3">
        <button
          type="button"
          onClick={() => setSubMode('characters')}
          className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${
            subMode === 'characters'
              ? 'bg-gold text-[#14130f]'
              : 'border border-border-subtle text-sand-secondary hover:bg-surface-hover'
          }`}
        >
          Character Bibles ({projCharacters.length})
        </button>
        <button
          type="button"
          onClick={() => setSubMode('environments')}
          className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${
            subMode === 'environments'
              ? 'bg-gold text-[#14130f]'
              : 'border border-border-subtle text-sand-secondary hover:bg-surface-hover'
          }`}
        >
          Environment Bibles ({projEnvironments.length})
        </button>
      </div>

      {subMode === 'characters' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => void saveChar(e)}
            className="lg:col-span-5 rounded-lg border border-border-subtle bg-surface p-5 space-y-3 min-w-0"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-sand-primary">
                {editingCharId ? 'Edit Character Bible' : 'New Character Bible'}
              </h2>
              {editingCharId && (
                <button type="button" onClick={resetCharForm} className="text-xs text-sand-muted hover:text-sand-primary">
                  Cancel
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block space-y-1 text-xs text-sand-secondary">
                <span>Stable Character ID</span>
                <input
                  required
                  type="text"
                  value={charForm.stableCharacterId}
                  onChange={(e) => setCharForm((f) => ({ ...f, stableCharacterId: e.target.value }))}
                  placeholder="CHAR-WARRAQ-01"
                  className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs font-mono text-sand-primary"
                />
              </label>
              <label className="block space-y-1 text-xs text-sand-secondary">
                <span>Character Name</span>
                <input
                  required
                  type="text"
                  value={charForm.name}
                  onChange={(e) => setCharForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Anonymous Copyist"
                  className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs text-sand-secondary">
              <span>Appearance & Age Range</span>
              <textarea
                rows={2}
                value={charForm.appearance}
                onChange={(e) => setCharForm((f) => ({ ...f, appearance: e.target.value }))}
                className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
              />
            </label>

            <label className="block space-y-1 text-xs text-sand-secondary">
              <span>Costume Rules & Color Palette</span>
              <textarea
                rows={2}
                value={charForm.costumeRules}
                onChange={(e) => setCharForm((f) => ({ ...f, costumeRules: e.target.value }))}
                className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block space-y-1 text-xs text-sand-secondary">
                <span>Voice Profile</span>
                <input
                  type="text"
                  value={charForm.voice}
                  onChange={(e) => setCharForm((f) => ({ ...f, voice: e.target.value }))}
                  className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
                />
              </label>
              <label className="block space-y-1 text-xs text-sand-secondary">
                <span>Props</span>
                <input
                  type="text"
                  value={charForm.props}
                  onChange={(e) => setCharForm((f) => ({ ...f, props: e.target.value }))}
                  className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs text-sand-secondary">
              <span>Forbidden Changes (comma-separated terms checked by Continuity Checker)</span>
              <input
                type="text"
                value={charForm.forbiddenChanges}
                onChange={(e) => setCharForm((f) => ({ ...f, forbiddenChanges: e.target.value }))}
                placeholder="neon colors, plastic pen, sunglasses"
                className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
              />
            </label>

            <label className="block space-y-1 text-xs text-sand-secondary">
              <span>Approved Variations</span>
              <input
                type="text"
                value={charForm.approvedVariations}
                onChange={(e) => setCharForm((f) => ({ ...f, approvedVariations: e.target.value }))}
                placeholder="Outer robe may be folded indoors"
                className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
              />
            </label>

            <div className="space-y-1.5">
              <div className="text-xs text-sand-secondary">Reuse Across Scenes (No Duplication)</div>
              <div className="flex flex-wrap gap-2">
                {scenes.map((sc) => {
                  const active = charForm.sceneIds.includes(sc.id);
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => toggleSceneInChar(sc.id)}
                      className={`rounded border px-2.5 py-1 text-[11px] ${
                        active
                          ? 'border-gold bg-gold-soft text-gold font-medium'
                          : 'border-border-subtle text-sand-muted hover:text-sand-primary'
                      }`}
                    >
                      SC-{sc.sceneNumber}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
            >
              {editingCharId ? <Save className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              {editingCharId ? 'Update Character Bible' : 'Save Character Bible'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4 min-w-0">
            {projCharacters.map((cb) => (
              <article key={cb.id} className="rounded-lg border border-border-subtle bg-surface p-4 space-y-3 min-w-0">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] text-gold">
                      {cb.stableCharacterId} · v{cb.version}
                    </div>
                    <h3 className="text-sm font-semibold text-sand-primary break-words">{cb.name}</h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setHistoryTarget({
                          entityType: 'characterBible',
                          entityId: cb.id,
                          title: cb.name,
                          currentText: serializeCharacter(cb),
                        })
                      }
                      className="inline-flex items-center gap-1 rounded border border-border-strong px-2 py-1 text-[11px] text-sand-secondary hover:bg-surface-hover"
                    >
                      <History className="h-3 w-3" />
                      History
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCharId(cb.id);
                        setCharForm({
                          stableCharacterId: cb.stableCharacterId,
                          name: cb.name,
                          appearance: cb.appearance,
                          ageRange: cb.ageRange,
                          costumeRules: cb.costumeRules,
                          colorPalette: cb.colorPalette,
                          personality: cb.personality,
                          voice: cb.voice,
                          expressions: cb.expressions,
                          movement: cb.movement,
                          props: cb.props,
                          visualReferences: cb.visualReferences,
                          forbiddenChanges: cb.forbiddenChanges,
                          approvedVariations: cb.approvedVariations,
                          sceneIds: [...cb.sceneIds],
                        });
                      }}
                      className="rounded border border-border-strong px-2 py-1 text-[11px] text-sand-primary hover:bg-surface-hover"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({ kind: 'characterBible', id: cb.id, label: cb.name })
                      }
                      aria-label={`Delete ${cb.name}`}
                      className="rounded border border-danger/40 p-1 text-danger hover:bg-danger-soft"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 text-xs text-sand-secondary sm:grid-cols-2">
                  <div className="break-words"><span className="text-sand-muted">Appearance:</span> {cb.appearance}</div>
                  <div className="break-words"><span className="text-sand-muted">Costume:</span> {cb.costumeRules}</div>
                  <div className="break-words"><span className="text-sand-muted">Voice:</span> {cb.voice}</div>
                  <div className="break-words"><span className="text-danger">Forbidden:</span> {cb.forbiddenChanges || 'None'}</div>
                </div>

                <div className="border-t border-border-subtle pt-2.5 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-sand-muted">Linked Scenes (toggle to reuse):</span>
                  {scenes.map((sc) => {
                    const active = cb.sceneIds.includes(sc.id);
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => void quickToggleCharScene(cb, sc.id)}
                        className={`rounded border px-2 py-0.5 text-[11px] transition-colors ${
                          active
                            ? 'border-teal/60 bg-teal-soft text-teal-text font-medium'
                            : 'border-border-subtle text-sand-muted hover:text-sand-primary'
                        }`}
                      >
                        Scene {sc.sceneNumber}
                      </button>
                    );
                  })}
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => void saveEnv(e)}
            className="lg:col-span-5 rounded-lg border border-border-subtle bg-surface p-5 space-y-3 min-w-0"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-sand-primary">
                {editingEnvId ? 'Edit Environment Bible' : 'New Environment Bible'}
              </h2>
              {editingEnvId && (
                <button type="button" onClick={resetEnvForm} className="text-xs text-sand-muted hover:text-sand-primary">
                  Cancel
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block space-y-1 text-xs text-sand-secondary">
                <span>Stable Env ID</span>
                <input
                  required
                  type="text"
                  value={envForm.stableEnvironmentId}
                  onChange={(e) => setEnvForm((f) => ({ ...f, stableEnvironmentId: e.target.value }))}
                  placeholder="ENV-KARKH-01"
                  className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs font-mono text-sand-primary"
                />
              </label>
              <label className="block space-y-1 text-xs text-sand-secondary">
                <span>Period</span>
                <input
                  type="text"
                  value={envForm.historicalPeriod}
                  onChange={(e) => setEnvForm((f) => ({ ...f, historicalPeriod: e.target.value }))}
                  placeholder="Abbasid Caliphate"
                  className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs text-sand-secondary">
              <span>Location</span>
              <input
                required
                type="text"
                value={envForm.location}
                onChange={(e) => setEnvForm((f) => ({ ...f, location: e.target.value }))}
                placeholder="Karkh Canal-Side Bookmen Quarter"
                className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
              />
            </label>

            <label className="block space-y-1 text-xs text-sand-secondary">
              <span>Architecture</span>
              <textarea
                rows={2}
                value={envForm.architecture}
                onChange={(e) => setEnvForm((f) => ({ ...f, architecture: e.target.value }))}
                className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
              />
            </label>

            <label className="block space-y-1 text-xs text-sand-secondary">
              <span>Lighting & Weather</span>
              <textarea
                rows={2}
                value={envForm.lighting}
                onChange={(e) => setEnvForm((f) => ({ ...f, lighting: e.target.value }))}
                className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
              />
            </label>

            <label className="block space-y-1 text-xs text-sand-secondary">
              <span>Materials & Colors</span>
              <input
                type="text"
                value={envForm.materials}
                onChange={(e) => setEnvForm((f) => ({ ...f, materials: e.target.value }))}
                className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
              />
            </label>

            <label className="block space-y-1 text-xs text-sand-secondary">
              <span>Continuity Rules</span>
              <textarea
                rows={2}
                value={envForm.continuityRules}
                onChange={(e) => setEnvForm((f) => ({ ...f, continuityRules: e.target.value }))}
                className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
              />
            </label>

            <div className="space-y-1.5">
              <div className="text-xs text-sand-secondary">Reuse Across Scenes</div>
              <div className="flex flex-wrap gap-2">
                {scenes.map((sc) => {
                  const active = envForm.linkedSceneIds.includes(sc.id);
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => toggleSceneInEnv(sc.id)}
                      className={`rounded border px-2.5 py-1 text-[11px] ${
                        active
                          ? 'border-gold bg-gold-soft text-gold font-medium'
                          : 'border-border-subtle text-sand-muted hover:text-sand-primary'
                      }`}
                    >
                      SC-{sc.sceneNumber}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
            >
              {editingEnvId ? <Save className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              {editingEnvId ? 'Update Environment Bible' : 'Save Environment Bible'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4 min-w-0">
            {projEnvironments.map((eb) => (
              <article key={eb.id} className="rounded-lg border border-border-subtle bg-surface p-4 space-y-3 min-w-0">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] text-gold">
                      {eb.stableEnvironmentId} · v{eb.version}
                    </div>
                    <h3 className="text-sm font-semibold text-sand-primary break-words">{eb.location}</h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setHistoryTarget({
                          entityType: 'environmentBible',
                          entityId: eb.id,
                          title: eb.location,
                          currentText: serializeEnvironment(eb),
                        })
                      }
                      className="inline-flex items-center gap-1 rounded border border-border-strong px-2 py-1 text-[11px] text-sand-secondary hover:bg-surface-hover"
                    >
                      <History className="h-3 w-3" />
                      History
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEnvId(eb.id);
                        setEnvForm({
                          stableEnvironmentId: eb.stableEnvironmentId,
                          location: eb.location,
                          historicalPeriod: eb.historicalPeriod,
                          architecture: eb.architecture,
                          geography: eb.geography,
                          weather: eb.weather,
                          lighting: eb.lighting,
                          materials: eb.materials,
                          colors: eb.colors,
                          backgroundElements: eb.backgroundElements,
                          continuityRules: eb.continuityRules,
                          linkedSceneIds: [...eb.linkedSceneIds],
                        });
                      }}
                      className="rounded border border-border-strong px-2 py-1 text-[11px] text-sand-primary hover:bg-surface-hover"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({ kind: 'environmentBible', id: eb.id, label: eb.location })
                      }
                      aria-label={`Delete ${eb.location}`}
                      className="rounded border border-danger/40 p-1 text-danger hover:bg-danger-soft"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 text-xs text-sand-secondary sm:grid-cols-2">
                  <div className="break-words"><span className="text-sand-muted">Architecture:</span> {eb.architecture}</div>
                  <div className="break-words"><span className="text-sand-muted">Lighting:</span> {eb.lighting}</div>
                  <div className="break-words"><span className="text-sand-muted">Materials:</span> {eb.materials}</div>
                  <div className="break-words"><span className="text-gold">Rules:</span> {eb.continuityRules}</div>
                </div>

                <div className="border-t border-border-subtle pt-2.5 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-sand-muted">Linked Scenes (toggle to reuse):</span>
                  {scenes.map((sc) => {
                    const active = eb.linkedSceneIds.includes(sc.id);
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => void quickToggleEnvScene(eb, sc.id)}
                        className={`rounded border px-2 py-0.5 text-[11px] transition-colors ${
                          active
                            ? 'border-teal/60 bg-teal-soft text-teal-text font-medium'
                            : 'border-border-subtle text-sand-muted hover:text-sand-primary'
                        }`}
                      >
                        Scene {sc.sceneNumber}
                      </button>
                    );
                  })}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {historyTarget && (
        <section className="rounded-lg border border-gold/40 bg-[#181611] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-sand-primary">
              Bible History: {historyTarget.title}
            </h3>
            <button
              type="button"
              onClick={() => setHistoryTarget(null)}
              className="rounded border border-border-strong px-3 py-1 text-xs text-sand-secondary"
            >
              Close
            </button>
          </div>
          {targetVersions.length === 0 ? (
            <p className="text-xs text-sand-muted">No snapshots saved yet.</p>
          ) : (
            <div className="space-y-2">
              {targetVersions.map((v) => (
                <div
                  key={v.id}
                  className="flex flex-col gap-2 rounded-md border border-border-subtle bg-surface p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-sand-primary">
                      v{v.version} · {new Date(v.savedAt).toLocaleString()}
                    </div>
                    <div className="text-[11px] text-sand-muted">{v.changeNote}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setDiffTarget({
                          title: historyTarget.title,
                          previousLabel: `v${v.version}`,
                          currentLabel: 'Current',
                          previousText: v.contentSnapshot,
                          currentText: historyTarget.currentText,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded border border-border-strong px-2.5 py-1 text-[11px] text-sand-secondary"
                    >
                      <GitCompare className="h-3 w-3" />
                      Compare
                    </button>
                    <button
                      type="button"
                      onClick={() => void restoreBibleSnapshot(v)}
                      className="inline-flex items-center gap-1 rounded bg-gold-soft px-2.5 py-1 text-[11px] font-medium text-gold"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Restore
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <VersionDiffModal
        open={Boolean(diffTarget)}
        title={diffTarget?.title ?? ''}
        previousLabel={diffTarget?.previousLabel ?? ''}
        currentLabel={diffTarget?.currentLabel ?? ''}
        previousText={diffTarget?.previousText ?? ''}
        currentText={diffTarget?.currentText ?? ''}
        onClose={() => setDiffTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Bible Profile?"
        description={`"${deleteTarget?.label ?? ''}" will be removed. Scenes linked to it will not be modified.`}
        confirmLabel="Remove"
        destructive
        onConfirm={() => void executeDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
