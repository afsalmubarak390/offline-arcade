import { useCallback, useEffect, useState } from 'react';
import { Undo2 } from 'lucide-react';
import type { GameProps } from '@/core/types';
import { useKeyboard } from '@/shared/useKeyboard';
import { useSwipe } from '@/shared/useSwipe';
import {
  createInitialState,
  getMaxTile,
  moveState,
  undoState,
  type Direction,
  type State2048,
} from './engine';

const TILE_STYLES: Record<number, { bg: string; fg: string; glow?: string }> = {
  0: { bg: 'bg-secondary/70', fg: 'text-transparent' },
  2: { bg: 'bg-[#2c3142]', fg: 'text-slate-100' },
  4: { bg: 'bg-[#383f56]', fg: 'text-amber-100' },
  8: { bg: 'bg-gradient-to-br from-amber-500 to-orange-600', fg: 'text-white' },
  16: { bg: 'bg-gradient-to-br from-orange-500 to-red-500', fg: 'text-white' },
  32: { bg: 'bg-gradient-to-br from-rose-500 to-pink-600', fg: 'text-white' },
  64: { bg: 'bg-gradient-to-br from-red-500 to-rose-700', fg: 'text-white' },
  128: { bg: 'bg-gradient-to-br from-violet-500 to-purple-600', fg: 'text-white', glow: 'shadow-[0_0_18px_rgba(139,92,246,0.45)]' },
  256: { bg: 'bg-gradient-to-br from-indigo-500 to-violet-600', fg: 'text-white', glow: 'shadow-[0_0_20px_rgba(99,102,241,0.5)]' },
  512: { bg: 'bg-gradient-to-br from-sky-500 to-blue-600', fg: 'text-white', glow: 'shadow-[0_0_22px_rgba(14,165,233,0.5)]' },
  1024: { bg: 'bg-gradient-to-br from-cyan-400 to-teal-500', fg: 'text-slate-950', glow: 'shadow-[0_0_24px_rgba(0,200,255,0.55)]' },
  2048: { bg: 'bg-gradient-to-br from-amber-300 to-yellow-500', fg: 'text-slate-950', glow: 'shadow-[0_0_28px_rgba(245,158,11,0.65)]' },
  4096: { bg: 'bg-gradient-to-br from-emerald-400 to-cyan-400', fg: 'text-slate-950', glow: 'shadow-[0_0_28px_rgba(34,197,94,0.65)]' },
};

function isValidSave(s: unknown): s is State2048 {
  if (!s || typeof s !== 'object') return false;
  const o = s as Partial<State2048>;
  return Array.isArray(o.grid) && o.grid.length === 4 && typeof o.score === 'number';
}

export default function Game2048({
  difficulty,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<State2048>) {
  const [state, setState] = useState<State2048>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createInitialState(difficulty)
  );
  const [showWinChoice, setShowWinChoice] = useState(false);

  useEffect(() => {
    onScoreChange(state.score, {
      moves: state.moves,
      progressLabel: `Max ${getMaxTile(state.grid)} / ${state.target}`,
    });
  }, [state.score, state.moves, state.grid, state.target, onScoreChange]);

  const applyMove = useCallback(
    (dir: Direction) => {
      if (paused || showWinChoice || state.gameOver) return;
      const { next, moved, gained, newlyWon } = moveState(state, dir);
      if (!moved) {
        audio.play('invalid');
        return;
      }
      audio.unlock();
      if (gained > 0) {
        audio.play(gained >= 64 ? 'combo' : 'merge');
        haptics.trigger(gained >= 64 ? 'medium' : 'light');
      } else {
        audio.play('move');
        haptics.trigger('tap');
      }
      setState(next);
      onSaveState(next, { score: next.score, moves: next.moves });

      if (newlyWon) {
        setShowWinChoice(true);
        audio.play('win');
        haptics.trigger('win');
      } else if (next.gameOver) {
        onGameEnd({
          outcome: next.won ? 'won' : 'gameover',
          score: next.score,
          moves: next.moves,
          summary: `Highest tile: ${getMaxTile(next.grid)} in ${next.moves} moves`,
        });
      }
    },
    [paused, showWinChoice, state, audio, haptics, onSaveState, onGameEnd]
  );

  const handleUndo = () => {
    if (paused || state.history.length === 0) return;
    const prev = undoState(state);
    audio.play('click');
    haptics.trigger('tap');
    setState(prev);
    onSaveState(prev, { score: prev.score, moves: prev.moves });
  };

  useKeyboard(
    (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') applyMove('left');
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') applyMove('right');
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') applyMove('up');
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') applyMove('down');
      else if (e.key === 'z' || e.key === 'Z') handleUndo();
    },
    { paused: paused || showWinChoice, preventDefaultKeys: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] }
  );

  const swipe = useSwipe({
    thresholdPx: 22,
    enabled: !paused && !showWinChoice && !state.gameOver,
    onSwipe: applyMove,
  });

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-4 select-none">
      <div className="flex w-full max-w-sm items-center justify-between text-xs text-muted">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-card px-2.5 py-1 font-bold text-ink">
            Target: <span className="text-warning">{state.target}</span>
          </span>
          <span className="rounded-lg bg-card px-2.5 py-1 font-semibold tabular-nums">
            Moves: {state.moves}
          </span>
        </div>
        <button
          type="button"
          onClick={handleUndo}
          disabled={state.history.length === 0 || paused}
          className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 font-semibold text-ink transition active:scale-95 disabled:opacity-40"
        >
          <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
          Undo
        </button>
      </div>

      <div
        className="relative aspect-square w-full max-w-sm touch-none rounded-2xl border border-border bg-card p-2.5 shadow-xl"
        data-testid="grid-2048"
        {...swipe}
      >
        <div className="grid h-full w-full grid-cols-4 grid-rows-4 gap-2.5">
          {state.grid.flatMap((row, r) =>
            row.map((value, c) => {
              const idx = r * 4 + c;
              const style = TILE_STYLES[value] ?? {
                bg: 'bg-gradient-to-br from-fuchsia-500 to-cyan-400',
                fg: 'text-slate-950',
                glow: 'shadow-[0_0_28px_rgba(232,121,249,0.6)]',
              };
              const isMerged = state.lastMerged.includes(idx);
              const sizeClass =
                value >= 1024 ? 'text-xl sm:text-2xl' : value >= 128 ? 'text-2xl sm:text-3xl' : 'text-3xl';
              return (
                <div
                  key={idx}
                  data-value={value}
                  className={`flex items-center justify-center rounded-xl font-black tracking-tight tabular-nums transition-transform duration-150 ${style.bg} ${style.fg} ${style.glow ?? ''} ${sizeClass} ${isMerged ? 'scale-105' : 'scale-100'}`}
                >
                  {value > 0 ? value : ''}
                </div>
              );
            })
          )}
        </div>

        {showWinChoice && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl bg-black/75 p-4 text-center backdrop-blur-sm">
            <p className="text-2xl font-black text-warning">You hit {state.target}!</p>
            <p className="text-xs text-slate-300">Keep sliding for a higher score or finish your winning run.</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = { ...state, keepPlaying: true };
                  setState(next);
                  setShowWinChoice(false);
                  onSaveState(next, { score: next.score, moves: next.moves });
                }}
                className="rounded-xl bg-accent px-4 py-2 text-sm font-bold text-white"
              >
                Keep Playing
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowWinChoice(false);
                  onGameEnd({
                    outcome: 'won',
                    score: state.score,
                    moves: state.moves,
                    summary: `Reached ${state.target} in ${state.moves} moves!`,
                  });
                }}
                className="rounded-xl bg-success px-4 py-2 text-sm font-bold text-slate-950"
              >
                Finish Run
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-1.5 sm:hidden" aria-label="Directional controls">
        <div />
        <button
          type="button"
          onClick={() => applyMove('up')}
          aria-label="Move up"
          className="h-10 w-12 rounded-xl border border-border bg-card text-sm font-bold text-ink active:scale-95"
        >
          ▲
        </button>
        <div />
        <button
          type="button"
          onClick={() => applyMove('left')}
          aria-label="Move left"
          className="h-10 w-12 rounded-xl border border-border bg-card text-sm font-bold text-ink active:scale-95"
        >
          ◀
        </button>
        <button
          type="button"
          onClick={() => applyMove('down')}
          aria-label="Move down"
          className="h-10 w-12 rounded-xl border border-border bg-card text-sm font-bold text-ink active:scale-95"
        >
          ▼
        </button>
        <button
          type="button"
          onClick={() => applyMove('right')}
          aria-label="Move right"
          className="h-10 w-12 rounded-xl border border-border bg-card text-sm font-bold text-ink active:scale-95"
        >
          ▶
        </button>
      </div>
      <p className="text-center text-xs text-muted">Swipe board, use arrow keys/WASD, or tap D-pad</p>
    </div>
  );
}
