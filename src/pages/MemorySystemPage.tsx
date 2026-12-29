import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { db } from '../db/database';
import type {
  AudioPlanRecord,
  CharacterBibleRecord,
  ContextPackageRecord,
  ContinuityRuleRecord,
  ContinuityWarningRecord,
  EnvironmentBibleRecord,
  HistoricalClaimRecord,
  HistoricalEventRecord,
  HistoricalPeriodRecord,
  HistoricalSourceRecord,
  LightingPlanRecord,
  MemoryRelationshipRecord,
  MemoryVersionRecord,
  ProductionDecisionRecord,
  ProductionProjectRecord,
  ProductionSceneRecord,
  ProjectMemoryEntryRecord,
  ShotRecord,
  VoiceProfileRecord,
} from '../types/models';
import { MemoryRecordsPanel } from '../components/memory-system/MemoryRecordsPanel';
import { BiblesPanel } from '../components/memory-system/BiblesPanel';
import { RulesCheckerPanel } from '../components/memory-system/RulesCheckerPanel';
import { GraphSearchPanel } from '../components/memory-system/GraphSearchPanel';
import { ContextImportPanel } from '../components/memory-system/ContextImportPanel';

interface MemorySystemPageProps {
  revision: number;
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

type StudioTab =
  | 'dashboard'
  | 'memory'
  | 'bibles'
  | 'rules'
  | 'graph'
  | 'context';

const TABS: Array<{ id: StudioTab; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'memory', label: 'Memory & Decisions' },
  { id: 'bibles', label: 'Bibles' },
  { id: 'rules', label: 'Rules & Checker' },
  { id: 'graph', label: 'Graph & Search' },
  { id: 'context', label: 'Context & Import' },
];

export function MemorySystemPage({ revision, onDataChanged, notify }: MemorySystemPageProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>('dashboard');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const initialLoadedRef = useRef(false);
  const [loading, setLoading] = useState(true);

  const [projects, setProjects] = useState<ProductionProjectRecord[]>([]);
  const [scenes, setScenes] = useState<ProductionSceneRecord[]>([]);
  const [shots, setShots] = useState<ShotRecord[]>([]);
  const [lightingPlans, setLightingPlans] = useState<LightingPlanRecord[]>([]);
  const [audioPlans, setAudioPlans] = useState<AudioPlanRecord[]>([]);
  const [voiceProfiles, setVoiceProfiles] = useState<VoiceProfileRecord[]>([]);
  const [memoryEntries, setMemoryEntries] = useState<ProjectMemoryEntryRecord[]>([]);
  const [characterBibles, setCharacterBibles] = useState<CharacterBibleRecord[]>([]);
  const [environmentBibles, setEnvironmentBibles] = useState<EnvironmentBibleRecord[]>([]);
  const [rules, setRules] = useState<ContinuityRuleRecord[]>([]);
  const [warnings, setWarnings] = useState<ContinuityWarningRecord[]>([]);
  const [decisions, setDecisions] = useState<ProductionDecisionRecord[]>([]);
  const [versions, setVersions] = useState<MemoryVersionRecord[]>([]);
  const [relationships, setRelationships] = useState<MemoryRelationshipRecord[]>([]);
  const [contextPackages, setContextPackages] = useState<ContextPackageRecord[]>([]);
  const [periods, setPeriods] = useState<HistoricalPeriodRecord[]>([]);
  const [events, setEvents] = useState<HistoricalEventRecord[]>([]);
  const [sources, setSources] = useState<HistoricalSourceRecord[]>([]);
  const [claims, setClaims] = useState<HistoricalClaimRecord[]>([]);

  const loadAll = useCallback(async () => {
    const [
      projRows,
      sceneRows,
      shotRows,
      lightRows,
      audioRows,
      voiceRows,
      memRows,
      cbRows,
      ebRows,
      ruleRows,
      warnRows,
      decRows,
      verRows,
      relRows,
      ctxRows,
      perRows,
      evRows,
      srcRows,
      clmRows,
    ] = await Promise.all([
      db.productionProjects.toArray(),
      db.productionScenes.toArray(),
      db.shots.toArray(),
      db.lightingPlans.toArray(),
      db.audioPlans.toArray(),
      db.voiceProfiles.toArray(),
      db.projectMemory.toArray(),
      db.characterBibles.toArray(),
      db.environmentBibles.toArray(),
      db.continuityRules.toArray(),
      db.continuityWarnings.toArray(),
      db.productionDecisions.toArray(),
      db.memoryVersions.toArray(),
      db.memoryRelationships.toArray(),
      db.contextPackages.toArray(),
      db.historicalPeriods.toArray(),
      db.historicalEvents.toArray(),
      db.historicalSources.toArray(),
      db.historicalClaims.toArray(),
    ]);

    setProjects(projRows);
    setScenes(sceneRows);
    setShots(shotRows);
    setLightingPlans(lightRows);
    setAudioPlans(audioRows);
    setVoiceProfiles(voiceRows);
    setMemoryEntries(memRows);
    setCharacterBibles(cbRows);
    setEnvironmentBibles(ebRows);
    setRules(ruleRows);
    setWarnings(warnRows);
    setDecisions(decRows);
    setVersions(verRows);
    setRelationships(relRows);
    setContextPackages(ctxRows);
    setPeriods(perRows);
    setEvents(evRows);
    setSources(srcRows);
    setClaims(clmRows);

    setSelectedProjectId((prev) => {
      if (prev && projRows.some((p) => p.id === prev)) return prev;
      return projRows[0]?.id ?? '';
    });

    if (!initialLoadedRef.current) {
      initialLoadedRef.current = true;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll, revision]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? projects[0],
    [projects, selectedProjectId]
  );

  const projectScenes = useMemo(
    () =>
      activeProject
        ? scenes
            .filter((s) => s.projectId === activeProject.id)
            .sort((a, b) => a.sceneNumber - b.sceneNumber)
        : [],
    [scenes, activeProject]
  );

  const projectShots = useMemo(
    () => (activeProject ? shots.filter((sh) => sh.projectId === activeProject.id) : []),
    [shots, activeProject]
  );

  const kpis = useMemo(() => {
    const activeProjects = projects.filter((p) => p.status !== 'Archived').length;
    const unresolvedWarnings = warnings.filter((w) => w.status === 'unresolved').length;
    return [
      { label: 'Total Projects', value: projects.length },
      { label: 'Active Projects', value: activeProjects },
      { label: 'Memory Records', value: memoryEntries.length },
      { label: 'Character Bibles', value: characterBibles.length },
      { label: 'Environment Bibles', value: environmentBibles.length },
      { label: 'Production Decisions', value: decisions.length },
      { label: 'Continuity Rules', value: rules.length },
      { label: 'Memory Snapshots', value: versions.length },
      { label: 'Unresolved Warnings', value: unresolvedWarnings, highlight: unresolvedWarnings > 0 },
    ];
  }, [projects, memoryEntries, characterBibles, environmentBibles, decisions, rules, versions, warnings]);

  const recentUpdates = useMemo(() => {
    const combined = [
      ...memoryEntries.map((m) => ({
        id: `mem-${m.id}`,
        kind: m.category,
        title: m.title,
        updatedAt: m.updatedAt,
      })),
      ...characterBibles.map((c) => ({
        id: `cb-${c.id}`,
        kind: 'Character Bible',
        title: c.name,
        updatedAt: c.updatedAt,
      })),
      ...environmentBibles.map((e) => ({
        id: `eb-${e.id}`,
        kind: 'Environment Bible',
        title: e.location,
        updatedAt: e.updatedAt,
      })),
      ...decisions.map((d) => ({
        id: `dec-${d.id}`,
        kind: 'Decision',
        title: d.decision,
        updatedAt: d.updatedAt,
      })),
      ...rules.map((r) => ({
        id: `rule-${r.id}`,
        kind: `Rule (${r.level})`,
        title: r.title,
        updatedAt: r.updatedAt,
      })),
    ];
    return combined
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 8);
  }, [memoryEntries, characterBibles, environmentBibles, decisions, rules]);

  const handleChanged = useCallback(() => {
    onDataChanged();
    void loadAll();
  }, [onDataChanged, loadAll]);

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-sand-muted">
        Loading Project Memory &amp; Continuity System…
      </div>
    );
  }

  return (
    <div className="space-y-6 min-w-0">
      {/* Header & Project Selector */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold text-sand-primary">Memory &amp; Continuity</h1>
          <p className="mt-1 text-sm text-sand-secondary">
            Local-first project memory, reusable Character &amp; Environment Bibles, continuity verification, version history, and manual AI context packaging.
          </p>
        </div>

        {projects.length > 0 && (
          <label className="block space-y-1 text-xs text-sand-muted sm:w-72 shrink-0">
            <span>Active Video Project</span>
            <select
              value={activeProject?.id ?? ''}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              aria-label="Active Video Project"
              className="w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-xs text-sand-primary"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {/* Honest Local-First Disclosure */}
      <div className="rounded-md border border-gold/30 bg-[#1a1812] px-4 py-2.5 text-xs text-sand-secondary">
        Memory stays strictly inside your local browser IndexedDB. External AI services do <span className="font-semibold text-gold">not</span> automatically read or sync with HIWS — use <span className="text-sand-primary">Context &amp; Import</span> to copy or export packages manually.
      </div>

      {/* Accessible wrapping tabs */}
      <div role="tablist" aria-label="Memory and Continuity sections" className="flex flex-wrap gap-2 border-b border-border-subtle pb-3">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-gold text-[#14130f]'
                  : 'border border-border-subtle bg-surface text-sand-secondary hover:bg-surface-hover hover:text-sand-primary'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {!activeProject ? (
        <div className="rounded-lg border border-border-subtle bg-surface p-6 text-sm text-sand-secondary">
          No Video Production Projects found yet. Create a project in <span className="text-sand-primary font-medium">Scene Builder</span> first to attach memory, bibles, and continuity rules.
        </div>
      ) : (
        <>
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-3">
                {kpis.map((kpi) => (
                  <div
                    key={kpi.label}
                    className={`rounded-lg border p-4 ${
                      kpi.highlight
                        ? 'border-gold/50 bg-[#1d1912]'
                        : 'border-border-subtle bg-surface'
                    }`}
                  >
                    <div className="text-[11px] uppercase tracking-wider text-sand-muted">
                      {kpi.label}
                    </div>
                    <div className={`mt-1 text-2xl font-semibold tabular-nums ${kpi.highlight ? 'text-gold' : 'text-sand-primary'}`}>
                      {kpi.value}
                    </div>
                  </div>
                ))}
              </div>

              <section className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
                <h2 className="text-base font-semibold text-sand-primary">Recent Memory Updates</h2>
                {recentUpdates.length === 0 ? (
                  <p className="text-xs text-sand-muted">No updates yet.</p>
                ) : (
                  <div className="divide-y divide-border-subtle">
                    {recentUpdates.map((item) => (
                      <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                        <div className="min-w-0">
                          <span className="font-mono text-[10px] uppercase text-gold mr-2">{item.kind}</span>
                          <span className="text-sand-primary break-words">{item.title}</span>
                        </div>
                        <span className="text-[11px] text-sand-muted shrink-0">
                          {new Date(item.updatedAt).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {activeTab === 'memory' && (
            <MemoryRecordsPanel
              projectId={activeProject.id}
              entries={memoryEntries}
              decisions={decisions}
              versions={versions}
              scenes={projectScenes}
              characterBibles={characterBibles.filter((c) => c.projectId === activeProject.id)}
              onChanged={handleChanged}
              notify={notify}
            />
          )}

          {activeTab === 'bibles' && (
            <BiblesPanel
              projectId={activeProject.id}
              characterBibles={characterBibles}
              environmentBibles={environmentBibles}
              scenes={projectScenes}
              versions={versions}
              onChanged={handleChanged}
              notify={notify}
            />
          )}

          {activeTab === 'rules' && (
            <RulesCheckerPanel
              project={activeProject}
              scenes={projectScenes}
              shots={projectShots}
              lightingPlans={lightingPlans.filter((l) => l.projectId === activeProject.id)}
              audioPlans={audioPlans.filter((a) => a.projectId === activeProject.id)}
              voiceProfiles={voiceProfiles.filter((v) => v.projectId === activeProject.id)}
              characterBibles={characterBibles.filter((c) => c.projectId === activeProject.id)}
              environmentBibles={environmentBibles.filter((e) => e.projectId === activeProject.id)}
              rules={rules}
              warnings={warnings}
              decisions={decisions.filter((d) => d.projectId === activeProject.id)}
              onChanged={handleChanged}
              notify={notify}
            />
          )}

          {activeTab === 'graph' && (
            <GraphSearchPanel
              project={activeProject}
              projects={projects}
              memoryEntries={memoryEntries}
              characterBibles={characterBibles}
              environmentBibles={environmentBibles}
              scenes={projectScenes}
              shots={projectShots}
              audioPlans={audioPlans.filter((a) => a.projectId === activeProject.id)}
              rules={rules}
              decisions={decisions}
              manualEdges={relationships}
              periods={periods}
              events={events}
              sources={sources}
              claims={claims}
              onChanged={handleChanged}
              notify={notify}
            />
          )}

          {activeTab === 'context' && (
            <ContextImportPanel
              project={activeProject}
              memoryEntries={memoryEntries}
              characterBibles={characterBibles}
              environmentBibles={environmentBibles}
              scenes={projectScenes}
              rules={rules}
              decisions={decisions}
              sources={sources}
              contextPackages={contextPackages}
              onChanged={handleChanged}
              notify={notify}
            />
          )}
        </>
      )}
    </div>
  );
}
