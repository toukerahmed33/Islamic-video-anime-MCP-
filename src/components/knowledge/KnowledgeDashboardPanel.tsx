import { AlertTriangle, BookOpen, Calendar, CheckCircle2, HelpCircle, Landmark, MapPin, Scale, Users } from 'lucide-react';
import type {
  HistoricalClaimRecord,
  HistoricalEventRecord,
  HistoricalFigureRecord,
  HistoricalLocationRecord,
  HistoricalPeriodRecord,
  HistoricalRelationshipRecord,
  HistoricalSourceRecord,
  IslamicReferenceRecord,
} from '../../types/models';

export type KnowledgeTab =
  | 'dashboard'
  | 'periods'
  | 'events'
  | 'figures'
  | 'sources'
  | 'claims'
  | 'islamic'
  | 'geography'
  | 'links';

interface KnowledgeDashboardPanelProps {
  periods: HistoricalPeriodRecord[];
  events: HistoricalEventRecord[];
  figures: HistoricalFigureRecord[];
  locations: HistoricalLocationRecord[];
  sources: HistoricalSourceRecord[];
  claims: HistoricalClaimRecord[];
  islamicRefs: IslamicReferenceRecord[];
  relationships: HistoricalRelationshipRecord[];
  onNavigateTab: (tab: KnowledgeTab) => void;
}

export function KnowledgeDashboardPanel({
  periods,
  events,
  figures,
  locations,
  sources,
  claims,
  islamicRefs,
  relationships,
  onNavigateTab,
}: KnowledgeDashboardPanelProps) {
  const verifiedClaims = claims.filter(
    (c) => c.verificationStatus === 'Supported' || c.verificationStatus === 'Strongly Supported'
  ).length;
  const disputedClaims = claims.filter((c) => c.verificationStatus === 'Disputed').length;
  const unverifiedClaims = claims.filter(
    (c) => c.verificationStatus === 'Unverified' || c.verificationStatus === 'Unknown'
  ).length;

  const totalRecords =
    periods.length +
    events.length +
    figures.length +
    locations.length +
    sources.length +
    claims.length +
    islamicRefs.length;

  const missingEvidenceClaims = claims.filter(
    (c) => c.supportingSourceIds.length === 0 && c.contradictingSourceIds.length === 0
  ).length;
  const contradictoryClaims = claims.filter(
    (c) => c.supportingSourceIds.length > 0 && c.contradictingSourceIds.length > 0
  ).length;

  const cards: Array<{
    label: string;
    value: number;
    hint: string;
    tab: KnowledgeTab;
    icon: typeof BookOpen;
    accent?: string;
  }> = [
    { label: 'Total Historical Records', value: totalRecords, hint: 'Across all 7 knowledge tables', tab: 'links', icon: BookOpen, accent: 'text-gold' },
    { label: 'Historical Periods', value: periods.length, hint: 'BCE / CE / approx ranges', tab: 'periods', icon: Calendar },
    { label: 'Historical Events', value: events.length, hint: 'Linked events & causes', tab: 'events', icon: Landmark },
    { label: 'Historical Figures', value: figures.length, hint: 'Uncertainty-tracked bios', tab: 'figures', icon: Users },
    { label: 'Cities & Locations', value: locations.length, hint: 'Optional verified coords', tab: 'geography', icon: MapPin },
    { label: 'Sources & References', value: sources.length, hint: 'Primary & secondary', tab: 'sources', icon: BookOpen },
    { label: 'Verified Claims', value: verifiedClaims, hint: 'Supported / Strongly Supported', tab: 'claims', icon: CheckCircle2, accent: 'text-teal-text' },
    { label: 'Disputed Claims', value: disputedClaims, hint: 'Conflicting evidence / views', tab: 'claims', icon: AlertTriangle, accent: 'text-gold' },
    { label: 'Unverified Claims', value: unverifiedClaims, hint: 'Pending source review', tab: 'claims', icon: HelpCircle, accent: 'text-sand-secondary' },
  ];

  const recentSources = [...sources]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 4);

  const recentClaims = [...claims]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigateTab(card.tab)}
              className="group rounded-lg border border-border-subtle bg-surface p-4 text-left transition-colors hover:border-border-strong hover:bg-surface-hover"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-medium text-sand-secondary">{card.label}</span>
                <Icon className={`h-4 w-4 shrink-0 ${card.accent ?? 'text-sand-muted'}`} />
              </div>
              <div className={`mt-2 font-mono text-3xl font-semibold tabular-nums ${card.accent ?? 'text-sand-primary'}`}>
                {card.value}
              </div>
              <div className="mt-1 text-[11px] text-sand-muted">{card.hint}</div>
            </button>
          );
        })}
      </div>

      {/* Evidence Integrity Overview */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-gold">
            <Scale className="h-4 w-4" />
            Evidence Diagnostics
          </div>
          <div className="space-y-1.5 text-xs text-sand-secondary font-mono tabular-nums">
            <div className="flex items-center justify-between">
              <span>Islamic source entries</span>
              <span className="text-sand-primary">{islamicRefs.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Cross-entity relationships</span>
              <span className="text-sand-primary">{relationships.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Claims with missing evidence</span>
              <span className={missingEvidenceClaims > 0 ? 'text-gold' : 'text-teal-text'}>{missingEvidenceClaims}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Claims with contradictory sources</span>
              <span className={contradictoryClaims > 0 ? 'text-danger' : 'text-sand-primary'}>{contradictoryClaims}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('islamic')}
            className="mt-2 inline-flex rounded-md border border-border-strong px-3 py-1.5 text-xs font-medium text-sand-primary hover:bg-surface-hover"
          >
            Open Islamic Source Verification
          </button>
        </div>

        <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-sand-primary">Recent Sources</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('sources')}
              className="text-[11px] text-gold hover:underline"
            >
              Manage all
            </button>
          </div>
          {recentSources.length === 0 ? (
            <p className="text-xs text-sand-muted">No sources recorded yet.</p>
          ) : (
            <ul className="divide-y divide-border-subtle text-xs">
              {recentSources.map((s) => (
                <li key={s.id} className="py-2 first:pt-0 last:pb-0">
                  <div className="font-medium text-sand-primary truncate">{s.title}</div>
                  <div className="mt-0.5 text-[11px] text-sand-muted">
                    {s.sourceType ?? s.evidenceType} · {s.period}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-sand-primary">Recent Claims</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('claims')}
              className="text-[11px] text-gold hover:underline"
            >
              Manage all
            </button>
          </div>
          {recentClaims.length === 0 ? (
            <p className="text-xs text-sand-muted">No claims recorded yet.</p>
          ) : (
            <ul className="divide-y divide-border-subtle text-xs">
              {recentClaims.map((c) => (
                <li key={c.id} className="py-2 first:pt-0 last:pb-0">
                  <div className="font-medium text-sand-primary line-clamp-1">{c.statement}</div>
                  <div className="mt-0.5 text-[11px] text-sand-muted">
                    <span className={c.verificationStatus === 'Disputed' ? 'text-gold' : c.verificationStatus === 'Unverified' ? 'text-sand-secondary' : 'text-teal-text'}>
                      {c.verificationStatus}
                    </span>
                    {' · '}
                    {c.epistemicType}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-gold/30 bg-gold-soft/40 p-4 text-xs leading-relaxed text-sand-secondary">
        <strong className="text-gold">Research Integrity Guardrail:</strong> All knowledge stored here lives strictly in your local browser IndexedDB. HIWS never performs live internet fact-checking, never fabricates citations or coordinates, and never labels a source or narration authentic without explicit evidence supplied by you.
      </div>
    </div>
  );
}
