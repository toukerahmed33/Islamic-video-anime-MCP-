import { useState } from 'react';
import { Plus, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import {
  INTEGRATION_CATEGORIES,
  INTEGRATION_STATUSES,
  type AiProviderConfigRecord,
  type IntegrationCategory,
  type IntegrationRegistryRecord,
  type IntegrationStatus,
} from '../../types/models';

interface ProvidersIntegrationsPanelProps {
  providers: AiProviderConfigRecord[];
  integrations: IntegrationRegistryRecord[];
  onRefreshServerProviders: () => Promise<void>;
  onUpdateProvider: (record: AiProviderConfigRecord) => Promise<void>;
  onAddIntegration: (record: IntegrationRegistryRecord) => Promise<void>;
  onUpdateIntegrationStatus: (record: IntegrationRegistryRecord, status: IntegrationStatus) => Promise<void>;
  onDeleteIntegration: (id: string) => Promise<void>;
}

export function ProvidersIntegrationsPanel({
  providers,
  integrations,
  onRefreshServerProviders,
  onUpdateProvider,
  onAddIntegration,
  onUpdateIntegrationStatus,
  onDeleteIntegration,
}: ProvidersIntegrationsPanelProps) {
  const [checking, setChecking] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<IntegrationCategory>('Image Generation');
  const [newProvider, setNewProvider] = useState('');
  const [newPurpose, setNewPurpose] = useState('');
  const [newAuthType, setNewAuthType] = useState<IntegrationRegistryRecord['authType']>('API Key (BYOK)');
  const [newDocUrl, setNewDocUrl] = useState('');

  const handleRefresh = async () => {
    setChecking(true);
    try {
      await onRefreshServerProviders();
    } finally {
      setChecking(false);
    }
  };

  const handleCreateIntegration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await onAddIntegration({
      id: `int-custom-${Date.now()}`,
      name: newName.trim(),
      category: newCategory,
      provider: newProvider.trim() || 'Unconfigured',
      purpose: newPurpose.trim() || 'Future external workflow integration.',
      supportedOperations: ['Manual export / review'],
      authType: newAuthType,
      requiredPermissions: ['User-configured'],
      connectionStatus: 'planned',
      documentationUrl: newDocUrl.trim(),
      knownLimitations: ['Not connected or tested yet.'],
      isBuiltIn: false,
      updatedAt: new Date().toISOString(),
    });
    setNewName('');
    setNewProvider('');
    setNewPurpose('');
    setNewDocUrl('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-8">
      {/* Security disclosure banner */}
      <section className="rounded-lg border border-teal/40 bg-teal-soft/60 p-4 flex items-start gap-3">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-text" />
        <div className="space-y-1 text-xs leading-relaxed text-sand-secondary">
          <div className="font-semibold text-sand-primary">BYOK & Secret Storage Policy</div>
          <p>
            HIWS never hardcodes API keys, never requires paid AI providers, and never stores plaintext API keys in
            browser IndexedDB or exports. Optional external AI providers read keys strictly from server-side
            environment variables (<span className="font-mono text-sand-primary">GEMINI_API_KEY</span>,{' '}
            <span className="font-mono text-sand-primary">ANTHROPIC_API_KEY</span>,{' '}
            <span className="font-mono text-sand-primary">OPENAI_COMPAT_API_KEY</span>). Local Rule-Based Mode works
            100% offline with zero keys.
          </p>
        </div>
      </section>

      {/* AI Provider Adapters */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-sand-primary">AI Provider Adapters</h2>
            <p className="text-xs text-sand-muted">
              Optional server-proxied adapters — no provider is shown as connected unless verified.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={checking}
            className="flex min-h-[40px] items-center justify-center gap-2 whitespace-nowrap rounded-md border border-border-subtle bg-surface px-4 py-2 text-xs text-sand-primary hover:bg-surface-hover disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
            Check Server Env Status
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {providers.map((provider) => {
            const statusText =
              provider.connectionStatus === 'local_ready'
                ? 'Local Ready (Offline)'
                : provider.connectionStatus === 'configured_untested'
                  ? 'Env Configured · Untested'
                  : provider.connectionStatus === 'connected'
                    ? 'Connected (Verified)'
                    : provider.connectionStatus === 'error'
                      ? 'Error'
                      : 'Not Configured';
            const statusClass =
              provider.connectionStatus === 'local_ready' || provider.connectionStatus === 'connected'
                ? 'text-teal-text'
                : provider.connectionStatus === 'configured_untested'
                  ? 'text-gold'
                  : 'text-sand-muted';

            return (
              <article key={provider.id} className="rounded-lg border border-border-subtle bg-surface p-4 sm:p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-sand-primary">{provider.displayLabel}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-sand-muted">
                      <span className={statusClass}>{statusText}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{provider.modelName}</span>
                    </div>
                  </div>
                  <label className="flex items-center gap-1.5 text-xs text-sand-secondary shrink-0">
                    <input
                      type="checkbox"
                      checked={provider.enabled}
                      disabled={provider.id === 'local-rule-based'}
                      onChange={(e) =>
                        void onUpdateProvider({
                          ...provider,
                          enabled: e.target.checked,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                    />
                    Enabled
                  </label>
                </div>

                <dl className="grid gap-2.5 border-t border-border-subtle pt-3 text-xs">
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-3">
                    <dt className="text-sand-muted shrink-0">API Key Status</dt>
                    <dd className="font-mono text-sand-primary sm:text-right">
                      {provider.apiKeyStatus === 'not_required'
                        ? 'None required'
                        : provider.apiKeyStatus === 'configured_server_env'
                          ? `Set (${provider.envVarName})`
                          : `Missing (${provider.envVarName})`}
                    </dd>
                  </div>
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-3">
                    <dt className="text-sand-muted shrink-0">Request Format</dt>
                    <dd className="text-sand-secondary sm:text-right">{provider.requestFormat}</dd>
                  </div>
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-3">
                    <dt className="text-sand-muted shrink-0">Response Format</dt>
                    <dd className="text-sand-secondary sm:text-right">{provider.responseFormat}</dd>
                  </div>
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-3">
                    <dt className="text-sand-muted shrink-0">Error Handling</dt>
                    <dd className="text-sand-secondary sm:text-right">{provider.errorHandlingNotes}</dd>
                  </div>
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-3">
                    <dt className="text-sand-muted shrink-0">Rate Limits</dt>
                    <dd className="text-sand-secondary sm:text-right">{provider.rateLimitNotes}</dd>
                  </div>
                </dl>

                {provider.id !== 'local-rule-based' && (
                  <div className="border-t border-border-subtle pt-3">
                    <label className="block space-y-1 text-xs">
                      <span className="text-sand-muted">Model Name (optional override)</span>
                      <input
                        value={provider.modelName}
                        onChange={(e) =>
                          void onUpdateProvider({
                            ...provider,
                            modelName: e.target.value,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className="min-h-[38px] w-full rounded border border-border-subtle bg-canvas px-2.5 py-1.5 font-mono text-xs text-sand-primary"
                      />
                    </label>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* External Tool Registry */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-sand-primary">External Tool Registry</h2>
            <p className="text-xs text-sand-muted">
              Track planned future connections honestly. No integration claims live sync before testing.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="flex min-h-[40px] items-center justify-center gap-2 whitespace-nowrap rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
          >
            <Plus className="h-3.5 w-3.5" />
            Register Tool
          </button>
        </div>

        {showAddForm && (
          <form onSubmit={(e) => void handleCreateIntegration(e)} className="rounded-lg border border-border-subtle bg-surface p-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label className="space-y-1 text-xs">
                <span className="text-sand-muted">Integration Name</span>
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Archive Catalog API"
                  className="min-h-[40px] w-full rounded border border-border-subtle bg-canvas px-3 py-2 text-xs text-sand-primary"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-sand-muted">Category</span>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as IntegrationCategory)}
                  className="min-h-[40px] w-full rounded border border-border-subtle bg-canvas px-3 py-2 text-xs text-sand-primary"
                >
                  {INTEGRATION_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-sand-muted">Auth Type</span>
                <select
                  value={newAuthType}
                  onChange={(e) => setNewAuthType(e.target.value as IntegrationRegistryRecord['authType'])}
                  className="min-h-[40px] w-full rounded border border-border-subtle bg-canvas px-3 py-2 text-xs text-sand-primary"
                >
                  <option value="None">None</option>
                  <option value="API Key (BYOK)">API Key (BYOK)</option>
                  <option value="OAuth 2.0">OAuth 2.0</option>
                  <option value="Bearer Token">Bearer Token</option>
                  <option value="Local Export">Local Export</option>
                </select>
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-sand-muted">Provider</span>
                <input
                  value={newProvider}
                  onChange={(e) => setNewProvider(e.target.value)}
                  placeholder="Vendor or manual export"
                  className="min-h-[40px] w-full rounded border border-border-subtle bg-canvas px-3 py-2 text-xs text-sand-primary"
                />
              </label>
              <label className="space-y-1 text-xs sm:col-span-2">
                <span className="text-sand-muted">Documentation URL (optional HTTPS)</span>
                <input
                  value={newDocUrl}
                  onChange={(e) => setNewDocUrl(e.target.value)}
                  placeholder="https://..."
                  className="min-h-[40px] w-full rounded border border-border-subtle bg-canvas px-3 py-2 text-xs text-sand-primary"
                />
              </label>
            </div>
            <label className="block space-y-1 text-xs">
              <span className="text-sand-muted">Purpose</span>
              <input
                value={newPurpose}
                onChange={(e) => setNewPurpose(e.target.value)}
                placeholder="How this tool connects to HIWS workflows"
                className="min-h-[40px] w-full rounded border border-border-subtle bg-canvas px-3 py-2 text-xs text-sand-primary"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="min-h-[38px] rounded border border-border-subtle px-3 py-1.5 text-xs text-sand-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[38px] rounded bg-gold px-4 py-1.5 text-xs font-semibold text-[#14130f]"
              >
                Save Entry
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto rounded-lg border border-border-subtle bg-surface">
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead className="border-b border-border-subtle bg-surface-raised text-sand-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Integration</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Auth</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Limitations</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {integrations.map((item) => (
                <tr key={item.id} className="hover:bg-surface-hover/50">
                  <td className="px-4 py-3 align-top">
                    <div className="font-medium text-sand-primary">{item.name}</div>
                    <div className="mt-0.5 text-sand-muted">{item.purpose}</div>
                  </td>
                  <td className="px-4 py-3 align-top text-sand-secondary whitespace-nowrap">{item.category}</td>
                  <td className="px-4 py-3 align-top text-sand-secondary whitespace-nowrap">{item.authType}</td>
                  <td className="px-4 py-3 align-top">
                    <select
                      aria-label={`Status for ${item.name}`}
                      value={item.connectionStatus}
                      onChange={(e) => void onUpdateIntegrationStatus(item, e.target.value as IntegrationStatus)}
                      className="min-h-[34px] rounded border border-border-subtle bg-canvas px-2 py-1 text-[11px] text-sand-primary"
                    >
                      {INTEGRATION_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 align-top text-sand-muted max-w-xs">
                    {item.knownLimitations.join(' ')}
                  </td>
                  <td className="px-4 py-3 align-top text-right">
                    {!item.isBuiltIn && (
                      <button
                        type="button"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => void onDeleteIntegration(item.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-border-subtle text-sand-muted hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
