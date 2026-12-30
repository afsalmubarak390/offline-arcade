import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { useApp } from '@/core/context/AppContext';
import type { ToastTone } from '@/core/types';

const TONE_STYLES: Record<ToastTone, string> = {
  info: 'border-accent-cyan/40 bg-secondary text-ink',
  success: 'border-success/40 bg-secondary text-ink',
  warning: 'border-warning/40 bg-secondary text-ink',
  error: 'border-danger/40 bg-secondary text-ink',
};

function ToneIcon({ tone }: { tone: ToastTone }) {
  switch (tone) {
    case 'success':
      return <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />;
    case 'warning':
      return <TriangleAlert className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />;
    case 'error':
      return <AlertCircle className="h-4 w-4 shrink-0 text-danger" aria-hidden="true" />;
    default:
      return <Info className="h-4 w-4 shrink-0 text-accent-cyan" aria-hidden="true" />;
  }
}

export function ToastHost({ hideNav = false }: { hideNav?: boolean }) {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className={`pointer-events-none fixed inset-x-0 z-[70] flex flex-col items-center gap-2 px-4 ${
        hideNav ? 'bottom-4 pb-safe' : 'bottom-20 pb-safe lg:bottom-6 lg:pl-56'
      }`}
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={`pointer-events-auto oa-slide-up oa-pop-shadow flex max-w-sm items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-sm font-medium ${TONE_STYLES[toast.tone]}`}
        >
          <ToneIcon tone={toast.tone} />
          <span className="min-w-0 flex-1 leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="rounded-full p-1 text-muted transition-colors hover:bg-elevated hover:text-ink"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function useToast() {
  const { pushToast, dismissToast } = useApp();
  return { pushToast, dismissToast };
}
