import { useEffect, useState } from 'react';
import { Plus, Undo2 } from 'lucide-react';
import type { GameProps } from '@/core/types';
import {
  BOLT_CAPACITY,
  canMoveNut,
  createNutsAndBoltsState,
  moveNut,
  NUT_COLORS,
  type NutsAndBoltsState,
} from './engine';

function isValidSave(s: unknown): s is NutsAndBoltsState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<NutsAndBoltsState>).bolts);
}

export default function NutsAndBoltsGame({
  difficulty,
  level,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<NutsAndBoltsState>) {
  const [state, setState] = useState<NutsAndBoltsState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createNutsAndBoltsState(level, difficulty)
  );

  useEffect(() => {
    const done = state.bolts.filter(
      (b) => b.length === BOLT_CAPACITY && b.every((c) => c === b[0])
    ).length;
    onScoreChange(state.score, {
      moves: state.moves,
      level: state.level,
      progressLabel: `${done} bolts sorted`,
    });
  }, [state.score, state.moves, state.level, state.bolts, onScoreChange]);

  const handleTap = (idx: number) => {
    if (paused || state.won) return;
    audio.unlock();
    if (state.selected === null) {
      if (state.bolts[idx].length === 0) {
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
    if (!canMoveNut(state.bolts, state.selected, idx)) {
      audio.play('invalid');
      haptics.trigger('error');
      setState((p) => ({ ...p, selected: state.bolts[idx].length > 0 ? idx : null }));
      return;
    }
    const { next } = moveNut(state, state.selected, idx);
    audio.play(next.won ? 'win' : 'place');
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
        summary: `Sorted all nuts in ${next.moves} moves!`,
      });
    }
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 p-4 select-none">
      <div className="flex w-full max-w-md items-center justify-between text-xs">
        <span className="rounded-lg bg-card px-2.5 py-1.5 font-semibold text-muted tabular-nums">
          Moves: <strong className="text-ink">{state.moves}</strong>
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={state.history.length === 0 || paused}
            onClick={() => {
              const prev: NutsAndBoltsState = {
                ...state,
                bolts: state.history[state.history.length - 1],
                history: state.history.slice(0, -1),
                moves: Math.max(0, state.moves - 1),
                selected: null,
              };
              audio.play('click');
              setState(prev);
              onSaveState(prev, { score: prev.score, moves: prev.moves, level: prev.level });
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 font-bold text-ink disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            Undo
          </button>
          <button
            type="button"
            disabled={state.extraBoltUsed || paused}
            onClick={() => {
              const next: NutsAndBoltsState = {
                ...state,
                bolts: [...state.bolts, []],
                extraBoltUsed: true,
                selected: null,
              };
              audio.play('hint');
              setState(next);
              onSaveState(next, { score: next.score, moves: next.moves, level: next.level });
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-400/15 px-2.5 py-1.5 font-bold text-sky-300 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            + Bolt
          </button>
        </div>
      </div>

      <div className="flex w-full max-w-md flex-wrap items-end justify-center gap-4 py-4">
        {state.bolts.map((bolt, idx) => {
          const isSelected = state.selected === idx;
          const isDone = bolt.length === BOLT_CAPACITY && bolt.every((c) => c === bolt[0]);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleTap(idx)}
              aria-label={`Bolt ${idx + 1} (${bolt.length}/${BOLT_CAPACITY})`}
              className={`relative flex h-36 w-14 flex-col-reverse items-center justify-start pb-2 pt-3 transition-transform duration-200 ${
                isSelected ? '-translate-y-4' : ''
              }`}
            >
              {/* Threaded shaft */}
              <div
                className={`absolute bottom-2 top-1 w-3.5 rounded-t-md border border-slate-500/50 bg-gradient-to-r from-slate-500 via-slate-300 to-slate-600 ${
                  isDone ? 'ring-2 ring-success' : isSelected ? 'ring-2 ring-accent-cyan' : ''
                }`}
              />
              {/* Base flange */}
              <div className="absolute bottom-0 h-2.5 w-14 rounded-full bg-gradient-to-b from-slate-300 to-slate-600 shadow-md" />
              {/* Hex Nuts */}
              <div className="relative z-10 flex flex-col-reverse gap-1 pb-1">
                {bolt.map((colorIdx, slot) => (
                  <div
                    key={slot}
                    className="h-6 w-11 rounded-md border border-white/30 shadow-md"
                    style={{
                      background: `linear-gradient(180deg, ${NUT_COLORS[colorIdx % NUT_COLORS.length]} 0%, ${NUT_COLORS[colorIdx % NUT_COLORS.length]}bb 100%)`,
                    }}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>

      <p className="text-center text-xs text-muted">
        Tap a bolt to lift its top hex nut, then tap a matching bolt or empty bolt to thread it.
      </p>
    </div>
  );
}
