import { useEffect, useMemo, useState } from 'react';
import type { GameProps } from '@/core/types';
import {
  checkLineSelection,
  createWordSearchState,
  type WordSearchState,
} from './engine';

function isValidSave(s: unknown): s is WordSearchState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<WordSearchState>).grid) && Array.isArray((s as Partial<WordSearchState>).words);
}

export default function WordSearchGame({
  difficulty,
  level,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<WordSearchState>) {
  const [state, setState] = useState<WordSearchState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createWordSearchState(level, difficulty)
  );

  const cellHighlight = useMemo(() => {
    const map = new Map<string, string>();
    for (const w of state.words) {
      if (!w.found) continue;
      for (const cell of w.cells) {
        map.set(`${cell.r},${cell.c}`, w.color);
      }
    }
    return map;
  }, [state.words]);

  const foundCount = state.words.filter((w) => w.found).length;

  useEffect(() => {
    onScoreChange(state.score, {
      level: state.level,
      progressLabel: `${state.theme} • ${foundCount}/${state.words.length}`,
    });
  }, [state.score, state.level, state.theme, foundCount, state.words.length, onScoreChange]);

  const handleCellTap = (r: number, c: number) => {
    if (paused || state.won) return;
    audio.unlock();
    if (!state.selectionStart) {
      audio.play('select');
      setState((p) => ({ ...p, selectionStart: { r, c } }));
      return;
    }
    if (state.selectionStart.r === r && state.selectionStart.c === c) {
      setState((p) => ({ ...p, selectionStart: null }));
      return;
    }
    const { next, foundWord } = checkLineSelection(state, state.selectionStart, { r, c });
    if (foundWord) {
      audio.play(next.won ? 'win' : 'score');
      haptics.trigger(next.won ? 'win' : 'light');
    } else {
      audio.play('invalid');
    }
    setState(next);
    onSaveState(next, { score: next.score, level: next.level });
    if (next.won) {
      onGameEnd({
        outcome: 'won',
        score: next.score,
        level: next.level,
        unlockedNextLevel: true,
        summary: `Found every ${next.theme} word!`,
      });
    }
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-3 select-none">
      <div className="flex w-full max-w-md items-center justify-between gap-2 text-xs font-bold">
        <span className="rounded-lg bg-card px-2.5 py-1.5 text-teal-300">Theme: {state.theme}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={paused || state.won}
            onClick={() => {
              const target = state.words.find((w) => !w.found);
              if (!target) return;
              audio.unlock();
              audio.play('hint');
              setState((p) => ({ ...p, selectionStart: target.cells[0] }));
            }}
            className="rounded-lg border border-warning/40 bg-warning/15 px-2.5 py-1.5 font-bold text-warning active:scale-95"
          >
            Hint
          </button>
          <span className="rounded-lg bg-card px-2.5 py-1.5 text-ink tabular-nums">
            Found: {foundCount}/{state.words.length}
          </span>
        </div>
      </div>

      {state.selectionStart && (
        <p className="text-center text-xs font-semibold text-warning">
          Start selected: row {state.selectionStart.r + 1}, col {state.selectionStart.c + 1} — tap the end letter!
        </p>
      )}

      {/* Word Bank */}
      <div className="flex w-full max-w-md flex-wrap justify-center gap-1.5">
        {state.words.map((w) => (
          <span
            key={w.word}
            className={`rounded-full px-2.5 py-1 text-xs font-extrabold transition ${
              w.found ? 'line-through opacity-55 text-slate-950' : 'bg-card text-ink border border-border'
            }`}
            style={w.found ? { backgroundColor: w.color } : undefined}
          >
            {w.word}
          </span>
        ))}
      </div>

      {/* Letter Grid */}
      <div
        className="grid aspect-square w-full max-w-md gap-1 rounded-2xl border border-border bg-secondary p-2 shadow-xl"
        style={{ gridTemplateColumns: `repeat(${state.size}, minmax(0, 1fr))` }}
      >
        {state.grid.flatMap((row, r) =>
          row.map((ch, c) => {
            const key = `${r},${c}`;
            const hiColor = cellHighlight.get(key);
            const isStart = state.selectionStart?.r === r && state.selectionStart?.c === c;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleCellTap(r, c)}
                aria-label={`Letter ${ch} at ${r + 1},${c + 1}`}
                className={`flex items-center justify-center rounded-md text-sm font-black transition sm:text-base ${
                  isStart
                    ? 'scale-105 bg-accent text-white ring-2 ring-accent-cyan'
                    : hiColor
                      ? 'text-slate-950'
                      : 'bg-card text-ink hover:bg-elevated'
                }`}
                style={hiColor && !isStart ? { backgroundColor: hiColor } : undefined}
              >
                {ch}
              </button>
            );
          })
        )}
      </div>

      <p className="text-center text-xs text-muted">
        Tap the first letter and last letter of a word in any straight line (horizontal, vertical, or diagonal).
      </p>
    </div>
  );
}
