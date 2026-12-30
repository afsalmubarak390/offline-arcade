import { useEffect, useMemo, useState } from 'react';
import type { GameProps } from '@/core/types';
import { rankLabel, SUIT_COLOR, SUIT_SYMBOL } from '../_shared/deck';
import {
  chooseAiSpadesCard,
  dealSpadesRound,
  getLegalSpadesCards,
  playSpadesCard,
  SEAT_NAMES,
  submitHumanBid,
  type SpadesState,
} from './engine';

function isValidSave(s: unknown): s is SpadesState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<SpadesState>).hands) && Array.isArray((s as Partial<SpadesState>).teamScores);
}

export default function SpadesGame({
  difficulty,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<SpadesState>) {
  const [state, setState] = useState<SpadesState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : dealSpadesRound(difficulty)
  );

  const legalIds = useMemo(() => {
    if (state.phase !== 'playing' || state.turnSeat !== 0) return new Set<string>();
    return new Set(getLegalSpadesCards(state, 0).map((c) => c.id));
  }, [state]);

  useEffect(() => {
    onScoreChange(state.teamScores[0], {
      progressLabel: `Us ${state.teamScores[0]} • Them ${state.teamScores[1]}`,
    });
  }, [state.teamScores, onScoreChange]);

  // AI turn automation
  useEffect(() => {
    if (paused || state.phase !== 'playing' || state.turnSeat === 0) return;
    const timer = setTimeout(() => {
      const card = chooseAiSpadesCard(state, state.turnSeat);
      const next = playSpadesCard(state, state.turnSeat, card.id);
      audio.play('card');
      setState(next);
      onSaveState(next, { score: next.teamScores[0] });
      if (next.phase === 'match-end') {
        onGameEnd({
          outcome: next.winner === 'us' ? 'won' : next.winner === 'them' ? 'lost' : 'draw',
          score: next.teamScores[0],
          winnerLabel: next.winner === 'us' ? 'You & North' : next.winner === 'them' ? 'East & West' : 'Tie Game',
          summary: `Final score: Us ${next.teamScores[0]} vs Them ${next.teamScores[1]}`,
        });
      }
    }, 380);
    return () => clearTimeout(timer);
  }, [state, paused, audio, onSaveState, onGameEnd]);

  const handlePlay = (cardId: string) => {
    if (paused || state.phase !== 'playing' || state.turnSeat !== 0 || !legalIds.has(cardId)) return;
    audio.unlock();
    const next = playSpadesCard(state, 0, cardId);
    audio.play('card');
    haptics.trigger('light');
    setState(next);
    onSaveState(next, { score: next.teamScores[0] });
    if (next.phase === 'match-end') {
      onGameEnd({
        outcome: next.winner === 'us' ? 'won' : next.winner === 'them' ? 'lost' : 'draw',
        score: next.teamScores[0],
        winnerLabel: next.winner === 'us' ? 'You & North' : next.winner === 'them' ? 'East & West' : 'Tie Game',
        summary: `Final score: Us ${next.teamScores[0]} vs Them ${next.teamScores[1]}`,
      });
    }
  };

  return (
    <div className="flex flex-1 flex-col justify-between gap-3 p-3 select-none">
      {/* Scoreboard */}
      <div className="mx-auto flex w-full max-w-lg items-center justify-between rounded-2xl border border-border bg-card px-3 py-2 text-xs">
        <div>
          <p className="font-bold text-accent-cyan">You &amp; North: {state.teamScores[0]}</p>
          <p className="text-[11px] text-muted">Bags: {state.teamBags[0]} • Tricks: {state.tricksWon[0] + state.tricksWon[2]}</p>
        </div>
        <span className="rounded-lg bg-secondary px-2 py-1 font-bold text-muted">
          Goal {state.targetScore}
        </span>
        <div className="text-right">
          <p className="font-bold text-rose-400">East &amp; West: {state.teamScores[1]}</p>
          <p className="text-[11px] text-muted">Bags: {state.teamBags[1]} • Tricks: {state.tricksWon[1] + state.tricksWon[3]}</p>
        </div>
      </div>

      {/* Table Trick Area */}
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center gap-3 rounded-3xl border border-blue-500/30 bg-gradient-to-br from-[#0e2a47] to-[#0b1929] p-4 shadow-inner">
        <p className="text-xs font-semibold text-blue-200">{state.lastMessage}</p>

        <div className="grid grid-cols-3 grid-rows-3 items-center justify-items-center gap-2">
          <div />
          <div className="text-center text-[11px] text-blue-200/80">
            North (B:{state.bids[2] ?? '?'} W:{state.tricksWon[2]})
          </div>
          <div />
          <div className="text-center text-[11px] text-blue-200/80">
            West (B:{state.bids[1] ?? '?'} W:{state.tricksWon[1]})
          </div>

          <div className="flex h-24 w-44 flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-black/25 p-2">
            {state.trick.length === 0 ? (
              <span className="text-xs text-blue-200/50">
                {state.phase === 'bidding' ? 'Place your bid' : `${SEAT_NAMES[state.turnSeat]} to play`}
              </span>
            ) : (
              state.trick.map((play) => {
                const red = SUIT_COLOR[play.card.suit] === 'red';
                return (
                  <div
                    key={play.card.id}
                    className={`flex h-14 w-10 flex-col items-center justify-center rounded-lg bg-white text-xs font-black shadow ${
                      red ? 'text-rose-600' : 'text-slate-900'
                    }`}
                  >
                    <span>{rankLabel(play.card.rank)}</span>
                    <span>{SUIT_SYMBOL[play.card.suit]}</span>
                    <span className="text-[8px] text-slate-500">{SEAT_NAMES[play.seat][0]}</span>
                  </div>
                );
              })
            )}
          </div>

          <div className="text-center text-[11px] text-blue-200/80">
            East (B:{state.bids[3] ?? '?'} W:{state.tricksWon[3]})
          </div>
          <div />
          <div className="text-center text-[11px] font-bold text-accent-cyan">
            You (B:{state.bids[0] ?? '?'} W:{state.tricksWon[0]})
          </div>
          <div />
        </div>

        {state.phase === 'bidding' && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => {
                  audio.unlock();
                  audio.play('select');
                  const next = submitHumanBid(state, b);
                  setState(next);
                  onSaveState(next, { score: next.teamScores[0] });
                }}
                className="rounded-xl bg-accent px-3 py-2 text-xs font-extrabold text-white shadow active:scale-95"
              >
                {b === 0 ? 'Nil' : b}
              </button>
            ))}
          </div>
        )}

        {state.phase === 'round-end' && (
          <button
            type="button"
            onClick={() => {
              const next = dealSpadesRound(difficulty, state);
              audio.play('card');
              setState(next);
              onSaveState(next, { score: next.teamScores[0] });
            }}
            className="rounded-xl bg-success px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow active:scale-95"
          >
            Deal Next Round
          </button>
        )}
      </div>

      {/* Player Hand */}
      <div className="mx-auto flex w-full max-w-2xl flex-wrap items-end justify-center gap-1.5 pb-1">
        {state.hands[0].map((card) => {
          const playable = legalIds.has(card.id);
          const red = SUIT_COLOR[card.suit] === 'red';
          return (
            <button
              key={card.id}
              type="button"
              disabled={!playable || paused}
              onClick={() => handlePlay(card.id)}
              aria-label={`Play ${rankLabel(card.rank)}${SUIT_SYMBOL[card.suit]}`}
              className={`flex h-16 w-11 flex-col items-center justify-center rounded-xl border-2 bg-white text-sm font-black shadow transition sm:h-20 sm:w-13 ${
                red ? 'text-rose-600' : 'text-slate-900'
              } ${
                playable
                  ? 'border-accent-cyan hover:-translate-y-1.5 active:scale-95'
                  : 'border-transparent opacity-45'
              }`}
            >
              <span>{rankLabel(card.rank)}</span>
              <span className="text-base">{SUIT_SYMBOL[card.suit]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
