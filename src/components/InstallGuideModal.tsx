import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Download, MoreVertical, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { useApp } from '@/core/context/AppContext';

interface InstallGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function InstallGuideModal({ open, onClose }: InstallGuideModalProps) {
  const { offline, promptInstall, pushToast } = useApp();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleInstallClick = async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') {
      pushToast('OFFLINE ARCADE installed!', 'success');
      onClose();
    } else if (outcome === 'dismissed') {
      pushToast('Install prompt dismissed.', 'info');
    } else {
      pushToast('Use the browser menu steps below to install.', 'info');
    }
  };

  const modal = (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm oa-fade-in sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="oa-install-modal-title"
      onClick={onClose}
    >
      <div
        className="oa-slide-up oa-pop-shadow w-full max-w-md rounded-t-3xl border border-border bg-secondary p-5 pb-safe sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-accent">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="oa-install-modal-title" className="text-base font-bold text-ink">
                Install OFFLINE ARCADE
              </h2>
              <p className="text-xs text-muted">
                Launch fullscreen from your home screen with zero Wi-Fi.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install instructions"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-elevated hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {offline.isStandalone && (
          <div className="mb-4 rounded-2xl border border-success/30 bg-success/10 px-3.5 py-2.5 text-xs font-semibold text-success">
            You’re already running OFFLINE ARCADE as an installed app.
          </div>
        )}

        {offline.canInstall && !offline.isStandalone && (
          <button
            type="button"
            onClick={() => void handleInstallClick()}
            className="mb-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-3 text-sm font-bold text-white transition-transform hover:opacity-95 active:scale-[0.98]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Install App Now</span>
          </button>
        )}

        <div className="space-y-3">
          <div className="rounded-2xl border border-border bg-card p-3.5">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-accent-cyan">
              Android (Chrome / Edge)
            </h3>
            <ol className="space-y-1.5 text-xs leading-relaxed text-ink/90">
              <li className="flex items-start gap-2">
                <span className="mt-0.5 font-bold text-muted">1.</span>
                <span>
                  Tap the browser menu icon{' '}
                  <MoreVertical className="inline h-3.5 w-3.5 text-muted" aria-hidden="true" /> in the
                  top-right corner.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 font-bold text-muted">2.</span>
                <span>
                  Select <strong className="font-semibold">Install app</strong> or{' '}
                  <strong className="font-semibold">Add to Home screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 font-bold text-muted">3.</span>
                <span>Confirm to add the icon and open in standalone airplane-ready mode.</span>
              </li>
            </ol>
          </div>

          <div className="rounded-2xl border border-border bg-card p-3.5">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-accent">
              iPhone &amp; iPad (Safari)
            </h3>
            <ol className="space-y-1.5 text-xs leading-relaxed text-ink/90">
              <li className="flex items-start gap-2">
                <span className="mt-0.5 font-bold text-muted">1.</span>
                <span>
                  Tap the <strong className="font-semibold">Share</strong> button{' '}
                  <Share className="inline h-3.5 w-3.5 text-muted" aria-hidden="true" /> in the
                  Safari toolbar.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 font-bold text-muted">2.</span>
                <span>
                  Scroll down and tap <strong className="font-semibold">Add to Home Screen</strong>{' '}
                  <PlusSquare className="inline h-3.5 w-3.5 text-muted" aria-hidden="true" />.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 font-bold text-muted">3.</span>
                <span>Tap <strong className="font-semibold">Add</strong> to finish installing.</span>
              </li>
            </ol>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-2xl border border-border bg-elevated px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-subtle active:scale-[0.99]"
        >
          Done
        </button>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return modal;
  return createPortal(modal, document.body);
}
