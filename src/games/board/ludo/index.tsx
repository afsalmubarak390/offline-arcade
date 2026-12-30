import { useEffect, useState } from 'react';
import { Dices, Home, Star } from 'lucide-react';
import type { GameProps } from '@/core/types';
import {
  chooseAiLudoToken,
  createLudoState,
  FINISH_STEP,
  getMovableTokens,
  LUDO_COLORS,
  LUDO_NAMES,
  moveLudoToken,
  rollLudoDice,
  type LudoState,
} from './engine';

function isValidSave(s: unknown): s is LudoState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<LudoState>).tokens);
}

export default function LudoGame({
  difficulty,
  mode,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<LudoState>) {
  const [state, setState] = useState<LudoState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createLudoState(difficulty, mode)
  );

  const p0Home = state.tokens[0].filter((s) => s === FINISH_STEP).length;
  const movable = getMovableTokens(state);
  const isAiTurn = state.isAi[state.turn];

  useEffect(() => {
    onScoreChange(p0Home, {
      moves: state.moves,
      progressLabel: `${LUDO_NAMES[state.turn]} turn • Home ${p0Home}/4`,
    });
  }, [p0Home, state.moves, state.turn, onScoreChange]);

  const finish = (next: LudoState) => {
    if (next.winner === null) return;
    const won = next.winner === 0 || mode === 'pass-and-play';
    onGameEnd({
      outcome: mode === 'pass-and-play' ? 'won' : won ? 'won' : 'lost',
      score: p0Home * 50 + (won ? 200 : 0),
      moves: next.moves,
      winnerLabel: LUDO_NAMES[next.winner],
      summary: `${LUDO_NAMES[next.winner]} brought all 4 tokens home first!`,
    });
  };

  useEffect(() => {
    if (paused || state.winner !== null || !isAiTurn) return;
    const timer = setTimeout(() => {
      if (state.dice === null) {
        const next = rollLudoDice(state);
        audio.play('dice');
        setState(next);
        onSaveState(next, { score: p0Home, moves: next.moves });
      } else {
        const idx = chooseAiLudoToken(state);
        if (idx === null) return;
        const next = moveLudoToken(state, idx);
        audio.play('move');
        setState(next);
        onSaveState(next, { score: next.tokens[0].filter((s) => s === FINISH_STEP).length, moves: next.moves });
        finish(next);
      }
    }, 500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, paused, isAiTurn]);

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-3 select-none">
      <p className="text-center text-xs font-semibold text-ink">{state.lastMessage}</p>

      {/* Player Lanes */}
      <div className="grid w-full max-w-md grid-cols-2 gap-2.5">
        {state.tokens.map((lane, p) => {
          const isTurn = state.turn === p && state.winner === null;
          const color = LUDO_COLORS[p];
          const homeCount = lane.filter((s) => s === FINISH_STEP).length;
          return (
            <div
              key={p}
              className={`rounded-2xl border-2 bg-card p-3 transition ${
                isTurn ? 'shadow-lg scale-[1.02]' : 'border-border opacity-85'
              }`}
              style={isTurn ? { borderColor: color } : undefined}
            >
              <div className="mb-2 flex items-center justify-between text-xs font-extrabold">
                <span className="flex items-center gap-1.5" style={{ color }}>
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
                  {LUDO_NAMES[p]} {state.isAi[p] ? '(AI)' : ''}
                </span>
                <span className="inline-flex items-center gap-1 text-muted tabular-nums">
                  <Home className="h-3 w-3" aria-hidden="true" />
                  {homeCount}/4
                </span>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {lane.map((step, ti) => {
                  const canMove = isTurn && !isAiTurn && movable.includes(ti);
                  const pct = step < 0 ? 0 : Math.round((step / FINISH_STEP) * 100);
                  return (
                    <button
                      key={ti}
                      type="button"
                      disabled={!canMove || paused}
                      onClick={() => {
                        audio.unlock();
                        const next = moveLudoToken(state, ti);
                        audio.play(next.winner !== null ? 'win' : 'place');
                        haptics.trigger('light');
                        setState(next);
                        onSaveState(next, { score: next.tokens[0].filter((s) => s === FINISH_STEP).length, moves: next.moves });
                        finish(next);
                      }}
                      aria-label={`${LUDO_NAMES[p]} token ${ti + 1}, ${step < 0 ? 'base' : step === FINISH_STEP ? 'home' : `step ${step}`}`}
                      className={`flex h-12 flex-col items-center justify-center rounded-xl border text-[10px] font-black transition ${
                        canMove
                          ? 'animate-pulse border-white bg-accent/25 text-white ring-2 ring-accent-cyan active:scale-95'
                          : 'border-border bg-secondary text-muted'
                      }`}
                    >
                      <span
                        className="h-4 w-4 rounded-full border border-white/60 shadow"
                        style={{ backgroundColor: color }}
                      />
                      <span className="mt-0.5 tabular-nums">
                        {step < 0 ? 'BASE' : step === FINISH_STEP ? '★' : `${pct}%`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Dice Control */}
      <div className="flex items-center gap-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-white/30 bg-white text-3xl font-black text-slate-950 shadow-xl tabular-nums">
          {state.dice ?? '–'}
        </div>
        {!isAiTurn && state.winner === null && state.dice === null && (
          <button
            type="button"
            disabled={paused}
            onClick={() => {
              audio.unlock();
              audio.play('dice');
              haptics.trigger('light');
              const next = rollLudoDice(state);
              setState(next);
              onSaveState(next, { score: p0Home, moves: next.moves });
            }}
            className="inline-flex items-center gap-2 rounded-2xl bg-accent px-5 py-3.5 text-sm font-extrabold text-white shadow-lg active:scale-95"
          >
            <Dices className="h-5 w-5" aria-hidden="true" />
            Roll {LUDO_NAMES[state.turn]}
          </button>
        )}
        <div className="hidden items-center gap-1 text-[11px] text-muted sm:flex">
          <Star className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
          Safe zones active
        </div>
      </div>
    </div>
  );
}
