import { useMemo } from 'react';
import { Compass, Heart } from 'lucide-react';
import { getGameMeta } from '@/core/catalog';
import { useApp } from '@/core/context/AppContext';
import { navigateTo } from '@/core/router';
import type { GameMetadata } from '@/core/types';
import { GameGrid } from '@/components/GameGrid';
import { OfflineBadge } from '@/components/OfflineBadge';

export function FavouritesPage() {
  const { favourites, favouriteSet, summaries, toggleFavourite, pushToast } = useApp();

  const favouriteGames = useMemo<GameMetadata[]>(() => {
    return favourites
      .map((entry) => getGameMeta(entry.slug))
      .filter((meta): meta is GameMetadata => Boolean(meta));
  }, [favourites]);

  const handleToggleFav = async (slug: string) => {
    const meta = getGameMeta(slug);
    const nowFav = await toggleFavourite(slug);
    if (meta) {
      pushToast(
        nowFav ? `Added ${meta.title} to favourites` : `Removed ${meta.title} from favourites`,
        nowFav ? 'success' : 'info',
        1800
      );
    }
  };

  return (
    <div className="oa-page-in mx-auto max-w-6xl space-y-6 px-4 pb-8 pt-4 pt-safe sm:px-6 sm:pt-6">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
            <Heart className="h-5 w-5" fill="currentColor" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-black tracking-tight text-ink">Favourites</h1>
            <p className="text-xs text-muted tabular-nums">
              {favouriteGames.length} {favouriteGames.length === 1 ? 'saved game' : 'saved games'}
            </p>
          </div>
        </div>
        <OfflineBadge compact />
      </header>

      {favouriteGames.length > 0 ? (
        <GameGrid
          games={favouriteGames}
          favouriteSet={favouriteSet}
          summaries={summaries}
          onPlay={(slug) => navigateTo({ name: 'play', slug })}
          onToggleFavourite={(slug) => void handleToggleFav(slug)}
        />
      ) : (
        <div className="rounded-3xl border border-border bg-card px-6 py-14 text-center oa-card-shadow">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
            <Heart className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-extrabold text-ink">No favourites yet</h2>
          <p className="mx-auto mt-1.5 max-w-xs text-sm text-muted">
            Tap the heart icon on any game card to pin your go-to titles right here for instant
            offline access.
          </p>
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              navigateTo({ name: 'home' });
            }}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-white transition-transform active:scale-95"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Explore Games</span>
          </a>
        </div>
      )}
    </div>
  );
}
