import { useEffect, useState } from 'react';
import type { GameProps } from '@/core/types';
import {
  createMemoryMatchState,
  flipCard,
  resolveMismatch,
  type MemoryMatchState,
} from './engine';

function isValidSave(s: unknown): s is MemoryMatchState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<MemoryMatchState>).cards);
}

export default function MemoryMatchGame({
  difficulty,
  mode,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<MemoryMatchState>) {
  const [state, setState] = useState<MemoryMatchState>(() =>
    isValidSave(initialSaveState?.state)
      ? { ...initialSaveState.state, locked: false }
      : createMemoryMatchState(difficulty, mode)
  );

  const totalPairs = state.cards.length / 2;
  const found = state.pairsFound[0] + state.pairsFound[1];

  useEffect(() => {
    onScoreChange(state.score, {
      moves: state.moves,
      progressLabel:
        mode === 'pass-and-play'
          ? `P1:${state.pairsFound[0]} • P2:${state.pairsFound[1]}`
          : `${found}/${totalPairs} pairs`,
    });
  }, [state.score, state.moves, state.pairsFound, found, totalPairs, mode, onScoreChange]);

  useEffect(() => {
    if (!state.locked || paused) return;
    const timer = setTimeout(() => {
      setState((prev) => resolveMismatch(prev));
    }, 700);
    return () => clearTimeout(timer);
  }, [state.locked, paused]);

  const handleFlip = (id: number) => {
    if (paused || state.locked || state.winner !== null) return;
    audio.unlock();
    const { next, outcome } = flipCard(state, id);
    if (outcome === 'ignored') return;
    if (outcome === 'first') {
      audio.play('card');
      haptics.trigger('tap');
    } else if (outcome === 'match') {
      audio.play(next.winner !== null ? 'win' : 'combo');
      haptics.trigger(next.winner !== null ? 'win' : 'medium');
    } else {
      audio.play('invalid');
    }
    setState(next);
    onSaveState(next, { score: next.score, moves: next.moves });

    if (next.winner !== null) {
      onGameEnd({
        outcome: next.winner === 'draw' ? 'draw' : 'won',
        score: next.score,
        moves: next.moves,
        winnerLabel:
          next.winner === 'draw'
            ? 'Draw!'
            : mode === 'pass-and-play'
              ? `Player ${next.winner + 1}`
              : 'You',
        summary: `Matched all ${totalPairs} pairs in ${next.moves} flips!`,
      });
    }
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-4 select-none">
      <div className="flex w-full max-w-md items-center justify-between text-xs font-bold">
        <span className="rounded-lg bg-card px-2.5 py-1.5 text-accent-cyan tabular-nums">
          Pairs: {found}/{totalPairs}
        </span>
        {mode === 'pass-and-play' && (
          <span className="rounded-lg bg-accent/20 px-2.5 py-1.5 text-accent">
            Turn: Player {state.turn + 1}
          </span>
        )}
        {state.streak > 1 && (
          <span className="rounded-lg bg-warning/20 px-2.5 py-1.5 text-warning">
            {state.streak}× Streak!
          </span>
        )}
      </div>

      <div
        className="grid w-full max-w-md gap-2"
        style={{ gridTemplateColumns: `repeat(${state.cols}, minmax(0, 1fr))` }}
      >
        {state.cards.map((card) => {
          const open = card.flipped || card.matched;
          return (
            <button
              key={card.id}
              type="button"
              disabled={open || state.locked || paused}
              onClick={() => handleFlip(card.id)}
              aria-label={open ? card.symbol : 'Hidden card'}
              className={`flex aspect-square items-center justify-center rounded-2xl border-2 text-3xl font-bold shadow-lg transition-transform duration-200 sm:text-4xl ${
                card.matched
                  ? 'border-success/60 bg-success/15 scale-95'
                  : open
                    ? 'scale-100 border-white/40 text-white'
                    : 'border-border bg-gradient-to-br from-accent/80 to-indigo-800 hover:scale-[1.03] active:scale-95'
              }`}
              style={open && !card.matched ? { backgroundColor: `${card.color}44` } : undefined}
            >
              {open ? card.symbol : <span className="text-lg font-black text-white/40">?</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
