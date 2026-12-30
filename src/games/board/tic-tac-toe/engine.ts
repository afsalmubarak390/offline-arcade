import type { Difficulty, PlayMode } from '@/core/types';
import { findBestMove } from '@/shared/ai/minimax';

export type Mark = 'X' | 'O' | null;

export interface TicTacToeState {
  board: Mark[]; // 9
  turn: 'X' | 'O';
  winner: 'X' | 'O' | 'draw' | null;
  winLine: number[] | null;
  scores: { X: number; O: number; draw: number };
  moves: number;
  mode: PlayMode;
  difficulty: Difficulty;
}

const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export function createTicTacToeState(difficulty: Difficulty, mode: PlayMode): TicTacToeState {
  return {
    board: new Array<Mark>(9).fill(null),
    turn: 'X',
    winner: null,
    winLine: null,
    scores: { X: 0, O: 0, draw: 0 },
    moves: 0,
    mode,
    difficulty,
  };
}

export function checkWinner(board: Mark[]): { winner: 'X' | 'O' | 'draw' | null; line: number[] | null } {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  if (board.every((cell) => cell !== null)) return { winner: 'draw', line: null };
  return { winner: null, line: null };
}

export function applyMove(state: TicTacToeState, idx: number): TicTacToeState {
  if (state.winner || state.board[idx] !== null) return state;
  const board = [...state.board];
  board[idx] = state.turn;
  const { winner, line } = checkWinner(board);
  const scores = { ...state.scores };
  if (winner === 'X') scores.X++;
  else if (winner === 'O') scores.O++;
  else if (winner === 'draw') scores.draw++;
  return {
    ...state,
    board,
    turn: state.turn === 'X' ? 'O' : 'X',
    winner,
    winLine: line,
    scores,
    moves: state.moves + 1,
  };
}

export function chooseAiMove(state: TicTacToeState): number | null {
  const empties = state.board.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
  if (empties.length === 0) return null;
  if (state.difficulty === 'easy') {
    return empties[Math.floor(Math.random() * empties.length)];
  }
  if (state.difficulty === 'medium' && Math.random() < 0.35) {
    return empties[Math.floor(Math.random() * empties.length)];
  }
  const result = findBestMove<TicTacToeState, number>({
    state,
    maxDepth: 9,
    maximizing: false, // AI is 'O'
    getMoves: (s) => s.board.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0),
    applyMove: (s, move) => applyMove(s, move),
    isTerminal: (s) => s.winner !== null,
    evaluate: (s, rem) => {
      if (s.winner === 'X') return 10 + rem;
      if (s.winner === 'O') return -10 - rem;
      return 0;
    },
    isMaximizingPlayer: (s) => s.turn === 'X',
  });
  return result.move ?? empties[0];
}
