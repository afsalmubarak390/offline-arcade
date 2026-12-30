import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eraser, Lightbulb, Pencil } from 'lucide-react';
import type { GameProps } from '@/core/types';
import { useKeyboard } from '@/shared/useKeyboard';
import {
  applyHint,
  countFilled,
  createSudokuState,
  getConflicts,
  placeDigit,
  type SudokuState,
} from './engine';

function isValidSudokuSave(s: unknown): s is SudokuState {
  if (!s || typeof s !== 'object') return false;
  const o = s as Partial<SudokuState>;
  return Array.isArray(o.board) && o.board.length === 81 && Array.isArray(o.solution) && o.solution.length === 81;
}

export default function SudokuGame({
  difficulty,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<SudokuState>) {
  const [state, setState] = useState<SudokuState>(() =>
    isValidSudokuSave(initialSaveState?.state)
      ? initialSaveState.state
      : createSudokuState(difficulty)
  );

  const conflicts = useMemo(() => getConflicts(state.board), [state.board]);
  const filled = useMemo(() => countFilled(state.board), [state.board]);

  useEffect(() => {
    onScoreChange(state.score, {
      moves: state.moves,
      progressLabel: `${filled}/81 filled`,
    });
  }, [state.score, state.moves, filled, onScoreChange]);

  const handleDigit = useCallback(
    (digit: number) => {
      if (paused || state.solved) return;
      const { next, isError, changed } = placeDigit(state, digit);
      if (!changed) {
        audio.play('invalid');
        return;
      }
      audio.unlock();
      if (isError) {
        audio.play('error');
        haptics.trigger('error');
      } else if (digit === 0) {
        audio.play('click');
        haptics.trigger('tap');
      } else {
        audio.play('place');
        haptics.trigger('light');
      }
      setState(next);
      onSaveState(next, { score: next.score, moves: next.moves });

      if (next.solved) {
        onGameEnd({
          outcome: 'won',
          score: next.score,
          moves: next.moves,
          summary: `Solved ${difficulty} Sudoku with ${next.mistakes} mistake(s)!`,
        });
      }
    },
    [paused, state, audio, haptics, onSaveState, onGameEnd, difficulty]
  );

  const handleHint = () => {
    if (paused || state.solved) return;
    const next = applyHint(state);
    audio.play('hint');
    haptics.trigger('light');
    setState(next);
    onSaveState(next, { score: next.score, moves: next.moves });
    if (next.solved) {
      onGameEnd({
        outcome: 'won',
        score: next.score,
        moves: next.moves,
        summary: `Solved ${difficulty} Sudoku using ${next.hintsUsed} hint(s).`,
      });
    }
  };

  useKeyboard(
    (e) => {
      if (e.key >= '1' && e.key <= '9') {
        handleDigit(Number(e.key));
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        handleDigit(0);
      } else if (e.key === 'n' || e.key === 'N') {
        setState((prev) => ({ ...prev, notesMode: !prev.notesMode }));
      } else if (state.selected !== null) {
        const r = Math.floor(state.selected / 9);
        const c = state.selected % 9;
        if (e.key === 'ArrowUp') setState((p) => ({ ...p, selected: ((r + 8) % 9) * 9 + c }));
        else if (e.key === 'ArrowDown') setState((p) => ({ ...p, selected: ((r + 1) % 9) * 9 + c }));
        else if (e.key === 'ArrowLeft') setState((p) => ({ ...p, selected: r * 9 + ((c + 8) % 9) }));
        else if (e.key === 'ArrowRight') setState((p) => ({ ...p, selected: r * 9 + ((c + 1) % 9) }));
      }
    },
    { paused, preventDefaultKeys: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] }
  );

  const selRow = state.selected !== null ? Math.floor(state.selected / 9) : -1;
  const selCol = state.selected !== null ? state.selected % 9 : -1;
  const selBoxR = selRow >= 0 ? Math.floor(selRow / 3) : -1;
  const selBoxC = selCol >= 0 ? Math.floor(selCol / 3) : -1;
  const selVal = state.selected !== null ? state.board[state.selected] : 0;

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-3 select-none">
      <div className="flex w-full max-w-md items-center justify-between text-xs text-muted">
        <span className="rounded-lg bg-card px-2.5 py-1 font-semibold tabular-nums">
          Mistakes: <strong className={state.mistakes > 0 ? 'text-rose-400' : 'text-ink'}>{state.mistakes}</strong>
        </span>
        <span className="rounded-lg bg-card px-2.5 py-1 font-semibold tabular-nums">
          Filled: <strong className="text-accent-cyan">{filled}/81</strong>
        </span>
        <span className="rounded-lg bg-card px-2.5 py-1 font-semibold tabular-nums">
          Hints: <strong className="text-warning">{state.hintsUsed}</strong>
        </span>
      </div>

      <div className="grid aspect-square w-full max-w-md grid-cols-9 overflow-hidden rounded-xl border-2 border-accent/70 bg-secondary shadow-xl">
        {state.board.map((val, idx) => {
          const r = Math.floor(idx / 9);
          const c = idx % 9;
          const isSelected = state.selected === idx;
          const isPeer =
            selRow === r ||
            selCol === c ||
            (selBoxR === Math.floor(r / 3) && selBoxC === Math.floor(c / 3));
          const isSameVal = selVal !== 0 && val === selVal;
          const isConflict = conflicts.has(idx);
          const isFixed = state.fixed[idx];
          const isWrong = !isFixed && val !== 0 && val !== state.solution[idx];
          const borderR = c === 2 || c === 5 ? 'border-r-2 border-r-accent/60' : 'border-r border-r-border/60';
          const borderB = r === 2 || r === 5 ? 'border-b-2 border-b-accent/60' : 'border-b border-b-border/60';

          let bg = 'bg-card/40';
          if (isSelected) bg = 'bg-accent/40';
          else if (isSameVal) bg = 'bg-accent-cyan/25';
          else if (isPeer) bg = 'bg-elevated/55';
          if (isConflict && !isSelected) bg = 'bg-rose-500/20';

          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                audio.play('tap');
                setState((p) => ({ ...p, selected: idx }));
              }}
              aria-label={`Row ${r + 1} Column ${c + 1}${val ? `, ${val}` : ', empty'}`}
              className={`relative flex items-center justify-center text-base font-bold tabular-nums transition-colors sm:text-lg ${borderR} ${borderB} ${bg} ${
                isFixed
                  ? 'text-ink'
                  : isConflict || isWrong
                    ? 'text-rose-400'
                    : 'text-accent-cyan'
              }`}
            >
              {val !== 0 ? (
                val
              ) : state.notes[idx].length > 0 ? (
                <span className="grid h-full w-full grid-cols-3 grid-rows-3 p-0.5 text-[7px] leading-none text-muted">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                    <span key={n} className="flex items-center justify-center">
                      {state.notes[idx].includes(n) ? n : ''}
                    </span>
                  ))}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="flex w-full max-w-md items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setState((p) => ({ ...p, notesMode: !p.notesMode }))}
          aria-pressed={state.notesMode}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
            state.notesMode
              ? 'border-accent bg-accent text-white'
              : 'border-border bg-card text-ink'
          }`}
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          Notes {state.notesMode ? 'ON' : 'OFF'}
        </button>
        <button
          type="button"
          onClick={() => handleDigit(0)}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-bold text-ink active:scale-95"
        >
          <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
          Erase
        </button>
        <button
          type="button"
          onClick={handleHint}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-warning/40 bg-warning/15 px-3 py-2 text-xs font-bold text-warning active:scale-95"
        >
          <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
          Hint
        </button>
      </div>

      <div className="grid w-full max-w-md grid-cols-9 gap-1.5">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => handleDigit(d)}
            className="flex h-11 items-center justify-center rounded-xl border border-border bg-card text-lg font-extrabold text-ink shadow active:scale-95"
          >
            {d}
          </button>
        ))}
      </div>
    </div>
  );
}
