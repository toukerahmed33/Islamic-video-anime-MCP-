import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import { db } from '../db/database';
import {
  CONFIDENCE_LEVELS,
  HISTORICAL_PERIODS,
  type CityProfileRecord,
  type ConfidenceLevel,
  type EnvironmentProfileRecord,
} from '../types/models';
import { slugifyId, triggerFileDownload } from '../services/skillMarkdown';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface CitiesPageProps {
  revision: number;
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function CitiesPage({ revision, onDataChanged, notify }: CitiesPageProps) {
  const [tab, setTab] = useState<'cities' | 'environments'>('cities');
  const [cities, setCities] = useState<CityProfileRecord[]>([]);
  const [environments, setEnvironments] = useState<EnvironmentProfileRecord[]>([]);
  const [periodFilter, setPeriodFilter] = useState('all');
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);
  const [selectedEnvId, setSelectedEnvId] = useState<string | null>(null);
  const [deleteCity, setDeleteCity] = useState<CityProfileRecord | null>(null);
  const [deleteEnv, setDeleteEnv] = useState<EnvironmentProfileRecord | null>(null);

  // City form
  const [cityName, setCityName] = useState('');
  const [cityPeriod, setCityPeriod] = useState<string>(HISTORICAL_PERIODS[4]);
  const [geography, setGeography] = useState('');
  const [architecture, setArchitecture] = useState('');
  const [urbanLayout, setUrbanLayout] = useState('');
  const [socialActivities, setSocialActivities] = useState('');
  const [markets, setMarkets] = useState('');
  const [transportation, setTransportation] = useState('');
  const [clothing, setClothing] = useState('');
  const [food, setFood] = useState('');
  const [knownSources, setKnownSources] = useState('');
  const [reconNotes, setReconNotes] = useState('');
  const [confidence, setConfidence] = useState<ConfidenceLevel>('Medium');
  const [isCreatingCity, setIsCreatingCity] = useState(false);

  // Environment form
  const [isCreatingEnv, setIsCreatingEnv] = useState(false);
  const [envName, setEnvName] = useState('');
  const [envPeriod, setEnvPeriod] = useState<string>(HISTORICAL_PERIODS[4]);
  const [envCityRegion, setEnvCityRegion] = useState('');
  const [envType, setEnvType] = useState('');
  const [envMaterials, setEnvMaterials] = useState('');
  const [envLighting, setEnvLighting] = useState('');
  const [envSoundscape, setEnvSoundscape] = useState('');
  const [envRecon, setEnvRecon] = useState('');
  const [envConf, setEnvConf] = useState<ConfidenceLevel>('Medium');

  const loadAll = useCallback(async () => {
    const [cRows, eRows] = await Promise.all([
      db.cities.toArray(),
      db.environments.toArray(),
    ]);
    setCities(cRows);
    setEnvironments(eRows);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll, revision]);

  const selectCity = useCallback((c: CityProfileRecord) => {
    setIsCreatingCity(false);
    setSelectedCityId(c.id);
    setCityName(c.name);
    setCityPeriod(c.period);
    setGeography(c.geography);
    setArchitecture(c.architecture);
    setUrbanLayout(c.urbanLayout);
    setSocialActivities(c.socialActivities);
    setMarkets(c.markets);
    setTransportation(c.transportation);
    setClothing(c.clothing);
    setFood(c.food);
    setKnownSources(c.knownSources);
    setReconNotes(c.visualReconstructionNotes);
    setConfidence(c.confidenceLevel);
  }, []);

  const selectEnv = useCallback((env: EnvironmentProfileRecord) => {
    setIsCreatingEnv(false);
    setSelectedEnvId(env.id);
    setEnvName(env.name);
    setEnvPeriod(env.period);
    setEnvCityRegion(env.cityOrRegion);
    setEnvType(env.environmentType);
    setEnvMaterials(env.materials);
    setEnvLighting(env.lightingNotes);
    setEnvSoundscape(env.soundscapeNotes);
    setEnvRecon(env.reconstructionNotes);
    setEnvConf(env.confidenceLevel);
  }, []);

  useEffect(() => {
    if (!isCreatingCity && !selectedCityId && cities.length > 0) {
      selectCity(cities[0]);
    }
    if (!isCreatingEnv && !selectedEnvId && environments.length > 0) {
      selectEnv(environments[0]);
    }
  }, [cities, environments, isCreatingCity, isCreatingEnv, selectedCityId, selectedEnvId, selectCity, selectEnv]);

  const filteredCities = useMemo(
    () => (periodFilter === 'all' ? cities : cities.filter((c) => c.period === periodFilter)),
    [cities, periodFilter]
  );

  const startNewCity = () => {
    setTab('cities');
    setIsCreatingCity(true);
    setSelectedCityId(null);
    setCityName('');
    setCityPeriod(HISTORICAL_PERIODS[4]);
    setGeography('');
    setArchitecture('');
    setUrbanLayout('');
    setSocialActivities('');
    setMarkets('');
    setTransportation('');
    setClothing('');
    setFood('');
    setKnownSources('');
    setReconNotes('');
    setConfidence('Medium');
  };

  const startNewEnv = () => {
    setTab('environments');
    setIsCreatingEnv(true);
    setSelectedEnvId(null);
    setEnvName('');
    setEnvPeriod(HISTORICAL_PERIODS[4]);
    setEnvCityRegion('');
    setEnvType('Courtyard / Urban Study');
    setEnvMaterials('');
    setEnvLighting('');
    setEnvSoundscape('');
    setEnvRecon('');
    setEnvConf('Medium');
  };

  const handleSaveCity = async () => {
    if (cityName.trim().length < 2) {
      notify('error', 'City name must be at least 2 characters.');
      return;
    }
    const existing = !isCreatingCity && selectedCityId ? cities.find((c) => c.id === selectedCityId) : undefined;
    const slug = existing?.slug ?? `${slugifyId(cityName)}-${Date.now().toString(36).slice(-3)}`;
    const record: CityProfileRecord = {
      id: existing?.id ?? `city-${slug}`,
      slug,
      name: cityName.trim(),
      period: cityPeriod,
      geography: geography.trim(),
      architecture: architecture.trim(),
      urbanLayout: urbanLayout.trim(),
      socialActivities: socialActivities.trim(),
      markets: markets.trim(),
      transportation: transportation.trim(),
      clothing: clothing.trim(),
      food: food.trim(),
      knownSources: knownSources.trim(),
      visualReconstructionNotes: reconNotes.trim(),
      confidenceLevel: confidence,
      updatedAt: new Date().toISOString(),
    };
    await db.cities.put(record);
    setIsCreatingCity(false);
    setSelectedCityId(record.id);
    await loadAll();
    onDataChanged();
    notify('success', existing ? `Updated ${record.name} profile.` : `Added ${record.name} profile.`);
  };

  const handleSaveEnv = async () => {
    if (envName.trim().length < 2) {
      notify('error', 'Environment name must be at least 2 characters.');
      return;
    }
    const existing = !isCreatingEnv && selectedEnvId ? environments.find((e) => e.id === selectedEnvId) : undefined;
    const record: EnvironmentProfileRecord = {
      id: existing?.id ?? `env-${slugifyId(envName)}-${Date.now().toString(36).slice(-3)}`,
      name: envName.trim(),
      period: envPeriod,
      cityOrRegion: envCityRegion.trim(),
      environmentType: envType.trim(),
      materials: envMaterials.trim(),
      lightingNotes: envLighting.trim(),
      soundscapeNotes: envSoundscape.trim(),
      reconstructionNotes: envRecon.trim(),
      confidenceLevel: envConf,
      updatedAt: new Date().toISOString(),
    };
    await db.environments.put(record);
    setIsCreatingEnv(false);
    setSelectedEnvId(record.id);
    await loadAll();
    onDataChanged();
    notify('success', existing ? `Updated "${record.name}".` : `Added "${record.name}".`);
  };

  const handleDeleteCity = async () => {
    if (!deleteCity) return;
    await db.cities.delete(deleteCity.id);
    if (selectedCityId === deleteCity.id) setSelectedCityId(null);
    setDeleteCity(null);
    await loadAll();
    onDataChanged();
    notify('success', 'City profile deleted.');
  };

  const handleDeleteEnv = async () => {
    if (!deleteEnv) return;
    await db.environments.delete(deleteEnv.id);
    if (selectedEnvId === deleteEnv.id) setSelectedEnvId(null);
    setDeleteEnv(null);
    await loadAll();
    onDataChanged();
    notify('success', 'Environment profile deleted.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-sand-primary">City & Architecture Library</h1>
          <p className="mt-1 text-sm text-sand-secondary">
            Period-specific profiles for historical cities and reusable environment studies.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              triggerFileDownload(
                JSON.stringify({ cities, environments }, null, 2),
                `hiws-cities-${new Date().toISOString().slice(0, 10)}.json`,
                'application/json'
              );
              notify('success', 'Exported city and environment profiles.');
            }}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-sand-primary hover:bg-surface-hover"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={tab === 'cities' ? startNewCity : startNewEnv}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
          >
            <Plus className="h-3.5 w-3.5" />
            {tab === 'cities' ? 'New City Profile' : 'New Environment'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-md border border-border-subtle bg-surface p-0.5">
          <button
            type="button"
            onClick={() => setTab('cities')}
            className={`rounded px-3 py-1.5 text-xs font-medium ${
              tab === 'cities' ? 'bg-gold-soft text-gold' : 'text-sand-muted hover:text-sand-primary'
            }`}
          >
            City Profiles ({cities.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('environments')}
            className={`rounded px-3 py-1.5 text-xs font-medium ${
              tab === 'environments' ? 'bg-gold-soft text-gold' : 'text-sand-muted hover:text-sand-primary'
            }`}
          >
            Environments ({environments.length})
          </button>
        </div>
        {tab === 'cities' && (
          <select
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value)}
            aria-label="Filter cities by period"
            className="rounded-md border border-border-subtle bg-surface px-3 py-1.5 text-xs text-sand-secondary"
          >
            <option value="all">All Periods</option>
            {HISTORICAL_PERIODS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        )}
      </div>

      {tab === 'cities' ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="xl:col-span-4">
            <ul className="divide-y divide-border-subtle overflow-hidden rounded-lg border border-border-subtle bg-surface">
              {filteredCities.map((c) => {
                const active = !isCreatingCity && selectedCityId === c.id;
                return (
                  <li key={c.id} className={active ? 'bg-surface-raised' : ''}>
                    <button
                      type="button"
                      onClick={() => selectCity(c)}
                      className="block w-full px-4 py-3 text-left hover:bg-surface-hover"
                    >
                      <div className={`text-sm font-medium ${active ? 'text-gold' : 'text-sand-primary'}`}>{c.name}</div>
                      <div className="mt-0.5 text-xs text-sand-muted">
                        {c.period} · Confidence: {c.confidenceLevel}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="xl:col-span-8">
            <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
              <div className="flex items-start justify-between border-b border-border-subtle pb-3">
                <h2 className="text-xl font-semibold text-sand-primary">
                  {isCreatingCity ? 'New City Profile' : cityName}
                </h2>
                {!isCreatingCity && selectedCityId && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = cities.find((c) => c.id === selectedCityId);
                      if (target) setDeleteCity(target);
                    }}
                    className="inline-flex items-center gap-1 rounded border border-danger/40 px-2.5 py-1 text-xs text-danger hover:bg-danger-soft"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="city-name" className="block text-xs text-sand-secondary">City Name</label>
                  <input id="city-name" value={cityName} onChange={(e) => setCityName(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary" />
                </div>
                <div>
                  <label htmlFor="city-period" className="block text-xs text-sand-secondary">Historical Period</label>
                  <select id="city-period" value={cityPeriod} onChange={(e) => setCityPeriod(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary">
                    {HISTORICAL_PERIODS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="city-conf" className="block text-xs text-sand-secondary">Confidence</label>
                  <select id="city-conf" value={confidence} onChange={(e) => setConfidence(e.target.value as ConfidenceLevel)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary">
                    {CONFIDENCE_LEVELS.map((cl) => <option key={cl} value={cl}>{cl}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  { id: 'geo', label: 'Geography', val: geography, set: setGeography },
                  { id: 'arch', label: 'Architecture', val: architecture, set: setArchitecture },
                  { id: 'layout', label: 'Urban Layout', val: urbanLayout, set: setUrbanLayout },
                  { id: 'social', label: 'Social Activities', val: socialActivities, set: setSocialActivities },
                  { id: 'markets', label: 'Markets', val: markets, set: setMarkets },
                  { id: 'transport', label: 'Transportation', val: transportation, set: setTransportation },
                  { id: 'clothing', label: 'Clothing', val: clothing, set: setClothing },
                  { id: 'food', label: 'Food', val: food, set: setFood },
                  { id: 'sources', label: 'Known Historical Sources', val: knownSources, set: setKnownSources },
                  { id: 'recon', label: 'Visual Reconstruction Notes', val: reconNotes, set: setReconNotes },
                ].map((field) => (
                  <div key={field.id}>
                    <label htmlFor={`city-${field.id}`} className="block text-xs text-sand-secondary">{field.label}</label>
                    <textarea
                      id={`city-${field.id}`}
                      rows={2}
                      value={field.val}
                      onChange={(e) => field.set(e.target.value)}
                      className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary focus:border-gold focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end border-t border-border-subtle pt-3">
                <button
                  type="button"
                  onClick={() => void handleSaveCity()}
                  className="rounded-md bg-gold px-5 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
                >
                  Save City Profile
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="xl:col-span-4">
            <ul className="divide-y divide-border-subtle overflow-hidden rounded-lg border border-border-subtle bg-surface">
              {environments.map((env) => (
                <li key={env.id} className={!isCreatingEnv && selectedEnvId === env.id ? 'bg-surface-raised' : ''}>
                  <button
                    type="button"
                    onClick={() => selectEnv(env)}
                    className="block w-full px-4 py-3 text-left hover:bg-surface-hover"
                  >
                    <div className={`text-sm font-medium ${!isCreatingEnv && selectedEnvId === env.id ? 'text-gold' : 'text-sand-primary'}`}>{env.name}</div>
                    <div className="mt-0.5 text-xs text-sand-muted">{env.period} · {env.environmentType}</div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="xl:col-span-8">
            <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
              <div className="flex items-start justify-between border-b border-border-subtle pb-3">
                <h2 className="text-xl font-semibold text-sand-primary">
                  {isCreatingEnv ? 'New Environment Profile' : envName}
                </h2>
                {!isCreatingEnv && selectedEnvId && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = environments.find((e) => e.id === selectedEnvId);
                      if (target) setDeleteEnv(target);
                    }}
                    className="inline-flex items-center gap-1 rounded border border-danger/40 px-2.5 py-1 text-xs text-danger hover:bg-danger-soft"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="env-name" className="block text-xs text-sand-secondary">Environment Name</label>
                  <input id="env-name" value={envName} onChange={(e) => setEnvName(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary" />
                </div>
                <div>
                  <label htmlFor="env-period" className="block text-xs text-sand-secondary">Period</label>
                  <select id="env-period" value={envPeriod} onChange={(e) => setEnvPeriod(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary">
                    {HISTORICAL_PERIODS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="env-conf" className="block text-xs text-sand-secondary">Confidence</label>
                  <select id="env-conf" value={envConf} onChange={(e) => setEnvConf(e.target.value as ConfidenceLevel)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary">
                    {CONFIDENCE_LEVELS.map((cl) => <option key={cl} value={cl}>{cl}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="env-region" className="block text-xs text-sand-secondary">City or Region</label>
                  <input id="env-region" value={envCityRegion} onChange={(e) => setEnvCityRegion(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary" />
                </div>
                <div>
                  <label htmlFor="env-type" className="block text-xs text-sand-secondary">Environment Type</label>
                  <input id="env-type" value={envType} onChange={(e) => setEnvType(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary" />
                </div>
                <div>
                  <label htmlFor="env-materials" className="block text-xs text-sand-secondary">Materials</label>
                  <textarea id="env-materials" rows={2} value={envMaterials} onChange={(e) => setEnvMaterials(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary" />
                </div>
                <div>
                  <label htmlFor="env-lighting" className="block text-xs text-sand-secondary">Lighting Notes</label>
                  <textarea id="env-lighting" rows={2} value={envLighting} onChange={(e) => setEnvLighting(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary" />
                </div>
                <div>
                  <label htmlFor="env-sound" className="block text-xs text-sand-secondary">Soundscape Notes</label>
                  <textarea id="env-sound" rows={2} value={envSoundscape} onChange={(e) => setEnvSoundscape(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary" />
                </div>
                <div>
                  <label htmlFor="env-recon" className="block text-xs text-sand-secondary">Reconstruction Notes</label>
                  <textarea id="env-recon" rows={2} value={envRecon} onChange={(e) => setEnvRecon(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary" />
                </div>
              </div>

              <div className="flex justify-end border-t border-border-subtle pt-3">
                <button
                  type="button"
                  onClick={() => void handleSaveEnv()}
                  className="rounded-md bg-gold px-5 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
                >
                  Save Environment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteCity)}
        title={`Delete "${deleteCity?.name ?? ''}"?`}
        description="Removes this city profile from local IndexedDB storage."
        confirmLabel="Delete"
        destructive
        onConfirm={() => void handleDeleteCity()}
        onCancel={() => setDeleteCity(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteEnv)}
        title={`Delete "${deleteEnv?.name ?? ''}"?`}
        description="Removes this environment profile from local IndexedDB storage."
        confirmLabel="Delete"
        destructive
        onConfirm={() => void handleDeleteEnv()}
        onCancel={() => setDeleteEnv(null)}
      />
    </div>
  );
}
