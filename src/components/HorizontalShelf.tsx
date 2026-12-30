import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';

interface HorizontalShelfProps {
  title: string;
  count?: number;
  icon?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  children: ReactNode;
  className?: string;
}

export function HorizontalShelf({
  title,
  count,
  icon,
  actionLabel,
  onAction,
  children,
  className = '',
}: HorizontalShelfProps) {
  const isEmpty = !children || (Array.isArray(children) && children.filter(Boolean).length === 0);
  if (isEmpty) return null;

  return (
    <section className={`space-y-2.5 ${className}`} aria-label={title}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          {icon && <span className="flex shrink-0 items-center">{icon}</span>}
          <h2 className="truncate text-sm font-bold tracking-tight text-ink sm:text-base">
            {title}
          </h2>
          {typeof count === 'number' && (
            <span className="rounded-full bg-elevated px-2 py-0.5 text-[11px] font-semibold text-muted tabular-nums">
              {count}
            </span>
          )}
        </div>
        {actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className="inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-1 text-xs font-semibold text-accent-cyan transition-colors hover:bg-elevated active:scale-95"
          >
            <span>{actionLabel}</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {children}
      </div>
    </section>
  );
}
