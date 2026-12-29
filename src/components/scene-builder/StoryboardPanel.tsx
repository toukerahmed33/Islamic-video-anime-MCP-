import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Copy, Download, Film, Plus, Printer, Save, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import type {
  ProductionProjectRecord,
  ProductionSceneRecord,
  ShotRecord,
  StoryboardPanelRecord,
} from '../../types/models';
import { storyboardPanelSchema } from '../../validators/schemas';
import { exportStoryboardMarkdown } from '../../services/sceneBuilder';
import { triggerFileDownload } from '../../services/skillMarkdown';
import { ConfirmDialog } from '../ConfirmDialog';
import {
  BTN_DANGER,
  BTN_PRIMARY,
  BTN_SECONDARY,
  INPUT_CLASS,
  LABEL_CLASS,
  TEXTAREA_CLASS,
  safeDownloadFilename,
} from '../visual/shared';

interface StoryboardPanelProps {
  project: ProductionProjectRecord;
  scenes: ProductionSceneRecord[];
  shots: ShotRecord[];
  panels: StoryboardPanelRecord[];
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

function makeEmptyPanel(projectId: string, scene: ProductionSceneRecord | undefined, nextOrder: number): StoryboardPanelRecord {
  const now = new Date().toISOString();
  return {
    id: `panel-${crypto.randomUUID().slice(0, 8)}`,
    projectId,
    sceneId: scene?.id ?? '',
    panelOrder: nextOrder,
    sceneNumberLabel: String(scene?.sceneNumber ?? nextOrder),
    shotNumberLabel: '1A',
    frameDescription: '',
    composition: '',
    characterPosition: '',
    cameraAngle: 'Eye-level',
    movementNotes: '→ Static frame',
    lighting: scene?.lightingSummary ?? '',
    dialogue: '',
    durationSec: 6,
    createdAt: now,
    updatedAt: now,
  };
}

export function StoryboardPanel({
  project,
  scenes,
  shots,
  panels,
  onDataChanged,
  notify,
}: StoryboardPanelProps) {
  const sortedPanels = useMemo(() => [...panels].sort((a, b) => a.panelOrder - b.panelOrder), [panels]);
  const [editing, setEditing] = useState<StoryboardPanelRecord | null>(
    sortedPanels[0] ? structuredClone(sortedPanels[0]) : null
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<StoryboardPanelRecord | null>(null);

  const handleAdd = () => {
    setEditing(makeEmptyPanel(project.id, scenes[0], sortedPanels.length + 1));
    setErrors([]);
  };

  const handleSave = async () => {
    if (!editing) return;
    if (!editing.sceneId && scenes[0]) {
      editing.sceneId = scenes[0].id;
    }
    const candidate: StoryboardPanelRecord = { ...editing, updatedAt: new Date().toISOString() };
    const parsed = storyboardPanelSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
      return;
    }
    await db.storyboardPanels.put(parsed.data);
    setErrors([]);
    setEditing(parsed.data);
    onDataChanged();
    notify('success', `Saved storyboard panel #${parsed.data.panelOrder}.`);
  };

  const handleDuplicate = async (p: StoryboardPanelRecord) => {
    const now = new Date().toISOString();
    const dup: StoryboardPanelRecord = {
      ...structuredClone(p),
      id: `panel-${crypto.randomUUID().slice(0, 8)}`,
      panelOrder: sortedPanels.length + 1,
      createdAt: now,
      updatedAt: now,
    };
    await db.storyboardPanels.put(dup);
    onDataChanged();
    setEditing(dup);
    notify('success', 'Duplicated storyboard panel.');
  };

  const handleMove = async (p: StoryboardPanelRecord, dir: -1 | 1) => {
    const idx = sortedPanels.findIndex((x) => x.id === p.id);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= sortedPanels.length) return;
    const copy = [...sortedPanels];
    [copy[idx], copy[targetIdx]] = [copy[targetIdx], copy[idx]];
    const updates = copy.map((item, i) => ({
      ...item,
      panelOrder: i + 1,
      updatedAt: new Date().toISOString(),
    }));
    await db.storyboardPanels.bulkPut(updates);
    onDataChanged();
    notify('success', 'Reordered storyboard panels.');
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await db.storyboardPanels.delete(deleteTarget.id);
    setDeleteTarget(null);
    if (editing?.id === deleteTarget.id) setEditing(null);
    onDataChanged();
    notify('success', 'Deleted storyboard panel.');
  };

  const handleLinkShot = (shotId: string) => {
    if (!editing) return;
    const sh = shots.find((s) => s.id === shotId);
    if (!sh) {
      setEditing({ ...editing, shotId: undefined });
      return;
    }
    const sc = scenes.find((x) => x.id === sh.sceneId);
    setEditing({
      ...editing,
      shotId: sh.id,
      sceneId: sh.sceneId,
      sceneNumberLabel: String(sc?.sceneNumber ?? editing.sceneNumberLabel),
      shotNumberLabel: sh.shotCode,
      cameraAngle: sh.cameraAngle || editing.cameraAngle,
      movementNotes: `${sh.cameraMovement} (${sh.transition})`,
      lighting: sh.lighting || editing.lighting,
      composition: sh.composition || editing.composition,
      dialogue: sh.dialogueOrNarration || editing.dialogue,
      durationSec: sh.durationSec || editing.durationSec,
    });
  };

  const handleExportMd = () => {
    const md = exportStoryboardMarkdown(project, sortedPanels);
    triggerFileDownload(md, `storyboard-${safeDownloadFilename(project.title)}.md`, 'text/markdown');
    notify('success', 'Exported storyboard document (Markdown).');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-sand-primary">
            Storyboard Workspace ({sortedPanels.length} panels)
          </h2>
          <p className="text-xs text-sand-muted">
            Editable text frame placeholders (image generation is not performed in-app; no fake images shown).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleAdd} className={BTN_PRIMARY}>
            <Plus className="h-3.5 w-3.5" />
            Add Panel
          </button>
          <button type="button" onClick={handleExportMd} className={BTN_SECONDARY}>
            <Download className="h-3.5 w-3.5" />
            Export MD
          </button>
          <button type="button" onClick={() => window.print()} className={BTN_SECONDARY}>
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* Storyboard Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {sortedPanels.map((p, idx) => (
          <div
            key={p.id}
            className={`rounded-lg border p-3 space-y-2.5 transition-colors bg-surface ${
              editing?.id === p.id ? 'border-gold/70' : 'border-border-subtle'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-mono text-sand-muted">
              <span className="text-gold font-semibold">
                #{p.panelOrder} · SC {p.sceneNumberLabel} / SH {p.shotNumberLabel}
              </span>
              <span>{p.durationSec}s</span>
            </div>

            {/* Honest editable frame placeholder */}
            <button
              type="button"
              onClick={() => setEditing(structuredClone(p))}
              className="w-full aspect-video rounded border border-dashed border-border-strong bg-[#11110e] p-3 text-left flex flex-col justify-between hover:border-gold/50 transition-colors"
            >
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-sand-muted">
                <Film className="h-3 w-3 text-gold" />
                Frame Placeholder ({project.aspectRatio})
              </div>
              <div className="text-xs text-sand-primary line-clamp-3 leading-relaxed">
                {p.frameDescription || 'Click to add frame description, framing, and blocking notes.'}
              </div>
              <div className="text-[11px] text-teal-text truncate">
                {p.movementNotes || 'No movement arrow note'}
              </div>
            </button>

            <div className="text-[11px] text-sand-secondary space-y-0.5">
              <div className="truncate"><span className="text-sand-muted">Angle:</span> {p.cameraAngle || '—'}</div>
              <div className="truncate"><span className="text-sand-muted">Lighting:</span> {p.lighting || '—'}</div>
              {p.dialogue && <div className="truncate"><span className="text-sand-muted">Cue:</span> {p.dialogue}</div>}
            </div>

            <div className="flex items-center justify-between pt-1 border-t border-border-subtle">
              <div className="flex gap-1">
                <button type="button" disabled={idx === 0} onClick={() => void handleMove(p, -1)} className="rounded border border-border-subtle p-1 text-sand-muted hover:text-sand-primary disabled:opacity-30" aria-label="Move panel left">
                  <ArrowLeft className="h-3 w-3" />
                </button>
                <button type="button" disabled={idx === sortedPanels.length - 1} onClick={() => void handleMove(p, 1)} className="rounded border border-border-subtle p-1 text-sand-muted hover:text-sand-primary disabled:opacity-30" aria-label="Move panel right">
                  <ArrowRight className="h-3 w-3" />
                </button>
                <button type="button" onClick={() => void handleDuplicate(p)} className="rounded border border-border-subtle p-1 text-sand-muted hover:text-sand-primary" aria-label="Duplicate panel">
                  <Copy className="h-3 w-3" />
                </button>
              </div>
              <div className="flex gap-1">
                <button type="button" onClick={() => setEditing(structuredClone(p))} className="rounded border border-border-strong px-2 py-1 text-[11px] text-sand-primary hover:bg-surface-hover">
                  Edit
                </button>
                <button type="button" onClick={() => setDeleteTarget(p)} className="rounded border border-danger/40 p-1 text-danger hover:bg-danger-soft" aria-label="Delete panel">
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Selected Panel Editor */}
      {editing && (
        <div className="rounded-lg border border-gold/40 bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border-subtle pb-3">
            <h3 className="text-base font-semibold text-sand-primary">
              Edit Storyboard Panel #{editing.panelOrder}
            </h3>
            <button type="button" onClick={() => setEditing(null)} className={BTN_SECONDARY}>Close</button>
          </div>

          {errors.length > 0 && (
            <div className="rounded-md border border-danger/50 bg-danger-soft p-3 text-xs text-danger space-y-1">
              {errors.map((e, i) => <div key={i}>{e}</div>)}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className={LABEL_CLASS}>Link to Shot (Optional)</label>
              <select value={editing.shotId ?? ''} onChange={(e) => handleLinkShot(e.target.value)} className={INPUT_CLASS}>
                <option value="">Unlinked panel</option>
                {shots.map((sh) => (
                  <option key={sh.id} value={sh.id}>{sh.shotCode} — {sh.shotType}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Scene #</label>
              <input value={editing.sceneNumberLabel} onChange={(e) => setEditing({ ...editing, sceneNumberLabel: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Shot #</label>
              <input value={editing.shotNumberLabel} onChange={(e) => setEditing({ ...editing, shotNumberLabel: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Duration (sec)</label>
              <input type="number" min={0} value={editing.durationSec} onChange={(e) => setEditing({ ...editing, durationSec: Number(e.target.value) || 0 })} className={INPUT_CLASS} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Frame Description</label>
              <textarea value={editing.frameDescription} onChange={(e) => setEditing({ ...editing, frameDescription: e.target.value })} className={TEXTAREA_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Composition</label>
              <textarea value={editing.composition} onChange={(e) => setEditing({ ...editing, composition: e.target.value })} className={TEXTAREA_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Character Position / Blocking</label>
              <input value={editing.characterPosition} onChange={(e) => setEditing({ ...editing, characterPosition: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Camera Angle</label>
              <input value={editing.cameraAngle} onChange={(e) => setEditing({ ...editing, cameraAngle: e.target.value })} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Movement Arrows / Notes</label>
              <input value={editing.movementNotes} onChange={(e) => setEditing({ ...editing, movementNotes: e.target.value })} placeholder="e.g. → Pan right, ↗ Slow dolly in" className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Lighting</label>
              <input value={editing.lighting} onChange={(e) => setEditing({ ...editing, lighting: e.target.value })} className={INPUT_CLASS} />
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Dialogue / Narration Cue</label>
            <input value={editing.dialogue} onChange={(e) => setEditing({ ...editing, dialogue: e.target.value })} className={INPUT_CLASS} />
          </div>

          <div className="flex justify-end border-t border-border-subtle pt-3">
            <button type="button" onClick={() => void handleSave()} className={BTN_PRIMARY}>
              <Save className="h-3.5 w-3.5" />
              Save Panel
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Storyboard Panel?"
        description={`Delete panel #${deleteTarget?.panelOrder ?? ''}?`}
        confirmLabel="Delete Panel"
        destructive
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
