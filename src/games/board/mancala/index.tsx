import { useEffect, useState } from 'react';
import type { GameProps } from '@/core/types';
import {
  chooseAiPit,
  createMancalaState,
  sowPit,
  type MancalaState,
} from './engine';

function isValidSave(s: unknown): s is MancalaState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<MancalaState>).pits) && (s as Partial<MancalaState>).pits?.length === 14;
}

export default function MancalaGame({
  difficulty,
  mode,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<MancalaState>) {
  const [state, setState] = useState<MancalaState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createMancalaState(difficulty, mode)
  );

  useEffect(() => {
    onScoreChange(state.pits[6], {
      moves: state.moves,
      progressLabel: `P1 ${state.pits[6]} • P2 ${state.pits[13]}`,
    });
  }, [state.pits, state.moves, onScoreChange]);

  const finish = (next: MancalaState) => {
    if (!next.winner) return;
    if (next.winner === 'draw') {
      onGameEnd({ outcome: 'draw', score: next.pits[6], moves: next.moves, winnerLabel: 'Draw!' });
    } else {
      const p1Won = next.winner === 1;
      onGameEnd({
        outcome: mode === 'pass-and-play' ? 'won' : p1Won ? 'won' : 'lost',
        score: next.pits[6] * 10 + (p1Won ? 100 : 0),
        moves: next.moves,
        winnerLabel: mode === 'pass-and-play' ? `Player ${next.winner}` : p1Won ? 'You' : 'AI',
        summary: `Final stores: ${next.pits[6]} vs ${next.pits[13]}`,
      });
    }
  };

  useEffect(() => {
    if (paused || mode === 'pass-and-play' || state.winner || state.turn !== 2) return;
    const timer = setTimeout(() => {
      const pit = chooseAiPit(state);
      if (pit === null) return;
      const next = sowPit(state, pit);
      audio.play('move');
      setState(next);
      onSaveState(next, { score: next.pits[6], moves: next.moves });
      finish(next);
    }, 520);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, paused, mode]);

  const handlePit = (idx: number) => {
    if (paused || state.winner) return;
    if (mode === 'vs-ai' && state.turn !== 1) return;
    audio.unlock();
    const next = sowPit(state, idx);
    if (next === state) {
      audio.play('invalid');
      return;
    }
    audio.play('place');
    haptics.trigger('light');
    setState(next);
    onSaveState(next, { score: next.pits[6], moves: next.moves });
    finish(next);
  };

  const topPits = [12, 11, 10, 9, 8, 7];
  const bottomPits = [0, 1, 2, 3, 4, 5];

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-3 select-none">
      <p className="text-center text-xs font-semibold text-amber-200">{state.lastMessage}</p>

      <div className="flex w-full max-w-2xl items-stretch gap-2 rounded-[2rem] border-4 border-amber-800/80 bg-gradient-to-b from-[#6e3f1d] to-[#4a2811] p-3 shadow-2xl">
        {/* P2 Store (left) */}
        <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-[#341a09] shadow-inner sm:w-20">
          <span className="text-[10px] font-bold text-amber-300/70">{mode === 'vs-ai' ? 'AI' : 'P2'}</span>
          <span className="text-2xl font-black text-amber-200 tabular-nums">{state.pits[13]}</span>
        </div>

        {/* 2x6 Pits */}
        <div className="flex flex-1 flex-col gap-3">
          <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
            {topPits.map((pitIdx) => {
              const canTap = !paused && !state.winner && state.turn === 2 && mode === 'pass-and-play' && state.pits[pitIdx] > 0;
              return (
                <button
                  key={pitIdx}
                  type="button"
                  disabled={!canTap}
                  onClick={() => handlePit(pitIdx)}
                  aria-label={`Top pit ${pitIdx}, ${state.pits[pitIdx]} stones`}
                  className={`flex aspect-square flex-col items-center justify-center rounded-full bg-[#2f1809] shadow-[inset_0_4px_10px_rgba(0,0,0,0.65)] transition ${
                    canTap ? 'ring-2 ring-amber-400 active:scale-95 cursor-pointer' : ''
                  }`}
                >
                  <span className="text-lg font-black text-rose-300 tabular-nums">{state.pits[pitIdx]}</span>
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
            {bottomPits.map((pitIdx) => {
              const canTap = !paused && !state.winner && state.turn === 1 && state.pits[pitIdx] > 0;
              return (
                <button
                  key={pitIdx}
                  type="button"
                  disabled={!canTap}
                  onClick={() => handlePit(pitIdx)}
                  aria-label={`Bottom pit ${pitIdx + 1}, ${state.pits[pitIdx]} stones`}
                  className={`flex aspect-square flex-col items-center justify-center rounded-full bg-[#2f1809] shadow-[inset_0_4px_10px_rgba(0,0,0,0.65)] transition ${
                    canTap ? 'ring-2 ring-accent-cyan active:scale-95 cursor-pointer' : ''
                  }`}
                >
                  <span className="text-lg font-black text-accent-cyan tabular-nums">{state.pits[pitIdx]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* P1 Store (right) */}
        <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-[#341a09] shadow-inner sm:w-20">
          <span className="text-[10px] font-bold text-accent-cyan/80">{mode === 'vs-ai' ? 'YOU' : 'P1'}</span>
          <span className="text-2xl font-black text-accent-cyan tabular-nums">{state.pits[6]}</span>
        </div>
      </div>

      <p className="text-center text-xs text-muted">
        Turn: <strong className="text-ink">{state.turn === 1 ? (mode === 'vs-ai' ? 'You' : 'Player 1') : mode === 'vs-ai' ? 'AI' : 'Player 2'}</strong>
      </p>
    </div>
  );
}
