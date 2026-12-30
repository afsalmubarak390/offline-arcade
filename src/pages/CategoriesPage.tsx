import { useMemo } from 'react';
import { LayoutGrid } from 'lucide-react';
import { CATEGORY_META, GAME_CATALOG, getCategoryMeta, getGamesByCategory } from '@/core/catalog';
import { useApp } from '@/core/context/AppContext';
import { navigateTo } from '@/core/router';
import type { GameCategory } from '@/core/types';
import { GameGrid } from '@/components/GameGrid';
import { OfflineBadge } from '@/components/OfflineBadge';

interface CategoriesPageProps {
  selectedCategory?: GameCategory;
}

export function CategoriesPage({ selectedCategory }: CategoriesPageProps) {
  const { summaries, favouriteSet, toggleFavourite, pushToast } = useApp();

  const sections = useMemo(() => {
    if (selectedCategory) {
      const meta = getCategoryMeta(selectedCategory);
      return meta ? [{ meta, games: getGamesByCategory(selectedCategory) }] : [];
    }
    return CATEGORY_META.map((meta) => ({
      meta,
      games: getGamesByCategory(meta.id),
    }));
  }, [selectedCategory]);

  const handlePlay = (slug: string) => {
    navigateTo({ name: 'play', slug });
  };

  const handleToggleFav = async (slug: string) => {
    const game = GAME_CATALOG.find((g) => g.slug === slug);
    const nowFav = await toggleFavourite(slug);
    if (game) {
      pushToast(
        nowFav ? `Added ${game.title} to favourites` : `Removed ${game.title} from favourites`,
        nowFav ? 'success' : 'info',
        1800
      );
    }
  };

  return (
    <div className="oa-page-in mx-auto max-w-6xl space-y-6 px-4 pb-8 pt-4 pt-safe sm:px-6 sm:pt-6">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent/15 text-accent">
            <LayoutGrid className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-black tracking-tight text-ink">Categories</h1>
            <p className="text-xs text-muted">
              Browse {GAME_CATALOG.length} games across {CATEGORY_META.length} genres
            </p>
          </div>
        </div>
        <OfflineBadge compact />
      </header>

      {/* Filter Pills */}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        <button
          type="button"
          onClick={() => navigateTo({ name: 'categories' })}
          aria-pressed={!selectedCategory}
          className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors active:scale-95 ${
            !selectedCategory
              ? 'border-accent bg-accent text-white'
              : 'border-border bg-card text-muted hover:text-ink'
          }`}
        >
          All ({GAME_CATALOG.length})
        </button>
        {CATEGORY_META.map((cat) => {
          const active = selectedCategory === cat.id;
          const activeTextColor = cat.id === 'puzzle' ? '#FFFFFF' : '#0F172A';
          const count = getGamesByCategory(cat.id).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigateTo({ name: 'categories', category: cat.id })}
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
                {cat.shortTitle} ({count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Category Sections */}
      <div className="space-y-6">
        {sections.map(({ meta, games }) => (
          <section
            key={meta.id}
            aria-label={meta.title}
            className="space-y-3 rounded-3xl border border-border bg-card/50 p-4 sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{
                      background: `linear-gradient(135deg, ${meta.gradient[0]}, ${meta.gradient[1]})`,
                    }}
                    aria-hidden="true"
                  />
                  <h2 className="text-base font-extrabold tracking-tight text-ink sm:text-lg">
                    {meta.title}
                  </h2>
                  <span className="rounded-full bg-elevated px-2 py-0.5 text-[11px] font-bold text-muted tabular-nums">
                    {games.length}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted">{meta.description}</p>
              </div>
              {!selectedCategory && (
                <button
                  type="button"
                  onClick={() => navigateTo({ name: 'categories', category: meta.id })}
                  className="shrink-0 rounded-full border border-border bg-card px-3 py-1 text-[11px] font-bold text-accent-cyan transition-colors hover:bg-elevated"
                >
                  Focus
                </button>
              )}
            </div>

            <GameGrid
              games={games}
              favouriteSet={favouriteSet}
              summaries={summaries}
              onPlay={handlePlay}
              onToggleFavourite={(s) => void handleToggleFav(s)}
            />
          </section>
        ))}
      </div>
    </div>
  );
}
