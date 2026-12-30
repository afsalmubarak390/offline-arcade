import { useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { useApp } from '@/core/context/AppContext';

interface UpdateBannerProps {
  compact?: boolean;
}

export function UpdateBanner({ compact = false }: UpdateBannerProps) {
  const { offline, applyUpdate } = useApp();
  const [dismissed, setDismissed] = useState(false);
  const [updating, setUpdating] = useState(false);

  if (!offline.updateAvailable || dismissed) return null;

  const handleUpdate = async () => {
    setUpdating(true);
    try {
      await applyUpdate();
    } finally {
      setUpdating(false);
    }
  };

  if (compact) {
    return (
      <div className="fixed right-3 top-14 z-50 flex items-center gap-2 rounded-full border border-accent-cyan/40 bg-secondary/95 px-3 py-1.5 text-xs font-semibold text-ink oa-pop-shadow backdrop-blur-md">
        <RefreshCw className={`h-3.5 w-3.5 text-accent-cyan ${updating ? 'animate-spin' : ''}`} />
        <span>Update ready</span>
        <button
          type="button"
          onClick={() => void handleUpdate()}
          disabled={updating}
          className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          Reload
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss update notice"
          className="rounded-full p-0.5 text-muted hover:text-ink"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Application update available"
      className="sticky top-0 z-40 border-b border-accent-cyan/30 bg-secondary/95 backdrop-blur-md pt-safe lg:pl-56"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-cyan/15 text-accent-cyan">
            <RefreshCw className={`h-4 w-4 ${updating ? 'animate-spin' : ''}`} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink">New version available</p>
            <p className="truncate text-xs text-muted">
              Reload when you’re ready to update offline assets.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handleUpdate()}
            disabled={updating}
            className="rounded-full bg-accent px-3.5 py-1.5 text-xs font-bold text-white transition-transform hover:opacity-95 active:scale-95 disabled:opacity-60"
          >
            {updating ? 'Updating…' : 'Update'}
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss update banner"
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-elevated hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
