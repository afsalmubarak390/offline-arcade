import { useMemo, useState } from 'react';
import {
  BarChart3,
  Clock,
  Compass,
  Flame,
  Gamepad2,
  Heart,
  Trophy,
} from 'lucide-react';
import { CATEGORY_META, getGameMeta } from '@/core/catalog';
import { useApp } from '@/core/context/AppContext';
import { navigateTo } from '@/core/router';
import {
  buildCategoryBreakdown,
  buildLast7DaysChart,
  buildOutcomeBreakdown,
  computeDashboardTotals,
  computeStreaks,
  formatPlaytime,
  formatRelativeTime,
} from '@/core/stats';
import type { GameCategory, GameMetadata } from '@/core/types';
import { CategoryDonutChart, OutcomeBreakdownBar, WeeklyActivityChart } from '@/components/Charts';
import { GameCard } from '@/components/GameCard';
import { HorizontalShelf } from '@/components/HorizontalShelf';
import { GameIcon } from '@/components/icons';
import { OfflineBadge } from '@/components/OfflineBadge';

export function StatsPage() {
  const {
    summaries,
    history,
    dailyActivity,
    favourites,
    favouriteSet,
    recentlyPlayed,
    toggleFavourite,
    pushToast,
  } = useApp();

  const [bestFilter, setBestFilter] = useState<GameCategory | 'all'>('all');

  const summaryList = useMemo(() => Object.values(summaries), [summaries]);
  const totals = useMemo(
    () => computeDashboardTotals(summaryList, favourites.length),
    [summaryList, favourites.length]
  );
  const streaks = useMemo(() => computeStreaks(dailyActivity), [dailyActivity]);
  const weeklyData = useMemo(() => buildLast7DaysChart(dailyActivity), [dailyActivity]);
  const categoryBreakdown = useMemo(
    () => buildCategoryBreakdown(summaryList),
    [summaryList]
  );
  const outcomeBreakdown = useMemo(() => buildOutcomeBreakdown(history), [history]);

  const favouriteGames = useMemo<GameMetadata[]>(() => {
    return favourites
      .map((f) => getGameMeta(f.slug))
      .filter((m): m is GameMetadata => Boolean(m));
  }, [favourites]);

  const recentEntries = useMemo(() => {
    return recentlyPlayed
      .slice(0, 6)
      .map((entry) => {
        const meta = getGameMeta(entry.slug);
        if (!meta) return null;
        return { meta, entry, summary: summaries[entry.slug] };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [recentlyPlayed, summaries]);

  const personalBests = useMemo(() => {
    return summaryList
      .filter((s) => s.bestScore !== null && Number.isFinite(s.bestScore))
      .map((s) => {
        const meta = getGameMeta(s.slug);
        if (!meta) return null;
        if (bestFilter !== 'all' && meta.category !== bestFilter) return null;
        return { meta, summary: s };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => (b.summary.bestScore ?? 0) - (a.summary.bestScore ?? 0));
  }, [summaryList, bestFilter]);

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
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent-cyan/15 text-accent-cyan">
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-black tracking-tight text-ink">Statistics</h1>
            <p className="text-xs text-muted">Calculated locally from your device history</p>
          </div>
        </div>
        <OfflineBadge compact />
      </header>

      {/* 4 KPI Cards */}
      <section aria-label="Key statistics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-3xl border border-border bg-card p-4 oa-card-shadow">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-semibold">Total Games</span>
            <Gamepad2 className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-black text-ink tabular-nums">
            {totals.totalGamesAvailable}
          </p>
          <p className="mt-0.5 text-[11px] text-muted">Available offline</p>
        </div>

        <div className="rounded-3xl border border-border bg-card p-4 oa-card-shadow">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-semibold">Games Played</span>
            <Trophy className="h-4 w-4 text-success" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-black text-ink tabular-nums">
            {totals.uniqueGamesPlayed}{' '}
            <span className="text-sm font-bold text-muted">/ {totals.totalGamesAvailable}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-muted tabular-nums">
            {totals.totalPlays} total {totals.totalPlays === 1 ? 'session' : 'sessions'}
          </p>
        </div>

        <div className="rounded-3xl border border-border bg-card p-4 oa-card-shadow">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-semibold">Total Playtime</span>
            <Clock className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-black text-ink tabular-nums">
            {formatPlaytime(totals.totalPlaytimeSec)}
          </p>
          <p className="mt-0.5 text-[11px] text-muted">Active play only</p>
        </div>

        <div className="rounded-3xl border border-border bg-card p-4 oa-card-shadow">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-semibold">Daily Streak</span>
            <Flame className="h-4 w-4 text-warning" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-black text-ink tabular-nums">
            {streaks.currentStreak}{' '}
            <span className="text-sm font-bold text-muted">
              {streaks.currentStreak === 1 ? 'day' : 'days'}
            </span>
          </p>
          <p className="mt-0.5 text-[11px] text-muted tabular-nums">
            Best streak: {streaks.longestStreak}d
          </p>
        </div>
      </section>

      {/* Empty CTA when brand new */}
      {totals.totalPlays === 0 && (
        <div className="rounded-3xl border border-accent/25 bg-accent/10 p-5 text-center">
          <h2 className="text-base font-extrabold text-ink">Start building your arcade stats</h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-muted">
            Finish your first game to unlock daily streaks, category charts and personal best
            leaderboards — all stored privately on this device.
          </p>
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              navigateTo({ name: 'home' });
            }}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2 text-xs font-bold text-white transition-transform active:scale-95"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Play Your First Game</span>
          </a>
        </div>
      )}

      {/* Charts Grid */}
      <section aria-label="Activity charts" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <WeeklyActivityChart data={weeklyData} />
        <CategoryDonutChart items={categoryBreakdown} />
        <div className="lg:col-span-2">
          <OutcomeBreakdownBar breakdown={outcomeBreakdown} />
        </div>
      </section>

      {/* Favourite Games Shelf */}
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
              isFavourite={favouriteSet.has(meta.slug)}
              onPlay={(slug) => navigateTo({ name: 'play', slug })}
              onToggleFavourite={(slug) => void handleToggleFav(slug)}
            />
          ))}
        </HorizontalShelf>
      )}

      {/* Recently Played List */}
      {recentEntries.length > 0 && (
        <section aria-label="Recently played" className="rounded-3xl border border-border bg-card p-4 oa-card-shadow">
          <h2 className="mb-3 text-sm font-bold text-ink">Recently Played</h2>
          <ul className="divide-y divide-border">
            {recentEntries.map(({ meta, entry, summary }) => (
              <li key={meta.slug}>
                <button
                  type="button"
                  onClick={() => navigateTo({ name: 'play', slug: meta.slug })}
                  className="flex w-full items-center gap-3 py-2.5 text-left transition-colors hover:bg-elevated/40 rounded-xl px-1"
                >
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl">
                    <GameIcon slug={meta.slug} className="h-full w-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink">{meta.title}</p>
                    <p className="text-[11px] text-muted">
                      {formatRelativeTime(entry.lastPlayedAt)} •{' '}
                      {summary ? `${summary.totalPlays} plays` : 'Opened'}
                    </p>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <p className="text-xs font-extrabold text-accent-cyan">
                      {summary?.bestScore !== null && summary?.bestScore !== undefined
                        ? summary.bestScore
                        : '--'}
                    </p>
                    <p className="text-[10px] text-muted">Best</p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Personal Bests */}
      <section aria-label="Personal best scores" className="rounded-3xl border border-border bg-card p-4 oa-card-shadow">
        <div className="mb-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-ink">Personal Bests</h2>
            <p className="text-xs text-muted">Your highest scores (or lowest penalties)</p>
          </div>
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setBestFilter('all')}
              aria-pressed={bestFilter === 'all'}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                bestFilter === 'all' ? 'bg-accent text-white' : 'bg-elevated text-muted hover:text-ink'
              }`}
            >
              All
            </button>
            {CATEGORY_META.map((cat) => {
              const active = bestFilter === cat.id;
              const activeTextColor = cat.id === 'puzzle' ? '#FFFFFF' : '#0F172A';
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setBestFilter(cat.id)}
                  aria-pressed={active}
                  className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                    active ? '' : 'bg-elevated text-muted hover:text-ink'
                  }`}
                  style={
                    active ? { backgroundColor: cat.accentColor, color: activeTextColor } : undefined
                  }
                >
                  {cat.shortTitle}
                </button>
              );
            })}
          </div>
        </div>

        {personalBests.length > 0 ? (
          <ul className="divide-y divide-border">
            {personalBests.map(({ meta, summary }) => (
              <li key={meta.slug}>
                <button
                  type="button"
                  onClick={() => navigateTo({ name: 'play', slug: meta.slug })}
                  className="flex w-full items-center gap-3 rounded-xl px-1 py-2.5 text-left transition-colors hover:bg-elevated/40"
                >
                  <div className="h-9 w-9 shrink-0 overflow-hidden rounded-xl">
                    <GameIcon slug={meta.slug} className="h-full w-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink">{meta.title}</p>
                    <p className="text-[11px] text-muted tabular-nums">
                      {summary.totalPlays} {summary.totalPlays === 1 ? 'play' : 'plays'} •{' '}
                      {formatPlaytime(summary.totalPlaytimeSec)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <p className="text-sm font-black text-warning">
                      {summary.bestScore !== null ? summary.bestScore : '--'}
                    </p>
                    <p className="text-[10px] text-muted">
                      {meta.lowerIsBetter ? 'Best (low)' : meta.scoreLabel ?? 'Best'}
                    </p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl bg-primary/50 px-4 py-6 text-center text-xs text-muted">
            No personal best scores recorded in this category yet.
          </p>
        )}
      </section>
    </div>
  );
}
