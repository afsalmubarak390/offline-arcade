import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Heart,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '@/core/context/AppContext';
import { navigateTo } from '@/core/router';
import { formatPlaytime } from '@/core/stats';
import type {
  Difficulty,
  GameEndPayload,
  GameMetadata,
  GameProps,
  GameSaveState,
  PlayMode,
  ScoreUpdateMeta,
} from '@/core/types';
import { ConfirmModal } from './ConfirmModal';
import { GameErrorBoundary } from './GameErrorBoundary';

interface GameShellProps {
  meta: GameMetadata;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  GameComponent: ComponentType<GameProps<any>>;
}

interface PendingSave {
  state: unknown;
  meta?: { score?: number; level?: number; moves?: number; elapsedSec?: number };
}

interface EndBannerState {
  payload: GameEndPayload;
  isNewBest: boolean;
  unlockedLevel: number | null;
  durationSec: number;
}

const SAVE_DEBOUNCE_MS = 500;

function resolveInitialMode(meta: GameMetadata, savedMode?: PlayMode, lastMode?: PlayMode): PlayMode {
  const candidate = savedMode ?? lastMode;
  if (meta.supportedModes === 'single') return 'single';
  if (meta.supportedModes === 'vs-ai') return 'vs-ai';
  if (meta.supportedModes === 'pass-and-play') return 'pass-and-play';
  if (candidate === 'vs-ai' || candidate === 'pass-and-play') return candidate;
  return 'vs-ai';
}

function getOutcomeTitle(payload: GameEndPayload): string {
  if (payload.winnerLabel) {
    if (payload.outcome === 'draw') return payload.winnerLabel;
    return `${payload.winnerLabel} Wins!`;
  }
  switch (payload.outcome) {
    case 'won':
      return 'Victory!';
    case 'lost':
      return 'Defeat';
    case 'draw':
      return 'Draw!';
    case 'gameover':
      return 'Game Over';
  }
}

export function GameShell({ meta, GameComponent }: GameShellProps) {
  const {
    preferences,
    getSummary,
    isFavourite,
    toggleFavourite,
    updatePreferences,
    saveGameState,
    touchRecentlyPlayed,
    recordCompletion,
    recordAbandon,
    audio,
    haptics,
    pushToast,
  } = useApp();

  const initialSummary = useMemo(() => getSummary(meta.slug), [getSummary, meta.slug]);
  const [sessionInitialSave, setSessionInitialSave] = useState<GameSaveState | null>(
    () => initialSummary?.saveState ?? null
  );

  const [difficulty, setDifficulty] = useState<Difficulty>(
    () =>
      initialSummary?.saveState?.difficulty ??
      (meta.supportsDifficulty ? preferences.defaultDifficulty : 'medium')
  );
  const [mode, setMode] = useState<PlayMode>(() =>
    resolveInitialMode(meta, initialSummary?.saveState?.mode, initialSummary?.lastMode)
  );
  const [level, setLevel] = useState<number>(() => {
    const savedLevel = initialSummary?.saveState?.level;
    if (typeof savedLevel === 'number' && savedLevel >= 1) return savedLevel;
    return 1;
  });

  const [score, setScore] = useState<number>(() => initialSummary?.saveState?.score ?? 0);
  const [moves, setMoves] = useState<number>(() => initialSummary?.saveState?.moves ?? 0);
  const [progressLabel, setProgressLabel] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [restartSignal, setRestartSignal] = useState(0);
  const [endState, setEndState] = useState<EndBannerState | null>(null);

  const [pendingAction, setPendingAction] = useState<
    | { type: 'difficulty'; value: Difficulty }
    | { type: 'mode'; value: PlayMode }
    | { type: 'level'; value: number }
    | null
  >(null);

  const summary = getSummary(meta.slug);
  const bestScore = summary?.bestScore ?? null;
  const highestUnlockedLevel = summary?.highestUnlockedLevel ?? 1;
  const fav = isFavourite(meta.slug);

  // Lifecycle & persistence guards
  const sessionIdRef = useRef(0);
  const mountedRef = useRef(true);
  const endedRef = useRef(false);
  const abandonedRef = useRef(false);
  const touchedSlugRef = useRef<string | null>(null);
  const hasSavedInSessionRef = useRef(Boolean(initialSummary?.saveState));
  const pendingSaveRef = useRef<PendingSave | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeElapsedMsRef = useRef<number>((initialSummary?.saveState?.elapsedSec ?? 0) * 1000);
  const sessionStartElapsedMsRef = useRef<number>(activeElapsedMsRef.current);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Latest values ref for unmount/visibility flush callbacks
  const latestRef = useRef({
    slug: meta.slug,
    score,
    level,
    moves,
    difficulty,
    mode,
    paused,
    showInstructions,
    endState,
    saveGameState,
    recordAbandon,
  });
  latestRef.current = {
    slug: meta.slug,
    score,
    level,
    moves,
    difficulty,
    mode,
    paused,
    showInstructions,
    endState,
    saveGameState,
    recordAbandon,
  };

  // Mark recently played once per slug mount (StrictMode double-invoke safe)
  useEffect(() => {
    if (touchedSlugRef.current === meta.slug) return;
    touchedSlugRef.current = meta.slug;
    void touchRecentlyPlayed(meta.slug, difficulty, mode);
  }, [meta.slug, difficulty, mode, touchRecentlyPlayed]);

  // Cancel pending save timer helper
  const clearSaveTimer = useCallback(() => {
    if (saveTimerRef.current !== null) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
  }, []);

  // Immediately flush any pending debounced state save
  const flushPendingSave = useCallback(() => {
    clearSaveTimer();
    const pending = pendingSaveRef.current;
    if (!pending) return;
    pendingSaveRef.current = null;
    if (endedRef.current) return;

    const latest = latestRef.current;
    const savePayload: GameSaveState = {
      version: 1,
      savedAt: Date.now(),
      score: pending.meta?.score ?? latest.score,
      level: pending.meta?.level ?? latest.level,
      moves: pending.meta?.moves ?? latest.moves,
      elapsedSec:
        pending.meta?.elapsedSec ?? Math.round(activeElapsedMsRef.current / 1000),
      difficulty: latest.difficulty,
      mode: latest.mode,
      state: pending.state,
    };
    hasSavedInSessionRef.current = true;
    void latest.saveGameState(latest.slug, savePayload);
  }, [clearSaveTimer]);

  // Record abandon if player spent >=3s in an unfinished session
  const flushAbandonIfNeeded = useCallback(() => {
    if (endedRef.current || abandonedRef.current) return;
    const sessionDeltaSec = Math.round(
      (activeElapsedMsRef.current - sessionStartElapsedMsRef.current) / 1000
    );
    if (sessionDeltaSec >= 3) {
      abandonedRef.current = true;
      void latestRef.current.recordAbandon(latestRef.current.slug, sessionDeltaSec);
    }
  }, []);

  // Active playtime accumulator (counts ONLY when actively playing & visible)
  useEffect(() => {
    const tick = () => {
      const latest = latestRef.current;
      if (
        !latest.paused &&
        !latest.showInstructions &&
        !latest.endState &&
        document.visibilityState === 'visible'
      ) {
        activeElapsedMsRef.current += 250;
      }
    };
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, []);

  // Sync optional background music pause state
  useEffect(() => {
    audio.setMusicPaused(paused || showInstructions || Boolean(endState));
  }, [audio, paused, showInstructions, endState]);

  // Flush saves on backgrounding / unload / unmount
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushPendingSave();
      }
    };
    const handlePageHide = () => {
      flushPendingSave();
    };
    const handleBeforeUnload = () => {
      flushPendingSave();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      flushPendingSave();
      flushAbandonIfNeeded();
      audio.setMusicPaused(false);
    };
  }, [flushPendingSave, flushAbandonIfNeeded, audio]);

  // Escape key closes modals or toggles pause
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (pendingAction) return; // ConfirmModal handles its own Escape
      if (showInstructions) {
        e.preventDefault();
        setShowInstructions(false);
        return;
      }
      if (!endState) {
        e.preventDefault();
        setPaused((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pendingAction, showInstructions, endState]);

  const handleBack = useCallback(() => {
    flushPendingSave();
    flushAbandonIfNeeded();
    navigateTo({ name: 'home' });
  }, [flushPendingSave, flushAbandonIfNeeded]);

  const resetSession = useCallback(
    (nextDifficulty: Difficulty, nextMode: PlayMode, nextLevel: number, clearPersistedSave = true) => {
      clearSaveTimer();
      sessionIdRef.current += 1;
      pendingSaveRef.current = null;
      endedRef.current = false;
      abandonedRef.current = false;
      hasSavedInSessionRef.current = false;
      activeElapsedMsRef.current = 0;
      sessionStartElapsedMsRef.current = 0;
      setSessionInitialSave(null);
      setScore(0);
      setMoves(0);
      setProgressLabel(null);
      setPaused(false);
      setEndState(null);
      setDifficulty(nextDifficulty);
      setMode(nextMode);
      setLevel(nextLevel);
      setRestartSignal((n) => n + 1);
      if (clearPersistedSave) {
        void saveGameState(meta.slug, null);
      }
    },
    [clearSaveTimer, meta.slug, saveGameState]
  );

  const handleRestart = useCallback(() => {
    audio.unlock();
    audio.play('click');
    haptics.trigger('light');
    resetSession(difficulty, mode, level, true);
  }, [audio, haptics, resetSession, difficulty, mode, level]);

  const handleNextLevel = useCallback(() => {
    const maxL = meta.maxLevels ?? level + 1;
    const next = Math.min(maxL, level + 1);
    audio.play('levelup');
    haptics.trigger('success');
    resetSession(difficulty, mode, next, true);
  }, [meta.maxLevels, level, audio, haptics, resetSession, difficulty, mode]);

  const hasActiveProgress =
    !endState &&
    (score > 0 ||
      moves > 0 ||
      hasSavedInSessionRef.current ||
      sessionInitialSave !== null ||
      activeElapsedMsRef.current >= 5000);

  const requestDifficultyChange = (next: Difficulty) => {
    if (next === difficulty) return;
    if (hasActiveProgress) {
      setPendingAction({ type: 'difficulty', value: next });
      return;
    }
    resetSession(next, mode, level, true);
  };

  const requestModeChange = (next: PlayMode) => {
    if (next === mode) return;
    if (hasActiveProgress) {
      setPendingAction({ type: 'mode', value: next });
      return;
    }
    resetSession(difficulty, next, level, true);
  };

  const requestLevelChange = (next: number) => {
    if (next === level || next < 1 || next > highestUnlockedLevel) return;
    if (hasActiveProgress) {
      setPendingAction({ type: 'level', value: next });
      return;
    }
    resetSession(difficulty, mode, next, true);
  };

  const confirmPendingAction = () => {
    if (!pendingAction) return;
    const action = pendingAction;
    setPendingAction(null);
    if (action.type === 'difficulty') {
      resetSession(action.value, mode, level, true);
    } else if (action.type === 'mode') {
      resetSession(difficulty, action.value, level, true);
    } else {
      resetSession(difficulty, mode, action.value, true);
    }
  };

  const handleScoreChange = useCallback((nextScore: number, metaUpdate?: ScoreUpdateMeta) => {
    const safeScore = Number.isFinite(nextScore) ? nextScore : 0;
    setScore(safeScore);
    if (metaUpdate?.moves !== undefined && Number.isFinite(metaUpdate.moves)) {
      setMoves(metaUpdate.moves);
    }
    if (metaUpdate?.level !== undefined && Number.isFinite(metaUpdate.level)) {
      setLevel(metaUpdate.level);
    }
    if (metaUpdate?.progressLabel !== undefined) {
      setProgressLabel(metaUpdate.progressLabel);
    }
  }, []);

  const handleSaveState = useCallback(
    (
      state: unknown,
      metaUpdate?: { score?: number; level?: number; moves?: number; elapsedSec?: number }
    ) => {
      if (state === null) {
        clearSaveTimer();
        pendingSaveRef.current = null;
        hasSavedInSessionRef.current = false;
        void latestRef.current.saveGameState(latestRef.current.slug, null);
        return;
      }

      if (endedRef.current) return;
      hasSavedInSessionRef.current = true;
      pendingSaveRef.current = { state, meta: metaUpdate };
      clearSaveTimer();
      saveTimerRef.current = setTimeout(() => {
        flushPendingSave();
      }, SAVE_DEBOUNCE_MS);
    },
    [clearSaveTimer, flushPendingSave]
  );

  const handleGameEnd = useCallback(
    (payload: GameEndPayload) => {
      if (endedRef.current) return;
      endedRef.current = true;
      clearSaveTimer();
      pendingSaveRef.current = null;
      hasSavedInSessionRef.current = false;

      const latest = latestRef.current;
      const computedElapsed =
        payload.elapsedSec ?? Math.max(0, Math.round(activeElapsedMsRef.current / 1000));
      const safeScore = Number.isFinite(payload.score) ? payload.score : 0;

      setScore(safeScore);
      setPaused(false);

      if (payload.outcome === 'won') {
        audio.play('win');
        haptics.trigger('win');
      } else if (payload.outcome === 'lost') {
        audio.play('lose');
        haptics.trigger('lose');
      } else if (payload.outcome === 'draw') {
        audio.play('draw');
        haptics.trigger('warning');
      } else {
        audio.play('gameover');
        haptics.trigger('gameover');
      }

      // Immediately show result overlay while persisting atomically
      setEndState({
        payload: { ...payload, score: safeScore },
        isNewBest: false,
        unlockedLevel: null,
        durationSec: computedElapsed,
      });

      const activeSessionId = sessionIdRef.current;

      void recordCompletion({
        slug: latest.slug,
        payload: { ...payload, score: safeScore },
        difficulty: latest.difficulty,
        mode: latest.mode,
        level: payload.level ?? latest.level,
        durationSec: computedElapsed,
      }).then((result) => {
        if (!mountedRef.current || sessionIdRef.current !== activeSessionId) return;
        const celebrateNewBest = meta.lowerIsBetter
          ? result.isNewBest && Number.isFinite(safeScore)
          : result.isNewBest && safeScore > 0;
        const unlockedNext =
          meta.supportsLevels &&
          result.summary.highestUnlockedLevel > highestUnlockedLevel
            ? result.summary.highestUnlockedLevel
            : null;
        setEndState({
          payload: { ...payload, score: safeScore },
          isNewBest: celebrateNewBest,
          unlockedLevel: unlockedNext,
          durationSec: computedElapsed,
        });
      });
    },
    [clearSaveTimer, audio, haptics, recordCompletion, meta.lowerIsBetter, meta.supportsLevels, highestUnlockedLevel]
  );

  const handlePauseRequest = useCallback(() => {
    if (!endedRef.current) {
      setPaused(true);
    }
  }, []);

  const handleToggleSound = () => {
    const next = !preferences.soundEnabled;
    void updatePreferences({ soundEnabled: next });
    if (next) {
      audio.unlock();
      audio.play('click');
    }
  };

  const handleToggleFavourite = async () => {
    const nowFav = await toggleFavourite(meta.slug);
    pushToast(
      nowFav ? `Added ${meta.title} to favourites` : `Removed ${meta.title} from favourites`,
      nowFav ? 'success' : 'info',
      1800
    );
  };

  const showControlStrip =
    meta.supportsDifficulty ||
    meta.supportedModes === 'both' ||
    (meta.supportsLevels && highestUnlockedLevel > 1);

  const unlockedLevelCount = Math.min(meta.maxLevels ?? highestUnlockedLevel, highestUnlockedLevel);
  const canGoNextLevel =
    Boolean(meta.supportsLevels) &&
    level < (meta.maxLevels ?? 1) &&
    (endState?.payload.outcome === 'won' || Boolean(endState?.unlockedLevel));

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-primary text-ink">
      {/* Top HUD */}
      <header className="shrink-0 border-b border-border bg-secondary/95 backdrop-blur-md pt-safe">
        <div className="flex h-14 items-center justify-between gap-2 px-2.5 sm:px-4">
          {/* Left: Back + Title */}
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={handleBack}
              aria-label="Back to arcade"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-ink transition-transform hover:bg-elevated active:scale-95"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="truncate text-sm font-extrabold tracking-tight text-ink sm:text-base">
                  {meta.title}
                </h1>
                {meta.supportsLevels && (
                  <span className="shrink-0 rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-bold text-accent tabular-nums">
                    Lv {level}
                  </span>
                )}
              </div>
              {progressLabel && (
                <p className="truncate text-[10px] font-semibold text-accent-cyan">{progressLabel}</p>
              )}
            </div>
          </div>

          {/* Center/Right: Score + Best */}
          <div className="hidden items-center gap-2 sm:flex">
            <div className="rounded-xl border border-border bg-card px-2.5 py-1 text-center">
              <p className="text-[9px] font-bold uppercase tracking-wider text-muted">
                {meta.scoreLabel ?? 'Score'}
              </p>
              <p
                data-testid="hud-score"
                className="text-sm font-extrabold leading-tight text-ink tabular-nums"
              >
                {Number.isFinite(score) ? score : 0}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card px-2.5 py-1 text-center">
              <p className="text-[9px] font-bold uppercase tracking-wider text-muted">Best</p>
              <p
                data-testid="hud-best"
                className="text-sm font-extrabold leading-tight text-accent-cyan tabular-nums"
              >
                {bestScore !== null && Number.isFinite(bestScore) ? bestScore : '--'}
              </p>
            </div>
          </div>

          {/* Right: Action Buttons */}
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              disabled={Boolean(endState)}
              aria-label={paused ? 'Resume game' : 'Pause game'}
              aria-pressed={paused}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-ink transition-transform hover:bg-elevated active:scale-95 disabled:opacity-40"
            >
              {paused ? (
                <Play className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
              ) : (
                <Pause className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={handleRestart}
              aria-label="Restart game"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-ink transition-transform hover:bg-elevated active:scale-95"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={preferences.soundEnabled ? 'Mute sound' : 'Unmute sound'}
              aria-pressed={!preferences.soundEnabled}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-ink transition-transform hover:bg-elevated active:scale-95"
            >
              {preferences.soundEnabled ? (
                <Volume2 className="h-4 w-4 text-success" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4 text-muted" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => void handleToggleFavourite()}
              aria-label={fav ? 'Remove from favourites' : 'Add to favourites'}
              aria-pressed={fav}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card transition-transform hover:bg-elevated active:scale-95 ${
                fav ? 'text-rose-400' : 'text-muted'
              }`}
            >
              <Heart className="h-4 w-4" fill={fav ? 'currentColor' : 'none'} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setShowInstructions(true)}
              aria-label="Game instructions"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-ink transition-transform hover:bg-elevated active:scale-95"
            >
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Mobile compact score bar */}
        <div className="flex items-center justify-between border-t border-border/60 px-3 py-1.5 text-xs sm:hidden">
          <div className="flex items-center gap-3 tabular-nums">
            <span>
              <span className="text-muted">{meta.scoreLabel ?? 'Score'}: </span>
              <strong className="font-bold text-ink">{Number.isFinite(score) ? score : 0}</strong>
            </span>
            <span>
              <span className="text-muted">Best: </span>
              <strong className="font-bold text-accent-cyan">
                {bestScore !== null && Number.isFinite(bestScore) ? bestScore : '--'}
              </strong>
            </span>
          </div>
          <span className="text-[11px] font-semibold text-muted tabular-nums">
            {fav ? 'Saved ♥' : ''}
          </span>
        </div>

        {/* Optional control strip (Difficulty / Mode / Level) */}
        {showControlStrip && (
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-t border-border/60 bg-primary/40 px-3 py-1.5 sm:px-4">
            {meta.supportsDifficulty && (
              <div
                className="flex shrink-0 items-center rounded-full border border-border bg-card p-0.5"
                role="group"
                aria-label="Difficulty"
              >
                {(['easy', 'medium', 'hard'] as const).map((levelOpt) => {
                  const active = difficulty === levelOpt;
                  const fullLabel =
                    levelOpt === 'easy' ? 'Easy' : levelOpt === 'medium' ? 'Medium' : 'Hard';
                  return (
                    <button
                      key={levelOpt}
                      type="button"
                      onClick={() => requestDifficultyChange(levelOpt)}
                      aria-label={`${fullLabel} difficulty`}
                      aria-pressed={active}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
                        active ? 'bg-accent text-white' : 'text-muted hover:text-ink'
                      }`}
                    >
                      {fullLabel}
                    </button>
                  );
                })}
              </div>
            )}

            {meta.supportedModes === 'both' && (
              <div
                className="flex shrink-0 items-center rounded-full border border-border bg-card p-0.5"
                role="group"
                aria-label="Play mode"
              >
                <button
                  type="button"
                  onClick={() => requestModeChange('vs-ai')}
                  aria-pressed={mode === 'vs-ai'}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    mode === 'vs-ai' ? 'bg-accent-cyan text-slate-950' : 'text-muted hover:text-ink'
                  }`}
                >
                  vs AI
                </button>
                <button
                  type="button"
                  onClick={() => requestModeChange('pass-and-play')}
                  aria-pressed={mode === 'pass-and-play'}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    mode === 'pass-and-play'
                      ? 'bg-accent-cyan text-slate-950'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  2P Local
                </button>
              </div>
            )}

            {meta.supportsLevels && unlockedLevelCount > 1 && (
              <label className="flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-bold text-muted">
                <span>Level</span>
                <select
                  value={level}
                  onChange={(e) => requestLevelChange(Number(e.target.value))}
                  aria-label="Select level"
                  className="bg-transparent text-ink outline-none tabular-nums"
                >
                  {Array.from({ length: unlockedLevelCount }, (_, i) => i + 1).map((lv) => (
                    <option key={lv} value={lv} className="bg-secondary text-ink">
                      {lv}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        )}
      </header>

      {/* Main Play Stage */}
      <main className="relative flex min-h-0 flex-1 flex-col overflow-auto pb-safe">
        <GameErrorBoundary
          slug={meta.slug}
          resetKey={`${restartSignal}-${difficulty}-${mode}-${level}`}
          onRestart={handleRestart}
          onBack={handleBack}
        >
          <div className="flex min-h-0 flex-1 flex-col">
            <GameComponent
              key={`${meta.slug}-${restartSignal}-${difficulty}-${mode}-${level}`}
              difficulty={difficulty}
              mode={mode}
              level={level}
              paused={paused || showInstructions || Boolean(endState)}
              restartSignal={restartSignal}
              initialSaveState={sessionInitialSave}
              soundEnabled={preferences.soundEnabled}
              vibrationEnabled={preferences.vibrationEnabled}
              theme={preferences.theme}
              audio={audio}
              haptics={haptics}
              onScoreChange={handleScoreChange}
              onGameEnd={handleGameEnd}
              onSaveState={handleSaveState}
              onPauseRequest={handlePauseRequest}
            />
          </div>
        </GameErrorBoundary>

        {/* Pause Overlay */}
        {paused && !endState && !showInstructions && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Game paused"
            data-testid="pause-overlay"
            className="absolute inset-0 z-30 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm oa-fade-in"
          >
            <div className="oa-pop-in oa-pop-shadow w-full max-w-xs rounded-3xl border border-border bg-secondary p-6 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/15 text-accent">
                <Pause className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-extrabold text-ink">Paused</h2>
              <p className="mt-1 text-xs text-muted">{meta.title} is saved locally.</p>
              <div className="mt-5 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setPaused(false)}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-2.5 text-sm font-bold text-white transition-transform active:scale-95"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>Resume</span>
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-elevated"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Restart</span>
                </button>
                <button
                  type="button"
                  onClick={handleBack}
                  className="flex items-center justify-center gap-2 rounded-2xl px-4 py-2 text-xs font-semibold text-muted transition-colors hover:bg-elevated hover:text-ink"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Back to Arcade</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Game End Overlay */}
        {endState && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Game result"
            data-testid="game-end-overlay"
            className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm oa-fade-in"
          >
            <div className="oa-pop-in oa-pop-shadow w-full max-w-sm rounded-3xl border border-border bg-secondary p-6 text-center">
              <div
                className={`mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl ${
                  endState.payload.outcome === 'won'
                    ? 'bg-success/15 text-success'
                    : endState.payload.outcome === 'lost'
                      ? 'bg-danger/15 text-danger'
                      : 'bg-accent/15 text-accent'
                }`}
              >
                <Trophy className="h-7 w-7" aria-hidden="true" />
              </div>

              <h2 className="text-xl font-black tracking-tight text-ink">
                {getOutcomeTitle(endState.payload)}
              </h2>

              {endState.payload.summary && (
                <p className="mt-1 text-xs text-muted">{endState.payload.summary}</p>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                {endState.isNewBest && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2.5 py-1 text-[11px] font-bold text-warning">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    New Best!
                  </span>
                )}
                {endState.unlockedLevel && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-1 text-[11px] font-bold text-success">
                    Level {endState.unlockedLevel} Unlocked
                  </span>
                )}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-2xl border border-border bg-card p-3 tabular-nums">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                    {meta.scoreLabel ?? 'Score'}
                  </p>
                  <p className="mt-0.5 text-lg font-black text-ink">
                    {Number.isFinite(endState.payload.score) ? endState.payload.score : 0}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Time</p>
                  <p className="mt-0.5 text-lg font-black text-accent-cyan">
                    {formatPlaytime(endState.durationSec)}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-2">
                {canGoNextLevel && (
                  <button
                    type="button"
                    onClick={handleNextLevel}
                    className="flex items-center justify-center gap-1.5 rounded-2xl bg-success px-4 py-2.5 text-sm font-bold text-white transition-transform active:scale-95"
                  >
                    <span>Next Level</span>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleRestart}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-2.5 text-sm font-bold text-white transition-transform active:scale-95"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Play Again</span>
                </button>
                <button
                  type="button"
                  onClick={handleBack}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-elevated"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back to Arcade</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Instructions Modal */}
      {showInstructions && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="oa-rules-title"
          className="fixed inset-0 z-[55] flex items-end justify-center bg-black/65 backdrop-blur-sm oa-fade-in sm:items-center sm:p-4"
          onClick={() => setShowInstructions(false)}
        >
          <div
            className="oa-slide-up oa-pop-shadow w-full max-w-md rounded-t-3xl border border-border bg-secondary p-5 pb-safe sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <h2 id="oa-rules-title" className="text-base font-extrabold text-ink">
                  How to Play — {meta.title}
                </h2>
                <p className="mt-0.5 text-xs text-muted">{meta.description}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                aria-label="Close instructions"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-elevated hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="max-h-[55vh] space-y-4 overflow-y-auto pr-1">
              <div>
                <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-accent-cyan">
                  Rules
                </h3>
                <ul className="space-y-1.5 text-sm leading-relaxed text-ink/90">
                  {meta.rules.map((rule, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-border bg-card p-3">
                <h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-accent">
                  Controls
                </h3>
                <p className="text-xs leading-relaxed text-ink/90">
                  <strong className="font-semibold">Touch:</strong> {meta.controls.touch}
                </p>
                {meta.controls.keyboard && (
                  <p className="mt-1 text-xs leading-relaxed text-ink/90">
                    <strong className="font-semibold">Keyboard:</strong> {meta.controls.keyboard}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowInstructions(false)}
              className="mt-4 w-full rounded-2xl bg-accent px-4 py-2.5 text-sm font-bold text-white transition-transform active:scale-[0.98]"
            >
              Got It
            </button>
          </div>
        </div>
      )}

      {/* Confirm switching difficulty/mode/level mid-game */}
      <ConfirmModal
        open={Boolean(pendingAction)}
        title="Start a new round?"
        description="Switching this setting resets your current in-progress game. Your best score and stats are kept safe."
        confirmLabel="Start New"
        cancelLabel="Keep Playing"
        onConfirm={confirmPendingAction}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
}
