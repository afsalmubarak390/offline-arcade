import { useEffect, useMemo, useState } from 'react';
import { Crown } from 'lucide-react';
import type { GameProps } from '@/core/types';
import {
  applyCheckersMove,
  chooseAiCheckersMove,
  createCheckersState,
  getLegalCheckersMoves,
  type CheckersMove,
  type CheckersState,
} from './engine';

function isValidSave(s: unknown): s is CheckersState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<CheckersState>).board) && (s as Partial<CheckersState>).board?.length === 64;
}

export default function CheckersGame({
  difficulty,
  mode,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<CheckersState>) {
  const [state, setState] = useState<CheckersState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createCheckersState(difficulty, mode)
  );
  const [selected, setSelected] = useState<number | null>(null);

  const legal = useMemo(() => getLegalCheckersMoves(state), [state]);
  const activeFrom = state.mustContinueFrom ?? selected;
  const targets = useMemo(
    () => new Map<number, CheckersMove>(legal.filter((m) => m.from === activeFrom).map((m) => [m.to, m])),
    [legal, activeFrom]
  );

  useEffect(() => {
    onScoreChange(state.capturesR * 25, {
      moves: state.moves,
      progressLabel: `R:${state.capturesR} • B:${state.capturesB}`,
    });
  }, [state.capturesR, state.capturesB, state.moves, onScoreChange]);

  const finish = (next: CheckersState) => {
    if (!next.winner) return;
    const redWon = next.winner === 'r';
    onGameEnd({
      outcome: mode === 'pass-and-play' ? 'won' : redWon ? 'won' : 'lost',
      score: next.capturesR * 25 + (redWon ? 150 : 0),
      moves: next.moves,
      winnerLabel: redWon ? 'Red' : 'Dark',
      summary: `${redWon ? 'Red' : 'Dark'} cleared the board in ${next.moves} moves!`,
    });
  };

  useEffect(() => {
    if (paused || mode === 'pass-and-play' || state.winner || state.turn !== 'b') return;
    const timer = setTimeout(() => {
      const move = chooseAiCheckersMove(state);
      if (!move) return;
      const next = applyCheckersMove(state, move);
      audio.play(move.jumpSq !== undefined ? 'capture' : 'move');
      setState(next);
      onSaveState(next, { score: next.capturesR * 25, moves: next.moves });
      finish(next);
    }, 360);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, paused, mode]);

  const handleSq = (sq: number) => {
    if (paused || state.winner) return;
    if (mode === 'vs-ai' && state.turn !== 'r') return;
    audio.unlock();
    const move = targets.get(sq);
    if (move) {
      const next = applyCheckersMove(state, move);
      audio.play(move.jumpSq !== undefined ? 'capture' : 'place');
      haptics.trigger(move.jumpSq !== undefined ? 'medium' : 'light');
      setSelected(next.mustContinueFrom);
      setState(next);
      onSaveState(next, { score: next.capturesR * 25, moves: next.moves });
      finish(next);
      return;
    }
    if (legal.some((m) => m.from === sq)) {
      audio.play('select');
      setSelected(sq);
    } else if (state.mustContinueFrom === null) {
      setSelected(null);
    }
  };

  const hasForcedJump = legal.some((m) => m.jumpSq !== undefined);

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-3 select-none">
      <div className="flex w-full max-w-md items-center justify-between text-xs font-bold">
        <span className={`rounded-xl px-3 py-1 ${state.turn === 'r' ? 'bg-rose-500/25 text-rose-300 ring-1 ring-rose-400' : 'bg-card text-muted'}`}>
          Red: {state.capturesR}
        </span>
        <span className="rounded-full bg-card px-2.5 py-0.5 text-[11px] font-extrabold text-ink">
          {state.winner
            ? `${state.winner === 'r' ? 'Red' : 'Black'} Wins!`
            : hasForcedJump
              ? `Jump! (${state.turn === 'r' ? 'Red' : 'Black'})`
              : `${state.turn === 'r' ? "Red's" : "Black's"} turn`}
        </span>
        <span className={`rounded-xl px-3 py-1 ${state.turn === 'b' ? 'bg-slate-600/50 text-white ring-1 ring-slate-300' : 'bg-card text-muted'}`}>
          Black: {state.capturesB}
        </span>
      </div>

      <div className="grid aspect-square w-full max-w-md grid-cols-8 overflow-hidden rounded-2xl border-2 border-amber-700/70 shadow-2xl">
        {state.board.map((piece, sq) => {
          const r = Math.floor(sq / 8);
          const c = sq % 8;
          const isDark = (r + c) % 2 === 1;
          const isSel = activeFrom === sq;
          const isTarget = targets.has(sq);
          const isMovable = legal.some((m) => m.from === sq);
          return (
            <button
              key={sq}
              type="button"
              onClick={() => handleSq(sq)}
              aria-label={`Checkers square ${r + 1},${c + 1}`}
              className={`relative flex items-center justify-center ${
                isDark ? 'bg-[#3d2b1f]' : 'bg-[#d4b895]'
              } ${isSel ? 'ring-2 ring-inset ring-accent-cyan' : ''}`}
            >
              {piece && (
                <div
                  className={`flex h-4/5 w-4/5 items-center justify-center rounded-full border-2 shadow-lg transition ${
                    piece.color === 'r'
                      ? 'border-rose-200 bg-gradient-to-br from-rose-400 to-red-700 text-amber-200'
                      : 'border-slate-400 bg-gradient-to-br from-slate-600 to-slate-950 text-amber-300'
                  } ${isMovable && (mode === 'pass-and-play' || state.turn === 'r') ? 'ring-2 ring-accent-cyan/70' : ''}`}
                >
                  {piece.king && <Crown className="h-4 w-4" aria-hidden="true" />}
                </div>
              )}
              {isTarget && (
                <span className="h-4 w-4 rounded-full bg-accent-cyan/85 ring-2 ring-white/70" />
              )}
            </button>
          );
        })}
      </div>

      <p className="text-center text-xs text-muted">Captures are mandatory. Reach the back row to crown a King.</p>
    </div>
  );
}
