import { useEffect, useRef, useState } from 'react';
import { Bomb, Flag, Shovel } from 'lucide-react';
import type { GameProps } from '@/core/types';
import {
  countFlags,
  countRevealedSafe,
  createMinesweeperState,
  revealCell,
  toggleFlag,
  type MinesweeperState,
} from './engine';

const NUM_COLORS = [
  '',
  'text-sky-400',
  'text-emerald-400',
  'text-rose-400',
  'text-violet-400',
  'text-amber-400',
  'text-cyan-400',
  'text-pink-400',
  'text-slate-300',
];

function isValidSave(s: unknown): s is MinesweeperState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<MinesweeperState>).board);
}

export default function MinesweeperGame({
  difficulty,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<MinesweeperState>) {
  const [state, setState] = useState<MinesweeperState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createMinesweeperState(difficulty)
  );
  const longPressRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressFiredRef = useRef(false);

  const flags = countFlags(state.board);
  const safeTotal = state.rows * state.cols - state.mines;
  const revealedSafe = countRevealedSafe(state.board);

  useEffect(() => {
    onScoreChange(state.score, {
      moves: state.moves,
      progressLabel: `${state.mines - flags} mines left`,
    });
  }, [state.score, state.moves, state.mines, flags, onScoreChange]);

  useEffect(() => {
    return () => {
      if (longPressRef.current) clearTimeout(longPressRef.current);
    };
  }, []);

  const handleFlag = (r: number, c: number) => {
    if (paused || state.status !== 'playing' || state.board[r][c].revealed) return;
    audio.unlock();
    const next = toggleFlag(state, r, c);
    audio.play('select');
    haptics.trigger('light');
    setState(next);
    onSaveState(next, { score: next.score, moves: next.moves });
  };

  const handleReveal = (r: number, c: number) => {
    if (paused || state.status !== 'playing') return;
    audio.unlock();
    if (state.flagMode) {
      handleFlag(r, c);
      return;
    }
    const { next, changed } = revealCell(state, r, c);
    if (!changed) return;
    if (next.status === 'lost') {
      audio.play('lose');
      haptics.trigger('heavy');
    } else if (next.status === 'won') {
      audio.play('win');
      haptics.trigger('win');
    } else {
      audio.play('tap');
      haptics.trigger('tap');
    }
    setState(next);
    onSaveState(next, { score: next.score, moves: next.moves });
    if (next.status !== 'playing') {
      onGameEnd({
        outcome: next.status === 'won' ? 'won' : 'lost',
        score: next.score,
        moves: next.moves,
        summary:
          next.status === 'won'
            ? `Cleared all ${safeTotal} safe cells!`
            : `Hit a mine after uncovering ${countRevealedSafe(next.board)}/${safeTotal} safe cells.`,
      });
    }
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-3 select-none">
      <div className="flex w-full max-w-md items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span
            data-testid="mine-counter"
            className="inline-flex items-center gap-1.5 rounded-lg bg-card px-2.5 py-1.5 font-bold text-ink tabular-nums"
          >
            <Bomb className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
            {state.mines - flags}
          </span>
          <span className="rounded-lg bg-card px-2.5 py-1.5 font-semibold text-muted tabular-nums">
            {revealedSafe}/{safeTotal}
          </span>
        </div>

        <div className="flex rounded-xl border border-border bg-card p-0.5">
          <button
            type="button"
            onClick={() => setState((p) => ({ ...p, flagMode: false }))}
            aria-pressed={!state.flagMode}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-bold transition ${
              !state.flagMode ? 'bg-accent text-white' : 'text-muted'
            }`}
          >
            <Shovel className="h-3.5 w-3.5" aria-hidden="true" />
            Dig
          </button>
          <button
            type="button"
            onClick={() => setState((p) => ({ ...p, flagMode: true }))}
            aria-pressed={state.flagMode}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-bold transition ${
              state.flagMode ? 'bg-warning text-slate-950' : 'text-muted'
            }`}
          >
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            Flag
          </button>
        </div>
      </div>

      <div
        className="grid aspect-square w-full max-w-md gap-0.5 rounded-2xl border border-border bg-secondary p-1.5 shadow-xl"
        style={{ gridTemplateColumns: `repeat(${state.cols}, minmax(0, 1fr))` }}
      >
        {state.board.flatMap((row, r) =>
          row.map((cell, c) => {
            const isBoom = state.exploded?.r === r && state.exploded?.c === c;
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => {
                  if (longPressFiredRef.current) {
                    longPressFiredRef.current = false;
                    return;
                  }
                  handleReveal(r, c);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  handleFlag(r, c);
                }}
                onPointerDown={() => {
                  longPressFiredRef.current = false;
                  if (longPressRef.current) clearTimeout(longPressRef.current);
                  longPressRef.current = setTimeout(() => {
                    longPressFiredRef.current = true;
                    handleFlag(r, c);
                  }, 420);
                }}
                onPointerUp={() => {
                  if (longPressRef.current) clearTimeout(longPressRef.current);
                }}
                onPointerLeave={() => {
                  if (longPressRef.current) clearTimeout(longPressRef.current);
                }}
                aria-label={`Cell ${r + 1},${c + 1}${cell.flagged ? ' flagged' : cell.revealed ? (cell.mine ? ' mine' : ` ${cell.adjacent}`) : ' hidden'}`}
                className={`flex items-center justify-center rounded-[4px] font-black tabular-nums transition-colors ${
                  state.cols >= 12 ? 'text-xs' : 'text-sm'
                } ${
                  cell.revealed
                    ? cell.mine
                      ? isBoom
                        ? 'bg-rose-600 text-white'
                        : 'bg-rose-500/25 text-rose-300'
                      : 'bg-primary/80'
                    : 'bg-card hover:bg-elevated active:scale-95 border border-white/5'
                }`}
              >
                {cell.revealed ? (
                  cell.mine ? (
                    <Bomb className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : cell.adjacent > 0 ? (
                    <span className={NUM_COLORS[cell.adjacent]}>{cell.adjacent}</span>
                  ) : null
                ) : cell.flagged ? (
                  <Flag className="h-3.5 w-3.5 text-warning" fill="currentColor" aria-hidden="true" />
                ) : null}
              </button>
            );
          })
        )}
      </div>

      <p className="text-center text-xs text-muted">
        Tap to reveal • Long-press, right-click, or toggle Flag mode to mark mines
      </p>
    </div>
  );
}
