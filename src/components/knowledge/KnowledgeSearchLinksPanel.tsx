import { useMemo, useState } from 'react';
import { Link2, Plus, Search, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import {
  RELATIONSHIP_ENTITY_TYPES,
  RELATIONSHIP_TYPES,
  type HistoricalRelationshipRecord,
  type RelationshipEntityType,
  type RelationshipType,
} from '../../types/models';
import { historicalRelationshipSchema } from '../../validators/schemas';
import { searchHistoricalEntities, type KnowledgeDataset } from '../../services/historicalResearch';

interface KnowledgeSearchLinksPanelProps {
  dataset: KnowledgeDataset;
  relationships: HistoricalRelationshipRecord[];
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function KnowledgeSearchLinksPanel({
  dataset,
  relationships,
  onDataChanged,
  notify,
}: KnowledgeSearchLinksPanelProps) {
  const [query, setQuery] = useState('');
  const [entityFilter, setEntityFilter] = useState<RelationshipEntityType | 'all'>('all');

  const [sourceType, setSourceType] = useState<RelationshipEntityType>('event');
  const [sourceId, setSourceId] = useState('');
  const [relationType, setRelationType] = useState<RelationshipType>('related_to');
  const [targetType, setTargetType] = useState<RelationshipEntityType>('source');
  const [targetId, setTargetId] = useState('');
  const [note, setNote] = useState('');

  const hits = useMemo(
    () => searchHistoricalEntities(query, dataset, entityFilter),
    [query, dataset, entityFilter]
  );

  const optionsForType = (type: RelationshipEntityType): Array<{ id: string; label: string }> => {
    switch (type) {
      case 'period':
        return dataset.periods.map((p) => ({ id: p.id, label: p.name }));
      case 'event':
        return dataset.events.map((e) => ({ id: e.id, label: `${e.title} (${e.dateText})` }));
      case 'figure':
        return dataset.figures.map((f) => ({ id: f.id, label: f.name }));
      case 'location':
        return dataset.locations.map((l) => ({ id: l.id, label: l.historicalName }));
      case 'source':
        return dataset.sources.map((s) => ({ id: s.id, label: s.title }));
      case 'claim':
        return dataset.claims.map((c) => ({ id: c.id, label: c.statement.slice(0, 72) }));
      case 'islamic':
        return dataset.islamicRefs.map((r) => ({ id: r.id, label: r.title }));
    }
  };

  const labelForRef = (type: RelationshipEntityType, id: string): string => {
    const match = optionsForType(type).find((o) => o.id === id);
    return match?.label ?? id;
  };

  const srcOptions = optionsForType(sourceType);
  const tgtOptions = optionsForType(targetType);
  const effectiveSourceId = srcOptions.some((o) => o.id === sourceId) ? sourceId : srcOptions[0]?.id ?? '';
  const effectiveTargetId = tgtOptions.some((o) => o.id === targetId) ? targetId : tgtOptions[0]?.id ?? '';

  const handleAddLink = async () => {
    if (!effectiveSourceId || !effectiveTargetId) {
      notify('error', 'Select both a source record and a target record.');
      return;
    }
    if (sourceType === targetType && effectiveSourceId === effectiveTargetId) {
      notify('error', 'Cannot link a record to itself.');
      return;
    }

    const candidate: HistoricalRelationshipRecord = {
      id: `${sourceType}:${effectiveSourceId}->${targetType}:${effectiveTargetId}->${relationType}`,
      sourceType,
      sourceId: effectiveSourceId,
      relationType,
      targetType,
      targetId: effectiveTargetId,
      note: note.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    const parsed = historicalRelationshipSchema.safeParse(candidate);
    if (!parsed.success) {
      notify('error', parsed.error.issues[0]?.message ?? 'Invalid relationship.');
      return;
    }

    try {
      await db.historicalRelationships.put(parsed.data);
      setNote('');
      onDataChanged();
      notify('success', 'Relationship link created.');
    } catch (err) {
      notify('error', `Could not save link: ${err instanceof Error ? err.message : 'error'}`);
    }
  };

  const handleDeleteLink = async (id: string) => {
    try {
      await db.historicalRelationships.delete(id);
      onDataChanged();
      notify('success', 'Relationship removed.');
    } catch (err) {
      notify('error', `Delete failed: ${err instanceof Error ? err.message : 'error'}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Unified Cross-Search */}
      <section className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-sand-primary">Cross-Library Historical Search</h2>
            <p className="text-xs text-sand-muted">
              Search across Periods, Events, Figures, Locations, Sources, Claims, and Islamic Sources simultaneously.
            </p>
          </div>
          <span className="font-mono text-xs text-teal-text tabular-nums">{hits.length} matches</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-sand-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Baghdad, 622 CE, al-Khwarizmi, mosaic, disputed…"
              className="w-full rounded-md border border-border-subtle bg-[#12120f] py-2 pl-9 pr-3 text-xs text-sand-primary placeholder:text-sand-muted focus:border-gold focus:outline-none"
            />
          </div>
          <select
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value as RelationshipEntityType | 'all')}
            aria-label="Filter search by entity type"
            className="rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-secondary focus:border-gold focus:outline-none"
          >
            <option value="all">All Entity Types</option>
            {RELATIONSHIP_ENTITY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="max-h-72 overflow-y-auto rounded-md border border-border-subtle bg-[#12120f]">
          {hits.length === 0 ? (
            <div className="p-6 text-center text-xs text-sand-muted">No matching historical records found.</div>
          ) : (
            <ul className="divide-y divide-border-subtle">
              {hits.slice(0, 60).map((hit) => (
                <li key={`${hit.entityType}:${hit.id}`} className="px-4 py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-sand-primary truncate">{hit.title}</div>
                    <div className="text-[11px] text-sand-muted truncate">{hit.subtitle}</div>
                  </div>
                  <span className="shrink-0 rounded border border-border-strong px-2 py-0.5 font-mono text-[10px] uppercase text-gold">
                    {hit.entityType}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Create Relationship Link */}
      <section className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Link2 className="h-4 w-4 text-gold" />
          <h2 className="text-lg font-semibold text-sand-primary">Connect Related Records</h2>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
          <div>
            <label htmlFor="rel-st" className="block text-[11px] font-medium text-sand-secondary">From Type</label>
            <select id="rel-st" value={sourceType} onChange={(e) => setSourceType(e.target.value as RelationshipEntityType)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-2.5 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
              {RELATIONSHIP_ENTITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="rel-sid" className="block text-[11px] font-medium text-sand-secondary">From Record</label>
            <select id="rel-sid" value={effectiveSourceId} onChange={(e) => setSourceId(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-2.5 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
              {srcOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="rel-type" className="block text-[11px] font-medium text-sand-secondary">Relation</label>
            <select id="rel-type" value={relationType} onChange={(e) => setRelationType(e.target.value as RelationshipType)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-2.5 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
              {RELATIONSHIP_TYPES.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="rel-tt" className="block text-[11px] font-medium text-sand-secondary">To Type</label>
            <select id="rel-tt" value={targetType} onChange={(e) => setTargetType(e.target.value as RelationshipEntityType)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-2.5 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
              {RELATIONSHIP_ENTITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="rel-tid" className="block text-[11px] font-medium text-sand-secondary">To Record</label>
            <select id="rel-tid" value={effectiveTargetId} onChange={(e) => setTargetId(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-2.5 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
              {tgtOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional context note explaining this relationship"
            className="flex-1 rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary placeholder:text-sand-muted focus:border-gold focus:outline-none"
          />
          <button
            type="button"
            onClick={() => void handleAddLink()}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover shrink-0"
          >
            <Plus className="h-3.5 w-3.5" /> Add Link
          </button>
        </div>

        <div className="border-t border-border-subtle pt-3">
          <div className="text-xs font-semibold text-sand-secondary mb-2">
            Saved Relationships ({relationships.length})
          </div>
          {relationships.length === 0 ? (
            <p className="text-xs text-sand-muted">No cross-entity relationships created yet.</p>
          ) : (
            <ul className="divide-y divide-border-subtle rounded-md border border-border-subtle bg-[#12120f]">
              {relationships.map((rel) => (
                <li key={rel.id} className="px-4 py-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-xs text-sand-secondary min-w-0">
                    <span className="font-mono text-[10px] uppercase text-gold">[{rel.sourceType}]</span>{' '}
                    <span className="text-sand-primary font-medium">{labelForRef(rel.sourceType, rel.sourceId)}</span>{' '}
                    <span className="text-teal-text font-mono text-[11px]">—{rel.relationType.replace(/_/g, ' ')}→</span>{' '}
                    <span className="font-mono text-[10px] uppercase text-gold">[{rel.targetType}]</span>{' '}
                    <span className="text-sand-primary font-medium">{labelForRef(rel.targetType, rel.targetId)}</span>
                    {rel.note && <div className="mt-0.5 text-[11px] text-sand-muted">{rel.note}</div>}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteLink(rel.id)}
                    aria-label="Remove relationship link"
                    className="self-end sm:self-auto rounded border border-danger/30 px-2 py-1 text-[11px] text-danger hover:bg-danger-soft"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
