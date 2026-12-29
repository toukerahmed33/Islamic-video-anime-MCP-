import { useCallback, useEffect, useState } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import { db } from '../db/database';
import {
  CHARACTER_CATEGORIES,
  CONFIDENCE_LEVELS,
  COSTUME_CATEGORIES,
  HISTORICAL_PERIODS,
  type CharacterCategory,
  type CharacterProfileRecord,
  type ConfidenceLevel,
  type ReusableTemplateRecord,
} from '../types/models';
import { slugifyId, triggerFileDownload } from '../services/skillMarkdown';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface CharactersPageProps {
  revision: number;
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function CharactersPage({ revision, onDataChanged, notify }: CharactersPageProps) {
  const [tab, setTab] = useState<'characters' | 'costumes'>('characters');
  const [characters, setCharacters] = useState<CharacterProfileRecord[]>([]);
  const [costumes, setCostumes] = useState<ReusableTemplateRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CharacterProfileRecord | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<CharacterCategory>('Merchant');
  const [period, setPeriod] = useState<string>(HISTORICAL_PERIODS[4]);
  const [region, setRegion] = useState('');
  const [occupation, setOccupation] = useState('');
  const [ageRange, setAgeRange] = useState('');
  const [clothing, setClothing] = useState('');
  const [appearance, setAppearance] = useState('');
  const [props, setProps] = useState('');
  const [bodyLanguage, setBodyLanguage] = useState('');
  const [referenceNotes, setReferenceNotes] = useState('');
  const [confidence, setConfidence] = useState<ConfidenceLevel>('Medium');

  const [costumeName, setCostumeName] = useState('');
  const [costumeCat, setCostumeCat] = useState<string>(COSTUME_CATEGORIES[0]);
  const [costumePeriod, setCostumePeriod] = useState<string>(HISTORICAL_PERIODS[4]);
  const [costumeBody, setCostumeBody] = useState('');

  const loadAll = useCallback(async () => {
    const [chars, temps] = await Promise.all([
      db.characters.toArray(),
      db.templates.where('kind').equals('costume').toArray(),
    ]);
    setCharacters(chars);
    setCostumes(temps);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll, revision]);

  const selectChar = useCallback((c: CharacterProfileRecord) => {
    setIsCreating(false);
    setSelectedId(c.id);
    setName(c.name);
    setCategory(c.category);
    setPeriod(c.period);
    setRegion(c.region);
    setOccupation(c.occupation);
    setAgeRange(c.ageRange);
    setClothing(c.clothing);
    setAppearance(c.appearanceDescription);
    setProps(c.props);
    setBodyLanguage(c.bodyLanguage);
    setReferenceNotes(c.referenceNotes);
    setConfidence(c.historicalConfidence);
  }, []);

  useEffect(() => {
    if (!isCreating && !selectedId && characters.length > 0) {
      selectChar(characters[0]);
    }
  }, [characters, isCreating, selectedId, selectChar]);

  const startNewChar = () => {
    setTab('characters');
    setIsCreating(true);
    setSelectedId(null);
    setName('');
    setCategory('Merchant');
    setPeriod(HISTORICAL_PERIODS[4]);
    setRegion('');
    setOccupation('');
    setAgeRange('30–45');
    setClothing('');
    setAppearance('');
    setProps('');
    setBodyLanguage('');
    setReferenceNotes('');
    setConfidence('Medium');
  };

  const handleSaveChar = async () => {
    if (name.trim().length < 2) {
      notify('error', 'Character name or archetype is required.');
      return;
    }
    const existing = !isCreating && selectedId ? characters.find((c) => c.id === selectedId) : undefined;
    const record: CharacterProfileRecord = {
      id: existing?.id ?? `char-${slugifyId(name)}-${Date.now().toString(36).slice(-3)}`,
      name: name.trim(),
      category,
      period,
      region: region.trim(),
      occupation: occupation.trim(),
      ageRange: ageRange.trim(),
      clothing: clothing.trim(),
      appearanceDescription: appearance.trim(),
      props: props.trim(),
      bodyLanguage: bodyLanguage.trim(),
      referenceNotes: referenceNotes.trim(),
      historicalConfidence: confidence,
      updatedAt: new Date().toISOString(),
    };
    await db.characters.put(record);
    setIsCreating(false);
    setSelectedId(record.id);
    await loadAll();
    onDataChanged();
    notify('success', existing ? 'Character profile updated.' : 'Character profile created.');
  };

  const handleDeleteChar = async () => {
    if (!deleteTarget) return;
    await db.characters.delete(deleteTarget.id);
    if (selectedId === deleteTarget.id) setSelectedId(null);
    setDeleteTarget(null);
    await loadAll();
    onDataChanged();
    notify('success', 'Character profile deleted.');
  };

  const handleAddCostume = async () => {
    if (costumeName.trim().length < 2 || costumeBody.trim().length < 5) {
      notify('error', 'Enter a costume name and material description.');
      return;
    }
    const item: ReusableTemplateRecord = {
      id: `costume-${slugifyId(costumeName)}-${Date.now().toString(36).slice(-3)}`,
      kind: 'costume',
      category: costumeCat,
      name: costumeName.trim(),
      period: costumePeriod,
      description: `${costumeCat} reference`,
      body: costumeBody.trim(),
      tags: [costumeCat.toLowerCase()],
      updatedAt: new Date().toISOString(),
    };
    await db.templates.put(item);
    setCostumeName('');
    setCostumeBody('');
    await loadAll();
    onDataChanged();
    notify('success', 'Costume item saved.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-sand-primary">Character & Costume Library</h1>
          <p className="mt-1 text-sm text-sand-secondary">
            Historical archetype profiles and material costume references. Never visually depict Prophet Muhammad ﷺ or fabricate quotations attributed to him.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              triggerFileDownload(
                JSON.stringify({ characters, costumes }, null, 2),
                `hiws-characters-costumes-${new Date().toISOString().slice(0, 10)}.json`,
                'application/json'
              );
              notify('success', 'Exported characters and costumes JSON.');
            }}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-sand-primary hover:bg-surface-hover"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={startNewChar}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
          >
            <Plus className="h-3.5 w-3.5" />
            New Character
          </button>
        </div>
      </div>

      <div className="flex rounded-md border border-border-subtle bg-surface p-0.5 w-fit">
        <button
          type="button"
          onClick={() => setTab('characters')}
          className={`rounded px-3 py-1.5 text-xs font-medium ${tab === 'characters' ? 'bg-gold-soft text-gold' : 'text-sand-muted hover:text-sand-primary'}`}
        >
          Character Archetypes ({characters.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('costumes')}
          className={`rounded px-3 py-1.5 text-xs font-medium ${tab === 'costumes' ? 'bg-gold-soft text-gold' : 'text-sand-muted hover:text-sand-primary'}`}
        >
          Costume Library ({costumes.length})
        </button>
      </div>

      {tab === 'characters' ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="xl:col-span-4">
            <ul className="divide-y divide-border-subtle overflow-hidden rounded-lg border border-border-subtle bg-surface">
              {characters.map((ch) => (
                <li key={ch.id} className={!isCreating && selectedId === ch.id ? 'bg-surface-raised' : ''}>
                  <button type="button" onClick={() => selectChar(ch)} className="block w-full px-4 py-3 text-left hover:bg-surface-hover">
                    <div className={`text-sm font-medium ${!isCreating && selectedId === ch.id ? 'text-gold' : 'text-sand-primary'}`}>{ch.name}</div>
                    <div className="mt-0.5 text-xs text-sand-muted">{ch.category} · {ch.period}</div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="xl:col-span-8">
            <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
              <div className="flex items-start justify-between border-b border-border-subtle pb-3">
                <h2 className="text-xl font-semibold text-sand-primary">{isCreating ? 'New Character Archetype' : name}</h2>
                {!isCreating && selectedId && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = characters.find((c) => c.id === selectedId);
                      if (target) setDeleteTarget(target);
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
                  <label htmlFor="ch-name" className="block text-xs text-sand-secondary">Name or Archetype</label>
                  <input id="ch-name" value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary" />
                </div>
                <div>
                  <label htmlFor="ch-cat" className="block text-xs text-sand-secondary">Category</label>
                  <select id="ch-cat" value={category} onChange={(e) => setCategory(e.target.value as CharacterCategory)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary">
                    {CHARACTER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="ch-period" className="block text-xs text-sand-secondary">Historical Period</label>
                  <select id="ch-period" value={period} onChange={(e) => setPeriod(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary">
                    {HISTORICAL_PERIODS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="ch-region" className="block text-xs text-sand-secondary">Region</label>
                  <input id="ch-region" value={region} onChange={(e) => setRegion(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary" />
                </div>
                <div>
                  <label htmlFor="ch-conf" className="block text-xs text-sand-secondary">Historical Confidence</label>
                  <select id="ch-conf" value={confidence} onChange={(e) => setConfidence(e.target.value as ConfidenceLevel)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary">
                    {CONFIDENCE_LEVELS.map((cl) => <option key={cl} value={cl}>{cl}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="ch-occ" className="block text-xs text-sand-secondary">Occupation</label>
                  <input id="ch-occ" value={occupation} onChange={(e) => setOccupation(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary" />
                </div>
                <div>
                  <label htmlFor="ch-age" className="block text-xs text-sand-secondary">Age Range</label>
                  <input id="ch-age" value={ageRange} onChange={(e) => setAgeRange(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary" />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="ch-clothing" className="block text-xs text-sand-secondary">Clothing</label>
                  <textarea id="ch-clothing" rows={2} value={clothing} onChange={(e) => setClothing(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary" />
                </div>
                <div>
                  <label htmlFor="ch-app" className="block text-xs text-sand-secondary">Appearance Description</label>
                  <textarea id="ch-app" rows={2} value={appearance} onChange={(e) => setAppearance(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary" />
                </div>
                <div>
                  <label htmlFor="ch-props" className="block text-xs text-sand-secondary">Props</label>
                  <textarea id="ch-props" rows={2} value={props} onChange={(e) => setProps(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary" />
                </div>
                <div>
                  <label htmlFor="ch-body" className="block text-xs text-sand-secondary">Body Language</label>
                  <textarea id="ch-body" rows={2} value={bodyLanguage} onChange={(e) => setBodyLanguage(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary" />
                </div>
                <div>
                  <label htmlFor="ch-ref" className="block text-xs text-sand-secondary">Reference Notes</label>
                  <textarea id="ch-ref" rows={2} value={referenceNotes} onChange={(e) => setReferenceNotes(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary" />
                </div>
              </div>
              <div className="flex justify-end border-t border-border-subtle pt-3">
                <button type="button" onClick={() => void handleSaveChar()} className="rounded-md bg-gold px-5 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover">
                  Save Character
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
            <h2 className="text-lg font-semibold text-sand-primary">Add Costume Reference</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input value={costumeName} onChange={(e) => setCostumeName(e.target.value)} placeholder="Costume item name" aria-label="Costume name" className="rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary" />
              <select value={costumeCat} onChange={(e) => setCostumeCat(e.target.value)} aria-label="Costume category" className="rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary">
                {COSTUME_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={costumePeriod} onChange={(e) => setCostumePeriod(e.target.value)} aria-label="Costume period" className="rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary">
                {HISTORICAL_PERIODS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <textarea rows={2} value={costumeBody} onChange={(e) => setCostumeBody(e.target.value)} placeholder="Fabric weave, dye notes, regional variation, and anachronism warnings" aria-label="Costume description" className="w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary" />
            <div className="flex justify-end">
              <button type="button" onClick={() => void handleAddCostume()} className="rounded-md bg-gold px-4 py-1.5 text-xs font-semibold text-[#14130f] hover:bg-gold-hover">Save Costume Item</button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {costumes.map((item) => (
              <div key={item.id} className="rounded-lg border border-border-subtle bg-surface p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium text-sand-primary">{item.name}</div>
                    <div className="text-xs text-sand-muted">{item.category} · {item.period}</div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete costume ${item.name}`}
                    onClick={async () => {
                      await db.templates.delete(item.id);
                      await loadAll();
                      notify('success', 'Costume item removed.');
                    }}
                    className="rounded p-1 text-sand-muted hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="text-xs leading-relaxed text-sand-secondary">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.name ?? ''}"?`}
        description="Removes this character archetype from IndexedDB."
        confirmLabel="Delete"
        destructive
        onConfirm={() => void handleDeleteChar()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
