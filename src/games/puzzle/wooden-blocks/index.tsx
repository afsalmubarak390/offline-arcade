import { useEffect, useState } from 'react';
import type { GameProps } from '@/core/types';
import {
  canPlaceWood,
  createWoodenBlocksState,
  placeWoodPiece,
  WOOD_BOARD_SIZE,
  type WoodenBlocksState,
} from './engine';

function isValidSave(s: unknown): s is WoodenBlocksState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<WoodenBlocksState>).board) && Array.isArray((s as Partial<WoodenBlocksState>).tray);
}

export default function WoodenBlocksGame({
  level,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<WoodenBlocksState>) {
  const [state, setState] = useState<WoodenBlocksState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createWoodenBlocksState(level)
  );
  const [hover, setHover] = useState<{ r: number; c: number } | null>(null);

  useEffect(() => {
    onScoreChange(state.score, {
      moves: state.moves,
      level: state.level,
      progressLabel: `Goal ${state.targetScore}`,
    });
  }, [state.score, state.moves, state.level, state.targetScore, onScoreChange]);

  const active = state.selectedIdx !== null ? state.tray[state.selectedIdx] : null;
  const preview = new Set<string>();
  const valid = active && !active.placed && hover ? canPlaceWood(state.board, active, hover.r, hover.c) : false;
  if (active && !active.placed && hover) {
    for (const [dr, dc] of active.cells) preview.add(`${hover.r + dr},${hover.c + dc}`);
  }

  const handlePlace = (r: number, c: number) => {
    if (paused || state.status !== 'playing' || state.selectedIdx === null) return;
    audio.unlock();
    const { next, placed, clearedCount } = placeWoodPiece(state, state.selectedIdx, r, c);
    if (!placed) {
      audio.play('invalid');
      haptics.trigger('error');
      return;
    }
    audio.play(clearedCount > 0 ? (clearedCount >= 2 ? 'combo' : 'clear') : 'place');
    haptics.trigger(clearedCount > 0 ? 'medium' : 'light');
    setState(next);
    setHover(null);
    onSaveState(next, { score: next.score, moves: next.moves, level: next.level });
    if (next.status === 'won') {
      onGameEnd({
        outcome: 'won',
        score: next.score,
        moves: next.moves,
        level: next.level,
        unlockedNextLevel: true,
        summary: `Reached level ${next.level} wooden block goal!`,
      });
    } else if (next.status === 'gameover') {
      onGameEnd({
        outcome: 'gameover',
        score: next.score,
        moves: next.moves,
        level: next.level,
        summary: `Board full! Final score: ${next.score}`,
      });
    }
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-3 select-none">
      <div className="flex w-full max-w-sm items-center justify-between text-xs">
        <span className="rounded-lg bg-card px-2.5 py-1 font-semibold text-muted tabular-nums">
          Goal: <strong className="text-amber-400">{state.score}/{state.targetScore}</strong>
        </span>
        {state.streak > 1 && (
          <span className="rounded-lg bg-amber-500/20 px-2.5 py-1 font-black text-amber-300">
            STREAK ×{state.streak}
          </span>
        )}
      </div>

      <div
        className="grid aspect-square w-full max-w-sm gap-0.5 rounded-2xl border-2 border-amber-700/60 bg-[#3a2618] p-2 shadow-xl"
        style={{ gridTemplateColumns: `repeat(${WOOD_BOARD_SIZE}, minmax(0, 1fr))` }}
        onPointerLeave={() => setHover(null)}
      >
        {state.board.flatMap((row, r) =>
          row.map((val, c) => {
            const boxShade = (Math.floor(r / 3) + Math.floor(c / 3)) % 2 === 0;
            const inPrev = preview.has(`${r},${c}`);
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => handlePlace(r, c)}
                onPointerEnter={() => setHover({ r, c })}
                aria-label={`Wood cell ${r + 1},${c + 1}`}
                className={`rounded-[4px] transition ${
                  val === 1
                    ? 'bg-gradient-to-br from-amber-400 via-amber-500 to-amber-700 shadow-[inset_0_2px_3px_rgba(255,255,255,0.45)]'
                    : inPrev
                      ? valid
                        ? 'bg-amber-300/55 ring-1 ring-amber-200'
                        : 'bg-rose-500/40'
                      : boxShade
                        ? 'bg-[#5c3d28]/70 hover:bg-[#6e4a32]'
                        : 'bg-[#4b3120]/70 hover:bg-[#5c3d28]'
                }`}
              />
            );
          })
        )}
      </div>

      <div className="flex items-center justify-center gap-3">
        {state.tray.map((piece, idx) => {
          const maxR = Math.max(...piece.cells.map(([r]) => r)) + 1;
          const maxC = Math.max(...piece.cells.map(([, c]) => c)) + 1;
          const set = new Set(piece.cells.map(([r, c]) => `${r},${c}`));
          return (
            <button
              key={piece.id}
              type="button"
              disabled={piece.placed}
              onClick={() => {
                audio.play('select');
                setState((p) => ({ ...p, selectedIdx: idx }));
              }}
              aria-label={piece.placed ? 'Placed wood block' : 'Select wood block'}
              className={`flex h-20 w-20 items-center justify-center rounded-2xl border p-2 transition sm:h-24 sm:w-24 ${
                piece.placed
                  ? 'border-border/20 opacity-20'
                  : state.selectedIdx === idx
                    ? 'scale-105 border-amber-400 bg-amber-500/15 shadow-lg'
                    : 'border-border bg-card'
              }`}
            >
              <div
                className="grid gap-0.5"
                style={{ gridTemplateColumns: `repeat(${maxC}, 12px)`, gridTemplateRows: `repeat(${maxR}, 12px)` }}
              >
                {Array.from({ length: maxR * maxC }, (_, i) => {
                  const rr = Math.floor(i / maxC);
                  const cc = i % maxC;
                  return (
                    <div
                      key={i}
                      className={`h-3 w-3 rounded-[2px] ${
                        set.has(`${rr},${cc}`)
                          ? 'bg-gradient-to-br from-amber-300 to-amber-600'
                          : ''
                      }`}
                    />
                  );
                })}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
