import { useEffect, useMemo, useRef } from 'react';
import { X } from 'lucide-react';
import { computeLineDiff } from '../services/diff';

interface VersionDiffModalProps {
  open: boolean;
  title: string;
  previousLabel: string;
  currentLabel: string;
  previousText: string;
  currentText: string;
  onClose: () => void;
}

export function VersionDiffModal({
  open,
  title,
  previousLabel,
  currentLabel,
  previousText,
  currentText,
  onClose,
}: VersionDiffModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const diff = useMemo(
    () => (open ? computeLineDiff(previousText, currentText) : null),
    [open, previousText, currentText]
  );

  if (!open || !diff) return null;

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="fixed inset-0 z-50 m-auto w-[min(94vw,860px)] rounded-lg border border-border-strong bg-surface p-0 text-sand-primary shadow-2xl backdrop:bg-black/75"
      aria-labelledby="diff-dialog-title"
    >
      <div className="flex items-start justify-between gap-4 border-b border-border-subtle px-5 py-4">
        <div>
          <h3 id="diff-dialog-title" className="text-base font-semibold text-sand-primary">
            {title}
          </h3>
          <p className="mt-0.5 text-xs text-sand-muted tabular-nums">
            {previousLabel} → {currentLabel} ·{' '}
            <span className="text-teal-text">+{diff.added} added</span> ·{' '}
            <span className="text-danger">-{diff.removed} removed</span> ·{' '}
            <span>{diff.unchanged} unchanged</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close diff viewer"
          className="rounded p-1 text-sand-muted transition-colors hover:bg-surface-hover hover:text-sand-primary"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="studio-scroll max-h-[65vh] overflow-auto bg-[#0d0d0b] p-3 font-mono text-xs leading-relaxed">
        {diff.lines.map((line, index) => (
          <div
            key={`${index}-${line.type}`}
            className={`flex gap-3 whitespace-pre-wrap px-2 py-0.5 ${
              line.type === 'added'
                ? 'bg-teal-soft text-teal-text'
                : line.type === 'removed'
                  ? 'bg-danger-soft text-danger'
                  : 'text-sand-secondary'
            }`}
          >
            <span className="w-7 shrink-0 select-none text-right text-sand-muted tabular-nums">
              {line.oldLine ?? ''}
            </span>
            <span className="w-7 shrink-0 select-none text-right text-sand-muted tabular-nums">
              {line.newLine ?? ''}
            </span>
            <span className="w-3 shrink-0 select-none">
              {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '}
            </span>
            <span className="min-w-0 flex-1 break-words">{line.text || ' '}</span>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-end border-t border-border-subtle px-5 py-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-border-strong px-4 py-1.5 text-xs font-medium text-sand-primary hover:bg-surface-hover"
        >
          Close
        </button>
      </div>
    </dialog>
  );
}
