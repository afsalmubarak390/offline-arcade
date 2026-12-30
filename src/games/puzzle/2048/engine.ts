import type { Difficulty } from '@/core/types';

export type Direction = 'up' | 'down' | 'left' | 'right';
export type Grid2048 = number[][];

export interface State2048 {
  grid: Grid2048;
  score: number;
  moves: number;
  won: boolean;
  keepPlaying: boolean;
  gameOver: boolean;
  target: number;
  lastMerged: number[];
  history: Array<{ grid: Grid2048; score: number; moves: number }>;
}

export function targetForDifficulty(difficulty: Difficulty): number {
  if (difficulty === 'easy') return 1024;
  if (difficulty === 'hard') return 4096;
  return 2048;
}

export function cloneGrid(grid: Grid2048): Grid2048 {
  return grid.map((row) => [...row]);
}

export function emptyCells(grid: Grid2048): Array<{ r: number; c: number }> {
  const cells: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (grid[r][c] === 0) cells.push({ r, c });
    }
  }
  return cells;
}

export function spawnTile(grid: Grid2048, rng: () => number = Math.random): Grid2048 {
  const next = cloneGrid(grid);
  const empties = emptyCells(next);
  if (empties.length === 0) return next;
  const pick = empties[Math.floor(rng() * empties.length)];
  next[pick.r][pick.c] = rng() < 0.9 ? 2 : 4;
  return next;
}

export function createInitialState(difficulty: Difficulty, rng: () => number = Math.random): State2048 {
  let grid: Grid2048 = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  grid = spawnTile(grid, rng);
  grid = spawnTile(grid, rng);
  return {
    grid,
    score: 0,
    moves: 0,
    won: false,
    keepPlaying: false,
    gameOver: false,
    target: targetForDifficulty(difficulty),
    lastMerged: [],
    history: [],
  };
}

function slideLineLeft(line: number[]): { row: number[]; gained: number; mergedIndices: number[] } {
  const compact = line.filter((v) => v !== 0);
  const out: number[] = [];
  const mergedIndices: number[] = [];
  let gained = 0;

  let i = 0;
  while (i < compact.length) {
    if (i + 1 < compact.length && compact[i] === compact[i + 1]) {
      const merged = compact[i] * 2;
      out.push(merged);
      mergedIndices.push(out.length - 1);
      gained += merged;
      i += 2;
    } else {
      out.push(compact[i]);
      i += 1;
    }
  }
  while (out.length < 4) out.push(0);
  return { row: out, gained, mergedIndices };
}

export function canMove(grid: Grid2048): boolean {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const v = grid[r][c];
      if (v === 0) return true;
      if (r < 3 && grid[r + 1][c] === v) return true;
      if (c < 3 && grid[r][c + 1] === v) return true;
    }
  }
  return false;
}

export function getMaxTile(grid: Grid2048): number {
  let max = 0;
  for (const row of grid) {
    for (const v of row) {
      if (v > max) max = v;
    }
  }
  return max;
}

export function moveState(
  state: State2048,
  dir: Direction,
  rng: () => number = Math.random
): { next: State2048; moved: boolean; gained: number; newlyWon: boolean } {
  if (state.gameOver) return { next: state, moved: false, gained: 0, newlyWon: false };

  const working = cloneGrid(state.grid);
  const lastMerged: number[] = [];
  let moved = false;
  let totalGained = 0;

  for (let i = 0; i < 4; i++) {
    let line: number[];
    if (dir === 'left') line = working[i];
    else if (dir === 'right') line = [...working[i]].reverse();
    else if (dir === 'up') line = [working[0][i], working[1][i], working[2][i], working[3][i]];
    else line = [working[3][i], working[2][i], working[1][i], working[0][i]];

    const { row, gained, mergedIndices } = slideLineLeft(line);
    totalGained += gained;

    const finalLine = dir === 'right' || dir === 'down' ? [...row].reverse() : row;

    for (let j = 0; j < 4; j++) {
      const r = dir === 'left' || dir === 'right' ? i : j;
      const c = dir === 'left' || dir === 'right' ? j : i;
      if (working[r][c] !== finalLine[j]) {
        moved = true;
      }
      working[r][c] = finalLine[j];
    }

    for (const mi of mergedIndices) {
      const mapped = dir === 'right' || dir === 'down' ? 3 - mi : mi;
      const r = dir === 'left' || dir === 'right' ? i : mapped;
      const c = dir === 'left' || dir === 'right' ? mapped : i;
      lastMerged.push(r * 4 + c);
    }
  }

  if (!moved) {
    return { next: state, moved: false, gained: 0, newlyWon: false };
  }

  const afterSpawn = spawnTile(working, rng);
  const nextScore = state.score + totalGained;
  const maxTile = getMaxTile(afterSpawn);
  const newlyWon = !state.won && !state.keepPlaying && maxTile >= state.target;
  const gameOver = !canMove(afterSpawn);
  const history = [
    ...state.history.slice(-11),
    { grid: cloneGrid(state.grid), score: state.score, moves: state.moves },
  ];

  return {
    next: {
      ...state,
      grid: afterSpawn,
      score: nextScore,
      moves: state.moves + 1,
      won: state.won || newlyWon,
      gameOver,
      lastMerged,
      history,
    },
    moved: true,
    gained: totalGained,
    newlyWon,
  };
}

export function undoState(state: State2048): State2048 {
  if (state.history.length === 0) return state;
  const prev = state.history[state.history.length - 1];
  return {
    ...state,
    grid: cloneGrid(prev.grid),
    score: prev.score,
    moves: prev.moves,
    gameOver: false,
    lastMerged: [],
    history: state.history.slice(0, -1),
  };
}
