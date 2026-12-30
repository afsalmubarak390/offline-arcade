import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger';
  requireSecondStep?: boolean;
  secondStepTitle?: string;
  secondStepDescription?: string;
  secondStepConfirmLabel?: string;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'default',
  requireSecondStep = false,
  secondStepTitle = 'Final Confirmation',
  secondStepDescription = 'This action cannot be undone. Are you completely sure?',
  secondStepConfirmLabel = 'Delete Everything',
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [busy, setBusy] = useState(false);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);

  // Reset confirmation step whenever modal opens/closes
  useEffect(() => {
    if (open) {
      setStep(1);
      setBusy(false);
    }
  }, [open]);

  // Focus the safe Cancel button when entering step 2
  useEffect(() => {
    if (open && step === 2) {
      cancelBtnRef.current?.focus();
    }
  }, [open, step]);

  // Escape key cancels safely
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  const isDanger = tone === 'danger';
  const activeTitle = step === 2 ? secondStepTitle : title;
  const activeDescription = step === 2 ? secondStepDescription : description;
  const activeConfirmLabel = step === 2 ? secondStepConfirmLabel : confirmLabel;

  const handlePrimaryClick = async () => {
    if (busy) return;
    if (requireSecondStep && step === 1) {
      setStep(2);
      return;
    }
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };

  const modal = (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm oa-fade-in"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="oa-confirm-modal-title"
      aria-describedby="oa-confirm-modal-desc"
      onClick={onCancel}
    >
      <div
        className="oa-pop-in oa-pop-shadow w-full max-w-sm rounded-3xl border border-border bg-secondary p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {isDanger && (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-danger/15 text-danger">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
            )}
            <h2 id="oa-confirm-modal-title" className="text-base font-bold text-ink">
              {activeTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-elevated hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p id="oa-confirm-modal-desc" className="text-sm leading-relaxed text-muted">
          {activeDescription}
        </p>

        {requireSecondStep && (
          <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
            <span className={`h-1.5 flex-1 rounded-full ${step >= 1 ? 'bg-danger' : 'bg-elevated'}`} />
            <span className={`h-1.5 flex-1 rounded-full ${step >= 2 ? 'bg-danger' : 'bg-elevated'}`} />
          </div>
        )}

        <div className="mt-5 flex items-center gap-2.5">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="flex-1 rounded-2xl border border-border bg-elevated px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => void handlePrimaryClick()}
            disabled={busy}
            data-testid="confirm-modal-primary"
            className={`flex-1 rounded-2xl px-4 py-2.5 text-sm font-bold text-white transition-transform active:scale-[0.98] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 ${
              isDanger
                ? 'bg-danger hover:bg-danger/90 focus-visible:ring-danger'
                : 'bg-accent hover:bg-accent/90 focus-visible:ring-accent'
            }`}
          >
            {busy ? 'Working…' : activeConfirmLabel}
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return modal;
  return createPortal(modal, document.body);
}
