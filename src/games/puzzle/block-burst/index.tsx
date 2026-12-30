import { useEffect, useState } from 'react';
import type { GameProps } from '@/core/types';
import {
  BOARD_SIZE,
  canPlacePiece,
  createBlockBurstState,
  placePiece,
  type BlockBurstState,
  type BlockPiece,
} from './engine';

function PiecePreview({ piece, active, onClick }: { piece: BlockPiece; active: boolean; onClick: () => void }) {
  const maxR = Math.max(...piece.cells.map(([r]) => r)) + 1;
  const maxC = Math.max(...piece.cells.map(([, c]) => c)) + 1;
  const cellSet = new Set(piece.cells.map(([r, c]) => `${r},${c}`));

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={piece.placed}
      className={`flex h-20 w-20 items-center justify-center rounded-2xl border p-2 transition sm:h-24 sm:w-24 ${
        piece.placed
          ? 'border-border/30 bg-secondary/20 opacity-20'
          : active
            ? 'scale-105 border-accent-cyan bg-accent/20 shadow-[0_0_16px_rgba(0,200,255,0.3)]'
            : 'border-border bg-card hover:bg-elevated'
      }`}
      aria-label={piece.placed ? 'Placed block' : 'Select block shape'}
    >
      <div
        className="grid gap-0.5"
        style={{
          gridTemplateColumns: `repeat(${maxC}, 12px)`,
          gridTemplateRows: `repeat(${maxR}, 12px)`,
        }}
      >
        {Array.from({ length: maxR * maxC }, (_, i) => {
          const r = Math.floor(i / maxC);
          const c = i % maxC;
          const filled = cellSet.has(`${r},${c}`);
          return (
            <div
              key={i}
              className={`h-3 w-3 rounded-[3px] ${filled ? 'shadow-inner' : ''}`}
              style={filled ? { backgroundColor: piece.color, boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.4)' } : undefined}
            />
          );
        })}
      </div>
    </button>
  );
}

function isValidSave(s: unknown): s is BlockBurstState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<BlockBurstState>).board) && Array.isArray((s as Partial<BlockBurstState>).tray);
}

export default function BlockBurstGame({
  level,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<BlockBurstState>) {
  const [state, setState] = useState<BlockBurstState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createBlockBurstState(level)
  );
  const [hoverCell, setHoverCell] = useState<{ r: number; c: number } | null>(null);

  useEffect(() => {
    onScoreChange(state.score, {
      moves: state.moves,
      level: state.level,
      progressLabel: `Goal ${state.targetScore}`,
    });
  }, [state.score, state.moves, state.level, state.targetScore, onScoreChange]);

  const activePiece = state.selectedIdx !== null ? state.tray[state.selectedIdx] : null;
  const previewSet = new Set<string>();
  const previewValid =
    activePiece && !activePiece.placed && hoverCell
      ? canPlacePiece(state.board, activePiece, hoverCell.r, hoverCell.c)
      : false;
  if (activePiece && !activePiece.placed && hoverCell) {
    for (const [dr, dc] of activePiece.cells) {
      previewSet.add(`${hoverCell.r + dr},${hoverCell.c + dc}`);
    }
  }

  const handleCellTap = (r: number, c: number) => {
    if (paused || state.status !== 'playing' || state.selectedIdx === null) return;
    audio.unlock();
    const { next, placed, clearedLines } = placePiece(state, state.selectedIdx, r, c);
    if (!placed) {
      audio.play('invalid');
      haptics.trigger('error');
      return;
    }
    if (clearedLines > 0) {
      audio.play(clearedLines >= 2 ? 'combo' : 'clear');
      haptics.trigger('medium');
    } else {
      audio.play('place');
      haptics.trigger('light');
    }
    setState(next);
    setHoverCell(null);
    onSaveState(next, { score: next.score, moves: next.moves, level: next.level });
    if (next.status === 'won') {
      onGameEnd({
        outcome: 'won',
        score: next.score,
        moves: next.moves,
        level: next.level,
        unlockedNextLevel: true,
        summary: `Cleared level ${next.level} goal (${next.targetScore})!`,
      });
    } else if (next.status === 'gameover') {
      onGameEnd({
        outcome: 'gameover',
        score: next.score,
        moves: next.moves,
        level: next.level,
        summary: `No more space for tray blocks. Score: ${next.score}`,
      });
    }
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-3 select-none">
      <div className="flex w-full max-w-sm items-center justify-between text-xs">
        <span className="rounded-lg bg-card px-2.5 py-1 font-semibold text-muted tabular-nums">
          Goal: <strong className="text-accent-cyan">{state.score}/{state.targetScore}</strong>
        </span>
        {state.combo > 1 && (
          <span className="rounded-lg bg-warning/20 px-2.5 py-1 font-black text-warning">
            {state.combo}× COMBO
          </span>
        )}
      </div>

      <div
        className="grid aspect-square w-full max-w-sm gap-1 rounded-2xl border border-border bg-secondary p-2 shadow-xl"
        style={{ gridTemplateColumns: `repeat(${BOARD_SIZE}, minmax(0, 1fr))` }}
        onPointerLeave={() => setHoverCell(null)}
      >
        {state.board.flatMap((row, r) =>
          row.map((color, c) => {
            const key = `${r},${c}`;
            const inPreview = previewSet.has(key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleCellTap(r, c)}
                onPointerEnter={() => setHoverCell({ r, c })}
                aria-label={`Board cell ${r + 1},${c + 1}`}
                className={`rounded-md transition-all ${
                  color
                    ? 'shadow-inner'
                    : inPreview
                      ? previewValid
                        ? 'bg-accent-cyan/45 ring-1 ring-accent-cyan'
                        : 'bg-rose-500/35'
                      : 'bg-card/80 hover:bg-elevated'
                }`}
                style={
                  color
                    ? { backgroundColor: color, boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.35)' }
                    : undefined
                }
              />
            );
          })
        )}
      </div>

      <div className="flex items-center justify-center gap-3">
        {state.tray.map((piece, idx) => (
          <PiecePreview
            key={piece.id}
            piece={piece}
            active={state.selectedIdx === idx}
            onClick={() => {
              audio.play('select');
              setState((p) => ({ ...p, selectedIdx: idx }));
            }}
          />
        ))}
      </div>
      <p className="text-center text-xs text-muted">Tap a shape below, then tap the board to place it</p>
    </div>
  );
}
