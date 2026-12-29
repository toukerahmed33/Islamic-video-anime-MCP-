import { useCallback, useEffect, useMemo, useState } from 'react';
import { Copy, Download, Link2, Plus, Trash2 } from 'lucide-react';
import { db } from '../db/database';
import {
  EVIDENCE_TYPES,
  HISTORICAL_PERIODS,
  SCENE_TEMPLATE_TYPES,
  type CharacterProfileRecord,
  type CityProfileRecord,
  type EnvironmentProfileRecord,
  type EvidenceType,
  type ReusableTemplateRecord,
  type SceneTemplateRecord,
  type SceneTemplateType,
} from '../types/models';
import { exportScenesJson } from '../services/backupService';
import { slugifyId, triggerFileDownload } from '../services/skillMarkdown';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface ScenesPageProps {
  revision: number;
  initialAction?: 'create' | null;
  onConsumeInitialAction?: () => void;
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

function appendLine(existing: string, addition: string): string {
  const trimmed = existing.trim();
  return trimmed ? `${trimmed}\n${addition}` : addition;
}

export function ScenesPage({
  revision,
  initialAction,
  onConsumeInitialAction,
  onDataChanged,
  notify,
}: ScenesPageProps) {
  const [scenes, setScenes] = useState<SceneTemplateRecord[]>([]);
  const [cities, setCities] = useState<CityProfileRecord[]>([]);
  const [environments, setEnvironments] = useState<EnvironmentProfileRecord[]>([]);
  const [characterProfiles, setCharacterProfiles] = useState<CharacterProfileRecord[]>([]);
  const [templates, setTemplates] = useState<ReusableTemplateRecord[]>([]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SceneTemplateRecord | null>(null);

  const [title, setTitle] = useState('');
  const [sceneType, setSceneType] = useState<SceneTemplateType>('2.5D Parallax');
  const [period, setPeriod] = useState<string>(HISTORICAL_PERIODS[4]);
  const [location, setLocation] = useState('');
  const [environment, setEnvironment] = useState('');
  const [characters, setCharacters] = useState('');
  const [activities, setActivities] = useState('');
  const [props, setProps] = useState('');
  const [camera, setCamera] = useState('');
  const [lighting, setLighting] = useState('');
  const [animation, setAnimation] = useState('');
  const [audio, setAudio] = useState('');
  const [visualStyle, setVisualStyle] = useState('');
  const [duration, setDuration] = useState('00:10');
  const [historicalStatus, setHistoricalStatus] = useState<EvidenceType>('Artistic Reconstruction');
  const [notes, setNotes] = useState('');

  // Quick-insert library picker selections
  const [pickCityId, setPickCityId] = useState('');
  const [pickEnvId, setPickEnvId] = useState('');
  const [pickCharId, setPickCharId] = useState('');
  const [pickCameraId, setPickCameraId] = useState('');
  const [pickLightingId, setPickLightingId] = useState('');
  const [pickAudioId, setPickAudioId] = useState('');

  const loadData = useCallback(async () => {
    const [sceneRows, cityRows, envRows, charRows, templateRows] = await Promise.all([
      db.scenes.orderBy('updatedAt').reverse().toArray(),
      db.cities.orderBy('name').toArray(),
      db.environments.orderBy('name').toArray(),
      db.characters.orderBy('name').toArray(),
      db.templates.orderBy('name').toArray(),
    ]);
    setScenes(sceneRows);
    setCities(cityRows);
    setEnvironments(envRows);
    setCharacterProfiles(charRows);
    setTemplates(templateRows);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData, revision]);

  const cameraTemplates = useMemo(() => templates.filter((t) => t.kind === 'camera'), [templates]);
  const lightingTemplates = useMemo(() => templates.filter((t) => t.kind === 'lighting'), [templates]);
  const audioTemplates = useMemo(() => templates.filter((t) => t.kind === 'audio'), [templates]);

  const startNew = useCallback(() => {
    setIsCreating(true);
    setSelectedId(null);
    setTitle('');
    setSceneType('2.5D Parallax');
    setPeriod(HISTORICAL_PERIODS[4]);
    setLocation('');
    setEnvironment('');
    setCharacters('');
    setActivities('');
    setProps('');
    setCamera('');
    setLighting('');
    setAnimation('');
    setAudio('');
    setVisualStyle('');
    setDuration('00:10');
    setHistoricalStatus('Artistic Reconstruction');
    setNotes('');
  }, []);

  const selectScene = useCallback((s: SceneTemplateRecord) => {
    setIsCreating(false);
    setSelectedId(s.id);
    setTitle(s.title);
    setSceneType(s.sceneType);
    setPeriod(s.period);
    setLocation(s.location);
    setEnvironment(s.environment);
    setCharacters(s.characters);
    setActivities(s.activities);
    setProps(s.props);
    setCamera(s.camera);
    setLighting(s.lighting);
    setAnimation(s.animation);
    setAudio(s.audio);
    setVisualStyle(s.visualStyle);
    setDuration(s.duration);
    setHistoricalStatus(s.historicalStatus);
    setNotes(s.notes);
  }, []);

  useEffect(() => {
    if (!isCreating && !selectedId && scenes.length > 0 && !initialAction) {
      selectScene(scenes[0]);
    }
  }, [scenes, isCreating, selectedId, initialAction, selectScene]);

  useEffect(() => {
    if (initialAction === 'create') {
      startNew();
      onConsumeInitialAction?.();
    }
  }, [initialAction, startNew, onConsumeInitialAction]);

  const warnIfPeriodMismatch = (itemLabel: string, itemPeriod?: string) => {
    if (itemPeriod && itemPeriod !== 'Cross-Period' && itemPeriod !== period) {
      notify(
        'info',
        `Period notice: "${itemLabel}" is tagged "${itemPeriod}", while this scene is "${period}". Verify historical consistency.`
      );
    }
  };

  const handleInsertCity = () => {
    const city = cities.find((c) => c.id === pickCityId);
    if (!city) return;
    setLocation(`${city.name} (${city.period}) — ${city.geography || city.urbanLayout}`);
    setPickCityId('');
    warnIfPeriodMismatch(city.name, city.period);
    if (!city.period || city.period === 'Cross-Period' || city.period === period) {
      notify('success', `Inserted city "${city.name}" into Location.`);
    }
  };

  const handleInsertEnvironment = () => {
    const env = environments.find((e) => e.id === pickEnvId);
    if (!env) return;
    setEnvironment(
      `${env.name} (${env.environmentType}, ${env.cityOrRegion}). Materials: ${env.materials}`
    );
    if (!audio.trim() && env.soundscapeNotes.trim()) {
      setAudio(env.soundscapeNotes);
    }
    if (!lighting.trim() && env.lightingNotes.trim()) {
      setLighting(env.lightingNotes);
    }
    setPickEnvId('');
    warnIfPeriodMismatch(env.name, env.period);
    if (!env.period || env.period === 'Cross-Period' || env.period === period) {
      notify('success', `Inserted environment "${env.name}".`);
    }
  };

  const handleInsertCharacter = () => {
    const ch = characterProfiles.find((c) => c.id === pickCharId);
    if (!ch) return;
    const summary = `${ch.name} (${ch.occupation}, ${ch.period}) — ${ch.clothing}`;
    setCharacters((prev) => appendLine(prev, summary));
    if (ch.props.trim()) {
      setProps((prev) => (prev.includes(ch.props.trim()) ? prev : appendLine(prev, ch.props.trim())));
    }
    setPickCharId('');
    warnIfPeriodMismatch(ch.name, ch.period);
    if (!ch.period || ch.period === 'Cross-Period' || ch.period === period) {
      notify('success', `Added character "${ch.name}" to scene.`);
    }
  };

  const handleInsertTemplate = (
    kind: 'camera' | 'lighting' | 'audio',
    selectedTemplateId: string,
    clearPicker: () => void,
    setter: (value: string) => void
  ) => {
    const tpl = templates.find((t) => t.id === selectedTemplateId);
    if (!tpl) return;
    setter(`${tpl.name}: ${tpl.body}`);
    clearPicker();
    warnIfPeriodMismatch(tpl.name, tpl.period);
    if (!tpl.period || tpl.period === 'Cross-Period' || tpl.period === period) {
      notify('success', `Inserted ${kind} template "${tpl.name}".`);
    }
  };

  const buildCurrentRecord = (id: string, nextTitle: string): SceneTemplateRecord => ({
    id,
    title: nextTitle,
    sceneType,
    period,
    location: location.trim(),
    environment: environment.trim(),
    characters: characters.trim(),
    activities: activities.trim(),
    props: props.trim(),
    camera: camera.trim(),
    lighting: lighting.trim(),
    animation: animation.trim(),
    audio: audio.trim(),
    visualStyle: visualStyle.trim(),
    duration: duration.trim(),
    historicalStatus,
    notes: notes.trim(),
    updatedAt: new Date().toISOString(),
  });

  const handleSave = async () => {
    if (title.trim().length < 2) {
      notify('error', 'Scene title is required.');
      return;
    }
    const existing = !isCreating && selectedId ? scenes.find((s) => s.id === selectedId) : undefined;
    const record = buildCurrentRecord(
      existing?.id ?? `scene-${slugifyId(title)}-${Date.now().toString(36).slice(-3)}`,
      title.trim()
    );
    await db.scenes.put(record);
    setIsCreating(false);
    setSelectedId(record.id);
    await loadData();
    onDataChanged();
    notify('success', existing ? 'Scene template updated.' : 'Scene template created.');
  };

  const handleDuplicate = async () => {
    if (title.trim().length < 2) {
      notify('error', 'Save or enter a scene title before duplicating.');
      return;
    }
    const copyTitle = `${title.trim()} (Copy)`;
    const copyId = `scene-${slugifyId(copyTitle)}-${Date.now().toString(36).slice(-4)}`;
    const copy = buildCurrentRecord(copyId, copyTitle);
    await db.scenes.put(copy);
    setIsCreating(false);
    setSelectedId(copy.id);
    setTitle(copy.title);
    await loadData();
    onDataChanged();
    notify('success', `Duplicated scene as "${copy.title}".`);
  };

  const handleExportSingle = () => {
    const active = !isCreating && selectedId ? scenes.find((s) => s.id === selectedId) : undefined;
    const record = active ?? buildCurrentRecord(`scene-${slugifyId(title || 'draft')}`, title.trim() || 'Untitled Scene');
    triggerFileDownload(
      exportScenesJson([record]),
      `${slugifyId(record.title || 'scene')}.json`,
      'application/json'
    );
    notify('success', `Exported "${record.title}" as JSON.`);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await db.scenes.delete(deleteTarget.id);
    if (selectedId === deleteTarget.id) setSelectedId(null);
    setDeleteTarget(null);
    await loadData();
    onDataChanged();
    notify('success', 'Scene template deleted.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-sand-primary">Scene Templates</h1>
          <p className="mt-1 text-sm text-sand-secondary">
            Structured production specifications for 2.5D parallax, 3D, and documentary planning (not a video renderer).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              triggerFileDownload(
                exportScenesJson(scenes),
                `hiws-scenes-${new Date().toISOString().slice(0, 10)}.json`,
                'application/json'
              );
              notify('success', `Exported ${scenes.length} scene specifications.`);
            }}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-sand-primary hover:bg-surface-hover"
          >
            <Download className="h-3.5 w-3.5" />
            Export All JSON
          </button>
          <button
            type="button"
            onClick={startNew}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
          >
            <Plus className="h-3.5 w-3.5" />
            New Scene Template
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-4">
          <ul className="divide-y divide-border-subtle overflow-hidden rounded-lg border border-border-subtle bg-surface">
            {scenes.map((sc) => (
              <li key={sc.id} className={!isCreating && selectedId === sc.id ? 'bg-surface-raised' : ''}>
                <button type="button" onClick={() => selectScene(sc)} className="block w-full px-4 py-3 text-left hover:bg-surface-hover">
                  <div className={`text-sm font-medium ${!isCreating && selectedId === sc.id ? 'text-gold' : 'text-sand-primary'}`}>{sc.title}</div>
                  <div className="mt-0.5 text-xs text-sand-muted">
                    {sc.sceneType} · {sc.period} · <span className="font-mono tabular-nums">{sc.duration}</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="xl:col-span-8">
          <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border-subtle pb-3">
              <h2 className="text-xl font-semibold text-sand-primary">{isCreating ? 'New Scene Template' : title}</h2>
              {!isCreating && selectedId && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleDuplicate()}
                    className="whitespace-nowrap inline-flex items-center gap-1 rounded border border-border-strong px-2.5 py-1 text-xs text-sand-secondary hover:bg-surface-hover hover:text-sand-primary"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={handleExportSingle}
                    className="whitespace-nowrap inline-flex items-center gap-1 rounded border border-border-strong px-2.5 py-1 text-xs text-sand-secondary hover:bg-surface-hover hover:text-sand-primary"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = scenes.find((s) => s.id === selectedId);
                      if (target) setDeleteTarget(target);
                    }}
                    className="whitespace-nowrap inline-flex items-center gap-1 rounded border border-danger/40 px-2.5 py-1 text-xs text-danger hover:bg-danger-soft"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              )}
            </div>

            {/* Cross-Library Reference Insert Toolbar */}
            <div className="rounded-md border border-border-subtle bg-[#12120f] p-3.5 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-sand-secondary">
                <Link2 className="h-3.5 w-3.5 text-gold" />
                Insert from Library
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                <div className="flex gap-1.5">
                  <select
                    aria-label="Select city to insert"
                    value={pickCityId}
                    onChange={(e) => setPickCityId(e.target.value)}
                    className="min-w-0 flex-1 rounded border border-border-subtle bg-surface px-2 py-1 text-xs text-sand-primary"
                  >
                    <option value="">City / Location…</option>
                    {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <button
                    type="button"
                    disabled={!pickCityId}
                    onClick={handleInsertCity}
                    className="shrink-0 rounded border border-border-strong px-2 py-1 text-[11px] text-gold hover:bg-surface-hover disabled:opacity-40"
                  >
                    Insert
                  </button>
                </div>
                <div className="flex gap-1.5">
                  <select
                    aria-label="Select environment to insert"
                    value={pickEnvId}
                    onChange={(e) => setPickEnvId(e.target.value)}
                    className="min-w-0 flex-1 rounded border border-border-subtle bg-surface px-2 py-1 text-xs text-sand-primary"
                  >
                    <option value="">Environment…</option>
                    {environments.map((env) => <option key={env.id} value={env.id}>{env.name}</option>)}
                  </select>
                  <button
                    type="button"
                    disabled={!pickEnvId}
                    onClick={handleInsertEnvironment}
                    className="shrink-0 rounded border border-border-strong px-2 py-1 text-[11px] text-gold hover:bg-surface-hover disabled:opacity-40"
                  >
                    Insert
                  </button>
                </div>
                <div className="flex gap-1.5">
                  <select
                    aria-label="Select character to insert"
                    value={pickCharId}
                    onChange={(e) => setPickCharId(e.target.value)}
                    className="min-w-0 flex-1 rounded border border-border-subtle bg-surface px-2 py-1 text-xs text-sand-primary"
                  >
                    <option value="">Character…</option>
                    {characterProfiles.map((ch) => <option key={ch.id} value={ch.id}>{ch.name}</option>)}
                  </select>
                  <button
                    type="button"
                    disabled={!pickCharId}
                    onClick={handleInsertCharacter}
                    className="shrink-0 rounded border border-border-strong px-2 py-1 text-[11px] text-gold hover:bg-surface-hover disabled:opacity-40"
                  >
                    Insert
                  </button>
                </div>
                <div className="flex gap-1.5">
                  <select
                    aria-label="Select camera preset to insert"
                    value={pickCameraId}
                    onChange={(e) => setPickCameraId(e.target.value)}
                    className="min-w-0 flex-1 rounded border border-border-subtle bg-surface px-2 py-1 text-xs text-sand-primary"
                  >
                    <option value="">Camera Preset…</option>
                    {cameraTemplates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                  <button
                    type="button"
                    disabled={!pickCameraId}
                    onClick={() => handleInsertTemplate('camera', pickCameraId, () => setPickCameraId(''), setCamera)}
                    className="shrink-0 rounded border border-border-strong px-2 py-1 text-[11px] text-gold hover:bg-surface-hover disabled:opacity-40"
                  >
                    Insert
                  </button>
                </div>
                <div className="flex gap-1.5">
                  <select
                    aria-label="Select lighting preset to insert"
                    value={pickLightingId}
                    onChange={(e) => setPickLightingId(e.target.value)}
                    className="min-w-0 flex-1 rounded border border-border-subtle bg-surface px-2 py-1 text-xs text-sand-primary"
                  >
                    <option value="">Lighting Preset…</option>
                    {lightingTemplates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                  <button
                    type="button"
                    disabled={!pickLightingId}
                    onClick={() => handleInsertTemplate('lighting', pickLightingId, () => setPickLightingId(''), setLighting)}
                    className="shrink-0 rounded border border-border-strong px-2 py-1 text-[11px] text-gold hover:bg-surface-hover disabled:opacity-40"
                  >
                    Insert
                  </button>
                </div>
                <div className="flex gap-1.5">
                  <select
                    aria-label="Select audio preset to insert"
                    value={pickAudioId}
                    onChange={(e) => setPickAudioId(e.target.value)}
                    className="min-w-0 flex-1 rounded border border-border-subtle bg-surface px-2 py-1 text-xs text-sand-primary"
                  >
                    <option value="">Audio Preset…</option>
                    {audioTemplates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                  <button
                    type="button"
                    disabled={!pickAudioId}
                    onClick={() => handleInsertTemplate('audio', pickAudioId, () => setPickAudioId(''), setAudio)}
                    className="shrink-0 rounded border border-border-strong px-2 py-1 text-[11px] text-gold hover:bg-surface-hover disabled:opacity-40"
                  >
                    Insert
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="sc-title" className="block text-xs text-sand-secondary">Scene Title</label>
                <input id="sc-title" value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary" />
              </div>
              <div>
                <label htmlFor="sc-type" className="block text-xs text-sand-secondary">Template Type</label>
                <select id="sc-type" value={sceneType} onChange={(e) => setSceneType(e.target.value as SceneTemplateType)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary">
                  {SCENE_TEMPLATE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="sc-period" className="block text-xs text-sand-secondary">Period</label>
                <select id="sc-period" value={period} onChange={(e) => setPeriod(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary">
                  {HISTORICAL_PERIODS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="sc-dur" className="block text-xs text-sand-secondary">Duration</label>
                <input id="sc-dur" value={duration} onChange={(e) => setDuration(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 font-mono text-xs tabular-nums text-sand-primary" />
              </div>
              <div>
                <label htmlFor="sc-status" className="block text-xs text-sand-secondary">Historical Status</label>
                <select id="sc-status" value={historicalStatus} onChange={(e) => setHistoricalStatus(e.target.value as EvidenceType)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary">
                  {EVIDENCE_TYPES.map((e) => <option key={e} value={e}>{e}</option>)}
                </select>
              </div>
              {[
                { id: 'loc', label: 'Location', val: location, set: setLocation },
                { id: 'env', label: 'Environment', val: environment, set: setEnvironment },
                { id: 'chars', label: 'Characters', val: characters, set: setCharacters },
                { id: 'act', label: 'Activities', val: activities, set: setActivities },
                { id: 'props', label: 'Props', val: props, set: setProps },
                { id: 'cam', label: 'Camera', val: camera, set: setCamera },
                { id: 'light', label: 'Lighting', val: lighting, set: setLighting },
                { id: 'anim', label: 'Animation Notes', val: animation, set: setAnimation },
                { id: 'audio', label: 'Audio Plan', val: audio, set: setAudio },
                { id: 'style', label: 'Visual Style', val: visualStyle, set: setVisualStyle },
                { id: 'notes', label: 'Historical & Caution Notes', val: notes, set: setNotes },
              ].map((f) => (
                <div key={f.id} className={f.id === 'notes' ? 'sm:col-span-2' : ''}>
                  <label htmlFor={`sc-${f.id}`} className="block text-xs text-sand-secondary">{f.label}</label>
                  <textarea id={`sc-${f.id}`} rows={2} value={f.val} onChange={(e) => f.set(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary" />
                </div>
              ))}
            </div>

            <div className="flex justify-end border-t border-border-subtle pt-3">
              <button type="button" onClick={() => void handleSave()} className="rounded-md bg-gold px-5 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover">
                Save Scene Template
              </button>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title ?? ''}"?`}
        description="Removes this scene template from IndexedDB."
        confirmLabel="Delete"
        destructive
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
