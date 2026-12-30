import { useEffect, useState } from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';
import type { GameProps } from '@/core/types';
import { rankLabel, SUIT_COLOR, SUIT_SYMBOL, SUITS, type PlayingCard } from '../_shared/deck';
import {
  createSolitaireState,
  drawFromStock,
  tryAutoMove,
  undoSolitaire,
  type SolitaireState,
} from './engine';

function CardFace({ card, compact = false }: { card: PlayingCard; compact?: boolean }) {
  const red = SUIT_COLOR[card.suit] === 'red';
  return (
    <div
      className={`flex flex-col justify-between rounded-lg border border-slate-300 bg-white font-extrabold shadow ${
        red ? 'text-rose-600' : 'text-slate-900'
      } ${compact ? 'px-1 py-0.5 text-[11px] leading-none' : 'h-16 w-11 p-1 text-xs sm:h-20 sm:w-14 sm:text-sm'}`}
    >
      <div className="flex items-center justify-between">
        <span>{rankLabel(card.rank)}</span>
        <span>{SUIT_SYMBOL[card.suit]}</span>
      </div>
      {!compact && (
        <div className="text-center text-lg sm:text-2xl">{SUIT_SYMBOL[card.suit]}</div>
      )}
    </div>
  );
}

function isValidSave(s: unknown): s is SolitaireState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<SolitaireState>).tableau) && Array.isArray((s as Partial<SolitaireState>).stock);
}

export default function ClassicSolitaireGame({
  difficulty,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<SolitaireState>) {
  const [state, setState] = useState<SolitaireState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createSolitaireState(difficulty)
  );

  const foundationCount =
    state.foundations.S.length +
    state.foundations.H.length +
    state.foundations.D.length +
    state.foundations.C.length;

  useEffect(() => {
    onScoreChange(state.score, {
      moves: state.moves,
      progressLabel: `${foundationCount}/52 cards`,
    });
  }, [state.score, state.moves, foundationCount, onScoreChange]);

  const commit = (next: SolitaireState) => {
    setState(next);
    onSaveState(next, { score: next.score, moves: next.moves });
    if (next.won) {
      audio.play('win');
      haptics.trigger('win');
      onGameEnd({
        outcome: 'won',
        score: next.score,
        moves: next.moves,
        summary: `Completed Klondike in ${next.moves} moves!`,
      });
    }
  };

  const handleDraw = () => {
    if (paused || state.won) return;
    audio.unlock();
    const next = drawFromStock(state);
    if (next === state) {
      audio.play('invalid');
      return;
    }
    audio.play('card');
    haptics.trigger('tap');
    commit(next);
  };

  const handleCardMove = (sel: Parameters<typeof tryAutoMove>[1]) => {
    if (paused || state.won) return;
    audio.unlock();
    const { next, moved } = tryAutoMove(state, sel);
    if (!moved) {
      audio.play('invalid');
      haptics.trigger('error');
      return;
    }
    audio.play('card');
    haptics.trigger('light');
    commit(next);
  };

  return (
    <div className="flex flex-1 flex-col gap-3 p-2.5 sm:p-4 select-none">
      {/* Top Row: Stock, Waste, Undo, Foundations */}
      <div className="mx-auto flex w-full max-w-2xl items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          <button
            type="button"
            onClick={handleDraw}
            aria-label={state.stock.length > 0 ? `Draw from stock (${state.stock.length} left)` : 'Recycle waste'}
            className="flex h-16 w-11 items-center justify-center rounded-lg border-2 border-white/25 bg-gradient-to-br from-emerald-600 to-teal-800 text-xs font-black text-white shadow active:scale-95 sm:h-20 sm:w-14"
          >
            {state.stock.length > 0 ? state.stock.length : <RotateCcw className="h-5 w-5" aria-hidden="true" />}
          </button>

          <button
            type="button"
            onClick={() => handleCardMove({ source: 'waste' })}
            disabled={state.waste.length === 0}
            aria-label="Play waste top card"
            className="h-16 w-11 rounded-lg border border-dashed border-white/20 bg-primary/30 disabled:opacity-60 sm:h-20 sm:w-14"
          >
            {state.waste.length > 0 && <CardFace card={state.waste[state.waste.length - 1]} />}
          </button>

          <button
            type="button"
            onClick={() => {
              const prev = undoSolitaire(state);
              audio.play('click');
              setState(prev);
              onSaveState(prev, { score: prev.score, moves: prev.moves });
            }}
            disabled={state.history.length === 0 || paused}
            aria-label="Undo move"
            className="flex h-9 items-center gap-1 rounded-lg border border-border bg-card px-2 text-xs font-bold text-ink disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-start gap-1.5">
          {SUITS.map((suit) => {
            const pile = state.foundations[suit];
            const top = pile[pile.length - 1];
            return (
              <div
                key={suit}
                className="flex h-16 w-11 items-center justify-center rounded-lg border border-dashed border-emerald-400/40 bg-emerald-950/35 text-xl text-emerald-400/50 sm:h-20 sm:w-14"
                aria-label={`Foundation ${suit} (${pile.length}/13)`}
              >
                {top ? <CardFace card={top} /> : SUIT_SYMBOL[suit]}
              </div>
            );
          })}
        </div>
      </div>

      {/* Tableau 7 Columns */}
      <div className="mx-auto grid w-full max-w-2xl flex-1 grid-cols-7 gap-1 sm:gap-2">
        {state.tableau.map((col, ci) => (
          <div
            key={ci}
            className="relative flex min-h-[260px] flex-col rounded-lg border border-dashed border-white/10 bg-emerald-950/20 p-0.5"
          >
            {col.map((card, ri) => (
              <button
                key={card.id}
                type="button"
                disabled={!card.faceUp}
                onClick={() => handleCardMove({ source: 'tableau', col: ci, cardIndex: ri })}
                aria-label={card.faceUp ? `${rankLabel(card.rank)}${SUIT_SYMBOL[card.suit]}` : 'Face down card'}
                className={`-mt-2.5 w-full text-left first:mt-0 transition active:scale-95 ${
                  card.faceUp ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                {card.faceUp ? (
                  <CardFace card={card} compact />
                ) : (
                  <div className="h-5 w-full rounded-t-md border border-white/20 bg-gradient-to-r from-indigo-700 to-violet-700" />
                )}
              </button>
            ))}
          </div>
        ))}
      </div>

      <p className="text-center text-xs text-muted">
        Tap Stock to draw • Tap any face-up card to auto-move to Foundation or Tableau • Passes left:{' '}
        {state.passesLeft === -1 ? '∞' : state.passesLeft}
      </p>
    </div>
  );
}
