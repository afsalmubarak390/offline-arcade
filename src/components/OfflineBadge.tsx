import { CloudOff, ShieldCheck, Wifi } from 'lucide-react';
import { useApp } from '@/core/context/AppContext';

interface OfflineBadgeProps {
  compact?: boolean;
  className?: string;
}

export function OfflineBadge({ compact = false, className = '' }: OfflineBadgeProps) {
  const { offline } = useApp();

  if (!offline.isOnline) {
    return (
      <span
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border border-warning/35 bg-warning/15 px-2.5 py-1 text-[11px] font-semibold text-warning ${className}`}
        title={
          offline.offlineReady
            ? 'Offline mode active — all cached games remain playable.'
            : 'You are currently offline.'
        }
      >
        <CloudOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{compact ? 'Offline' : offline.offlineReady ? 'Offline Ready' : 'Offline'}</span>
      </span>
    );
  }

  if (offline.offlineReady) {
    return (
      <span
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border border-success/30 bg-success/12 px-2.5 py-1 text-[11px] font-semibold text-success ${className}`}
        title="App and games are cached for offline play."
      >
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{compact ? 'Cached' : 'Ready Offline'}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-semibold text-muted ${className}`}
      title="Connected locally"
    >
      <Wifi className="h-3.5 w-3.5 shrink-0 text-accent-cyan" aria-hidden="true" />
      <span>Online</span>
    </span>
  );
}
