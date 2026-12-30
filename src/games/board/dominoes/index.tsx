import { useEffect, useState } from 'react';
import type { GameProps } from '@/core/types';
import {
  canPlayOnEnd,
  chooseAiDomino,
  createDominoesState,
  drawOrPass,
  getOpenEnds,
  pipSum,
  playDomino,
  type Domino,
  type DominoesState,
} from './engine';

function TileChip({
  a,
  b,
  playable = true,
  onClick,
}: {
  a: number;
  b: number;
  playable?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      disabled={!onClick || !playable}
      onClick={onClick}
      aria-label={`Domino ${a}-${b}`}
      className={`flex h-11 items-center overflow-hidden rounded-lg border-2 bg-amber-50 font-black text-slate-950 shadow transition ${
        playable && onClick
          ? 'border-amber-400 hover:-translate-y-1 active:scale-95 cursor-pointer'
          : onClick
            ? 'border-transparent opacity-40'
            : 'border-slate-300'
      }`}
    >
      <span className="flex h-full w-8 items-center justify-center border-r border-slate-300 text-base tabular-nums">
        {a}
      </span>
      <span className="flex h-full w-8 items-center justify-center text-base tabular-nums">
        {b}
      </span>
    </button>
  );
}

function isValidSave(s: unknown): s is DominoesState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<DominoesState>).hands) && Array.isArray((s as Partial<DominoesState>).chain);
}

export default function DominoesGame({
  difficulty,
  mode,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<DominoesState>) {
  const [state, setState] = useState<DominoesState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createDominoesState(difficulty, mode)
  );
  const [pendingTile, setPendingTile] = useState<Domino | null>(null);

  const ends = getOpenEnds(state.chain);
  const isHumanTurn = state.winner === null && (mode === 'pass-and-play' || state.turn === 0);

  useEffect(() => {
    onScoreChange(state.scores[0], {
      moves: state.moves,
      progressLabel: `Boneyard ${state.boneyard.length} • P1 ${pipSum(state.hands[0])}p`,
    });
  }, [state.scores, state.moves, state.boneyard.length, state.hands, onScoreChange]);

  const finish = (next: DominoesState) => {
    if (next.winner === null) return;
    if (next.winner === 'draw') {
      onGameEnd({ outcome: 'draw', score: next.scores[0], moves: next.moves, winnerLabel: 'Draw!' });
    } else {
      const p1Won = next.winner === 0;
      onGameEnd({
        outcome: mode === 'pass-and-play' ? 'won' : p1Won ? 'won' : 'lost',
        score: next.scores[0] + (p1Won ? 100 : 0),
        moves: next.moves,
        winnerLabel: mode === 'pass-and-play' ? `Player ${next.winner + 1}` : p1Won ? 'You' : 'AI',
        summary: next.lastMessage,
      });
    }
  };

  useEffect(() => {
    if (paused || mode === 'pass-and-play' || state.winner !== null || state.turn !== 1) return;
    const timer = setTimeout(() => {
      const move = chooseAiDomino(state);
      const next = move ? playDomino(state, move.tileId, move.side) : drawOrPass(state);
      audio.play(move ? 'place' : 'click');
      setState(next);
      onSaveState(next, { score: next.scores[0], moves: next.moves });
      finish(next);
    }, 520);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, paused, mode]);

  const handleTileTap = (tile: Domino) => {
    if (!isHumanTurn || paused) return;
    audio.unlock();
    if (!ends) {
      const next = playDomino(state, tile.id, 'right');
      audio.play('place');
      haptics.trigger('light');
      setState(next);
      onSaveState(next, { score: next.scores[0], moves: next.moves });
      finish(next);
      return;
    }
    const fitL = canPlayOnEnd(tile, ends[0]);
    const fitR = canPlayOnEnd(tile, ends[1]);
    if (fitL && fitR && ends[0] !== ends[1]) {
      setPendingTile(tile);
      return;
    }
    const next = playDomino(state, tile.id, fitR ? 'right' : 'left');
    audio.play('place');
    haptics.trigger('light');
    setState(next);
    onSaveState(next, { score: next.scores[0], moves: next.moves });
    finish(next);
  };

  const activeHand = state.hands[mode === 'pass-and-play' ? state.turn : 0];
  const hasAnyPlay = !ends || activeHand.some((t) => canPlayOnEnd(t, ends[0]) || canPlayOnEnd(t, ends[1]));

  return (
    <div className="flex flex-1 flex-col justify-between gap-3 p-3 select-none">
      <div className="mx-auto flex w-full max-w-lg items-center justify-between rounded-2xl border border-border bg-card px-3 py-2 text-xs">
        <span className="font-bold text-accent-cyan">
          {mode === 'vs-ai' ? 'You' : 'P1'}: {state.hands[0].length} tiles
        </span>
        <span className="rounded-lg bg-secondary px-2 py-1 font-semibold text-muted">
          Yard: {state.boneyard.length}
        </span>
        <span className="font-bold text-amber-400">
          {mode === 'vs-ai' ? 'AI' : 'P2'}: {state.hands[1].length} tiles
        </span>
      </div>

      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-3 rounded-3xl border border-amber-500/25 bg-gradient-to-br from-[#1f2933] to-[#111820] p-4 shadow-inner">
        <p className="text-center text-xs font-semibold text-amber-200">{state.lastMessage}</p>

        <div className="flex max-h-56 w-full flex-wrap items-center justify-center gap-1.5 overflow-y-auto p-2">
          {state.chain.length === 0 ? (
            <span className="text-xs text-muted">Board is empty — play any domino below</span>
          ) : (
            state.chain.map((d, i) => <TileChip key={i} a={d.left} b={d.right} />)
          )}
        </div>

        {pendingTile && ends && (
          <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-2">
            <span className="text-xs font-bold text-ink">Place [{pendingTile.a}|{pendingTile.b}]:</span>
            <button
              type="button"
              onClick={() => {
                const next = playDomino(state, pendingTile.id, 'left');
                setPendingTile(null);
                audio.play('place');
                setState(next);
                onSaveState(next, { score: next.scores[0], moves: next.moves });
                finish(next);
              }}
              className="rounded-lg bg-accent-cyan px-3 py-1 text-xs font-extrabold text-slate-950"
            >
              Left ({ends[0]})
            </button>
            <button
              type="button"
              onClick={() => {
                const next = playDomino(state, pendingTile.id, 'right');
                setPendingTile(null);
                audio.play('place');
                setState(next);
                onSaveState(next, { score: next.scores[0], moves: next.moves });
                finish(next);
              }}
              className="rounded-lg bg-warning px-3 py-1 text-xs font-extrabold text-slate-950"
            >
              Right ({ends[1]})
            </button>
          </div>
        )}

        {isHumanTurn && !hasAnyPlay && (
          <button
            type="button"
            onClick={() => {
              const next = drawOrPass(state);
              audio.play('click');
              setState(next);
              onSaveState(next, { score: next.scores[0], moves: next.moves });
              finish(next);
            }}
            className="rounded-xl bg-accent px-5 py-2 text-xs font-extrabold text-white shadow active:scale-95"
          >
            {state.boneyard.length > 0 ? 'Draw from Boneyard' : 'Pass Turn'}
          </button>
        )}
      </div>

      <div className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-center gap-2 pb-1">
        {activeHand.map((t) => {
          const playable = isHumanTurn && (!ends || canPlayOnEnd(t, ends[0]) || canPlayOnEnd(t, ends[1]));
          return (
            <TileChip
              key={t.id}
              a={t.a}
              b={t.b}
              playable={playable}
              onClick={() => handleTileTap(t)}
            />
          );
        })}
      </div>
    </div>
  );
}
