import { AlertTriangle, ShieldAlert } from 'lucide-react';
import type {
  HistoricalClaimRecord,
  HistoricalLocationRecord,
  HistoricalPeriodRecord,
  HistoricalSourceRecord,
  VisualCharacterProfileRecord,
  VisualEntityLinks,
  VisualEnvironmentProfileRecord,
  VisualEvidenceLevel,
  CostumeProfileRecord,
} from '../../types/models';
import type { SafeguardCheckResult } from '../../services/visualProduction';

export type VisualStudioTab =
  | 'dashboard'
  | 'characters'
  | 'costumes'
  | 'architecture'
  | 'environments'
  | 'styles'
  | 'prompts';

export interface VisualLinkCatalogs {
  periods: HistoricalPeriodRecord[];
  locations: HistoricalLocationRecord[];
  sources: HistoricalSourceRecord[];
  claims: HistoricalClaimRecord[];
  characters: VisualCharacterProfileRecord[];
  environments: VisualEnvironmentProfileRecord[];
  costumes: CostumeProfileRecord[];
}

export const INPUT_CLASS =
  'w-full rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-sm text-sand-primary placeholder:text-sand-muted focus:border-gold focus:outline-none';

export const TEXTAREA_CLASS = `${INPUT_CLASS} min-h-[76px] resize-y leading-relaxed`;

export const LABEL_CLASS = 'block text-xs font-medium text-sand-secondary mb-1';

export const BTN_PRIMARY =
  'whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover transition-colors disabled:opacity-50';

export const BTN_SECONDARY =
  'whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-md border border-border-strong bg-[#12120f] px-3 py-2 text-xs font-medium text-sand-primary hover:bg-surface-hover transition-colors';

export const BTN_DANGER =
  'whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-md border border-danger/50 px-3 py-2 text-xs font-medium text-danger hover:bg-danger-soft transition-colors';

export function VisualEvidenceBadge({ level }: { level: VisualEvidenceLevel }) {
  const styles: Record<VisualEvidenceLevel, string> = {
    'Directly documented': 'border-teal/50 bg-[#142220] text-teal-text',
    'Supported by multiple sources': 'border-teal/40 bg-[#142220] text-teal-text',
    'Reasonable reconstruction': 'border-gold/50 bg-[#211d14] text-gold',
    'Artistic interpretation': 'border-border-strong bg-[#1c1a15] text-sand-secondary',
    Unknown: 'border-danger/40 bg-[#231614] text-danger',
  };
  return (
    <span className={`inline-block rounded border px-2 py-0.5 text-[11px] font-medium ${styles[level]}`}>
      {level}
    </span>
  );
}

export function SafeguardBanner({ result }: { result: SafeguardCheckResult }) {
  if (result.level === 'ok' || !result.message) return null;
  const blocked = result.blocked;
  return (
    <div
      role="alert"
      className={`flex items-start gap-2.5 rounded-md border p-3 text-xs leading-relaxed ${
        blocked
          ? 'border-danger/60 bg-[#231614] text-sand-primary'
          : 'border-gold/50 bg-[#211d14] text-sand-primary'
      }`}
    >
      {blocked ? (
        <ShieldAlert className="h-4 w-4 shrink-0 text-danger mt-0.5" />
      ) : (
        <AlertTriangle className="h-4 w-4 shrink-0 text-gold mt-0.5" />
      )}
      <div>
        <div className={`font-semibold ${blocked ? 'text-danger' : 'text-gold'}`}>
          {blocked ? 'Blocked by Islamic Visual Safeguard' : 'Historical Representation Safeguard'}
        </div>
        <p className="mt-0.5 text-sand-secondary">{result.message}</p>
      </div>
    </div>
  );
}

export function AccuracyWarningsBox({ warnings }: { warnings: string[] }) {
  if (warnings.length === 0) return null;
  return (
    <div className="rounded-md border border-gold/40 bg-[#1d1911] p-3 text-xs space-y-1">
      <div className="flex items-center gap-1.5 font-semibold text-gold">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        Historical Accuracy Checks ({warnings.length})
      </div>
      <ul className="list-disc pl-4 space-y-0.5 text-sand-secondary">
        {warnings.map((w, idx) => (
          <li key={idx}>{w}</li>
        ))}
      </ul>
    </div>
  );
}

function toggleId(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

export function VisualLinksEditor({
  links,
  catalogs,
  onChange,
  includeCostumes = false,
  excludeCharacterId,
  excludeEnvironmentId,
}: {
  links: VisualEntityLinks;
  catalogs: VisualLinkCatalogs;
  onChange: (next: VisualEntityLinks) => void;
  includeCostumes?: boolean;
  excludeCharacterId?: string;
  excludeEnvironmentId?: string;
}) {
  const charOptions = catalogs.characters.filter((c) => c.id !== excludeCharacterId);
  const envOptions = catalogs.environments.filter((e) => e.id !== excludeEnvironmentId);

  return (
    <div className="space-y-4 rounded-md border border-border-subtle bg-[#131310] p-4">
      <div className="text-xs font-semibold text-sand-primary">
        Historical Links (Phase 3 Knowledge & Related Visual Profiles)
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className={LABEL_CLASS}>Linked Period</label>
          <select
            value={links.periodId ?? ''}
            onChange={(e) => onChange({ ...links, periodId: e.target.value || undefined })}
            className={INPUT_CLASS}
          >
            <option value="">None linked</option>
            {catalogs.periods.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.startDate} – {p.endDate})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={LABEL_CLASS}>Linked Location</label>
          <select
            value={links.locationId ?? ''}
            onChange={(e) => onChange({ ...links, locationId: e.target.value || undefined })}
            className={INPUT_CLASS}
          >
            <option value="">None linked</option>
            {catalogs.locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.historicalName} {l.modernName ? `(${l.modernName})` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      <MultiSelectChecklist
        label="Linked Historical Sources"
        items={catalogs.sources.map((s) => ({ id: s.id, text: `${s.title} (${s.period})` }))}
        selected={links.sourceIds}
        onToggle={(id) => onChange({ ...links, sourceIds: toggleId(links.sourceIds, id) })}
      />

      <MultiSelectChecklist
        label="Linked Historical Claims"
        items={catalogs.claims.map((c) => ({ id: c.id, text: `${c.statement.slice(0, 72)}${c.statement.length > 72 ? '…' : ''} [${c.verificationStatus}]` }))}
        selected={links.claimIds}
        onToggle={(id) => onChange({ ...links, claimIds: toggleId(links.claimIds, id) })}
      />

      {includeCostumes && (
        <MultiSelectChecklist
          label="Linked Costumes"
          items={catalogs.costumes.map((c) => ({ id: c.id, text: `${c.name} (${c.periodLabel})` }))}
          selected={links.costumeIds ?? []}
          onToggle={(id) => onChange({ ...links, costumeIds: toggleId(links.costumeIds ?? [], id) })}
        />
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <MultiSelectChecklist
          label="Related Characters"
          items={charOptions.map((c) => ({ id: c.id, text: c.name }))}
          selected={links.relatedCharacterIds}
          onToggle={(id) => onChange({ ...links, relatedCharacterIds: toggleId(links.relatedCharacterIds, id) })}
        />
        <MultiSelectChecklist
          label="Related Environments"
          items={envOptions.map((e) => ({ id: e.id, text: e.name }))}
          selected={links.relatedEnvironmentIds}
          onToggle={(id) => onChange({ ...links, relatedEnvironmentIds: toggleId(links.relatedEnvironmentIds, id) })}
        />
      </div>
    </div>
  );
}

function MultiSelectChecklist({
  label,
  items,
  selected,
  onToggle,
}: {
  label: string;
  items: Array<{ id: string; text: string }>;
  selected: string[];
  onToggle: (id: string) => void;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs font-medium text-sand-secondary">
        <span>{label}</span>
        <span className="font-mono text-[11px] text-sand-muted">{selected.length} linked</span>
      </div>
      {items.length === 0 ? (
        <div className="rounded border border-border-subtle px-2.5 py-2 text-[11px] text-sand-muted">
          No records available yet.
        </div>
      ) : (
        <div className="max-h-28 overflow-y-auto studio-scroll rounded border border-border-subtle bg-[#10100d] p-2 space-y-1">
          {items.map((item) => (
            <label
              key={item.id}
              className="flex items-start gap-2 rounded px-1.5 py-1 text-xs text-sand-secondary hover:bg-surface-hover cursor-pointer"
            >
              <input
                type="checkbox"
                checked={selected.includes(item.id)}
                onChange={() => onToggle(item.id)}
                className="mt-0.5 accent-[#c9a255]"
              />
              <span className="leading-snug">{item.text}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

export function safeDownloadFilename(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'hiws-export';
}
