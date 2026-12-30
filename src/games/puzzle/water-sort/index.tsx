import { useEffect, useState } from 'react';
import { Plus, Undo2 } from 'lucide-react';
import type { GameProps } from '@/core/types';
import {
  addSpareTube,
  canPour,
  createWaterSortState,
  LIQUID_COLORS,
  pourTube,
  TUBE_CAPACITY,
  undoWaterSort,
  type WaterSortState,
} from './engine';

function isValidSave(s: unknown): s is WaterSortState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<WaterSortState>).tubes);
}

export default function WaterSortGame({
  difficulty,
  level,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<WaterSortState>) {
  const [state, setState] = useState<WaterSortState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createWaterSortState(level, difficulty)
  );

  useEffect(() => {
    const completeTubes = state.tubes.filter(
      (t) => t.length === TUBE_CAPACITY && t.every((c) => c === t[0])
    ).length;
    onScoreChange(state.score, {
      moves: state.moves,
      level: state.level,
      progressLabel: `${completeTubes} sorted`,
    });
  }, [state.score, state.moves, state.level, state.tubes, onScoreChange]);

  const handleTapTube = (idx: number) => {
    if (paused || state.won) return;
    audio.unlock();

    if (state.selected === null) {
      if (state.tubes[idx].length === 0) {
        audio.play('invalid');
        return;
      }
      audio.play('select');
      haptics.trigger('tap');
      setState((p) => ({ ...p, selected: idx }));
      return;
    }

    if (state.selected === idx) {
      setState((p) => ({ ...p, selected: null }));
      return;
    }

    if (!canPour(state.tubes, state.selected, idx)) {
      audio.play('invalid');
      haptics.trigger('error');
      setState((p) => ({ ...p, selected: state.tubes[idx].length > 0 ? idx : null }));
      return;
    }

    const { next } = pourTube(state, state.selected, idx);
    audio.play(next.won ? 'win' : 'move');
    haptics.trigger(next.won ? 'win' : 'light');
    setState(next);
    onSaveState(next, { score: next.score, moves: next.moves, level: next.level });

    if (next.won) {
      onGameEnd({
        outcome: 'won',
        score: next.score,
        moves: next.moves,
        level: next.level,
        unlockedNextLevel: true,
        summary: `Sorted all tubes in ${next.moves} pours!`,
      });
    }
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 p-4 select-none">
      <div className="flex w-full max-w-md items-center justify-between text-xs">
        <span className="rounded-lg bg-card px-2.5 py-1.5 font-semibold text-muted tabular-nums">
          Pours: <strong className="text-ink">{state.moves}</strong>
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              const prev = undoWaterSort(state);
              audio.play('click');
              setState(prev);
              onSaveState(prev, { score: prev.score, moves: prev.moves, level: prev.level });
            }}
            disabled={state.history.length === 0 || paused}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 font-bold text-ink active:scale-95 disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            Undo
          </button>
          <button
            type="button"
            onClick={() => {
              const next = addSpareTube(state);
              audio.play('hint');
              setState(next);
              onSaveState(next, { score: next.score, moves: next.moves, level: next.level });
            }}
            disabled={state.extraTubeUsed || paused}
            className="inline-flex items-center gap-1 rounded-lg border border-accent-cyan/40 bg-accent-cyan/15 px-2.5 py-1.5 font-bold text-accent-cyan active:scale-95 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            + Tube
          </button>
        </div>
      </div>

      <div className="flex w-full max-w-md flex-wrap items-end justify-center gap-3.5 py-4">
        {state.tubes.map((tube, idx) => {
          const isSelected = state.selected === idx;
          const isComplete = tube.length === TUBE_CAPACITY && tube.every((c) => c === tube[0]);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleTapTube(idx)}
              aria-label={`Tube ${idx + 1} (${tube.length}/${TUBE_CAPACITY})`}
              className={`relative flex h-40 w-12 flex-col-reverse overflow-hidden rounded-b-full border-2 p-0.5 transition-all duration-200 sm:h-44 sm:w-14 ${
                isSelected
                  ? '-translate-y-4 border-accent-cyan shadow-[0_12px_24px_rgba(0,200,255,0.35)]'
                  : isComplete
                    ? 'border-success shadow-[0_0_16px_rgba(34,197,94,0.45)]'
                    : 'border-slate-400/50 bg-slate-900/50'
              }`}
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-white/15" />
              {tube.map((colorIdx, slot) => (
                <div
                  key={slot}
                  className="h-1/4 w-full transition-all duration-200 first:rounded-b-full"
                  style={{
                    background: LIQUID_COLORS[colorIdx % LIQUID_COLORS.length],
                    boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.28)',
                  }}
                />
              ))}
            </button>
          );
        })}
      </div>

      <p className="text-center text-xs text-muted">
        Tap a tube to pick it up, then tap a matching colour or empty tube to pour.
      </p>
    </div>
  );
}
