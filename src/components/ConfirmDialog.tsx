import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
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

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      className="fixed inset-0 z-50 m-auto w-[min(92vw,440px)] rounded-lg border border-border-strong bg-surface p-0 text-sand-primary shadow-2xl backdrop:bg-black/75"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="flex items-start justify-between gap-4 border-b border-border-subtle px-5 py-4">
        <h3 id="confirm-dialog-title" className="text-base font-semibold text-sand-primary">
          {title}
        </h3>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close confirmation dialog"
          className="rounded p-1 text-sand-muted transition-colors hover:bg-surface-hover hover:text-sand-primary"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="px-5 py-4">
        <p className="text-sm leading-relaxed text-sand-secondary">{description}</p>
      </div>
      <div className="flex items-center justify-end gap-2.5 border-t border-border-subtle px-5 py-3.5">
        <button
          type="button"
          onClick={onCancel}
          className="whitespace-nowrap shrink-0 rounded-md border border-border-strong px-4 py-2 text-xs font-medium text-sand-secondary transition-colors hover:bg-surface-hover hover:text-sand-primary"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`whitespace-nowrap shrink-0 rounded-md px-4 py-2 text-xs font-semibold transition-colors ${
            destructive
              ? 'bg-danger text-white hover:opacity-90'
              : 'bg-gold text-[#14130f] hover:bg-gold-hover'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
