import { useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Heart } from 'lucide-react';
import type { GameProps } from '@/core/types';
import {
  createPointersState,
  tapPointerTile,
  type ArrowDir,
  type PointersState,
} from './engine';

function DirIcon({ dir }: { dir: ArrowDir }) {
  if (dir === 'up') return <ArrowUp className="h-6 w-6" aria-hidden="true" />;
  if (dir === 'down') return <ArrowDown className="h-6 w-6" aria-hidden="true" />;
  if (dir === 'left') return <ArrowLeft className="h-6 w-6" aria-hidden="true" />;
  return <ArrowRight className="h-6 w-6" aria-hidden="true" />;
}

function isValidSave(s: unknown): s is PointersState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<PointersState>).tiles);
}

export default function PointersGame({
  difficulty,
  level,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<PointersState>) {
  const [state, setState] = useState<PointersState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createPointersState(level, difficulty)
  );

  const remaining = state.tiles.filter((t) => !t.cleared).length;

  useEffect(() => {
    onScoreChange(state.score, {
      moves: state.moves,
      level: state.level,
      progressLabel: `${remaining} arrows left`,
    });
  }, [state.score, state.moves, state.level, remaining, onScoreChange]);

  const handleTap = (id: number) => {
    if (paused || state.status !== 'playing') return;
    audio.unlock();
    const { next, escaped } = tapPointerTile(state, id);
    if (escaped) {
      audio.play(next.status === 'won' ? 'win' : 'move');
      haptics.trigger(next.status === 'won' ? 'win' : 'light');
    } else {
      audio.play(next.status === 'lost' ? 'lose' : 'invalid');
      haptics.trigger('error');
    }
    setState(next);
    onSaveState(next, { score: next.score, moves: next.moves, level: next.level });
    if (next.status === 'won') {
      onGameEnd({
        outcome: 'won',
        score: next.score,
        moves: next.moves,
        level: next.level,
        unlockedNextLevel: true,
        summary: `Cleared every arrow with ${next.lives} heart(s) left!`,
      });
    } else if (next.status === 'lost') {
      onGameEnd({
        outcome: 'lost',
        score: next.score,
        moves: next.moves,
        level: next.level,
        summary: `Ran out of hearts with ${next.tiles.filter((t) => !t.cleared).length} arrows remaining.`,
      });
    }
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-4 select-none">
      <div className="flex w-full max-w-sm items-center justify-between text-xs">
        <div className="flex items-center gap-1 rounded-lg bg-card px-2.5 py-1.5" aria-label={`Lives: ${state.lives}`}>
          {Array.from({ length: state.maxLives }, (_, i) => (
            <Heart
              key={i}
              className={`h-4 w-4 ${i < state.lives ? 'text-rose-500' : 'text-slate-600'}`}
              fill={i < state.lives ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          ))}
        </div>
        <span className="rounded-lg bg-card px-2.5 py-1.5 font-semibold text-muted tabular-nums">
          Left: <strong className="text-accent-cyan">{remaining}</strong>
        </span>
      </div>

      <div
        className="grid aspect-square w-full max-w-sm gap-2 rounded-2xl border border-border bg-secondary p-3 shadow-xl"
        style={{
          gridTemplateColumns: `repeat(${state.size}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${state.size}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: state.size * state.size }, (_, idx) => {
          const r = Math.floor(idx / state.size);
          const c = idx % state.size;
          const tile = state.tiles.find((t) => t.r === r && t.c === c && !t.cleared);
          if (!tile) {
            return <div key={idx} className="rounded-xl bg-primary/35" />;
          }
          const bumped = state.bumpedId === tile.id;
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => handleTap(tile.id)}
              aria-label={`Arrow pointing ${tile.dir} at ${r + 1},${c + 1}`}
              className={`flex items-center justify-center rounded-xl border border-white/25 text-white shadow-lg transition-transform duration-150 active:scale-90 ${
                bumped ? 'ring-2 ring-rose-500 scale-95' : ''
              }`}
              style={{
                background: `linear-gradient(135deg, ${tile.color}, ${tile.color}bb)`,
              }}
            >
              <DirIcon dir={tile.dir} />
            </button>
          );
        })}
      </div>

      <p className="text-center text-xs text-muted">
        Tap an arrow whose path to the edge is completely clear! Blocked taps cost 1 heart.
      </p>
    </div>
  );
}
