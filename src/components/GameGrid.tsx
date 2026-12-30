import type { GameMetadata, GameSummary } from '@/core/types';
import { GameCard } from './GameCard';

interface GameGridProps {
  games: readonly GameMetadata[];
  favouriteSet: ReadonlySet<string>;
  summaries: Readonly<Record<string, GameSummary>>;
  onPlay: (slug: string) => void;
  onToggleFavourite: (slug: string) => void;
  className?: string;
}

export function GameGrid({
  games,
  favouriteSet,
  summaries,
  onPlay,
  onToggleFavourite,
  className = '',
}: GameGridProps) {
  return (
    <div
      className={`grid grid-cols-4 gap-2.5 sm:grid-cols-5 sm:gap-3 md:grid-cols-6 md:gap-4 lg:grid-cols-7 xl:grid-cols-8 ${className}`}
    >
      {games.map((meta) => (
        <GameCard
          key={meta.slug}
          meta={meta}
          isFavourite={favouriteSet.has(meta.slug)}
          hasSavedGame={Boolean(summaries[meta.slug]?.saveState)}
          onPlay={onPlay}
          onToggleFavourite={onToggleFavourite}
        />
      ))}
    </div>
  );
}
