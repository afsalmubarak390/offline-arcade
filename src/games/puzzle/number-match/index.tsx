import { useEffect, useState } from 'react';
import { Lightbulb, Plus } from 'lucide-react';
import type { GameProps } from '@/core/types';
import {
  addRemainingRow,
  createNumberMatchState,
  findHintPair,
  matchPair,
  NM_COLS,
  type NumberMatchState,
} from './engine';

const DIGIT_COLORS = [
  '',
  'text-rose-400',
  'text-orange-400',
  'text-amber-400',
  'text-lime-400',
  'text-emerald-400',
  'text-cyan-400',
  'text-sky-400',
  'text-violet-400',
  'text-pink-400',
];

function isValidSave(s: unknown): s is NumberMatchState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<NumberMatchState>).cells);
}

export default function NumberMatchGame({
  difficulty,
  level,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<NumberMatchState>) {
  const [state, setState] = useState<NumberMatchState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createNumberMatchState(level, difficulty)
  );
  const [hintPair, setHintPair] = useState<[number, number] | null>(null);

  const remaining = state.cells.filter((v) => v > 0).length;

  useEffect(() => {
    onScoreChange(state.score, {
      moves: state.moves,
      level: state.level,
      progressLabel: `${remaining} left`,
    });
  }, [state.score, state.moves, state.level, remaining, onScoreChange]);

  const handleTap = (idx: number) => {
    if (paused || state.status !== 'playing' || state.cells[idx] === 0) return;
    audio.unlock();
    setHintPair(null);
    if (state.selected === null) {
      audio.play('select');
      setState((p) => ({ ...p, selected: idx }));
      return;
    }
    if (state.selected === idx) {
      setState((p) => ({ ...p, selected: null }));
      return;
    }
    const { next, matched } = matchPair(state, state.selected, idx);
    if (!matched) {
      audio.play('invalid');
      haptics.trigger('error');
      setState((p) => ({ ...p, selected: idx }));
      return;
    }
    audio.play(next.status === 'won' ? 'win' : 'clear');
    haptics.trigger(next.status === 'won' ? 'win' : 'light');
    setState(next);
    onSaveState(next, { score: next.score, moves: next.moves, level: next.level });
    if (next.status === 'won') {
      onGameEnd({
        outcome: 'won',
        score: next.score,
        moves: next.moves,
        level: next.level,
        unlockedNextLevel: true,
        summary: `Cleared the entire board!`,
      });
    } else if (next.status === 'gameover') {
      onGameEnd({
        outcome: 'gameover',
        score: next.score,
        moves: next.moves,
        level: next.level,
        summary: `No more pairs left. Score: ${next.score}`,
      });
    }
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-start gap-3 p-3 select-none">
      <div className="flex w-full max-w-md items-center justify-between gap-2 text-xs">
        <span className="rounded-lg bg-card px-2.5 py-1.5 font-semibold text-muted tabular-nums">
          Remaining: <strong className="text-ink">{remaining}</strong>
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              const pair = findHintPair(state.cells);
              setHintPair(pair);
              audio.play(pair ? 'hint' : 'invalid');
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-warning/40 bg-warning/15 px-2.5 py-1.5 font-bold text-warning"
          >
            <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
            Hint
          </button>
          <button
            type="button"
            disabled={state.addRowsLeft <= 0 || paused}
            onClick={() => {
              const next = addRemainingRow(state);
              setHintPair(null);
              audio.play('click');
              setState(next);
              onSaveState(next, { score: next.score, moves: next.moves, level: next.level });
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-accent-cyan/40 bg-accent-cyan/15 px-2.5 py-1.5 font-bold text-accent-cyan disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add ({state.addRowsLeft})
          </button>
        </div>
      </div>

      {hintPair && (
        <p className="text-center text-xs font-semibold text-warning">
          Hint: match {state.cells[hintPair[0]]} &amp; {state.cells[hintPair[1]]}!
        </p>
      )}

      <div
        className="grid w-full max-w-md gap-1 rounded-2xl border border-border bg-secondary p-2 shadow-xl"
        style={{ gridTemplateColumns: `repeat(${NM_COLS}, minmax(0, 1fr))` }}
      >
        {state.cells.map((val, idx) => {
          const isSel = state.selected === idx;
          const isHint = hintPair ? hintPair[0] === idx || hintPair[1] === idx : false;
          return (
            <button
              key={idx}
              type="button"
              disabled={val === 0}
              onClick={() => handleTap(idx)}
              aria-label={val ? `Number ${val}` : 'Cleared cell'}
              className={`flex aspect-square items-center justify-center rounded-lg text-lg font-black tabular-nums transition ${
                val === 0
                  ? 'bg-primary/25 text-transparent'
                  : isSel
                    ? 'scale-105 bg-accent text-white ring-2 ring-accent-cyan'
                    : isHint
                      ? 'bg-warning/30 text-warning ring-2 ring-warning'
                      : `bg-card hover:bg-elevated ${DIGIT_COLORS[val]}`
              }`}
            >
              {val || ''}
            </button>
          );
        })}
      </div>

      <p className="text-center text-xs text-muted">
        Match equal numbers or pairs summing to 10 (adjacent, diagonal, or wrapping rows).
      </p>
    </div>
  );
}
