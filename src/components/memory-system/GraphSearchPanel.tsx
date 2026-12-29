import { useMemo, useState } from 'react';
import { ArrowRight, Plus, Search, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import {
  buildRelationshipExplorerEdges,
  searchProjectMemory,
} from '../../services/projectMemory';
import {
  GRAPH_ENTITY_TYPES,
  type AudioPlanRecord,
  type CharacterBibleRecord,
  type ContinuityRuleRecord,
  type EnvironmentBibleRecord,
  type GraphEntityType,
  type HistoricalClaimRecord,
  type HistoricalEventRecord,
  type HistoricalPeriodRecord,
  type HistoricalSourceRecord,
  type MemoryRelationshipRecord,
  type ProductionDecisionRecord,
  type ProductionProjectRecord,
  type ProductionSceneRecord,
  type ProjectMemoryEntryRecord,
  type ShotRecord,
} from '../../types/models';
import { memoryRelationshipSchema } from '../../validators/schemas';

interface GraphSearchPanelProps {
  project: ProductionProjectRecord;
  projects: ProductionProjectRecord[];
  memoryEntries: ProjectMemoryEntryRecord[];
  characterBibles: CharacterBibleRecord[];
  environmentBibles: EnvironmentBibleRecord[];
  scenes: ProductionSceneRecord[];
  shots: ShotRecord[];
  audioPlans: AudioPlanRecord[];
  rules: ContinuityRuleRecord[];
  decisions: ProductionDecisionRecord[];
  manualEdges: MemoryRelationshipRecord[];
  periods: HistoricalPeriodRecord[];
  events: HistoricalEventRecord[];
  sources: HistoricalSourceRecord[];
  claims: HistoricalClaimRecord[];
  onChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const SEARCH_CATEGORIES = [
  'All',
  'Project Identity',
  'Historical Memory',
  'Character Memory',
  'Environment Memory',
  'Production Memory',
  'Decision Memory',
  'Character Bible',
  'Environment Bible',
  'Scene',
  'Decision',
  'Continuity Rule',
  'Historical Source',
];

export function GraphSearchPanel({
  project,
  projects,
  memoryEntries,
  characterBibles,
  environmentBibles,
  scenes,
  shots,
  audioPlans,
  rules,
  decisions,
  manualEdges,
  periods,
  events,
  sources,
  claims,
  onChanged,
  notify,
}: GraphSearchPanelProps) {
  const [query, setQuery] = useState('');
  const [searchProj, setSearchProj] = useState(project.id);
  const [searchCat, setSearchCat] = useState('All');
  const [sinceDate, setSinceDate] = useState('');

  const [edgeFilter, setEdgeFilter] = useState<string>('all');
  const [edgeForm, setEdgeForm] = useState({
    sourceType: 'decision' as GraphEntityType,
    sourceLabel: '',
    relationLabel: 'links to',
    targetType: 'scene' as GraphEntityType,
    targetLabel: '',
  });

  const searchResults = useMemo(
    () =>
      searchProjectMemory(
        query,
        { projectId: searchProj || undefined, category: searchCat, sinceDate: sinceDate || undefined },
        { memoryEntries, characterBibles, environmentBibles, scenes, decisions, rules, sources }
      ),
    [query, searchProj, searchCat, sinceDate, memoryEntries, characterBibles, environmentBibles, scenes, decisions, rules, sources]
  );

  const explorerEdges = useMemo(
    () =>
      buildRelationshipExplorerEdges({
        project,
        periods,
        events,
        sources,
        claims,
        characterBibles,
        environmentBibles,
        scenes,
        shots,
        audioPlans,
        decisions,
        manualEdges: manualEdges.filter((m) => m.projectId === project.id),
      }),
    [project, periods, events, sources, claims, characterBibles, environmentBibles, scenes, shots, audioPlans, decisions, manualEdges]
  );

  const filteredEdges = useMemo(() => {
    if (edgeFilter === 'all') return explorerEdges;
    return explorerEdges.filter((e) => e.sourceType === edgeFilter || e.targetType === edgeFilter);
  }, [explorerEdges, edgeFilter]);

  const addManualEdge = async (e: React.FormEvent) => {
    e.preventDefault();
    const record: MemoryRelationshipRecord = {
      id: `mrel-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      projectId: project.id,
      sourceType: edgeForm.sourceType,
      sourceId: edgeForm.sourceLabel.trim().toLowerCase().replace(/\s+/g, '-').slice(0, 80) || 'node-a',
      sourceLabel: edgeForm.sourceLabel.trim(),
      relationLabel: edgeForm.relationLabel.trim() || 'links to',
      targetType: edgeForm.targetType,
      targetId: edgeForm.targetLabel.trim().toLowerCase().replace(/\s+/g, '-').slice(0, 80) || 'node-b',
      targetLabel: edgeForm.targetLabel.trim(),
      createdAt: new Date().toISOString(),
    };

    const parsed = memoryRelationshipSchema.safeParse(record);
    if (!parsed.success) {
      notify('error', parsed.error.issues[0]?.message ?? 'Invalid relationship link.');
      return;
    }

    await db.memoryRelationships.put(parsed.data);
    setEdgeForm((f) => ({ ...f, sourceLabel: '', targetLabel: '' }));
    notify('success', 'Added relationship link to knowledge graph.');
    onChanged();
  };

  const deleteManualEdge = async (id: string) => {
    await db.memoryRelationships.delete(id);
    notify('info', 'Removed manual relationship link.');
    onChanged();
  };

  return (
    <div className="space-y-8">
      {/* Unified Memory Search */}
      <section className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-gold" />
          <h2 className="text-base font-semibold text-sand-primary">Unified Memory Search</h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, characters, scenes, rules..."
            className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
          />
          <select
            value={searchProj}
            onChange={(e) => setSearchProj(e.target.value)}
            className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
          <select
            value={searchCat}
            onChange={(e) => setSearchCat(e.target.value)}
            className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
          >
            {SEARCH_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={sinceDate}
            onChange={(e) => setSinceDate(e.target.value)}
            aria-label="Updated since date"
            className="w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
          />
        </div>

        <div className="text-[11px] text-sand-muted">{searchResults.length} result(s) found</div>
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {searchResults.slice(0, 16).map((item) => (
            <div
              key={`${item.category}-${item.id}`}
              className="rounded-md border border-border-subtle bg-[#12120f] p-3 space-y-1 min-w-0"
            >
              <div className="text-[10px] font-medium uppercase tracking-wider text-gold">
                {item.category} · {new Date(item.updatedAt).toLocaleDateString()}
              </div>
              <div className="text-xs font-semibold text-sand-primary break-words">{item.title}</div>
              <div className="text-[11px] text-sand-secondary line-clamp-2 break-words">
                {item.snippet}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Project Knowledge Graph / Relationship Explorer */}
      <section className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-sand-primary">Project Knowledge Graph</h2>
            <p className="text-xs text-sand-secondary">
              Navigable links connecting projects, sources, Character &amp; Environment Bibles, scenes, shots, audio plans, and decisions.
            </p>
          </div>
          <select
            value={edgeFilter}
            onChange={(e) => setEdgeFilter(e.target.value)}
            className="rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs text-sand-primary"
          >
            <option value="all">All entity types ({explorerEdges.length})</option>
            {GRAPH_ENTITY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {/* Add manual edge */}
        <form
          onSubmit={(e) => void addManualEdge(e)}
          className="grid grid-cols-1 gap-2 rounded-md border border-border-subtle bg-[#12120f] p-3 sm:grid-cols-2 lg:grid-cols-6"
        >
          <select
            value={edgeForm.sourceType}
            onChange={(e) => setEdgeForm((f) => ({ ...f, sourceType: e.target.value as GraphEntityType }))}
            className="rounded border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary"
          >
            {GRAPH_ENTITY_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <input
            required
            type="text"
            value={edgeForm.sourceLabel}
            onChange={(e) => setEdgeForm((f) => ({ ...f, sourceLabel: e.target.value }))}
            placeholder="From label"
            className="rounded border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary"
          />
          <input
            required
            type="text"
            value={edgeForm.relationLabel}
            onChange={(e) => setEdgeForm((f) => ({ ...f, relationLabel: e.target.value }))}
            placeholder="relation"
            className="rounded border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary"
          />
          <select
            value={edgeForm.targetType}
            onChange={(e) => setEdgeForm((f) => ({ ...f, targetType: e.target.value as GraphEntityType }))}
            className="rounded border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary"
          >
            {GRAPH_ENTITY_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <input
            required
            type="text"
            value={edgeForm.targetLabel}
            onChange={(e) => setEdgeForm((f) => ({ ...f, targetLabel: e.target.value }))}
            placeholder="To label"
            className="rounded border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 rounded bg-gold px-3 py-1.5 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Link
          </button>
        </form>

        <div className="space-y-2">
          {filteredEdges.map((edge) => (
            <div
              key={edge.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs"
            >
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="font-mono text-[10px] uppercase text-gold">{edge.sourceType}</span>
                <span className="font-medium text-sand-primary break-words">{edge.sourceLabel}</span>
                <ArrowRight className="h-3 w-3 text-sand-muted shrink-0" />
                <span className="italic text-teal-text">{edge.relationLabel}</span>
                <ArrowRight className="h-3 w-3 text-sand-muted shrink-0" />
                <span className="font-mono text-[10px] uppercase text-gold">{edge.targetType}</span>
                <span className="font-medium text-sand-primary break-words">{edge.targetLabel}</span>
              </div>
              {edge.isManual && (
                <button
                  type="button"
                  onClick={() => void deleteManualEdge(edge.id)}
                  aria-label="Remove manual link"
                  className="rounded border border-danger/40 p-1 text-danger hover:bg-danger-soft"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
