import { useEffect, useMemo, useState } from 'react';
import type { GameProps } from '@/core/types';
import { rankLabel, SUIT_COLOR, SUIT_SYMBOL } from '../_shared/deck';
import {
  chooseAiHeartsCard,
  dealHeartsRound,
  executePass,
  getLegalHeartsCards,
  HEARTS_NAMES,
  playHeartsCard,
  type HeartsState,
} from './engine';

function isValidSave(s: unknown): s is HeartsState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<HeartsState>).hands) && Array.isArray((s as Partial<HeartsState>).scores);
}

export default function HeartsGame({
  difficulty,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<HeartsState>) {
  const [state, setState] = useState<HeartsState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : dealHeartsRound(difficulty)
  );

  const legalIds = useMemo(() => {
    if (state.phase !== 'playing' || state.turnSeat !== 0) return new Set<string>();
    return new Set(getLegalHeartsCards(state, 0).map((c) => c.id));
  }, [state]);

  useEffect(() => {
    onScoreChange(state.scores[0], {
      progressLabel: `You: ${state.scores[0]} pts (low wins)`,
    });
  }, [state.scores, onScoreChange]);

  const checkMatchEnd = (next: HeartsState) => {
    if (next.phase !== 'match-end') return;
    const min = Math.min(...next.scores);
    const won = next.scores[0] === min;
    onGameEnd({
      outcome: won ? 'won' : 'lost',
      score: next.scores[0],
      winnerLabel: won ? 'You' : HEARTS_NAMES[next.scores.indexOf(min)],
      summary: `Final penalties — You: ${next.scores[0]}, W: ${next.scores[1]}, N: ${next.scores[2]}, E: ${next.scores[3]}`,
    });
  };

  useEffect(() => {
    if (paused || state.phase !== 'playing' || state.turnSeat === 0) return;
    const timer = setTimeout(() => {
      const card = chooseAiHeartsCard(state, state.turnSeat);
      const next = playHeartsCard(state, state.turnSeat, card.id);
      audio.play('card');
      setState(next);
      onSaveState(next, { score: next.scores[0] });
      checkMatchEnd(next);
    }, 360);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, paused]);

  const handleCardTap = (cardId: string) => {
    if (paused) return;
    audio.unlock();
    if (state.phase === 'passing') {
      setState((p) => {
        const exists = p.passSelection.includes(cardId);
        if (exists) return { ...p, passSelection: p.passSelection.filter((id) => id !== cardId) };
        if (p.passSelection.length >= 3) return p;
        return { ...p, passSelection: [...p.passSelection, cardId] };
      });
      audio.play('select');
      return;
    }
    if (state.phase === 'playing' && state.turnSeat === 0 && legalIds.has(cardId)) {
      const next = playHeartsCard(state, 0, cardId);
      audio.play('card');
      haptics.trigger('light');
      setState(next);
      onSaveState(next, { score: next.scores[0] });
      checkMatchEnd(next);
    }
  };

  return (
    <div className="flex flex-1 flex-col justify-between gap-3 p-3 select-none">
      <div className="mx-auto grid w-full max-w-lg grid-cols-4 gap-1.5 rounded-2xl border border-border bg-card p-2 text-center text-[11px]">
        {HEARTS_NAMES.map((name, i) => (
          <div key={name} className={i === 0 ? 'rounded-xl bg-rose-500/15 py-1' : 'py-1'}>
            <p className="font-bold text-ink">{name}</p>
            <p className="font-extrabold text-rose-400 tabular-nums">{state.scores[i]}</p>
            <p className="text-[10px] text-muted">+{state.roundPenalties[i]}</p>
          </div>
        ))}
      </div>

      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center gap-3 rounded-3xl border border-rose-500/30 bg-gradient-to-br from-[#341122] to-[#1a0d16] p-4 shadow-inner">
        <p className="text-center text-xs font-semibold text-rose-100">{state.lastMessage}</p>

        <div className="flex min-h-[88px] w-full max-w-xs flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/10 bg-black/25 p-2.5">
          {state.trick.length === 0 ? (
            <span className="text-xs text-rose-200/50">
              {state.phase === 'passing'
                ? `Pick ${3 - state.passSelection.length} more card(s)`
                : `${HEARTS_NAMES[state.turnSeat]} to lead`}
            </span>
          ) : (
            state.trick.map((p) => {
              const red = SUIT_COLOR[p.card.suit] === 'red';
              return (
                <div
                  key={p.card.id}
                  className={`flex h-16 w-11 flex-col items-center justify-center rounded-lg bg-white text-xs font-black shadow ${
                    red ? 'text-rose-600' : 'text-slate-900'
                  }`}
                >
                  <span>{rankLabel(p.card.rank)}</span>
                  <span>{SUIT_SYMBOL[p.card.suit]}</span>
                  <span className="text-[8px] text-slate-500">{HEARTS_NAMES[p.seat][0]}</span>
                </div>
              );
            })
          )}
        </div>

        {state.phase === 'passing' && (
          <button
            type="button"
            disabled={state.passSelection.length !== 3}
            onClick={() => {
              const next = executePass(state);
              audio.play('card');
              setState(next);
              onSaveState(next, { score: next.scores[0] });
            }}
            className="rounded-xl bg-rose-500 px-5 py-2 text-sm font-extrabold text-white shadow active:scale-95 disabled:opacity-40"
          >
            Pass {state.passSelection.length}/3 {state.passDir}
          </button>
        )}

        {state.phase === 'round-end' && (
          <button
            type="button"
            onClick={() => {
              const next = dealHeartsRound(difficulty, state);
              audio.play('card');
              setState(next);
              onSaveState(next, { score: next.scores[0] });
            }}
            className="rounded-xl bg-success px-5 py-2 text-sm font-extrabold text-slate-950 shadow active:scale-95"
          >
            Next Round
          </button>
        )}
      </div>

      <div className="mx-auto flex w-full max-w-2xl flex-wrap items-end justify-center gap-1.5 pb-1">
        {state.hands[0].map((card) => {
          const isPassPick = state.passSelection.includes(card.id);
          const playable = state.phase === 'passing' || legalIds.has(card.id);
          const red = SUIT_COLOR[card.suit] === 'red';
          return (
            <button
              key={card.id}
              type="button"
              disabled={!playable || paused}
              onClick={() => handleCardTap(card.id)}
              aria-label={`${rankLabel(card.rank)}${SUIT_SYMBOL[card.suit]}`}
              className={`flex h-16 w-11 flex-col items-center justify-center rounded-xl border-2 bg-white text-sm font-black shadow transition sm:h-20 sm:w-13 ${
                red ? 'text-rose-600' : 'text-slate-900'
              } ${
                isPassPick
                  ? '-translate-y-2 border-warning ring-2 ring-warning'
                  : playable
                    ? 'border-rose-300/70 hover:-translate-y-1 active:scale-95'
                    : 'border-transparent opacity-40'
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
