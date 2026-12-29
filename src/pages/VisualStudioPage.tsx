import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { db } from '../db/database';
import type {
  ArchitectureProfileRecord,
  CharacterConsistencySheetRecord,
  CostumeProfileRecord,
  HistoricalClaimRecord,
  HistoricalLocationRecord,
  HistoricalPeriodRecord,
  HistoricalSourceRecord,
  VisualCharacterProfileRecord,
  VisualEnvironmentProfileRecord,
  VisualPromptTemplateRecord,
  VisualReferenceRecord,
  VisualStylePresetRecord,
} from '../types/models';
import { VisualDashboardPanel } from '../components/visual/VisualDashboardPanel';
import { CharacterDesignerPanel } from '../components/visual/CharacterDesignerPanel';
import { CostumeDesignerPanel } from '../components/visual/CostumeDesignerPanel';
import { ArchitectureDesignerPanel } from '../components/visual/ArchitectureDesignerPanel';
import { EnvironmentDesignerPanel } from '../components/visual/EnvironmentDesignerPanel';
import { VisualStylesRefsPanel } from '../components/visual/VisualStylesRefsPanel';
import { VisualPromptBuilderPanel } from '../components/visual/VisualPromptBuilderPanel';
import type { VisualLinkCatalogs, VisualStudioTab } from '../components/visual/shared';

interface VisualStudioPageProps {
  revision: number;
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const TABS: Array<{ id: VisualStudioTab; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'characters', label: 'Characters & Bible' },
  { id: 'costumes', label: 'Costumes' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'environments', label: 'Environments' },
  { id: 'styles', label: 'Styles & Refs' },
  { id: 'prompts', label: 'Prompt Builder' },
];

export function VisualStudioPage({ revision, onDataChanged, notify }: VisualStudioPageProps) {
  const [activeTab, setActiveTab] = useState<VisualStudioTab>('dashboard');
  const [loading, setLoading] = useState(true);
  const initialLoadedRef = useRef(false);

  const [characters, setCharacters] = useState<VisualCharacterProfileRecord[]>([]);
  const [costumes, setCostumes] = useState<CostumeProfileRecord[]>([]);
  const [architecture, setArchitecture] = useState<ArchitectureProfileRecord[]>([]);
  const [environments, setEnvironments] = useState<VisualEnvironmentProfileRecord[]>([]);
  const [styles, setStyles] = useState<VisualStylePresetRecord[]>([]);
  const [references, setReferences] = useState<VisualReferenceRecord[]>([]);
  const [sheets, setSheets] = useState<CharacterConsistencySheetRecord[]>([]);
  const [prompts, setPrompts] = useState<VisualPromptTemplateRecord[]>([]);
  const [scenesCount, setScenesCount] = useState(0);

  // Phase 3 link catalogs
  const [periods, setPeriods] = useState<HistoricalPeriodRecord[]>([]);
  const [locations, setLocations] = useState<HistoricalLocationRecord[]>([]);
  const [sources, setSources] = useState<HistoricalSourceRecord[]>([]);
  const [claims, setClaims] = useState<HistoricalClaimRecord[]>([]);

  const loadAll = useCallback(
    async (isInitial: boolean) => {
      if (isInitial) setLoading(true);
      try {
        const [
          charRows,
          costRows,
          archRows,
          envRows,
          styleRows,
          refRows,
          sheetRows,
          promptRows,
          scCount,
          perRows,
          locRows,
          srcRows,
          clmRows,
        ] = await Promise.all([
          db.characterProfiles.toArray(),
          db.costumeProfiles.toArray(),
          db.architectureProfiles.toArray(),
          db.environmentProfiles.toArray(),
          db.visualStyles.toArray(),
          db.visualReferences.toArray(),
          db.characterConsistencySheets.toArray(),
          db.visualPromptTemplates.toArray(),
          db.scenes.count(),
          db.historicalPeriods.toArray(),
          db.historicalLocations.toArray(),
          db.historicalSources.toArray(),
          db.historicalClaims.toArray(),
        ]);

        setCharacters(charRows);
        setCostumes(costRows);
        setArchitecture(archRows);
        setEnvironments(envRows);
        setStyles(styleRows);
        setReferences(refRows);
        setSheets(sheetRows);
        setPrompts(promptRows);
        setScenesCount(scCount);
        setPeriods(perRows);
        setLocations(locRows);
        setSources(srcRows);
        setClaims(clmRows);
      } catch (err) {
        notify('error', `Failed to load Visual Studio: ${err instanceof Error ? err.message : 'error'}`);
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

  const catalogs: VisualLinkCatalogs = useMemo(
    () => ({ periods, locations, sources, claims, characters, environments, costumes }),
    [periods, locations, sources, claims, characters, environments, costumes]
  );

  if (loading) {
    return (
      <div className="flex min-h-[30vh] items-center justify-center text-sm text-sand-muted">
        Loading Historical Visual Production Studio…
      </div>
    );
  }

  return (
    <div className="space-y-6 min-w-0">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-sand-primary">
          Historical Visual Production Studio
        </h1>
        <p className="mt-1 text-sm text-sand-secondary">
          Turn verified historical research into structured visual design specifications, reusable Character Bibles, and editable AI prompts.
        </p>
      </div>

      {/* Responsive wrapping tab navigation (zero horizontal overflow on mobile 390px) */}
      <div className="flex flex-wrap gap-1.5 border-b border-border-subtle pb-3" role="tablist" aria-label="Visual Studio Sections">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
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

      {activeTab === 'dashboard' && (
        <VisualDashboardPanel
          characters={characters}
          costumes={costumes}
          architecture={architecture}
          environments={environments}
          styles={styles}
          references={references}
          sheets={sheets}
          prompts={prompts}
          scenesCount={scenesCount}
          onNavigateTab={setActiveTab}
          notify={notify}
        />
      )}

      {activeTab === 'characters' && (
        <CharacterDesignerPanel
          characters={characters}
          sheets={sheets}
          catalogs={catalogs}
          onDataChanged={onDataChanged}
          notify={notify}
        />
      )}

      {activeTab === 'costumes' && (
        <CostumeDesignerPanel
          costumes={costumes}
          catalogs={catalogs}
          onDataChanged={onDataChanged}
          notify={notify}
        />
      )}

      {activeTab === 'architecture' && (
        <ArchitectureDesignerPanel
          architecture={architecture}
          catalogs={catalogs}
          onDataChanged={onDataChanged}
          notify={notify}
        />
      )}

      {activeTab === 'environments' && (
        <EnvironmentDesignerPanel
          environments={environments}
          catalogs={catalogs}
          onDataChanged={onDataChanged}
          notify={notify}
        />
      )}

      {activeTab === 'styles' && (
        <VisualStylesRefsPanel
          styles={styles}
          references={references}
          onDataChanged={onDataChanged}
          notify={notify}
        />
      )}

      {activeTab === 'prompts' && (
        <VisualPromptBuilderPanel
          prompts={prompts}
          characters={characters}
          costumes={costumes}
          architecture={architecture}
          environments={environments}
          styles={styles}
          onDataChanged={onDataChanged}
          notify={notify}
        />
      )}
    </div>
  );
}
