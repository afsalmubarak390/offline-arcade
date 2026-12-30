import type { Difficulty } from '@/core/types';
import { createPrng } from '@/shared/prng';

export interface MineCell {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  adjacent: number;
}

export interface MinesweeperState {
  rows: number;
  cols: number;
  mines: number;
  board: MineCell[][];
  initialized: boolean;
  flagMode: boolean;
  status: 'playing' | 'won' | 'lost';
  moves: number;
  score: number;
  difficulty: Difficulty;
  exploded: { r: number; c: number } | null;
}

export function configForDifficulty(difficulty: Difficulty): { rows: number; cols: number; mines: number } {
  if (difficulty === 'easy') return { rows: 8, cols: 8, mines: 10 };
  if (difficulty === 'hard') return { rows: 12, cols: 12, mines: 32 };
  return { rows: 10, cols: 10, mines: 20 };
}

export function createMinesweeperState(difficulty: Difficulty): MinesweeperState {
  const { rows, cols, mines } = configForDifficulty(difficulty);
  const board: MineCell[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({ mine: false, revealed: false, flagged: false, adjacent: 0 }))
  );
  return {
    rows,
    cols,
    mines,
    board,
    initialized: false,
    flagMode: false,
    status: 'playing',
    moves: 0,
    score: 0,
    difficulty,
    exploded: null,
  };
}

function populateMines(state: MinesweeperState, safeR: number, safeC: number, seed?: number): MineCell[][] {
  const rng = createPrng(seed ?? Date.now() ^ Math.floor(Math.random() * 1e9));
  const board = state.board.map((row) => row.map((cell) => ({ ...cell })));
  const candidates: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      if (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1) continue;
      candidates.push({ r, c });
    }
  }
  const chosen = rng.shuffle(candidates).slice(0, state.mines);
  for (const p of chosen) {
    board[p.r][p.c].mine = true;
  }
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      if (board[r][c].mine) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < state.rows && nc >= 0 && nc < state.cols && board[nr][nc].mine) {
            count++;
          }
        }
      }
      board[r][c].adjacent = count;
    }
  }
  return board;
}

export function countFlags(board: MineCell[][]): number {
  let n = 0;
  for (const row of board) for (const cell of row) if (cell.flagged) n++;
  return n;
}

export function countRevealedSafe(board: MineCell[][]): number {
  let n = 0;
  for (const row of board) for (const cell of row) if (cell.revealed && !cell.mine) n++;
  return n;
}

export function revealCell(state: MinesweeperState, r: number, c: number): { next: MinesweeperState; changed: boolean } {
  if (state.status !== 'playing') return { next: state, changed: false };
  if (state.board[r][c].flagged || state.board[r][c].revealed) return { next: state, changed: false };

  const board = state.initialized
    ? state.board.map((row) => row.map((cell) => ({ ...cell })))
    : populateMines(state, r, c);

  if (board[r][c].mine) {
    for (const row of board) {
      for (const cell of row) {
        if (cell.mine) cell.revealed = true;
      }
    }
    return {
      next: {
        ...state,
        board,
        initialized: true,
        status: 'lost',
        exploded: { r, c },
        moves: state.moves + 1,
      },
      changed: true,
    };
  }

  // BFS flood fill
  const stack: Array<{ r: number; c: number }> = [{ r, c }];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    const cell = board[cur.r][cur.c];
    if (cell.revealed || cell.flagged || cell.mine) continue;
    cell.revealed = true;
    if (cell.adjacent === 0) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = cur.r + dr;
          const nc = cur.c + dc;
          if (nr >= 0 && nr < state.rows && nc >= 0 && nc < state.cols && !board[nr][nc].revealed) {
            stack.push({ r: nr, c: nc });
          }
        }
      }
    }
  }

  const safeTotal = state.rows * state.cols - state.mines;
  const revealedSafe = countRevealedSafe(board);
  const won = revealedSafe >= safeTotal;
  const mult = state.difficulty === 'hard' ? 2 : state.difficulty === 'medium' ? 1.5 : 1;
  const score = Math.round(revealedSafe * 10 * mult + (won ? 250 * mult : 0));

  return {
    next: {
      ...state,
      board,
      initialized: true,
      status: won ? 'won' : 'playing',
      moves: state.moves + 1,
      score,
    },
    changed: true,
  };
}

export function toggleFlag(state: MinesweeperState, r: number, c: number): MinesweeperState {
  if (state.status !== 'playing' || state.board[r][c].revealed) return state;
  const board = state.board.map((row) => row.map((cell) => ({ ...cell })));
  board[r][c].flagged = !board[r][c].flagged;
  return { ...state, board };
}
