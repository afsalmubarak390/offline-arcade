import { useMemo, useState } from 'react';
import { ChevronRight, Clock, Heart, PlayCircle, SearchX, Sparkles } from 'lucide-react';
import {
  CATEGORY_META,
  GAME_CATALOG,
  getCategoryMeta,
  getGameMeta,
  searchGames,
} from '@/core/catalog';
import { useApp } from '@/core/context/AppContext';
import { navigateTo } from '@/core/router';
import type { GameCategory, GameMetadata } from '@/core/types';
import { BrandLogo } from '@/components/BrandLogo';
import { GameCard } from '@/components/GameCard';
import { GameGrid } from '@/components/GameGrid';
import { HorizontalShelf } from '@/components/HorizontalShelf';
import { OfflineBadge } from '@/components/OfflineBadge';
import { SearchBar } from '@/components/SearchBar';

export function HomePage() {
  const {
    summaries,
    favourites,
    favouriteSet,
    recentlyPlayed,
    toggleFavourite,
    pushToast,
  } = useApp();

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<GameCategory | 'all'>('all');

  const isSearching = query.trim().length > 0;

  const continuePlaying = useMemo<GameMetadata[]>(() => {
    return Object.values(summaries)
      .filter((s) => s.saveState !== null)
      .sort((a, b) => (b.saveState?.savedAt ?? 0) - (a.saveState?.savedAt ?? 0))
      .map((s) => getGameMeta(s.slug))
      .filter((m): m is GameMetadata => Boolean(m));
  }, [summaries]);

  const favouriteGames = useMemo<GameMetadata[]>(() => {
    return favourites
      .map((f) => getGameMeta(f.slug))
      .filter((m): m is GameMetadata => Boolean(m));
  }, [favourites]);

  const recentGames = useMemo<GameMetadata[]>(() => {
    return recentlyPlayed
      .slice(0, 8)
      .map((r) => getGameMeta(r.slug))
      .filter((m): m is GameMetadata => Boolean(m));
  }, [recentlyPlayed]);

  const categoryCounts = useMemo(() => {
    const counts: Record<GameCategory, number> = {
      puzzle: 0,
      card: 0,
      board: 0,
      arcade: 0,
      'memory-word': 0,
    };
    for (const game of GAME_CATALOG) {
      counts[game.category]++;
    }
    return counts;
  }, []);

  const filteredGames = useMemo(() => {
    const categoryArg = selectedCategory === 'all' ? undefined : selectedCategory;
    return searchGames(query, categoryArg);
  }, [query, selectedCategory]);

  const handlePlay = (slug: string) => {
    navigateTo({ name: 'play', slug });
  };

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

  const gridHeading = isSearching
    ? `Search Results`
    : selectedCategory === 'all'
      ? 'All Games'
      : getCategoryMeta(selectedCategory)?.title ?? 'Games';

  return (
    <div className="oa-page-in mx-auto max-w-6xl space-y-6 px-4 pb-8 pt-4 pt-safe sm:px-6 sm:pt-6">
      {/* Top Header */}
      <header className="flex items-center justify-between gap-3">
        <BrandLogo className="lg:hidden" />
        <div className="hidden lg:block">
          <h1 className="text-xl font-black tracking-tight text-ink">Offline Arcade</h1>
          <p className="text-xs font-medium text-muted">Play Anywhere. No Wi-Fi Needed.</p>
        </div>
        <OfflineBadge />
      </header>

      {/* Search Bar */}
      <SearchBar value={query} onChange={setQuery} />

      {/* Shelves (hidden when searching so results sit front and center) */}
      {!isSearching && (
        <>
          {continuePlaying.length > 0 && (
            <HorizontalShelf
              title="Continue Playing"
              count={continuePlaying.length}
              icon={<PlayCircle className="h-4 w-4 text-accent-cyan" aria-hidden="true" />}
            >
              {continuePlaying.map((meta) => (
                <GameCard
                  key={meta.slug}
                  meta={meta}
                  compact
                  hasSavedGame
                  isFavourite={favouriteSet.has(meta.slug)}
                  onPlay={handlePlay}
                  onToggleFavourite={(s) => void handleToggleFav(s)}
                />
              ))}
            </HorizontalShelf>
          )}

          {favouriteGames.length > 0 && (
            <HorizontalShelf
              title="Favourite Games"
              count={favouriteGames.length}
              icon={<Heart className="h-4 w-4 text-rose-400" fill="currentColor" aria-hidden="true" />}
              actionLabel="See all"
              onAction={() => navigateTo({ name: 'favourites' })}
            >
              {favouriteGames.map((meta) => (
                <GameCard
                  key={meta.slug}
                  meta={meta}
                  compact
                  hasSavedGame={Boolean(summaries[meta.slug]?.saveState)}
                  isFavourite
                  onPlay={handlePlay}
                  onToggleFavourite={(s) => void handleToggleFav(s)}
                />
              ))}
            </HorizontalShelf>
          )}

          {recentGames.length > 0 && (
            <HorizontalShelf
              title="Recently Played"
              count={recentGames.length}
              icon={<Clock className="h-4 w-4 text-accent" aria-hidden="true" />}
            >
              {recentGames.map((meta) => (
                <GameCard
                  key={meta.slug}
                  meta={meta}
                  compact
                  hasSavedGame={Boolean(summaries[meta.slug]?.saveState)}
                  isFavourite={favouriteSet.has(meta.slug)}
                  onPlay={handlePlay}
                  onToggleFavourite={(s) => void handleToggleFav(s)}
                />
              ))}
            </HorizontalShelf>
          )}
        </>
      )}

      {/* Category Filter Strip */}
      <section aria-label="Game categories" className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-warning" aria-hidden="true" />
            <h2 className="text-sm font-bold tracking-tight text-ink sm:text-base">Categories</h2>
          </div>
          <button
            type="button"
            onClick={() => navigateTo({ name: 'categories' })}
            className="inline-flex items-center gap-0.5 rounded-full px-2 py-1 text-xs font-semibold text-accent-cyan transition-colors hover:bg-elevated active:scale-95"
          >
            <span>See all</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            aria-pressed={selectedCategory === 'all'}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors active:scale-95 ${
              selectedCategory === 'all'
                ? 'border-accent bg-accent text-white'
                : 'border-border bg-card text-muted hover:text-ink'
            }`}
          >
            All ({GAME_CATALOG.length})
          </button>
          {CATEGORY_META.map((cat) => {
            const active = selectedCategory === cat.id;
            const activeTextColor = cat.id === 'puzzle' ? '#FFFFFF' : '#0F172A';
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                aria-pressed={active}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors active:scale-95 ${
                  active
                    ? 'border-transparent'
                    : 'border-border bg-card text-muted hover:text-ink'
                }`}
                style={active ? { backgroundColor: cat.accentColor, color: activeTextColor } : undefined}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: active ? activeTextColor : cat.accentColor }}
                  aria-hidden="true"
                />
                <span>
                  {cat.shortTitle} ({categoryCounts[cat.id]})
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Game Grid */}
      <section aria-label={gridHeading} className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-extrabold tracking-tight text-ink sm:text-lg">
              {gridHeading}
            </h2>
            <span className="rounded-full bg-elevated px-2 py-0.5 text-[11px] font-bold text-muted tabular-nums">
              {filteredGames.length}
            </span>
          </div>
          {(isSearching || selectedCategory !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedCategory('all');
              }}
              className="text-xs font-semibold text-accent-cyan hover:underline"
            >
              Reset filter
            </button>
          )}
        </div>

        {filteredGames.length > 0 ? (
          <GameGrid
            games={filteredGames}
            favouriteSet={favouriteSet}
            summaries={summaries}
            onPlay={handlePlay}
            onToggleFavourite={(s) => void handleToggleFav(s)}
          />
        ) : (
          <div className="rounded-3xl border border-border bg-card px-6 py-12 text-center oa-card-shadow">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-elevated text-muted">
              <SearchX className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-ink">No matching games found</h3>
            <p className="mt-1 text-sm text-muted">
              Nothing matched &ldquo;{query.trim()}&rdquo;. Try another keyword or browse all{' '}
              {GAME_CATALOG.length} offline games.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedCategory('all');
              }}
              className="mt-4 rounded-full bg-accent px-5 py-2 text-xs font-bold text-white transition-transform active:scale-95"
            >
              Clear search
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
