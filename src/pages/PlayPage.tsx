import { Suspense, useEffect, useState } from 'react';
import { ArrowLeft, Heart, Info, Loader2, RefreshCw } from 'lucide-react';
import { getCategoryMeta, getGameMeta } from '@/core/catalog';
import { useApp } from '@/core/context/AppContext';
import { navigateTo } from '@/core/router';
import { hasGameModule, loadGameModule, type GameComponent } from '@/games/registry';
import { GameShell } from '@/components/GameShell';
import { GameIcon } from '@/components/icons';
import { NotFoundPage } from './NotFoundPage';

interface PlayPageProps {
  slug: string;
}

export function PlayPage({ slug }: PlayPageProps) {
  const { hydrated, isFavourite, toggleFavourite, pushToast } = useApp();
  const meta = getGameMeta(slug);
  const moduleAvailable = meta ? hasGameModule(meta.slug) : false;

  const [loadedModule, setLoadedModule] = useState<{ slug: string; Comp: GameComponent } | null>(
    null
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!meta || !moduleAvailable) {
      setLoadedModule(null);
      setLoadError(null);
      return;
    }

    let cancelled = false;
    setLoadError(null);
    void loadGameModule(meta.slug)
      .then((Comp) => {
        if (cancelled) return;
        if (!Comp) {
          setLoadError('Unable to locate the module export for this game.');
          return;
        }
        setLoadedModule({ slug: meta.slug, Comp });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(
          err instanceof Error ? err.message : 'Failed to load this game offline bundle.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [meta, moduleAvailable, retryCount]);

  if (!meta) {
    return <NotFoundPage hash={`#/play/${slug}`} />;
  }

  const category = getCategoryMeta(meta.category);
  const fav = isFavourite(meta.slug);

  const handleToggleFav = async () => {
    const nowFav = await toggleFavourite(meta.slug);
    pushToast(
      nowFav ? `Added ${meta.title} to favourites` : `Removed ${meta.title} from favourites`,
      nowFav ? 'success' : 'info',
      1800
    );
  };

  // Real playable module path (used automatically once games are installed)
  if (moduleAvailable) {
    if (loadError) {
      return (
        <div className="flex h-[100dvh] flex-col items-center justify-center bg-primary p-6 text-center">
          <div className="max-w-sm rounded-3xl border border-danger/30 bg-card p-6 oa-card-shadow">
            <h1 className="text-base font-extrabold text-ink">Couldn’t launch {meta.title}</h1>
            <p className="mt-1.5 text-xs text-muted">{loadError}</p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setRetryCount((c) => c + 1)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-accent px-4 py-2.5 text-sm font-bold text-white"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Retry</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo({ name: 'home' })}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-border bg-elevated px-4 py-2.5 text-sm font-semibold text-ink"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (!hydrated || !loadedModule || loadedModule.slug !== meta.slug) {
      return (
        <div className="flex h-[100dvh] flex-col items-center justify-center gap-3 bg-primary p-6">
          <div className="h-16 w-16 overflow-hidden rounded-2xl oa-card-shadow">
            <GameIcon slug={meta.slug} className="h-full w-full" />
          </div>
          <div className="flex items-center gap-2 text-sm font-semibold text-muted">
            <Loader2 className="h-4 w-4 animate-spin text-accent-cyan" aria-hidden="true" />
            <span>Loading {meta.title}…</span>
          </div>
        </div>
      );
    }

    return (
      <Suspense
        fallback={
          <div className="flex h-[100dvh] items-center justify-center bg-primary">
            <Loader2 className="h-6 w-6 animate-spin text-accent-cyan" aria-hidden="true" />
          </div>
        }
      >
        <GameShell meta={meta} GameComponent={loadedModule.Comp} />
      </Suspense>
    );
  }

  // Honest preview card when game module is not yet installed (e.g. M1 foundation)
  return (
    <div className="flex h-[100dvh] flex-col overflow-y-auto bg-primary text-ink">
      <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-secondary/95 px-3 backdrop-blur-md pt-safe sm:px-5">
        <button
          type="button"
          onClick={() => navigateTo({ name: 'home' })}
          aria-label="Back to arcade"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-ink transition-transform hover:bg-elevated active:scale-95"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <span className="truncate text-sm font-extrabold text-ink">{meta.title}</span>
        <button
          type="button"
          onClick={() => void handleToggleFav()}
          aria-label={fav ? 'Remove from favourites' : 'Add to favourites'}
          aria-pressed={fav}
          className={`flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card transition-transform hover:bg-elevated active:scale-95 ${
            fav ? 'text-rose-400' : 'text-muted'
          }`}
        >
          <Heart className="h-4 w-4" fill={fav ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      </header>

      <div className="oa-page-in mx-auto w-full max-w-lg flex-1 space-y-5 px-4 py-6 pb-safe">
        <div className="rounded-3xl border border-border bg-card p-6 text-center oa-card-shadow">
          <div className="mx-auto h-24 w-24 overflow-hidden rounded-[24%] oa-card-shadow ring-1 ring-border">
            <GameIcon slug={meta.slug} className="h-full w-full" />
          </div>

          <h1 className="mt-4 text-2xl font-black tracking-tight text-ink">{meta.title}</h1>

          {category && (
            <span
              className="mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold"
              style={{
                backgroundColor: category.accentColor,
                color: category.id === 'puzzle' ? '#FFFFFF' : '#0F172A',
              }}
            >
              {category.title}
            </span>
          )}

          <p className="mt-3 text-sm leading-relaxed text-muted">{meta.description}</p>

          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-warning/35 bg-warning/10 px-3.5 py-2.5 text-left text-xs font-semibold text-warning">
            <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Game module not yet installed</span>
          </div>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => void handleToggleFav()}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-border bg-elevated px-4 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-subtle active:scale-95"
            >
              <Heart
                className={`h-4 w-4 ${fav ? 'text-rose-400' : ''}`}
                fill={fav ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              <span>{fav ? 'Favourited' : 'Add to Favourites'}</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo({ name: 'home' })}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-2.5 text-sm font-bold text-white transition-transform active:scale-95"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Arcade</span>
            </button>
          </div>
        </div>

        <section className="space-y-3 rounded-3xl border border-border bg-card p-5 oa-card-shadow">
          <h2 className="text-xs font-bold uppercase tracking-wider text-accent-cyan">Rules</h2>
          <ul className="space-y-2 text-sm leading-relaxed text-ink/90">
            {meta.rules.map((rule, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                <span>{rule}</span>
              </li>
            ))}
          </ul>

          <div className="border-t border-border pt-3">
            <h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-accent">Controls</h3>
            <p className="text-xs leading-relaxed text-muted">
              <strong className="font-semibold text-ink">Touch:</strong> {meta.controls.touch}
            </p>
            {meta.controls.keyboard && (
              <p className="mt-1 text-xs leading-relaxed text-muted">
                <strong className="font-semibold text-ink">Keyboard:</strong>{' '}
                {meta.controls.keyboard}
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
