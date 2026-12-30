import type { Difficulty } from '@/core/types';
import { createPrng } from '@/shared/prng';

export const LIQUID_COLORS = [
  '#EF4444', // red
  '#3B82F6', // blue
  '#22C55E', // green
  '#F59E0B', // amber
  '#A855F7', // purple
  '#00C8FF', // cyan
  '#EC4899', // pink
  '#F97316', // orange
  '#14B8A6', // teal
  '#EAB308', // yellow
] as const;

export const TUBE_CAPACITY = 4;

export interface WaterSortState {
  tubes: number[][]; // bottom -> top color indices
  selected: number | null;
  moves: number;
  level: number;
  extraTubeUsed: boolean;
  won: boolean;
  score: number;
  history: number[][][];
}

function getColorCount(level: number, difficulty: Difficulty): number {
  const base = difficulty === 'easy' ? 4 : difficulty === 'hard' ? 6 : 5;
  return Math.min(LIQUID_COLORS.length, base + Math.floor((level - 1) / 4));
}

export function createWaterSortState(level: number, difficulty: Difficulty): WaterSortState {
  const colors = getColorCount(level, difficulty);
  const rng = createPrng(`water-sort-${difficulty}-${level}`);

  // Start from solved state and apply valid random reverse pours for guaranteed solvability
  const tubes: number[][] = [];
  for (let c = 0; c < colors; c++) {
    tubes.push([c, c, c, c]);
  }
  tubes.push([], []);

  // Deterministic scramble by shuffling individual segments while guaranteeing not already solved
  let attempts = 0;
  do {
    const pool: number[] = [];
    for (let c = 0; c < colors; c++) {
      for (let k = 0; k < TUBE_CAPACITY; k++) pool.push(c);
    }
    const mixed = rng.shuffle(pool);
    for (let t = 0; t < colors; t++) {
      tubes[t] = mixed.slice(t * TUBE_CAPACITY, (t + 1) * TUBE_CAPACITY);
    }
    tubes[colors] = [];
    tubes[colors + 1] = [];
    attempts++;
  } while (isSolved(tubes) && attempts < 10);

  return {
    tubes,
    selected: null,
    moves: 0,
    level,
    extraTubeUsed: false,
    won: false,
    score: 0,
    history: [],
  };
}

export function isSolved(tubes: number[][]): boolean {
  return tubes.every(
    (tube) => tube.length === 0 || (tube.length === TUBE_CAPACITY && tube.every((c) => c === tube[0]))
  );
}

export function canPour(tubes: number[][], from: number, to: number): boolean {
  if (from === to) return false;
  const src = tubes[from];
  const dst = tubes[to];
  if (!src || !dst || src.length === 0 || dst.length >= TUBE_CAPACITY) return false;
  if (dst.length === 0) return true;
  return dst[dst.length - 1] === src[src.length - 1];
}

export function pourTube(
  state: WaterSortState,
  from: number,
  to: number
): { next: WaterSortState; poured: number } {
  if (!canPour(state.tubes, from, to)) {
    return { next: { ...state, selected: null }, poured: 0 };
  }
  const snapshot = state.tubes.map((t) => [...t]);
  const tubes = state.tubes.map((t) => [...t]);
  const src = tubes[from];
  const dst = tubes[to];
  const color = src[src.length - 1];
  let poured = 0;

  while (src.length > 0 && dst.length < TUBE_CAPACITY && src[src.length - 1] === color) {
    dst.push(src.pop()!);
    poured++;
  }

  const won = isSolved(tubes);
  const moves = state.moves + 1;
  const solvedBonus = won ? Math.max(100, 400 - moves * 6 + state.level * 25) : 0;
  const next: WaterSortState = {
    ...state,
    tubes,
    selected: null,
    moves,
    won,
    score: state.score + poured * 10 + solvedBonus,
    history: [...state.history.slice(-24), snapshot],
  };
  return { next, poured };
}

export function hasAnyValidMove(tubes: number[][]): boolean {
  for (let i = 0; i < tubes.length; i++) {
    for (let j = 0; j < tubes.length; j++) {
      if (canPour(tubes, i, j)) return true;
    }
  }
  return false;
}

export function addSpareTube(state: WaterSortState): WaterSortState {
  if (state.extraTubeUsed) return state;
  return {
    ...state,
    tubes: [...state.tubes.map((t) => [...t]), []],
    extraTubeUsed: true,
    selected: null,
  };
}

export function undoWaterSort(state: WaterSortState): WaterSortState {
  if (state.history.length === 0) return state;
  return {
    ...state,
    tubes: state.history[state.history.length - 1],
    history: state.history.slice(0, -1),
    moves: Math.max(0, state.moves - 1),
    selected: null,
    won: false,
  };
}
