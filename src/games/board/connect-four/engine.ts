import type { Difficulty, PlayMode } from '@/core/types';
import { findBestMove } from '@/shared/ai/minimax';

export const C4_ROWS = 6;
export const C4_COLS = 7;

export type Disc = 0 | 1 | 2; // 0 empty, 1 Player 1 (cyan/yellow), 2 P2/AI (coral)

export interface ConnectFourState {
  board: Disc[][]; // 6x7
  turn: 1 | 2;
  winner: 1 | 2 | 'draw' | null;
  winCells: Array<[number, number]>;
  moves: number;
  lastDrop: { r: number; c: number } | null;
  mode: PlayMode;
  difficulty: Difficulty;
}

export function createConnectFourState(difficulty: Difficulty, mode: PlayMode): ConnectFourState {
  return {
    board: Array.from({ length: C4_ROWS }, () => new Array<Disc>(C4_COLS).fill(0)),
    turn: 1,
    winner: null,
    winCells: [],
    moves: 0,
    lastDrop: null,
    mode,
    difficulty,
  };
}

export function getValidColumns(board: Disc[][]): number[] {
  const cols: number[] = [];
  for (let c = 0; c < C4_COLS; c++) {
    if (board[0][c] === 0) cols.push(c);
  }
  return cols;
}

function checkFour(board: Disc[][]): { winner: 1 | 2 | 'draw' | null; cells: Array<[number, number]> } {
  const dirs: Array<[number, number]> = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < C4_ROWS; r++) {
    for (let c = 0; c < C4_COLS; c++) {
      const p = board[r][c];
      if (!p) continue;
      for (const [dr, dc] of dirs) {
        const cells: Array<[number, number]> = [[r, c]];
        for (let k = 1; k < 4; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= C4_ROWS || nc < 0 || nc >= C4_COLS || board[nr][nc] !== p) break;
          cells.push([nr, nc]);
        }
        if (cells.length === 4) return { winner: p as 1 | 2, cells };
      }
    }
  }
  if (getValidColumns(board).length === 0) return { winner: 'draw', cells: [] };
  return { winner: null, cells: [] };
}

export function dropDisc(state: ConnectFourState, col: number): ConnectFourState {
  if (state.winner || col < 0 || col >= C4_COLS || state.board[0][col] !== 0) return state;
  const board = state.board.map((row) => [...row]);
  let row = C4_ROWS - 1;
  while (row >= 0 && board[row][col] !== 0) row--;
  board[row][col] = state.turn;
  const { winner, cells } = checkFour(board);
  return {
    ...state,
    board,
    turn: state.turn === 1 ? 2 : 1,
    winner,
    winCells: cells,
    moves: state.moves + 1,
    lastDrop: { r: row, c: col },
  };
}

function scoreWindow(window: Disc[], player: Disc): number {
  const opp: Disc = player === 1 ? 2 : 1;
  const pCount = window.filter((v) => v === player).length;
  const oCount = window.filter((v) => v === opp).length;
  const eCount = window.filter((v) => v === 0).length;
  if (pCount === 4) return 1000;
  if (pCount === 3 && eCount === 1) return 18;
  if (pCount === 2 && eCount === 2) return 5;
  if (oCount === 3 && eCount === 1) return -24;
  return 0;
}

function evaluateBoard(state: ConnectFourState): number {
  if (state.winner === 2) return 100000;
  if (state.winner === 1) return -100000;
  if (state.winner === 'draw') return 0;

  let score = 0;
  // Center column preference
  for (let r = 0; r < C4_ROWS; r++) {
    if (state.board[r][3] === 2) score += 6;
    else if (state.board[r][3] === 1) score -= 6;
  }
  const b = state.board;
  for (let r = 0; r < C4_ROWS; r++) {
    for (let c = 0; c < C4_COLS - 3; c++) {
      score += scoreWindow([b[r][c], b[r][c + 1], b[r][c + 2], b[r][c + 3]], 2);
    }
  }
  for (let c = 0; c < C4_COLS; c++) {
    for (let r = 0; r < C4_ROWS - 3; r++) {
      score += scoreWindow([b[r][c], b[r + 1][c], b[r + 2][c], b[r + 3][c]], 2);
    }
  }
  for (let r = 0; r < C4_ROWS - 3; r++) {
    for (let c = 0; c < C4_COLS - 3; c++) {
      score += scoreWindow([b[r][c], b[r + 1][c + 1], b[r + 2][c + 2], b[r + 3][c + 3]], 2);
      score += scoreWindow([b[r + 3][c], b[r + 2][c + 1], b[r + 1][c + 2], b[r][c + 3]], 2);
    }
  }
  return score;
}

export function chooseAiColumn(state: ConnectFourState): number | null {
  const cols = getValidColumns(state.board);
  if (cols.length === 0) return null;
  if (state.difficulty === 'easy') {
    return cols[Math.floor(Math.random() * cols.length)];
  }
  const depth = state.difficulty === 'hard' ? 4 : 2;
  const result = findBestMove<ConnectFourState, number>({
    state,
    maxDepth: depth,
    timeBudgetMs: 280,
    maximizing: true, // AI is player 2
    getMoves: (s) => getValidColumns(s.board),
    orderMoves: (_s, moves) => [...moves].sort((a, b) => Math.abs(a - 3) - Math.abs(b - 3)),
    applyMove: (s, col) => dropDisc(s, col),
    isTerminal: (s) => s.winner !== null,
    evaluate: (s, rem) => evaluateBoard(s) + (s.winner === 2 ? rem * 10 : s.winner === 1 ? -rem * 10 : 0),
    isMaximizingPlayer: (s) => s.turn === 2,
  });
  return result.move ?? cols[0];
}
