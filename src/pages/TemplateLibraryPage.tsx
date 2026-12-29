import { useCallback, useEffect, useState } from 'react';
import { Copy, Download, Plus, Trash2 } from 'lucide-react';
import { db } from '../db/database';
import {
  AUDIO_CATEGORIES,
  CAMERA_PRESETS,
  EDITING_CATEGORIES,
  HISTORICAL_PERIODS,
  LIGHTING_PRESETS,
  type ReusableTemplateRecord,
  type TemplateKind,
} from '../types/models';
import { slugifyId, triggerFileDownload } from '../services/skillMarkdown';

interface TemplateLibraryPageProps {
  mode: 'cinematography' | 'audio' | 'prompts';
  revision: number;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const MODE_CONFIG = {
  cinematography: {
    title: 'Cinematography Templates',
    subtitle: 'Reusable camera movements and historical lighting plans.',
    kinds: ['camera', 'lighting'] as TemplateKind[],
    labels: { camera: 'Camera', lighting: 'Lighting' } as Record<string, string>,
    categories: { camera: CAMERA_PRESETS, lighting: LIGHTING_PRESETS } as Record<string, readonly string[]>,
  },
  audio: {
    title: 'Audio & Editing Templates',
    subtitle: 'Sound layering, voiceover balance, and post-production planning specs. HIWS does not render or edit video.',
    kinds: ['audio', 'editing'] as TemplateKind[],
    labels: { audio: 'Audio', editing: 'Editing' } as Record<string, string>,
    categories: { audio: AUDIO_CATEGORIES, editing: EDITING_CATEGORIES } as Record<string, readonly string[]>,
  },
  prompts: {
    title: 'Prompt Library',
    subtitle: 'Reusable historical audit and scene planning prompts for external MCP-enabled AI clients.',
    kinds: ['prompt'] as TemplateKind[],
    labels: { prompt: 'Prompts' } as Record<string, string>,
    categories: { prompt: ['Historical Audit', 'Scene Planning', 'Character Research', 'Audio Planning', 'Editing Spec'] } as Record<string, readonly string[]>,
  },
};

export function TemplateLibraryPage({ mode, revision, notify }: TemplateLibraryPageProps) {
  const cfg = MODE_CONFIG[mode];
  const [activeKind, setActiveKind] = useState<TemplateKind>(cfg.kinds[0]);
  const [items, setItems] = useState<ReusableTemplateRecord[]>([]);
  const [showAdd, setShowAdd] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>(cfg.categories[cfg.kinds[0]][0]);
  const [period, setPeriod] = useState('Cross-Period');
  const [description, setDescription] = useState('');
  const [body, setBody] = useState('');

  useEffect(() => {
    setActiveKind(cfg.kinds[0]);
    setCategory(cfg.categories[cfg.kinds[0]][0]);
    setShowAdd(false);
  }, [mode, cfg.kinds, cfg.categories]);

  const loadItems = useCallback(async () => {
    const rows = await db.templates.where('kind').equals(activeKind).toArray();
    setItems(rows);
  }, [activeKind]);

  useEffect(() => {
    void loadItems();
  }, [loadItems, revision]);

  const handleSave = async () => {
    if (name.trim().length < 2 || body.trim().length < 5) {
      notify('error', 'Enter both a template name and body specification.');
      return;
    }
    const record: ReusableTemplateRecord = {
      id: `${activeKind}-${slugifyId(name)}-${Date.now().toString(36).slice(-3)}`,
      kind: activeKind,
      category,
      name: name.trim(),
      period,
      description: description.trim() || `${category} template`,
      body: body.trim(),
      tags: [activeKind, category.toLowerCase().replace(/\s+/g, '-')],
      updatedAt: new Date().toISOString(),
    };
    await db.templates.put(record);
    setName('');
    setDescription('');
    setBody('');
    setShowAdd(false);
    await loadItems();
    notify('success', `Saved "${record.name}".`);
  };

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify('success', `Copied "${label}" to clipboard.`);
    } catch {
      notify('info', 'Clipboard unavailable in this browser context.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-sand-primary">{cfg.title}</h1>
          <p className="mt-1 text-sm text-sand-secondary">{cfg.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              triggerFileDownload(
                JSON.stringify(items, null, 2),
                `hiws-${activeKind}-templates-${new Date().toISOString().slice(0, 10)}.json`,
                'application/json'
              );
              notify('success', `Exported ${items.length} templates.`);
            }}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-sand-primary hover:bg-surface-hover"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((s) => !s)}
            className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Template
          </button>
        </div>
      </div>

      {cfg.kinds.length > 1 && (
        <div className="flex w-fit rounded-md border border-border-subtle bg-surface p-0.5">
          {cfg.kinds.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setActiveKind(k);
                setCategory(cfg.categories[k][0]);
              }}
              className={`rounded px-3 py-1.5 text-xs font-medium ${
                activeKind === k ? 'bg-gold-soft text-gold' : 'text-sand-muted hover:text-sand-primary'
              }`}
            >
              {cfg.labels[k]}
            </button>
          ))}
        </div>
      )}

      {showAdd && (
        <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Template name" aria-label="Template name" className="rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-sm text-sand-primary" />
            <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Template category" className="rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary">
              {cfg.categories[activeKind].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Template period" className="rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary">
              <option value="Cross-Period">Cross-Period</option>
              {HISTORICAL_PERIODS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short summary" aria-label="Template summary" className="w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-1.5 text-xs text-sand-primary" />
          <textarea rows={4} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Specification text or reusable prompt body…" aria-label="Template body" className="w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 font-mono text-xs text-sand-primary" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="rounded-md border border-border-strong px-3 py-1.5 text-xs text-sand-secondary">Cancel</button>
            <button type="button" onClick={() => void handleSave()} className="rounded-md bg-gold px-4 py-1.5 text-xs font-semibold text-[#14130f]">Save Template</button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {items.map((item) => (
          <article key={item.id} className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-sand-primary">{item.name}</h2>
                <div className="mt-0.5 text-xs text-sand-muted">
                  <span>{item.category}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{item.period}</span>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void handleCopy(item.body, item.name)}
                  aria-label={`Copy ${item.name}`}
                  className="rounded p-1.5 text-sand-muted hover:bg-surface-hover hover:text-gold"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await db.templates.delete(item.id);
                    await loadItems();
                    notify('success', 'Template deleted.');
                  }}
                  aria-label={`Delete ${item.name}`}
                  className="rounded p-1.5 text-sand-muted hover:bg-danger-soft hover:text-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <p className="text-xs text-sand-secondary">{item.description}</p>
            <pre className="studio-scroll max-h-48 overflow-auto whitespace-pre-wrap rounded-md border border-border-subtle bg-[#0d0d0b] p-3 font-mono text-[11px] leading-relaxed text-sand-secondary">
              {item.body}
            </pre>
          </article>
        ))}
      </div>
    </div>
  );
}
