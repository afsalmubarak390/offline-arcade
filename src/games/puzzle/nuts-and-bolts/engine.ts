import type { Difficulty } from '@/core/types';
import { createPrng } from '@/shared/prng';

export const NUT_COLORS = [
  '#38BDF8',
  '#F59E0B',
  '#EC4899',
  '#22C55E',
  '#A855F7',
  '#EF4444',
  '#14B8A6',
  '#F97316',
] as const;

export const BOLT_CAPACITY = 4;

export interface NutsAndBoltsState {
  bolts: number[][];
  selected: number | null;
  moves: number;
  level: number;
  extraBoltUsed: boolean;
  won: boolean;
  score: number;
  history: number[][][];
}

export function createNutsAndBoltsState(level: number, difficulty: Difficulty): NutsAndBoltsState {
  const base = difficulty === 'easy' ? 4 : difficulty === 'hard' ? 6 : 5;
  const colorCount = Math.min(NUT_COLORS.length, base + Math.floor((level - 1) / 5));
  const rng = createPrng(`nuts-bolts-${difficulty}-${level}`);

  const bolts: number[][] = [];
  let attempts = 0;
  do {
    const pool: number[] = [];
    for (let c = 0; c < colorCount; c++) {
      for (let k = 0; k < BOLT_CAPACITY; k++) pool.push(c);
    }
    const mixed = rng.shuffle(pool);
    bolts.length = 0;
    for (let i = 0; i < colorCount; i++) {
      bolts.push(mixed.slice(i * BOLT_CAPACITY, (i + 1) * BOLT_CAPACITY));
    }
    bolts.push([], []);
    attempts++;
  } while (isBoltsSolved(bolts) && attempts < 10);

  return {
    bolts,
    selected: null,
    moves: 0,
    level,
    extraBoltUsed: false,
    won: false,
    score: 0,
    history: [],
  };
}

export function isBoltsSolved(bolts: number[][]): boolean {
  return bolts.every(
    (b) => b.length === 0 || (b.length === BOLT_CAPACITY && b.every((c) => c === b[0]))
  );
}

export function canMoveNut(bolts: number[][], from: number, to: number): boolean {
  if (from === to) return false;
  const src = bolts[from];
  const dst = bolts[to];
  if (!src || !dst || src.length === 0 || dst.length >= BOLT_CAPACITY) return false;
  if (dst.length === 0) return true;
  return dst[dst.length - 1] === src[src.length - 1];
}

export function moveNut(state: NutsAndBoltsState, from: number, to: number): { next: NutsAndBoltsState; moved: number } {
  if (!canMoveNut(state.bolts, from, to)) {
    return { next: { ...state, selected: null }, moved: 0 };
  }
  const snap = state.bolts.map((b) => [...b]);
  const bolts = state.bolts.map((b) => [...b]);
  const src = bolts[from];
  const dst = bolts[to];
  const color = src[src.length - 1];
  let moved = 0;
  while (src.length > 0 && dst.length < BOLT_CAPACITY && src[src.length - 1] === color) {
    dst.push(src.pop()!);
    moved++;
  }
  const won = isBoltsSolved(bolts);
  const moves = state.moves + 1;
  const bonus = won ? Math.max(120, 420 - moves * 5 + state.level * 25) : 0;
  return {
    next: {
      ...state,
      bolts,
      selected: null,
      moves,
      won,
      score: state.score + moved * 12 + bonus,
      history: [...state.history.slice(-24), snap],
    },
    moved,
  };
}
