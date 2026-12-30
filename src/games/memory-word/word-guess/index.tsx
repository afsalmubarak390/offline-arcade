import { useCallback, useEffect, useMemo, useState } from 'react';
import type { GameProps } from '@/core/types';
import { useKeyboard } from '@/shared/useKeyboard';
import {
  createWordGuessState,
  submitGuess,
  type LetterMark,
  type WordGuessState,
} from './engine';

const KB_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

const MARK_STYLE: Record<LetterMark, string> = {
  correct: 'bg-success text-slate-950 border-success',
  present: 'bg-warning text-slate-950 border-warning',
  absent: 'bg-slate-700/80 text-slate-300 border-slate-600',
};

function isValidSave(s: unknown): s is WordGuessState {
  if (!s || typeof s !== 'object') return false;
  return typeof (s as Partial<WordGuessState>).target === 'string' && Array.isArray((s as Partial<WordGuessState>).guesses);
}

export default function WordGuessGame({
  difficulty,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<WordGuessState>) {
  const [state, setState] = useState<WordGuessState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createWordGuessState(difficulty, false)
  );

  const keyMarks = useMemo(() => {
    const map = new Map<string, LetterMark>();
    const rank: Record<LetterMark, number> = { absent: 1, present: 2, correct: 3 };
    for (const row of state.guesses) {
      for (let i = 0; i < 5; i++) {
        const ch = row.word[i];
        const m = row.marks[i];
        const prev = map.get(ch);
        if (!prev || rank[m] > rank[prev]) map.set(ch, m);
      }
    }
    return map;
  }, [state.guesses]);

  useEffect(() => {
    onScoreChange(state.score, {
      moves: state.guesses.length,
      progressLabel: `${state.guesses.length}/${state.maxGuesses} tries`,
    });
  }, [state.score, state.guesses.length, state.maxGuesses, onScoreChange]);

  const handleKey = useCallback(
    (key: string) => {
      if (paused || state.status !== 'playing') return;
      audio.unlock();
      if (key === 'ENTER') {
        const { next, submitted } = submitGuess(state);
        if (!submitted) {
          audio.play('invalid');
          setState(next);
          return;
        }
        audio.play(next.status === 'won' ? 'win' : next.status === 'lost' ? 'lose' : 'place');
        haptics.trigger(next.status === 'won' ? 'win' : 'light');
        setState(next);
        onSaveState(next, { score: next.score, moves: next.guesses.length });
        if (next.status !== 'playing') {
          onGameEnd({
            outcome: next.status === 'won' ? 'won' : 'lost',
            score: next.score,
            moves: next.guesses.length,
            summary: next.message,
          });
        }
      } else if (key === 'BACK') {
        if (state.current.length > 0) {
          audio.play('tap');
          setState((p) => ({ ...p, current: p.current.slice(0, -1) }));
        }
      } else if (/^[A-Z]$/.test(key) && state.current.length < 5) {
        audio.play('tap');
        setState((p) => ({ ...p, current: p.current + key }));
      }
    },
    [paused, state, audio, haptics, onSaveState, onGameEnd]
  );

  useKeyboard(
    (e) => {
      if (e.key === 'Enter') handleKey('ENTER');
      else if (e.key === 'Backspace') handleKey('BACK');
      else if (/^[a-zA-Z]$/.test(e.key)) handleKey(e.key.toUpperCase());
    },
    { paused }
  );

  return (
    <div className="flex flex-1 flex-col items-center justify-between gap-2.5 p-3 select-none">
      <div className="flex items-center gap-2 text-xs">
        <span className="rounded-lg bg-card px-2.5 py-1 font-semibold text-muted">{state.message}</span>
        <button
          type="button"
          onClick={() => {
            const next = createWordGuessState(difficulty, !state.daily);
            audio.play('click');
            setState(next);
            onSaveState(next, { score: 0, moves: 0 });
          }}
          className="rounded-lg border border-border bg-card px-2.5 py-1 font-bold text-accent-cyan"
        >
          {state.daily ? 'Random' : 'Daily'}
        </button>
      </div>

      {/* Guess Grid */}
      <div className="grid w-full max-w-[270px] gap-1.5">
        {Array.from({ length: state.maxGuesses }, (_, ri) => {
          const submittedRow = state.guesses[ri];
          const isCurrent = ri === state.guesses.length && state.status === 'playing';
          return (
            <div key={ri} className="grid grid-cols-5 gap-1.5">
              {Array.from({ length: 5 }, (_, ci) => {
                const ch = submittedRow
                  ? submittedRow.word[ci]
                  : isCurrent
                    ? state.current[ci] ?? ''
                    : '';
                const mark = submittedRow?.marks[ci];
                return (
                  <div
                    key={ci}
                    className={`flex aspect-square items-center justify-center rounded-xl border-2 text-2xl font-black transition ${
                      mark
                        ? MARK_STYLE[mark]
                        : ch
                          ? 'border-accent bg-secondary/70 text-ink scale-105'
                          : 'border-border bg-secondary/70 text-ink'
                    }`}
                  >
                    {ch}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* On-screen Keyboard */}
      <div className="flex w-full max-w-md flex-col gap-1.5 pb-1">
        {KB_ROWS.map((row, ri) => (
          <div key={row} className="flex justify-center gap-1">
            {ri === 2 && (
              <button
                type="button"
                onClick={() => handleKey('ENTER')}
                className="rounded-lg bg-accent px-2.5 py-3 text-[11px] font-black text-white active:scale-95"
              >
                OK
              </button>
            )}
            {row.split('').map((ch) => {
              const m = keyMarks.get(ch);
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => handleKey(ch)}
                  className={`flex h-11 min-w-[28px] flex-1 max-w-[36px] items-center justify-center rounded-lg border text-xs font-extrabold transition active:scale-95 ${
                    m ? MARK_STYLE[m] : 'border-border bg-card text-ink'
                  }`}
                >
                  {ch}
                </button>
              );
            })}
            {ri === 2 && (
              <button
                type="button"
                onClick={() => handleKey('BACK')}
                aria-label="Backspace"
                className="rounded-lg bg-elevated px-2.5 py-3 text-xs font-black text-ink active:scale-95"
              >
                ⌫
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
