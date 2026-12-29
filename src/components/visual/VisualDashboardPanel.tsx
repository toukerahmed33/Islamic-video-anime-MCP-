import {
  Building2,
  CheckCircle2,
  Download,
  FileText,
  Image as ImageIcon,
  Layers,
  ShieldCheck,
  Shirt,
  Sparkles,
  Users,
} from 'lucide-react';
import type {
  ArchitectureProfileRecord,
  CharacterConsistencySheetRecord,
  CostumeProfileRecord,
  VisualCharacterProfileRecord,
  VisualEnvironmentProfileRecord,
  VisualPromptTemplateRecord,
  VisualReferenceRecord,
  VisualStylePresetRecord,
} from '../../types/models';
import { formatVisualDesignPackageMarkdown } from '../../services/visualProduction';
import { triggerFileDownload } from '../../services/skillMarkdown';
import { BTN_PRIMARY, BTN_SECONDARY, type VisualStudioTab } from './shared';

interface VisualDashboardPanelProps {
  characters: VisualCharacterProfileRecord[];
  costumes: CostumeProfileRecord[];
  architecture: ArchitectureProfileRecord[];
  environments: VisualEnvironmentProfileRecord[];
  styles: VisualStylePresetRecord[];
  references: VisualReferenceRecord[];
  sheets: CharacterConsistencySheetRecord[];
  prompts: VisualPromptTemplateRecord[];
  scenesCount: number;
  onNavigateTab: (tab: VisualStudioTab) => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function VisualDashboardPanel({
  characters,
  costumes,
  architecture,
  environments,
  styles,
  references,
  sheets,
  prompts,
  scenesCount,
  onNavigateTab,
  notify,
}: VisualDashboardPanelProps) {
  const completedSpecs =
    characters.filter((c) => c.completedSpec).length +
    costumes.filter((c) => c.completedSpec).length +
    architecture.filter((a) => a.completedSpec).length +
    environments.filter((e) => e.completedSpec).length;

  const totalSpecs = characters.length + costumes.length + architecture.length + environments.length;

  const metrics = [
    { label: 'Character profiles', value: characters.length, icon: Users, tab: 'characters' as VisualStudioTab },
    { label: 'Costume profiles', value: costumes.length, icon: Shirt, tab: 'costumes' as VisualStudioTab },
    { label: 'Environment profiles', value: environments.length, icon: Layers, tab: 'environments' as VisualStudioTab },
    { label: 'Architecture profiles', value: architecture.length, icon: Building2, tab: 'architecture' as VisualStudioTab },
    { label: 'Visual references', value: references.length, icon: ImageIcon, tab: 'styles' as VisualStudioTab },
    { label: 'Production projects', value: scenesCount, icon: FileText, tab: 'prompts' as VisualStudioTab },
    { label: 'Completed design specifications', value: completedSpecs, sub: `of ${totalSpecs} profiles`, icon: CheckCircle2, tab: 'dashboard' as VisualStudioTab },
  ];

  const handleExportPackageJson = () => {
    const pkg = {
      format: 'hiws-visual-design-package',
      exportedAt: new Date().toISOString(),
      notice: 'Planning & prompt-engineering specifications only — NOT rendered 3D models or videos.',
      safeguards: [
        'Never visually depict Prophet Muhammad ﷺ.',
        'Always separate visual style presets from historical evidence classification.',
      ],
      characters,
      characterConsistencySheets: sheets,
      costumes,
      architecture,
      environments,
      visualStyles: styles,
      visualReferences: references,
      visualPrompts: prompts,
    };
    triggerFileDownload(
      JSON.stringify(pkg, null, 2),
      `hiws-visual-design-package-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json'
    );
    notify('success', 'Exported complete visual design package (JSON).');
  };

  const handleExportPackageMarkdown = () => {
    const md = formatVisualDesignPackageMarkdown({
      characters,
      costumes,
      architecture,
      environments,
      styles,
      promptsCount: prompts.length,
    });
    triggerFileDownload(
      md,
      `hiws-visual-design-package-${new Date().toISOString().slice(0, 10)}.md`,
      'text/markdown'
    );
    notify('success', 'Exported complete visual design package (Markdown).');
  };

  return (
    <div className="space-y-6">
      {/* Honest Scope & Safeguard Notice */}
      <div className="rounded-lg border border-gold/40 bg-[#1c1811] p-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <ShieldCheck className="h-5 w-5 text-gold shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs leading-relaxed">
            <div className="font-semibold text-sand-primary">
              Visual Planning & Prompt Engineering Studio — Not a 3D Renderer or Image Generator
            </div>
            <p className="text-sand-secondary">
              Transform Phase 3 historical evidence into structured visual specifications, reusable Character Bibles, and
              editable AI prompts. Islamic Visual Safeguard enforced: never depict Prophet Muhammad ﷺ, never invent his
              physical appearance, and never attribute fictional quotations to him.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button type="button" onClick={handleExportPackageMarkdown} className={BTN_SECONDARY}>
            <Download className="h-3.5 w-3.5 text-gold" />
            Export MD
          </button>
          <button type="button" onClick={handleExportPackageJson} className={BTN_PRIMARY}>
            <Download className="h-3.5 w-3.5" />
            Export Package JSON
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <button
              key={m.label}
              type="button"
              onClick={() => onNavigateTab(m.tab)}
              className="rounded-lg border border-border-subtle bg-surface p-4 text-left hover:border-border-strong hover:bg-surface-hover transition-colors"
            >
              <div className="flex items-center justify-between text-sand-muted">
                <span className="text-xs leading-snug">{m.label}</span>
                <Icon className="h-4 w-4 text-gold shrink-0" />
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-sand-primary tabular-nums">
                {m.value}
              </div>
              {m.sub && <div className="mt-0.5 text-[11px] text-sand-muted">{m.sub}</div>}
            </button>
          );
        })}
      </div>

      {/* Secondary Studio Summary */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-sand-primary">Quick Studio Actions</h2>
            <Sparkles className="h-4 w-4 text-gold" />
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button type="button" onClick={() => onNavigateTab('characters')} className={BTN_SECONDARY}>
              Character Designer & Bible
            </button>
            <button type="button" onClick={() => onNavigateTab('costumes')} className={BTN_SECONDARY}>
              Costume Designer
            </button>
            <button type="button" onClick={() => onNavigateTab('architecture')} className={BTN_SECONDARY}>
              Architecture Designer
            </button>
            <button type="button" onClick={() => onNavigateTab('environments')} className={BTN_SECONDARY}>
              Environment Designer
            </button>
            <button type="button" onClick={() => onNavigateTab('styles')} className={BTN_SECONDARY}>
              Visual Styles & Refs ({styles.length})
            </button>
            <button type="button" onClick={() => onNavigateTab('prompts')} className={BTN_PRIMARY}>
              Open Prompt Builder ({prompts.length})
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
          <h2 className="text-base font-semibold text-sand-primary">Visual Style vs. Historical Evidence</h2>
          <p className="text-xs leading-relaxed text-sand-secondary">
            Every profile and prompt separates <span className="text-sand-primary font-medium">Evidence Level</span>{' '}
            (how strongly historical sources support a detail) from{' '}
            <span className="text-sand-primary font-medium">Visual Style</span> (how an external tool renders the
            image). A photorealistic style never makes an artistic reconstruction historically proven.
          </p>
          <div className="flex flex-wrap gap-2 text-[11px] text-sand-secondary">
            <span className="rounded border border-teal/40 bg-[#142220] px-2 py-0.5 text-teal-text">
              {sheets.length} Reusable Character Bibles
            </span>
            <span className="rounded border border-gold/40 bg-[#211d14] px-2 py-0.5 text-gold">
              {styles.length} Editable Style Presets
            </span>
            <span className="rounded border border-border-strong bg-[#12120f] px-2 py-0.5 text-sand-secondary">
              {prompts.length} Saved Visual Prompts
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
