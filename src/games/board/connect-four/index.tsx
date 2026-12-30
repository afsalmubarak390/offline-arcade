import { useEffect, useState } from 'react';
import type { GameProps } from '@/core/types';
import { useKeyboard } from '@/shared/useKeyboard';
import {
  C4_COLS,
  C4_ROWS,
  chooseAiColumn,
  createConnectFourState,
  dropDisc,
  type ConnectFourState,
} from './engine';

function isValidSave(s: unknown): s is ConnectFourState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<ConnectFourState>).board);
}

export default function ConnectFourGame({
  difficulty,
  mode,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<ConnectFourState>) {
  const [state, setState] = useState<ConnectFourState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createConnectFourState(difficulty, mode)
  );
  const [cursorCol, setCursorCol] = useState(3);

  useEffect(() => {
    onScoreChange(state.moves, {
      moves: state.moves,
      progressLabel: state.winner
        ? state.winner === 'draw'
          ? 'Draw'
          : `P${state.winner} Wins`
        : `Turn: ${state.turn === 1 ? (mode === 'vs-ai' ? 'You' : 'P1') : mode === 'vs-ai' ? 'AI' : 'P2'}`,
    });
  }, [state.moves, state.winner, state.turn, mode, onScoreChange]);

  const finish = (next: ConnectFourState) => {
    if (!next.winner) return;
    if (next.winner === 'draw') {
      onGameEnd({ outcome: 'draw', score: next.moves, moves: next.moves, winnerLabel: 'Draw!' });
    } else {
      const p1Won = next.winner === 1;
      const score = p1Won ? Math.max(100, 400 - next.moves * 8) : 0;
      onGameEnd({
        outcome: mode === 'pass-and-play' ? 'won' : p1Won ? 'won' : 'lost',
        score,
        moves: next.moves,
        winnerLabel: mode === 'pass-and-play' ? `Player ${next.winner}` : p1Won ? 'You' : 'AI',
        summary: `Four in a row in ${next.moves} drops!`,
      });
    }
  };

  useEffect(() => {
    if (paused || mode === 'pass-and-play' || state.winner || state.turn !== 2) return;
    const timer = setTimeout(() => {
      const col = chooseAiColumn(state);
      if (col === null) return;
      const next = dropDisc(state, col);
      audio.play('place');
      setState(next);
      onSaveState(next, { score: next.moves, moves: next.moves });
      finish(next);
    }, 380);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, paused, mode]);

  const handleCol = (c: number) => {
    if (paused || state.winner) return;
    if (mode === 'vs-ai' && state.turn !== 1) return;
    audio.unlock();
    const next = dropDisc(state, c);
    if (next === state) {
      audio.play('invalid');
      return;
    }
    audio.play('place');
    haptics.trigger('light');
    setState(next);
    onSaveState(next, { score: next.moves, moves: next.moves });
    finish(next);
  };

  useKeyboard(
    (e) => {
      if (e.key === 'ArrowLeft') setCursorCol((c) => Math.max(0, c - 1));
      else if (e.key === 'ArrowRight') setCursorCol((c) => Math.min(C4_COLS - 1, c + 1));
      else if (e.key === 'Enter' || e.key === ' ') handleCol(cursorCol);
    },
    { paused, preventDefaultKeys: ['ArrowLeft', 'ArrowRight', ' '] }
  );

  const winSet = new Set(state.winCells.map(([r, c]) => `${r},${c}`));

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-3 select-none">
      <p className="text-xs font-bold text-ink">
        {state.winner
          ? state.winner === 'draw'
            ? 'Draw!'
            : `${mode === 'pass-and-play' ? `Player ${state.winner}` : state.winner === 1 ? 'You' : 'AI'} won!`
          : mode === 'pass-and-play'
            ? `Player ${state.turn}'s turn • ${state.moves} drops`
            : state.turn === 1
              ? `Your turn • ${state.moves} drops`
              : `AI's turn • ${state.moves} drops`}
      </p>

      <div className="flex items-center gap-3 text-xs font-bold">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 ${state.turn === 1 && !state.winner ? 'bg-amber-400/20 text-amber-300 ring-1 ring-amber-400' : 'bg-card text-muted'}`}>
          <span className="h-3 w-3 rounded-full bg-amber-400" />
          {mode === 'vs-ai' ? 'You' : 'Player 1'}
        </span>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 ${state.turn === 2 && !state.winner ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-400' : 'bg-card text-muted'}`}>
          <span className="h-3 w-3 rounded-full bg-rose-500" />
          {mode === 'vs-ai' ? 'AI' : 'Player 2'}
        </span>
      </div>

      <div className="w-full max-w-md rounded-3xl border-4 border-sky-700 bg-gradient-to-b from-sky-600 to-blue-800 p-2.5 shadow-2xl">
        <div
          className="grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${C4_COLS}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: C4_ROWS * C4_COLS }, (_, idx) => {
            const r = Math.floor(idx / C4_COLS);
            const c = idx % C4_COLS;
            const val = state.board[r][c];
            const isWin = winSet.has(`${r},${c}`);
            const isLast = state.lastDrop?.r === r && state.lastDrop?.c === c;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleCol(c)}
                aria-label={`Drop in column ${c + 1}`}
                className={`aspect-square rounded-full p-0.5 transition active:scale-95 ${
                  cursorCol === c && !state.winner ? 'bg-white/10' : ''
                }`}
              >
                <div
                  className={`h-full w-full rounded-full transition-all duration-200 ${
                    val === 1
                      ? 'bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-600 shadow-inner'
                      : val === 2
                        ? 'bg-gradient-to-br from-rose-300 via-rose-500 to-red-700 shadow-inner'
                        : 'bg-[#0b1324] shadow-[inset_0_3px_8px_rgba(0,0,0,0.65)]'
                  } ${isWin ? 'ring-4 ring-white animate-pulse' : isLast ? 'ring-2 ring-white/70' : ''}`}
                />
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-center text-xs text-muted">Tap any column (or Left/Right + Space) to drop a disc</p>
    </div>
  );
}
