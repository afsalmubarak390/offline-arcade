import type { Difficulty } from '@/core/types';
import { createPrng } from '@/shared/prng';

export const NM_COLS = 9;

export interface NumberMatchState {
  cells: number[]; // 0 means cleared
  selected: number | null;
  addRowsLeft: number;
  score: number;
  moves: number;
  level: number;
  rowsCleared: number;
  status: 'playing' | 'won' | 'gameover';
}

export function createNumberMatchState(level: number, difficulty: Difficulty): NumberMatchState {
  const initialRows = difficulty === 'hard' ? 4 : 3;
  const rng = createPrng(`number-match-${difficulty}-${level}`);
  const cells: number[] = [];
  for (let i = 0; i < initialRows * NM_COLS; i++) {
    cells.push(rng.nextInt(1, 9));
  }
  return {
    cells,
    selected: null,
    addRowsLeft: difficulty === 'easy' ? 6 : difficulty === 'medium' ? 4 : 3,
    score: 0,
    moves: 0,
    level,
    rowsCleared: 0,
    status: 'playing',
  };
}

export function valuesMatch(a: number, b: number): boolean {
  if (a <= 0 || b <= 0) return false;
  return a === b || a + b === 10;
}

export function canConnectIndices(cells: number[], i: number, j: number): boolean {
  if (i === j || i < 0 || j < 0 || i >= cells.length || j >= cells.length) return false;
  if (!valuesMatch(cells[i], cells[j])) return false;

  const [a, b] = i < j ? [i, j] : [j, i];

  // Linear scan (covers horizontal AND row wrap across cleared cells!)
  let linearClear = true;
  for (let k = a + 1; k < b; k++) {
    if (cells[k] !== 0) {
      linearClear = false;
      break;
    }
  }
  if (linearClear) return true;

  const ar = Math.floor(a / NM_COLS);
  const ac = a % NM_COLS;
  const br = Math.floor(b / NM_COLS);
  const bc = b % NM_COLS;

  // Vertical
  if (ac === bc) {
    let ok = true;
    for (let r = ar + 1; r < br; r++) {
      if (cells[r * NM_COLS + ac] !== 0) { ok = false; break; }
    }
    if (ok) return true;
  }

  // Diagonal
  const dr = br - ar;
  const dc = bc - ac;
  if (Math.abs(dr) === Math.abs(dc)) {
    const stepC = dc > 0 ? 1 : -1;
    let ok = true;
    for (let s = 1; s < dr; s++) {
      if (cells[(ar + s) * NM_COLS + (ac + s * stepC)] !== 0) {
        ok = false;
        break;
      }
    }
    if (ok) return true;
  }

  return false;
}

export function findHintPair(cells: number[]): [number, number] | null {
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] === 0) continue;
    for (let j = i + 1; j < cells.length; j++) {
      if (cells[j] === 0) continue;
      if (canConnectIndices(cells, i, j)) return [i, j];
    }
  }
  return null;
}

function collapseEmptyRows(cells: number[]): { collapsed: number[]; cleared: number } {
  const rows = Math.ceil(cells.length / NM_COLS);
  const kept: number[] = [];
  let cleared = 0;
  for (let r = 0; r < rows; r++) {
    const slice = cells.slice(r * NM_COLS, (r + 1) * NM_COLS);
    while (slice.length < NM_COLS) slice.push(0);
    if (slice.every((v) => v === 0)) cleared++;
    else kept.push(...slice);
  }
  return { collapsed: kept, cleared };
}

export function matchPair(state: NumberMatchState, idxA: number, idxB: number): { next: NumberMatchState; matched: boolean } {
  if (!canConnectIndices(state.cells, idxA, idxB)) {
    return { next: { ...state, selected: null }, matched: false };
  }
  const raw = [...state.cells];
  raw[idxA] = 0;
  raw[idxB] = 0;
  const { collapsed, cleared } = collapseEmptyRows(raw);
  const gained = 15 + cleared * 60;
  const remaining = collapsed.filter((v) => v !== 0).length;
  const won = remaining === 0;
  const bonus = won ? 250 + state.level * 30 : 0;
  const hasMore = won || findHintPair(collapsed) !== null || state.addRowsLeft > 0;
  return {
    next: {
      ...state,
      cells: collapsed,
      selected: null,
      score: state.score + gained + bonus,
      moves: state.moves + 1,
      rowsCleared: state.rowsCleared + cleared,
      status: won ? 'won' : hasMore ? 'playing' : 'gameover',
    },
    matched: true,
  };
}

export function addRemainingRow(state: NumberMatchState): NumberMatchState {
  if (state.addRowsLeft <= 0 || state.status !== 'playing') return state;
  const remaining = state.cells.filter((v) => v > 0);
  // Trim trailing zeros so new digits append cleanly right after last active digit
  let end = state.cells.length;
  while (end > 0 && state.cells[end - 1] === 0) end--;
  const prefix = state.cells.slice(0, end);
  const nextCells = [...prefix, ...remaining];
  // Pad to multiple of 9
  while (nextCells.length % NM_COLS !== 0) nextCells.push(0);
  const canContinue = findHintPair(nextCells) !== null || state.addRowsLeft - 1 > 0;
  return {
    ...state,
    cells: nextCells,
    selected: null,
    addRowsLeft: state.addRowsLeft - 1,
    status: canContinue ? 'playing' : 'gameover',
  };
}
