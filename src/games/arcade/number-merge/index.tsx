import { useEffect, useState } from 'react';
import type { GameProps } from '@/core/types';
import { useKeyboard } from '@/shared/useKeyboard';
import {
  createNumberMergeState,
  dropInLane,
  NM_HEIGHT,
  NM_LANES,
  type NumberMergeState,
} from './engine';

const VAL_BG: Record<number, string> = {
  2: 'bg-indigo-500',
  4: 'bg-sky-500',
  8: 'bg-cyan-500',
  16: 'bg-teal-500',
  32: 'bg-emerald-500',
  64: 'bg-lime-500 text-slate-950',
  128: 'bg-amber-500 text-slate-950',
  256: 'bg-orange-500',
  512: 'bg-rose-500',
  1024: 'bg-pink-500',
  2048: 'bg-violet-500',
};

function isValidSave(s: unknown): s is NumberMergeState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<NumberMergeState>).grid);
}

export default function NumberMergeGame({
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<NumberMergeState>) {
  const [state, setState] = useState<NumberMergeState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createNumberMergeState()
  );

  useEffect(() => {
    onScoreChange(state.score, {
      moves: state.moves,
      progressLabel: `Max ${state.maxVal}`,
    });
  }, [state.score, state.moves, state.maxVal, onScoreChange]);

  const handleDrop = (lane: number) => {
    if (paused || state.gameOver) return;
    audio.unlock();
    const { next, dropped, merges } = dropInLane(state, lane);
    if (!dropped) {
      audio.play('invalid');
      return;
    }
    audio.play(merges > 1 ? 'combo' : merges === 1 ? 'merge' : 'place');
    haptics.trigger(merges > 0 ? 'medium' : 'tap');
    setState(next);
    onSaveState(next, { score: next.score, moves: next.moves });
    if (next.gameOver) {
      onGameEnd({
        outcome: 'gameover',
        score: next.score,
        moves: next.moves,
        summary: `Highest merged block: ${next.maxVal}`,
      });
    }
  };

  useKeyboard(
    (e) => {
      if (e.key >= '1' && e.key <= '5') handleDrop(Number(e.key) - 1);
    },
    { paused }
  );

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-3 select-none">
      <div className="flex w-full max-w-sm items-center justify-between rounded-2xl border border-border bg-card px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs text-muted">
          <span>Drop:</span>
          <span className={`flex h-11 w-11 items-center justify-center rounded-xl text-lg font-black text-white shadow ${VAL_BG[state.current] ?? 'bg-fuchsia-500'}`}>
            {state.current}
          </span>
        </div>
        {state.combo > 1 && (
          <span className="rounded-full bg-warning/20 px-2.5 py-0.5 text-xs font-black text-warning">
            {state.combo}× CHAIN
          </span>
        )}
        <div className="flex items-center gap-2 text-xs text-muted">
          <span>Next:</span>
          <span className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-black text-white opacity-80 ${VAL_BG[state.next] ?? 'bg-fuchsia-500'}`}>
            {state.next}
          </span>
        </div>
      </div>

      <div
        className="grid w-full max-w-sm gap-1.5 rounded-2xl border border-border bg-secondary p-2 shadow-2xl"
        style={{ gridTemplateColumns: `repeat(${NM_LANES}, minmax(0, 1fr))` }}
      >
        {state.grid.map((col, ci) => (
          <button
            key={ci}
            type="button"
            disabled={paused || state.gameOver}
            onClick={() => handleDrop(ci)}
            aria-label={`Drop into lane ${ci + 1}`}
            className="flex flex-col-reverse gap-1 rounded-xl bg-primary/40 p-1 transition hover:bg-accent/15 active:scale-[0.98]"
          >
            {Array.from({ length: NM_HEIGHT }, (_, ri) => {
              const val = col[ri];
              return (
                <div
                  key={ri}
                  className={`flex aspect-square items-center justify-center rounded-lg text-sm font-black tabular-nums transition ${
                    val > 0
                      ? `${VAL_BG[val] ?? 'bg-fuchsia-500'} text-white shadow`
                      : 'bg-card/35'
                  }`}
                >
                  {val > 0 ? val : ''}
                </div>
              );
            })}
          </button>
        ))}
      </div>

      <p className="text-center text-xs text-muted">Tap any column (or keys 1–5) to drop &amp; merge matching blocks</p>
    </div>
  );
}
