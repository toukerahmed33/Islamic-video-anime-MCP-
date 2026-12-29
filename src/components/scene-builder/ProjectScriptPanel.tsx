import { useRef, useState } from 'react';
import { FileText, Plus, Save, Sparkles, Trash2, Upload } from 'lucide-react';
import { db } from '../../db/database';
import {
  ASPECT_RATIOS,
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
  type AspectRatio,
  type ProductionProjectCategory,
  type ProductionProjectRecord,
  type ProductionProjectStatus,
  type ScriptChapter,
  type ScriptRecord,
} from '../../types/models';
import { productionProjectSchema, scriptRecordSchema } from '../../validators/schemas';
import { analyzeScriptRuleBased, formatDurationMmSs } from '../../services/sceneBuilder';
import { ConfirmDialog } from '../ConfirmDialog';
import {
  BTN_DANGER,
  BTN_PRIMARY,
  BTN_SECONDARY,
  INPUT_CLASS,
  LABEL_CLASS,
  SafeguardBanner,
  TEXTAREA_CLASS,
} from '../visual/shared';

interface ProjectScriptPanelProps {
  projects: ProductionProjectRecord[];
  activeProject: ProductionProjectRecord | null;
  scripts: ScriptRecord[];
  onSelectProject: (id: string) => void;
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

function makeEmptyProject(): ProductionProjectRecord {
  const now = new Date().toISOString();
  return {
    id: `proj-${crypto.randomUUID().slice(0, 8)}`,
    title: '',
    description: '',
    category: 'Historical documentary',
    historicalPeriod: 'Abbasid Caliphate',
    region: '',
    language: 'English',
    targetAudience: '',
    visualStyle: '2.5D illustrated environment',
    aspectRatio: '16:9',
    targetDurationSec: 120,
    frameRate: '24 fps',
    resolutionTarget: '3840x2160 (4K)',
    status: 'Concept',
    createdAt: now,
    updatedAt: now,
  };
}

function makeEmptyScript(projectId: string): ScriptRecord {
  const now = new Date().toISOString();
  return {
    id: `script-${crypto.randomUUID().slice(0, 8)}`,
    projectId,
    title: 'Main Script Draft',
    originalContent: '',
    sourceFormat: 'manual',
    chapters: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function ProjectScriptPanel({
  projects,
  activeProject,
  scripts,
  onSelectProject,
  onDataChanged,
  notify,
}: ProjectScriptPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [projDraft, setProjDraft] = useState<ProductionProjectRecord>(() =>
    activeProject ? structuredClone(activeProject) : makeEmptyProject()
  );
  const [isNewProj, setIsNewProj] = useState(!activeProject);
  const [deleteProjTarget, setDeleteProjTarget] = useState<ProductionProjectRecord | null>(null);

  const projectScripts = scripts.filter((s) => s.projectId === (activeProject?.id ?? ''));
  const [scriptDraft, setScriptDraft] = useState<ScriptRecord>(() =>
    projectScripts[0] ? structuredClone(projectScripts[0]) : makeEmptyScript(activeProject?.id ?? '')
  );
  const [analysisWarnings, setAnalysisWarnings] = useState<string[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  const syncProjectSelection = (p: ProductionProjectRecord) => {
    onSelectProject(p.id);
    setProjDraft(structuredClone(p));
    setIsNewProj(false);
    setErrors([]);
    const match = scripts.find((s) => s.projectId === p.id);
    setScriptDraft(match ? structuredClone(match) : makeEmptyScript(p.id));
    setAnalysisWarnings([]);
  };

  const handleSaveProject = async () => {
    const candidate: ProductionProjectRecord = { ...projDraft, updatedAt: new Date().toISOString() };
    const parsed = productionProjectSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
      return;
    }
    await db.productionProjects.put(parsed.data);
    setErrors([]);
    setIsNewProj(false);
    setProjDraft(parsed.data);
    onSelectProject(parsed.data.id);
    if (scriptDraft.projectId !== parsed.data.id) {
      setScriptDraft(makeEmptyScript(parsed.data.id));
    }
    onDataChanged();
    notify('success', `Saved project "${parsed.data.title}".`);
  };

  const handleDeleteProject = async () => {
    if (!deleteProjTarget) return;
    const pid = deleteProjTarget.id;
    await db.transaction(
      'rw',
      [
        db.productionProjects,
        db.scripts,
        db.productionScenes,
        db.shots,
        db.storyboardPanels,
        db.dialogueTracks,
        db.narrationTracks,
        db.sceneContinuity,
        db.productionExports,
      ],
      async () => {
        await db.productionProjects.delete(pid);
        await db.scripts.where('projectId').equals(pid).delete();
        await db.productionScenes.where('projectId').equals(pid).delete();
        await db.shots.where('projectId').equals(pid).delete();
        await db.storyboardPanels.where('projectId').equals(pid).delete();
        await db.dialogueTracks.where('projectId').equals(pid).delete();
        await db.narrationTracks.where('projectId').equals(pid).delete();
        await db.sceneContinuity.where('projectId').equals(pid).delete();
        await db.productionExports.where('projectId').equals(pid).delete();
      }
    );
    setDeleteProjTarget(null);
    onDataChanged();
    const rest = projects.filter((p) => p.id !== pid);
    if (rest[0]) syncProjectSelection(rest[0]);
    else {
      setProjDraft(makeEmptyProject());
      setIsNewProj(true);
    }
    notify('success', `Deleted project "${deleteProjTarget.title}".`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const fmt = file.name.toLowerCase().endsWith('.md') ? 'markdown' : 'txt';
    setScriptDraft({
      ...scriptDraft,
      title: scriptDraft.title || file.name.replace(/\.(md|txt)$/i, ''),
      originalContent: text,
      sourceFormat: fmt,
    });
    notify('info', `Imported "${file.name}". Original script preserved verbatim.`);
  };

  const handleAnalyzeScript = () => {
    const result = analyzeScriptRuleBased(scriptDraft.originalContent);
    setScriptDraft({ ...scriptDraft, analysisReview: result.analysis });
    setAnalysisWarnings(result.warnings);
    if (result.safeguard.blocked) {
      notify('error', 'Script contains blocked Prophet Muhammad ﷺ depiction request.');
    } else {
      notify('success', 'Rule-based analysis complete (no AI model used). Review extracted elements below.');
    }
  };

  const handleSaveScript = async () => {
    if (!activeProject && isNewProj) {
      notify('info', 'Save the production project first.');
      return;
    }
    const candidate: ScriptRecord = {
      ...scriptDraft,
      projectId: projDraft.id,
      updatedAt: new Date().toISOString(),
    };
    const parsed = scriptRecordSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `script.${i.path.join('.')}: ${i.message}`));
      return;
    }
    await db.scripts.put(parsed.data);
    setErrors([]);
    setScriptDraft(parsed.data);
    onDataChanged();
    notify('success', `Saved script "${parsed.data.title}".`);
  };

  const addChapter = () => {
    const ch: ScriptChapter = {
      id: `ch-${crypto.randomUUID().slice(0, 6)}`,
      title: `Chapter ${scriptDraft.chapters.length + 1}`,
      narration: '',
      dialogue: '',
      sceneDescriptions: '',
    };
    setScriptDraft({ ...scriptDraft, chapters: [...scriptDraft.chapters, ch] });
  };

  const updateChapter = (id: string, patch: Partial<ScriptChapter>) => {
    setScriptDraft({
      ...scriptDraft,
      chapters: scriptDraft.chapters.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const liveSafeguard = analyzeScriptRuleBased(scriptDraft.originalContent).safeguard;

  return (
    <div className="space-y-6">
      {errors.length > 0 && (
        <div className="rounded-md border border-danger/50 bg-danger-soft p-3 text-xs text-danger space-y-1">
          {errors.map((e, i) => <div key={i}>{e}</div>)}
        </div>
      )}

      {/* Project Selector + Form */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[250px_1fr]">
        <div className="rounded-lg border border-border-subtle bg-surface p-3 space-y-3 h-fit">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-sand-primary">Projects ({projects.length})</h2>
            <button
              type="button"
              onClick={() => {
                setProjDraft(makeEmptyProject());
                setIsNewProj(true);
                setErrors([]);
              }}
              className={BTN_SECONDARY}
            >
              <Plus className="h-3.5 w-3.5" />
              New
            </button>
          </div>
          <div className="space-y-1.5 max-h-[55vh] overflow-y-auto studio-scroll">
            {projects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => syncProjectSelection(p)}
                className={`w-full rounded-md border px-3 py-2 text-left transition-colors ${
                  !isNewProj && projDraft.id === p.id
                    ? 'border-gold/60 bg-gold-soft'
                    : 'border-border-subtle bg-[#12120f] hover:bg-surface-hover'
                }`}
              >
                <div className="text-xs font-medium text-sand-primary truncate">{p.title}</div>
                <div className="mt-0.5 flex items-center justify-between text-[11px] text-sand-muted">
                  <span className="truncate">{p.status}</span>
                  <span className="font-mono">{p.aspectRatio}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
            <h2 className="text-lg font-semibold text-sand-primary">
              {isNewProj ? 'Create Video Production Project' : projDraft.title}
            </h2>
            {!isNewProj && (
              <button type="button" onClick={() => setDeleteProjTarget(projDraft)} className={BTN_DANGER}>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2">
              <label className={LABEL_CLASS}>Project Title</label>
              <input value={projDraft.title} onChange={(e) => setProjDraft({ ...projDraft, title: e.target.value })} className={INPUT_CLASS} placeholder="e.g. Scholars of Cordoba" />
            </div>
            <div>
              <label className={LABEL_CLASS}>Project Status</label>
              <select value={projDraft.status} onChange={(e) => setProjDraft({ ...projDraft, status: e.target.value as ProductionProjectStatus })} className={INPUT_CLASS}>
                {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Project Category</label>
              <select value={projDraft.category} onChange={(e) => setProjDraft({ ...projDraft, category: e.target.value as ProductionProjectCategory })} className={INPUT_CLASS}>
                {PROJECT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Historical Period</label>
              <input value={projDraft.historicalPeriod} onChange={(e) => setProjDraft({ ...projDraft, historicalPeriod: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Region</label>
              <input value={projDraft.region} onChange={(e) => setProjDraft({ ...projDraft, region: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Language</label>
              <input value={projDraft.language} onChange={(e) => setProjDraft({ ...projDraft, language: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Target Audience</label>
              <input value={projDraft.targetAudience} onChange={(e) => setProjDraft({ ...projDraft, targetAudience: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Visual Style</label>
              <input value={projDraft.visualStyle} onChange={(e) => setProjDraft({ ...projDraft, visualStyle: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Aspect Ratio</label>
              <select value={projDraft.aspectRatio} onChange={(e) => setProjDraft({ ...projDraft, aspectRatio: e.target.value as AspectRatio })} className={INPUT_CLASS}>
                {ASPECT_RATIOS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Target Duration (seconds)</label>
              <input
                type="number"
                min={0}
                value={projDraft.targetDurationSec}
                onChange={(e) => setProjDraft({ ...projDraft, targetDurationSec: Number(e.target.value) || 0 })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Frame Rate</label>
              <input value={projDraft.frameRate} onChange={(e) => setProjDraft({ ...projDraft, frameRate: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Resolution Target</label>
              <input value={projDraft.resolutionTarget} onChange={(e) => setProjDraft({ ...projDraft, resolutionTarget: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className={LABEL_CLASS}>Project Description</label>
              <textarea value={projDraft.description} onChange={(e) => setProjDraft({ ...projDraft, description: e.target.value })} className={TEXTAREA_CLASS} />
            </div>
          </div>

          <div className="flex justify-end border-t border-border-subtle pt-3">
            <button type="button" onClick={() => void handleSaveProject()} className={BTN_PRIMARY}>
              <Save className="h-3.5 w-3.5" />
              Save Production Project
            </button>
          </div>
        </div>
      </div>

      {/* Script Importer & Rule-Based Analyzer */}
      <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border-subtle pb-3">
          <div>
            <h2 className="text-lg font-semibold text-sand-primary flex items-center gap-2">
              <FileText className="h-4 w-4 text-gold" />
              Script Importer & Rule-Based Analyzer
            </h2>
            <p className="text-xs text-sand-muted">
              Original script text is preserved verbatim. Analysis is deterministic and rule-based (no AI model connected).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input ref={fileRef} type="file" accept=".md,.txt,text/markdown,text/plain" onChange={(e) => void handleImportFile(e)} className="hidden" />
            <button type="button" onClick={() => fileRef.current?.click()} className={BTN_SECONDARY}>
              <Upload className="h-3.5 w-3.5" />
              Import MD/TXT
            </button>
            <button type="button" onClick={handleAnalyzeScript} className={BTN_SECONDARY}>
              <Sparkles className="h-3.5 w-3.5 text-gold" />
              Analyze Script
            </button>
            <button type="button" onClick={() => void handleSaveScript()} className={BTN_PRIMARY}>
              <Save className="h-3.5 w-3.5" />
              Save Script
            </button>
          </div>
        </div>

        <SafeguardBanner result={liveSafeguard} />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>Script Title</label>
            <input value={scriptDraft.title} onChange={(e) => setScriptDraft({ ...scriptDraft, title: e.target.value })} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Source Format</label>
            <input value={scriptDraft.sourceFormat} readOnly className={`${INPUT_CLASS} opacity-75 font-mono`} />
          </div>
        </div>

        <div>
          <label className={LABEL_CLASS}>Original Script (Preserved Verbatim — write, paste, or import MD/TXT)</label>
          <textarea
            value={scriptDraft.originalContent}
            onChange={(e) => setScriptDraft({ ...scriptDraft, originalContent: e.target.value })}
            placeholder={`## Scene 1: Courtyard Morning\nINT. COURTYARD - DAY\nNARRATOR: Opening narration...\nCOPYIST: Dialogue line...`}
            className={`${INPUT_CLASS} min-h-[180px] font-mono text-xs leading-relaxed`}
          />
        </div>

        {analysisWarnings.length > 0 && (
          <div className="rounded-md border border-gold/40 bg-[#1d1911] p-3 text-xs text-sand-secondary space-y-1">
            {analysisWarnings.map((w, i) => <div key={i}>• {w}</div>)}
          </div>
        )}

        {scriptDraft.analysisReview && (
          <div className="rounded-md border border-border-strong bg-[#12120f] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-teal-text">
                Rule-Based Extraction Review (Editable)
              </div>
              <div className="text-[11px] font-mono text-sand-muted">
                Est. {scriptDraft.analysisReview.estimatedSceneCount} scenes · {formatDurationMmSs(scriptDraft.analysisReview.estimatedDurationSec)}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
              <div>
                <label className={LABEL_CLASS}>Characters (comma-separated)</label>
                <input
                  value={scriptDraft.analysisReview.characters.join(', ')}
                  onChange={(e) =>
                    setScriptDraft({
                      ...scriptDraft,
                      analysisReview: {
                        ...scriptDraft.analysisReview!,
                        characters: e.target.value.split(',').map((x) => x.trim()).filter(Boolean),
                      },
                    })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Locations (comma-separated)</label>
                <input
                  value={scriptDraft.analysisReview.locations.join(', ')}
                  onChange={(e) =>
                    setScriptDraft({
                      ...scriptDraft,
                      analysisReview: {
                        ...scriptDraft.analysisReview!,
                        locations: e.target.value.split(',').map((x) => x.trim()).filter(Boolean),
                      },
                    })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Historical Events (comma-separated)</label>
                <input
                  value={scriptDraft.analysisReview.historicalEvents.join(', ')}
                  onChange={(e) =>
                    setScriptDraft({
                      ...scriptDraft,
                      analysisReview: {
                        ...scriptDraft.analysisReview!,
                        historicalEvents: e.target.value.split(',').map((x) => x.trim()).filter(Boolean),
                      },
                    })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </div>
        )}

        {/* Chapters Organization */}
        <div className="space-y-3 border-t border-border-subtle pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gold">
              Organized Chapters ({scriptDraft.chapters.length})
            </h3>
            <button type="button" onClick={addChapter} className={BTN_SECONDARY}>
              <Plus className="h-3.5 w-3.5" />
              Add Chapter
            </button>
          </div>
          {scriptDraft.chapters.map((ch) => (
            <div key={ch.id} className="rounded-md border border-border-subtle bg-[#12120f] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <input value={ch.title} onChange={(e) => updateChapter(ch.id, { title: e.target.value })} className={INPUT_CLASS} />
                <button
                  type="button"
                  onClick={() => setScriptDraft({ ...scriptDraft, chapters: scriptDraft.chapters.filter((x) => x.id !== ch.id) })}
                  className={BTN_DANGER}
                  aria-label="Remove chapter"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div>
                  <label className={LABEL_CLASS}>Narration</label>
                  <textarea value={ch.narration} onChange={(e) => updateChapter(ch.id, { narration: e.target.value })} className={TEXTAREA_CLASS} />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Dialogue</label>
                  <textarea value={ch.dialogue} onChange={(e) => updateChapter(ch.id, { dialogue: e.target.value })} className={TEXTAREA_CLASS} />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Scene Descriptions</label>
                  <textarea value={ch.sceneDescriptions} onChange={(e) => updateChapter(ch.id, { sceneDescriptions: e.target.value })} className={TEXTAREA_CLASS} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteProjTarget)}
        title="Delete Production Project?"
        description={`This deletes "${deleteProjTarget?.title ?? ''}" and all its scenes, shots, storyboard panels, tracks, and continuity records.`}
        confirmLabel="Delete Project"
        destructive
        onConfirm={() => void handleDeleteProject()}
        onCancel={() => setDeleteProjTarget(null)}
      />
    </div>
  );
}
