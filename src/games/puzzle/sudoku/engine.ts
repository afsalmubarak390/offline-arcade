import type { Difficulty } from '@/core/types';
import { createPrng } from '@/shared/prng';

export interface SudokuState {
  puzzle: number[];   // 81, 0 empty
  solution: number[]; // 81 solved
  board: number[];    // 81 current
  fixed: boolean[];   // 81 clues
  notes: number[][];  // 81 arrays of candidate digits
  selected: number | null;
  notesMode: boolean;
  mistakes: number;
  hintsUsed: number;
  moves: number;
  solved: boolean;
  score: number;
  difficulty: Difficulty;
}

const CLUES_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 42,
  medium: 34,
  hard: 28,
};

function isValidPlacement(grid: number[], r: number, c: number, val: number): boolean {
  for (let i = 0; i < 9; i++) {
    if (grid[r * 9 + i] === val) return false;
    if (grid[i * 9 + c] === val) return false;
  }
  const br = Math.floor(r / 3) * 3;
  const bc = Math.floor(c / 3) * 3;
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      if (grid[(br + dr) * 9 + (bc + dc)] === val) return false;
    }
  }
  return true;
}

function generateSolvedGrid(rng: ReturnType<typeof createPrng>): number[] {
  const grid = new Array<number>(81).fill(0);

  // Fill diagonal 3x3 boxes independently first for fast randomized generation
  for (let b = 0; b < 9; b += 4) {
    const br = Math.floor(b / 3) * 3;
    const bc = (b % 3) * 3;
    const digits = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    let idx = 0;
    for (let dr = 0; dr < 3; dr++) {
      for (let dc = 0; dc < 3; dc++) {
        grid[(br + dr) * 9 + (bc + dc)] = digits[idx++];
      }
    }
  }

  function solve(pos: number): boolean {
    if (pos >= 81) return true;
    if (grid[pos] !== 0) return solve(pos + 1);
    const r = Math.floor(pos / 9);
    const c = pos % 9;
    const digits = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    for (const d of digits) {
      if (isValidPlacement(grid, r, c, d)) {
        grid[pos] = d;
        if (solve(pos + 1)) return true;
        grid[pos] = 0;
      }
    }
    return false;
  }

  solve(0);
  return grid;
}

export function createSudokuState(difficulty: Difficulty, seed?: number): SudokuState {
  const rng = createPrng(seed ?? Date.now() ^ Math.floor(Math.random() * 1e9));
  const solution = generateSolvedGrid(rng);
  const puzzle = [...solution];
  const targetClues = CLUES_BY_DIFFICULTY[difficulty];
  const indices = rng.shuffle(Array.from({ length: 81 }, (_, i) => i));
  let removed = 0;
  const maxRemove = 81 - targetClues;
  for (const idx of indices) {
    if (removed >= maxRemove) break;
    puzzle[idx] = 0;
    removed++;
  }
  const fixed = puzzle.map((v) => v !== 0);
  return {
    puzzle,
    solution,
    board: [...puzzle],
    fixed,
    notes: Array.from({ length: 81 }, () => []),
    selected: null,
    notesMode: false,
    mistakes: 0,
    hintsUsed: 0,
    moves: 0,
    solved: false,
    score: 0,
    difficulty,
  };
}

export function getConflicts(board: number[]): Set<number> {
  const conflicts = new Set<number>();
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const idx = r * 9 + c;
      const val = board[idx];
      if (val === 0) continue;
      for (let i = 0; i < 9; i++) {
        if (i !== c && board[r * 9 + i] === val) {
          conflicts.add(idx);
          conflicts.add(r * 9 + i);
        }
        if (i !== r && board[i * 9 + c] === val) {
          conflicts.add(idx);
          conflicts.add(i * 9 + c);
        }
      }
      const br = Math.floor(r / 3) * 3;
      const bc = Math.floor(c / 3) * 3;
      for (let dr = 0; dr < 3; dr++) {
        for (let dc = 0; dc < 3; dc++) {
          const other = (br + dr) * 9 + (bc + dc);
          if (other !== idx && board[other] === val) {
            conflicts.add(idx);
            conflicts.add(other);
          }
        }
      }
    }
  }
  return conflicts;
}

export function countFilled(board: number[]): number {
  let n = 0;
  for (const v of board) if (v !== 0) n++;
  return n;
}

export function computeScore(state: SudokuState): number {
  const diffMult = state.difficulty === 'hard' ? 20 : state.difficulty === 'medium' ? 14 : 10;
  let correct = 0;
  for (let i = 0; i < 81; i++) {
    if (!state.fixed[i] && state.board[i] !== 0 && state.board[i] === state.solution[i]) {
      correct++;
    }
  }
  const base = correct * diffMult;
  const penalty = state.mistakes * 25 + state.hintsUsed * 30;
  const bonus = state.solved ? 250 * (state.difficulty === 'hard' ? 2 : state.difficulty === 'medium' ? 1.5 : 1) : 0;
  return Math.max(0, Math.round(base + bonus - penalty));
}

export function placeDigit(state: SudokuState, digit: number): { next: SudokuState; isError: boolean; changed: boolean } {
  if (state.selected === null || state.fixed[state.selected] || state.solved) {
    return { next: state, isError: false, changed: false };
  }
  const idx = state.selected;

  if (state.notesMode && digit !== 0) {
    const cur = state.notes[idx];
    const nextNotes = state.notes.map((arr, i) =>
      i !== idx ? arr : cur.includes(digit) ? arr.filter((d) => d !== digit) : [...arr, digit].sort((a, b) => a - b)
    );
    return { next: { ...state, notes: nextNotes }, isError: false, changed: true };
  }

  const nextBoard = [...state.board];
  nextBoard[idx] = digit;
  const nextNotes = state.notes.map((arr, i) => (i === idx ? [] : arr));
  const isError = digit !== 0 && digit !== state.solution[idx];
  const solved = digit !== 0 && nextBoard.every((v, i) => v === state.solution[i]);

  const updated: SudokuState = {
    ...state,
    board: nextBoard,
    notes: nextNotes,
    mistakes: state.mistakes + (isError ? 1 : 0),
    moves: state.moves + 1,
    solved,
    score: 0,
  };
  updated.score = computeScore(updated);
  return { next: updated, isError, changed: true };
}

export function applyHint(state: SudokuState): SudokuState {
  if (state.solved) return state;
  const targetIdx =
    state.selected !== null && state.board[state.selected] !== state.solution[state.selected]
      ? state.selected
      : state.board.findIndex((v, i) => v !== state.solution[i]);
  if (targetIdx === -1) return state;

  const nextBoard = [...state.board];
  nextBoard[targetIdx] = state.solution[targetIdx];
  const nextNotes = state.notes.map((arr, i) => (i === targetIdx ? [] : arr));
  const solved = nextBoard.every((v, i) => v === state.solution[i]);

  const updated: SudokuState = {
    ...state,
    board: nextBoard,
    notes: nextNotes,
    selected: targetIdx,
    hintsUsed: state.hintsUsed + 1,
    moves: state.moves + 1,
    solved,
    score: 0,
  };
  updated.score = computeScore(updated);
  return updated;
}
