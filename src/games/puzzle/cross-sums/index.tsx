import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eraser, Lightbulb } from 'lucide-react';
import type { GameProps } from '@/core/types';
import { useKeyboard } from '@/shared/useKeyboard';
import {
  createCrossSumsState,
  evaluateRuns,
  hintCrossSum,
  setCrossSumValue,
  type CrossSumsState,
} from './engine';

function isValidSave(s: unknown): s is CrossSumsState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<CrossSumsState>).grid) && Array.isArray((s as Partial<CrossSumsState>).runs);
}

export default function CrossSumsGame({
  difficulty,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<CrossSumsState>) {
  const [state, setState] = useState<CrossSumsState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createCrossSumsState(difficulty)
  );

  const { badRuns, satisfiedRuns } = useMemo(() => evaluateRuns(state), [state]);
  const highlightedCells = useMemo(() => {
    const set = new Set<string>();
    const run = state.runs.find((r) => r.id === state.highlightedRunId);
    if (run) {
      for (const cell of run.cells) set.add(`${cell.r},${cell.c}`);
    }
    return set;
  }, [state.runs, state.highlightedRunId]);

  const errorCells = useMemo(() => {
    const set = new Set<string>();
    for (const run of state.runs) {
      if (badRuns.has(run.id)) {
        for (const cell of run.cells) set.add(`${cell.r},${cell.c}`);
      }
    }
    return set;
  }, [state.runs, badRuns]);

  useEffect(() => {
    onScoreChange(state.score, {
      moves: state.moves,
      progressLabel: `${satisfiedRuns.size}/${state.runs.length} runs`,
    });
  }, [state.score, state.moves, satisfiedRuns.size, state.runs.length, onScoreChange]);

  const handleDigit = useCallback(
    (digit: number) => {
      if (paused || state.solved) return;
      const next = setCrossSumValue(state, digit);
      audio.unlock();
      audio.play(next.solved ? 'win' : digit === 0 ? 'click' : 'place');
      haptics.trigger(next.solved ? 'win' : 'light');
      setState(next);
      onSaveState(next, { score: next.score, moves: next.moves });
      if (next.solved) {
        onGameEnd({
          outcome: 'won',
          score: next.score,
          moves: next.moves,
          summary: `Completed all ${next.runs.length} sum runs!`,
        });
      }
    },
    [paused, state, audio, haptics, onSaveState, onGameEnd]
  );

  useKeyboard(
    (e) => {
      if (e.key >= '1' && e.key <= '9') handleDigit(Number(e.key));
      else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') handleDigit(0);
    },
    { paused }
  );

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-3 select-none">
      <div className="flex w-full max-w-sm items-center justify-between text-xs text-muted">
        <span className="rounded-lg bg-card px-2.5 py-1 font-semibold tabular-nums">
          Runs: <strong className="text-success">{satisfiedRuns.size}/{state.runs.length}</strong>
        </span>
        <span className="rounded-lg bg-card px-2.5 py-1 font-semibold tabular-nums">
          Hints: <strong className="text-warning">{state.hintsUsed}</strong>
        </span>
      </div>

      <div
        className="grid aspect-square w-full max-w-sm gap-0.5 rounded-2xl border-2 border-emerald-500/40 bg-slate-950 p-1.5 shadow-xl"
        style={{ gridTemplateColumns: `repeat(${state.cols}, minmax(0, 1fr))` }}
      >
        {state.grid.flatMap((row) =>
          row.map((cell) => {
            const key = `${cell.row},${cell.col}`;
            if (cell.type === 'black') {
              return <div key={key} className="rounded-md bg-slate-900/90" />;
            }
            if (cell.type === 'clue') {
              const acrossRunId = `a-${cell.row}-${cell.col}`;
              const downRunId = `d-${cell.row}-${cell.col}`;
              const targetId = cell.across ? acrossRunId : downRunId;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    setState((p) => ({
                      ...p,
                      highlightedRunId:
                        p.highlightedRunId === acrossRunId && cell.down
                          ? downRunId
                          : p.highlightedRunId === targetId
                            ? null
                            : targetId,
                    }))
                  }
                  aria-label={`Clue ${cell.across ? `across ${cell.across}` : ''} ${cell.down ? `down ${cell.down}` : ''}`}
                  className="relative overflow-hidden rounded-md bg-slate-800 text-[10px] font-extrabold text-amber-300 sm:text-xs"
                >
                  <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                    <line x1="0" y1="0" x2="100" y2="100" stroke="rgba(148,163,184,0.35)" strokeWidth="2" />
                  </svg>
                  {cell.across !== undefined && (
                    <span className={`absolute top-1 right-1 leading-none ${satisfiedRuns.has(acrossRunId) ? 'text-success' : badRuns.has(acrossRunId) ? 'text-rose-400' : 'text-amber-300'}`}>
                      {cell.across}
                    </span>
                  )}
                  {cell.down !== undefined && (
                    <span className={`absolute bottom-1 left-1 leading-none ${satisfiedRuns.has(downRunId) ? 'text-success' : badRuns.has(downRunId) ? 'text-rose-400' : 'text-cyan-300'}`}>
                      {cell.down}
                    </span>
                  )}
                </button>
              );
            }
            const isSelected = state.selected?.r === cell.row && state.selected?.c === cell.col;
            const isHi = highlightedCells.has(key);
            const isErr = errorCells.has(key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  audio.play('tap');
                  setState((p) => ({ ...p, selected: { r: cell.row, c: cell.col }, highlightedRunId: null }));
                }}
                aria-label={`Cell ${cell.row},${cell.col} value ${cell.value || 'empty'}`}
                className={`flex items-center justify-center rounded-md text-xl font-black tabular-nums transition-colors ${
                  isSelected
                    ? 'bg-accent/45 ring-2 ring-accent-cyan text-white'
                    : isErr
                      ? 'bg-rose-500/25 text-rose-300'
                      : isHi
                        ? 'bg-emerald-500/25 text-emerald-100'
                        : 'bg-card text-ink'
                }`}
              >
                {cell.value ? cell.value : ''}
              </button>
            );
          })
        )}
      </div>

      <div className="flex w-full max-w-sm gap-2">
        <button
          type="button"
          onClick={() => handleDigit(0)}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-card py-2 text-xs font-bold text-ink active:scale-95"
        >
          <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </button>
        <button
          type="button"
          onClick={() => {
            if (paused || state.solved) return;
            const next = hintCrossSum(state);
            audio.play('hint');
            setState(next);
            onSaveState(next, { score: next.score, moves: next.moves });
            if (next.solved) {
              onGameEnd({ outcome: 'won', score: next.score, moves: next.moves });
            }
          }}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-warning/40 bg-warning/15 py-2 text-xs font-bold text-warning active:scale-95"
        >
          <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
          Hint
        </button>
      </div>

      <div className="grid w-full max-w-sm grid-cols-9 gap-1.5">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => handleDigit(d)}
            className="flex h-11 items-center justify-center rounded-xl border border-border bg-card text-lg font-extrabold text-ink active:scale-95"
          >
            {d}
          </button>
        ))}
      </div>
    </div>
  );
}
