import { Heart } from 'lucide-react';
import type { GameMetadata } from '@/core/types';
import { GameIcon } from './icons';

interface GameCardProps {
  meta: GameMetadata;
  isFavourite: boolean;
  hasSavedGame?: boolean;
  onPlay: (slug: string) => void;
  onToggleFavourite: (slug: string) => void;
  compact?: boolean;
  className?: string;
}

export function GameCard({
  meta,
  isFavourite,
  hasSavedGame = false,
  onPlay,
  onToggleFavourite,
  compact = false,
  className = '',
}: GameCardProps) {
  const displayTitle = meta.shortTitle ?? meta.title;

  return (
    <div
      className={`group relative flex min-w-0 flex-col items-center ${
        compact ? 'w-[84px] shrink-0 snap-start sm:w-[96px]' : 'w-full'
      } ${className}`}
    >
      <div className="relative w-full">
        <a
          href={`#/play/${meta.slug}`}
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
              e.preventDefault();
              onPlay(meta.slug);
            }
          }}
          aria-label={`Play ${meta.title}`}
          data-testid={`game-card-${meta.slug}`}
          className="relative block aspect-square w-full overflow-hidden rounded-[22%] bg-card oa-card-shadow ring-1 ring-border transition-transform duration-150 ease-out hover:ring-accent/50 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <GameIcon slug={meta.slug} className="h-full w-full" />
          {hasSavedGame && (
            <span className="pointer-events-none absolute inset-x-1 bottom-1 rounded-full bg-black/75 px-1.5 py-0.5 text-center text-[9px] font-bold uppercase tracking-wide text-accent-cyan backdrop-blur-sm">
              Resume
            </span>
          )}
        </a>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavourite(meta.slug);
          }}
          aria-label={
            isFavourite
              ? `Remove ${meta.title} from favourites`
              : `Add ${meta.title} to favourites`
          }
          aria-pressed={isFavourite}
          data-testid={`fav-toggle-${meta.slug}`}
          className={`absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full backdrop-blur-md transition-all duration-150 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:right-1.5 sm:top-1.5 sm:h-7 sm:w-7 ${
            isFavourite
              ? 'bg-black/65 text-rose-400 opacity-100'
              : 'bg-black/45 text-white/85 opacity-85 hover:bg-black/65 hover:text-white group-hover:opacity-100'
          }`}
        >
          <Heart
            className="h-3.5 w-3.5 sm:h-4 sm:w-4"
            fill={isFavourite ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
        </button>
      </div>

      <span className="mt-1.5 line-clamp-2 w-full px-0 text-center text-[10px] font-semibold leading-tight tracking-[-0.03em] text-ink min-[410px]:px-0.5 min-[410px]:text-[11px] min-[410px]:tracking-normal sm:text-xs">
        {displayTitle}
      </span>
    </div>
  );
}
