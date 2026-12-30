import { useEffect, useState } from 'react';
import type { GameProps } from '@/core/types';
import {
  COLOR_STYLES,
  createColorCardsState,
  drawTurnCard,
  isPlayableCard,
  pickAiMove,
  playColorCard,
  type CardColor,
  type ColorCard,
  type ColorCardsState,
} from './engine';

function valueText(v: ColorCard['value']): string {
  if (v === 'skip') return '⊘';
  if (v === 'reverse') return '⇄';
  if (v === 'draw2') return '+2';
  if (v === 'wild') return '✦';
  if (v === 'wild4') return '+4';
  return v;
}

function CardTile({
  card,
  playable = true,
  onClick,
  size = 'md',
}: {
  card: ColorCard;
  playable?: boolean;
  onClick?: () => void;
  size?: 'md' | 'lg';
}) {
  const style = card.color === 'wild' ? null : COLOR_STYLES[card.color];
  const isWild = style === null;
  return (
    <button
      type="button"
      disabled={!onClick || !playable}
      onClick={onClick}
      aria-label={`${card.color} ${card.value}`}
      className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-white/80 font-black text-white shadow-lg transition ${
        size === 'lg' ? 'h-28 w-20 text-3xl' : 'h-20 w-14 text-xl sm:h-22 sm:w-15'
      } ${playable && onClick ? 'hover:-translate-y-1.5 active:scale-95 cursor-pointer' : ''} ${
        !playable ? 'opacity-45' : ''
      }`}
      style={{
        background: isWild
          ? 'conic-gradient(from 45deg, #EF4444, #F59E0B, #22C55E, #3B82F6, #EF4444)'
          : style!.bg,
      }}
    >
      <span className="absolute left-1 top-0.5 text-[10px] opacity-90">
        {isWild ? '★' : style!.symbol}
      </span>
      <span className="drop-shadow">{valueText(card.value)}</span>
      <span className="absolute bottom-0.5 right-1 text-[10px] opacity-90">
        {isWild ? '★' : style!.symbol}
      </span>
    </button>
  );
}

function isValidSave(s: unknown): s is ColorCardsState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<ColorCardsState>).hands) && Array.isArray((s as Partial<ColorCardsState>).discard);
}

export default function ColorCardsGame({
  difficulty,
  mode,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<ColorCardsState>) {
  const [state, setState] = useState<ColorCardsState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createColorCardsState(difficulty, mode)
  );

  const top = state.discard[state.discard.length - 1];
  const isHumanTurn =
    state.winner === null &&
    (mode === 'pass-and-play' || state.currentPlayer === 0) &&
    !state.privacyCurtain;

  useEffect(() => {
    onScoreChange(state.score, {
      moves: state.moves,
      progressLabel: `${state.hands[state.currentPlayer]?.length ?? 0} cards • ${COLOR_STYLES[state.activeColor].label}`,
    });
  }, [state.score, state.moves, state.hands, state.currentPlayer, state.activeColor, onScoreChange]);

  const checkWin = (next: ColorCardsState) => {
    if (next.winner === null) return;
    const won = next.winner === 0 || mode === 'pass-and-play';
    onGameEnd({
      outcome: mode === 'pass-and-play' ? 'won' : won ? 'won' : 'lost',
      score: next.score,
      moves: next.moves,
      winnerLabel: next.playerNames[next.winner],
      summary: `${next.playerNames[next.winner]} emptied their hand first!`,
    });
  };

  useEffect(() => {
    if (paused || state.winner !== null || mode === 'pass-and-play' || state.currentPlayer === 0) return;
    const timer = setTimeout(() => {
      const move = pickAiMove(state);
      const next = move.cardId ? playColorCard(state, move.cardId, move.color) : drawTurnCard(state);
      audio.play('card');
      setState(next);
      onSaveState(next, { score: next.score, moves: next.moves });
      checkWin(next);
    }, 650);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, paused, mode]);

  const handlePlay = (cardId: string, color?: Exclude<CardColor, 'wild'>) => {
    if (!isHumanTurn || paused) return;
    audio.unlock();
    const next = playColorCard(state, cardId, color);
    if (next === state) {
      audio.play('invalid');
      return;
    }
    audio.play('card');
    haptics.trigger('light');
    setState(next);
    onSaveState(next, { score: next.score, moves: next.moves });
    checkWin(next);
  };

  const activeHand = state.hands[mode === 'pass-and-play' ? state.currentPlayer : 0] ?? [];

  return (
    <div className="flex flex-1 flex-col justify-between gap-3 p-3 select-none">
      {/* Opponents Bar */}
      <div className="mx-auto flex w-full max-w-lg items-center justify-around gap-2 rounded-2xl border border-border bg-card px-3 py-2 text-xs">
        {state.playerNames.map((name, i) => (
          <div
            key={name}
            className={`rounded-xl px-2.5 py-1 text-center ${
              state.currentPlayer === i ? 'bg-accent/25 ring-1 ring-accent font-bold text-ink' : 'text-muted'
            }`}
          >
            <p>{name}</p>
            <p className="text-[11px] font-extrabold text-accent-cyan tabular-nums">
              {state.hands[i].length} cards
            </p>
          </div>
        ))}
      </div>

      {/* Play Table */}
      <div className="relative mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center gap-4 rounded-3xl border border-orange-500/30 bg-gradient-to-br from-[#2a1a10] to-[#141016] p-4 shadow-inner">
        <p className="text-center text-xs font-semibold text-amber-100">{state.lastMessage}</p>

        <div className="flex items-center gap-5">
          <button
            type="button"
            disabled={!isHumanTurn || paused}
            onClick={() => {
              audio.unlock();
              audio.play('card');
              const next = drawTurnCard(state);
              setState(next);
              onSaveState(next, { score: next.score, moves: next.moves });
            }}
            className="flex h-28 w-20 flex-col items-center justify-center rounded-xl border-2 border-white/40 bg-gradient-to-br from-violet-600 to-indigo-800 text-xs font-black text-white shadow-xl active:scale-95 disabled:opacity-50"
          >
            <span>DRAW</span>
            <span className="mt-1 text-lg tabular-nums">{state.deck.length}</span>
          </button>

          <CardTile card={top} size="lg" />
        </div>

        <div className="flex items-center gap-3">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold text-white shadow"
            style={{ backgroundColor: COLOR_STYLES[state.activeColor].bg }}
          >
            <span>{COLOR_STYLES[state.activeColor].symbol}</span>
            Active: {COLOR_STYLES[state.activeColor].label}
          </span>
          {activeHand.length === 2 && isHumanTurn && (
            <button
              type="button"
              onClick={() => {
                audio.play('combo');
                setState((p) => {
                  const calledLast = [...p.calledLast];
                  calledLast[p.currentPlayer] = true;
                  return { ...p, calledLast, lastMessage: `${p.playerNames[p.currentPlayer]} called LAST!` };
                });
              }}
              className="animate-pulse rounded-full bg-warning px-3.5 py-1 text-xs font-black text-slate-950 shadow"
            >
              LAST!
            </button>
          )}
        </div>

        {state.pendingWildCardId && (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-secondary/95 p-3 shadow-2xl">
            <p className="text-xs font-bold text-ink">Choose Wild Colour</p>
            <div className="flex gap-2">
              {(['red', 'blue', 'green', 'amber'] as const).map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => handlePlay(state.pendingWildCardId!, col)}
                  aria-label={COLOR_STYLES[col].label}
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-lg font-black text-white shadow active:scale-95"
                  style={{ backgroundColor: COLOR_STYLES[col].bg }}
                >
                  {COLOR_STYLES[col].symbol}
                </button>
              ))}
            </div>
          </div>
        )}

        {state.privacyCurtain && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-3xl bg-primary/95 p-4 text-center backdrop-blur-md">
            <p className="text-lg font-black text-ink">Pass to {state.playerNames[state.currentPlayer]}</p>
            <button
              type="button"
              onClick={() => setState((p) => ({ ...p, privacyCurtain: false }))}
              className="rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-white"
            >
              Reveal Hand
            </button>
          </div>
        )}
      </div>

      {/* Active Hand */}
      <div className="mx-auto flex w-full max-w-2xl flex-wrap items-end justify-center gap-1.5 pb-1">
        {activeHand.map((card) => (
          <CardTile
            key={card.id}
            card={card}
            playable={isHumanTurn && isPlayableCard(card, top, state.activeColor)}
            onClick={() => handlePlay(card.id)}
          />
        ))}
      </div>
    </div>
  );
}
