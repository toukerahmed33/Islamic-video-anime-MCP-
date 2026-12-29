import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Plus, Search, Trash2 } from 'lucide-react';
import { db } from '../db/database';
import {
  CONFIDENCE_LEVELS,
  EVIDENCE_TYPES,
  HISTORICAL_PERIODS,
  HISTORICAL_SOURCE_TYPES,
  KNOWLEDGE_CATEGORIES,
  type ConfidenceLevel,
  type EvidenceType,
  type HistoricalClaimRecord,
  type HistoricalEventRecord,
  type HistoricalFigureRecord,
  type HistoricalLocationRecord,
  type HistoricalPeriodRecord,
  type HistoricalRelationshipRecord,
  type HistoricalSourceRecord,
  type HistoricalSourceType,
  type IslamicReferenceRecord,
  type KnowledgeCategory,
} from '../types/models';
import { historicalSourceSchema } from '../validators/schemas';
import { slugifyId, triggerFileDownload } from '../services/skillMarkdown';
import {
  buildHistoricalJsonExport,
  buildHistoricalMarkdownReport,
  buildSafeCsv,
} from '../services/historicalResearch';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { KnowledgeDashboardPanel, type KnowledgeTab } from '../components/knowledge/KnowledgeDashboardPanel';
import { HistoricalPeriodsPanel } from '../components/knowledge/HistoricalPeriodsPanel';
import { HistoricalEventsPanel } from '../components/knowledge/HistoricalEventsPanel';
import { HistoricalFiguresPanel } from '../components/knowledge/HistoricalFiguresPanel';
import { HistoricalClaimsPanel } from '../components/knowledge/HistoricalClaimsPanel';
import { IslamicReferencesPanel } from '../components/knowledge/IslamicReferencesPanel';
import { HistoricalGeographyPanel } from '../components/knowledge/HistoricalGeographyPanel';
import { KnowledgeSearchLinksPanel } from '../components/knowledge/KnowledgeSearchLinksPanel';

interface KnowledgePageProps {
  revision: number;
  initialAction?: 'create' | null;
  onConsumeInitialAction?: () => void;
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const TABS: Array<{ id: KnowledgeTab; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'periods', label: 'Periods' },
  { id: 'events', label: 'Events' },
  { id: 'figures', label: 'Figures' },
  { id: 'sources', label: 'Sources' },
  { id: 'claims', label: 'Claims' },
  { id: 'islamic', label: 'Islamic Sources' },
  { id: 'geography', label: 'Geography' },
  { id: 'links', label: 'Search & Links' },
];

export function KnowledgePage({
  revision,
  initialAction,
  onConsumeInitialAction,
  onDataChanged,
  notify,
}: KnowledgePageProps) {
  const [activeTab, setActiveTab] = useState<KnowledgeTab>('dashboard');
  const [records, setRecords] = useState<HistoricalSourceRecord[]>([]);
  const [periods, setPeriods] = useState<HistoricalPeriodRecord[]>([]);
  const [events, setEvents] = useState<HistoricalEventRecord[]>([]);
  const [figures, setFigures] = useState<HistoricalFigureRecord[]>([]);
  const [claims, setClaims] = useState<HistoricalClaimRecord[]>([]);
  const [locations, setLocations] = useState<HistoricalLocationRecord[]>([]);
  const [relationships, setRelationships] = useState<HistoricalRelationshipRecord[]>([]);
  const [islamicRefs, setIslamicRefs] = useState<IslamicReferenceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Source tab filter state
  const [search, setSearch] = useState('');
  const [periodFilter, setPeriodFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [evidenceFilter, setEvidenceFilter] = useState('all');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<HistoricalSourceRecord | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  // Source form state (Phase 1 + optional Phase 3 bibliographic fields)
  const [title, setTitle] = useState('');
  const [period, setPeriod] = useState<string>(HISTORICAL_PERIODS[4]);
  const [category, setCategory] = useState<KnowledgeCategory>('Architecture');
  const [region, setRegion] = useState('');
  const [description, setDescription] = useState('');
  const [sourcesText, setSourcesText] = useState('');
  const [evidenceType, setEvidenceType] = useState<EvidenceType>('Historical Chronicle');
  const [confidenceLevel, setConfidenceLevel] = useState<ConfidenceLevel>('Medium');
  const [historicalNotes, setHistoricalNotes] = useState('');
  const [reconstructionNotes, setReconstructionNotes] = useState('');
  const [authorOrCompiler, setAuthorOrCompiler] = useState('');
  const [sourceType, setSourceType] = useState<HistoricalSourceType | ''>('');
  const [publicationInfo, setPublicationInfo] = useState('');
  const [originalLanguage, setOriginalLanguage] = useState('');
  const [publicationDate, setPublicationDate] = useState('');
  const [pageOrChapter, setPageOrChapter] = useState('');
  const [url, setUrl] = useState('');
  const [citation, setCitation] = useState('');
  const [reliabilityAssessment, setReliabilityAssessment] = useState('');

  const loadAllData = useCallback(async (isInitial = false) => {
    if (isInitial) setLoading(true);
    try {
      const [srcRows, perRows, evtRows, figRows, clmRows, locRows, relRows, islRows] = await Promise.all([
        db.historicalSources.orderBy('updatedAt').reverse().toArray(),
        db.historicalPeriods.toArray(),
        db.historicalEvents.toArray(),
        db.historicalFigures.toArray(),
        db.historicalClaims.toArray(),
        db.historicalLocations.toArray(),
        db.historicalRelationships.toArray(),
        db.islamicReferences.toArray(),
      ]);
      setRecords(srcRows);
      setPeriods(perRows);
      setEvents(evtRows);
      setFigures(figRows);
      setClaims(clmRows);
      setLocations(locRows);
      setRelationships(relRows);
      setIslamicRefs(islRows);
    } catch (err) {
      notify('error', `Failed to load knowledge database: ${err instanceof Error ? err.message : 'error'}`);
    } finally {
      if (isInitial) setLoading(false);
    }
  }, [notify]);

  const initialLoadedRef = useState(() => ({ done: false }))[0];

  useEffect(() => {
    const isInitial = !initialLoadedRef.done;
    initialLoadedRef.done = true;
    void loadAllData(isInitial);
  }, [loadAllData, revision, initialLoadedRef]);

  const startCreate = useCallback(() => {
    setActiveTab('sources');
    setIsCreating(true);
    setSelectedId(null);
    setTitle('');
    setPeriod(HISTORICAL_PERIODS[4]);
    setCategory('Architecture');
    setRegion('');
    setDescription('');
    setSourcesText('');
    setEvidenceType('Secondary Source');
    setConfidenceLevel('Low');
    setHistoricalNotes('');
    setReconstructionNotes('');
    setAuthorOrCompiler('');
    setSourceType('');
    setPublicationInfo('');
    setOriginalLanguage('');
    setPublicationDate('');
    setPageOrChapter('');
    setUrl('');
    setCitation('');
    setReliabilityAssessment('');
    setErrors([]);
  }, []);

  const selectRecord = useCallback((rec: HistoricalSourceRecord) => {
    setIsCreating(false);
    setSelectedId(rec.id);
    setTitle(rec.title);
    setPeriod(rec.period);
    setCategory(rec.category);
    setRegion(rec.region);
    setDescription(rec.description);
    setSourcesText(rec.sources.join('\n'));
    setEvidenceType(rec.evidenceType);
    setConfidenceLevel(rec.confidenceLevel);
    setHistoricalNotes(rec.historicalNotes);
    setReconstructionNotes(rec.reconstructionNotes);
    setAuthorOrCompiler(rec.authorOrCompiler ?? '');
    setSourceType(rec.sourceType ?? '');
    setPublicationInfo(rec.publicationInfo ?? '');
    setOriginalLanguage(rec.originalLanguage ?? '');
    setPublicationDate(rec.publicationDate ?? '');
    setPageOrChapter(rec.pageOrChapter ?? '');
    setUrl(rec.url ?? '');
    setCitation(rec.citation ?? '');
    setReliabilityAssessment(rec.reliabilityAssessment ?? '');
    setErrors([]);
  }, []);

  useEffect(() => {
    if (!loading && !isCreating && !selectedId && records.length > 0 && !initialAction) {
      selectRecord(records[0]);
    }
  }, [loading, isCreating, selectedId, records, initialAction, selectRecord]);

  useEffect(() => {
    if (initialAction === 'create') {
      startCreate();
      onConsumeInitialAction?.();
    }
  }, [initialAction, startCreate, onConsumeInitialAction]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (periodFilter !== 'all' && r.period !== periodFilter) return false;
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (evidenceFilter !== 'all' && r.evidenceType !== evidenceFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.region.toLowerCase().includes(q) ||
        (r.authorOrCompiler ?? '').toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.sources.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [records, search, periodFilter, categoryFilter, evidenceFilter]);

  const handleSave = async () => {
    const now = new Date().toISOString();
    const existing = !isCreating && selectedId ? records.find((r) => r.id === selectedId) : undefined;
    const id = existing?.id ?? `src-${slugifyId(title || 'source')}-${Date.now().toString(36).slice(-4)}`;
    const sourcesList = sourcesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const candidate: HistoricalSourceRecord = {
      id,
      title: title.trim(),
      period,
      category,
      region: region.trim(),
      description: description.trim(),
      sources: sourcesList,
      evidenceType,
      confidenceLevel,
      historicalNotes: historicalNotes.trim(),
      reconstructionNotes: reconstructionNotes.trim(),
      authorOrCompiler: authorOrCompiler.trim() || undefined,
      sourceType: sourceType || undefined,
      publicationInfo: publicationInfo.trim() || undefined,
      originalLanguage: originalLanguage.trim() || undefined,
      publicationDate: publicationDate.trim() || undefined,
      pageOrChapter: pageOrChapter.trim() || undefined,
      url: url.trim() || undefined,
      citation: citation.trim() || undefined,
      reliabilityAssessment: reliabilityAssessment.trim() || undefined,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    const parsed = historicalSourceSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
      notify('error', 'Fix validation errors before saving.');
      return;
    }

    try {
      await db.historicalSources.put(parsed.data);
      setIsCreating(false);
      setSelectedId(parsed.data.id);
      setErrors([]);
      await loadAllData();
      onDataChanged();
      notify('success', existing ? 'Historical source updated.' : 'Historical source added.');
    } catch (err) {
      notify('error', `Save failed: ${err instanceof Error ? err.message : 'database error'}`);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await db.historicalSources.delete(deleteTarget.id);
      if (selectedId === deleteTarget.id) setSelectedId(null);
      setDeleteTarget(null);
      await loadAllData();
      onDataChanged();
      notify('success', 'Historical source deleted.');
    } catch (err) {
      notify('error', `Delete failed: ${err instanceof Error ? err.message : 'error'}`);
    }
  };

  const exportSources = (format: 'json' | 'md' | 'csv') => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (format === 'json') {
      triggerFileDownload(
        buildHistoricalJsonExport('hiws-historical-knowledge', filtered),
        `hiws-knowledge-${stamp}.json`,
        'application/json'
      );
    } else if (format === 'md') {
      triggerFileDownload(
        buildHistoricalMarkdownReport(
          'Historical Sources & References',
          'Primary sources, chronicles, archaeology, and academic references',
          filtered as unknown as Array<Record<string, unknown>>
        ),
        `hiws-sources-${stamp}.md`,
        'text/markdown'
      );
    } else {
      const csv = buildSafeCsv(
        ['ID', 'Title', 'Author/Compiler', 'Source Type', 'Period', 'Category', 'Region', 'Evidence Type', 'Confidence', 'Language', 'Page/Chapter', 'URL', 'Citation'],
        filtered.map((r) => [
          r.id,
          r.title,
          r.authorOrCompiler ?? '',
          r.sourceType ?? '',
          r.period,
          r.category,
          r.region,
          r.evidenceType,
          r.confidenceLevel,
          r.originalLanguage ?? '',
          r.pageOrChapter ?? '',
          r.url ?? '',
          r.citation ?? '',
        ])
      );
      triggerFileDownload(csv, `hiws-sources-${stamp}.csv`, 'text/csv');
    }
    notify('success', `Exported ${filtered.length} sources as ${format.toUpperCase()}.`);
  };

  const dataset = { periods, events, figures, locations, sources: records, claims, islamicRefs };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-sand-primary">Historical Knowledge & Evidence</h1>
          <p className="mt-1 text-sm text-sand-secondary">
            Manage periods, events, figures, sources, multi-source claims, Islamic source verification, geography, and cross-record links.
          </p>
        </div>
        {activeTab === 'sources' && (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => exportSources('json')} className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-2 text-xs text-sand-primary hover:bg-surface-hover"><Download className="h-3.5 w-3.5" /> JSON</button>
            <button type="button" onClick={() => exportSources('md')} className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-2 text-xs text-sand-primary hover:bg-surface-hover"><Download className="h-3.5 w-3.5" /> MD</button>
            <button type="button" onClick={() => exportSources('csv')} className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-2 text-xs text-sand-primary hover:bg-surface-hover"><Download className="h-3.5 w-3.5" /> CSV</button>
            <button
              type="button"
              onClick={startCreate}
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Source
            </button>
          </div>
        )}
      </div>

      {/* Responsive navigation tabs — clean 3x3 grid on narrow mobile, inline wrap on desktop */}
      <nav
        aria-label="Knowledge sections"
        className="grid grid-cols-3 gap-1 rounded-lg border border-border-subtle bg-surface p-1 sm:flex sm:flex-wrap sm:w-fit"
      >
        {TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`rounded-md px-2.5 py-1.5 text-center text-[11px] font-medium transition-colors sm:px-3 sm:text-xs whitespace-nowrap ${
                active
                  ? 'bg-gold-soft text-gold'
                  : 'text-sand-muted hover:bg-surface-hover hover:text-sand-primary'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </nav>

      {loading ? (
        <div className="rounded-lg border border-border-subtle bg-surface p-8 text-center text-sm text-sand-muted">
          Loading historical knowledge database…
        </div>
      ) : activeTab === 'dashboard' ? (
        <KnowledgeDashboardPanel
          periods={periods}
          events={events}
          figures={figures}
          locations={locations}
          sources={records}
          claims={claims}
          islamicRefs={islamicRefs}
          relationships={relationships}
          onNavigateTab={setActiveTab}
        />
      ) : activeTab === 'periods' ? (
        <HistoricalPeriodsPanel periods={periods} onDataChanged={onDataChanged} notify={notify} />
      ) : activeTab === 'events' ? (
        <HistoricalEventsPanel
          events={events}
          periods={periods}
          locations={locations}
          sources={records}
          onDataChanged={onDataChanged}
          notify={notify}
        />
      ) : activeTab === 'figures' ? (
        <HistoricalFiguresPanel figures={figures} periods={periods} onDataChanged={onDataChanged} notify={notify} />
      ) : activeTab === 'claims' ? (
        <HistoricalClaimsPanel
          claims={claims}
          sources={records}
          periods={periods}
          events={events}
          figures={figures}
          locations={locations}
          onDataChanged={onDataChanged}
          notify={notify}
        />
      ) : activeTab === 'islamic' ? (
        <IslamicReferencesPanel items={islamicRefs} onDataChanged={onDataChanged} notify={notify} />
      ) : activeTab === 'geography' ? (
        <HistoricalGeographyPanel
          locations={locations}
          periods={periods}
          sources={records}
          onDataChanged={onDataChanged}
          notify={notify}
        />
      ) : activeTab === 'links' ? (
        <KnowledgeSearchLinksPanel
          dataset={dataset}
          relationships={relationships}
          onDataChanged={onDataChanged}
          notify={notify}
        />
      ) : (
        <>
          {/* Filters */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-sand-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search sources, authors, or citations"
                aria-label="Search historical references"
                className="w-full rounded-md border border-border-subtle bg-surface py-2 pl-9 pr-3 text-sm text-sand-primary placeholder:text-sand-muted focus:border-gold focus:outline-none"
              />
            </div>
            <select value={periodFilter} onChange={(e) => setPeriodFilter(e.target.value)} aria-label="Filter by period" className="rounded-md border border-border-subtle bg-surface px-3 py-2 text-xs text-sand-secondary focus:border-gold focus:outline-none">
              <option value="all">All Periods</option>
              {HISTORICAL_PERIODS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} aria-label="Filter by category" className="rounded-md border border-border-subtle bg-surface px-3 py-2 text-xs text-sand-secondary focus:border-gold focus:outline-none">
              <option value="all">All Categories</option>
              {KNOWLEDGE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={evidenceFilter} onChange={(e) => setEvidenceFilter(e.target.value)} aria-label="Filter by evidence type" className="rounded-md border border-border-subtle bg-surface px-3 py-2 text-xs text-sand-secondary focus:border-gold focus:outline-none">
              <option value="all">All Evidence Types</option>
              {EVIDENCE_TYPES.map((ev) => <option key={ev} value={ev}>{ev}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* List */}
            <div className="xl:col-span-5">
              <div className="overflow-hidden rounded-lg border border-border-subtle bg-surface">
                {filtered.length === 0 ? (
                  <div className="p-6 text-center text-sm text-sand-muted">
                    No historical sources match the active filters.
                  </div>
                ) : (
                  <ul className="divide-y divide-border-subtle">
                    {filtered.map((rec) => {
                      const active = !isCreating && selectedId === rec.id;
                      return (
                        <li key={rec.id} className={active ? 'bg-surface-raised' : ''}>
                          <button
                            type="button"
                            onClick={() => selectRecord(rec)}
                            className="block w-full px-4 py-3.5 text-left transition-colors hover:bg-surface-hover"
                          >
                            <div className={`text-sm font-medium ${active ? 'text-gold' : 'text-sand-primary'}`}>
                              {rec.title}
                            </div>
                            <div className="mt-1 text-xs text-sand-muted">
                              <span>{rec.period}</span>
                              <span aria-hidden="true"> · </span>
                              <span className="text-teal-text">{rec.sourceType ?? rec.evidenceType}</span>
                            </div>
                            <div className="mt-0.5 text-[11px] text-sand-muted">
                              <span>{rec.region}</span>
                              {rec.authorOrCompiler ? ` · ${rec.authorOrCompiler}` : ''}
                              <span aria-hidden="true"> · </span>
                              <span>Confidence: {rec.confidenceLevel}</span>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>

            {/* Detail / Form */}
            <div className="xl:col-span-7">
              <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-border-subtle pb-4">
                  <div>
                    <h2 className="text-xl font-semibold text-sand-primary">
                      {isCreating ? 'New Historical Source' : title || 'Source Details'}
                    </h2>
                    <p className="mt-0.5 text-xs text-sand-muted">
                      Do not label a source authentic or reliable without explicit evidence and reliability notes.
                    </p>
                  </div>
                  {!isCreating && selectedId && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = records.find((r) => r.id === selectedId);
                        if (target) setDeleteTarget(target);
                      }}
                      aria-label={`Delete reference ${title}`}
                      className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md border border-danger/40 px-3 py-1.5 text-xs font-medium text-danger hover:bg-danger-soft"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  )}
                </div>

                {errors.length > 0 && (
                  <div className="rounded-md border border-danger/50 bg-danger-soft px-3.5 py-2.5 text-xs text-sand-primary">
                    <ul className="list-disc pl-4 space-y-0.5">
                      {errors.map((e, i) => <li key={i}>{e}</li>)}
                    </ul>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="ref-title" className="block text-xs font-medium text-sand-secondary">Source Title</label>
                    <input id="ref-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none" />
                  </div>

                  <div>
                    <label htmlFor="ref-author" className="block text-xs font-medium text-sand-secondary">Author / Compiler</label>
                    <input id="ref-author" type="text" value={authorOrCompiler} onChange={(e) => setAuthorOrCompiler(e.target.value)} placeholder="Optional" className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
                  </div>

                  <div>
                    <label htmlFor="ref-stype" className="block text-xs font-medium text-sand-secondary">Source Type (12 Types)</label>
                    <select id="ref-stype" value={sourceType} onChange={(e) => setSourceType(e.target.value as HistoricalSourceType | '')} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
                      <option value="">Not classified yet</option>
                      {HISTORICAL_SOURCE_TYPES.map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="ref-period" className="block text-xs font-medium text-sand-secondary">Historical Period</label>
                    <select id="ref-period" value={period} onChange={(e) => setPeriod(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
                      {HISTORICAL_PERIODS.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="ref-category" className="block text-xs font-medium text-sand-secondary">Category</label>
                    <select id="ref-category" value={category} onChange={(e) => setCategory(e.target.value as KnowledgeCategory)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
                      {KNOWLEDGE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="ref-region" className="block text-xs font-medium text-sand-secondary">Region</label>
                    <input id="ref-region" type="text" value={region} onChange={(e) => setRegion(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
                  </div>

                  <div>
                    <label htmlFor="ref-evidence" className="block text-xs font-medium text-sand-secondary">Evidence Classification</label>
                    <select id="ref-evidence" value={evidenceType} onChange={(e) => setEvidenceType(e.target.value as EvidenceType)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
                      {EVIDENCE_TYPES.map((ev) => <option key={ev} value={ev}>{ev}</option>)}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="ref-confidence" className="block text-xs font-medium text-sand-secondary">Confidence Level</label>
                    <select id="ref-confidence" value={confidenceLevel} onChange={(e) => setConfidenceLevel(e.target.value as ConfidenceLevel)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
                      {CONFIDENCE_LEVELS.map((cl) => <option key={cl} value={cl}>{cl}</option>)}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="ref-lang" className="block text-xs font-medium text-sand-secondary">Original Language</label>
                    <input id="ref-lang" type="text" value={originalLanguage} onChange={(e) => setOriginalLanguage(e.target.value)} placeholder="e.g. Arabic, Persian, Latin" className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
                  </div>

                  <div>
                    <label htmlFor="ref-pubdate" className="block text-xs font-medium text-sand-secondary">Publication Date</label>
                    <input id="ref-pubdate" type="text" value={publicationDate} onChange={(e) => setPublicationDate(e.target.value)} placeholder="e.g. 9th c. CE / 2018 ed." className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
                  </div>

                  <div>
                    <label htmlFor="ref-page" className="block text-xs font-medium text-sand-secondary">Page or Chapter</label>
                    <input id="ref-page" type="text" value={pageOrChapter} onChange={(e) => setPageOrChapter(e.target.value)} placeholder="Optional" className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="ref-pubinfo" className="block text-xs font-medium text-sand-secondary">Publication Information</label>
                    <input id="ref-pubinfo" type="text" value={publicationInfo} onChange={(e) => setPublicationInfo(e.target.value)} placeholder="Publisher, journal, archive, or manuscript shelfmark" className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="ref-url" className="block text-xs font-medium text-sand-secondary">URL (optional — https:// or http:// only)</label>
                    <input id="ref-url" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="ref-citation" className="block text-xs font-medium text-sand-secondary">Formatted Citation</label>
                    <textarea id="ref-citation" rows={2} value={citation} onChange={(e) => setCitation(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="ref-description" className="block text-xs font-medium text-sand-secondary">Description</label>
                    <textarea id="ref-description" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="ref-sources" className="block text-xs font-medium text-sand-secondary">Reference Notes / Source Lines (one per line)</label>
                    <textarea id="ref-sources" rows={2} value={sourcesText} onChange={(e) => setSourcesText(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="ref-reliability" className="block text-xs font-medium text-sand-secondary">Reliability Assessment (justify with evidence)</label>
                    <textarea id="ref-reliability" rows={2} value={reliabilityAssessment} onChange={(e) => setReliabilityAssessment(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
                  </div>

                  <div>
                    <label htmlFor="ref-notes" className="block text-xs font-medium text-sand-secondary">Historical Notes</label>
                    <textarea id="ref-notes" rows={2} value={historicalNotes} onChange={(e) => setHistoricalNotes(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
                  </div>

                  <div>
                    <label htmlFor="ref-recon" className="block text-xs font-medium text-sand-secondary">Reconstruction Notes</label>
                    <textarea id="ref-recon" rows={2} value={reconstructionNotes} onChange={(e) => setReconstructionNotes(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
                  </div>
                </div>

                <div className="flex justify-end border-t border-border-subtle pt-4">
                  <button type="button" onClick={() => void handleSave()} className="whitespace-nowrap rounded-md bg-gold px-5 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover">
                    {isCreating ? 'Save New Source' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title ?? ''}"?`}
        description="This permanently removes the historical source from your local IndexedDB database."
        confirmLabel="Delete Reference"
        destructive
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
