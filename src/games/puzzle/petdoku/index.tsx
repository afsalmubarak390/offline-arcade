import { useEffect, useMemo, useState } from 'react';
import { Eraser, Lightbulb } from 'lucide-react';
import type { GameProps } from '@/core/types';
import { useKeyboard } from '@/shared/useKeyboard';
import {
  createPetdokuState,
  getPetdokuConflicts,
  PET_TOKENS,
  placePet,
  type PetdokuState,
} from './engine';

function isValidSave(s: unknown): s is PetdokuState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<PetdokuState>).board) && Array.isArray((s as Partial<PetdokuState>).solution);
}

export default function PetdokuGame({
  difficulty,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<PetdokuState>) {
  const [state, setState] = useState<PetdokuState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createPetdokuState(difficulty)
  );
  const conflicts = useMemo(() => getPetdokuConflicts(state), [state]);
  const tokens = PET_TOKENS.slice(0, state.size);

  useEffect(() => {
    const filled = state.board.filter((v) => v > 0).length;
    onScoreChange(state.score, {
      moves: state.moves,
      progressLabel: `${filled}/${state.size * state.size} pets`,
    });
  }, [state.score, state.moves, state.board, state.size, onScoreChange]);

  const handleToken = (id: number) => {
    if (paused || state.solved) return;
    const { next, isError } = placePet(state, id);
    if (next === state) return;
    audio.unlock();
    audio.play(next.solved ? 'win' : isError ? 'error' : id === 0 ? 'click' : 'place');
    haptics.trigger(next.solved ? 'win' : isError ? 'error' : 'light');
    setState(next);
    onSaveState(next, { score: next.score, moves: next.moves });
    if (next.solved) {
      onGameEnd({
        outcome: 'won',
        score: next.score,
        moves: next.moves,
        summary: `Placed every pet in the ${next.size}×${next.size} puzzle!`,
      });
    }
  };

  useKeyboard(
    (e) => {
      const num = Number(e.key);
      if (num >= 1 && num <= state.size) handleToken(num);
      else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') handleToken(0);
    },
    { paused }
  );

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-3 select-none">
      <div className="flex w-full max-w-md items-center justify-between text-xs text-muted">
        <span className="rounded-lg bg-card px-2.5 py-1 font-semibold tabular-nums">
          Mistakes: <strong className={state.mistakes > 0 ? 'text-rose-400' : 'text-ink'}>{state.mistakes}</strong>
        </span>
        <span className="rounded-lg bg-card px-2.5 py-1 font-semibold">
          {state.size}×{state.size} Grid
        </span>
      </div>

      <div
        className="grid aspect-square w-full max-w-md overflow-hidden rounded-2xl border-2 border-rose-400/50 bg-secondary shadow-xl"
        style={{ gridTemplateColumns: `repeat(${state.size}, minmax(0, 1fr))` }}
      >
        {state.board.map((val, idx) => {
          const r = Math.floor(idx / state.size);
          const c = idx % state.size;
          const tok = val > 0 ? PET_TOKENS[val - 1] : null;
          const isSel = state.selected === idx;
          const isBad = conflicts.has(idx);
          const borderR = (c + 1) % state.boxC === 0 && c < state.size - 1 ? 'border-r-2 border-r-rose-400/50' : 'border-r border-r-border/50';
          const borderB = (r + 1) % state.boxR === 0 && r < state.size - 1 ? 'border-b-2 border-b-rose-400/50' : 'border-b border-b-border/50';
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                audio.play('tap');
                setState((p) => ({ ...p, selected: idx }));
              }}
              aria-label={`Cell ${r + 1},${c + 1}${tok ? ` ${tok.name}` : ' empty'}`}
              className={`flex items-center justify-center transition-colors ${borderR} ${borderB} ${
                isSel
                  ? 'bg-accent/35 ring-2 ring-inset ring-accent-cyan'
                  : isBad
                    ? 'bg-rose-500/25'
                    : state.fixed[idx]
                      ? 'bg-card/85'
                      : 'bg-card/35'
              } ${state.size === 9 ? 'text-xl sm:text-2xl' : 'text-3xl'}`}
            >
              {tok ? <span role="img" aria-label={tok.name}>{tok.icon}</span> : null}
            </button>
          );
        })}
      </div>

      <div className="flex w-full max-w-md gap-2">
        <button
          type="button"
          onClick={() => handleToken(0)}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-card py-2 text-xs font-bold text-ink"
        >
          <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </button>
        <button
          type="button"
          onClick={() => {
            if (paused || state.solved) return;
            const target = state.selected !== null && state.board[state.selected] !== state.solution[state.selected]
              ? state.selected
              : state.board.findIndex((v, i) => v !== state.solution[i]);
            if (target === -1) return;
            const { next } = placePet({ ...state, selected: target, hintsUsed: state.hintsUsed + 1 }, state.solution[target]);
            audio.play('hint');
            setState(next);
            onSaveState(next, { score: next.score, moves: next.moves });
            if (next.solved) onGameEnd({ outcome: 'won', score: next.score, moves: next.moves });
          }}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-warning/40 bg-warning/15 py-2 text-xs font-bold text-warning"
        >
          <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
          Hint
        </button>
      </div>

      <div className="flex w-full max-w-md flex-wrap justify-center gap-1.5">
        {tokens.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => handleToken(t.id)}
            aria-label={t.name}
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-card text-2xl shadow active:scale-95"
            style={{ borderBottomColor: t.color, borderBottomWidth: 3 }}
          >
            {t.icon}
          </button>
        ))}
      </div>
    </div>
  );
}
