import { Download, FileArchive, FileSpreadsheet, FileText } from 'lucide-react';
import { db } from '../../db/database';
import type {
  ArchitectureProfileRecord,
  AudioTrackRecord,
  CostumeProfileRecord,
  HistoricalSourceRecord,
  ProductionExportRecord,
  ProductionProjectRecord,
  ProductionSceneRecord,
  SceneContinuityRecord,
  ScriptRecord,
  ShotRecord,
  StoryboardPanelRecord,
  VisualCharacterProfileRecord,
  VisualEnvironmentProfileRecord,
} from '../../types/models';
import {
  evaluateSceneContinuity,
  exportCompleteProductionPackageMarkdown,
  exportSceneBreakdownMarkdown,
  exportShotListCsv,
  exportStoryboardMarkdown,
} from '../../services/sceneBuilder';
import { triggerFileDownload } from '../../services/skillMarkdown';
import { BTN_PRIMARY, BTN_SECONDARY, safeDownloadFilename } from '../visual/shared';

interface ExportPackagePanelProps {
  project: ProductionProjectRecord;
  scripts: ScriptRecord[];
  scenes: ProductionSceneRecord[];
  shots: ShotRecord[];
  panels: StoryboardPanelRecord[];
  tracks: AudioTrackRecord[];
  continuity: SceneContinuityRecord[];
  exportsHistory: ProductionExportRecord[];
  characters: VisualCharacterProfileRecord[];
  costumes: CostumeProfileRecord[];
  architecture: ArchitectureProfileRecord[];
  environments: VisualEnvironmentProfileRecord[];
  sources: HistoricalSourceRecord[];
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function ExportPackagePanel({
  project,
  scripts,
  scenes,
  shots,
  panels,
  tracks,
  continuity,
  exportsHistory,
  characters,
  costumes,
  architecture,
  environments,
  sources,
  onDataChanged,
  notify,
}: ExportPackagePanelProps) {
  const slug = safeDownloadFilename(project.title);
  const stamp = new Date().toISOString().slice(0, 10);

  const recordExport = async (
    exportType: ProductionExportRecord['exportType'],
    filename: string,
    summary: string
  ) => {
    await db.productionExports.put({
      id: `pexp-${crypto.randomUUID().slice(0, 8)}`,
      projectId: project.id,
      exportType,
      filename,
      summary,
      exportedAt: new Date().toISOString(),
    });
    onDataChanged();
  };

  const handleProjectJson = async () => {
    const filename = `${slug}-project-${stamp}.json`;
    const payload = {
      format: 'hiws-production-project',
      exportedAt: new Date().toISOString(),
      notice: 'Pre-production planning package only — no videos or images rendered.',
      project,
      scripts,
      scenes,
      shots,
      storyboardPanels: panels,
      audioTracks: tracks,
      continuity,
    };
    triggerFileDownload(JSON.stringify(payload, null, 2), filename, 'application/json');
    await recordExport('project-json', filename, `${scenes.length} scenes, ${shots.length} shots`);
    notify('success', 'Exported complete project JSON.');
  };

  const handleSceneBreakdownMd = async () => {
    const filename = `${slug}-scene-breakdown-${stamp}.md`;
    triggerFileDownload(exportSceneBreakdownMarkdown(project, scenes, shots), filename, 'text/markdown');
    await recordExport('scene-breakdown-md', filename, `${scenes.length} scenes`);
    notify('success', 'Exported scene breakdown (Markdown).');
  };

  const handleShotListCsv = async () => {
    const filename = `${slug}-shot-list-${stamp}.csv`;
    triggerFileDownload(exportShotListCsv(scenes, shots), filename, 'text/csv');
    await recordExport('shot-list-csv', filename, `${shots.length} shots (formula-safe CSV)`);
    notify('success', 'Exported shot list (CSV).');
  };

  const handleStoryboardMd = async () => {
    const filename = `${slug}-storyboard-${stamp}.md`;
    triggerFileDownload(exportStoryboardMarkdown(project, panels), filename, 'text/markdown');
    await recordExport('storyboard-doc', filename, `${panels.length} storyboard panels`);
    notify('success', 'Exported storyboard document (Markdown).');
  };

  const handleScenePromptsMd = async () => {
    const filename = `${slug}-scene-prompts-${stamp}.md`;
    const md = [
      `# Individual Scene & Shot Prompts: ${project.title}`,
      '',
      ...shots.map(
        (sh) =>
          `## ${sh.shotCode} (${sh.shotType}, ${sh.durationSec}s)\n\n${sh.visualPrompt || '_No visual prompt generated yet._'}\n`
      ),
    ].join('\n');
    triggerFileDownload(md, filename, 'text/markdown');
    await recordExport('scene-prompt-md', filename, `${shots.filter((s) => s.visualPrompt).length} prompts`);
    notify('success', 'Exported individual scene prompts.');
  };

  const handleReferencesMd = async () => {
    const filename = `${slug}-references-${stamp}.md`;
    const usedCharIds = new Set(scenes.flatMap((s) => s.linkedCharacterIds));
    const usedEnvIds = new Set(scenes.flatMap((s) => s.linkedEnvironmentIds));
    const usedCostIds = new Set(scenes.flatMap((s) => s.linkedCostumeIds));
    const usedArchIds = new Set(scenes.flatMap((s) => s.linkedArchitectureIds));
    const usedSrcIds = new Set(scenes.flatMap((s) => s.linkedKnowledgeSourceIds));
    const md = [
      `# Character, Environment & Source References: ${project.title}`,
      '',
      '## Characters',
      ...characters.filter((c) => usedCharIds.has(c.id)).map((c) => `- **${c.name}** (\`${c.characterCode}\`) — ${c.periodLabel}, ${c.region}`),
      '',
      '## Costumes',
      ...costumes.filter((c) => usedCostIds.has(c.id)).map((c) => `- **${c.name}** — ${c.material}`),
      '',
      '## Architecture',
      ...architecture.filter((a) => usedArchIds.has(a.id)).map((a) => `- **${a.name}** (${a.buildingType})`),
      '',
      '## Environments',
      ...environments.filter((e) => usedEnvIds.has(e.id)).map((e) => `- **${e.name}** (${e.environmentKind})`),
      '',
      '## Historical Knowledge Sources',
      ...sources.filter((s) => usedSrcIds.has(s.id)).map((s) => `- **${s.title}** (${s.period})`),
    ].join('\n');
    triggerFileDownload(md, filename, 'text/markdown');
    await recordExport('references-md', filename, `${usedCharIds.size} chars, ${usedEnvIds.size} envs`);
    notify('success', 'Exported character & environment references.');
  };

  const handleCompletePackageMd = async () => {
    const filename = `${slug}-complete-package-${stamp}.md`;
    const continuityWarnings = evaluateSceneContinuity({
      projectPeriod: project.historicalPeriod,
      scenes,
      shots,
      continuityRecords: continuity,
      characters,
      costumes,
      architecture,
      environments,
      sources,
    });
    const md = exportCompleteProductionPackageMarkdown({
      project,
      scenes,
      shots,
      panels,
      tracks,
      continuityWarnings,
    });
    triggerFileDownload(md, filename, 'text/markdown');
    await recordExport('complete-package-md', filename, `Full pre-production Markdown package`);
    notify('success', 'Exported complete production package.');
  };

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-sand-primary">Export Production Package</h2>
          <p className="text-xs text-sand-muted">
            Reliable client-side exports logged to IndexedDB history. Shot list CSV neutralizes spreadsheet formula injection.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <button type="button" onClick={() => void handleProjectJson()} className={BTN_SECONDARY}>
            <Download className="h-3.5 w-3.5 text-gold" />
            Complete Project JSON
          </button>
          <button type="button" onClick={() => void handleSceneBreakdownMd()} className={BTN_SECONDARY}>
            <FileText className="h-3.5 w-3.5 text-gold" />
            Scene Breakdown (MD)
          </button>
          <button type="button" onClick={() => void handleShotListCsv()} className={BTN_SECONDARY}>
            <FileSpreadsheet className="h-3.5 w-3.5 text-teal-text" />
            Shot List (CSV)
          </button>
          <button type="button" onClick={() => void handleStoryboardMd()} className={BTN_SECONDARY}>
            <FileText className="h-3.5 w-3.5 text-teal-text" />
            Storyboard Document (MD)
          </button>
          <button type="button" onClick={() => void handleScenePromptsMd()} className={BTN_SECONDARY}>
            <FileText className="h-3.5 w-3.5 text-gold" />
            Individual Scene Prompts
          </button>
          <button type="button" onClick={() => void handleReferencesMd()} className={BTN_SECONDARY}>
            <FileText className="h-3.5 w-3.5 text-sand-secondary" />
            Character & Env References
          </button>
        </div>

        <div className="pt-2 border-t border-border-subtle">
          <button type="button" onClick={() => void handleCompletePackageMd()} className={BTN_PRIMARY}>
            <FileArchive className="h-4 w-4" />
            Export Complete Production Package (MD)
          </button>
        </div>
      </div>

      {/* Export History Log */}
      <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3">
        <h3 className="text-sm font-semibold text-sand-primary">
          Export History ({exportsHistory.length})
        </h3>
        {exportsHistory.length === 0 ? (
          <p className="text-xs text-sand-muted">No exports recorded yet for this project.</p>
        ) : (
          <div className="space-y-1.5">
            {exportsHistory.map((ex) => (
              <div key={ex.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-border-subtle bg-[#12120f] px-3 py-2 text-xs">
                <span className="font-mono text-sand-primary truncate">{ex.filename}</span>
                <span className="text-sand-muted">{ex.summary} · {ex.exportedAt.slice(0, 10)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
