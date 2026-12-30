import { useEffect, useState } from 'react';
import type { GameProps } from '@/core/types';
import {
  applyMove,
  chooseAiMove,
  createTicTacToeState,
  type TicTacToeState,
} from './engine';

function isValidSave(s: unknown): s is TicTacToeState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<TicTacToeState>).board) && (s as Partial<TicTacToeState>).board?.length === 9;
}

export default function TicTacToeGame({
  difficulty,
  mode,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<TicTacToeState>) {
  const [state, setState] = useState<TicTacToeState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createTicTacToeState(difficulty, mode)
  );

  useEffect(() => {
    onScoreChange(state.scores.X, {
      moves: state.moves,
      progressLabel: state.winner
        ? state.winner === 'draw'
          ? 'Draw'
          : `${state.winner} Wins`
        : `${state.turn}'s turn`,
    });
  }, [state.scores.X, state.moves, state.winner, state.turn, onScoreChange]);

  const finishIfNeeded = (next: TicTacToeState) => {
    if (!next.winner) return;
    if (next.winner === 'draw') {
      onGameEnd({ outcome: 'draw', score: next.scores.X, moves: next.moves, winnerLabel: 'Draw!', summary: 'A balanced match!' });
    } else if (mode === 'pass-and-play') {
      onGameEnd({ outcome: 'won', score: next.scores[next.winner], moves: next.moves, winnerLabel: `Player ${next.winner}`, summary: `${next.winner} aligned three in a row!` });
    } else {
      onGameEnd({
        outcome: next.winner === 'X' ? 'won' : 'lost',
        score: next.winner === 'X' ? 100 + (difficulty === 'hard' ? 100 : difficulty === 'medium' ? 50 : 0) : 0,
        moves: next.moves,
        winnerLabel: next.winner === 'X' ? 'You (X)' : 'AI (O)',
        summary: next.winner === 'X' ? 'You defeated the AI!' : 'AI connected three in a row.',
      });
    }
  };

  useEffect(() => {
    if (paused || mode === 'pass-and-play' || state.winner || state.turn !== 'O') return;
    const timer = setTimeout(() => {
      const idx = chooseAiMove(state);
      if (idx === null) return;
      const next = applyMove(state, idx);
      audio.play('place');
      setState(next);
      onSaveState(next, { score: next.scores.X, moves: next.moves });
      finishIfNeeded(next);
    }, 360);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, paused, mode]);

  const handleCell = (idx: number) => {
    if (paused || state.winner || state.board[idx] !== null) return;
    if (mode === 'vs-ai' && state.turn !== 'X') return;
    audio.unlock();
    const next = applyMove(state, idx);
    audio.play('place');
    haptics.trigger('light');
    setState(next);
    onSaveState(next, { score: next.scores.X, moves: next.moves });
    finishIfNeeded(next);
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 p-4 select-none">
      <div className="flex items-center gap-4 text-sm font-bold">
        <span className={`rounded-xl px-3.5 py-1.5 ${state.turn === 'X' && !state.winner ? 'bg-accent text-white ring-2 ring-accent-cyan' : 'bg-card text-accent-cyan'}`}>
          X: {mode === 'vs-ai' ? 'You' : 'Player 1'}
        </span>
        <span className="text-muted">vs</span>
        <span className={`rounded-xl px-3.5 py-1.5 ${state.turn === 'O' && !state.winner ? 'bg-rose-500 text-white ring-2 ring-rose-300' : 'bg-card text-rose-400'}`}>
          O: {mode === 'vs-ai' ? 'AI' : 'Player 2'}
        </span>
      </div>

      <div className="grid aspect-square w-full max-w-xs grid-cols-3 gap-2.5 rounded-3xl border border-border bg-secondary p-3 shadow-2xl">
        {state.board.map((mark, idx) => {
          const isWin = state.winLine?.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              disabled={Boolean(mark) || Boolean(state.winner) || paused}
              onClick={() => handleCell(idx)}
              aria-label={`Square ${idx + 1}${mark ? ` ${mark}` : ' empty'}`}
              className={`flex items-center justify-center rounded-2xl text-5xl font-black transition active:scale-95 ${
                isWin
                  ? 'bg-success/25 ring-2 ring-success'
                  : 'bg-card hover:bg-elevated'
              } ${mark === 'X' ? 'text-accent-cyan' : 'text-rose-400'}`}
            >
              {mark ?? ''}
            </button>
          );
        })}
      </div>

      <p className="text-center text-xs text-muted">
        {state.winner
          ? state.winner === 'draw'
            ? 'It is a draw!'
            : `${state.winner} wins!`
          : `Turn: ${state.turn}`}
      </p>
    </div>
  );
}
