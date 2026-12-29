import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Clapperboard } from 'lucide-react';
import { db } from '../db/database';
import type {
  ArchitectureProfileRecord,
  AudioTrackRecord,
  CharacterConsistencySheetRecord,
  CostumeProfileRecord,
  HistoricalSourceRecord,
  ProductionExportRecord,
  ProductionProjectRecord,
  ProductionSceneRecord,
  SceneContinuityRecord,
  ScriptRecord,
  ShotRecord,
  StoryboardPanelRecord,
  VisualCharacterProfileRecord,
  VisualEnvironmentProfileRecord,
} from '../types/models';
import { computeProjectDurations, evaluateSceneContinuity, formatDurationMmSs } from '../services/sceneBuilder';
import { ProjectScriptPanel } from '../components/scene-builder/ProjectScriptPanel';
import { ScenesShotsPanel } from '../components/scene-builder/ScenesShotsPanel';
import { StoryboardPanel } from '../components/scene-builder/StoryboardPanel';
import { ContinuityTimelinePanel } from '../components/scene-builder/ContinuityTimelinePanel';
import { ExportPackagePanel } from '../components/scene-builder/ExportPackagePanel';

type BuilderTab = 'dashboard' | 'project' | 'scenes' | 'storyboard' | 'timeline' | 'continuity' | 'audio' | 'export';

const TABS: Array<{ id: BuilderTab; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'project', label: 'Project & Script' },
  { id: 'scenes', label: 'Scenes & Shots' },
  { id: 'storyboard', label: 'Storyboard' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'continuity', label: 'Continuity' },
  { id: 'audio', label: 'Dialogue & Audio' },
  { id: 'export', label: 'Export' },
];

interface SceneBuilderPageProps {
  revision: number;
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function SceneBuilderPage({ revision, onDataChanged, notify }: SceneBuilderPageProps) {
  const [activeTab, setActiveTab] = useState<BuilderTab>('dashboard');
  const [loading, setLoading] = useState(true);
  const initialLoadedRef = useRef(false);

  const [projects, setProjects] = useState<ProductionProjectRecord[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [scripts, setScripts] = useState<ScriptRecord[]>([]);
  const [scenes, setScenes] = useState<ProductionSceneRecord[]>([]);
  const [shots, setShots] = useState<ShotRecord[]>([]);
  const [panels, setPanels] = useState<StoryboardPanelRecord[]>([]);
  const [narrationTracks, setNarrationTracks] = useState<AudioTrackRecord[]>([]);
  const [dialogueTracks, setDialogueTracks] = useState<AudioTrackRecord[]>([]);
  const [continuity, setContinuity] = useState<SceneContinuityRecord[]>([]);
  const [exportsHistory, setExportsHistory] = useState<ProductionExportRecord[]>([]);

  // Linked Phase 3 & Phase 4 catalogs
  const [characters, setCharacters] = useState<VisualCharacterProfileRecord[]>([]);
  const [sheets, setSheets] = useState<CharacterConsistencySheetRecord[]>([]);
  const [costumes, setCostumes] = useState<CostumeProfileRecord[]>([]);
  const [architecture, setArchitecture] = useState<ArchitectureProfileRecord[]>([]);
  const [environments, setEnvironments] = useState<VisualEnvironmentProfileRecord[]>([]);
  const [sources, setSources] = useState<HistoricalSourceRecord[]>([]);

  const loadAll = useCallback(
    async (isInitial: boolean) => {
      if (isInitial) setLoading(true);
      try {
        const [
          projRows,
          scriptRows,
          sceneRows,
          shotRows,
          panelRows,
          narRows,
          dlgRows,
          contRows,
          expRows,
          charRows,
          sheetRows,
          costRows,
          archRows,
          envRows,
          srcRows,
        ] = await Promise.all([
          db.productionProjects.toArray(),
          db.scripts.toArray(),
          db.productionScenes.toArray(),
          db.shots.toArray(),
          db.storyboardPanels.toArray(),
          db.narrationTracks.toArray(),
          db.dialogueTracks.toArray(),
          db.sceneContinuity.toArray(),
          db.productionExports.toArray(),
          db.characterProfiles.toArray(),
          db.characterConsistencySheets.toArray(),
          db.costumeProfiles.toArray(),
          db.architectureProfiles.toArray(),
          db.environmentProfiles.toArray(),
          db.historicalSources.toArray(),
        ]);
        setProjects(projRows);
        setSelectedProjectId((prev) => (prev && projRows.some((p) => p.id === prev) ? prev : projRows[0]?.id ?? ''));
        setScripts(scriptRows);
        setScenes(sceneRows);
        setShots(shotRows);
        setPanels(panelRows);
        setNarrationTracks(narRows);
        setDialogueTracks(dlgRows);
        setContinuity(contRows);
        setExportsHistory(expRows);
        setCharacters(charRows);
        setSheets(sheetRows);
        setCostumes(costRows);
        setArchitecture(archRows);
        setEnvironments(envRows);
        setSources(srcRows);
      } catch (err) {
        notify('error', `Failed to load Scene Builder: ${err instanceof Error ? err.message : 'error'}`);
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

  const pScenes = useMemo(() => scenes.filter((s) => s.projectId === activeProject?.id), [scenes, activeProject]);
  const pShots = useMemo(() => shots.filter((s) => s.projectId === activeProject?.id), [shots, activeProject]);
  const pPanels = useMemo(() => panels.filter((p) => p.projectId === activeProject?.id), [panels, activeProject]);
  const pScripts = useMemo(() => scripts.filter((s) => s.projectId === activeProject?.id), [scripts, activeProject]);
  const pNar = useMemo(() => narrationTracks.filter((t) => t.projectId === activeProject?.id), [narrationTracks, activeProject]);
  const pDlg = useMemo(() => dialogueTracks.filter((t) => t.projectId === activeProject?.id), [dialogueTracks, activeProject]);
  const pCont = useMemo(() => continuity.filter((c) => c.projectId === activeProject?.id), [continuity, activeProject]);
  const pExp = useMemo(() => exportsHistory.filter((e) => e.projectId === activeProject?.id), [exportsHistory, activeProject]);

  const durationSummary = useMemo(
    () => computeProjectDurations(pScenes, pShots, activeProject?.targetDurationSec ?? 0),
    [pScenes, pShots, activeProject]
  );

  const continuityWarnings = useMemo(
    () =>
      activeProject
        ? evaluateSceneContinuity({
            projectPeriod: activeProject.historicalPeriod,
            scenes: pScenes,
            shots: pShots,
            continuityRecords: pCont,
            characters,
            costumes,
            architecture,
            environments,
            sources,
          })
        : [],
    [activeProject, pScenes, pShots, pCont, characters, costumes, architecture, environments, sources]
  );

  if (loading) {
    return (
      <div className="flex min-h-[30vh] items-center justify-center text-sm text-sand-muted">
        Loading Scene Builder & Storyboard Engine…
      </div>
    );
  }

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-sand-primary">
            Scene Builder & Storyboard Engine
          </h1>
          <p className="mt-1 text-sm text-sand-secondary">
            Pre-production planning engine turning scripts into ordered scenes, shots, storyboards, continuity checks, and cinematic prompts.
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
      <div className="flex flex-wrap gap-1.5 border-b border-border-subtle pb-3" role="tablist" aria-label="Scene Builder Sections">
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

      {activeTab === 'dashboard' && (
        <div className="space-y-5">
          <div className="rounded-lg border border-gold/40 bg-[#1c1811] p-4 text-xs leading-relaxed text-sand-secondary flex items-start gap-3">
            <Clapperboard className="h-5 w-5 text-gold shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-sand-primary">
                Pre-Production Engine Only — No Video Rendering or External AI Generation
              </div>
              <p className="mt-0.5">
                All script analysis is deterministic and rule-based. Storyboards use editable frame placeholders instead of fake generated images. Islamic visual safeguards apply across scripts and prompts.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Projects', val: projects.length },
              { label: 'Scenes', val: pScenes.length },
              { label: 'Shots', val: pShots.length },
              { label: 'Storyboards', val: pPanels.length },
              { label: 'Est. Runtime', val: formatDurationMmSs(durationSummary.totalEstimatedSec) },
              { label: 'Continuity Notes', val: continuityWarnings.length },
            ].map((k) => (
              <div key={k.label} className="rounded-lg border border-border-subtle bg-surface p-4">
                <div className="text-xs text-sand-muted">{k.label}</div>
                <div className="mt-1.5 font-mono text-2xl font-semibold text-sand-primary tabular-nums">{k.val}</div>
              </div>
            ))}
          </div>

          {activeProject && (
            <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-2">
              <h2 className="text-lg font-semibold text-sand-primary">{activeProject.title}</h2>
              <p className="text-xs text-sand-secondary leading-relaxed">{activeProject.description}</p>
              <div className="flex flex-wrap gap-2 pt-2 text-[11px] font-mono text-sand-muted">
                <span className="rounded border border-border-strong px-2 py-0.5">{activeProject.category}</span>
                <span className="rounded border border-border-strong px-2 py-0.5">{activeProject.historicalPeriod}</span>
                <span className="rounded border border-border-strong px-2 py-0.5">{activeProject.aspectRatio}</span>
                <span className="rounded border border-border-strong px-2 py-0.5">{activeProject.frameRate}</span>
                <span className="rounded border border-border-strong px-2 py-0.5">{activeProject.resolutionTarget}</span>
                <span className="rounded border border-teal/40 bg-[#142220] px-2 py-0.5 text-teal-text">{activeProject.status}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'project' && (
        <ProjectScriptPanel
          projects={projects}
          activeProject={activeProject}
          scripts={scripts}
          onSelectProject={setSelectedProjectId}
          onDataChanged={onDataChanged}
          notify={notify}
        />
      )}

      {activeProject && activeTab === 'scenes' && (
        <ScenesShotsPanel
          project={activeProject}
          scenes={pScenes}
          shots={pShots}
          continuity={pCont}
          characters={characters}
          sheets={sheets}
          costumes={costumes}
          architecture={architecture}
          environments={environments}
          sources={sources}
          onDataChanged={onDataChanged}
          notify={notify}
        />
      )}

      {activeProject && activeTab === 'storyboard' && (
        <StoryboardPanel
          project={activeProject}
          scenes={pScenes}
          shots={pShots}
          panels={pPanels}
          onDataChanged={onDataChanged}
          notify={notify}
        />
      )}

      {activeProject && (activeTab === 'timeline' || activeTab === 'continuity' || activeTab === 'audio') && (
        <ContinuityTimelinePanel
          mode={activeTab}
          project={activeProject}
          scenes={pScenes}
          shots={pShots}
          continuity={pCont}
          narrationTracks={pNar}
          dialogueTracks={pDlg}
          characters={characters}
          costumes={costumes}
          architecture={architecture}
          environments={environments}
          sources={sources}
          onDataChanged={onDataChanged}
          notify={notify}
        />
      )}

      {activeProject && activeTab === 'export' && (
        <ExportPackagePanel
          project={activeProject}
          scripts={pScripts}
          scenes={pScenes}
          shots={pShots}
          panels={pPanels}
          tracks={[...pNar, ...pDlg]}
          continuity={pCont}
          exportsHistory={pExp}
          characters={characters}
          costumes={costumes}
          architecture={architecture}
          environments={environments}
          sources={sources}
          onDataChanged={onDataChanged}
          notify={notify}
        />
      )}
    </div>
  );
}
